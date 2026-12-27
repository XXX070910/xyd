import {scrypt, randomBytes, createHash, timingSafeEqual, randomUUID} from 'node:crypto';
import {promisify} from 'node:util';
import {validData} from './validate.mjs';
import {isOwner, markActive, overview} from './roster.mjs';

const derive = promisify(scrypt);
const KEYLEN = 64;
const TTL = 30 * 86400;
const LIMIT = 256 * 1024;
const sha = text => createHash('sha256').update(text).digest('hex');
const salt = () => randomBytes(16).toString('hex');
const newSecret = () => randomBytes(32).toString('hex');
const proof = (pwd, s) => derive(pwd, s, KEYLEN, {N:32768, r:8, p:3, maxmem:64*1024*1024});
const keyName = name => 'users/' + sha('desk.v1:' + name.toLowerCase());
const makeSession = token => ({token:sha(token), expires:Date.now()+TTL*1000});
const liveSessions = u => u.sessions.filter(s=>s.expires>Date.now());
const reply = (body, status=200, cookie) => {
  const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
    'Content-Type':'application/json; charset=utf-8','Vary':'Cookie'};
  if(cookie) headers['Set-Cookie']=cookie;
  return new Response(JSON.stringify(body),{status,headers});
};
const fail=(status,error)=>reply({error},status);
const conflict = ()=>fail(409,'正在同步，请稍后再试。');
const unauthorized = ()=>fail(401,'登录状态已过期，请重新登录。');

async function readJSON(r) {
  if(Number(r.headers.get('content-length'))>LIMIT) return null;
  const reader=r.body?.getReader();
  if(!reader) return null;
  const chunks=[];
  let length=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done) break;
      length+=value.byteLength;
      if(length>LIMIT){await reader.cancel();return null}
      chunks.push(value);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return data && typeof data==='object' && !Array.isArray(data) ? data : null;
  }catch{return null}
}

// All writes are compare-and-swap. Session and state changes share an atomic
// per-account record, so a concurrent save cannot re-enable a revoked session.
async function mutate(store,key,fn){
  for(let n=0;n<5;n++){
    const rec=await store.read(key);
    const result=fn(rec?.value);
    if(result instanceof Response) return result;
    if(await store.write(key,result.value,rec?.tag)) return result.respond();
  }
  return conflict();
}

async function allowAttempt(store,ip){
  // Fixed number of slots. Never write a raw IP or a password to the account store.
  const key='attempts/'+sha('attempts:'+ip).slice(0,5);
  const window=Math.floor(Date.now()/600000);
  for(let i=0;i<4;i++){
    const old=await store.read(key);
    const count=old?.value.window===window ? old.value.count : 0;
    if(count>=24)return false;
    if(await store.write(key,{window,count:count+1},old?.tag))return true;
  }
  return false;
}

export async function api(req, store, ip='local', options={}){
  const view = u => ({user:{id:u.id,name:u.name,isAdmin:isOwner(keyName(u.name),u,options)},revision:u.revision,data:u.data});
  const url=new URL(req.url), path=url.pathname, method=req.method;
  const secure=url.protocol==='https:';
  const cname=secure?'__Host-study':'study_local';
  const cookie=(value,age=TTL)=>cname+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'');
  const clear=()=>reply({ok:true},200,cookie('',0));
  if(path==='/api/health'&&method==='GET')return reply({ok:true});
  const route=method+' '+path;
  if(!['GET /api/state','PUT /api/state','POST /api/logout','POST /api/register','POST /api/login','GET /api/admin/overview'].includes(route))
    return fail(404,'找不到这个接口。');
  if(!secure&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))
    return fail(403,'登录和同步需要 HTTPS。');
  if(req.headers.get('sec-fetch-site')==='cross-site')return fail(403,'请从自习室网页发起请求。');
  let body;
  if(method!=='GET'){
    if(req.headers.get('origin')!==url.origin)return fail(403,'请在当前网站操作。');
    if(req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
      return fail(415,'请求需要 JSON 格式。');
    body=await readJSON(req);
    if(!body)return fail(400,'提交的数据格式不正确或过大。');
  }
  if(path==='/api/register'||path==='/api/login'){
    const register=path==='/api/register';
    const name=typeof body.name==='string'?body.name.trim().normalize('NFKC'):'';
    const pwd=body.password;
    if(!/^[a-zA-Z0-9_\-\u3400-\u9fff]{3,24}$/.test(name))return fail(400,'用户名需为 3–24 个汉字、字母、数字、下划线或短横线。');
    if(typeof pwd!=='string'||[...pwd].length<6||[...pwd].length>128||!pwd.trim())
      return fail(400,'密码需为 6–128 个字符，且不能全为空格。');
    if(!await allowAttempt(store,ip))return fail(429,'操作太频繁，请 10 分钟后再试。');
    const key=keyName(name);
    const token=newSecret(), session=makeSession(token);
    const ok=(u)=>reply(view(u),register?201:200,cookie(key.slice(6)+'.'+token));
    if(register){
      const s=salt(), verifier=(await proof(pwd,s)).toString('hex');
      const registeredAt=Date.now();
      const u=markActive({id:randomUUID(),name,verifier,salt:s,revision:0,sessions:[session],data:{},registeredAt},registeredAt);
      if(!await store.write(key,u,undefined))return fail(409,'用户名已被使用，请换一个或直接登录。');
      return ok(u);
    }
    const old=(await store.read(key))?.value;
    const p=await proof(pwd,old?.salt||salt());
    if(!old||!timingSafeEqual(p,Buffer.from(old.verifier,'hex')))return fail(401,'用户名或密码不正确。');
    return mutate(store,key,u=>{
      if(!u||u.id!==old.id||old.verifier!==u.verifier)return unauthorized();
      const value=markActive({...u,sessions:[...liveSessions(u).slice(-9),session]});
      return {value,respond:()=>ok(value)};
    });
  }
  const raw=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(s=>s.startsWith(cname+'='))?.slice(cname.length+1);
  const parts=/^([a-f0-9]{64})\.([a-f0-9]{64})$/.exec(raw||'');
  if(!parts)return path==='/api/logout'?clear():unauthorized();
  const key='users/'+parts[1], token=sha(parts[2]);
  const valid=u=>u&&liveSessions(u).some(s=>s.token===token);
  if(method==='GET'){
    const rec=await store.read(key), u=rec?.value;
    if(!valid(u))return unauthorized();
    if(path==='/api/admin/overview'){
      if(!isOwner(key,u,options))return fail(403,'仅站长账号可查看管理后台。');
      if(req.headers.get('origin') && req.headers.get('origin')!==url.origin)
        return fail(403,'请在当前网站操作。');
      try{
        const report=await overview(store,key,options);
        // The listing may take time. Respect any intervening sign-out.
        const latest=(await store.read(key))?.value;
        if(!valid(latest)||latest.id!==u.id||!isOwner(key,latest,options))return unauthorized();
        return reply(report);
      }catch{return fail(503,'暂时无法读取完整名单，请稍后刷新。')}
    }
    // The first signed-in visit each day updates only statistics. Never let
    // that write overwrite a newer save, or change the progress revision.
    const touched=markActive(u);
    if(touched!==u){
      try{
        if(!await store.write(key,touched,rec.tag)){
          const fresh=(await store.read(key))?.value;
          return valid(fresh)?reply(view(fresh)):unauthorized();
        }
      }catch{/* Statistics are optional; keep a successful read available. */}
    }
    return reply(view(u));
  }
  if(path==='/api/logout'){
    return mutate(store,key,u=>{
      if(!valid(u))return clear();
      return {value:{...u,sessions:liveSessions(u).filter(s=>s.token!==token)},respond:clear};
    });
  }
  return mutate(store,key,u=>{
    if(!valid(u))return unauthorized();
    if(u.id!==body.userId)return fail(403,'账号已切换。请刷新后再同步。');
    if(body.revision!==u.revision)return reply(view(u),409);
    if(!validData(body.data))return fail(400,'记录格式有误，原有进度已保留。');
    const value=markActive({...u,revision:u.revision+1,data:body.data});
    return {value,respond:()=>reply(view(value))};
  });
}

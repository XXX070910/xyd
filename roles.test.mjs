// In-memory integration tests against the site's actual API and session checks.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {api} from './api.mjs';
const sha = s => createHash('sha256').update(s).digest('hex');
const account = name => sha('desk.v1:'+name.toLowerCase());
const origin = 'https://example.test';
const day = t => new Date(t + 8*3600000).toISOString().slice(0,10);
const grant = '恭喜，你已经成为该网站的管理员。';
const revoke = '你已被撤销管理员资格。';
const target = ({id,name},role='admin',version=0) => ({id,name,role,version});

function fixture() {
  const records = new Map(), config = {adminKey:account('demo_owner'),testKey:account('test_account')};
  const store = {
    async *userKeys(){ for (const key of records.keys()) if (key.startsWith('users/')) yield key; },
    async read(key){ return structuredClone(records.get(key)) ?? null; },
    async write(key,value,tag) {
      if (tag !== records.get(key)?.tag) return false;
      records.set(key,{tag:(tag||0)+1,value:structuredClone(value)});
      return true;
    }
  };
  const now = Date.now();
  function add(name,legacy=false) {
    const key='users/'+account(name), id=randomUUID(), token=randomBytes(32).toString('hex');
    const cookie='__Host-study='+key.slice(6)+'.'+token;
    const value={id,name,revision:12,data:{'desk.last':'j'},salt:'private-salt',verifier:'private-verifier',
      sessions:[{token:sha(token),expires:now+600_000}], activeDays:[day(now),day(now-86400000)],
      ...(legacy ? {} : {registeredAt:now-120000})};
    records.set(key,{tag:1,value});
    return {id,name,key,cookie};
  }
  const owner=add('demo_owner',true), student=add('示例用户'), peer=add('Isabel'), omitted=add('test_account');
  async function call(who,endpoint,body,expected=200,extra={}) {
    const headers = new Headers({cookie:who?.cookie || '', 'X-Study-User':who?.id || ''});
    if (body !== undefined) { headers.set('Origin',origin); headers.set('Content-Type','application/json'); }
    for(const [key,value] of Object.entries(extra)) {
      if (value === null) headers.delete(key); else headers.set(key,value);
    }
    const req = new Request(origin+'/api/roles/'+endpoint, {
      method:body === undefined ? 'GET':'POST',headers,body:body === undefined?undefined:JSON.stringify(body)
    });
    const res = await api(req,store,'127.0.0.1',config);
    const data = await res.json();
    assert.equal(res.status,expected,endpoint+' '+res.status+' '+(data.error||''));
    assert.match(res.headers.get('cache-control'),/no-store/);
    return data;
  }
  return {owner,student,peer,omitted,call,records,config,store};
}
test('Pre-existing owner only, no claims by new registration or changed account',async()=>{
  const {owner,student,peer,omitted,call,records,config}=fixture();
  assert.equal((await call(owner,'me')).role,'owner');
  await call(null,'overview',undefined,401);
  await call(student,'overview',undefined,403);
  await call(student,'change',target(peer),403);
  await call(owner,'change',target(owner),403);
  await call(owner,'change',target(omitted),403);
  await call(owner,'change',target(peer,'owner'),400);
  await call(owner,'change',{...target(peer),id:student.id},409);
  const key=config.adminKey; delete config.adminKey;
  assert.equal((await call(owner,'me')).role,'user');
  config.adminKey=key;
  records.get(owner.key).value.registeredAt=Date.now();
  assert.equal((await call(owner,'me')).role,'user');
  await call(owner,'change',target(peer),403);
});

test('Private notices, immediate revocation, history and limited reports',async()=>{
  const {owner,student,peer,omitted,call,records}=fixture();
  const before=structuredClone(records.get(student.key));
  const overview=await call(owner,'overview');
  assert.equal(overview.total,3);
  assert.equal(overview.users.some(u=>u.name===omitted.name),false);
  assert.equal(overview.days.length,7);
  assert.equal(overview.days.at(-1).active,3);
  assert.equal(overview.days.reduce((a,x)=>a+x.registered,0),2);
  assert.equal(overview.users.find(x=>x.id===owner.id).registeredAt,null);
  assert.equal(overview.users.find(x=>x.id===owner.id).role,'owner');
  assert.ok(overview.since<=overview.asOf);
  const [a,b] = await Promise.all([1,2].map(()=>call(owner,'change',target(student))));
  assert.deepEqual([a.changed,b.changed].sort(),[false,true]);
  const me=await call(student,'me');
  assert.equal(me.role,'admin');
  assert.equal(me.notices.length,1);
  assert.equal(me.notices[0].text,grant);
  assert.equal(me.notices[0].read,false);
  assert.equal((await call(peer,'me')).notices.length,0);
  assert.equal((await call(owner,'me')).notices.length,0);
  const report=await call(student,'overview');
  assert.equal(report.role,'admin');
  assert.ok(report.users.every(u=>Object.keys(u).sort().join(',')==='name,registeredAt'));
  for (const r of [report,overview]) assert.doesNotMatch(JSON.stringify(r),/private-salt|private-verifier|desk.last|sessions|token|activeDays|notices/);
  await call(student,'change',target(peer),403);
  await call(peer,'read',{id:student.id,version:1},403);
  await call(student,'read',{id:student.id,version:2},409);
  const revoked=await call(owner,'change',target(student,'user',1));
  assert.equal(revoked.changed,true);
  await call(student,'overview',undefined,403);
  await call(owner,'change',target(student),409);
  const seen=await call(student,'read',{id:student.id,version:1});
  assert.deepEqual(seen.notices.map(x=>[x.text,x.read]),[[revoke,false],[grant,true]]);
  assert.equal(seen.role,'user');
  await call(student,'read',{id:student.id,version:2});
  assert.ok((await call(student,'me')).notices.every(x=>x.read));
  assert.deepEqual(records.get(student.key),before);
  const replacement={...student,id:randomUUID()};
  records.get(student.key).value.id=replacement.id;
  assert.equal((await call(replacement,'me')).notices.length,0);
  await call(owner,'change',target(student,'admin',2),409);
});

test('Reject account changes across tabs, cross-origin requests, oversized bodies and expired sessions',async()=>{
  const {owner,student,records,call}=fixture();
  const req=target(student);
  for (const headers of [{Origin:'https://other.test'},{Origin:null},{'sec-fetch-site':'cross-site'},{'X-Study-User':student.id}])
    await call(owner,'change',req,403,headers);
  await call(owner,'me',undefined,403,{'X-Study-User':student.id});
  await call(owner,'overview',undefined,403,{'X-Study-User':null});
  await call(owner,'change',req,415,{'Content-Type':'text/plain'});
  await call(owner,'change',{...req,name:'x'.repeat(2100)},400);
  await call(owner,'change',undefined,404);
  records.get(owner.key).value.sessions=[];
  await call(owner,'change',req,401);
  assert.equal((await call(student,'me')).notices.length,0);
});

test('Acknowledging a prior notice cannot restore revoked rights or hide the next message',async()=>{
  const {owner,student,call}=fixture();
  await call(owner,'change',target(student));
  await Promise.all([
    call(student,'read',{id:student.id,version:1}),
    call(owner,'change',target(student,'user',1))
  ]);
  const me=await call(student,'me');
  assert.equal(me.role,'user');
  assert.deepEqual(me.notices.map(x=>x.read),[false,true]);
  assert.equal(me.version,2);
});

test('Revocation while generating a report blocks the pending response',async()=>{
  const {owner,student,call,store}=fixture();
  await call(owner,'change',target(student));
  const original=store.userKeys;
  store.userKeys=async function*(){
    yield* original();
    await call(owner,'change',target(student,'user',1));
  };
  const denied=await call(student,'overview',undefined,403);
  assert.deepEqual(Object.keys(denied),['error']);
});

test('Failed writes cannot produce a successful grant or phantom notification',async()=>{
  const {owner,student,store,call}=fixture();
  store.write=()=>false;
  await call(owner,'change',target(student),409);
  const me=await call(student,'me');
  assert.equal(me.role,'user'); assert.deepEqual(me.notices,[]);
});

test('Registered user sees announcements on a second device and keeps access to studying after revocation',async()=>{
  const {store,config,owner,call}=fixture();
  async function send(path,body,cookie='') {
    const res=await api(new Request(origin+'/api/'+path,{
      method:'POST',headers:{cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)
    }),store,'127.0.0.1',config);
    assert.ok(res.ok);
    return {...(await res.json()).user,cookie:res.headers.get('Set-Cookie').split(';')[0]};
  }
  const credentials={name:'student1',password:randomUUID()};
  const phone=await send('register',credentials);
  await call(owner,'change',target(phone));
  const desktop=await send('login',credentials);
  const first=await call(desktop,'me');
  assert.equal(first.role,'admin');
  assert.equal(first.notices[0].text,grant);
  await call(desktop,'read',{id:desktop.id,version:1});
  assert.equal((await call(phone,'me')).notices[0].read,true);
  await send('logout',{},desktop.cookie);
  await call(desktop,'overview',undefined,401);
  await call(owner,'change',target(phone,'user',1));
  assert.equal((await call(phone,'me')).notices[0].text,revoke);
  await call(phone,'overview',undefined,403);
  const state=await api(new Request(origin+'/api/state',{headers:{cookie:phone.cookie}}),store,'127.0.0.1',config);
  assert.equal((await state.json()).user.id,phone.id);
});

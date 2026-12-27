import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { api } from './api.mjs';

const root=fileURLToPath(new URL('./',import.meta.url));
const dataDir=resolve(process.env.DATA_DIR||join(root,'data'));
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||3000);
const origin=process.env.SITE_ORIGIN?new URL(process.env.SITE_ORIGIN).origin:null;
if(!origin&&!['127.0.0.1','::1','localhost'].includes(host))throw Error('请在 HTTPS 反向代理后配置 SITE_ORIGIN');
if(origin&&!origin.startsWith('https://'))throw Error('SITE_ORIGIN 必须使用 HTTPS');
mkdirSync(dataDir,{recursive:true,mode:0o700});
const db=new DatabaseSync(join(dataDir,'desk.sqlite'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, body TEXT NOT NULL, version INTEGER NOT NULL)');
const read=db.prepare('SELECT body,version FROM records WHERE id=?');
const add=db.prepare('INSERT OR IGNORE INTO records(id,body,version) VALUES (?,?,1)');
const update=db.prepare('UPDATE records SET body=?, version=version+1 WHERE id=? AND version=?');
const accounts=db.prepare("SELECT id FROM records WHERE id GLOB 'users/*' ORDER BY id");
const roles={adminKey:process.env.STUDY_ADMIN_KEY,testKey:process.env.STUDY_TEST_KEY};
const store={
  *userKeys(){for(const row of accounts.all())yield row.id},
  read(key){const r=read.get(key);return r?{value:JSON.parse(r.body),tag:r.version}:null},
  write(key,value,tag){const s=JSON.stringify(value);return (tag===undefined?add.run(key,s):update.run(s,key,tag)).changes===1}
};
const app=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('X-Frame-Options','SAMEORIGIN');
  try{
    const addr=app.address();
    const localHost=req.headers.host;
    if(!origin&&!['localhost','127.0.0.1','[::1]'].some(h=>localHost===h+':'+addr.port)){res.writeHead(403);res.end();return}
    const site=origin||'http://'+localHost;
    if(!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);res.end();return}
    const url=new URL(req.url,site);
    if(url.origin!==site){res.writeHead(400);res.end();return}
    if(url.pathname.startsWith('/api/')){
      const init={method:req.method,headers:req.headers};
      if(!['HEAD','GET'].includes(req.method)){init.body=Readable.toWeb(req);init.duplex='half'}
      const response=await api(new Request(url,init),store,req.socket.remoteAddress,roles);
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const name=url.pathname==='/'?'index.html':url.pathname.substring(1);
    if(!/^(index\.html|math\.html|math-([1-6]|labs)\.js|lessons\/([meaj]-[a-f0-9]{12}\.html|find-[meajc]-[a-f0-9]{12}\.js)|version\.json|[smr]\d{1,2}\.jpg|account\.css|account\.js|client-sync\.js|progress-check\.js)$/.test(name)||!['HEAD','GET'].includes(req.method)){
      res.writeHead(404);res.end('Not found');return;
    }
    const file=await readFile(join(root,'public',name));
    const type=({html:'text/html; charset=utf-8',json:'application/json',jpg:'image/jpeg',css:'text/css',js:'text/javascript; charset=utf-8'})[name.split('.').pop()];
    const cache=name==='version.json'?'no-store':name.startsWith('lessons/')?'public,max-age=31536000,immutable':
      /^(math[.-]|[smr]\d+\.jpg)/.test(name)&&url.searchParams.has('v')?'public,max-age=604800':'no-cache, must-revalidate';
    res.writeHead(200,{'Content-Type':type,'Content-Length':file.length,'Cache-Control':cache});
    res.end(file);
  }catch(err){
    if(!res.headersSent)res.writeHead(err.code==='ENOENT'?404:500,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end('{"error":"暂时无法处理，请稍后再试。"}');
  }
});
app.listen(port,host,()=>console.log('期末自习室 '+(origin||'http://'+host+':'+app.address().port)+'/'));

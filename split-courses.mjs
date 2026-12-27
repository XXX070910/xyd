import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,unlinkSync} from 'node:fs';
const json=data=>JSON.stringify(data).replace(/</g,'\\u003c');
const hash=body=>createHash('sha256').update(body).digest('hex').slice(0,12);
const moduleOf={m:'m',e:'e',q:'e',f:'e',a:'a',g:'a',j:'j',c:'c',k:'c'};

export function splitCourses(page,apps,math,photos,read){
 const dir='public/lessons/', outputs=new Set();
 mkdirSync(dir,{recursive:true});
 function write(label,body,ext){
   const file=label+'-'+hash(body)+'.'+ext;
   writeFileSync(dir+file,body);
   outputs.add(file);
   return 'lessons/'+file;
 }
 function patch(pattern,value){
   const next=page.replace(pattern,()=>value);
   if(next===page)throw Error('Shell mismatch: '+pattern);
   page=next;
 }
 function payload(name){
   return JSON.parse(page.split('id="'+name+'">')[1].split('</script>')[0]);
 }
 // Retain original question IDs. Positions in the military array are saved by clients.
 const [questions,passages]=JSON.parse(apps.j.split('id="data" type="application/json">')[1].split('</script>')[0]);
 const other=payload('index').filter(([kind])=>kind!=='j');
 const military=questions.map((q,i)=>{
   const h=q.k==='r'?'材料 '+(q.g+1)+' · '+q.n:(q.hist?'历史习题 · ':'')+({s:'单选',m:'多选',t:'判断'})[q.k]+' · 原题 '+q.n;
   const detail=q.o.join(' ')+' '+(q.k==='r'?passages[q.g].title:'')+(q.supp||q.ref?' 补充参考答案':'');
   return ['j',String(i),h,q.q,detail];
 });
 const rows=[...other,...military,...math.rows];
 const lookup={m:[],e:[],a:[],j:[],c:[]};
 for(const [kind,id,...details] of rows)lookup[moduleOf[kind]].push(details);
 const indexes={};
 for(const [k,list] of Object.entries(lookup)){
   const code='window.studyIndex('+json(k)+','+json(list)+');';
   new Function(code);
   indexes[k]=write('find-'+k,code,'js');
 }
 // Keep answer keys for badges, random practice, and exam history, not question text.
 const keys=questions.map(q=>[q.a,q.n]);
 const checked=questions.flatMap((q,i)=>q.check?[i]:[]);
 const supplements=questions.flatMap(({supp,o,note},i)=>supp?[[i,o,note]]:[]);
 const topics=math.rows.filter(([t])=>t==='k').map(r=>r[1]);
 const ids=other.map(r=>r.slice(0,2));
 for(let n=0;n<questions.length;n++)ids.push(['j',String(n)]);
 for(const id of topics){
   ids.push(['k',id]);
   for(const suffix of '1234abcdef')ids.push(['c',id+suffix]);
 }
 if(JSON.stringify(ids)!==JSON.stringify(rows.map(row=>row.slice(0,2))))throw Error('Search order mismatch');

 apps.e=apps.e.replace('<button type="button" class="outline" onclick="parent.getPaper(1)">下载复习册</button>','');
 apps.m=apps.m.replace('，或直接阅读配套 PDF','');
 const manifest={c:math.url};
 for(const [k,body] of Object.entries(apps)){
   if(/getPaper\(|doc[012]\.pdf|下载复习册|配套 PDF/.test(body)||!body.includes('window.jump'))throw Error('Course export '+k);
   for(const [,attr,code] of body.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)){
     if(!attr.includes('application/json'))new Function(code);
   }
   manifest[k]=write(k,body,'html');
 }
 // Cache images without resampling. Use a versioned address from the parent,
 // since the photo viewer now lives one directory below the home page.
 const imageVersion=createHash('sha256');
 for(const file of photos)imageVersion.update(file).update(readFileSync('public/'+file));
 const photoHash=imageVersion.digest('hex').slice(0,12);
 const versioned=[...photos,'math.html',...['1','2','3','4','5','6','labs'].map(id=>'math-'+id+'.js')];
 writeFileSync('public/_headers','/lessons/*\n  Cache-Control: public, max-age=31536000, immutable\n'+
   versioned.map(file=>'/'+file+'\n  Cache-Control: public, max-age=604800\n').join(''));
 for(const old of readdirSync(dir)){
   if(/^(?:find-)?[meajc]-[0-9a-f]{12}\.(js|html)$/.test(old)&&!outputs.has(old))unlinkSync(dir+old);
 }

 patch(/<script type="application\/json" id="apps">[\s\S]*?<\/script>/,
   '<script type="application/json" id="apps">'+json(manifest)+'</script>');
 patch(/<script type="application\/json" id="index">[\s\S]*?<\/script>/,
   '<script type="application/json" id="index">'+json(other.map(r=>r.slice(0,2)))+'</script>');
 for(const id of ['files','photos'])patch('<script type="application/json" id="'+id+'">null</script>','');
 patch(/const bank=JSON\.parse\(apps\.j[^\n]+/,[
   'const bank='+json(keys)+'.map(([a,n])=>({a,n}));',
   'for(const i of '+json(checked)+')bank[i].check=true;',
   'for(const [i,o,note] of '+json(supplements)+')Object.assign(bank[i],{supp:true,o,note});',
   "bank.forEach((q,i)=>items.push(['j',String(i)]));",
   "for(const id of "+json(topics)+"){items.push(['k',id]);for(const s of '1234abcdef')items.push(['c',id+s])}",
   'const searchURLs='+json(indexes)+';'
 ].join('\n'));

 // Remove retired PDF controls and data, including the in-course download.
 patch(/<div class="sectionTitle"><h2>复习资料<\/h2>[\s\S]*?<div id="papers"><\/div>/,'');
 patch("active='home',imgMap,papers;","active='home';");
 patch(/window\.getPhoto=function[\s\S]*?(?=function flags\(\))/,
   "window.getPhoto=key=>new URL(key+'.jpg?v="+photoHash+"',document.baseURI).href;\n");
 patch(/ *\$\('papers'\)\.innerHTML=[^\n]*/,'');
 patch("case 'pdf':getPaper(+v);break;","case 'retryIndex':retryIndex();break;\n case 'retryCourse':retryCourse();break;");
 page=page.replace(/<style>[\s\S]*?<\/style>/g,css=>css.replaceAll('.courses,#papers{','.courses{')
   .replaceAll('button,.course,.paper{','button,.course{').replace(/(?:#papers|\.paper\b)[^{}\n]*\{[^}]*\}/g,''));
 patch('<div id="modules" hidden></div>',
   '<div id="modules" hidden><div id="lessonStatus" hidden><p role="status" id="lessonText"></p><button class="primary" data-act="retryCourse" id="lessonRetry" hidden>重新加载</button><button class="soft" data-to="home">回到总览</button></div></div>');
 patch('</style>','#lessonStatus{text-align:center;padding:15vh 14px 18px;color:#344e75}#lessonText{margin-bottom:16px}#lessonStatus button{margin:4px;padding:10px 16px;border-radius:10px}.searchStatus{text-align:center;padding:18px 8px;color:#486084}.searchStatus button{margin-left:8px}\n</style>');
 patch('const studyViews={},pending={},ready={};','const studyViews={},pending={},ready={};\n'+read('lazy-shell.js')+'\n');
 patch("if(k==='home'){dashboard();return}","if(k==='home'){$('lessonStatus').hidden=true;dashboard();return}");
 patch(/ if\(!studyViews\[k\]\)\{\s*const f=document\.createElement\('iframe'\)[\s\S]*?else if\(ready\[k\]\)goNow\(\);/,
   ' mountCourse(k,goNow);');
 patch('function populate(){','function populate(){\n if(!ensureIndex())return;');
 patch('const all=items.map((item,i)=>[item,i]).filter(([[t,id,h,text,detail]])=>{',
   'const all=items.map((item,i)=>[item,i]).filter(([[t,id,h,text,detail]])=>{\n   if(text===undefined)return false;');
 patch("if(!count){\n  const msg=term", "if(!count&&indexProblem){out=''}else if(!count){\n  const msg=term");
 patch("$('hits').innerHTML=out","$('hits').innerHTML=indexProblem+out");
 if(/getPaper\(|doc[012]\.pdf|id="papers"|\.srcdoc=|下载复习册|\.paper\{/.test(page))throw Error('Stale inline controls');
 console.log('Lazy course files:',manifest,'Search records:',rows.length);
 return page;
}

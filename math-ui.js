'use strict';
const el=id=>document.getElementById(id), main=el('main'),reader=el('reader'),{chapters,topics}=JSON.parse(el('course').textContent);
if(typeof MathMLElement==='undefined')document.documentElement.classList.add('plainmath');
const T={},Q={},all=[];
topics.forEach((t,i)=>{
 t.i=i;T[t.id]=t;
 t.qs.forEach((q,n)=>{const id=t.id+(n+1);Q[id]=q;q.id=id;q.topic=t.id;q.num=all.push(id)});
});
const key='desk.mathB.v1';
let storage,original={};
try{storage=parent.shared||localStorage;original=JSON.parse(storage.getItem(key)||'{}')||{}}catch(err){}
const S=Object.assign({res:{},stars:{},done:{}},original);
const save=()=>{try{storage.setItem(key,JSON.stringify(S))}catch(err){}};
const count=x=>Object.values(x).filter(Boolean).length;
const done=()=>count(S.done),wrong=()=>Object.values(S.res).filter(x=>x<0).length;
const icons={right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',tick:'M4 12l5 5L20 6',back:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',play:'M7 4l13 8-13 8z',pause:'M8 5v14M16 5v14',chart:'M4 3v17h17M7 16Q10 7 15 12T21 5',star:'M12 2l3 6.3 7 .9-5.1 4.9 1.2 7L12 18l-6.1 3.1 1.2-7L2 9.2l7-.9Z',arrow:'M6 18 18 6M7 6h11v11',tree:'M8 2h8v5H8zm-6 15h8v5H2zm12 0h8v5h-8zM12 7v5m-6 5v-5h12v5'};
const icon=(k,n=16,filled=false)=>`<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`;
const btn=(act,label,v='',cls='button',extra='')=>`<button type="button" class="${cls}" data-act="${act}" data-v="${esc(v)}" ${extra}>${label}</button>`;
const steps=rows=>'<ol class="steps">'+rows.map(x=>'<li>'+fmt(x)+'</li>').join('')+'</ol>';
let current=T[S.last]?S.last:'16',detail=false,view='tree',returnTo='',query='',folder=window.innerWidth<=760?'':current[0],playback=0;
const chName=id=>chapters[Number(id[0])-1];
function header(){
 el('nav').innerHTML=[['tree','知识树'],['pool','专项题库'],['gallery','互动演示']].map(([id,label])=>btn('tab',label,id,view===id?'on':'',view===id?'aria-current="page"':'')).join('');
 el('meters').innerHTML=`<span>掌握 <b>${done()}</b> / 45</span><span>已练 <b>${count(S.res)}</b> / 180</span>`;
}
function start(v){
 stop();view=v;header();reader.scrollTop=0;
}
function branches(){
 const val=query.trim().toLowerCase(),list=chapters.map((title,i)=>{
   const c=String(i+1),group=topics.filter(t=>t.id[0]===c),matches=group.filter(t=>[title,t.name,t.cue,...t.points,t.trap].join(' ').toLowerCase().includes(val));
   if(!matches.length)return '';
   const open=val?true:folder===c;
   const head=btn('folder',`<span class="chipnum">0${c}</span><b>${title}</b><small>${group.filter(t=>S.done[t.id]).length}/${group.length}</small>${icon('right')}`,c,'chapter'+(open?' open':''),'aria-expanded="'+open+'"');
   return head+(!open?'':'<div class="nodes">'+matches.map(t=>btn('topic',`<span>${esc(t.name)}</span>${labs[t.id]?icon('chart',15):''}${S.done[t.id]?'<span class="finished" aria-label="已掌握">'+icon('tick')+'</span>':''}`,t.id,t.id===current?'on':'')).join('')+'</div>');
 }).join('');
 el('branches').innerHTML=list||'<p class="tip">没有匹配项，试试“换元”或“极限”。</p>';
}
function tree(show,focusChart=false){
 const t=T[current];detail=show;start('tree');
 const back=returnTo==='pool'?btn('back',icon('back')+'返回原题','','button soft'):returnTo==='gallery'?btn('back',icon('back')+'全部演示','','button soft'):'';
 const jumpLab=labs[current]?btn('goLab',icon('chart')+'看演示','','link'):'';
 const practice=btn('practice','练这 4 题'+icon('right'),current,'button solid');
 main.innerHTML=`<div class="layout ${show?'showDetail':''}">
  <aside class="panel sidebar" id="side">
   <div class="spread" style="margin:0 2px 13px"><h2>章节目录</h2><small>6 章 · 45 个知识点</small></div>
   <label class="search">${icon('search',17)}<input type="search" id="search" aria-label="搜索知识点" placeholder="搜索知识点或考法" value="${esc(query)}"></label>
   <div id="branches"></div>
   ${btn('topic',(T[S.last]?'继续看 · ':'试读 · ')+esc(t.name)+icon('right'),current,'button soft onlymobile','style="margin-top:12px;width:100%;white-space:normal"')}
   <div class="spread" style="margin-top:14px">${btn('tab','进入题库','pool','link')}${btn('tab','互动演示 · 19','gallery','link')}</div>
  </aside>
  <div class="detail stack">
  <div class="spread"><div class="row">${back}${btn('tab',icon('tree')+'章节目录','tree','link onlymobile')}</div><span class="small less">知识点 ${t.i+1} / 45</span></div>
  <article class="panel box lesson">
   <div class="intro"><div class="spread"><div class="crumb">第 ${current[0]} 章 ${icon('right',13)} ${chName(current)}</div>${jumpLab}</div>
    <h1>${esc(t.name)}</h1><p class="tip"><b class="tone">看到这类题　</b>${fmt(t.cue)}</p></div>
   <h2 class="label">常考题型与解题步骤</h2>${steps(t.points)}
   <div class="caution"><b>易错点</b><div>${fmt(t.trap)}</div></div>
   <div class="spread footactions">${btn('done',S.done[current]?icon('tick')+'已掌握':'标为已掌握',current,S.done[current]?'button good':'button','aria-pressed="'+!!S.done[current]+'"')}${practice}</div>
  </article>
  <div id="lab" ${labs[current]?'':'hidden'}></div>
  <div class="spread">${btn('move',icon('left')+'上一知识点','-1','link',t.i===0?'disabled':'')}${btn('move','下一知识点'+icon('right'),'1','link',t.i===topics.length-1?'disabled':'')}</div>
  </div></div>`;
 branches();
 el('search').addEventListener('input',e=>{query=e.target.value;branches()});
 if(show&&el('side').clientHeight){const a=el('side').querySelector('.nodes .on');if(a)a.scrollIntoView({block:'nearest'})}
 if(labs[current])mountLab(current,practice);
 if(focusChart)el('lab').scrollIntoView({block:'start'});
}
function showTopic(id,back='',focusChart=false){
 if(!T[id])return;
 current=id;S.last=id;folder=id[0];returnTo=back;save();tree(true,focusChart);
}
function gallery(){
 start('gallery');
 main.innerHTML=`<div class="stack"><div class="bigintro"><div><h1>用图看懂微积分</h1><p>19 个互动演示 · 选一张图，拖动滑块或播放动画，观察数值怎么变。</p></div>${btn('lab','从割线到切线 '+icon('play'),'21')}</div>
 <div class="labs">${Object.keys(labs).map(id=>{
 const [title,,,,p]=labs[id];return btn('lab',`<span class="mini">${picture(id,p).svg}</span><small>${icon('play',13)} 第 ${id[0]} 章 · ${T[id].name}</small><b>${esc(title)}</b>`,id,'labtile panel')}).join('')}</div></div>`;
}
function stop(){
 if(playback){cancelAnimationFrame(playback);playback=0;const b=el('play');if(b)b.innerHTML=icon('play')+'播放'}
}
function mountLab(id,practice){
 const [title,label,lo,hi,init,step,,legend,hint]=labs[id];
 el('lab').innerHTML=`<section class="panel box"><div class="labhead"><h2>${esc(title)}</h2><span>互动演示</span></div>
 <div class="labmeta">${legend.map((name,i)=>'<span><i style="background:'+colors[i]+'"></i>'+esc(name)+'</span>').join('')}</div>
 <div class="plot"><div id="plot"></div><div class="reading" id="metric"></div></div>
 <div class="control"><button id="play" class="button solid">${icon('play')}播放</button>
 <label for="slider">${label}<output id="amount"></output></label>
 <input type="range" id="slider" min="${lo}" max="${hi}" value="${init}" step="${step}">
 <button id="resetLab" class="button">复位</button></div>
 <p class="tip">${hint}</p><div class="spread footactions">${returnTo?btn('back',icon('back')+(returnTo==='gallery'?'全部演示':'返回原题'),'','link'):''}${btn('knowledge',icon('tree')+'查看考点','','link')}${practice}</div></section>`;
 const range=el('slider'),play=el('play');
 function draw(x){
   range.value=x;const value=+range.value,{svg,metric}=picture(id,value);
   el('plot').innerHTML=svg;el('metric').textContent=metric;el('amount').textContent=round(value);
 }
 draw(init);
 range.oninput=()=>{stop();draw(+range.value)};
 el('resetLab').onclick=()=>{stop();draw(init)};
 play.onclick=()=>{
   if(playback){stop();return}
   let last=null,direction=['16','17','21','27'].includes(id)?-1:1,p=+range.value,prev=NaN;
   play.innerHTML=icon('pause')+'暂停';
   function tick(t){
     if(document.hidden||(window.frameElement&&window.frameElement.hidden)){stop();return}
     if(last===null)last=t;
     if(t-last>=45){
        p+=direction*(hi-lo)*Math.min(110,t-last)/5500;last=t;
        if(p>=hi||p<=lo){p=Math.max(lo,Math.min(hi,p));direction*=-1}
        const x=Number((lo+Math.round((p-lo)/step)*step).toFixed(3));
        if(x!==prev){draw(x);prev=x}
     }
     playback=requestAnimationFrame(tick);
   }
   playback=requestAnimationFrame(tick);
 };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

let filter={},list=[],at=0,drafts={},retry={},revealed={},grid=false;
function rebuild(select=''){
 list=all.filter(id=>(!filter.ch||id[0]===filter.ch)&&(!filter.topic||id.slice(0,2)===filter.topic)
 &&(filter.kind==='any'||(filter.kind==='single')===!!Q[id].o)
 &&({all:true,new:!S.res[id],wrong:S.res[id]<0,stars:!!S.stars[id]})[filter.status]);
 at=Math.max(0,list.indexOf(select));
 if(filter.status==='wrong')for(const id of list)retry[id]=true;
 grid=false;pool(true);
}
function begin(status='all',topic='',select=''){
 filter={status,topic,ch:topic[0]||'',kind:'any'};
 rebuild(select);
}
function selectBox(id,desc,items,val){
 return '<select id="'+id+'" aria-label="'+desc+'">'+items.map(([k,v])=>'<option value="'+k+'"'+(k===val?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
}
function pool(reset=false){
 const prev=reader.scrollTop||0;
 start('pool');
 const id=list[at],q=Q[id],seen=!!S.res[id]&&!retry[id],choice=seen?Math.abs(S.res[id])-1:drafts[id],open=seen||(q&&!q.o&&revealed[id]);
 if(id&&S.pos!==id){S.pos=id;save()}
 const filters=`<section class="panel box">
  <div class="spread" style="margin-bottom:14px"><h2>专项题库 <small>· 共 180 题</small></h2><div class="row">${S.pos&&!id?btn('resume','接着练','','link'):''}${btn('shuffle','随机排序','','link',list.length>1?'':'disabled')}</div></div>
  <div class="filters">${selectBox('ch','按章节筛选',[['','全部章节'],...chapters.map((x,n)=>[String(n+1),n+1+' · '+x])],filter.ch)}
   ${selectBox('topic','按知识点筛选',[['','全部知识点'],...topics.filter(t=>!filter.ch||t.id[0]===filter.ch).map(t=>[t.id,t.name])],filter.topic)}
   ${selectBox('kind','按题型筛选',[['any','全部题型'],['single','单选题'],['paper','手写自评']],filter.kind)}
  </div><div class="spread filterrow"><div class="row" style="gap:5px">${[['all','全部'],['new','未做'],['wrong','错题'],['stars','收藏']].map(([k,v])=>btn('filter',v,k,'pill'+(k===filter.status?' picked':''))).join('')}</div>${btn('grid',grid?'收起题号':'选题号', '', 'link',id?'':'disabled')}</div>
  ${grid?'<div class="counts">'+list.map((z,i)=>btn('at',i+1,String(i),(S.res[z]?(S.res[z]>0?'ok':'err'):'')+(i===at?' current':''))).join('')+'</div><p class="small" style="margin-top:12px">绿色为已答对，橙色为待复习，灰色为未做。</p>':''}
 </section>`;
 let card='';
 if(!q){
   const msg={all:'当前条件没有匹配的题目。',wrong:'当前范围没有错题。',stars:'当前范围还没有收藏。点题目右上角的星标就能收藏。',new:'当前范围的题目都做过了。'};
   card=`<div class="panel box stack"><p>${msg[filter.status]}</p><div>${btn('tab','全部练习','pool','button soft')}</div></div>`;
 }else{
   const letters='ABCD',passed=S.res[id]>0,star=S.stars[id];
   const opts=q.o?'<div class="opts">'+q.o.map((o,i)=>{
     const state=seen?(q.a===i?' right':choice===i?' miss':''):choice===i?' selected':'';
     return btn('pick','<b>'+letters[i]+'</b><span>'+fmt(o)+'</span>',i,'opt'+state,'aria-pressed="'+(choice===i)+'"'+(seen?' disabled':''));
   }).join('')+'</div>':'<p class="tip">先在纸上写出关键步骤和结果，展开解析后给自己判分。</p>';
   const tags='<div class="row tags"><small>知识点</small>'+q.tags.map(t=>btn('tag',esc(T[t].name)+icon('arrow',13),t,'tag')).join('')+'</div>';
   const explain=open?`<section class="reveal" id="solution" aria-live="polite">
   ${!seen?'':'<div class="verdict'+(passed?'':' no')+'">'+(q.o?((passed?'答对了':'记入错题')+'　正确答案 '+letters[q.a]+(passed?'':'，你选了 '+letters[choice])):(passed?'已掌握这道题':'已记入错题'))+'</div>'}
   <h2 class="label">${q.o?'解题步骤':'参考解法'}</h2>${steps(q.s)}
   ${seen?'':'<div class="row footactions">'+btn('grade','还需练习','-5','button bad')+btn('grade','做对了','5','button good')+'</div>'}
   </section>`:'';
   const action=seen?btn('redo','重做本题','','button soft'):q.o?btn('submit','提交答案','','button solid',choice==null?'disabled':''):!open?btn('reveal','查看步骤','','button solid'):'';
   card=`<article class="panel box" id="question">
   <div class="spread"><div class="crumb">${q.o?'单选题':'手写自评'} · 第 ${at+1} / ${list.length} 题</div>${btn('star',icon('star',17,star)+(star?'已收藏':'收藏'),'', 'link','aria-pressed="'+!!star+'"')}</div>
   <div class="track" style="margin-top:9px"><i style="width:${(at+1)/list.length*100}%"></i></div>
   <div class="qbody">${fmt(q.q)}</div>${opts}${tags}${explain}
   <div class="spread footactions">${btn('step','上一题','-1','button',at?'':'disabled')}${action}${at+1<list.length?btn('step','下一题','1',seen?'button solid':'button'):btn('summary','练习小结','','button')}</div>
   </article>
   <div class="spread small"><span>第 ${id[0]} 章 · ${chName(id)}</span><span>总题号 ${q.num} / 180</span></div>`;
 }
 main.innerHTML='<div class="practice stack">'+filters+card+'</div>';
 for(const k of ['ch','topic','kind'])el(k).onchange=e=>{
   filter[k]=e.target.value;
   if(k==='ch')filter.topic='';
   if(k==='topic'&&filter.topic)filter.ch=filter.topic[0];
   rebuild();
 };
 if(!reset)reader.scrollTop=prev;
}
function summary(){
 start('pool');
 const ok=list.filter(id=>S.res[id]>0).length,err=list.filter(id=>S.res[id]<0).length;
 main.innerHTML=`<section class="panel box stack practice"><h1>练习小结</h1><p>本组 ${list.length} 题，按每题最近一次判分统计。</p>
 <div class="track"><i style="width:${100*ok/list.length}%"></i></div>
 <p>已答对 ${ok} 题　待复习 ${err} 题　未做 ${list.length-ok-err} 题</p>
 <div class="row">${btn('summaryBack','返回题目')}${err?btn('retryList','重练本组错题','','button soft'):''}${btn('tab','回知识树','tree','button solid')}</div></section>`;
}
function grade(x){
 const id=list[at];S.res[id]=x;delete drafts[id];delete retry[id];delete revealed[id];save();pool();
 el('solution').scrollIntoView({block:'nearest'});
}
function route(act,v){
 const id=list[at],q=Q[id];
 switch(act){
  case 'tab':window.jump(v);break;
  case 'folder':folder=query.trim()?v:folder===v?'':v;query='';el('search').value='';branches();break;
  case 'topic':showTopic(v,returnTo);break;
  case 'move':{const t=topics[T[current].i+Number(v)];if(t){query='';showTopic(t.id,returnTo)}break}
  case 'done':{
    const y=reader.scrollTop,sy=el('side').scrollTop;
    if(S.done[v])delete S.done[v];else S.done[v]=true;
    save();tree(detail);el('side').scrollTop=sy;reader.scrollTop=y;break;
  }
  case 'lab':query='';showTopic(v,'gallery',true);break;
  case 'goLab':el('lab').scrollIntoView({block:'start'});break;
  case 'knowledge':reader.scrollTop=0;break;
  case 'tag':query='';showTopic(v,'pool');break;
  case 'back':if(returnTo==='pool'){pool(true);el('question').scrollIntoView({block:'nearest'})}else gallery();break;
  case 'practice':begin('all',v);break;
  case 'resume':window.jump('resume');break;
  case 'grid':grid=!grid;pool();break;
  case 'at':at=+v;grid=false;pool(true);break;
  case 'step':if(list[at+Number(v)]){at+=Number(v);grid=false;pool(true)}break;
  case 'filter':filter.status=v;rebuild();break;
  case 'shuffle':{
    for(let i=list.length-1;i>0;--i){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
    at=0;grid=false;pool(true);break;
  }
  case 'pick':if(q.o&&(!S.res[id]||retry[id])){drafts[id]=+v;pool()}break;
  case 'submit':if(q.o&&drafts[id]!=null)grade((drafts[id]===q.a?1:-1)*(drafts[id]+1));break;
  case 'star':if(S.stars[id])delete S.stars[id];else S.stars[id]=true;save();pool();break;
  case 'reveal':revealed[id]=true;pool();el('solution').scrollIntoView({block:'nearest'});break;
  case 'grade':if(!q.o&&revealed[id])grade(+v);break;
  case 'redo':retry[id]=true;delete drafts[id];delete revealed[id];pool(true);break;
  case 'summary':summary();break;
  case 'summaryBack':pool(true);break;
  case 'retryList':list=list.filter(z=>S.res[z]<0);for(const z of list)retry[z]=true;at=0;grid=false;filter.status='wrong';pool(true);break;
 }
}
document.addEventListener('click',e=>{
 if(!e.target.closest('details'))el('scope').open=false;
 const b=e.target.closest('button[data-act]');if(b&&!b.disabled)route(b.dataset.act,b.dataset.v);
});
window.jump=v=>{
 const [target,id]=String(v).split(':');
 returnTo='';query='';
 if(target==='gallery')gallery();
 else if(target==='k'&&T[id])showTopic(id);
 else if(target==='c'&&Q[id]){if(S.res[id]<0)retry[id]=true;begin('all','',id)}
 else if(target==='resume'&&Q[S.pos])begin('all','',S.pos);
 else if(target==='resume'&&T[S.last])showTopic(S.last);
 else if(target==='wrong'||target==='stars')begin(target);
 else if(target==='pool')begin('all','',S.pos);
 else {folder=window.innerWidth<=760&&!detail?'':current[0];tree(false)}
};
tree(false);

import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validData} from './validate.mjs';
import basics from './math12.mjs';
import methods from './math34.mjs';
import integrals from './math56.mjs';
const chapters=['函数、极限与连续','导数与微分','中值定理与导数应用','不定积分','定积分','定积分的应用'];
const topics=[...basics,...methods,...integrals];
const json=x=>JSON.stringify(x).replace(/</g,'\\u003c');
function plain(x){
 const symbols={int:'∫',le:'≤',ge:'≥',ne:'≠',to:'→',infty:'∞',sqrt:'√',pi:'π',cdot:'·',Delta:'Δ',theta:'θ',xi:'ξ',sim:'∼',sum:'∑',cup:'∪',times:'×',varepsilon:'ε'};
 let text=x.replace(/\$|\\(?:left|right|,)/g,'');
 for(let n=0;n<5;n++)text=text.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1)/($2)');
 return text.replace(/\\([a-zA-Z]+)/g,(_,k)=>symbols[k]||k+' ').replace(/[{}]/g,k=>k==='{'?'(':')').replaceAll('\\','');
}
export function installMath(page,read){
 const render=read('math-render.js'),charts=read('math-charts.js'),ui=read('math-ui.js');
 const {fmt,labs,picture}=new Function(render+'\n'+charts+'\nreturn {fmt,labs,picture};')();
 const ids=new Map(topics.map(t=>[t.id,t.name])),rows=[],questions=new Set();
 if(ids.size!==45||topics.length!==45||Object.keys(labs).length!==19)throw Error('Unexpected calculus scope');
 function check(s){
  if(!s||typeof s!=='string'||s.split('$').length%2===0)throw Error('Text or formula delimiters: '+s);
  fmt(s);
 }
 for(const t of topics){
  if(t.qs.length!==4||!t.points.length)throw Error(t.id);
  [t.name,t.cue,...t.points,t.trap].forEach(check);
  rows.push(['k',t.id,'第 '+t.id[0]+' 章 · '+chapters[t.id[0]-1],t.name,plain(t.cue)]);
  t.qs.forEach((q,i)=>{
    const id=t.id+(i+1);
    if(!validData({'desk.mathB.v1':json({last:t.id,pos:id})})||!q.tags.includes(t.id)||q.tags.some(x=>!ids.has(x))||!q.s.length||questions.has(q.q))throw Error('Invalid item '+id);
    if(i<3?!(q.o&&q.o.length===4&&new Set(q.o).size===4&&Number.isInteger(q.a)&&q.a>=0&&q.a<4):!!q.o)throw Error('Check options '+id);
    questions.add(q.q);
    [q.q,...(q.o||[]),...q.s].forEach(check);
    rows.push(['c',id,t.name+' · '+(i<3?'单选 '+(i+1):'手写自评'),plain(q.q),q.tags.slice(1).map(x=>ids.get(x)).join(' ')]);
  });
 }
 for(const [id,[,,lo,hi,init]] of Object.entries(labs)){
  if(!ids.has(id))throw Error('Invalid lab link '+id);
  for(const v of [lo,hi,init]){
   const {svg,metric}=picture(id,v);if(!metric||/NaN|undefined|Infinity/.test(svg+metric))throw Error('Bad graph '+id);
  }
 }
 const code=[render,charts,ui].join('\n');
 new Function(code);
 const html=read('math-page.html').replace('@@DATA@@',()=>json({chapters,topics})).replace('@@LOGIC@@',()=>code);
 writeFileSync('public/math.html',html);
 const version=createHash('sha256').update(html).digest('hex').slice(0,12);
 function edit(old,value){
  if(!page.includes(old))throw Error('Missing shell section: '+old);
  page=page.replace(old,()=>value);
 }
 page=page.replaceAll('三科复习','四科复习').replaceAll('三门课程','四门课程');
 edit('data-to="home">总览</button>','data-to="home">总览</button><button data-to="c">高数 B</button>');
 edit('const names={home:',"const names={c:'高等数学 B',home:");
 edit('const moduleOf={m:',"const moduleOf={c:'c',k:'c',m:");
 edit('const storeKeys={m:',"const storeKeys={c:'desk.mathB.v1',m:");
 edit("const icons={\n user:","const icons={\n c:'M4 3v17h17M7 16C12 15 14 5 20 4M8 5l12 12',\n user:");
 edit("const m=state('m'),e=state('e'),","const c=state('c'),m=state('m'),e=state('e'),");
 edit("if(t==='m'&&(m.marks","if(t==='c'){if((c.res||{})[id]<0)r.add(key);if((c.stars||{})[id])s.add(key)}\n  if(t==='m'&&(m.marks");
 edit('return {r,s,m,e,a,j}','return {r,s,m,e,a,j,c}');
 edit('const {r,m,e,a,j}=flags()','const {r,m,e,a,j,c}=flags()');
 edit('n=jj+Object.keys(e.seen','n=jj+total(c.res)+Object.keys(e.seen');
 edit('/ 597 道题','/ 777 道题');
 edit('const entries=[',`const entries=[
  ['c','上册 · 6 章','已练习',total(c.res),180,[['m','知识树','45 点','c','tree'],['plan','专项题库','180 题','c','pool'],['graph','互动演示','19 个','c','gallery'],['repeat','错题重练',Object.values(c.res||{}).filter(v=>v<0).length+' 题','c','wrong']]],`);
 edit('f.srcdoc=apps[k];',"if(k==='c')f.src='math.html?v="+version+"';else f.srcdoc=apps[k];");
 edit("if(k==='e')v='resume';","if(k==='e'||k==='c')v='resume';");
 edit("['m','q','g','j'].includes(t)","['m','q','g','j','c'].includes(t)");
 edit("['all','m','e','j'].map","['all','c','m','e','j'].map");
 edit("const studyViews={},pending={},ready={};","items.push(..."+json(rows)+");\nconst studyViews={},pending={},ready={};");
 edit("window.studyReady();</script>",`window.studyReady();
function openMathLink(){if(window.location&&window.location.hash==='#math')openPage('c','tree')}
window.addEventListener('hashchange',openMathLink);openMathLink();</script>`);
 edit("let combined=[names[group(moduleOf[t])],","let combined=[moduleOf[t]==='c'?'高数 高数B 高等数学B 上册':'',names[group(moduleOf[t])],");
 edit('以及经济学、读图自测和军理的错题','以及高数、经济学、读图自测和军理的错题');
 edit('点击经济学卡片、图谱或军事理论题目的星标','点击高数习题、经济学卡片、图谱或军事理论题目的星标');
 edit('<h3>经济学范围</h3>','<h3>高数 B 上册</h3><p>从函数、极限与连续到定积分的应用，共 45 个知识点，不含微分方程。手写题请先在纸上计算，再对照解析自评。题下标签可跳回考点，选“返回原题”继续作答。</p><h3>经济学范围</h3>');
 const old=page.match(/<section id="bankNews"[\s\S]*?<\/section>/)[0];
 edit(old,`<section id="bankNews" aria-label="高数更新公告"><div><time datetime="2026-12-27">更新公告　12 月 27 日</time><strong>高等数学 B 上册已上线</strong><span>45 个知识点 · 180 道练习 · 19 个互动演示</span></div>
 <div class="actions"><button data-to="c" data-v="gallery">看互动演示</button><button data-to="c" data-v="tree">打开知识树</button></div></section>`);
 edit('<section id="supplement">',`<div class="historyShort"><span>军事理论 · 新增 81 题</span><button data-to="j" data-v="t">练判断题</button><button data-to="j" data-v="history">只练新题</button></div><section id="supplement">`);
 edit('</style>',`
.c{--c:#5945b6;--t:#eeeaff;--s:#f7f5ff}
#bankNews{border-color:#dedbf3;background:#f0edfe;color:#392d79}
#bankNews span,#bankNews time{color:#60588b}
#bankNews button{color:#54449a;border-color:#d9d3f5}
#bankNews button:last-child{background:#5945b6;border-color:#5945b6}
.historyShort{display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:12px;padding:5px 10px;font-size:14px;color:#25604e;flex-wrap:wrap}
.historyShort span{margin-right:auto}.historyShort button{font-weight:600;min-height:38px}
@media(min-width:1050px){.courses{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.course{padding:19px 17px 12px}.coursehead{gap:11px}.coursehead strong{font-size:1.17rem}.coursehead small{font-size:.81rem}.symbol{width:45px;height:45px}.line{gap:8px}}
@media(min-width:821px) and (max-width:1049px){.courses{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:821px) and (max-width:1190px){nav{gap:12px}.bar{gap:9px;width:96%}.tools{gap:3px}#finder span{display:none}nav button{font-size:.92rem}}
@media(max-width:540px){nav button{font-size:clamp(12px,3.47vw,14px);padding:0 1px}.historyShort{font-size:13px;gap:9px;padding:0 4px}.filters{flex-wrap:wrap}}
</style>`);
 console.log('Calculus B',questions.size,'exercises,',Buffer.byteLength(html),'bytes, lazy loaded');
 return page;
}

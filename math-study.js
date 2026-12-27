'use strict';
const labelKind={single:'单选',blank:'填空',calc:'计算',proof:'证明',apply:'应用'},levels=['','基础','提高','冲刺'];
const cachePart={},loading={};
let pendingDraw=null,chartsActive=false,orbit,picture,round,colors,labs,clock=null;
function requirePart(which,after){
 if(cachePart[which])return true;
 pendingDraw={which,after};
 main.innerHTML='<div class="panel box stack"><h2>正在加载'+(which==='labs'?'互动演示':'第 '+which+' 章习题')+'…</h2><div>'+btn('tab','回知识树','tree','link')+'</div></div>';
 if(!loading[which]){
  const script=document.createElement('script');
  script.src='math-'+which+'.js?v='+chunks[which];script.async=true;loading[which]=script;
  function problem(){
   if(cachePart[which]||loading[which]!==script)return;
   delete loading[which];script.remove();
   if(pendingDraw&&pendingDraw.which===which)main.innerHTML='<div class="panel box stack"><p>内容还没加载成功。请检查网络后重试，学习记录会保留。</p><div>'+btn('retryPart','重新加载','','button solid')+'</div></div>';
  }
  script.onerror=problem;script.onload=problem;
  document.head.appendChild(script);setTimeout(problem,16000);
 }
 return false;
}
function coursePart(which,payload){
 if(which==='labs'){({picture,colors,orbit,round,labs}=payload)}
 else for(const [id,q] of Object.entries(payload))if(Q[id])Object.assign(Q[id],q);
 cachePart[which]=true;
 if(pendingDraw&&pendingDraw.which===which){const fn=pendingDraw.after;pendingDraw=null;fn()}
}
function chartPanel(id,practice,focus){
 const target=el('lab');
 if(!chartsActive&&!focus){
  target.innerHTML=`<div class="preview spread"><div><small>互动演示</small><h3>${labs[id][0]}</h3></div>${btn('goLab',icon('play')+'打开演示','','button soft')}</div>`;return;
 }
 if(!requirePart('labs',()=>tree(true,true)))return;
 chartsActive=true;mountLab(id,practice);
 if(id==='6a'){
  const controls=el('orbitTools'),box=el('plot'),slider=el('slider');
  const refresh=()=>{const f=picture(id,Number(slider.value));box.innerHTML=f.svg;el('metric').textContent=f.metric};
  const config=()=>{
   controls.innerHTML='<div class="row">'+['绕 x 轴','绕 y = −1','绕 y 轴'].map((l,i)=>btn('axis',l,i,'pill'+(orbit.axis===i?' picked':''))).join('')+'</div><p class="small" style="margin-top:8px">'+['外半径 x，内半径 x²。沿 x 从 0 积到 1。','外半径 x + 1，内半径 x² + 1。沿 x 从 0 积到 1。','水平切片，外半径 √y，内半径 y。沿 y 从 0 积到 1。'][orbit.axis]+'</p>';
  };
  config();
  controls.onclick=e=>{const b=e.target.closest('button[data-act="axis"]');if(b){orbit.axis=+b.dataset.v;config();refresh()}};
  box.style.touchAction='none';box.style.cursor='grab';let grip;
  box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);grip=[e.clientX,e.clientY,orbit.az,orbit.fall]};
  box.onpointermove=e=>{if(!grip)return;orbit.az=grip[2]+(e.clientX-grip[0])*.012;orbit.fall=Math.max(-1.5,Math.min(1.5,grip[3]+(e.clientY-grip[1])*.012));refresh()};
  box.onpointerup=box.onpointercancel=()=>{grip=null};
  const reset=el('resetLab').onclick;el('resetLab').onclick=()=>{Object.assign(orbit,{az:.55,fall:.32,axis:0});config();reset()};
 }
 if(focus)target.scrollIntoView({block:'start'});
}
const guideRows={
 '极限':[
 ['15','代入得到 0/0，有多项式或根式','先分解因式或乘共轭式，约去导致分子分母同时为零的因子。','如 (√(1+x)−1)/x，乘共轭后只剩 1/(√(1+x)+1)。'],
 ['17','乘除中遇到小角、指数或对数','标出趋于零的内层，逐个比较同阶因子。','sin(3x)/ln(1+2x) 中，两项分别等价于 3x 与 2x。'],
 ['33','作差后首项抵消','展开到第一个不被抵消的非零项。分母的阶数告诉你需保留几阶。','x−sin x 的一次项消失，第一项为 x³/6。'],
 ['1c','0 乘无穷，或无穷减无穷','积式先改作商，差式先尝试通分、提取主项或有理化。','x ln x 可写成 ln x 除以 1/x，然后检查洛必达法则条件。'],
 ['16','底数趋于 1，指数无界','正底数先看指数乘以底数与 1 的差，再判断是否适用重要极限。','(1+3x) 的 2/x 次幂，指数乘以 3x 得 6，极限为 e⁶。'],
 ['32','仍是 0/0 或无穷比无穷','核对可导、分母导数非零等条件，分别求导；再用一次前重新判型。','(eˣ−1)/x 在零点可通过 eˣ/1 求极限。'],
 ['1a','由上一项定义下一项','先证有界且单调，再在递推式两侧取极限。','根式递推先试不动点，再用归纳法证界。'],
 ['51','求和中反复出现 k/n','尝试提取 1/n，剩下的式子看成函数在各分点的值。','Σ(k/n)²/n 从 k=1 加到 n，极限就是在 [0,1] 上积分 x²。']
 ],
 '求导与证明':[
 ['21','接缝处问可导或求参数','先用连续性列方程，再让左右导数相等。','左右函数值相等，但斜率不同，会留下尖角。'],
 ['25','x 和 y 混在一个方程里','两边对 x 求导，带 y 的项别漏乘 y′。','x²+y²=1 在 y≠0 处给出 y′=−x/y。'],
 ['2a','知道原函数，要求反函数的斜率','先找到对应自变量，再算原函数导数的倒数。','y=x²，x>0，在输出 4 处求反函数导数，要先回到 x=2。'],
 ['26','底数和指数都含变量','正底数取对数，求导后乘回原函数。','对 x 的 x 次幂取对数，得到 x ln x。'],
 ['3c','证明存在某个中值点','从目标导数关系猜辅助函数，验两端是否等高。','想得到 f′(ξ)=2ξ，可试 F(x)=f(x)−x²。'],
 ['38','证明不等式或根唯一','先移项构造差函数，再看单调性、极值和端点。','证明 eˣ≥1+x，可考察 eˣ−1−x 的最小值。'],
 ['3e','参数影响单调区间','先看导数的零点随参数怎样合并或消失，再分情况画符号表。','导数 3(x²−a) 需要以 a=0 分界。']
 ],
 '积分':[
 ['42','内层函数旁边有它的导数','试凑微分，把剩余部分全换成新变量。','2x cos(x²) 里把 2x dx 合并成 d(x²)。'],
 ['45','多项式乘指数、三角或对数','选求导后简化的项为 u，容易积分的部分为 dv。','x eˣ 取 u=x，dv=eˣ dx。'],
 ['44','根式里是平方差','尝试三角代换，写清角度范围再开方。','√(4−x²) 可设 x=2 sin t，取 cos t≥0。'],
 ['46','分子、分母都是多项式','先除法降次，再因式分解或拆成分母导数和常数项。','(2x+3)/(x²+1) 可拆成对数与反正切两项。'],
 ['57','对称区间、周期或关于中点互补','先验可积性和奇偶性，再考虑对称换元。','在 [0,π] 上，换 x 为 π−x 后 sin x 保持不变。'],
 ['54','上限或下限随 x 变化','上限项减下限项，各乘端点导数。若被积函数也含 x，先拆开。','上限 x² 的导数是 2x，整个结果不能漏掉它。'],
 ['58','积分端点无穷或内部有瑕点','先分段写成极限，分别判敛，再决定能否求值。','1/x 在 [−1,1] 的两侧都发散，不能靠奇偶性抵消。'],
 ['6a','区域绕某条直线旋转','先画旋转轴，垂直切片用外圆减内圆；平行切片考虑柱壳。','绕 y=−1 时，半径是到该直线的距离。']
 ]};
let routeGroup='极限',guideIndex=-1,formChapter='',formQuery='';
function guide(){
 start('guide');
 const z=guideRows[routeGroup];
 main.innerHTML=`<div class="practice stack"><div class="bigintro"><div><h1>这道题从哪一步开始？</h1><p>先看题型，再选最符合题干的特征。</p></div>${btn('tab','查公式','formulas')}</div>
 <section class="panel box stack"><div class="row">${Object.keys(guideRows).map(k=>btn('family',k,k,'pill '+(routeGroup===k?'picked':''))).join('')}</div>
 <div class="flow">${z.map(([id,label,action,ex],i)=>btn('branch','<span>'+label+'</span>'+icon('right'),i,'branch'+(i===guideIndex?' on':''),'aria-expanded="'+(i===guideIndex)+'"')+(i===guideIndex?`<div class="reason stack" id="reason"><h3>${T[id].name}</h3><p>${action}</p><p class="tip">${ex}</p><p class="note">易错点　${fmt(T[id].trap)}</p><div class="row">${btn('ref','看考点',id,'button soft')}${btn('practice','练同类题',id,'button solid')}</div></div>`:'')).join('')}</div></section></div>`;
 if(guideIndex>=0)el('reason').scrollIntoView({block:'nearest'});
}
function formulas(){
 start('formulas');
 main.innerHTML=`<div class="practice stack"><section class="panel box stack"><div class="spread"><h1>考前公式速查</h1>${btn('tab','怎么选方法','guide','link')}</div>
 <label class="search">${icon('search',17)}<input type="search" aria-label="查公式" id="formulaQ" placeholder="搜索概念、公式或题型" value="${esc(formQuery)}"></label>
 <div class="row">${['全部','极限','求导','应用','不定积分','定积分','积分应用'].map((z,i)=>btn('formChapter',z,i||'','pill '+(String(i||'')===formChapter?'picked':''))).join('')}</div></section>
 <div class="stack" id="formulaRows"></div></div>`;
 function fill(){
   const result=topics.filter(t=>(!formChapter||t.id[0]===formChapter)&&[t.name,t.cue,t.form,t.points.join(' ')].join(' ').toLowerCase().includes(formQuery.trim().toLowerCase()));
   el('formulaRows').innerHTML=result.map(t=>`<section class="panel box compact"><div class="spread"><h3>${esc(t.name)} ${t.extra?'<small>拓展</small>':''}</h3>${btn('ref','回考点'+icon('arrow',13),t.id,'link')}</div><div class="formula">${fmt(t.form)}</div></section>`).join('')||'<p class="tip">没有匹配结果，试试“换元”或“极限”。</p>';
 }
 fill();el('formulaQ').oninput=e=>{formQuery=e.target.value;fill()};
}

const todayNumber=()=>Math.floor((Date.now()+28800000)/86400000);
function remember(id,v){
 S.res[id]=v;
 const d=todayNumber(),old=S.queue[id];
 if(v<0)S.queue[id]=d*10;
 else if(old!=null&&Math.floor(old/10)<=d){
  const k=old%10;
  if(k>=3)delete S.queue[id];else S.queue[id]=(d+[1,3,7][k])*10+k+1;
 }
}
const dueList=()=>all.filter(id=>S.res[id]<0||Math.floor(S.queue[id]/10)<=todayNumber());
function mix(array){
 for(let i=array.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[array[i],array[j]]=[array[j],array[i]]}
 return array;
}
const planNames=['函数与极限','求导与微分','中值定理与导数应用','不定积分','定积分','面积、体积与应用','限时模拟与回看错题'];
const planTasks=['先判型再计算。单独写出一道递推数列的有界性证明。','把复合求导、隐函数和分段可导各做一遍。','写出一条辅助函数，再画一张导数符号表。','做题前先判断用凑微分、分部还是代换。','核对变限求导的端点项，检查反常积分的收敛条件。','先画图再列式。试着为同一区域换一根旋转轴。','完成一套模拟卷，对照解析找出第一处失分步骤。'];
let includeExtra=false,hubPage='exam',blind=false,exam=null,confirming=false,examResult=null;
function hub(){
 if(exam)return paperView();
 start('hub');
 const attempts=all.filter(id=>S.res[id]),n=attempts.length,nErr=wrong(),due=dueList(),scores=Object.entries(S.scores).sort((a,b)=>Number(b[0])-Number(a[0]));
 const weak=topics.map(t=>{
   const tried=t.qs.filter(q=>S.res[q.id]),err=tried.filter(q=>S.res[q.id]<0).length;
   return {t,n:tried.length,err};
 }).filter(x=>x.err).sort((a,b)=>b.err-a.err||a.n-b.n);
 let body='';
 if(hubPage==='exam'){
 body=`<div class="panel box stack"><div class="spread"><h2>限时模拟</h2>${btn('extra',includeExtra?'含拓展题':'仅主线', '', 'pill on')}</div>
 <p class="tip">六章混合组卷，满分 100 分，按题均分。选择题自动判分，手写题在纸上完成，交卷后逐题自评。练习卷为自编，未套用校内试卷分值。</p>
 <div class="paperGrid">${[[20,'快速自测','10 题'],[60,'综合模拟','20 题'],[90,'完整练习','20 题']].map(([m,title,n])=>btn('startPaper','<b>'+title+'</b><small>'+n+' · '+m+' 分钟</small>',m,'paperChoice')).join('')}</div>
 <div class="spread"><p class="small">开始即计时。离开页面后继续计时，到时锁卷。</p>${btn('blind','无提示混练 · 10 题','','button soft')}</div></div>
 <section class="panel box stack"><h2>模拟记录 <small>最近 10 次</small></h2>${scores.length?scores.slice(0,10).map(([time,[total,n,m]])=>'<div class="spread"><span>'+new Date(+time).toLocaleDateString('zh-CN')+' · '+m+' 分钟</span><small>'+n+' / '+total+' 题正确</small><b class="tone">'+Math.round(n*100/total)+' 分</b></div>').join(''):'<p class="tip">完成模拟卷并判分后，成绩会保存在这里。</p>'}</section>`;
 }else if(hubPage==='weak'){
 body=`<div class="panel box stack"><div class="spread"><h2>间隔复习</h2>${btn('due','复习到期题 · '+due.length,'','button solid',due.length?'':'disabled')}</div>
 <p class="tip">错题立即进入待复习。改对后，依次间隔 1、3、7 天复习。到期答对才进入下个间隔，答错则重新开始。</p><div class="row">${btn('tab','全部错题 · '+nErr,'wrong','button soft')}${btn('tab','收藏 · '+count(S.stars),'stars','button soft')}</div></div>
 <div class="panel box stack"><h2>薄弱知识点</h2><p class="small">按每道题最近一次结果统计，优先显示错题多的知识点。未练习的题不计入正确率。</p>
 ${weak.map(({t,n,err})=>`<div class="weak"><div class="spread"><b>${t.name}</b>${btn('weak','练错题 '+icon('right'),t.id,'link')}</div>
 <div class="track"><i style="width:${(n-err)/n*100}%"></i></div><small>做过 ${n} 题 · 答错 ${err} 题 · 正确率 ${Math.round((n-err)/n*100)}%</small></div>`).join('')||'<p class="tip">目前没有待订正的错题。试试无提示混练，看看哪些题还需要复习。</p>'}</div>`;
 }else{
 body=`<div class="panel box stack"><div class="spread"><h2>七天复习计划</h2><small>已完成 ${count(S.days)} / 7 天</small></div><div class="track"><i style="width:${count(S.days)*100/7}%"></i></div>
 ${planNames.map((z,i)=>`<section class="day"><span class="chipnum">0${i+1}</span><div><h3>${z}</h3><p class="tip">${planTasks[i]}</p><div class="row">${i===6?btn('hubPage','选试卷','exam','link'):btn('dayStudy','复习本章',i+1,'link')+btn('dayPractice','练 10 题',i+1,'link')}${btn('day',S.days[i+1]?'✓ 已完成':'标记完成',i+1,'pill '+(S.days[i+1]?'picked':''))}</div></div></section>`).join('')}</div>`;
 }
 main.innerHTML=`<div class="practice stack"><div class="bigintro"><div><h1>期末冲刺</h1><p>已练 ${n} 题　正确率 ${n?Math.round((n-nErr)/n*100)+'%':'—'}　今日待复习 ${due.length} 题</p></div>${btn('tab','查公式','formulas')}</div>
 <div class="row">${[['exam','模拟考试'],['weak','学情与复习'],['plan','七天计划']].map(([k,z])=>btn('hubPage',z,k,'pill '+(k===hubPage?'picked':''))).join('')}</div>${body}</div>`;
}
function paperSet(n){
 const kinds=['single','blank','calc','proof','apply'],quota=n===10?[3,2,3,1,1]:[6,4,6,2,2],result=[],freq={},levels=[0,0,0,0],used=new Set();
 const pickable=mix(all.filter(id=>includeExtra||!T[Q[id].topic].extra));
 const order=kinds.flatMap((k,i)=>Array(quota[i]).fill(k));
 for(const kind of order){
  const score=id=> (freq[id[0]]||0)*10+(used.has(Q[id].topic)?4:0)+(levels[Q[id].level]>=[0,.4*n,.4*n,.2*n][Q[id].level]?2:0);
  const id=pickable.filter(z=>!result.includes(z)&&Q[z].kind===kind).sort((a,b)=>score(a)-score(b))[0];
  if(!id)throw Error('题型不足');
  result.push(id);used.add(Q[id].topic);freq[id[0]]=(freq[id[0]]||0)+1;levels[Q[id].level]++;
 }
 return result;
}
function savePaper(){
 if(exam)S.paper=JSON.stringify(exam);else delete S.paper;
 save();if(parent.studyUpdateNotice)parent.studyUpdateNotice();
}
function launch(minutes){
 if(exam)return paperView();
 const ids=paperSet(minutes===20?10:20);
 exam={ids,at:0,until:Date.now()+minutes*60000,minutes,ans:{},marks:{},locked:false};confirming=false;
 savePaper();paperView();
}
function lock(){
 clearInterval(clock);
 if(!exam||exam.locked)return;
 exam.locked=true;confirming=false;exam.at=0;
 savePaper();reviewPaper();
}
function reviewPaper(){
 const next=exam.ids.findIndex(id=>exam.ans[id]===5&&!(id in exam.marks));
 if(next!==-1){exam.at=next;savePaper();return paperView()}
 let ok=0;const misses=[];
 for(const id of exam.ids){
   const v=exam.ans[id],q=Q[id];
   const correct=v===5?!!exam.marks[id]:!!v&&v===q.answer;
   remember(id,!v?-6:correct?v:-v);
   delete retry[id];delete drafts[id];delete revealed[id];
   if(correct)ok++;else misses.push(id);
 }
 const {minutes,ids,until}=exam;
 S.scores[until-minutes*60000]=[ids.length,ok,minutes];
 for(const id of Object.keys(S.scores).sort((a,b)=>b-a).slice(10))delete S.scores[id];
 examResult={ids,misses};exam=null;savePaper();start('hub');
 main.innerHTML=`<div class="practice stack"><div class="bigintro"><div><h1>本次得分　${100*ok/ids.length} 分</h1><p>答对 ${ok} / ${ids.length} 题 · 漏答和错题均已加入复习清单</p></div>${btn('tab','返回冲刺','hub')}</div>
 <div class="panel box stack"><h2>逐题回看</h2>${ids.map((id,i)=>btn('lookPaper','<span>'+(i+1)+'　'+T[Q[id].topic].name+'</span><small>'+(S.res[id]===-6?'未作答':S.res[id]>0?'答对':'待复习')+'</small>',i,'branch '+(S.res[id]>0?'positive':'tone'))).join('')}<div class="row">${misses.length?btn('redoPaper','重练本卷错题','','button solid'):''}${btn('hubPage','看薄弱点','weak','button soft')}</div></div></div>`;
}
function tickClock(){
 if(!exam||exam.locked)return;
 const s=Math.ceil((exam.until-Date.now())/1000);
 if(s<=0)return lock();
 const v=el('clock');if(v)v.textContent='剩余 '+Math.floor(s/60)+' 分 '+String(s%60).padStart(2,'0')+' 秒';
}
function paperView(){
 if(!exam)return hub();
 start('hub');
 const {ids,at:i,ans,locked}=exam,id=ids[i],q=Q[id],n=ids.length;
 if(!locked&&exam.until<=Date.now())return lock();
 if(locked&&(q.kind==='single'||ans[id]!==5||id in exam.marks))return reviewPaper();
 if(!requirePart(id[0],paperView))return;
 const selected=ans[id],num=Object.keys(ans).length;
 const content=locked?`<h2 class="label">对照步骤自评</h2>${steps(q.s)}<div class="row footactions">${btn('assess','有误或未完成','no','button bad')}${btn('assess','步骤与结果正确','yes','button good')}</div>`:
 q.o?'<div class="opts">'+q.o.map((o,j)=>btn('answer','<b>'+'ABCD'[j]+'</b><span>'+fmt(o)+'</span>',j+1,'opt'+(selected===j+1?' selected':''),'aria-pressed="'+(selected===j+1)+'"')).join('')+'</div>':
 '<p class="tip">请在纸上写下答案和步骤。完成后点下方按钮，交卷后按解析自评。</p>'+btn('answer',selected?'✓ 已在纸上作答，可点此取消':'已在纸上作答',5,'button '+(selected?'good':'soft')+' footactions');
 main.innerHTML=`<div class="practice stack"><div class="panel box"><div class="spread"><h2>${locked?'交卷后自评':'模拟考试'}</h2><b class="tone" id="clock">${locked?'还需判分 '+ids.filter(z=>ans[z]===5&&!(z in exam.marks)).length+' 题':''}</b></div>
 <p class="small">${locked?'已锁卷，选择题自动判分。':'已作答 '+num+' / '+n+' 题 · 切换页面不暂停计时'}</p>
 <div class="crumb footactions">第 ${i+1} 题 · ${labelKind[q.kind]}题 · ${100/n} 分</div><p class="qbody">${fmt(hideMethod(q.q))}</p>${content}
 ${locked?'':`<div class="spread footactions">${btn('examAt','上一题',i-1,'button',!i?'disabled':'')}${btn('checkPaper','交卷','','button soft')}${btn('examAt','下一题',i+1,'button solid',i===n-1?'disabled':'')}</div>
 ${confirming?'<div id="confirmPaper" class="reveal"><p>还有 '+(n-num)+' 题未作答。确认交卷后无法改答，未答题记 0 分。</p><div class="row footactions">'+btn('lock','确认交卷','','button solid')+btn('checkPaper','继续答题')+btn('exitPaper','放弃本次，不记成绩','','link')+'</div></div>':''}
 <div class="counts">${ids.map((z,j)=>btn('examAt',j+1,j,(ans[z]?'ok':'')+(i===j?' current':''))).join('')}</div>`}</div></div>`;
 if(!locked){clock=setInterval(tickClock,1000);tickClock();if(confirming)el('confirmPaper').scrollIntoView({block:'nearest'})}
}

const taps={};
function customSet(ids,isBlind=false,focus=0,redo=true){
 if(!ids.length)return hub();
 blind=isBlind;list=ids.slice();at=focus;grid=false;filter={status:'all',topic:'',ch:'',kind:'any',level:'',scope:''};
 for(const id of list){if(redo)retry[id]=true;else delete retry[id];delete drafts[id];delete revealed[id];delete taps[id]}
 pool(true);
}
function practicePrompt(id,q,open){
 if(open||blind)return '';
 const n=taps[id]||0;
 const clues=[T[q.topic].cue,...q.s.slice(0,-1)];
 return '<div class="clues">'+(n?steps(clues.slice(0,n)):'')+ (n<clues.length?btn('hint',n?'再看一步':'给我一点提示','','link'):'')+(n?btn('hideHints','收起提示','','link'):'')+'</div>';
}
function extraAction(act,v,id){
 switch(act){
 case 'retryPart':if(pendingDraw)pendingDraw.after();break;
 case 'branch':guideIndex=guideIndex===+v?-1:+v;guide();break;
 case 'family':routeGroup=v;guideIndex=-1;guide();break;
 case 'formChapter':formChapter=v;formulas();break;
 case 'ref':query='';showTopic(v,view);break;
 case 'hint':taps[id]=(taps[id]||0)+1;pool();break;
 case 'hideHints':delete taps[id];pool();break;
 case 'hubPage':hubPage=v;hub();break;
 case 'extra':includeExtra=!includeExtra;hub();break;
 case 'blind':customSet(mix(paperSet(10)),true);break;
 case 'due':customSet(dueList());break;
 case 'weak':begin('wrong',v);break;
 case 'day':{
  const old=reader.scrollTop;if(S.days[v])delete S.days[v];else S.days[v]=true;save();hub();reader.scrollTop=old;break;
 }
 case 'dayStudy':folder=v;query='';current=v+'1';returnTo='';tree(false);break;
 case 'dayPractice':customSet(mix(all.filter(id=>id[0]===v&&!T[Q[id].topic].extra)).slice(0,10));break;
 case 'startPaper':launch(+v);break;
 case 'answer':{
  if(!exam||exam.locked)break;
  const z=exam.ids[exam.at],prev=reader.scrollTop;
  if(exam.ans[z]===+v)delete exam.ans[z];else exam.ans[z]=+v;savePaper();paperView();reader.scrollTop=prev;break;
 }
 case 'examAt':if(exam&&!exam.locked&&exam.ids[+v]){exam.at=+v;confirming=false;savePaper();paperView()}break;
 case 'checkPaper':confirming=!confirming;paperView();break;
 case 'exitPaper':if(confirming&&exam&&!exam.locked){exam=null;confirming=false;savePaper();hub()}break;
 case 'lock':lock();break;
 case 'assess':if(exam&&exam.locked){exam.marks[exam.ids[exam.at]]=v==='yes';savePaper();reviewPaper()}break;
 case 'lookPaper':customSet(examResult.ids,false,+v,false);break;
 case 'redoPaper':customSet(examResult.misses);break;
 }
}

function hideMethod(text){
 return text.replace('，用夹逼法说明','，写出理由').replace(/用(?:取对数和洛必达法则|三角换元|两次分部积分|对称性|柱壳法|横切法)(?=求|计算)/g,'');
}

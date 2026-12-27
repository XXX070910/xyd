import {validData} from './validate.mjs';

// Apply the same deterministic edits to the Netlify and local base templates.
function swap(text, needle, value) {
  if (!text.includes(needle)) throw Error('Missing template fragment: '+needle.slice(0,80));
  return text.replace(needle, () => value);
}
const json = value => JSON.stringify(value).replace(/<\//g, '<\\/');
const normalize = text => text.normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase();
const signature = q => [normalize(q.q), ...q.o.map(normalize).sort()].join('|');

export function extendBank(apps, extra) {
  let j = apps.j;
  const raw = j.split('id="data" type="application/json">')[1].split('</script>')[0];
  const [Q, groups, pages] = JSON.parse(raw);
  // The original 390 positions are also keys in the users' progress records.
  if (Q.length!==390 || extra.length!==81) throw Error('Unexpected question count');
  const seen = new Set(Q.map(signature));
  const taken = new Set([25,26,36,50,57,61]); // duplicate PDF pages
  const counts = {s:0,m:0,t:0};
  for (const q of extra) {
    const key = signature(q);
    if (!Number.isInteger(q.hist) || q.hist<1 || q.hist>87 || taken.has(q.hist) ||
        !Object.hasOwn(counts,q.k) || seen.has(key) || !q.q.trim() ||
        q.o.length<2 || q.o.length>5 || q.o.some(o=>!o.trim()) ||
        !q.a || q.a!==[...'ABCDE'.slice(0,q.o.length)].filter(c=>q.a.includes(c)).join('') ||
        (q.k==='m' ? q.a.length<2 : q.a.length!==1) ||
        (q.k==='t' && q.o.join('/')!=='正确/错误')) throw Error('Check PDF page '+q.hist);
    taken.add(q.hist);
    seen.add(key);
    counts[q.k]++;
    Q.push(q);
  }
  const orders = {};
  for (const k of ['s','m','r','t']) orders[k]=Q.flatMap((q,i)=>q.k===k?[i]:[]);
  if (!validData({'desk.military.2026.v2':JSON.stringify({orders})})) throw Error('Bank and sync schema disagree');
  const edit = (needle,value) => { j=swap(j,needle,value); };
  edit(raw,json([Q,groups,pages]));
  edit("m:'多选题',r:'材料分析'", "m:'多选题',t:'判断题',r:'材料分析'");
  edit("const icons={", "const icons={t:'M3 12l5 5L21 4M3 21h18',");
  edit('</style>', '@media(max-width:620px){.tabs{flex-wrap:wrap}.tabs .tab[data-do="type"]{flex:1 0 40%;min-width:0;justify-content:center}}</style>');
  j=j.replaceAll('{s:0,m:0,r:0}','{s:0,m:0,r:0,t:0}');
  edit('let exam=S.exam', `// Preserve shuffled positions on the first load after a bank update.
for(const k of Object.keys(pools)){
 S.mode[k]=S.mode[k]||0;
 S.last[k]=S.last[k]||0;
 if(Array.isArray(S.orders[k])){
  const used=new Set(S.orders[k]);
  S.orders[k]=S.orders[k].concat(pools[k].filter(i=>!used.has(i)));
 }
}
let exam=S.exam`);
  edit("const qtype=q=>", "const qtype=q=>q.k==='t'?'判断题':");
  edit("v=qtype(q)==='单选题'?c:", "v=qtype(q)!=='多选题'?c:");
  edit("q.supp?'补充参考答案'", "(q.supp||q.ref)?'补充参考答案'");
  edit("const origin=q=>", "const origin=q=>q.hist?'历史习题 · '+label[q.k]+' · 原题 '+q.n:");
  edit('>原题 ${esc(q.n)}</span>', ">${q.hist?'历史卷 ':'原题 '}${esc(q.n)}</span>");
  edit(':source(q.k,q.p)+', ":q.hist?'《历史习题》· 第 '+q.hist+' 页 · 原题 '+q.n:source(q.k,q.p)+");
  edit("activeExam()?'':btn('photo'", "(activeExam()||q.hist)?'':btn('photo'");
  edit("case 'photo':photo(", "case 'photo':if(!Q[i].hist)photo(");
  edit("const info=q.supp?", "const info=q.hist?(q.check?'<div class=\"notice\">本题按课件判分，未纳入模拟考试。</div>':''):q.supp?");
  edit("subset?(subset.kind==='supp'?", "subset?(subset.kind==='history'?'新题专练':subset.kind==='supp'?");
  edit("((subset||{}).kind==='supp'?'':btn(exam?", "(['supp','history'].includes((subset||{}).kind)?'':btn(exam?");
  edit("if(v==='supp'){", `if(v==='history'){
  const list=Q.map((q,i)=>q.hist?i:-1).filter(i=>i>=0);
  const done={},draft={};
  for(const i of list){
   if(S.draft[i]!=null)draft[i]=S.draft[i];
   else if(S.res[i]){done[i]=true;draft[i]=S.res[i]==='-'?'':S.res[i]}
  }
  exam=null;subset={kind:'history',ids:list,pos:Math.max(0,list.findIndex(i=>!done[i])),draft,done};
  sheetPage=null;render();
 }else if(v==='supp'){`);
  edit("['s','m','r'].includes(v)", "['s','m','r','t'].includes(v)");
  edit("从单选、多选和一整组材料中随机组卷", "从单选、多选、判断和一整组材料中随机组卷");
  edit("let seq=[...draw('s',ns),...draw('m',remain-ns),...rs];", "const nt=Math.max(1,Math.round(remain/8));let seq=[...draw('s',ns-nt),...draw('m',remain-ns),...draw('t',nt),...rs];");
  edit("已合并单选、材料分析课件与 PDF 中的重复照片。保留了", "《历史习题》87 道题去重后新增 81 道，保留文字和页码。原题库的照片仍可查看。现有");
  edit("除三道注明补充的单选外", "《历史习题》单选第 10、21、27 题的答案在原图中缺失或不清晰，已在答题后标明补充依据。除标明补充的单选外");
  for(const [,attr,code] of j.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(!attr.includes('application/json'))new Function(code);
  }
  apps.j=j;
  return {added:extra.length,counts,total:Q.length,s:orders.s.length,m:orders.m.length};
}

export function applyAnnouncement(page,{added,counts,total,s,m}) {
  const edit=(needle,value)=>{page=swap(page,needle,value)};
  // Regenerate only the military part of the search index in memory. This
  // keeps the question text in exactly one place in the downloaded HTML.
  const raw=page.split('id="index">')[1].split('</script>')[0];
  edit(raw,json(JSON.parse(raw).filter(row=>row[0]!=='j')));
  const readBank=page.split('\n').find(line=>line.startsWith('const bank=JSON.parse(apps.j.'));
  edit(readBank,readBank.trimEnd().replace('const bank=','const [bank,passages]=').replace(/\[0\];$/,';')+`
bank.forEach((q,i)=>{
 const h=q.k==='r'?'材料 '+(q.g+1)+' · '+q.n:(q.hist?'历史习题 · ':'')+({s:'单选',m:'多选',t:'判断'})[q.k]+' · 原题 '+q.n;
 const detail=q.o.join(' ')+' '+(q.k==='r'?passages[q.g].title:'')+(q.supp||q.ref?' 补充参考答案':'');
 items.push(['j',String(i),h,q.q,detail]);
});`);
  edit('/ 516 道题','/ '+(516+added)+' 道题');
  edit("'390 题 · 8 组材料','已练习',jj,390,",`'${total} 题 · 8 组材料','已练习',jj,${total},`);
  edit("'单选题','209 题'",`'单选题','${s} 题'`);
  edit("'多选题','140 题'",`'多选题','${m} 题'`);
  edit('共 390 道练习',`共 ${total} 道练习。《历史习题》去掉 6 道重复题后新增 ${added} 道，收录文字和原页码`);
  const heading='<div class="sectionTitle"><h2>我的课程</h2>';
  edit('</style>',`
#bankNews{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin:18px 0 0;padding:16px 21px;border:1px solid #cce5db;border-radius:16px;background:#eaf6f1;color:#174e40}
#bankNews time{display:block;font-size:12px;color:#377263;font-weight:600;letter-spacing:.4px}
#bankNews strong{display:inline-block;font-size:18px;line-height:1.55;margin:2px 16px 0 0}
#bankNews span{display:inline-block;font-size:14px;color:#396356}
#bankNews .actions{display:flex;gap:8px;margin-left:auto}
#bankNews button{font-size:14px;font-weight:600;line-height:22px;padding:10px 16px;color:#185747;background:#fff;border:1px solid #c2ded2;border-radius:10px}
#bankNews button:last-child{background:#175a48;color:white;border-color:#175a48}
#bankNews button:hover{filter:brightness(.94)}
@media(max-width:600px){#bankNews{margin-top:12px;padding:13px 15px;gap:10px}#bankNews strong{display:block;font-size:17px;margin-right:0}#bankNews .actions{width:100%}#bankNews button{flex:1;padding:9px 6px}}
</style>`);
  edit(heading,`<section id="bankNews" aria-label="题库更新公告">
<div><time datetime="2026-12-27">更新公告　12 月 27 日</time><strong>军事理论新增 ${added} 题</strong><span>单选 ${counts.s} 道 · 多选 ${counts.m} 道 · 判断 ${counts.t} 道</span></div>
<div class="actions"><button data-to="j" data-v="t">练判断题</button><button data-to="j" data-v="history">只练新题</button></div>
</section>
`+heading);
  return page;
}

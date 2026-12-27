// Mount each course once per account snapshot. A stale frame may finish
// loading after a sync has invalidated it or after the user changed subjects.
function mountCourse(k,onReady){
 const status=$('lessonStatus'),retry=$('lessonRetry'),message=$('lessonText');
 status.hidden=!!ready[k];
 if(ready[k]){onReady();return}
 message.textContent='正在打开'+names[k]+'…';
 retry.hidden=true;
 if(studyViews[k])return;
 const f=document.createElement('iframe');
 studyViews[k]=f;
 f.title=names[k]+'练习区';
 f.name='study-'+k;
 f.style.visibility='hidden';
 const deadline=setTimeout(failed,20000);
 function failed(){
   clearTimeout(deadline);
   if(studyViews[k]!==f||ready[k])return;
   f.remove();delete studyViews[k];
   if(active!==k)return;
   message.textContent=names[k]+'暂时没能打开，请检查网络后重试。';
   retry.hidden=false;
 }
 f.onerror=failed;
 f.onload=()=>{
   if(studyViews[k]!==f||ready[k])return;
   try{if(typeof f.contentWindow.jump!=='function')return failed()}catch(err){return failed()}
   clearTimeout(deadline);
   ready[k]=true;
   f.style.visibility='';
   if(active===k)status.hidden=true;
   onReady();
 };
 f.src=apps[k];$('modules').appendChild(f);
}
function retryCourse(){
 if(active!=='home'&&!studyViews[active])openPage(active,pending[active]||'');
}

// Keep only IDs in the shell. Search loads text, never the course frames.
// Review and favorites need only the subjects containing the user's items.
const rowsByCourse={},lookupState={};
let indexProblem='';
for(const k of Object.keys(searchURLs))rowsByCourse[k]=[];
for(const row of items)rowsByCourse[moduleOf[row[0]]].push(row);
function refreshSearch(){
 if(panel.open&&$('query')&&$('hits'))populate();
}
window.studyIndex=(k,rows)=>{
 const dest=rowsByCourse[k];
 if(!dest||!Array.isArray(rows)||dest.length!==rows.length||rows.some(row=>!Array.isArray(row)||typeof row[1]!=='string'))return;
 rows.forEach((row,i)=>dest[i].splice(2,3,...row));
 lookupState[k]='done';
 refreshSearch();
};
function requestIndex(k){
 const node=document.createElement('script');
 lookupState[k]=node;
 node.src=searchURLs[k];node.async=true;
 function settled(){
   clearTimeout(timer);
   node.remove();
   if(lookupState[k]!==node)return;
   lookupState[k]='failed';
   refreshSearch();
 }
 const timer=setTimeout(settled,16000);
 node.onerror=node.onload=settled;
 document.head.appendChild(node);
}
function retryIndex(){
 for(const key of Object.keys(lookupState))if(lookupState[key]==='failed')delete lookupState[key];
 populate();
}
function ensureIndex(){
 const marked=kind==='find'?null:flags()[kind==='review'?'r':'s'];
 const need=Object.keys(searchURLs).filter(k=>!marked||rowsByCourse[k].some(([t,id])=>marked.has(t+':'+id)));
 for(const k of need)if(!lookupState[k])requestIndex(k);
 const failed=need.filter(k=>lookupState[k]==='failed');
 const waiting=need.some(k=>lookupState[k]!=='done'&&lookupState[k]!=='failed');
 indexProblem='';
 if(waiting){
   $('segments').innerHTML='';
   $('hits').innerHTML='<div class="searchStatus" role="status">正在加载'+(kind==='find'?'搜索索引':'复习清单')+'…</div>';
   return false;
 }
 if(failed.length)indexProblem='<div class="searchStatus" role="alert">'+failed.map(k=>names[k]).join('、')+'的索引加载失败。'+action('retryIndex','重试','soft')+'</div>';
 return true;
}

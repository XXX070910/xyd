(function(){
'use strict';
const sync=window.studySync,entry=$('accountBtn');
let page='',pendingForm=false,ownerId=null,overviewRequest=null;
const profile=svg('user',18);
const labels={checking:'正在连接',syncing:'正在同步',pending:'已存本机，等待同步',offline:'网络未连接',error:'同步失败',expired:'请重新登录',synced:'已同步',guest:'访客'};
const showTime=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const note=(msg,bad=false)=>{
  if(!$('userNotice'))return;
  $('userNotice').textContent=msg;
  $('userNotice').classList.toggle('bad',bad);
};
function history(rows){
  if(!rows.length)return '<p class="muted quiet">完成一次军理模拟考试后，成绩会显示在这里。</p>';
  return '<ol class="scores">'+rows.map(x=>'<li><time>'+esc(showTime(x.at))+'</time><span>答对 '+Number(x.correct)+' / '+Number(x.total)+' 题</span><b>'+Number(x.score)+' 分</b></li>').join('')+'</ol>';
}
function stamp(st){
  if(!st.user)return '访客进度保存在当前浏览器';
  if(st.volatile)return '本机存储不可用，请确认同步成功再退出';
  if(st.refresh)return '其他设备有更新，返回总览后再打开课程即可查看';
  if(st.phase==='synced'&&!st.dirty)return '已同步 '+showTime(st.lastSync);
  if(st.phase==='offline'||st.phase==='error')return st.dirty?'进度暂存在此设备，联网后重试':'同步未完成，请重试';
  return labels[st.phase]||'等待同步';
}
function status(st){
  const name=st.user?st.user.name:'登录';
  entry.innerHTML=profile+'<span>'+esc(name)+'</span>';
  entry.setAttribute('aria-label',st.user?name+'，学习账号和同步':'登录或注册');
  entry.classList.toggle('isUser',!!st.user);
  entry.classList.toggle('waiting',!!st.user&&st.phase!=='synced');
  entry.title=st.user?stamp(st):'登录或注册';
  if($('saveinfo')&&st.user)$('saveinfo').textContent=stamp(st);
  if($('syncState'))$('syncState').textContent=stamp(st);
  if($('examList'))$('examList').innerHTML=history(st.history);
  if(ownerId&&(!isOwner(st.user)||st.user.id!==ownerId||st.phase==='expired'))clearOverview(true);
  if(panel.open&&$('userPanel')&&!pendingForm&&
    ((page==='account')!==!!st.user||!!$('ownerLink')!==isOwner(st.user)))open();
}
function open(kind){
  clearOverview(false);
  const s=sync.status();
  page=s.user?'account':kind==='register'?'register':'login';
  const reg=page==='register';
  let body;
  if(s.user){
    body='<div class="accountRow"><div class="namePlate">'+profile+'<strong>'+esc(s.user.name)+'</strong></div><button data-auth="logout" class="exitAccount">退出登录</button></div>'+
      '<div class="syncRow"><div><b>学习进度</b><div id="syncState" role="status">'+esc(stamp(s))+'</div></div><button data-auth="sync" class="soft">立即同步</button></div>'+
      '<p class="muted quiet">进度先保存在本机。暂停操作 10 秒或连续练习 30 秒后自动同步。切换设备前，可点「立即同步」，等这里显示「已同步」。</p>'+
      (isOwner(s.user)?'<button id="ownerLink" data-auth="admin" aria-label="管理后台">'+svg('e',19)+'管理后台<span>注册名单与活跃统计 <b aria-hidden="true">›</b></span></button>':'')+
      '<div class="accountRow"><h3>军理模拟成绩</h3><small>最近 50 次</small></div><div id="examList">'+history(s.history)+'</div>'+
      '<details class="imports"><summary>导入已有复习记录</summary><p class="quiet">将记录合并到当前账号，已保存的答案优先保留。原记录仍留在本机。</p>'+
      '<p><a href="https://xxx070910.github.io/xyd/progress.html" target="_blank" rel="noopener noreferrer">从旧版自习室导出进度文件</a></p>'+
      (s.hasGuest?'<button data-auth="guest" class="soft">合并本机访客记录</button>':'')+
      '<label class="fileImport">选择进度文件（JSON）<input id="chooseRecord" accept=".json,application/json" type="file"></label><button id="fileCommit" class="soft" data-auth="file">确认导入文件</button></details>';
  }else{
    body='<div class="accountTabs"><button class="'+(!reg?'on':'')+'" data-auth="login">登录</button><button class="'+(reg?'on':'')+'" data-auth="register">注册</button></div>'+
      '<p class="quiet">同步三科学习进度、错题、收藏和军理模拟成绩。访客记录需在登录后手动导入。</p>'+
      '<form id="accountForm" method="post" action="/api/'+page+'">'+
      '<label>用户名<input required name="name" autocomplete="username" minlength="3" maxlength="24" placeholder="3–24 个字符，支持汉字"></label>'+
      '<label>密码<input required name="password" type="password" minlength="6" maxlength="128" autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="至少 6 个字符"></label>'+
      (reg?'<label>确认密码<input required name="again" type="password" minlength="6" maxlength="128" autocomplete="new-password" placeholder="再输入一次"></label><small>建议用昵称和较长的独立密码，暂不支持找回密码。仅站长可查看注册名单中的昵称和注册时间。活跃人数按天统计。</small>':'')+
      '<button class="primary" type="submit">'+(reg?'创建学习账号':'登录自习室')+'</button></form><button class="skipUser" data-auth="skip">继续以访客身份复习</button>'+
      (s.history.length?'<h3>本机模拟成绩</h3>'+history(s.history):'');
  }
  modal(s.user?'我的学习账号':'学习账号','<div class="panelContent" id="userPanel">'+body+'<div id="userNotice" role="status" aria-live="polite"></div></div>');
  if($('accountForm'))$('accountForm').addEventListener('submit',auth);
}
function isOwner(user){return !!user&&user.isAdmin===true}
function clearOverview(closePanel){
  if(!ownerId)return;
  ownerId=null;
  if(overviewRequest)overviewRequest.abort();
  overviewRequest=null;
  if($('deskAdmin')){
    $('deskAdmin').textContent='';
    if(closePanel&&panel.open)panel.close();
  }
}
// Use the same calendar day as the server, even on a device outside China.
function beijing(at){
  return new Date(at+8*3600000).toISOString().slice(0,16).replace('T',' ');
}
function trendTable(days,start){
  const today=days[days.length-1].date;
  const max=days.reduce((n,d)=>d.date<start?n:Math.max(n,d.registered,d.active),1);
  const row=(key,title)=>'<tr class="'+key+'"><th scope="row">'+title+'</th>'+
    days.map(d=>{
      if(d.date<start)return '<td class="notTracked" aria-label="未统计">—</td>';
      const value=Number(d[key]);
      const height=value?Math.max(4,Math.round(23*value/max)):0;
      return '<td><b>'+value+'</b><i aria-hidden="true" style="height:'+height+'px"></i></td>';
    }).join('')+'</tr>';
  return '<table class="ownerTrend" aria-label="近七天的新增和活跃账号数"><thead><tr><th scope="col">日期</th>'+
    days.map(d=>'<th scope="col">'+(d.date===today?'今天':esc(d.date.slice(5).replace('-','/')))+'</th>').join('')+
    '</tr></thead><tbody>'+row('registered','新增')+row('active','活跃')+'</tbody></table>';
}
function renderOverview(view,report,query){
  const {users,days,since,asOf}=report;
  const today=days[days.length-1],start=beijing(since);
  const metric=(label,value)=>'<div><dt>'+label+'</dt><dd>'+Number(value)+'</dd></div>';
  const total=users.filter(u=>!u.isTest).length;
  const tests=users.length-total;
  const partial=start.slice(0,10)>=days[0].date;
  view.innerHTML='<dl class="ownerTotals">'+metric('注册账号',total)+metric('今日新增',today.registered)+
    metric('今日活跃',today.active)+'</dl>'+
    '<p class="ownerHint">北京时间 '+beijing(asOf)+' 更新 · 统计不含测试账号</p>'+
    '<h3>近 7 天</h3>'+trendTable(days,start.slice(0,10))+
    '<p class="ownerHint">每天注册、登录或登录后访问、同步的账号均计入活跃，每个账号每天只计一次。'+
    (partial?'统计从 '+start+' 开始，首日只计此后的数据。此前未统计，记作“—”。':'')+'</p>'+
    '<div class="spread"><h3>注册名单</h3><span id="ownerMatches" role="status"></span></div>'+
    '<label class="findRow">'+svg('search',18)+'<input type="search" id="ownerSearch" aria-label="按昵称搜索" placeholder="按昵称搜索" autocomplete="off" maxlength="24" spellcheck="false"></label>'+
    '<table class="ownerUsers" aria-label="注册名单"><thead><tr><th scope="col">昵称</th><th scope="col">注册时间（北京时间）</th></tr></thead><tbody id="ownerRows"></tbody></table>';
  users.sort((a,b)=>Number(a.isTest)-Number(b.isTest)||b.registeredAt-a.registeredAt||a.name.localeCompare(b.name,'zh-CN'));
  const input=$('ownerSearch');
  input.value=query;
  function filter(){
    const term=input.value.trim().normalize('NFKC').toLowerCase();
    const matches=users.filter(u=>u.name.toLowerCase().includes(term));
    $('ownerMatches').textContent=term?'找到 '+matches.length+' 条':total+' 个账号'+(tests?'，另有 '+tests+' 个测试账号':'');
    $('ownerRows').innerHTML=matches.map(u=>'<tr><th scope="row">'+esc(u.name)+
      (u.isSelf?'<span>本人</span>':'')+(u.isTest?'<span class="testTag">测试</span>':'')+
      '</th><td>'+(u.registeredAt==null?'<span class="noDate">未记录</span>':beijing(u.registeredAt))+'</td></tr>').join('')||
      '<tr><td class="noMatches" colspan="2">'+(term?'没有符合条件的昵称':'暂无注册账号')+'</td></tr>';
  }
  input.addEventListener('input',filter);
  filter();
}
async function showOverview(){
  const user=sync.status().user;
  if(!isOwner(user)){clearOverview(true);return}
  const query=ownerId===user.id&&$('ownerSearch')?$('ownerSearch').value:'';
  clearOverview(false);
  ownerId=user.id;
  page='admin';
  modal('管理后台','<div id="deskAdmin" class="panelContent"><div class="ownerBar spread">'+
    '<button data-auth="back" id="ownerBack"><span aria-hidden="true">‹</span> 我的学习账号</button>'+
    '<button class="soft" data-auth="refresh" id="ownerRefresh" disabled>'+svg('repeat',16)+'刷新</button></div>'+
    '<div id="ownerBody" aria-busy="true"><p class="ownerMessage" role="status">正在读取注册名单和统计…</p></div></div>');
  $('ownerBack').focus();
  const view=$('ownerBody'),controller=typeof AbortController==='function'?new AbortController():null;
  overviewRequest=controller;
  const timer=controller?setTimeout(()=>controller.abort(),20000):null;
  const current=()=>panel.open&&view===$('ownerBody')&&ownerId===user.id;
  let message='暂时无法加载管理后台，请稍后刷新。';
  try{
    const res=await fetch('/api/admin/overview',{credentials:'same-origin',cache:'no-store',signal:controller?controller.signal:undefined});
    if(!current())return;
    if(!res.ok){
      if(res.status===401)message='登录已过期，请重新登录。';
      if(res.status===403)message='仅站长账号可查看管理后台。';
      throw new Error();
    }
    const result=await res.json();
    if(current())renderOverview(view,result,query);
  }catch(err){
    if(current())view.innerHTML='<p class="ownerMessage" role="alert">'+message+'</p>';
  }finally{
    clearTimeout(timer);
    if(current()){
      overviewRequest=null;
      view.setAttribute('aria-busy','false');
      $('ownerRefresh').disabled=false;
    }
  }
}
panel.addEventListener('close',()=>{if(!panel.open)clearOverview(false)});
// The fallback dialog on older phones only changes its "open" attribute.
if(typeof MutationObserver==='function'&&typeof HTMLDialogElement==='undefined'){
  new MutationObserver(()=>{if(!panel.open)clearOverview(false)}).observe(panel,{attributes:true,attributeFilter:['open']});
}
window.addEventListener('pagehide',()=>clearOverview(true));
async function send(path,body){
  const opts={method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  let response,result;
  try{response=await fetch('/api/'+path,opts);result=await response.json()}
  catch(e){throw new Error('暂时连不上学习服务，请检查网络后再试。')}
  if(!response.ok)throw new Error(result.error||'操作未完成，请重试。');
  return result;
}
async function lock(fn){
  if(pendingForm)return;
  pendingForm=true;
  const pane=$('userPanel');
  const controls=pane.querySelectorAll('button,input');
  controls.forEach(el=>el.disabled=true);
  note('正在处理…');
  try{await fn()}
  catch(err){note(err.message||'操作失败，请稍后再试。',true)}
  finally{pendingForm=false;controls.forEach(el=>el.disabled=false)}
}
function auth(event){
  event.preventDefault();
  const f=new FormData(event.currentTarget),name=String(f.get('name')).trim(),password=f.get('password');
  if(!password || [...password].length<6 || !password.trim()){note('密码至少需要 6 个字符，且不能全为空格。',true);return}
  if(page==='register'&&password!==f.get('again')){note('两次密码不一致。',true);return}
  const kind=page;
  lock(async()=>{
    if(sync.status().phase==='checking')await sync.start();
    if(sync.status().user){open();return}
    const result=await send(kind,{name,password});
    const verify=await fetch('/api/state',{credentials:'same-origin',cache:'no-store'});
    if(!verify.ok||((await verify.json()).user||{}).id!==result.user.id)
      throw new Error('登录状态无法保存，请允许本站使用 Cookie 后重新登录。');
    await sync.login(result);
  });
}
entry.addEventListener('click',()=>open());
panel.addEventListener('click',event=>{
  const btn=event.target.closest('[data-auth]');
  if(!btn||pendingForm)return;
  const what=btn.dataset.auth;
  if(what==='skip'){panel.close();return}
  if(what==='admin'||what==='refresh'){showOverview();return}
  if(what==='back'){open();if($('ownerLink'))$('ownerLink').focus();return}
  if(what==='login'||what==='register'){open(what);return}
  lock(async()=>{
    if(what==='logout'){
      if(!await sync.flush()||sync.status().dirty)throw new Error('还有进度没有上传，请同步后再退出。');
      await send('logout',{});sync.logout();return;
    }
    if(what==='sync'){
      const ok=await sync.sync();
      note(ok?'已获取最新学习记录。':'尚未同步成功，请稍后重试。',!ok);
      return;
    }
    if(what==='guest'||what==='file'){
      let incoming;
      if(what==='file'){
        const f=$('chooseRecord').files[0];
        if(!f||f.size>250000)throw new Error('请先选择有效的学习进度文件。');
        try{incoming=JSON.parse(await f.text());if(incoming.format==='desk-v1')incoming=incoming.data}
        catch(e){throw new Error('文件无法识别，请重新选择 JSON 文件。')}
      }
      if(!await sync.importGuest(incoming))throw new Error('导入后还未同步成功，请检查网络并重试。');
      open();note('记录已合并并同步。');
    }
  });
});
window.accountStamp=function(){const st=sync.status();if(st.user)$('saveinfo').textContent=stamp(st)};
sync.subscribe(status);
sync.start();
})();

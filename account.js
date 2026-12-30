(function(){
'use strict';
const sync=window.studySync,entry=$('accountBtn');
let page='',pendingForm=false;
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
  if(panel.open&&$('userPanel')&&!pendingForm&&(page==='account')!==!!st.user)open();
}
function open(kind){
  const s=sync.status();
  page=s.user?'account':kind==='register'?'register':'login';
  const reg=page==='register';
  let body;
  if(s.user){
    body='<div class="accountRow"><div class="namePlate">'+profile+'<strong>'+esc(s.user.name)+'</strong></div><button data-auth="logout" class="exitAccount">退出登录</button></div>'+
      '<div id="deskRoles"></div>'+
      '<div class="syncRow"><div><b>学习进度</b><div id="syncState" role="status">'+esc(stamp(s))+'</div></div><button data-auth="sync" class="soft">立即同步</button></div>'+
      '<p class="muted quiet">进度先保存在本机。暂停操作 10 秒或连续练习 30 秒后自动同步。切换设备前，可点「立即同步」，等这里显示「已同步」。</p>'+
      '<div class="accountRow"><h3>军理模拟成绩</h3><small>最近 50 次</small></div><div id="examList">'+history(s.history)+'</div>'+
      '<details class="imports"><summary>导入已有复习记录</summary><p class="quiet">将记录合并到当前账号，已保存的答案优先保留。原记录仍留在本机。</p>'+
      '<p><a href="https://xxx070910.github.io/xyd/progress.html" target="_blank" rel="noopener noreferrer">从旧版自习室导出进度文件</a></p>'+
      (s.hasGuest?'<button data-auth="guest" class="soft">合并本机访客记录</button>':'')+
      '<label class="fileImport">选择进度文件（JSON）<input id="chooseRecord" accept=".json,application/json" type="file"></label><button id="fileCommit" class="soft" data-auth="file">确认导入文件</button></details>';
  }else{
    body='<div class="accountTabs"><button class="'+(!reg?'on':'')+'" data-auth="login">登录</button><button class="'+(reg?'on':'')+'" data-auth="register">注册</button></div>'+
      '<p class="quiet">同步四科学习进度、错题、收藏和军理模拟成绩。访客记录需在登录后手动导入。</p>'+
      '<form id="accountForm" method="post" action="/api/'+page+'">'+
      '<label>用户名<input required name="name" autocomplete="username" minlength="3" maxlength="24" placeholder="3–24 个字符，支持汉字"></label>'+
      '<label>密码<input required name="password" type="password" minlength="6" maxlength="128" autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="至少 6 个字符"></label>'+
      (reg?'<label>确认密码<input required name="again" type="password" minlength="6" maxlength="128" autocomplete="new-password" placeholder="再输入一次"></label><small>建议用昵称和较长的独立密码，暂不支持找回密码。超级管理员和普通管理员可以查看注册昵称、注册时间和每日活跃人数。</small>':'')+
      '<button class="primary" type="submit">'+(reg?'创建学习账号':'登录自习室')+'</button></form><button class="skipUser" data-auth="skip">继续以访客身份复习</button>'+
      (s.history.length?'<h3>本机模拟成绩</h3>'+history(s.history):'');
  }
  modal(s.user?'我的学习账号':'学习账号','<div class="panelContent" id="userPanel">'+body+'<div id="userNotice" role="status" aria-live="polite"></div></div>');
  if(window.deskRolesMount)window.deskRolesMount();
  if($('accountForm'))$('accountForm').addEventListener('submit',auth);
}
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

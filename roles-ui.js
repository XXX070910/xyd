// Account permissions and private notices. No role data is persisted in the browser.
(function () {
  'use strict';
  const sync = window.studySync;
  const $ = id => document.getElementById(id);
  const panel = $('panel'), entry = $('accountBtn');
  if (!sync || !entry || !panel || $('deskRolesStyle')) return;
  const labels = {user:'普通用户', admin:'普通管理员', owner:'超级管理员'};
  const style = document.createElement('style');
  style.id = 'deskRolesStyle';
  style.textContent = `
    #accountBtn.dr-unread:before{content:'';width:9px;height:9px;border-radius:50%;background:#c44231;border:2px solid white;position:absolute;left:-2px;top:-2px}
    #deskRoles,#deskRoleView,#deskRoleToast{color:#172949;line-height:1.55;font-size:.94rem;overflow-wrap:anywhere}
    #deskRoles{margin:8px 0 14px;padding:10px 0;border-block:1px solid #e1e9f3}
    #deskRoles button,#deskRoleView button,#deskRoleToast button{font:inherit;font-weight:600;font-size:.89rem;min-height:42px;padding:8px 12px;border:0;border-radius:10px;background:#eaf0fd;color:#234a98;cursor:pointer}
    #deskRoles button:hover,#deskRoleView button:hover,#deskRoleToast button:hover{background:#dce7fb}
    #deskRoleView button:disabled,#deskRoles button:disabled{cursor:wait;opacity:.6}
    #deskRoleView button.dr-primary,#deskRoles button.dr-primary{background:#254a94;color:#fff}
    #deskRoleView button.dr-danger{background:#fff0ec;color:#9b3127}
    #deskRoleView button.dr-danger:hover{background:#ffe3dc}
    #deskRoleView button.dr-quiet{background:transparent;color:#486085}
    #deskRoleView button.dr-quiet:hover{background:#f1f5fb}
    #deskRoles .dr-row,#deskRoleView .dr-row,#deskRoleToast{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    #deskRoles .dr-actions,#deskRoleView .dr-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    #deskRoles .dr-tag,#deskRoleView .dr-tag{font-size:.8rem;font-weight:600;color:#21519d;display:inline-block;white-space:nowrap}
    #deskRoles .dr-tag.admin,#deskRoleView .dr-tag.admin{color:#137057}
    #deskRoles .dr-tag.user{color:#536580}
    #deskRoles .dr-notice,#deskRoleView .dr-notice{background:#eff5ff;border-radius:10px;padding:12px;color:#234a85;margin-top:9px}
    #deskRoleToast{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:min(396px,calc(100vw - 28px));background:white;box-shadow:0 8px 32px #1023462b;border:1px solid #cedbf3;padding:14px 16px;border-radius:14px;z-index:600}
    #deskRoleToast div{flex:1;min-width:135px}
    #deskRoleToast strong{display:block;color:#254a94;margin-bottom:3px}
    #deskRoleView{padding:0 23px 22px;min-width:0}
    #deskRoleView .dr-head{padding:12px 0;border-bottom:1px solid #e0e7f3;margin-bottom:16px}
    #deskRoleView h2{font-size:1.12rem}
    #deskRoleView h3{font-size:1.02rem;margin:12px 0 7px}
    #deskRoleView .dr-tabs{display:flex;border-radius:12px;background:#f2f5fa;padding:4px;gap:4px;margin-bottom:14px}
    #deskRoleView .dr-tabs button{flex:1;color:#50627f;background:none}
    #deskRoleView .dr-tabs button[aria-pressed=true]{background:#fff;color:#244d9e;box-shadow:0 1px 5px #13265316}
    #deskRoleView .dr-hint,#deskRoles .dr-hint{font-size:.86rem;color:#536580;margin:2px 0 6px}
    #deskRoleView .dr-status:not(:empty){margin:10px 0;background:#e9f7ef;color:#155e47;padding:10px 12px;border-radius:10px}
    #deskRoleView .dr-status.dr-error:not(:empty),#deskRoles .dr-error{background:#fff0ec;color:#963624}
    #deskRoleView .dr-results{padding:0;margin:4px 0;list-style:none}
    #deskRoleView .dr-results li{padding:12px 0;border-bottom:1px solid #e4eaf2}
    #deskRoleView .dr-results li>div{flex:1;min-width:110px}
    #deskRoleView .dr-results strong{margin-right:8px;font-size:1rem}
    #deskRoleView .dr-search{width:100%;box-sizing:border-box;height:44px;background:#f5f8fc;border:1px solid #cfdaeb;border-radius:10px;margin:10px 0;padding:8px 12px;font-size:1rem}
    #deskRoleView .dr-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;background:#f2f6fd;border-radius:12px}
    #deskRoleView .dr-metrics strong{display:block;font-size:1.38rem;color:#254a94}
    #deskRoleView .dr-metrics div{font-size:.84rem;color:#4c607e}
    #deskRoleView .dr-chart{width:100%;table-layout:fixed;border-collapse:collapse;font-size:.83rem;text-align:center;margin-bottom:8px}
    #deskRoleView .dr-chart th,#deskRoleView .dr-chart td{padding:5px 0;border-bottom:1px solid #dbe5f2}
    #deskRoleView .dr-chart thead th{font-weight:500;color:#536580;background:#f4f7fc}
    #deskRoleView .dr-chart td{vertical-align:top;color:#2851a8}
    #deskRoleView .dr-chart tbody tr:last-child td{color:#127059}
    #deskRoleView .dr-chart td:last-child{background:#f4f7fc}
    #deskRoleView .dr-chart i{display:block;background:currentColor;border-radius:3px 3px 0 0;opacity:.8;width:38%;margin:auto}
    #deskRoleView .dr-confirm{margin:18px auto;max-width:440px}
    #deskRoleView .dr-confirm .dr-row{justify-content:flex-end;margin-top:20px}
    #deskRoleView .dr-confirm strong{display:block;font-size:1.25rem;padding:10px 0}
    #deskRoleView .dr-more{width:100%;margin-top:10px}
    @media(max-width:480px){
      #deskRoleView{padding:0 14px 16px}
      #deskRoleView .dr-metrics{padding:10px;gap:5px}
      #deskRoleView .dr-metrics div{font-size:.8rem}
      #deskRoleView button,#deskRoles button{padding:8px 10px}
      #deskRoleView h2{font-size:1.05rem}
      #deskRoleView .dr-chart{font-size:clamp(.65rem,2.9vw,.8rem)}
    }`;
  document.head.appendChild(style);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(text, fn, cls) {
    const b = el('button',cls,text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  const row = (...nodes) => { const n=el('div','dr-row'); n.append(...nodes); return n; };
  const hint = text => el('div','dr-hint',text);
  const tag = role => el('span','dr-tag '+role,labels[role]);
  const date = ms => Number.isFinite(ms)
    ? new Date(ms+8*3600000).toISOString().slice(0,16).replace('T',' ')
    : '早期注册，未记录时间';
  const remove = node => { if(node)node.remove(); };
  const isAdmin = r => r==='owner'||r==='admin';
  let id=null, me=null, loading=null, lastCheck=0, dismissed=0, error='', epoch=0;
  let report=null, section='', query='', showAdmins=false, limit=40, changing=false;
  const valid = token => epoch===token && id && (sync.status().user||{}).id===id;
  const unread = () => me ? me.notices.filter(n=>!n.read) : [];
  async function request(resource, payload) {
    const options={cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json','X-Study-User':id}};
    if(payload) {
      options.method='POST';
      options.headers['Content-Type']='application/json';
      options.body=JSON.stringify(payload);
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if(controller)options.signal=controller.signal;
    const timer=controller && setTimeout(()=>controller.abort(),18000);
    let res, data;
    try {
      res=await fetch('/api/roles/'+resource,options);
      data=await res.json();
    } catch(e) {
      throw new Error('连接失败，请检查网络后重试。');
    } finally { if(timer)clearTimeout(timer); }
    if(!res.ok)throw Object.assign(new Error(data.error||'操作失败，请重试。'),{status:res.status});
    return data;
  }
  let guardTimer, sequence=0, masked=false;
  function isReport() {
    return me && me.role==='admin' && section==='stats' && report &&
      panel.open && $('deskRoleView');
  }
  function guardReport() {
    clearTimeout(guardTimer);
    const root=isReport();
    if(!root)return;
    if(document.hidden || masked) {
      // Keep a previously authorized report out of view until the session is verified.
      root.hidden=true;
      masked=true;
      if(!$('deskRoleWaiting')) {
        const waiting=el('div','panelContent','正在核对查看权限…');
        waiting.id='deskRoleWaiting';waiting.setAttribute('role','status');
        panel.append(waiting);
      }
      return;
    }
    root.hidden=false;
    remove($('deskRoleWaiting'));
    // Check only the current user's permission, never re-fetch the whole directory.
    guardTimer=setTimeout(()=>{
      if(isReport()===root && !document.hidden)refresh(true);
    },60000);
  }
  function forgetReport() {
    clearTimeout(guardTimer);masked=false;report=null;section='';query='';showAdmins=false;
    remove($('deskRoleWaiting'));
  }
  function backToAccount() {
    forgetReport();
    remove($('deskRoleView'));
    if(panel.open)panel.close();
    entry.click();
  }
  function dismissRoleView() {
    remove($('deskRoleToast'));
    entry.classList.remove('dr-unread');
    if($('deskRoles'))$('deskRoles').replaceChildren();
    if($('deskRoleView')) {
      if(panel.open)panel.close();
      remove($('deskRoleView'));
    }
    forgetReport();changing=false;
  }
  function reset(next) {
    ++epoch;
    id=next; me=null; error=''; loading=null; lastCheck=0; dismissed=0;
    dismissRoleView();
  }
  function applyMe(data) {
    if(data.id!==id){reset(null);return;}
    if(me && data.version<me.version)return;
    if(me && data.version===me.version) {
      // A simultaneous GET must not undo a successful acknowledgement.
      const read=new Set(me.notices.filter(n=>n.read).map(n=>n.version));
      for(const n of data.notices)if(read.has(n.version))n.read=true;
    }
    const changed=me && me.role!==data.role && $('deskRoleView') && section!=='notices';
    me=data; lastCheck=Date.now(); error='';
    if(changed)backToAccount();
    masked=false;guardReport();
    decorate();
    if(section==='notices' && $('deskRoleView')) notices();
  }
  function refresh(force=false) {
    if(!id || document.hidden || (!force && Date.now()-lastCheck<4000))return;
    if(loading)return loading;
    const token=epoch, seq=++sequence;
    loading=request('me').then(data=>{
      if(seq===sequence&&valid(token))applyMe(data);
    }).catch(e=>{
      if(seq!==sequence||!valid(token))return;
      if(e.status===401||e.status===403){reset(null);return;}
      me=null;error=e.message;
      if($('deskRoleView'))backToAccount();
      decorate();
    }).then(()=>{if(seq===sequence&&token===epoch)loading=null;});
    return loading;
  }
  function decorate() {
    remove($('deskRoleToast'));
    if(!id)return;
    const list=unread();
    entry.classList.toggle('dr-unread',Boolean(list.length));
    if(list.length && list[0].version>dismissed && !panel.open && !document.hidden && !($('desk')||{}).hidden) {
      const toast=el('aside');
      toast.id='deskRoleToast'; toast.setAttribute('role','status');
      const copy=el('div');
      copy.append(el('strong','','账号公告'+(list.length>1?' · '+list.length+' 条未读':'')),el('span','',list[0].text));
      const hide=button('×',()=>{dismissed=list[0].version;toast.remove();});
      hide.setAttribute('aria-label','暂时关闭账号公告');hide.title='稍后再看';
      toast.append(copy,button('查看公告',notices),hide);
      document.body.append(toast);
    }
    const box=$('deskRoles');
    if(!box)return;
    box.replaceChildren();
    if(me) {
      const actions=el('div','dr-actions');
      actions.append(button('账号公告'+(list.length?' ('+list.length+')':''),notices));
      if(isAdmin(me.role))actions.append(button('管理后台',()=>openAdmin(),'dr-primary'));
      box.append(row(tag(me.role),actions));
      if(list.length)box.append(el('div','dr-notice',list[0].text));
    }
    if(error)box.append(row(hint(error),button('重试',()=>refresh(true))));
    else if(!me)box.append(hint('正在获取账号信息…'));
  }
  function view(title, compact=false) {
    remove($('deskRoleToast'));
    panel.classList.toggle('accountPanel',compact);
    const root=el('section');root.id='deskRoleView';
    const heading=el('h2','',title);heading.id='heading';heading.tabIndex=-1;
    const back=button('‹ 账号',backToAccount,'dr-quiet');
    const close=button('关闭',()=>panel.close(),'dr-quiet');
    const head=row(back,heading,close);head.classList.add('dr-head');
    root.append(head);
    panel.replaceChildren(root);
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    heading.focus({preventScroll:true});
    return root;
  }
  function status(root, text='', bad=false) {
    let n=root.querySelector('.dr-status');
    if(!n){n=el('div');n.setAttribute('role','status');root.append(n);}
    n.className='dr-status'+(bad?' dr-error':'');
    n.textContent=text;
  }
  function notices() {
    if(!me)return;
    section='notices';report=null;
    const root=view('账号公告',true), token=epoch;
    const count=unread().length, version=me.version;
    const bar=row(hint(count?count+' 条未读':'暂无未读公告'));
    if(count)bar.append(button('全部标为已读',async event=>{
      const b=event.currentTarget;
      b.disabled=true;
      try {
        const answer=await request('read',{id,version});
        if(valid(token))applyMe(answer);
      } catch(e) {
        if(!valid(token))return;
        if(e.status===401||e.status===403){reset(null);return;}
        status(root,e.message,true);b.disabled=false;
      }
    },'dr-primary'));
    root.append(bar);status(root);
    if(!me.notices.length)root.append(el('p','dr-notice','暂时没有账号公告。'));
    for(const n of me.notices){
      const msg=el('article','dr-notice');
      msg.append(hint(date(n.at)+(n.read?' · 已读':' · 未读')),el('div','',n.text));
      root.append(msg);
    }
  }
  async function openAdmin(keep=false) {
    if(!me || !isAdmin(me.role))return;
    const root=view('管理后台'), token=epoch;
    report=null;
    if(!keep) {section=me.role==='owner'?'manage':'stats'; query='';showAdmins=false;limit=40;}
    root.append(hint('正在加载注册信息…'));
    try {
      const answer=await request('overview');
      if(!valid(token)||!root.isConnected||!panel.open)return;
      if(!me||answer.role!==me.role){me=null;backToAccount();return;}
      report=answer;
      dashboard();
    } catch(e) {
      if(!valid(token)||!root.isConnected)return;
      if(e.status===401){reset(null);return;}
      if(e.status===403){me=null;backToAccount();return;}
      root.lastChild.remove();status(root,e.message,true);
      root.append(button('重新加载',()=>openAdmin(true)));
    }
  }
  function stats(root) {
    const days=report.days, today=days[days.length-1]||{};
    const metrics=el('div','dr-metrics');
    for(const [name,num] of [['注册人数',report.total],['今日新增',today.registered],['今日活跃',today.active]]) {
      const item=el('div','',name);item.append(el('strong','',num||0));metrics.append(item);
    }
    root.append(metrics,hint((report.asOf?date(report.asOf).slice(5)+' 更新 · ':'')+'北京时间 · 不含测试账号'),el('h3','','近 7 天'));
    const start=report.since?new Date(report.since+8*3600000).toISOString().slice(0,10):'';
    const max=Math.max(1,...days.map(d=>Math.max(d.active,d.registered)));
    const chart=el('table','dr-chart'), header=chart.createTHead().insertRow(), body=chart.createTBody();
    chart.setAttribute('aria-label','近七天的新增与活跃账号数');
    for(const title of ['日期',...days.map(d=>d===today?'今天':d.date.slice(5).replace('-','/'))]) {
      const cell=el('th','',title);cell.scope='col';header.append(cell);
    }
    for(const [key,title] of [['registered','新增'],['active','活跃']]) {
      const tr=body.insertRow(), th=el('th','',title);th.scope='row';tr.append(th);
      for(const day of days) {
        const cell=tr.insertCell();
        if(day.date<start){cell.textContent='—';continue;}
        const value=day[key];
        const bar=el('i');bar.style.height=(value?Math.max(3,24*value/max):0)+'px';
        bar.style.marginTop=(26-parseFloat(bar.style.height))+'px';bar.setAttribute('aria-hidden','true');
        cell.append(el('b','',value),bar);
      }
    }
    root.append(chart,hint('注册、登录、登录后访问或同步均计为活跃，同一账号每天只计一次。'+
      (days[0]&&start>=days[0].date?'统计始于 '+date(report.since)+'，此前未统计的日期显示为“—”。':'')));
  }
  function dashboard(message='', scroll=0, bad=false) {
    if(!report||!me)return;
    const owner=me.role==='owner'&&report.role==='owner';
    const manage=owner && section==='manage';
    const root=view('管理后台');
    if(owner) {
      const tabs=el('div','dr-tabs');
      for(const [name,key] of [['管理员管理','manage'],['注册统计','stats']]){
        const b=button(name,()=>{if(section===key)return;section=key;query='';limit=40;showAdmins=false;dashboard();});
        b.setAttribute('aria-pressed',String(section===key));tabs.append(b);
      }
      root.append(tabs);
    }
    if(manage) {
      const n=report.users.filter(u=>u.role==='admin').length;
      root.append(row(el('strong','','普通管理员 '+n+' 人'),button('刷新名单',()=>openAdmin(true),'dr-quiet')),
        hint('普通管理员可查看注册昵称、注册时间和人数统计。只有你能添加或撤销管理员。'));
    } else {
      stats(root);
      root.append(row(el('h3','','注册用户'),button('刷新统计',()=>openAdmin(true),'dr-quiet')));
    }
    status(root,message,bad);
    const input=el('input','dr-search');
    input.type='search';input.autocomplete='off';input.value=query;input.placeholder='搜索昵称';input.setAttribute('aria-label','搜索昵称');
    const summary=hint(''), toggle=button('',()=>{showAdmins=!showAdmins;limit=40;render();});
    const list=el('ul','dr-results');
    const more=button('显示更多',()=>{limit+=40;render();},'dr-more');
    const filters=row(summary);if(manage)filters.append(toggle);
    root.append(input,filters,list,more);
    const rows=report.users.slice();
    if(manage) {
      const rank={owner:0,admin:1,user:2};
      rows.sort((a,b)=>rank[a.role]-rank[b.role]||(b.registeredAt||0)-(a.registeredAt||0));
    } else rows.sort((a,b)=>(b.registeredAt||0)-(a.registeredAt||0));
    function render() {
      const term=query.normalize('NFKC').trim().toLowerCase();
      const filtered=rows.filter(u=>(!showAdmins||u.role==='admin')&&u.name.toLowerCase().includes(term));
      summary.textContent=filtered.length?'共 '+filtered.length+' 人':term?'没有匹配的昵称':showAdmins?'还没有普通管理员':'还没有注册用户';
      toggle.textContent=showAdmins?'查看全部':'只看普通管理员';
      toggle.setAttribute('aria-pressed',String(showAdmins));
      list.replaceChildren();
      for(const user of filtered.slice(0,limit)){
        const li=el('li','dr-row'), bio=el('div');
        bio.append(el('strong','',user.name));
        if(manage && user.role!=='user')bio.append(tag(user.role));
        bio.append(hint(user.registeredAt?'注册于 '+date(user.registeredAt):date(null)));
        li.append(bio);
        if(manage && user.id!==id && ['admin','user'].includes(user.role)) {
          const revoke=user.role==='admin';
          const btn=button(revoke?'撤销管理员':'设为管理员',()=>confirmRole(user),revoke?'dr-danger':'');
          btn.title=(revoke?'撤销管理员权限 · ':'添加管理员 · ')+user.name;
          li.append(btn);
        }
        list.append(li);
      }
      more.hidden=filtered.length<=limit;
    }
    input.addEventListener('input',()=>{query=input.value;limit=40;render();});
    render();panel.scrollTop=scroll;guardReport();
  }
  function confirmRole(user) {
    if(changing || !me || me.role!=='owner' || user.id===id || user.role==='owner')return;
    const token=epoch, scroll=panel.scrollTop, revoke=user.role==='admin';
    const root=view(revoke?'撤销管理员':'添加管理员',true);
    const box=el('div','dr-confirm');
    box.append(hint('请确认账号昵称'),el('strong','',user.name),
      el('p','',revoke?'撤销后，该账号将失去后台查看权限，仍可正常使用自习室。':'添加后，该账号可以查看注册昵称、注册时间和人数统计，不能管理其他账号。'),
      hint('仅该账号会收到以下公告'),
      el('div','dr-notice',revoke?'你已被撤销管理员资格。':'恭喜，你已经成为该网站的管理员。'));
    const cancel=button('取消',()=>dashboard('',scroll));
    const commit=button(revoke?'确认撤销':'确认添加',async()=>{
      if(changing||!valid(token)||!root.isConnected)return;
      const role=revoke?'user':'admin';
      changing=true;
      root.querySelectorAll('button').forEach(b=>b.disabled=true);
      status(box,'正在保存…');
      try {
        const result=await request('change',{id:user.id,name:user.name,version:user.version,role});
        if(!valid(token)||!root.isConnected||!panel.open)return;
        if(result.id!==user.id || result.role!==role)throw new Error('名单有变化，请刷新后核对。');
        Object.assign(user,{role:result.role,version:result.version});
        const msg=result.changed?(revoke?'已撤销「'+user.name+'」的管理员资格。':'已将「'+user.name+'」设为普通管理员。')+'已发送账号公告。':'该账号已是'+labels[role]+'，未重复发公告。';
        dashboard(msg,scroll);
        const note=$('deskRoleView').querySelector('.dr-status');
        note.tabIndex=-1;note.focus();
      } catch(e) {
        if(!valid(token)||!root.isConnected)return;
        if(e.status===401){reset(null);return;}
        if(e.status===403){me=null;backToAccount();return;}
        root.querySelectorAll('button').forEach(b=>b.disabled=false);
        status(box,e.status===409?'名单已发生变化，请刷新后核对权限。':e.message+' 请刷新名单核对结果。',true);
        commit.replaceWith(button('刷新名单',()=>openAdmin(true),'dr-primary'));
        cancel.remove();
      } finally {if(valid(token))changing=false;}
    },revoke?'dr-danger':'dr-primary');
    box.append(row(cancel,commit));root.append(box);
    cancel.focus();
  }
  // Called by the account panel each time it opens. Progress updates do not send requests.
  window.deskRolesMount=function() {
    forgetReport();
    if(!id)return;
    decorate();refresh(true);
  };
  function afterClose() {
    if(panel.open)return;
    remove($('deskRoleView'));
    forgetReport();
    if(unread().length)decorate();
  }
  panel.addEventListener('close',afterClose);
  if(typeof MutationObserver==='function' && typeof HTMLDialogElement==='undefined') {
    new MutationObserver(afterClose).observe(panel,{attributes:true,attributeFilter:['open']});
  }
  if(typeof MutationObserver==='function' && $('desk')) {
    new MutationObserver(()=>{
      if($('desk').hidden)remove($('deskRoleToast'));
      else if(unread().length)decorate();
    }).observe($('desk'),{attributes:true,attributeFilter:['hidden']});
  }
  window.addEventListener('pagehide',dismissRoleView);
  sync.subscribe(state=>{
    const next=state.phase==='expired'?null:(state.user||{}).id||null;
    if(next===id)return;
    reset(next);
    if(id){decorate();refresh(true);}
  });
  const resume=()=>{if(id&&!document.hidden)refresh(Boolean($('deskRoleView')));};
  window.addEventListener('focus',resume);
  window.addEventListener('online',()=>refresh(true));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      remove($('deskRoleToast'));
      // A response issued before the tab was hidden is not a fresh authorization.
      sequence++;loading=null;
      guardReport();
    } else refresh(true);
  });
  window.addEventListener('storage',e=>{if(e.key==='desk.sync.v1:session')reset(null);});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true);});
})();

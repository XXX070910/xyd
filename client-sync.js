// A separate cache for each account. Guest keys keep their original names.
(function (w) {
  'use strict';
  const management = 'glx-review-799-v1', economics = 'micro-s2-v1';
  const atlas = 'micro.atlas.rev1', military = 'desk.military.2026.v2';
  const last = 'desk.last', history = 'desk.examHistory';
  const modules = {[management]:'m', [economics]:'e', [atlas]:'a', [military]:'j', 'desk.mathB.v1':'c'};
  const keys = Object.keys(modules).concat(last, history);
  const prefix = 'desk.sync.v1:', switched = prefix+'session';
  const idleMs = 10000, batchMs = 30000;
  const listeners = new Set(), stale = new Map();
  let user = null, phase = 'guest', lastSync = 0, revision = 0;
  let data = {}, base = {}, guest, options = {}, busy, retry, debounce, deadline, epoch = 0;
  let counterTimer, nextRetry = 3000, volatile = false, leaving = false, started = false;
  const exists = x => x !== null && x !== undefined;
  const isMap = x => x && typeof x === 'object' && !Array.isArray(x);
  const validated = d => isMap(d) && (!w.studyValidData || w.studyValidData(d));
  const equal = (a,b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const dirty = () => !!user && keys.some(k => data[k] !== base[k]);
  const value = (raw, fallback) => {
    try { return typeof raw === 'string' ? JSON.parse(raw) : fallback; }
    catch (_) { return fallback; }
  };
  function clean(input) {
    const output = {};
    keys.forEach(k => {
      if (!input || typeof input[k] !== 'string') return;
      if (k === last ? /^[meajc]$/.test(input[k]) :
          k === history ? Array.isArray(value(input[k])) : isMap(value(input[k]))) output[k] = input[k];
    });
    return output;
  }
  function guestData() {
    const all = {};
    if (guest) keys.forEach(k => { all[k] = guest.getItem(k); });
    return clean(all);
  }
  function loadAccount(id) {
    try { return value(localStorage.getItem(prefix+'user:'+id), {}); }
    catch (_) { volatile = true; return {}; }
  }
  function saveAccount() {
    if (!user || leaving) return;
    try {
      localStorage.setItem(prefix+'user:'+user.id, JSON.stringify({base, data, revision}));
      volatile = false;
    } catch (_) { volatile = true; }
  }
  function records(raw) {
    const list = value(raw, []);
    return Array.isArray(list) ? list.filter(r => r && typeof r.id === 'string' &&
      Number.isFinite(r.at) && Number.isInteger(r.total) && r.total > 0 &&
      Number.isInteger(r.correct) && r.correct >= 0 && r.correct <= r.total) : [];
  }
  function unionHistory(a,b) {
    const seen = new Map();
    records(b).concat(records(a)).forEach(r => seen.set(r.id,r));
    return JSON.stringify(Array.from(seen.values()).sort((x,y) => y.at-x.at || x.id.localeCompare(y.id)).slice(0,50));
  }
  function historyFor(raw, old) {
    const exam = value(raw,{}).exam;
    const answers = options.bank ? options.bank() : typeof bank === 'undefined' ? null : bank;
    if (!answers || !exam || !exam.done || !Number.isFinite(exam.until) ||
        !Array.isArray(exam.ids) || !exam.ids.length || !isMap(exam.ans)) return old;
    const total = exam.ids.length, id = 'j-'+exam.until+'-'+total+'-'+exam.ids[0];
    if (records(old).some(r => r.id === id)) return old;
    const correct = exam.ids.filter(i => answers[i] && answers[i].a && exam.ans[i] === answers[i].a).length;
    const at = Math.max(1,exam.until - total*60000 + Math.min(total*60,Math.max(0,Number(exam.used)||0))*1000);
    return unionHistory(JSON.stringify([{id,at,total,correct,score:Math.round(correct*100/total)}]),old);
  }
  // Apply only edits made since the common base. Objects are per-question
  // maps. Lists (question ordering) are atomic. A pending local edit wins a tie.
  function mergeField(before,local,remote,name) {
    if (equal(local,before)) return remote;
    if (equal(remote,before) || equal(local,remote)) return local;
    if (!isMap(local) || !isMap(remote)) return local;
    if (name === 'exam') {
      if (local.until !== remote.until || !equal(local.ids, remote.ids)) {
        if (local.done !== remote.done) return local.done ? remote : local;
        const start = e => e.until - e.ids.length * 60000;
        return start(local) >= start(remote) ? local : remote;
      }
      // Never reopen a submitted paper or rewrite its answers after grading.
      if (remote.done || local.done) return remote.done ? remote : local;
    }
    const out = {}, fields = new Set(Object.keys(remote).concat(Object.keys(local)));
    fields.forEach(k => {
      if (['__proto__','constructor','prototype'].includes(k)) return;
      const v = mergeField(isMap(before) ? before[k] : undefined,local[k],remote[k],k);
      if (exists(v) || v === null) out[k] = v;
    });
    // Keep an answer and its wrong-answer flag as one logical edit.
    if (name === economics || name === atlas) {
      for (const k of Object.keys(local.seen || {})) {
        if (local.seen[k] === ((before && before.seen) || {})[k]) continue;
        if (!out.wrong) out.wrong = {};
        if ((local.wrong || {})[k]) out.wrong[k] = true;
        else delete out.wrong[k];
      }
    }
    return out;
  }
  function mergeKey(k,prev,a,b) {
    if (a === prev) return b;
    if (b === prev || a === b || k === last) return a;
    if (k === history) return unionHistory(a,b);
    return JSON.stringify(mergeField(value(prev,{}),value(a,{}),value(b,{}),k));
  }
  function merge(prev,local,remote) {
    const result = {};
    keys.forEach(k => {
      const v = mergeKey(k,prev[k],local[k],remote[k]);
      if (exists(v)) result[k] = v;
    });
    // Two devices can finish a copy of the same paper while disconnected.
    // Keep the first accepted submission, including its grade and wrong answers.
    if (local[military] !== prev[military] && remote[military] !== prev[military]) {
      const left = value(local[military],{}).exam, right = value(remote[military],{}).exam;
      if (left && right && left.done && right.done && left.until === right.until &&
          equal(left.ids,right.ids) && !equal(left.ans,right.ans)) {
        const state = value(result[military],{});
        state.exam = right;
        state.res = state.res || {};
        for (const id of right.ids) {
          state.res[id] = right.ans[id] || '-';
          if (state.draft) delete state.draft[id];
        }
        result[military] = JSON.stringify(state);
        result[history] = unionHistory(remote[history],local[history]);
      }
    }
    return result;
  }
  function frames() {
    if (options.views) return options.views();
    if (typeof studyViews !== 'undefined') return {studyViews,ready,pending,active};
  }
  function invalidate() {
    const f = frames();
    if (!f) return;
    stale.forEach((_,key) => {
      const id = modules[key];
      if (id === f.active) return; // Do not interrupt a student reading or writing.
      if (f.studyViews[id]) f.studyViews[id].remove();
      delete f.studyViews[id]; delete f.ready[id]; delete f.pending[id];
      stale.delete(key);
    });
  }
  function counters() {
    clearTimeout(counterTimer);
    counterTimer = setTimeout(() => {
      if (options.update) options.update();
      else if (typeof showCounters === 'function') showCounters();
    },120);
  }
  function replaceData(next) {
    const f = frames();
    for (const k of Object.keys(modules)) {
      if (data[k] !== next[k] && !stale.has(k) && f && f.studyViews[modules[k]]) stale.set(k,data[k]);
    }
    data = next;
    invalidate();
    counters();
  }
  function status() {
    const anon = guestData();
    return {user, phase, dirty:dirty(), lastSync, volatile, refresh:!!stale.size,
      hasGuest:Object.keys(anon).some(k => k!==last && anon[k]!=='[]' && anon[k]!=='{}'),
      history:records((user ? data : anon)[history])};
  }
  function publish(next) {
    if (next) phase = next;
    if (!listeners.size) return;
    const s = status();
    listeners.forEach(fn => { try { fn(s); } catch (_) {} });
  }
  function subscribe(fn) {
    listeners.add(fn); fn(status());
    return () => listeners.delete(fn);
  }
  function cancelBatch() {
    clearTimeout(debounce);
    clearTimeout(deadline);
    debounce = deadline = undefined;
  }
  // Each edit is already on disk. Only move the idle timer; the deadline
  // belongs to the first unsent change and cannot slide as answers come in.
  function schedule(urgent) {
    if (!user || leaving) return;
    if (!dirty()) {
      cancelBatch();
      if (!busy && phase==='pending') publish('synced');
      return;
    }
    if (w.navigator && w.navigator.onLine === false) {
      cancelBatch(); publish('offline'); return;
    }
    clearTimeout(debounce);
    if (deadline === undefined) deadline = setTimeout(flush,batchMs);
    debounce = setTimeout(flush,urgent || volatile || document.hidden ? 0 : idleMs);
    publish('pending');
  }
  function attach(shared, hooks) {
    if (guest) return;
    options = hooks || {};
    guest = {getItem:shared.getItem.bind(shared),setItem:shared.setItem.bind(shared)};
    shared.getItem = k => user && keys.includes(k) ? (data[k] || null) : guest.getItem(k);
    shared.setItem = function(k,v) {
      if (leaving) return;
      v = String(v);
      if (!user || !keys.includes(k)) {
        guest.setItem(k,v);
        if (k === military) {
          const old = guest.getItem(history), next = historyFor(v,old);
          if (next && next !== old) { guest.setItem(history,next); publish(); }
        }
        return;
      }
      if (stale.has(k)) {
        const raw = v;
        v = mergeKey(k,stale.get(k),raw,data[k]);
        stale.set(k,raw);
      }
      if (v === data[k]) return;
      data[k] = v;
      let submitted = false;
      if (k === military) {
        const entries = historyFor(v,data[history]);
        submitted = !!entries && entries !== data[history];
        if (entries) data[history] = entries;
      }
      saveAccount(); counters(); schedule(submitted);
    };
  }
  async function request(payload) {
    const init = {credentials:'same-origin',cache:'no-store',headers:{'Accept':'application/json'}};
    if (payload) {
      init.method='PUT'; init.headers['Content-Type']='application/json';
      init.body = JSON.stringify(payload);
      if (init.body.length < 16000) init.keepalive = true;
    }
    const controller = typeof AbortController === 'undefined' ? null : new AbortController();
    if (controller) init.signal = controller.signal;
    const timer = controller && setTimeout(() => controller.abort(),12000);
    try {
      const res = await fetch('/api/state',init);
      if (res.status === 401 || (payload && res.status === 403)) return {anonymous:true};
      if (!res.ok && res.status !== 409) throw new Error('无法同步学习进度');
      const snap = await res.json();
      // A compact success acknowledges this exact snapshot. A conflict
      // still carries all remote fields for the three-way merge.
      if (payload && res.ok && snap && snap.saved === true) {
        if (!snap.user || snap.user.id !== payload.userId || snap.revision !== payload.revision+1)
          throw new Error('同步版本不匹配');
        snap.data = payload.data;
      }
      if (!snap.user && !payload) return {anonymous:true};
      if (!valid(snap)) throw new Error('进度格式异常');
      return {snap,conflict:res.status===409};
    } finally { if (timer) clearTimeout(timer); }
  }
  function valid(snap) {
    return snap && snap.user && exists(snap.user.id) && typeof snap.user.name === 'string'
      && Number.isSafeInteger(snap.revision) && snap.revision >= 0 && validated(snap.data);
  }
  function accept(snap,opening) {
    if (opening) {
      user = {id:snap.user.id,name:snap.user.name};
      const cached = loadAccount(user.id) || {};
      const recover = validated(cached.base) && validated(cached.data);
      base = recover ? clean(cached.base) : {};
      data = recover ? clean(cached.data) : {};
    }
    // An access hint for rendering only. Never restore permissions from disk.
    user.isAdmin = snap.user.isAdmin === true;
    const incoming = clean(snap.data);
    const next = merge(base,data,incoming);
    if (next[military]) {
      const entries = historyFor(next[military],next[history]);
      if (entries) next[history] = entries;
    }
    replaceData(next);
    revision = snap.revision; base = incoming; lastSync = Date.now();
    nextRetry = 3000; saveAccount();
  }
  function leave(broadcast) {
    if (leaving) return;
    epoch++; leaving = true;
    clearTimeout(retry); cancelBatch();
    if (broadcast) {
      try { localStorage.setItem(switched,String(Date.now())); } catch (_) {}
    }
    w.location.reload();
  }
  async function login(snapshot) {
    epoch++;
    let snap = snapshot;
    if (!valid(snap)) snap = (await request()).snap;
    if (!valid(snap)) throw new Error('登录未完成，请再试一次');
    accept(snap,true);
    leave(true);
    return true;
  }
  function logout() {
    if (user && !dirty()) {
      try { localStorage.removeItem(prefix+'user:'+user.id); } catch (_) {}
    }
    leave(true);
  }
  async function perform(pull,token) {
    clearTimeout(retry); cancelBatch();
    publish(user ? 'syncing' : 'checking');
    try {
      if (pull) {
        const incoming = await request();
        if (token !== epoch) return false;
        if (incoming.anonymous) {
          if (user) { publish('expired'); leave(false); }
          else publish('guest');
          return false;
        }
        if (user && user.id !== incoming.snap.user.id) { leave(false); return false; }
        // A course already open as a guest must not inherit the account's keys.
        const f = frames();
        if (!user && f && Object.keys(f.studyViews).length) { leave(false); return false; }
        accept(incoming.snap,!user);
      }
      for (let attempt=0; dirty() && attempt<4; attempt++) {
        const sent = Object.assign({},data);
        const result = await request({userId:user.id,revision,data:sent,compact:true});
        if (token !== epoch) return false;
        if (result.anonymous || result.snap.user.id !== user.id) {
          publish('expired'); leave(false); return false;
        }
        if (result.conflict) accept(result.snap,false);
        else {
          // Rebase edits made while the request was in flight onto its result.
          base = sent;
          accept(result.snap,false);
        }
      }
      if (dirty()) throw new Error('请稍后重试');
      cancelBatch();
      publish(user ? 'synced' : 'guest');
      return true;
    } catch (_) {
      if (token !== epoch) return false;
      cancelBatch();
      publish(w.navigator && w.navigator.onLine === false ? 'offline' : 'error');
      if (user && !(w.navigator && w.navigator.onLine === false)) {
        retry = setTimeout(sync,nextRetry);
        nextRetry = Math.min(nextRetry*2,60000);
      }
      return false;
    }
  }
  function run(pull) {
    if (leaving) return Promise.resolve(false);
    if (busy) return busy;
    if (!pull && !dirty()) return Promise.resolve(true);
    busy = perform(pull,epoch).then(ok => { busy = null; return ok; },
      () => { busy = null; return false; });
    return busy;
  }
  // A pending save already checks the server revision; avoid an extra GET.
  function sync() { return run(!dirty()); }
  function flush() { return run(false); }
  async function importGuest(source) {
    if (!user || leaving) return Promise.resolve(false);
    // Import adds missing entries. Existing account answers take precedence.
    const sourceData = source === undefined ? guestData() : source;
    if (!isMap(sourceData) || !Object.keys(sourceData).length || !w.studyValidData(sourceData))
      throw new Error('这份学习记录格式不正确，请重新导出后再导入。');
    const incoming = clean(sourceData);
    if (incoming[military]) {
      const list = historyFor(incoming[military],incoming[history]);
      if (list) incoming[history] = list;
    }
    const merged = merge({},data,incoming);
    if (incoming[military] && data[military]) {
      const account = value(data[military],{}), imported = value(incoming[military],{});
      // Import must never change the active paper of an existing account.
      if (account.exam || imported.exam) {
        const state = value(merged[military],{});
        state.exam = account.exam || imported.exam;
        merged[military] = JSON.stringify(state);
      }
    }
    if (!w.studyValidData(merged)) throw new Error('记录无法合并，账号中的原有进度已保留。');
    replaceData(merged);
    saveAccount();
    return flush();
  }
  function start() {
    if (!started) {
      started = true;
      w.addEventListener('online',sync);
      w.addEventListener('pagehide',flush);
      w.addEventListener('storage',e => { if (e.key === switched) leave(false); });
      document.addEventListener('visibilitychange',() => {
        if (document.hidden) flush();
        else if (user) sync();
      });
      document.addEventListener('click',() => {
        if (stale.size) setTimeout(() => { invalidate(); publish(); },0);
      });
    }
    return sync();
  }
  w.studySync = {attach,start,login,logout,flush,sync,importGuest,status,subscribe};
})(window);

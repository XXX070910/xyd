// Inline the running build's ID so the comparison is against this open page.
(function () {
  'use strict';
  if (!window.fetch || !window.location || !/^https?:$/.test(window.location.protocol)) return;
  const current = '__STUDY_VERSION__';
  const notice = document.getElementById('versionNotice');
  const message = document.getElementById('versionMessage');
  const refresh = document.getElementById('versionRefresh');
  const later = document.getElementById('versionLater');
  const minute = 60000;
  let latest = current, snoozed = '', until = 0, last = -Infinity;
  let pending = null, applying = false;

  function inExam() {
    try {
      const record = window.shared && window.shared.getItem('desk.military.2026.v2');
      const exam = record && JSON.parse(record).exam;
      if(exam && !exam.done && exam.until > Date.now())return true;
      const math = window.shared && window.shared.getItem('desk.mathB.v1');
      return !!(math && JSON.parse(math).paper);
    } catch (_) { return false; }
  }
  function present() {
    const available = latest !== current && (latest !== snoozed || Date.now() >= until);
    notice.hidden = !available || inExam();
  }
  // Also called on exam start/submit. No network request is made here.
  window.studyUpdateNotice = present;

  async function readVersion() {
    const controller = window.AbortController ? new window.AbortController() : null;
    const timeout = controller && setTimeout(() => controller.abort(), 10000);
    try {
      const opts = {cache:'no-store', credentials:'omit'};
      if (controller) opts.signal = controller.signal;
      const response = await window.fetch('./version.json', opts);
      if (!response.ok) return null;
      const data = await response.json();
      const v = data && data.version;
      return typeof v === 'string' && /^[a-f0-9]{20}$/.test(v) ? v : null;
    } catch (_) {
      return null;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
  function check(force) {
    if (document.hidden || (window.navigator && window.navigator.onLine === false)) return;
    if (pending) return pending;
    const elapsed = Date.now() - last;
    if (!force && elapsed >= 0 && elapsed < 30000) return;
    last = Date.now();
    pending = readVersion().then(version => {
      pending = null;
      if (version) {
        if (version !== latest) message.textContent = '网站有新版本';
        latest = version;
      }
      present();
      return version;
    });
    return pending;
  }
  later.addEventListener('click', () => {
    if (applying) return;
    snoozed = latest;
    until = Date.now() + 30 * minute;
    notice.hidden = true;
    setTimeout(present, 30 * minute);
  });
  refresh.addEventListener('click', async () => {
    if (applying || notice.hidden || latest === current) return;
    if (inExam()) { present(); return; }
    applying = true;
    refresh.disabled = later.disabled = true;
    try {
      // Recheck connectivity and any intervening rollback before leaving this page.
      message.textContent = '正在检查更新…';
      const version = await check(true);
      if (!version) { message.textContent = '网络暂不可用，请稍后重试'; return; }
      if (version === current) return;
      const sync = window.studySync;
      if (sync && sync.status().dirty) {
        message.textContent = '正在同步进度…';
        if (!await sync.flush() || sync.status().dirty) {
          message.textContent = '进度尚未同步，请稍后重试';
          return;
        }
      }
      if (typeof persist !== 'undefined' && !persist && !(sync && sync.status().user)) {
        message.textContent = '本机无法保存进度，请先备份';
        return;
      }
      if (inExam() || document.hidden) { message.textContent = '网站有新版本'; present(); return; }
      message.textContent = '正在刷新…';
      window.location.reload();
    } catch (_) {
      message.textContent = '刷新未完成，请稍后重试';
    } finally {
      applying = false;
      refresh.disabled = later.disabled = false;
    }
  });
  document.addEventListener('visibilitychange', () => check(false));
  window.addEventListener('focus', () => check(false));
  window.addEventListener('pageshow', e => check(!!e.persisted));
  window.addEventListener('online', () => check(true));
  setInterval(() => check(false), 5 * minute);
  check(true);
})();

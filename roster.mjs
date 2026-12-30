// Rights come only from a server-side account key and an authenticated
// pre-rollout record. A new registration can never claim a reserved name.
const matches = (key, ref) => typeof ref === 'string' && /^[0-9a-f]{64}$/.test(ref) && key === 'users/' + ref;
export function isOwner(key, user, config) {
  return !!user && !Object.hasOwn(user, 'registeredAt') && matches(key, config.adminKey);
}

const DAY = 86400000;
const day = t => new Date(t + 8*3600000).toISOString().slice(0,10);
const recorded = t => Number.isSafeInteger(t) && t > 0;

// One calendar entry per account across devices. No visit times, IPs or
// per-course activity in the report. Discard stale days on the next visit.
export function markActive(user, now = Date.now()) {
  const date = day(now);
  if (user.activeDays?.includes(date)) return user;
  const start = day(now-6*DAY);
  const recent = (user.activeDays || []).filter(d => d >= start && d < date);
  return {...user, metricsFrom:user.metricsFrom || now, activeDays:[...recent, date]};
}

// Keep simultaneous reads bounded and release the raw record after projection.
// Count only real registration timestamps. Historical sign-ups have no date.
export async function overview(store, self, config, projectRole) {
  const asOf = Date.now();
  let since = asOf;
  const users = [], days = Array.from({length:7}, (_,i) => ({
    date:day(asOf-(6-i)*DAY), registered:0, active:0
  }));
  const seen = new Set();
  async function project(key) {
    const u = (await store.read(key))?.value;
    if (!u || typeof u.name !== 'string') throw Error('Account unavailable');
    const registeredAt = recorded(u.registeredAt) ? u.registeredAt : null;
    const isSelf = key === self, isTest = !isSelf && matches(key,config.testKey);
    users.push({name:u.name, registeredAt, isTest, isSelf,
      ...(projectRole && !isTest ? await projectRole(key,u) : {})});
    if (recorded(u.metricsFrom)) since = Math.min(since,u.metricsFrom);
    if (registeredAt) since = Math.min(since,registeredAt);
    if (isTest) return;
    const signedUp = registeredAt ? day(registeredAt) : null;
    for (const d of days) {
      if (d.date === signedUp) d.registered++;
      if (u.activeDays?.includes(d.date)) d.active++;
    }
  }
  let batch = [];
  for await (const key of store.userKeys()) {
    if (!/^users\/[0-9a-f]{64}$/.test(key) || seen.has(key)) continue;
    seen.add(key);
    batch.push(key);
    if (batch.length === 8) { await Promise.all(batch.map(project)); batch = []; }
  }
  await Promise.all(batch.map(project));
  if (!seen.has(self)) throw Error('Incomplete directory');
  users.sort((a,b) => Number(a.isTest)-Number(b.isTest) ||
    b.registeredAt - a.registeredAt || a.name.localeCompare(b.name,'zh-CN'));
  return {asOf,since,users,days};
}

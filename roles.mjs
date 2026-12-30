// Extend the study API without changing course state, login records or session cookies.
import {createHash} from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
const roleKey = id => 'roles/v1/' + hash(id);
const keyFor = configured => typeof configured === 'string' && /^[0-9a-f]{64}$/.test(configured)
  ? 'users/' + configured : null;
const isVersion = n => Number.isSafeInteger(n) && n >= 0;
const validName = name => typeof name === 'string' && /^[a-zA-Z0-9_\-\u3400-\u9fff]{3,24}$/.test(name);
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 128;
const reply = (body, status = 200) => Response.json(body, {status, headers: {
  'Cache-Control': 'private, no-store', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff'
}});
const fail = (status, error) => reply({error}, status);
const forbidden = () => fail(403, '当前账号没有这项权限。');
const stale = () => fail(409, '权限记录已有变化，请刷新后再试。');
const unavailable = () => fail(503, '账号服务暂时不可用，请稍后重试。');
const messages = Object.freeze({
  admin: '恭喜，你已经成为该网站的管理员。',
  user: '你已被撤销管理员资格。'
});

// The account id, unlike a nickname, is never reused on re-registration.
// Both status and its notice live in ONE record, conditional on the same ETag.
function record(entry) {
  if (!entry) return {role:'user',version:0,readThrough:0,events:[]};
  const v = entry.value;
  if (!v || !['user','admin'].includes(v.role) || !isVersion(v.version) ||
      !isVersion(v.readThrough) || v.readThrough > v.version || !Array.isArray(v.events))
    throw new Error('Invalid role record');
  return {role:v.role,version:v.version,readThrough:v.readThrough,events:v.events};
}
function personal(user, r) {
  return reply({id:user.id,name:user.name,role:r.role,version:r.version,
    notices:r.events.map(e => ({version:e.version,at:e.at,text:messages[e.role],read:e.version<=r.readThrough}))});
}

// Preserve every unread notice and the most recent 50 read notices.
const retained = (events, cursor) => events.filter(e => e.version > cursor - 50);

async function update(store, id, transform) {
  const key = roleKey(id);
  for (let n = 0; n < 5; n++) {
    const entry = await store.read(key);
    const result = transform(record(entry));
    if (result instanceof Response) return result;
    if (await store.write(key,result.value,entry?.tag)) return result.response;
  }
  return stale();
}

async function change(store, config, actor, body, keyName) {
  if (actor.role !== 'owner') return forbidden();
  const {id,name,version,role} = body;
  if (!validId(id) || !validName(name) || !isVersion(version) || !['admin','user'].includes(role))
    return fail(400, '请选择已有账号并确认要设置的权限。');
  const key = keyName(name);
  if (id === actor.id || key === keyFor(config.adminKey) || key === keyFor(config.testKey)) return forbidden();
  const user = (await store.read(key))?.value;
  if (!user || user.id !== id || user.name !== name) return stale();
  return update(store, user.id, r => {
    // Double clicks and retried requests cannot duplicate notices. A stale grant
    // cannot undo a newer revocation, including after a switch back to 'user'.
    if (r.role === role && (r.version === version || r.version === version + 1))
      return reply({id,name,version:r.version,role,changed:false});
    if (version !== r.version) return stale();
    const event = {version:version+1,role,at:Date.now()};
    const value = {...r,role,version:event.version,events:[event,...r.events]};
    return {value,response:reply({id,name,version:value.version,role,changed:true})};
  });
}

function acknowledge(store, actor, body) {
  if (body.id !== actor.id) return forbidden();
  if (!isVersion(body.version)) return fail(400, '请确认已查看的公告。');
  return update(store,actor.id,r => {
    if (body.version > r.version) return stale();
    if (body.version <= r.readThrough) return personal(actor,r);
    const value = {...r,readThrough:body.version,events:retained(r.events,body.version)};
    return {value,response:personal(actor,value)};
  });
}

// The main router handles method, path, origin, content type and body checks.
// Resolve the role only after authenticating the existing HttpOnly session.
export async function roleApi(req, store, config, {key,valid,body,keyName,isOwner,overview}) {
  const url = new URL(req.url), path = url.pathname.slice('/api/roles/'.length);
  if (req.headers.has('origin') && req.headers.get('origin') !== url.origin)
    return fail(403, '请从自习室网页发起请求。');
  async function authenticate() {
    const u = (await store.read(key))?.value;
    if (!valid(u)) return fail(401,'登录状态已过期，请重新登录。');
    // A different tab may have switched the HttpOnly cookie. No request may
    // read the new account's messages on the old account's screen.
    if (req.headers.get('X-Study-User') !== u.id)
      return fail(403,'账号已切换，请刷新后再试。');
    if (!validId(u.id) || !validName(u.name) || keyName(u.name) !== key) return forbidden();
    const identity = {id:u.id,name:u.name};
    // Only the pre-existing owner bound by the server configuration is eligible.
    if (isOwner(key,u,config))
      return {...identity,role:'owner',version:0,events:[],readThrough:0};
    return {...identity,...record(await store.read(roleKey(u.id)))};
  }
  try {
    const actor = await authenticate();
    if (actor instanceof Response) return actor;
    if (path === 'me') return personal(actor,actor);
    if (path === 'change') return await change(store,config,actor,body,keyName);
    if (path === 'read') {
      if (actor.role === 'owner') return body.id === actor.id && body.version === 0
        ? personal(actor,actor) : forbidden();
      return await acknowledge(store,actor,body);
    }
    if (path !== 'overview' || actor.role === 'user') return forbidden();
    // Reuse the same seven-day statistics and the bounded account scan.
    // ID and role fields are necessary solely in the owner's editing UI.
    async function projectRole(k,u) {
      if (!validId(u.id) || !validName(u.name) || keyName(u.name) !== k)
        throw new Error('Invalid account');
      const r = key === k ? actor : record(await store.read(roleKey(u.id)));
      return {id:u.id,role:r.role,version:r.version};
    }
    const owner = actor.role === 'owner';
    const report = await overview(store,key,config,owner ? projectRole : undefined);
    // Check immediately before sending, in case of sign-out or revocation
    // during a directory scan. Return an explicit allowlist of public fields.
    const current = await authenticate();
    if (current instanceof Response) return current;
    if (current.id !== actor.id || current.role !== actor.role || current.version !== actor.version)
      return forbidden();
    const users = report.users.filter(u=>!u.isTest).map(({name,registeredAt,id,role,version}) =>
      owner ? {name,registeredAt,id,role,version} : {name,registeredAt});
    const {days,asOf,since} = report;
    return reply({role:actor.role,total:users.length,users,days,asOf,since});
  } catch {
    return unavailable();
  }
}

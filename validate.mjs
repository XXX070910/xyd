// The wire format is a map of local storage keys to their string values.
// Keep this module independent of the storage adapter and browser environment.
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const record = obj => obj !== null && typeof obj === 'object' && !Array.isArray(obj)
  && (Object.getPrototypeOf(obj) === Object.prototype || Object.getPrototypeOf(obj) === null);
const int = (n, max, min = 0) => Number.isSafeInteger(n) && n >= min && n <= max;
const time = n => int(n, 8640000000000000, 1);
const bool = v => typeof v === 'boolean';
const index = (s, max) => /^(0|[1-9]\d{0,2})$/.test(s) && +s <= max;
const map = (keyOK, valueOK) => obj => record(obj)
  && Object.keys(obj).every(key => keyOK(key) && valueOK(obj[key], key));
const fields = (obj, schema) => record(obj)
  && Object.keys(obj).every(key => own(schema, key) && schema[key](obj[key]));

// Chapter 0 and chapter 7 have half as many cards and quizzes as the other chapters.
function econKey(id, separator, limit) {
  return typeof id === 'string' && /^[01234578]/.test(id) && id[1] === separator
    && index(id.slice(2), ('07'.includes(id[0]) ? limit / 2 : limit) - 1);
}
const card = key => econKey(key, '_', 16);
const quiz = key => econKey(key, 'q', 8);
const graphs = new Set((
  'c1-equilibrium c1-movement c1-market-demand c1-shift-supply c1-two-shifts c1-cobweb c1-point c1-arc ' +
  'c1-revenue c1-supply-elasticity c1-floor c1-ceiling c1-tax c1-tax-share c1-harvest ' +
  'c2-tu-mu c2-surplus c2-mrs c2-substitutes c2-complements c2-budget c2-optimum c2-icc c2-engel ' +
  'c2-pcc c2-demand c2-hicks c2-giffen c2-risk c3-tp c3-stages c3-isoquant c3-isocost c3-optimum ' +
  'c3-expansion c3-tc c3-average c3-envelope c4-price c4-trtc c4-profit c4-loss c4-shutdown c4-supply ' +
  'c4-aggregate c4-surplus c4-longrun c4-industry c5-mr c5-tr c5-price c5-margin c5-discrimination ' +
  'c5-dd c5-tangent c5-cournot c5-kink c5-cartel c7-better c7-efficient c7-welfare c8-loss ' +
  'c8-regulation c8-pollution c8-tax c8-positive c8-goods c8-public c8-lorenz c8-gini'
).split(' '));
const graphMap = map(id => graphs.has(id), bool);
// Question IDs are append-only to preserve older saved answers and exams.
const ranges = {s: [[0, 208], [390, 437]], m: [[209, 348], [438, 453]], r: [[349, 389]], t: [[454, 470]]};
const maxQuestion = 470;
const poolSize = key => ranges[key].reduce((n, [lo, hi]) => n + hi - lo + 1, 0);
const kind = key => typeof key === 'string' && own(ranges, key);
const question = key => index(key, maxQuestion);
const letters = v => typeof v === 'string' && /^A?B?C?D?E?$/.test(v);

function order(ids, key) {
  if (!Array.isArray(ids)) return false;
  const spans = ranges[key], [lo, hi] = spans[0];
  // Pre-update shuffles are valid only if they contain the entire old pool.
  if (ids.length === hi - lo + 1) return ids.every(id => int(id, hi, lo)) && new Set(ids).size === ids.length;
  return ids.length === poolSize(key) && ids.every(id => spans.some(([a, b]) => int(id, b, a)))
    && new Set(ids).size === ids.length;
}
function exam(e) {
  if (e === null) return true;
  if (!record(e) || !Array.isArray(e.ids) || ![20, 40, 60].includes(e.ids.length)) return false;
  const set = new Set(e.ids);
  return e.ids.every(id => int(id, maxQuestion)) && set.size === e.ids.length
    && int(e.pos, e.ids.length - 1) && bool(e.done) && time(e.until)
    && map(k => question(k) && set.has(+k), letters)(e.ans)
    && (!own(e, 'used') || int(e.used, e.ids.length * 60))
    && Object.keys(e).every(k => ['ids', 'ans', 'done', 'pos', 'until', 'used'].includes(k));
}
function military(obj) {
  return fields(obj, {
    k: kind,
    last: map(kind, (p, key) => int(p, poolSize(key) - 1)),
    mode: map(kind, n => int(n, 2)),
    orders: map(kind, order),
    res: map(question, v => v === '-' || (v !== '' && letters(v))),
    draft: map(question, letters),
    stars: map(question, bool),
    exam
  }) && Object.keys(obj.mode || {}).every(k => obj.mode[k] !== 1 || (obj.orders && own(obj.orders, k)));
}
function history(records) {
  return Array.isArray(records) && records.length <= 50 && records.every(r =>
    record(r) && Object.keys(r).length === 5
    && typeof r.id === 'string' && /^[A-Za-z0-9._:-]{1,96}$/.test(r.id)
    && !['__proto__', 'prototype', 'constructor'].includes(r.id)
    && time(r.at) && int(r.total, maxQuestion + 1, 1) && int(r.correct, r.total)
    && int(r.score, 100) && r.score === Math.round(r.correct * 100 / r.total))
    && new Set(records.map(r => r.id)).size === records.length;
}

const mathTopic = id => typeof id==='string' && /^(1[1-9]|2[1-7]|3[1-8]|4[1-7]|5[1-8]|6[1-6])$/.test(id);
const mathItem = id => typeof id==='string' && id.length===3 && mathTopic(id.slice(0,2)) && /^[1-4]$/.test(id[2]);
const validators = {
  'glx-review-799-v1': v => fields(v, {
    marks: map(k => index(k, 149), val => ['yes', 'again', 'new'].includes(val)),
    current: n => int(n, 149)
  }),
  'micro-s2-v1': v => fields(v, {
    done: map(card, bool), stars: map(card, bool), wrong: map(quiz, bool),
    seen: map(quiz, n => int(n, 3)), last: card
  }),
  'micro.atlas.rev1': v => fields(v, {
    star: graphMap, done: graphMap, wrong: graphMap, seen: graphMap,
    last: id => id === '' || graphs.has(id)
  }),
  'desk.military.2026.v2': military,
  'desk.mathB.v1': v => fields(v, {
    last: mathTopic, pos: mathItem, stars: map(mathItem,bool), done: map(mathTopic,bool),
    res: map(mathItem,(n,id)=>id[2]==='4' ? Math.abs(n)===5 && Number.isInteger(n) : int(Math.abs(n),4,1) && Number.isInteger(n))
  }),
  'desk.last': v => ['m', 'e', 'a', 'j', 'c'].includes(v),
  'desk.examHistory': history
};
export function validData(data) {
  try {
    return record(data) && Object.keys(data).every(key => {
      const raw = data[key];
      return own(validators, key) && typeof raw === 'string' && raw.length <= 65536
        && validators[key](key === 'desk.last' ? raw : JSON.parse(raw));
    });
  } catch {
    return false;
  }
}

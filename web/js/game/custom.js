// Missions that are not part of a campaign: free flight, instant action and the
// player's own missions from the editor. All three become ordinary mission data
// (see missions.js) marked with own: 'free' | 'instant' | 'editor'.
import { UNITS } from './units.js';
import { PRESETS } from './arms.js';
import { CAMPAIGNS, ORDER, UA } from './missions.js';
import { THEATERS } from '../gfx/world.js';

export const HALFMAP = 12000;
export const SKY = ['clear', 'partly', 'overcast', 'misty', 'dawn', 'sunset', 'dusk', 'night', 'winter', 'desert', 'storm'];
export const LOADS = Object.keys(PRESETS), STARTS = ['runway', 'road', 'air'];
export const WINGS = ['', 'gripenC', 'gripenE', 'f18', 'f35fi', 'f35no', 'f35dk', 'f16pl', 'typhoon', 'rafale'];
export const FOES = ['fighters', 'bombers', 'helos', 'drones', 'armour', 'ships', 'sams'];
export const JOBS = { e: ['', 'kill', 'stop', 'look', 'jam'], f: ['', 'guard'], n: ['', 'look', 'guard'] };
export const PLACES = {
  finland: ['South-east Finland', 'Sydöstra Finland', 'Південно-Східна Фінляндія'], lapland: ['Lapland', 'Lappland', 'Лапландія'], norway: ['Arctic Norway', 'Nordnorge', 'Арктична Норвегія'], aland: ['Åland', 'Åland', 'Аландські острови'],
  petersburg: ['The Gulf at St Petersburg', 'Viken vid S:t Petersburg', 'Затока біля Санкт-Петербурга'], gotland: ['Gotland', 'Gotland', 'Готланд'], denmark: ['The Danish straits', 'Öresund', 'Данські протоки'], baltic: ['The Baltic states', 'Baltikum', 'Країни Балтії'],
  poland: ['Eastern Poland', 'Östra Polen', 'Східна Польща'], kaliningrad: ['The coast at Kaliningrad', 'Kusten vid Kaliningrad', 'Узбережжя біля Калінінграда'], romania: ['The Danube delta', 'Donaudeltat', 'Дельта Дунаю'], donbas: ['Donbas', 'Donbas', 'Донбас'], crimea: ['Crimea', 'Krim', 'Крим'],
  kyiv: ['Kyiv', 'Kyiv', 'Київщина'], kharkiv: ['Kharkiv', 'Charkiv', 'Харківщина'], kherson: ['Kherson and Snake Island', 'Cherson och Ormön', 'Херсонщина та острів Зміїний'], blacksea: ['The coast at Odesa', 'Kusten vid Odesa', 'Узбережжя Одещини'], azov: ['The Sea of Azov', 'Azovska sjön', 'Азовське море'],
  zaporizhzhia: ['Zaporizhzhia', 'Zaporizjzja', 'Запоріжжя'], belarus: ['Belarus', 'Belarus', 'Білорусь'], suwalki: ['The Suwalki corridor', 'Suwalkikorridoren', 'Сувальський коридор'],
};
export const PLACE_IDS = ORDER.filter((c) => PLACES[c]);
const theatreOf = (c) => CAMPAIGNS[c].theater;
export const hasSea = (c) => !!THEATERS[theatreOf(c)].coast;
const WING = { finland: 'f18', aland: 'f18', petersburg: 'f35fi', lapland: 'f35no', norway: 'f35no', denmark: 'f35dk', baltic: 'f35dk', romania: 'typhoon', gotland: 'gripenE', belarus: 'gripenE' };
export const wingFor = (c) => WING[c] || 'f16pl';
const ukr = (c) => UA.includes(c), op = (c) => (ukr(c) ? { op: 'ua' } : {});
const wings = (c, l) => l.filter(Boolean).slice(0, 2).map((u, i) => ({ u, n: 1, tag: 'wing', at: [i * 60, 0], side: 'f', wing: 1, slot: i, ...(u === 'f16pl' ? op(c) : {}) }));
// where the enemy comes from: 1 south, -1 north
const front = (c) => { const T = THEATERS[theatreOf(c)]; return T.coast === 's' || T.south ? 1 : -1; };
const eyes = (c) => ({ u: ukr(c) ? 'erieye' : 'globaleye', n: 1, tag: 'aew', side: 'f', at: [0, -front(c) * 10800], alt: ukr(c) ? 2600 : 4200, leg: 4200, ...op(c) });
const tanker = (c) => ({ u: 'tankerJet', n: 1, tag: 'gas', side: 'f', at: [0, -front(c) * 9500], alt: 2600, leg: 6500, wide: 3600, v: 165 });
const inAir = (c) => ({ at: [-3000, -front(c) * 9000], to: [0, 0], alt: 1500 });
const base = (own, c, o) => ({ own, c, n: 2 + (o.seed || 1) % 4, theater: theatreOf(c), seed: o.seed || 1, sky: o.sky, load: o.load, start: o.start === 'air' ? inAir(c) : o.start, roadbase: 1, foeBase: 1, wings: wings(c, o.wings) });

// --- free flight ------------------------------------------------------------------------
export const FREE0 = { mode: 'free', c: 'gotland', sky: 'clear', start: 'runway', load: 'swing', wings: ['', ''], foes: ['fighters'], amount: 2, waves: 3, tanker: true };
export function cleanFree(o) {
  const g = o && typeof o === 'object' ? o : {}, one = (v, L, d) => (L.includes(v) ? v : d), foes = [].concat(g.foes || []).filter((x) => FOES.includes(x));
  return { mode: one(g.mode, ['free', 'instant'], 'free'), c: one(g.c, PLACE_IDS, FREE0.c), sky: one(g.sky, SKY, 'clear'), start: one(g.start, STARTS, 'runway'), load: one(g.load, LOADS, 'swing'), wings: [0, 1].map((i) => one(g.wings?.[i], WINGS, '')), foes: foes.length ? foes : ['fighters'], amount: one(g.amount, [1, 2, 3], 2), waves: one(g.waves, [1, 2, 3, 5], 3), tanker: g.tanker !== false };
}
export function freeFlight(o) {
  return { ...base('free', o.c, o), id: 'free', title: PLACES[o.c], brief: ['No orders today. Fly where you like. Land at the base for fuel and weapons, or find the tanker.', 'Inga order i dag. Flyg vart du vill. Landa på basen för bränsle och vapen, eller leta upp tankflygplanet.', 'Сьогодні жодних наказів. Летіть куди завгодно. Сідайте на базу по пальне й зброю або шукайте заправника.'],
    goals: [{ k: 'free', text: ['Free flight', 'Fri flygning', 'Вільний політ'] }], units: [eyes(o.c), ...(o.tanker ? [tanker(o.c)] : []), { u: 'liner', n: 1, tag: 'civil', side: 'n', at: [-9000, 5000], goto: [15000, -3000], alt: 3000, v: 150 }] };
}
// --- instant action: the chosen enemies in waves ---------------------------------------------
export function instantAction(o) {
  const c = o.c, d = front(c), sea = hasSea(c), U = [eyes(c), ...(o.tanker ? [tanker(c)] : [])], foes = o.foes.filter((x) => x !== 'ships' || sea), k = o.amount, add = (u, n, at, x) => U.push({ u, n, tag: 'foe', at, ...x });
  if (!foes.length) foes.push('fighters');
  for (let w = 0; w < o.waves; w++) for (const [i, kind] of foes.entries()) {
    const t = w ? w * 75 + i * 8 : i * 4 && 2 + i * 4, x = ((w * 2 + i) % 5 - 2) * 2300, far = d * (15500 + i * 500), T = t ? { t } : {};
    if (kind === 'fighters') add([['su27'], ['su30'], ['su35'], ['mig29'], ['su57']][w % 5][0], k === 3 ? 3 : k, [x, far], { goto: [0, -d * 1000], alt: 3000 + (w % 3) * 500, ...T });
    else if (kind === 'bombers') add(['su24', 'su34', 'su25'][w % 3], k + 1, [x, far + d * 1500], { goto: ['town0'], alt: 900 + (w % 2) * 900, gap: 420, ...T });
    else if (kind === 'helos') add([['mi24'], ['ka52'], ['mi8', 'mi24']][w % 3], k + 1, [x * 0.8, d * 10500], { goto: ['cross', x / 10, 0], gap: 180, ...T });
    else if (kind === 'drones') add('shahed', k * 3 + 1, [x, d * 11000], { goto: ['town0'], gap: 180, alt: 320, ...T });
    else if (kind === 'armour') U.push({ u: ['t72', 'bmp', 't72', 'truck'], n: k * 3 + 1, tag: 'foe', road: 6200 - w * 250, end: -4500, dir: -1, v: 8, ...T });
    else if (kind === 'ships') { add('patrol', k + 1, ['sea', 1200 + x / 4, 5200], { goto: ['sea', x / 4, 700], gap: 240, ...T }); if (k > 1) add(w % 2 ? 'landing' : 'corvette', k - 1, ['sea', x / 4, 6200], { goto: ['sea', 0, 1200], gap: 320, ...T }); }
    else if (kind === 'sams' && w < 3) { const s = [`s${d > 0 ? 8 - w * 2 : 1 + w * 2}`]; add('sam', k, s, { r: 170, ...T }); add('zsu', k, s, { r: 200, ...T }); add('radar', 1, s, { r: 90, ...T }); }
  }
  return { ...base('instant', c, o), id: 'instant', title: PLACES[c], par: 240 + o.waves * 90, brief: ['The sky is not empty for long. Shoot down or destroy everything that comes.', 'Himlen är inte tom länge. Skjut ner eller förstör allt som kommer.', 'Небо недовго буде порожнім. Збивайте й нищте все, що з’явиться.'], goals: [{ k: 'kill', tag: 'foe', part: 0.8, text: ['Destroy the enemy waves', 'Slå ut fiendens vågor', 'Знищте ворожі хвилі'] }], units: U };
}

// --- the player's own missions ------------------------------------------------------------------
// A plan is what the editor stores and what players send to each other:
// { v: 1, id, name, note, c, seed, sky, load, start, from: [x, z], alt, wings: [a, b],
//   part, hold, home, groups: [{ u, side, n, x, z, to: [x, z] | null, alt, t, job }] }
const BIGAIR = ['tu95', 'tu160', 'tu22m', 'a50', 'erieye', 'globaleye', 'tankerJet', 'liner'], ONE = ['bridge', 'railbridge', 'power', 'cp', 'station', 'a50', 'erieye', 'globaleye', 'tankerJet', 'jtac'];
export const PALETTE = {
  e: { air: ['su24', 'su25', 'su27', 'su30', 'su34', 'su35', 'su57', 'mig29', 'mig31', 'mig35', 'tu22m', 'tu95', 'tu160', 'a50', 'mi8', 'mi24', 'ka52', 'shahed', 'orlan', 'hunter'], ground: ['t72', 't55', 'bmp', 'bmd', 'btr', 'zsu', 'sam', 'lsam', 'radar', 'grad', 'howitzer', 'command', 'truck', 'tanker', 'jeep', 'soldier', 'manpad'], sea: ['patrol', 'corvette', 'frigate', 'landing', 'sub'], fix: ['bridge', 'railbridge', 'cp', 'bunker', 'ammo', 'fuel', 'depot', 'tent', 'parked', 'hangar', 'tower', 'mast', 'substation', 'power'] },
  f: { air: ['gripenC', 'gripenE', 'f18', 'f35fi', 'f35no', 'f35dk', 'f16pl', 'typhoon', 'rafale', 'erieye', 'globaleye', 'tankerJet', 'liner'], ground: ['m1', 'bradley', 'btr', 'zsu', 'truck', 'soldier', 'jtac'], sea: ['visby', 'tankerShip'], fix: ['bridge', 'depot', 'fuel', 'power', 'substation', 'cp', 'tent'] },
  n: { air: ['liner'], sea: ['tankerShip'] },
};
export const kindsOf = (side) => Object.keys(PALETTE[side]);
export const known = (side, u) => Object.values(PALETTE[side] || {}).some((l) => l.includes(u));
export const maxOf = (u) => (ONE.includes(u) ? 1 : BIGAIR.includes(u) ? 4 : u === 'soldier' ? 24 : 12);
export const flies = (u) => UNITS[u].cl === 'air', moves = (u) => !['fix'].includes(UNITS[u].cl) && UNITS[u].v > 0 && UNITS[u].role !== 'orbit';
export const jobsOf = (side, u) => JOBS[side].filter((j) => (j === 'stop' ? moves(u) : j === 'look' ? flies(u) && !UNITS[u].slow && !UNITS[u].helo || u === 'tankerShip' : j === 'jam' ? !!UNITS[u].emit : true));
export const PLAN0 = () => ({ v: 1, id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name: '', note: '', c: 'gotland', seed: 1, sky: 'clear', load: 'swing', start: 'runway', from: [-3000, 9000], alt: 1500, wings: ['', ''], part: 1, hold: 0, home: false, groups: [] });
export const MAXGROUPS = 40, MAXUNITS = 140;
const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), xz = (v, d) => (Array.isArray(v) && v.length === 2 ? [Math.round(num(v[0], -15000, 15000, 0)), Math.round(num(v[1], -15000, 15000, 0))] : d);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '');
// Nothing that comes from a file or a message is trusted: every field is checked.
export function cleanPlan(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1 || !Array.isArray(o.groups)) return null; const d = PLAN0(), one = (v, L, e) => (L.includes(v) ? v : e), groups = []; let sum = 0;
  for (const g of o.groups.slice(0, MAXGROUPS)) { if (!g || !JOBS[g.side] || typeof g.u !== 'string' || !known(g.side, g.u)) continue; const n = Math.round(num(g.n, 1, maxOf(g.u), 1)); if ((sum += n) > MAXUNITS) break; groups.push({ u: g.u, side: g.side, n, x: Math.round(num(g.x, -15000, 15000, 0)), z: Math.round(num(g.z, -15000, 15000, 0)), to: moves(g.u) ? xz(g.to, null) : null, alt: Math.round(num(g.alt, 60, 6000, 2000)), t: Math.round(num(g.t, 0, 900, 0)), job: one(g.job, jobsOf(g.side, g.u), '') }); }
  return { v: 1, id: /^m[a-z0-9]{4,20}$/.test(o.id) ? o.id : d.id, name: str(o.name, 48), note: str(o.note, 400), c: one(o.c, PLACE_IDS, d.c), seed: Math.round(num(o.seed, 1, 9, 1)), sky: one(o.sky, SKY, d.sky), load: one(o.load, LOADS, d.load), start: one(o.start, STARTS, d.start), from: xz(o.from, d.from), alt: Math.round(num(o.alt, 200, 6000, d.alt)), wings: [0, 1].map((i) => one(o.wings?.[i], WINGS, '')), part: one(o.part, [0.5, 0.75, 1], 1), hold: Math.round(num(o.hold, 0, 900, 0)), home: o.home === true, groups };
}
const TAG = { kill: 'tgt', stop: 'run', look: 'look', guard: 'own', jam: 'net' };
export function planMission(p) {
  const G = p.groups, by = (j) => G.filter((g) => g.job === j), sum = (l) => l.reduce((s, g) => s + g.n, 0), goals = [], three = (s) => [s, s, s], ours = G.find((g) => g.side === 'f' && g.job === 'guard' && !flies(g.u)) || G.find((g) => g.side === 'f' && !flies(g.u));
  if (by('jam').length) goals.push({ k: 'jam', tag: 'net', t: 40, text: ['Blind the radars', 'Blända radarstationerna', 'Засліпіть радари'] });
  if (by('look').length) goals.push({ k: 'ident', tag: 'look', n: sum(by('look')), near: by('look').some((g) => UNITS[g.u].cl === 'sea') ? 650 : 260, text: ['Fly close and identify', 'Flyg nära och identifiera', 'Підлетіть ближче й розпізнайте'] });
  if (by('kill').length) goals.push({ k: 'kill', tag: 'tgt', part: p.part, text: ['Destroy the targets', 'Förstör målen', 'Знищте цілі'] });
  if (by('stop').length) goals.push({ k: 'kill', tag: 'run', part: p.part, text: ['Destroy the attackers', 'Slå ut angriparna', 'Знищте нападників'] }, { k: 'stop', tag: 'run', max: Math.max(1, Math.ceil(sum(by('stop')) * 0.4)), text: ['Do not let them get through', 'Släpp inte igenom dem', 'Не дайте їм прорватися'] });
  if (by('guard').length) goals.push({ k: 'guard', tag: 'own', min: Math.max(1, Math.ceil(sum(by('guard')) / 2)), text: ['Protect our own', 'Skydda våra egna', 'Захистіть своїх'] });
  if (p.hold) goals.push({ k: 'hold', t: p.hold, text: ['Hold out', 'Håll ut', 'Протримайтеся'] });
  if (p.home) { let a = -1; goals.forEach((g, i) => { if (!['guard', 'stop'].includes(g.k)) a = i; }); goals.push({ k: 'land', at: 'air', ...(a >= 0 ? { after: a } : {}), text: ['Land at base', 'Landa på basen', 'Сядьте на базі'] }); }
  if (!goals.some((g) => !['guard', 'stop'].includes(g.k))) goals.push({ k: 'free', text: ['Free flight', 'Fri flygning', 'Вільний політ'] });
  const units = G.map((g) => { const K = UNITS[g.u], s = { u: g.u, n: g.n, side: g.side, tag: TAG[g.job] || 'misc', at: [g.x, g.z], exact: 1 }; if (g.t) s.t = g.t; let to = g.to;
    if (K.cl === 'air') { if (!K.helo) s.alt = g.alt; if (K.big || g.side !== 'f') s.gap = K.big ? 700 : K.slow ? 170 : K.helo ? 160 : 260; if (g.u === 'liner') s.v = 150; if (!to && moves(g.u)) to = g.side === 'e' && ours ? [ours.x, ours.z] : g.u === 'liner' || g.side === 'n' ? [-g.x || 9000, -g.z] : [Math.round(g.x * 0.15), Math.round(g.z * 0.15)]; if (['tu95', 'tu160', 'tu22m'].includes(g.u) && g.job !== 'look') Object.assign(s, { kh: 2, khTag: 'kh', standoff: 11000 }); if (g.job === 'look') Object.assign(s, { passive: 1, fighter: 1 }, K.big ? {} : { steady: 190 }); if (K.aew) Object.assign(s, { leg: 4200 }, ukr(p.c) ? { op: 'ua' } : {}); if (g.u === 'tankerJet') Object.assign(s, { leg: 6500, wide: 3600, v: 165 }); if (g.u === 'a50') s.leg = 3500; if (g.u === 'orlan') s.leg = 2000; if (g.u === 'f16pl' && ukr(p.c)) s.op = 'ua'; }
    else if (K.cl === 'fix') { if (g.n > 1) Object.assign(s, { row: Math.ceil(Math.sqrt(g.n)), gap: g.u === 'tent' ? 20 : 52 }); if (g.u === 'parked') Object.assign(s, { row: g.n, gap: 46, yaw: 0 }); }
    else if (!to) s.r = K.cl === 'sea' ? 200 + g.n * 90 : K.cl === 'foot' ? 14 + g.n * 3 : 40 + g.n * 12;
    if (to) s.goto = to; return s; });
  const name = p.name || '…', aim = G.find((g) => g.job && g.side === 'e') || { x: 0, z: 0 }, near = Math.hypot(aim.x - p.from[0], aim.z - p.from[1]) < 300;
  return { own: 'editor', c: p.c, id: p.id, n: 2 + p.seed % 4, theater: theatreOf(p.c), seed: p.seed, sky: p.sky, load: p.load, roadbase: 1, foeBase: 1, title: three(name), brief: three(p.note), start: p.start === 'air' ? { at: p.from, to: near ? [p.from[0], p.from[1] - 1000] : [aim.x, aim.z], alt: p.alt } : p.start, wings: wings(p.c, p.wings), goals, units };
}

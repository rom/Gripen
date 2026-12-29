// The battle: every unit and its behaviour, sensors and datalink, projectiles,
// damage, objectives and score. It knows nothing of screens or sound; it
// reports what happens through emit(event, data). Air combat is in air.js.
import { THREE, V, clamp, damp, lerp, rng, hash } from '../gfx/common.js';
import { vehicle, vehicleInfo, paint, sign } from '../gfx/vehicles.js';
import { building, buildingMesh } from '../gfx/buildings.js';
import { ship, wagon, burnt } from '../gfx/ships.js';
import { bakeSoldier } from '../gfx/human.js';
import { UNITS, DIFFS } from './units.js';
import { UA } from './missions.js';
import { ARMS, VARIANTS, SLOTS, stationsOf } from './arms.js';
import { wrap, GRAV } from './flight.js';
import { airMixin } from './air.js';
import { meMixin } from './pilot.js';

const UP = V(0, 1, 0), R = Math.random, PI = Math.PI, spread = (a) => (R() - 0.5) * 2 * a;
const a1 = V(), a2 = V(), mq = new THREE.Quaternion(), fq = new THREE.Quaternion(), m4 = new THREE.Matrix4();
const FRAMES = [['run', 0], ['run', 0.17], ['run', 0.34], ['run', 0.51], ['aim', 0], ['kneel', 0], ['prone', 0], ['guard', 0]], LAUNCH = [['kneel', 0, 1], ['aim', 0, 1]], pools = new Map();
const BUILDS = { cp: 'command' }, HELO = new Set(['mi8', 'ka52', 'mi24', 'il76']), WAGON = { loco: 'loco', wtank: 'tank', wbox: 'box', wflat: 'flat' };
export const JETS = new Set(['su24', 'su25', 'su27', 'su30', 'tu22m', 'typhoon', 'rafale', 'su35', 'su57', 'su34', 'mig29', 'mig35', 'mig31', 'tu95', 'tu160', 'a50', 'shahed', 'orlan', 'hunter', 'kh', 'gripenC', 'gripenE', 'f18', 'f16pl', 'f35fi', 'f35dk', 'f35no', 'erieye', 'globaleye', 'tankerJet', 'liner', 'parked']);

export class Battle {
  // counts ammunition for a load: called again when the pilot changes it
  arm(load) {
    this.load = load; const v = VARIANTS[this.variant], a = this.D.ammo, n = stationsOf(v.e); this.ammo = { gun: Math.round(v.gun * 2 * a), flares: Math.round(v.flares * a) }; this.pods = new Set(); this.slots = [];
    for (const s of SLOTS) { const id = this.load[s]; if (!id) continue; const w = ARMS[id]; if (w.fx) this.pods.add(w.fx); if (w.fx === 'ea') this.pods.add('jam'); if (w.g === 'gun') this.ammo.gun += Math.round(w.rounds * 2 * a); else if (w.g !== 'pod' && w.g !== 'tank') { this.ammo[id] = (this.ammo[id] || 0) + Math.max(1, Math.round(w.n * n[s] * a)); if (!this.slots.includes(id)) this.slots.push(id); } }
    this.full = { ...this.ammo }; this.gunN = v.gun ? 1 : 0; for (const s of SLOTS) if (ARMS[this.load[s]]?.g === 'gun') this.gunN += n[s] > 1 && s !== 'belly' ? 2 : 1;
  }
  constructor(o) { // world, scene, fx, trails, mission, country, variant, load, diff, emit, jet, demo
    Object.assign(this, o); this.D = DIFFS[o.diff]; this.t = 0; this.units = []; this.bullets = []; this.missiles = []; this.bombs = []; this.decoys = []; this.mines = []; this.queue = []; this.pending = [];
    this.score = 0; this.kills = {}; this.killCount = 0; this.airKills = 0; this.shots = 0; this.hits = 0; this.civil = 0; this.ff = 0; this.reached = {}; this.lost = {}; this.combo = 0; this.comboT = 0; this.par = 0; this.killPts = 0; this.state = 'play'; this.r = rng(hash(o.mission.id));
    this.group = new THREE.Group(); this.scene.add(this.group); this.radar = true; this.order = 'cover'; this.marks = {}; this.done = {};
    this.arm(this.load); const v = VARIANTS[this.variant];
    const jet = this.jet, B = this; this.me = { me: true, id: -1, side: 'f', type: v.e ? 'gripenE' : 'gripenC', K: { ...UNITS[v.e ? 'gripenE' : 'gripenC'], rcs: 0.75 }, jet, alive: true, known: 0, h: 2, rad: 7, tag: 'me', get x() { return jet.pos.x; }, get y() { return jet.pos.y; }, get z() { return jet.pos.z; }, get v() { return jet.speed; }, get yaw() { return PI - jet.hdg; }, get inc() { return B.incoming; } };
    for (const q of this.world.roadList) { q.cum = [0]; for (let i = 1; i < q.pts.length; i++) q.cum[i] = q.cum[i - 1] + Math.hypot(q.pts[i].x - q.pts[i - 1].x, q.pts[i].z - q.pts[i - 1].z); }
    this.objs = o.mission.goals.map((g) => ({ ...g, done: false, failed: false, n0: 0 }));
    for (const s of o.mission.units) if (s.t) { this.pending.push({ ...s }); for (const g of this.objs) if (g.tag === s.tag) g.n0 += this.count(s); } else this.spawn(s);
    // wingmen join up on our wing, or are already in the air above the base
    for (const s of o.mission.wings || []) { const p = jet.pos, n = s.slot || 0, h = jet.hdg, d = jet.ground ? 1500 + n * 500 : 260 + n * 120, k = (n % 2 ? 1 : -1) * 180; this.spawn({ ...s, wing: 1, at: [p.x - Math.sin(h) * d + Math.cos(h) * k, p.z + Math.cos(h) * d + Math.sin(h) * k], yaw: PI - h, alt: jet.ground ? 900 : Math.max(500, p.y - 40) }); }
    this.pools(); this.sense(0);
  }
  count(s) { return s.side === 'f' || s.side === 'n' ? s.n || 1 : Math.max(1, Math.round((s.n || 1) * (s.n > 2 && !s.exact ? this.D.foe : 1))); }
  // --- placing ------------------------------------------------------------------
  at(a) { return this.world.place(Array.isArray(a) ? a : [a]); }
  roadS(k, x) { const q = this.world.roadList[k], f = k === 1 ? 'z' : 'x'; let b = 0; for (let i = 1; i < q.pts.length; i++) if (Math.abs(q.pts[i][f] - x) < Math.abs(q.pts[b][f] - x)) b = i; return q.cum[b]; }
  onRoad(k, s, off = 0, out = {}) { const q = this.world.roadList[k], n = q.cum.length; s = clamp(s, 0, q.cum[n - 1] - 0.01); let i = Math.min(n - 2, Math.floor(s / q.cum[n - 1] * (n - 1))); while (q.cum[i] > s) i--; while (q.cum[i + 1] < s) i++; const a = q.pts[i], b = q.pts[i + 1], u = (s - q.cum[i]) / (q.cum[i + 1] - q.cum[i]), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; out.x = lerp(a.x, b.x, u) - dz / l * off; out.z = lerp(a.z, b.z, u) + dx / l * off; out.y = lerp(a.y, b.y, u); out.yaw = Math.atan2(dx, dz); return out; }
  // s: u type(s), n, tag, side; at + r/row/goto, or road (lane 0 main, 1 side, 2 rail) + dir + end
  spawn(s) {
    const n = this.count(s), list = [].concat(s.u), out = [], side = s.side || 'e'; let dir = 0, goal = s.goto ? this.at(s.goto) : null; const K0 = UNITS[list[0]];
    if (s.road !== undefined) { const k = s.lane || 0, s0 = this.roadS(k, s.road), d = s.dir || 1; let back = 0; for (let i = 0; i < n; i++) { const type = i && list[0] === 'loco' ? list[1 + (i - 1) % (list.length - 1)] : list[i % list.length], rail = k === 2; const at = s0 - d * back; back += rail ? (type === 'loco' ? 17.6 : 14.8) : s.gap || 26; const p = this.onRoad(k, at, rail ? 0 : (s.off ?? 2.6) * d); out.push(this.add(type, side, p.x, p.z, p.yaw + (d < 0 ? PI : 0), s, { rail: { k, s: at, d, off: rail ? 0 : (s.off ?? 2.6) * d, end: s.end !== undefined ? this.roadS(k, s.end) : null, train: rail ? s : null } })); } }
    else { const c = this.at(s.at); if (goal) dir = Math.atan2(goal[0] - c[0], goal[1] - c[1]); const foot = K0.cl === 'foot', air = K0.cl === 'air', gap = s.gap || (foot ? 5 : air ? 220 : K0.cl === 'sea' ? 190 : K0.cl === 'fix' ? 34 : 30);
      for (let i = 0; i < n; i++) { const type = list[i % list.length], K = UNITS[type]; let x = c[0], z = c[1], yaw = s.yaw ?? (goal ? dir : air ? 0 : this.r() * 6.28);
        if (air && !K.helo) { const q = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * gap; x += Math.cos(dir) * q - Math.sin(dir) * Math.abs(q) * 0.8; z += -Math.sin(dir) * q - Math.cos(dir) * Math.abs(q) * 0.8; }
        else if (s.row) { x += (i % s.row) * gap; z += (i / s.row | 0) * (s.gapz || gap); yaw = s.yaw ?? 0; }
        else if (goal && !s.r) { const cols = Math.min(n, foot ? 12 : K.cl === 'sea' ? 2 : 6), a = (i % cols - (cols - 1) / 2) * gap, b = -(i / cols | 0) * gap * 1.6 + spread(gap * 0.25); x += Math.cos(dir) * a + Math.sin(dir) * b; z += -Math.sin(dir) * a + Math.cos(dir) * b; }
        else if (n > 1 || s.r) for (let k = 0; k < 50; k++) { const a = this.r() * 6.28, q = Math.sqrt(this.r()) * (s.r || 60); x = c[0] + Math.cos(a) * q; z = c[1] + Math.sin(a) * q; const m = foot ? 2.5 : K.cl === 'fix' ? 34 : K.cl === 'sea' ? 150 : 14; if (this.world.isWater(x, z) === (K.cl === 'sea') && this.units.every((u) => Math.hypot(u.x - x, u.z - z) > m + (u.K.cl === 'foot' || u.K.cl === 'air' ? 0 : u.rad * 0.7)) && (foot || K.cl === 'sea' || this.world.houses.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + 5))) break; }
        out.push(this.add(type, side, x, z, yaw, s, goal ? { goal: [goal[0] + (foot ? spread(40) : air ? 0 : (x - c[0]) * 0.7), goal[1] + (foot ? spread(40) : air ? 0 : (z - c[1]) * 0.7)] } : {})); } }
    if (!s.t) for (const g of this.objs) if (g.tag && g.tag === s.tag) g.n0 += n; return out;
  }
  add(type, side, x, z, yaw, s, more) {
    const K = UNITS[type], i = this.units.length, w = this.world, u = { id: i, type, K, side, x, z, y: K.cl === 'sea' ? 0 : w.floor(x, z), yaw, hp: K.hp * (s.hp || 1), alive: true, tag: s.tag, v: 0, vmax: s.v ?? (K.v && (more.goal || more.rail) ? K.v * (K.cl === 'rail' ? 1 : 0.75) : 0), rad: 2, h: 2, cad: R() * 4, think: R(), prime: !!s.prime, spec: s, known: -99, hidden: !!s.hidden, ...more }; this.units.push(u);
    if (side === 'e') this.par += Math.max(0, K.pts);
    if (JETS.has(type)) return this.addAir(u, s);
    if (K.cl === 'foot') { u.h = 1.7; u.rad = 0.9; u.pose = 7; u.phase = R() * 4; return u; }
    if (K.cl === 'fix') { const t = BUILDS[type] || type, va = s.variant ?? i % 5; if (type === 'runway') { u.rad = 40; u.h = 2; u.y = 6.2; u.mesh = new THREE.Group(); return u; } const b = building(t, va), m = u.mesh = buildingMesh(t, va); u.rad = b.r * 0.85; u.h = b.h; if (type === 'bridge' || type === 'railbridge') { u.deck = 1; u.y = this.deckAt(u) ?? u.y; m.visible = false; } if (s.y !== undefined) u.y = s.y; m.position.set(x, u.y, z); m.rotation.y = yaw; this.group.add(m); return u; }
    if (K.cl === 'sea') { const m = u.mesh = ship(type), n = m.userData.info; u.rad = n.r; u.beam = n.B; u.h = Math.min(18, n.h); m.position.set(x, 0, z); m.rotation.y = yaw; this.group.add(m); u.bob = R() * 6; return u; }
    if (K.cl === 'rail') { const m = u.mesh = wagon(WAGON[type]); u.rad = m.userData.info.r; u.h = 4.4; this.group.add(m); this.pose(u, 0, true); return u; }
    const camo = s.camo || (side === 'f' ? 'tankNato' : i % 3 === 1 && K.gun ? 'tankThree' : 'tankGreen'), base = type === 'lsam' ? 'sam' : type, info = vehicleInfo(base), m = u.mesh = vehicle(base, camo, { mark: side === 'f' ? sign('chevron') : side === 'e' ? sign('box') : null }); if (type === 'lsam') m.scale.setScalar(1.5); u.camo = camo; u.rad = info.r; u.h = info.h; if (type === 'scud') u.fireAt = s.fire; if (K.helo) { u.alt = s.alt ?? 70; u.y += u.alt; u.v = K.v; } this.group.add(m); this.pose(u, 0, true); return u;
  }
  deckAt(u) { let b = null, m = 60; for (const q of this.world.roadList) for (const p of q.pts) { const d = Math.hypot(p.x - u.x, p.z - u.z); if (d < m) { m = d; b = p.y + 0.8; } } return b; }
  pools() {
    const need = new Set(); for (const s of this.mission.units) for (const t of [].concat(s.u)) if (UNITS[t].cl === 'foot' || HELO.has(t)) need.add(s.side === 'f' ? 'f' : 'e'); this.foot = {}; const ua = UA.includes(this.mission.c);
    for (const k of need) { const t = k === 'f' ? (ua ? 'soldier_ukraine' : 'soldier_nato') : 'soldier_ru'; if (!pools.has(t)) pools.set(t, [bakeSoldier(t, FRAMES), bakeSoldier(t, LAUNCH)]); const mat = this.footMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.6 }); this.foot[k] = pools.get(t).map((l) => l.map((g) => { const m = new THREE.InstancedMesh(g, mat, 90); m.castShadow = true; m.frustumCulled = false; m.count = 0; this.group.add(m); return m; })); }
  }
  // --- helpers --------------------------------------------------------------------
  later(t, f) { this.queue.push({ t: this.t + t, f }); }
  los(ax, ay, az, bx, by, bz) { const n = clamp(Math.round(Math.hypot(bx - ax, bz - az) / 700), 5, 14); for (let i = 1; i < n; i++) { const k = i / n; if (this.world.height(lerp(ax, bx, k), lerp(az, bz, k)) > lerp(ay, by, k)) return false; } return true; }
  alive(tag) { let n = 0; for (const u of this.units) if (u.alive && (!u.gone || u.safe) && u.tag === tag) n++; return n; } // safe: flew home after the attack
  dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
  bearing(x, z) { const p = this.jet; return wrap(Math.atan2(x - p.pos.x, -(z - p.pos.z)) - p.hdg); }
  near(u, d) { const p = this.jet.pos; return Math.hypot(p.x - u.x, p.z - u.z) < d; }
  // --- sensors and datalink -----------------------------------------------------------
  // Fills u.src with the letters of those who see the unit: r own radar, i infrared
  // search, v eyes, l datalink. A contact is remembered for a few seconds.
  sense() {
    const p = this.jet, me = this.me, V0 = VARIANTS[this.variant], f = p.dir(a2), links = this.links = []; for (const u of this.units) if (u.alive && u.side === 'f' && !u.gone) { if (u.K.aew) links.push({ u, r: 34000, ground: u.K.aew > 1, sea: 1, air: 1 }); else if (u.K.cl === 'air' && u.jet) links.push({ u, r: 15000, air: 1, ground: /^f35/.test(u.type), gr: 9000 }); else if (u.type === 'jtac') links.push({ u, r: 4200, ground: 1, air: 0 }); else if (u.K.cl === 'ground' || u.K.cl === 'foot') links.push({ u, r: 2400, ground: 1, air: 0 }); else if (u.type === 'visby') links.push({ u, r: 14000, sea: 1, air: 1 }); }
    const recon = this.pods.has('recon'), pod = this.pods.has('laser') || recon;
    for (const u of this.units) { if (!u.alive || u.gone || u.side === 'f') continue; const K = u.K, dx = u.x - p.pos.x, dy = u.y - p.pos.y, dz = u.z - p.pos.z, d = Math.hypot(dx, dy, dz), off = Math.acos(clamp((dx * f.x + dy * f.y + dz * f.z) / d, -1, 1)), air = K.cl === 'air'; let s = ''; const seen = () => (u.losT === this.senseN ? u.losK : (u.losT = this.senseN, u.losK = this.los(p.pos.x, p.pos.y, p.pos.z, u.x, u.y + u.h + 2, u.z)));
      if (this.radar && off < 1.08 && d < (air ? V0.radar * Math.min(1.25, K.rcs ** 0.3) : K.cl === 'sea' ? V0.radar * 1.2 : K.cl === 'foot' || u.hidden ? 0 : V0.radar * 0.6) && seen()) s += 'r';
      if (V0.irst && air && off < 1.2 && d < 9000 * Math.max(0.7, K.rcs ** 0.2) && seen()) s += 'i';
      if (d < (K.cl === 'foot' ? 2600 : u.hidden ? 1800 : 4500) && off < 2 && seen()) s += 'v'; if (pod && !air && off < 1.2 && d < (recon ? 13000 : 9000) && seen()) s += 'v';
      for (const l of links) if ((air ? l.air : K.cl === 'sea' ? l.sea : l.ground && (!u.hidden || l.u.type === 'jtac')) && this.dist(l.u, u) < (l.gr && !air ? l.gr : l.r)) { s += 'l'; u.via = l.u; break; }
      if (K.cl === 'fix' && !u.hidden) s += s.includes('l') ? '' : 'm'; if (s) { u.known = this.t; if (!u.first) { u.first = 1; this.emit('contact', u); } if (s.includes('v') || s.includes('l')) u.hidden = u.hidden && d > 1800 && !s.includes('l'); } u.src = s; u.d = d; }
    this.senseN = (this.senseN || 0) + 1; void me; this.jamming(0.25);
  }
  // Escort jammer (Arexis): blinds every radar ahead that can see us. Too close, and
  // the echo burns through the noise. u.jam grows to 1 while we keep the nose on it.
  jamming(dt) {
    const p = this.jet, on = this.pods.has('ea') && this.me.alive && !p.ground, f = p.dir(a2); this.jammed = this.jamAll = 0;
    for (const u of this.units) if (u.alive && !u.gone && u.side === 'e' && u.K.emit) { const dx = u.x - p.pos.x, dy = u.y - p.pos.y, dz = u.z - p.pos.z, d = Math.hypot(dx, dy, dz), ok = on && d < 15000 && d > 2200 && (dx * f.x + dy * f.y + dz * f.z) / d > 0.45 && this.los(p.pos.x, p.pos.y, p.pos.z, u.x, u.y + u.h + 3, u.z); u.jam = clamp((u.jam || 0) + (ok ? dt / 2 : -dt / 2.5)); if (d < 15000) this.jamAll++; if (u.jam >= 1) { this.jammed++; if (!u.jamOnce) { u.jamOnce = 1; this.emit('jam', u); } } }
  }
  seenBy(u) { return u.alive && !u.gone && this.t - u.known < 6; }
  // --- damage ---------------------------------------------------------------------------
  blast(x, y, z, o) { // own, side, dmg, rad, k (visual size), kind, by
    const w = this.world, ground = w.height(x, z), k = o.k ?? o.rad / 34, wet = w.isWater(x, z), air = y > ground + 25; this.fx.explosion(x, Math.max(y, ground), z, k, air ? 'air' : wet ? 'water' : o.kind || 'dirt'); this.emit('blast', { x, y, z, k });
    const rad = o.rad * (o.own ? this.D.splash : 1); for (const u of this.units) { if (!u.alive || u.gone) continue; let d; if (u.K.cl === 'sea') { const c = Math.sin(u.yaw), s = Math.cos(u.yaw), dx = x - u.x, dz = z - u.z, l = Math.max(0, Math.abs(dx * c + dz * s) - u.rad), b = Math.max(0, Math.abs(dx * s - dz * c) - u.beam / 2); d = Math.hypot(l, b, Math.max(0, y - u.h)); } else d = Math.hypot(u.x - x, u.y + u.h / 2 - y, u.z - z) - u.rad * 0.8; if (d < rad) this.hit(u, o.dmg * (d < rad * 0.3 ? 1 : 1 - (d - rad * 0.3) / (rad * 0.7)) * (u.K.cl === 'foot' ? 1.5 : 1 - u.K.arm * 0.5), o); }
    if (o.rad > 6 && !air) for (const h of w.houses) if (h.alive && !['pylon', 'bridge', 'railbridge'].includes(h.type) && Math.hypot(h.x - x, h.z - z) < h.r * 0.7 + o.rad * 0.4 && y < h.y + h.h + 6) { h.hp = (h.hp ?? 100) - o.dmg * 0.5; if (h.hp <= 0) this.houseDown(h, o.own && ['house', 'block', 'barn', 'church', 'station'].includes(h.type)); }
    if (o.side !== 'f' && !o.own && this.me.alive && this.dist(this.me, { x, y, z }) < o.rad + 5) this.hurt(o.dmg * 0.25, o.kind);
  }
  houseDown(h, own) { this.world.wreckHouse(h); this.fx.explosion(h.x, h.y + 2, h.z, 0.7); this.smoke(h.x, h.y, h.z, 1.2, 60); if (own) { this.civil++; this.addScore(-150, 'civil', h); this.emit('civil'); } }
  smoke(x, y, z, k, life) { if (this.fx.emitters.length < (this.fx.o.fires || 22)) return this.fx.wreck(x, y, z, k, life); }
  hit(u, dmg, o = {}) {
    if (u.me) return this.hurt(dmg, o.kind || 'missile'); if (!u.alive || u.spec?.safe) return; u.hp -= dmg * (o.gun ? 1 - u.K.arm * 0.85 : 1); u.shot = this.t; if (o.own && o.gun) this.hits++; if (o.own) this.emit('hit', u); if (u.hp > 0) { if (u.K.cl === 'foot') u.scared = this.t + 5; if (u.K.cl === 'sea' && u.hp < u.K.hp * 0.5 && !u.burn) u.burn = this.smoke(u.x, 8, u.z, 1.6, 400); return; }
    u.alive = false; u.dead = this.t; const own = !!o.own, K = u.K;
    if (u.side === 'e') { if (own) { this.kills[u.type] = (this.kills[u.type] || 0) + 1; this.killCount++; if (K.cl === 'air') this.airKills++; this.killPts += Math.max(0, K.pts); this.combo = this.t - this.comboT < 8 ? this.combo + 1 : 1; this.comboT = this.t; this.addScore(Math.round(K.pts * (1 + Math.min(4, this.combo - 1) * 0.1)), u.type, u); } }
    else { this.lost[u.tag] = (this.lost[u.tag] || 0) + 1; if (own) { this.ff++; this.addScore(-Math.abs(K.pts || 50) - 100, 'ff', u); } }
    this.emit('kill', { u, own }); if (K.cl === 'foot') { u.fall = 0; u.fallDir = R() * 6.28; return; }
    if (K.cl === 'air' && !(K.helo && u.alt < 6)) return this.airKill(u, o);
    u.v = 0; const big = K.boom === 'fuel' ? 1.2 : K.boom ? 1 : K.cl === 'fix' || K.cl === 'sea' ? 1 : 0.6; this.fx.explosion(u.x, u.y + 1, u.z, big, K.boom === 'fuel' ? 'fuel' : 'dirt'); this.emit('blast', { x: u.x, y: u.y, z: u.z, k: big }); this.wreck(u);
    if (K.boom) { const n = K.boom === 'ammo' ? 5 : 3, r0 = K.cl === 'sea' ? 26 : 9; for (let i = 0; i < n; i++) this.later(0.25 + R() * 1.8, () => this.blast(u.x + spread(r0), u.y + 2, u.z + spread(r0), { dmg: 60, rad: K.cl === 'fix' ? 26 : 15, k: 0.4 + R() * 0.7, kind: K.boom, own, side: 'n' })); }
  }
  wreck(u) {
    const K = u.K; this.smoke(u.x, u.y, u.z, K.cl === 'fix' ? 2.2 : K.cl === 'sea' ? 3 : u.type === 'tanker' || u.type === 'wtank' ? 1.9 : 1.1, 90 + R() * 80);
    if (u.deck) { for (const h of this.world.houses) if (h.type === u.type && Math.hypot(h.x - u.x, h.z - u.z) < 40) { h.alive = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (const m of h.set[0]) { m.setMatrixAt(h.set[1], z); m.instanceMatrix.needsUpdate = true; } } (this.cuts ??= []).push([u.x, u.z]); const m = buildingMesh('ruin', 1); m.position.set(u.x, 0.5, u.z); m.scale.set(2.2, 1.4, 1.6); this.group.add(m); return; }
    if (u.type === 'runway') { for (let i = 0; i < 5; i++) this.fx.crater(u.x + spread(30), u.z + spread(20), 9); return; }
    if (K.cl === 'sea') { u.sink = 0.001; for (const m of u.mesh.userData.meshes) m.material = burnt(); return; } if (K.cl === 'rail') { for (const m of u.mesh.userData.meshes) m.material = burnt(); u.mesh.rotation.z += spread(0.3); return; }
    if (K.cl === 'fix' || !u.mesh.userData.meshes) { this.group.remove(u.mesh); const m = u.mesh = buildingMesh('ruin', u.id % 3); m.position.set(u.x, u.y, u.z); m.rotation.y = u.yaw; m.scale.setScalar(clamp(u.rad / 7, 0.5, 4)); this.group.add(m); return; }
    const mat = paint(u.camo, true); for (const x of u.mesh.userData.meshes) x.material = mat; if (u.mesh.turret) { u.mesh.turret.rotation.set(spread(0.16), R() * 6, spread(0.16)); if (/^t\d/.test(u.type) && R() < 0.45) u.toss = { v: V(spread(5), 17 + R() * 8, spread(5)), w: V(spread(5), spread(3), spread(5)) }; if (u.mesh.gun) u.mesh.gun.rotation.x = 0.12; } u.mesh.rotation.z += spread(0.08);
  }
  addScore(n, why, u) { n = Math.round(n * this.D.score); this.score = Math.max(0, this.score + n); this.emit('score', { n, why, u }); }
  hurt(d, kind) {
    const p = this.jet; if (this.state !== 'play' || p.hp <= 0) return; d *= this.D.hurt; p.hp = Math.max(0, p.hp - d); this.emit('hurt', { d, kind });
    if (d > 4 && R() * 100 < d * 2) { const k = Math.floor(R() * 4); if (k === 0 && p.engine > 0.6) { p.engine = 0.6; this.emit('system', 'eng'); } else if (k === 1 && p.controls === 1) { p.controls = 0.65; this.emit('system', 'fcs'); } else if (k === 2 && !p.leak) { p.leak = true; this.emit('system', 'fuel'); } else if (k === 3 && !this.radarHit) { this.radarHit = this.t + 25; this.emit('system', 'radar'); } } if (p.hp <= 0) this.down('shot');
  }
  down(why) { if (this.state !== 'play') return; this.state = 'down'; this.why = why; this.me.alive = false; this.emit('down', why); }
  // --- main step ---------------------------------------------------------------------------
  step(dt) {
    this.dt = dt;
    this.t += dt; for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i].t <= this.t) this.queue.splice(i, 1)[0].f();
    for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].t <= this.t) { const s = this.pending.splice(i, 1)[0]; this.spawn(s); this.emit('wave', s); }
    if ((this.senseT = (this.senseT || 0) - dt) < 0) { this.senseT = 0.25; this.sense(); }
    for (const u of this.units) if (u.alive) { if (!u.gone) this.think(u, dt); } else if (u.crash) this.falling(u, dt); else if (u.toss) this.toss(u, dt); else if (u.sink) { u.sink = Math.min(1, u.sink + dt / 45); u.mesh.position.y = -u.sink * u.h * 0.75; u.mesh.rotation.set(u.sink * 0.12, u.yaw, u.sink * 0.35, 'YXZ'); }
    this.bulletsFly(dt); this.missilesFly(dt); this.bombsFall(dt); this.minesWait(); this.goals();
  }
  toss(u, dt) { const t = u.mesh.turret, s = u.toss; s.v.y -= GRAV * dt; t.position.addScaledVector(s.v, dt); t.rotation.x += s.w.x * dt; t.rotation.z += s.w.z * dt; if (t.position.y < -0.6 && s.v.y < 0) { t.position.y = -0.9; u.toss = null; } }
  // --- behaviour on the ground and at sea ------------------------------------------------------
  think(u, dt) {
    const K = u.K, w = this.world; if (K.cl === 'air') { if (K.helo) { this.heloFly(u, dt); return this.pose(u, dt); } return this.airThink(u, dt); } let moving = false;
    if (u.vmax > 0) {
      if (u.rail) { const r = u.rail; let v = u.vmax; const cut = this.cuts?.some((c) => Math.hypot(c[0] - u.x, c[1] - u.z) < (r.train ? 420 : 190)); if (r.train) { const t = r.train; if (cut) t.stop = 1; if (t.stop) v = 0; u.v = damp(u.v, v, 0.35, dt); if (!t.lead?.alive) t.lead = u.type === 'loco' ? u : t.lead; if (t.lead && !t.lead.alive) t.stop = 1; } else { const ahead = this.ahead(u); if (ahead) { if (ahead.alive) v = Math.min(v, ahead.v * 0.9); else r.side = 6.5 * (u.id % 2 ? 1 : -1); } if (cut) v = 0; if (u.enemy && K.gun && u.enemyD < K.gun.r * 0.7) v = 0; u.v = damp(u.v, v, 0.8, dt); }
        r.s += r.d * u.v * dt; r.cur = damp(r.cur || 0, r.side || 0, 0.7, dt); const q = this.onRoad(r.k, r.s, r.off + r.cur, this.rp ??= {}); u.x = q.x; u.z = q.z; const y = q.yaw + (r.d < 0 ? PI : 0); u.yaw += wrap(y - u.yaw) * Math.min(1, dt * 3); if (r.end !== null && (r.s - r.end) * r.d > 0) this.arrive(u); moving = u.v > 0.4; }
      else if (u.goal) { const dx = u.goal[0] - u.x, dz = u.goal[1] - u.z, d = Math.hypot(dx, dz), sea = K.cl === 'sea'; let v = u.vmax * (K.cl === 'foot' && u.scared > this.t ? 0 : 1); if (d < (sea ? 90 : 12)) { v = 0; this.arrive(u); } if (u.enemy && (K.gun || K.mg) && u.enemyD < (K.gun ? K.gun.r * 0.55 : K.mg * 0.55)) v = 0; u.v = damp(u.v, v, sea ? 0.2 : 1, dt); if (u.v > 0.2) { const e = wrap(Math.atan2(dx, dz) - u.yaw); u.yaw += sea ? clamp(e, -0.05, 0.05) * dt : e * Math.min(1, dt * 1.5); const nx = u.x + Math.sin(u.yaw) * u.v * dt, nz = u.z + Math.cos(u.yaw) * u.v * dt; if (w.isWater(nx, nz) === sea) { u.x = nx; u.z = nz; } moving = true; } } }
    if (K.cl === 'sea') { if (u.v > 1 && R() < dt * 9 && this.near(u, 9000)) for (const s of [1, -1]) this.fx.add(u.x - Math.sin(u.yaw) * u.rad * 0.95 + Math.cos(u.yaw) * s * u.beam * 0.3, 0.5, u.z - Math.cos(u.yaw) * u.rad * 0.95 - Math.sin(u.yaw) * s * u.beam * 0.3, { size: 3, grow: 1.6, life: 6, col: [0.75, 0.8, 0.82], alpha: 0.4, wind: 0 }); if (u.burn) { u.burn.x = u.x; u.burn.z = u.z; } }
    else if (moving) { u.y = u.rail && u.rail.train ? this.rp.y + 0.35 : w.floor(u.x, u.z); if (K.cl === 'ground' && R() < dt * u.v * 0.35 && this.near(u, 3500)) this.fx.add(u.x - Math.sin(u.yaw) * u.rad, u.y + 0.6, u.z - Math.cos(u.yaw) * u.rad, { v: [0, 1, 0], size: 1.3, grow: 2.6, life: 2.8, col: this.fx.dirt.map((c) => c * 1.4), alpha: 0.34, rise: 0.4 }); }
    if (K.cl === 'fix' && !K.mg) return;
    // looking for someone on the ground to shoot at
    u.think -= dt; if (u.think < 0) { u.think = 0.7 + R() * 0.6; u.enemy = null; if (K.gun || K.mg) { let b = K.gun?.r || K.mg; for (const e of this.units) if (e.alive && e.side !== u.side && e.side !== 'n' && u.side !== 'n' && (e.K.cl === 'ground' || e.K.cl === 'foot' || (e.K.cl === 'fix' && e.K.mg))) { const d = Math.hypot(e.x - u.x, e.z - u.z); if (d < b) { b = d; u.enemy = e; } } u.enemyD = b; } u.prey = this.prey(u); }
    u.cad -= dt; const g = u.mesh?.gun, tur = u.mesh?.turret; let aim = null; if (u.enemy?.alive) { aim = Math.atan2(u.enemy.x - u.x, u.enemy.z - u.z); if (u.cad < 0) { u.cad = (K.gun?.cad || 2.2) * (0.7 + R() * 0.7); this.duel(u, u.enemy); } }
    aim = this.airDefence(u, dt, g) ?? aim;
    if (tur) { const y = aim === null ? 0 : aim - u.yaw; tur.rotation.y += clamp(wrap(y - tur.rotation.y), -1, 1) * Math.min(1, dt * 2.4); } if (u.mesh?.radar) u.mesh.radar.rotation.y += dt * 2.2; if (u.type === 'radar' && tur) tur.rotation.y += dt * 1.6;
    if (K.art && u.side !== 'n') { u.arty = (u.arty ?? 5 + R() * K.art.cad) - dt; if (u.arty < 0) { u.arty = K.art.cad * (0.8 + R() * 0.5); this.artillery(u); } } if (u.fireAt && this.t > u.fireAt) { u.fireAt = null; this.scudGo(u); }
    if (K.cl === 'foot') u.pose = moving ? 0 : u.enemy ? 4 + u.id % 3 : u.scared > this.t ? 6 : u.prey && K.mg ? 4 + u.id % 2 : 7; this.pose(u, dt);
  }
  // the nearest hostile aircraft that this gun or launcher can see
  prey(u) { if (u.spec.passive) return null; const K = u.K, r = (K.sam?.r || K.aaa?.r || K.ir?.r || (u.side === 'e' && K.mg) || 0) * (u.side === 'e' ? this.D.foeR : 1); if (!r) return null; let b = r * 1.1, o = null; for (const e of this.airs(u.side)) { const d = this.dist(u, e) * (e.me ? 1 : 1.25); if (d < b && this.los(u.x, u.y + u.h + 3, u.z, e.x, e.y, e.z)) { b = d; o = e; } } u.preyD = b; return o; }
  // aircraft that the mission wants looked at, not shot at
  toLook(u) { return !!u.spec?.passive && this.objs.some((g) => g.k === 'ident' && g.tag === u.tag); }
  airs(side) { const l = this.units.filter((e) => e.alive && !e.gone && e.K.cl === 'air' && e.side !== side && e.side !== 'n' && !(e.K.helo && e.alt < 5)); if (side === 'e' && this.me.alive && this.state === 'play' && !this.jet.ground) l.push(this.me); return l; }
  airDefence(u, dt, g) {
    const K = u.K, e = u.prey; if (!e || !e.alive) { u.lock = Math.max(0, (u.lock || 0) - dt); return null; } const d = this.dist(u, e), foe = u.side === 'e', S = K.sam || K.ir, yaw = Math.atan2(e.x - u.x, e.z - u.z), D = this.D; u.lockOn = null;
    if (S) { u.cool = (u.cool ?? 2 + R() * 5) - dt; const low = K.sam && e.y - this.world.height(e.x, e.z) < S.min, blind = S.need && !this.units.some((q) => q.alive && q.type === S.need && q.side === u.side && Math.hypot(q.x - u.x, q.z - u.z) < 3500), jam = e.me && this.pods.has('jam') ? 0.5 : 1; if (K.sam && u.jam >= 1) { u.lock = 0; for (const m of this.missiles) if (m.by === u && m.g === 'sarh') m.fooled = true; return yaw; } if (d < S.r * (foe ? D.foeR : 1) && !low && !blind && u.cool < 0) { u.lock = (u.lock || 0) + dt * (foe ? D.lock * jam : 1) * (e.K.rcs < 0.5 ? 0.7 : 1); u.lockOn = e; if (u.lock > S.lock) { u.lock = 0; u.cool = S.reload / (foe ? Math.max(0.6, D.lock) : 1) * (0.8 + R() * 0.5); this.samLaunch(u, e, S); } if (g) g.rotation.x = damp(g.rotation.x, -0.5, 2, dt); return yaw; } u.lock = Math.max(0, (u.lock || 0) - dt); }
    if (K.aaa && d < K.aaa.r) { if (g) g.rotation.x = damp(g.rotation.x, -Math.atan2(e.y - u.y, Math.hypot(e.x - u.x, e.z - u.z)), 4, dt); u.bt = (u.bt ?? R() * 3) - dt; if (u.bt < 0) { if (u.bt < -K.aaa.burst) u.bt = K.aaa.pause / Math.min(1.5, D.aim) * (0.7 + R() * 0.6); u.acc = (u.acc || 0) + dt * K.aaa.rate; while (u.acc > 1) { u.acc--; this.shootAt(u, e, 960, u.jam >= 1 ? 0.06 : 0.017, 7); } if (R() < dt * 9) this.emit('aaa', u); } return yaw; }
    if (K.mg && foe && !K.sam && d < K.mg && !u.enemy) { u.bt = (u.bt ?? R() * 5) - dt; if (u.bt < 0) { if (u.bt < -0.9) u.bt = 2 + R() * 4; u.acc = (u.acc || 0) + dt * 8; while (u.acc > 1) { u.acc--; this.shootAt(u, e, 800, 0.03, 1.4); } } } return null;
  }
  ahead(u) { if ((u.aT = (u.aT ?? 0) - 1) > 0) return u.aU?.gone ? null : u.aU; u.aT = 12; u.aU = null; let b = 17; for (const e of this.units) { if (e === u || e.K.cl !== 'ground') continue; const dx = e.x - u.x, dz = e.z - u.z, f = dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw), l = Math.abs(dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw)); if (f > 0 && f < b && l < 2.6) { b = f; u.aU = e; } } return u.aU; }
  arrive(u) { if (u.arrived) return; u.arrived = true; u.vmax = 0; this.reached[u.tag] = (this.reached[u.tag] || 0) + 1; this.emit('arrive', u); }
  muzzleOf(u) { const i = u.mesh?.userData.info, y = u.yaw + (u.mesh?.turret?.rotation.y || 0), f = i?.muzzle ? i.muzzle[2] : 1, h = i?.muzzle ? i.muzzle[1] : u.K.cl === 'sea' ? 9 : 1.35; return [u.x + Math.sin(y) * f, u.y + h, u.z + Math.cos(y) * f]; }
  duel(u, e) {
    const [mx, my, mz] = this.muzzleOf(u), d = Math.hypot(e.x - u.x, e.z - u.z), K = u.K, shell = K.gun, near = this.near(u, 5000), v = shell ? 900 : 700, tx = e.x + spread(d * 0.012), tz = e.z + spread(d * 0.012), ty = e.y + e.h * 0.5, n = shell && shell.cad > 5 ? 1 : 4, p = (u.side === 'f' ? 0.065 : 0.05) * (1 - d / 4200) * (e.K.cl === 'foot' ? 0.7 : 1);
    if (near) { this.fx.add(mx, my, mz, { size: shell ? 0.8 : 0.3, grow: shell ? 9 : 4, life: 0.12, heat: 1.2, cool: 0.2, col: [0.4, 0.4, 0.4] }); this.emit('shot', u); for (let i = 0; i < n; i++) { const l = Math.hypot(tx - mx, ty - my, tz - mz); this.bullets.push({ x: mx, y: my, z: mz, vx: (tx - mx) / l * v, vy: (ty - my) / l * v, vz: (tz - mz) / l * v, life: l / v - i * 0.07, wait: i * 0.09, ghost: true, tracer: true, side: u.side, col: u.side === 'f' ? [4, 1.4, 0.5] : [1, 4, 1], drag: 0 }); } }
    this.later(d / v, () => { const hit = R() < p; if (shell && n === 1) { if (near) { this.fx.explosion(tx, this.world.height(tx, tz), tz, 0.16); this.emit('blast', { x: tx, y: ty, z: tz, k: 0.12 }); } } else if (near && R() < 0.7) this.fx.bulletHit(tx, ty, tz, hit && e.K.cl !== 'foot'); if (hit && e.alive) this.hit(e, (shell ? shell.dmg : 3) * (u.side === 'e' ? this.D.foe : 1) * (0.6 + R() * 0.7), {}); });
  }
  shootAt(u, e, v, err, dmg, from) { const [x, y, z] = from || this.muzzleOf(u), d = Math.hypot(e.x - x, e.y - y, e.z - z), t = d / v * (1 + d * 0.00016), foe = u.side === 'e', er = err * (foe ? 1.25 / Math.max(0.35, this.D.aim) : 1.2), vel = e.jet ? e.jet.vel : a2.set(Math.sin(e.yaw) * e.v, 0, Math.cos(e.yaw) * e.v), q = a1.set(e.x, e.y, e.z).addScaledVector(vel, t); q.x -= x; q.y -= y; q.z -= z; q.y += 0.5 * GRAV * t * t; q.normalize(); q.x += spread(er); q.y += spread(er); q.z += spread(er); q.normalize(); this.bullets.push({ x, y, z, vx: q.x * v, vy: q.y * v, vz: q.z * v, life: 3.6, dmg, side: u.side, tracer: R() < 0.55, col: foe ? [0.8, 4.4, 1] : [4.4, 1.6, 0.6], drag: 0.0002 }); if (R() < 0.3 && this.near(u, 3000)) this.fx.add(x, y, z, { size: 0.35, grow: 4, life: 0.07, heat: 1.2, cool: 0.15 }); }
  samLaunch(u, e, S) { const ir = !!u.K.ir && u.K.cl === 'foot', y = u.y + (ir ? 1.7 : u.K.cl === 'sea' ? 10 : 3), d = V(e.x - u.x, e.y - y, e.z - u.z).normalize(); d.y += ir ? 0.25 : 0.7; d.normalize(); const m = this.fire({ id: ir ? 'manpad' : 'sam', g: ir ? 'ir' : 'sarh', side: u.side, by: u, pos: V(u.x, y, u.z), dir: d, v0: 70, v: S.v, turn: S.turn * (u.side === 'e' ? 0.8 + 0.22 * this.D.lock : 1), life: S.r / S.v + 5, dmg: S.dmg, rad: 14, target: e }); this.fx.explosion(u.x, y - 1, u.z, 0.14); if (e.me) this.emit('sam', m); }
  artillery(u) { const t = this.units.filter((e) => e.alive && e.side !== u.side && e.side !== 'n' && e.K.cl !== 'air' && e.K.cl !== 'sea' && Math.hypot(e.x - u.x, e.z - u.z) < 9000); if (!t.length) return; const e = t[Math.floor(R() * t.length)], n = u.type === 'grad' ? 10 : 1, [x, y, z] = this.muzzleOf(u), yaw = Math.atan2(e.x - u.x, e.z - u.z);
    for (let i = 0; i < n; i++) { this.later(i * 0.35, () => { if (!u.alive) return; const d = V(Math.sin(yaw), 0.75, Math.cos(yaw)).normalize(); this.fx.add(x, y, z, { size: 1.2, grow: 6, life: 1.4, col: [0.5, 0.48, 0.44], heat: 0.9, cool: 0.2, alpha: 0.6 }); if (n > 1 && this.near(u, 7000)) this.fire({ id: 'art', g: 'none', side: u.side, pos: V(x, y, z), dir: d, v0: 160, v: 520, life: 2.6, dmg: 0, rad: 0 }); this.emit('shot', u); }); this.later(9 + i * 0.4 + R(), () => { const q = n > 1 ? 90 : 38; this.blast(e.x + spread(q), this.world.height(e.x, e.z), e.z + spread(q), { dmg: 30 * (u.side === 'e' ? this.D.foe : 1), rad: 13, k: 0.36, side: u.side }); }); } }
  scudGo(u) { if (!u.alive) return; this.reached[u.tag] = (this.reached[u.tag] || 0) + 1; this.fire({ id: 'scud', g: 'none', side: 'e', pos: V(u.x, u.y + 6, u.z), dir: V(0, 1, 0), v0: 12, v: 700, life: 24, dmg: 0, rad: 0 }); this.fx.explosion(u.x, u.y, u.z, 0.7); this.emit('scud', u); }
  spawnNear(type, u, back, r) { const x = u.x + Math.sin(u.yaw) * back + spread(r), z = u.z + Math.cos(u.yaw) * back + spread(r), f = this.units.filter((e) => e.alive && e.side === 'f' && e.K.cl !== 'air'), g = f.length ? f[Math.floor(R() * f.length)] : null, n = this.add(type, 'e', x, z, u.yaw, { tag: 'landed', v: UNITS[type].v * 0.75 }, g ? { goal: [g.x + spread(60), g.z + spread(60)] } : {}); for (const o of this.objs) if (o.tag === 'landed') o.n0++; return n; }
  // --- drawing positions -----------------------------------------------------------------------
  pose(u, dt, first) {
    const m = u.mesh; if (!m || u.K.cl === 'fix') return; if (u.K.cl === 'sea') { u.bob += dt; m.position.set(u.x, Math.sin(u.bob * 0.8) * 0.3, u.z); m.rotation.set(Math.sin(u.bob * 0.6) * 0.008, u.yaw, Math.sin(u.bob * 0.7) * 0.018, 'YXZ'); return; }
    m.position.set(u.x, u.y, u.z); if (u.K.helo) { const b = clamp(wrap(u.yaw - (u.py ?? u.yaw)) / Math.max(dt, 0.001), -0.5, 0.5); u.py = u.yaw; u.bank = damp(u.bank || 0, b * 0.7, 2, dt); m.rotation.set(u.v * 0.0032, u.yaw, -u.bank, 'YXZ'); if (m.rotor && (u.alt > 0.2 || u.wait)) { m.rotor.rotation.y += dt * 24; if (m.tail) m.tail.rotation.x += dt * 40; } return; }
    if (first || u.v > 0.1) { const n = this.world.normal(u.x, u.z, 4); mq.setFromUnitVectors(UP, u.K.cl === 'rail' ? UP : n); m.quaternion.setFromAxisAngle(UP, u.yaw).premultiply(mq); }
  }
  drawFoot(cam) {
    for (const l of Object.values(this.foot)) for (const s of l) for (const m of s) m.count = 0; const c = cam.position;
    for (const u of this.units) { if (u.K.cl !== 'foot' || u.gone) continue; const d = Math.hypot(u.x - c.x, u.y - c.y, u.z - c.z); if (d > 2600 || (!u.alive && this.t - u.dead > 60)) continue; const set = this.foot[u.side === 'f' ? 'f' : 'e']; if (!set) continue; let k; if (u.type === 'manpad') k = set[1][u.alive ? u.id % 2 : 0]; else { let f = u.pose ?? 7; if (u.alive && f === 0) f = Math.floor(this.t * 5.6 + u.phase) % 4; if (!u.alive) f = 7; k = set[0][f]; } if (k.count >= 90) continue; const s = 1 + clamp((d - 500) / 2500) * 0.5; mq.setFromAxisAngle(UP, u.enemy && u.v < 0.3 ? Math.atan2(u.enemy.x - u.x, u.enemy.z - u.z) : u.yaw); if (!u.alive) { u.fall = Math.min(1, (u.fall ?? 0) + 0.05); mq.multiply(fq.setFromAxisAngle(a1.set(Math.cos(u.fallDir), 0, Math.sin(u.fallDir)), u.fall * 1.5)); } k.setMatrixAt(k.count++, m4.compose(a1.set(u.x, u.y + (u.alive ? 0 : 0.18 * (u.fall || 0)), u.z), mq, a2.set(s, s, s))); }
    for (const l of Object.values(this.foot)) for (const s of l) for (const m of s) m.instanceMatrix.needsUpdate = true;
  }
  // --- objectives ------------------------------------------------------------------------------------
  goals() {
    if (this.state !== 'play') return; let open = 0; const p = this.jet, win = (g, n = 250) => { g.done = true; this.addScore(n, 'goal'); this.emit('goal', g); };
    for (const g of this.objs) {
      if (g.after !== undefined && !this.objs[g.after].done) { if (!['guard', 'stop'].includes(g.k)) open++; continue; }
      if (g.k === 'free') { open++; continue; } // free flight: until the pilot has had enough
      if (g.k === 'kill') { let left = 0; for (const u of this.units) if (u.tag === g.tag && u.alive && !u.gone) left++; for (const s of this.pending) if (s.tag === g.tag) left += this.count(s); g.total = Math.max(g.n0, g.total || 0); g.have = g.total - left; g.need = Math.ceil(g.total * (g.part || 1)); if (!g.done && g.have >= g.need && g.total) win(g); }
      else if (g.k === 'guard') { g.have = this.alive(g.tag); g.need = g.min || 1; if (g.have < g.need) { g.failed = true; this.end(false, 'guard'); } continue; }
      else if (g.k === 'stop') { g.have = this.reached[g.tag] || 0; if (g.have >= g.max) { g.failed = true; this.end(false, 'stop'); } continue; }
      else if (g.k === 'hold') { g.left = Math.max(0, g.t - this.t); if (g.left <= 0 && !g.done) win(g, 300); }
      else if (g.k === 'fuel') { g.have = Math.round(p.fuel * 100); g.need = Math.round(g.to * 100); if (!g.done && this.refuelled && p.fuel >= g.to) win(g, 400); }
      else if (g.k === 'ident') { const l = this.units.filter((u) => u.tag === g.tag && u.alive && !u.gone); g.need = g.n || l.length; if (!g.done) { for (const u of l) if (!u.ident) { const d = this.dist(u, this.me); u.idT = d < (g.near || 260) ? (u.idT || 0) + this.dt : Math.max(0, (u.idT || 0) - this.dt); if (u.idT > 4) { u.ident = 1; this.emit('ident', u); if (g.turn) u.leaving = 1; } } g.have = Math.max(g.have || 0, l.filter((u) => u.ident).length); if (g.have >= g.need) win(g, 350); else if (this.units.some((u) => u.tag === g.tag) && !this.pending.some((q) => q.tag === g.tag) && g.have + l.filter((u) => !u.ident).length < g.need) { g.failed = true; this.end(false, 'ident'); } } }
      else if (g.k === 'reach') { const [x, z] = this.at(g.at); g.x = x; g.z = z; g.d = Math.hypot(p.pos.x - x, p.pos.z - z); if (!g.done && g.d < (g.r || 700)) win(g, 100); }
      else if (g.k === 'land') { const f = g.at === 'road90' ? this.world.road90 : this.world.air; if (f) { g.x = f.x; g.z = f.z; } if (!g.done && p.ground && p.speed < 12 && this.airborne) win(g, 400); }
      else if (g.k === 'jam') { const l = this.units.filter((u) => u.tag === g.tag && u.alive && !u.gone && u.K.emit); g.need = g.t; if (!l.length || (l.some((u) => u.jam >= 1) && l.filter((u) => u.jam >= 1).length >= l.length * 0.6)) g.sec = (g.sec || 0) + (l.length ? this.dt : g.t); g.have = Math.floor(g.sec || 0); if (!g.done && g.have >= g.need) win(g, 500); }
      else if (g.k === 'scan') { const l = this.units.filter((u) => u.tag === g.tag); g.need = Math.ceil(l.length * (g.part || 1)); g.have = l.filter((u) => u.first || !u.alive).length; if (!g.done && g.have >= g.need) win(g, 300); }
      else if (g.k === 'do') { if (!g.done && this.done[g.what]) win(g, 60); }
      if (!g.done) open++;
    }
    if (!open) this.end(true); else if (p.fuel <= 0 && !p.ground && !this.mission.school) { this.dryT = (this.dryT || 0) + this.dt; if (this.dryT > 45) this.end(false, 'fuel'); }
  }
  end(win, why) { if (this.state !== 'play') return; this.state = win ? 'won' : 'lost'; this.why = why; if (win) { const p = this.jet, b = Math.round(p.hp * 5), t = Math.max(0, Math.round((this.mission.par || 420) - this.t)) * 2; this.bonus = { hp: b, time: t, acc: this.shots > 40 ? Math.round(this.hits / this.shots * 1000) : 0 }; this.addScore(b + t + this.bonus.acc, 'bonus'); for (const g of this.objs) if (g.k === 'guard' || g.k === 'stop') g.done = true; } this.emit('end', win); }
  // share of the enemy strength that the objectives ask for, destroyed by the player
  worth() { let need = 0; for (const g of this.objs) if (g.k === 'kill') { let v = 0, n = 0; for (const u of this.units) if (u.tag === g.tag) { v += Math.max(0, u.K.pts); n++; } need += v * Math.min(1, (g.need || n) / Math.max(1, n)); } return need ? this.killPts / need : 1; }
  medal() { const r = this.worth(); return this.state !== 'won' ? 0 : r >= 0.75 && this.jet.hp > 50 && !this.civil ? 3 : r >= 0.45 ? 2 : 1; }
  dispose() { this.scene.remove(this.group); this.group.traverse((m) => { if (m.isInstancedMesh) m.dispose(); }); }
}
for (const m of [airMixin, meMixin]) Object.defineProperties(Battle.prototype, Object.getOwnPropertyDescriptors(m));

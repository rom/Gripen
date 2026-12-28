// Film sequences: short shots with actors, aircraft and moving cameras, staged in
// the real theatre or on an indoor set. A shot is {d, cam(t, k), up?(t, dt), line?, who?, set?}.
import { THREE, V, clamp, lerp, sstep, Kit, damp } from '../gfx/common.js';
import { Character } from '../gfx/human.js';
import { Aircraft } from '../gfx/aircraft.js';
import { vehicle, sign } from '../gfx/vehicles.js';
import { cabin, room } from '../gfx/sets.js';
import { VARIANTS } from './arms.js';
import { LINES } from './radio.js';
import { CAMPAIGNS } from './missions.js';
import { pick } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { audio } from '../core/audio.js';

const PI = Math.PI, a = V(), hand = (t, k = 1) => [Math.sin(t * 1.3) * 0.012 * k + Math.sin(t * 2.9 + 1) * 0.006 * k, Math.sin(t * 1.7 + 2) * 0.010 * k + Math.sin(t * 3.7) * 0.005 * k], mix = (p, q, k) => p.map((v, i) => lerp(v, q[i], k));
export const PILOT = { se: 'pilot_se', ukraine: 'pilot_ukraine', nato: 'pilot_nato' }, BOSS = { se: 'officer_se', ukraine: 'officer_ukraine', nato: 'officer_nato' }, CREW = { se: 'crew_se', ukraine: 'crew_ukraine', nato: 'crew_f' };
export class Film {
  constructor(g) { this.g = g; this.scene = g.scene; this.world = g.world; this.cam = new THREE.PerspectiveCamera(40, 1, 0.12, 70000); this.actors = []; this.props = []; this.on = false; this.t = 0; }
  h(x, z) { return Math.max(this.world.floor(x, z), this.world.waterY ?? -1e9); }
  actor(type, action, x, z, yaw, o = {}) { const c = new Character(type, { action, ...o }); c.group.position.set(x, o.y ?? this.h(x, z), z); c.group.rotation.y = yaw; this.scene.add(c.group); this.actors.push(c); c.vel = o.vel || 0; return c; }
  pilot(action) { const p = this.g.cam.position; return this.actor(PILOT[this.g.o.country], action, p.x, p.z, 0, { y: p.y, mask: true }); }
  jet(type, o = {}) { const v = this.g.o.variant || 'E', j = new Aircraft(type || VARIANTS[v].frame, { country: this.g.o.country, livery: settings.livery, load: type ? undefined : this.g.load0, ...o }); this.scene.add(j.group); this.props.push(j); return j; }
  prop(type, x, z, yaw, camo, y = 0, mark) { const v = vehicle(type, camo, { mark }); v.position.set(x, this.h(x, z) + y, z); v.rotation.y = yaw; this.scene.add(v); this.props.push({ group: v, v, update(dt) { if (v.rotor) v.rotor.rotation.y += dt * 26; if (v.tail) v.tail.rotation.x += dt * 40; } }); return v; }
  chute() { const n = 14, g = new THREE.Group(), geo = new THREE.SphereGeometry(4.2, n * 3, 10, 0, 2 * PI, 0, 1.25), p = geo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), r = 1 - 0.06 * Math.abs(Math.sin(an * n / 2)); p.setXYZ(i, p.getX(i) * r, p.getY(i) * 0.72, p.getZ(i) * r); const q = Math.floor((an / (2 * PI) + 1) * n) % 4, col = [[0.75, 0.32, 0.08], [0.8, 0.78, 0.7], [0.3, 0.34, 0.2], [0.8, 0.78, 0.7]][q]; c.set(col, i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); m.position.y = 6.4; m.castShadow = true; const k = new Kit().col(0.7, 0.7, 0.66); for (let i = 0; i < n; i++) { const q = i / n * 2 * PI; k.pipe([[(q < PI ? 0.18 : -0.18), 1.5, 0], [Math.cos(q) * 3.9, 7.2, Math.sin(q) * 3.9]], 0.007, 2, 4); } g.add(m, new THREE.Mesh(k.build(), new THREE.MeshStandardMaterial({ vertexColors: true }))); g.visible = false; return g; }
  // --- playing --------------------------------------------------------------------------------------
  run(shots) { shots = shots.filter(Boolean); if (!shots.length) return Promise.resolve(); return new Promise((res) => { this.shots = shots; this.i = -1; this.on = true; this.done = res; this.g.stage.cut(1); this.next(); }); }
  next() {
    this.shots[this.i]?.end?.(); this.i++; const s = this.shots[this.i]; if (!s) return this.stop(); this.t = 0; s.start?.(); this.stageScene = s.set?.scene || null; const L = s.line && LINES[s.line], n = L ? audio.variant(s.line) : 0, text = L ? L[settings.lang === 'sv' ? 2 : 1][n] : ''; if (s.set) s.who ||= s.set.who;
    this.g.app.caption?.(s.title ? pick(s.title) : '', text, s.sub ? pick(s.sub) : ''); if (L) { this.talkEnd = 0.8 + text.length * 0.062; s.d = Math.max(s.d, this.talkEnd + 0.7); audio.speak([`${s.line}-${n}`], { urgent: 1 }).then((d) => { if (d && this.shots[this.i] === s) { this.talkEnd = d; s.d = Math.max(s.d, d + 0.6); } }); } else this.talkEnd = 0; this.cut = true; this.g.stage.fade = this.i ? 0.35 : 1; this.g.stage.fadeTo = 0;
  }
  skip() { if (this.on && this.t > 0.25) { this.i = this.shots.length; audio.hush(); this.stop(); } }
  stop() { if (!this.on) return; this.on = false; this.stageScene = null; this.g.app.caption?.('', ''); this.clear(); const d = this.done; this.done = null; d?.(); }
  update(dt) {
    const s = this.shots[this.i]; if (!s) return; this.t += dt; const k = clamp(this.t / s.d); s.up?.(this.t, dt, k); s.set?.update(dt); if (s.who) s.who.talking = this.t < this.talkEnd ? 1 : 0;
    for (const c of this.actors) { if (c.vel) { c.group.position.x += Math.sin(c.group.rotation.y) * c.vel * dt; c.group.position.z += Math.cos(c.group.rotation.y) * c.vel * dt; c.group.position.y = this.h(c.group.position.x, c.group.position.z); } c.update(dt); } for (const p of this.props) p.update?.(dt, p.st || {});
    const [px, py, pz, tx, ty, tz, f = 40, wob = 1, roll = 0] = s.cam(this.t, k), c = this.cam, l = Math.hypot(tx - px, ty - py, tz - pz), [hx, hy] = hand(this.t, wob * (settings.motion ? 1 : 0)); c.position.set(px, s.set ? py : Math.max(py, this.h(px, pz) + 0.25), pz); c.up.set(0, 1, 0); c.lookAt(tx + hx * l * 0.6, ty + hy * l * 0.6, tz + hx * l * 0.4); if (roll) c.rotateZ(roll); c.fov = innerWidth < innerHeight ? Math.min(75, f * 1.5) : f; c.aspect = innerWidth / innerHeight; c.near = s.set ? 0.1 : clamp(l * 0.35, 0.3, 1.2); c.updateProjectionMatrix(); c.updateMatrixWorld(true); this.dist = l < 160 ? l : 0; if (this.t >= s.d) this.next();
  }
  clear() { for (const c of this.actors) this.scene.remove(c.group); for (const p of this.props) this.scene.remove(p.group); this.actors = []; this.props = []; }
  // --- shots ---------------------------------------------------------------------------------------------
  // the pair passes low over a camera on the ground
  flyby(x, z, yaw, d = 5.5, o = {}) {
    let j, w; const y0 = this.h(x, z), sp = o.sp ?? 150, f = [Math.sin(yaw), Math.cos(yaw)], s = [Math.cos(yaw), -Math.sin(yaw)], go = (q, t, off, up) => { const u = (t - d * 0.5) * sp + off[1], y = y0 + up + Math.max(0, u) * 0.16; q.group.position.set(x + f[0] * u + s[0] * off[0], y, z + f[1] * u + s[1] * off[0]); q.group.rotation.set(-0.07 - 0.12 * sstep(0, 200, u), yaw, (o.roll ?? 0.6) * sstep(-20, 220, u), 'YXZ'); q.st = { burner: sstep(-120, 60, u), roll: 0.4 * sstep(-20, 60, u) }; };
    return { d, start: () => { audio.fx('msl'); j = this.jet(); w = o.solo ? null : this.jet(o.wing); }, up: (t) => { go(j, t, [0, 0], 13); if (w) go(w, t, [-17, -26], 17); }, cam: (t) => { const p = j.group.position; return [x + s[0] * 19 + f[0] * 24, y0 + 1.7, z + s[1] * 19 + f[1] * 24, p.x, p.y, p.z, 46, 1.6]; }, ...o.shot };
  }
  // the pilot, seen from outside the windscreen
  cockpitShot(d = 4, o = {}) {
    let j; const P = this.g.jet.pos, y = Math.max(this.h(P.x, P.z) + 900, P.y), yaw = o.yaw ?? PI - this.g.jet.hdg; let c; const sh = { d, ...o, start: () => { j = this.jet(); const F = j.F; c = sh.who = new Character(PILOT[this.g.o.country], { action: 'sit', mask: o.mask ?? true, visor: o.visor }); c.visorDown = !!o.visor; c.opt = { stick: [0, 0.74, 0.44] }; c.group.position.set(0, F.seatY - 0.36, F.seats[0] - 0.05); j.group.add(c.group); j.seatHidden = true; j.glass && (j.glass.material = j.glass.material.clone(), j.glass.material.opacity = 0.12); },
      up: (t, dt) => { const m = t * 160; j.group.position.set(P.x + Math.sin(yaw) * m, y + Math.sin(t * 0.9) * 0.7, P.z + Math.cos(yaw) * m); j.group.rotation.set(-0.02, yaw, 0.14 + Math.sin(t * 0.6) * 0.07, 'YXZ'); if (o.visorAt && t > o.visorAt) c.visorDown = true; if (o.visorUp && t > o.visorUp) c.visorDown = false; c.update(dt); }, cam: (t, k) => { const F = j.F, q = a.set(lerp(1.9, 1.35, k), F.seatY + 0.75, F.seats[0] + lerp(3.6, 2.3, k)).applyQuaternion(j.group.quaternion).add(j.group.position), p = [q.x, q.y, q.z]; q.set(0, F.seatY + 0.46, F.seats[0]).applyQuaternion(j.group.quaternion).add(j.group.position); return [...p, q.x, q.y, q.z, 30, 0.35, -0.06]; } }; return sh;
  }
  // radar aircraft in the sunlight above the clouds
  aewShot(type, d = 5) { let j; const y = 5200, x = -3000, z = 2500; return { d, start: () => { j = this.jet(type); }, up: (t) => { j.group.position.set(x + t * 90, y, z); j.group.rotation.set(0, PI / 2, 0.06 * Math.sin(t * 0.5)); }, cam: (t, k) => { const p = j.group.position; return [p.x + lerp(34, 10, k), p.y + lerp(9, 4, k), p.z + lerp(26, 33, k), p.x, p.y + 1, p.z, 40]; } }; }
  // the walk to the aircraft and the crew
  apron(d = 6) {
    const A = this.world.air || this.world.road90; if (!A) return null; const F = A.road || A === this.world.road90 ? [A.x + A.L / 2 - 90, A.z + 36] : [A.x - 150, A.z + 330], y = this.h(...F), S = []; let j, p, c, m; const at = (x, z) => [F[0] + x, F[1] + z];
    S.push({ d, start: () => { j = this.jet(null, { gear: 1 }); j.gearK = 1; j.group.position.set(F[0], y - j.F.ground, F[1]); j.group.rotation.y = 0.35; j.st = { gear: 1 }; p = this.actor(PILOT[this.g.o.country], 'helmet', ...at(8.5, 16), PI + 0.55, { vel: 0 }); p.play('walk'); p.vel = 1.25; c = this.actor(CREW[this.g.o.country], 'work', ...at(-1.8, 4.6), 0.9); m = this.actor(CREW[this.g.o.country], 'marshal', ...at(-6.5, 12.5), PI - 0.3); }, cam: (t, k) => { const q = p.group.position; return [...mix([F[0] + 12.5, y + 1.0, F[1] + 18.5], [F[0] + 10.5, y + 1.5, F[1] + 15.5], k), q.x - 2.2 * k, y + 1.45, q.z - 2.4, 38]; } });
    S.push({ d: 4, line: 'f_crew', start: () => { p.vel = 0; p.group.position.set(F[0] + 4.4, y, F[1] + 9.0); p.group.rotation.y = -1.0; p.play('thumbs'); c.group.position.set(F[0] + 3.0, y, F[1] + 9.7); c.group.rotation.y = 1.7; c.play('talk'); S[1].who = c; }, cam: (t, k) => [...mix([F[0] + 5.7, y + 1.62, F[1] + 11.5], [F[0] + 5.4, y + 1.64, F[1] + 11.0], k), F[0] + 3.2, y + 1.56, F[1] + 9.7, 30, 0.5] }); return S;
  }
  takeoff(s, d = 6) { let j; const dir = 1, y = 6; return { d, start: () => { j = this.jet(null, { gear: 1 }); j.gearK = 1; audio.fx('msl'); }, up: (t) => { const u = 30 * t + 9 * t * t - 60, lift = sstep(2.6, 6, t); j.group.position.set(s.x - 200 + u * dir, y - j.F.ground + lift * lift * 42, s.z); j.group.rotation.set(-0.02 - 0.2 * sstep(2.1, 3.2, t), PI / 2, 0, 'YXZ'); j.st = { burner: 1, gear: t > 4 ? 0 : 1 }; }, cam: () => { const p = j.group.position; return [s.x - 40, y + 1.4, s.z + 26, p.x, p.y + 1, p.z, 42, 1.5]; } }; }
  // someone on the ground speaks into the camera
  speaker(type, x, z, yaw, line, action = 'radio', o = {}) { let c; const sh = { d: 4.5, line, start: () => { c = sh.who = this.actor(type, action, x, z, yaw, { gun: null }); o.start?.(); }, cam: (t, k) => { const f = lerp(1.7, 1.25, k), s = o.side ?? 0.45, y = this.h(x, z); return [x + Math.sin(yaw + s) * f, y + 1.66, z + Math.cos(yaw + s) * f, x + Math.sin(yaw) * 0.05, y + 1.58, z + Math.cos(yaw) * 0.05, 36, 0.8]; } }; return sh; }
  // a safe place beside the main road, clear of trees and houses
  spot(x) { const q = this.world.roadList[0].pts, p = q.reduce((m, c) => (Math.abs(c.x - x) < Math.abs(m.x - x) ? c : m)), i = q.indexOf(p), n = q[Math.min(q.length - 1, i + 1)], yaw = Math.atan2(n.x - p.x, n.z - p.z); return { x: p.x + Math.cos(yaw) * -9, z: p.z + Math.sin(yaw) * 9, rx: p.x, rz: p.z, yaw }; }
  unitShot(u, d, o = {}) { const r = u.K.big ? 34 : clamp((u.rad || 5) * 2.3, 9, 130); return { d, cam: (t, k) => { const q = u.yaw + 0.7 - k * 0.45, e = u.K.cl === 'air' ? 3 : u.K.cl === 'sea' ? 8 : 1.6; return [u.x + Math.sin(q) * r * lerp(1.15, 0.9, k), u.y + e + k, u.z + Math.cos(q) * r * lerp(1.15, 0.9, k), u.x, u.y + (u.K.cl === 'air' ? 0.5 : u.h * 0.45), u.z, 42]; }, ...o }; }
  opening() {
    const g = this.g, m = g.m, B = g.battle, c = g.o.country, C = CAMPAIGNS[m.c], first = m.n === 1, title = { title: m.title, sub: [C.op[0], C.op[1]] }, S = [], U = B.units, env = this.scene.environment, chart = this.world.chart, aew = U.find((u) => u.K.aew), jt = U.find((u) => u.type === 'jtac') || U.find((u) => u.side === 'f' && u.K.cl === 'ground'), en = U.find((u) => u.side === 'e' && ['ground', 'sea', 'rail'].includes(u.K.cl) && u.K.pts > 40) || U.find((u) => u.side === 'e' && u.jet) || U.find((u) => u.side === 'e' && u.mesh);
    if (m.school) { S.push({ ...this.flyby(g.jet.pos.x + 900, g.jet.pos.z + 60, PI / 2, 5.5, { solo: 1 }), ...title }); S.push(this.cockpitShot(3.6, { visorAt: 1.4 })); return S; }
    if (first) { const s = room([BOSS[c], PILOT[c], g.wingFace], chart, c, env); S.push({ d: 5, set: s, line: 'f_brief', ...title, cam: (t, k) => [...mix([1.5, 1.75, 1.6], [0.65, 1.68, 0.75], k), -0.5, 1.45, -1.3, 40, 0.6] }); }
    else if (en) S.push(this.unitShot(en, 5, title)); else S.push({ ...this.flyby(0, 0, 0.8, 5), ...title });
    if (first && en) S.push(this.unitShot(en, 4));
    if (aew) { S.push(this.aewShot(aew.type, 4.5)); const s = cabin(g.ua ? 'controller_ua' : c === 'se' || aew.type === 'globaleye' && c !== 'ukraine' ? 'controller' : 'controller_nato', chart, env); S.push({ d: 4, set: s, line: 'f_aew', cam: (t, k) => [...mix([1.05, 1.42, -0.78], [0.72, 1.40, -0.72], k), 0.0, 1.33, -0.1, 42, 0.4] }); }
    else if (jt && m.n % 2) { const s = this.spot(jt.x + 60); S.push(this.speaker(g.ua ? 'jtac_ukraine' : 'jtac_nato', s.x, s.z, s.yaw + 0.9, 'f_jtac', 'radio', { start: () => this.prop(g.ua ? 'btr' : 'bradley', s.rx + Math.sin(s.yaw) * -12, s.rz + Math.cos(s.yaw) * -12, s.yaw + 0.2, g.ua ? 'tankSteppe' : 'tankNato', 0, sign('chevron')) })); }
    if (g.jet.ground || first) S.push(...(this.apron() || [])); if (g.jet.ground) S.push(this.takeoff(m.start === 'road' ? this.world.road90 || this.world.air : this.world.air)); else S.push(this.cockpitShot(4, { visorAt: 1.3, line: 'f_pilot' }), this.flyby(g.jet.pos.x, g.jet.pos.z, PI - g.jet.hdg, 4.6, { wing: m.wings[0]?.u })); return S;
  }
  victory() {
    const g = this.g, B = g.battle, c = g.o.country, sp = this.spot(700), S = [], y = this.h(sp.x, sp.z), yaw = sp.yaw, foot = B.units.some((u) => u.side === 'f' && ['ground', 'foot'].includes(u.K.cl)), kind = g.ua ? 'soldier_ukraine' : 'soldier_nato';
    S.push({ ...this.flyby(sp.x, sp.z, yaw + 0.25, 6, { sp: 140, roll: 1.5 }), title: ['Mission accomplished', 'Uppdraget slutfört'] }); if (foot) { const f0 = S[0].start; S[0].start = () => { f0(); ['wave', 'wave', 'guard', 'wave'].forEach((ac, i) => { const w = this.actor(kind, ac, sp.x + Math.sin(yaw) * (6 + i * 1.7) + Math.cos(yaw) * (i % 2) * 1.3, sp.z + Math.cos(yaw) * (6 + i * 1.7) - Math.sin(yaw) * (i % 2) * 1.3, yaw + PI + 0.35 - i * 0.2); w.t = i * 0.7; }); };
      S.push({ d: 4, cam: (t, q) => [sp.x + Math.sin(yaw) * 2.6 + Math.cos(yaw) * lerp(-0.6, 0.6, q), y + 1.5, sp.z + Math.cos(yaw) * 2.6 - Math.sin(yaw) * lerp(-0.6, 0.6, q), sp.x + Math.sin(yaw) * 8, y + 1.5, sp.z + Math.cos(yaw) * 8, 40] }, this.speaker(g.ua ? 'jtac_ukraine' : 'jtac_nato', sp.x + 3, sp.z - 9, yaw + 0.6, 'f_thanks', 'talk')); }
    S.push(this.cockpitShot(4.4, { mask: false, visor: true, visorUp: 0.7, line: 'f_home' })); void c; return S;
  }
  dispose() { this.clear(); this.on = false; this.done?.(); }
}
// The face on the radio, drawn into a corner of the screen.
export class Face {
  constructor(stage, el) { this.stage = stage; this.el = el; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x1b262c); this.cam = new THREE.PerspectiveCamera(23, 1, 0.1, 10); const k = new THREE.DirectionalLight(0xfff0dd, 3.2), r = new THREE.DirectionalLight(0x9cc4ff, 1.8); k.position.set(1.4, 2.4, 2); r.position.set(-2, 2, -1.6); this.scene.add(k, r, new THREE.HemisphereLight(0xc8d8e8, 0x4a4438, 1.1)); this.t = 0; this.until = 0; this.pool = new Map(); }
  talk(type, len) { this.until = this.t + len + 0.4; this.talkUntil = this.t + len; if (this.stage.level === 'low' || this.type === type) return; this.type = type; if (this.c) this.scene.remove(this.c.group); if (!this.pool.has(type)) this.pool.set(type, new Character(type, { action: type.startsWith('pilot') ? 'sit' : 'radio', mask: false })); this.c = this.pool.get(type); this.scene.add(this.c.group); }
  draw(dt) {
    this.t += dt; const on = this.c && this.t < this.until && this.stage.level !== 'low'; this.el.classList.toggle('on', !!on); if (!on) return; const b = this.el.querySelector('i').getBoundingClientRect(), r = this.stage.renderer; if (b.width < 10) return; this.c.talking = this.t < this.talkUntil ? 1 : 0; this.c.update(dt); this.c.group.position.y = this.type.startsWith('pilot') ? 0.41 : 0; this.cam.aspect = b.width / b.height; const hb = this.c.rig.bone.head, e = hb.getWorldPosition(new THREE.Vector3()).y + (this.c.eyeY - this.c.rig.rest.head.y), hz = hb.getWorldPosition(new THREE.Vector3()).z; this.cam.position.set(0.26, e + 0.03, hz + 1.25); this.cam.lookAt(0.0, e - 0.045, hz); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const x = b.left, y = innerHeight - b.bottom, ac = r.autoClear, tm = r.toneMapping, ex = r.toneMappingExposure; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.setRenderTarget(null); r.setScissorTest(true); r.setScissor(x, y, b.width, b.height); r.setViewport(x, y, b.width, b.height); r.clearDepth(); r.render(this.scene, this.cam); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.autoClear = ac; r.toneMapping = tm; r.toneMappingExposure = ex;
  }
}
void damp;

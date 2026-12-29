// The living menu: the apron at sunset with aircraft and crew, and the hangar viewer.
import { THREE, V, clamp, lerp } from '../gfx/common.js';
import { World } from '../gfx/world.js';
import { Character } from '../gfx/human.js';
import { Aircraft, storeMesh, airframeOf, setAtlas } from '../gfx/aircraft.js';
import { vehicle, setDust } from '../gfx/vehicles.js';
import { ship, shipInfo } from '../gfx/ships.js';
import { Film, PILOT, BOSS, CREW } from '../game/film.js';
import { cabin } from '../gfx/sets.js';
import { ARMS, PRESETS, VARIANTS, legal } from '../game/arms.js';
import { settings } from '../core/settings.js';
import { audio } from '../core/audio.js';

const PI = Math.PI, HELO = ['mi8', 'ka52', 'mi24', 'il76'];
export const CAMOS = { t55: 'tankSand', btr: 'tankThree', scud: 'tankGreen', m1: 'tankNato', bradley: 'tankNato' };
const ACTS = { pilot: ['helmet', 'thumbs', 'salute'], jtac: ['radio', 'talk'], contr: ['radio', 'talk'], crew: ['marshal', 'talk', 'work'], soldi: ['guard', 'aim', 'kneel', 'march'], offic: ['arms', 'talk', 'salute'] };
export class Backdrop {
  constructor(app) { this.app = app; this.stage = app.stage; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, 0.2, 70000); this.t = 0; this.shot = 0; this.st = 0; this.cast = []; this.yaw = 0.7; this.pitch = 0.16; this.dist = 1; }
  async build(step) {
    const Q = this.stage.Q; setAtlas(this.stage.level === 'low' ? 1024 : 2048); this.world = new World(this.stage.renderer, this.scene, { theater: 'baltic', seed: 1, sky: 'partly', home: [0, 7600], q: { ...Q, trees: Math.min(Q.trees, 50000), terrain: Math.min(Q.terrain, 257) } }); setDust(this.world.T.dust); await this.world.build(async (p) => { step(p); await new Promise((r) => setTimeout(r)); });
    const A = this.world.air; this.X = A.x - 150; this.Z = A.z + 330; this.Y = this.world.floor(this.X, this.Z); this.setCountry(settings.country); this.put(vehicle('tanker', 'tankNato'), -13, -10, 1.2); this.put(vehicle('truck', 'tankNato'), 12, -13, -0.6); this.wings = [18, 36].map((x, i) => { const j = new Aircraft(i ? 'f18' : 'gripenE', { country: 'se', livery: 'gripen', gear: 1, load: i ? undefined : PRESETS.cap }); this.put(j.group, x, -3 - i * 3, 0.35, -j.F.ground); return j; });
  }
  put(o, x, z, yaw, y = 0) { o.position.set(this.X + x, this.Y + y, this.Z + z); o.rotation.y = yaw; this.scene.add(o); return o; }
  setCountry(c) {
    const key = [c, settings.variant, settings.livery].join(); if (this.key === key) return; const people = this.country !== c; this.key = key; this.country = c; if (this.jet) this.scene.remove(this.jet.group); const v = settings.variant; this.jet = new Aircraft(VARIANTS[v].frame, { country: c, livery: settings.livery, gear: 1, load: legal(PRESETS.swing, v) }); this.put(this.jet.group, 0, 0, 0.35, -this.jet.F.ground); this.jet.group.visible = this.mode !== 'hangar'; if (!people) return;
    for (const q of this.cast) this.scene.remove(q.group); this.cast = []; const P = (type, action, x, z, yaw, o = {}) => { const q = new Character(type, { action, ...o }); this.put(q.group, x, z, yaw); this.cast.push(q); q.group.visible = this.mode !== 'hangar'; return q; }; this.pilot = P(PILOT[c], 'helmet', 4.4, 8.6, 0.5); this.chief = P(CREW[c], 'talk', 5.7, 9.3, -1.25); P('crew_f', 'work', -1.9, 4.4, 1.0); P(CREW[c], 'crouch', 3.4, -0.6, -1.2); P(BOSS[c], 'arms', 8.6, 7.4, -0.9); this.chief.talking = 0.8; this.pilot.opt = { look: 0.4 };
  }
  // the hangar shows one thing at a time
  show(kind, id, load) {
    if (this.item) this.scene.remove(this.item.group); this.item = null; const on = !!kind; this.mode = on ? 'hangar' : 'menu'; this.jet.group.visible = !on; for (const w of this.wings) w.group.visible = !on; for (const q of this.cast) q.group.visible = !on; if (!on) return; let o;
    if (kind === 'gripen' || (kind === 'air' && !HELO.includes(id))) { const g = kind === 'gripen', j = new Aircraft(g ? VARIANTS[id].frame : id, { country: this.country, livery: settings.livery, gear: g ? 1 : 0, load: g ? legal(load, id) : undefined }), F = j.F, k = Math.max(F.S, F.L[1] - F.L[0]) / 2; o = { group: j.group, y: g ? -F.ground : F.gear ? -F.ground * 0.6 + 1.5 : F.S * 0.3 + 1, r: k * 1.12, h: -F.ground * (g ? 0.9 : 0.6) + 1, update: (dt) => j.update(dt, { gear: g ? 1 : 0 }) }; }
    else if (kind === 'person') { const acts = ACTS[id.slice(0, 5)] || ['radio', 'talk', 'wave'], c = new Character(id, { action: acts[0], wands: id.startsWith('crew') }); let k = 0, t = 0; o = { group: c.group, r: 1.45, h: 1.12, update: (dt) => { t += dt; if (t > 4.5) { t = 0; c.play(acts[++k % acts.length]); } c.talking = acts[k % acts.length] === 'talk' ? 0.8 : 0; c.update(dt); } }; }
    else if (kind === 'arm') { const g = new THREE.Group(), m = storeMesh(id), w = ARMS[id], L = (w.m[1] || 3) * 0.62; m.position.y = 1.5; g.add(m); o = { group: g, r: L, h: 1.3, update() {} }; }
    else if (kind === 'sea') { const s = ship(id), i = shipInfo(id); o = { group: s, r: (i.L || i.r * 2) * 0.6, h: 6, y: 5, update: (dt) => { if (s.radar) s.radar.rotation.y += dt; } }; }
    else { const v = vehicle(id, CAMOS[id] || 'tankGreen'), i = v.userData.info; o = { group: v, r: i.r * 1.35, h: i.h * 0.5, update: (dt) => { if (v.rotor) v.rotor.rotation.y += dt * 9; if (v.turret) v.turret.rotation.y = Math.sin(this.t * 0.4) * 0.6; } }; }
    this.item = o; this.put(o.group, 0, 0, 0.35, o.y || 0); this.dist = 1;
  }
  drag(dx, dy) { this.yaw -= dx * 0.006; this.pitch = clamp(this.pitch + dy * 0.004, 0.02, 1.2); this.held = 2.5; }
  zoom(k) { this.dist = clamp(this.dist * k, 0.42, 1.9); }
  update(dt) {
    this.t += dt; const c = this.cam, asp = innerWidth / innerHeight, wide = asp > 1.05, { X, Y, Z } = this; if (this.film?.on) { this.film.update(dt); this.world.focus(this.film.cam.position, this.film.cam.getWorldDirection(V()), this.film.dist); this.draw(this.film.cam, dt, this.film.stageScene); return; } this.jet.update(dt, { gear: 1 }); if (this.mode !== 'hangar') for (const q of this.cast) q.update(dt);
    let p, q, f; if (this.mode === 'hangar' && this.item) { const o = this.item; o.update(dt); this.held = (this.held || 0) - dt; if (this.held < 0) this.yaw += dt * 0.16; const k = 24, r = o.r / Math.tan(k * PI / 360) * 1.05 * this.dist * (wide ? 1 : 1.55); f = k; q = [X, Y + (o.y || 0) + (o.y ? 0 : o.h), Z]; p = [q[0] + Math.sin(this.yaw + 0.35) * Math.cos(this.pitch) * r, q[1] + Math.sin(this.pitch) * r, q[2] + Math.cos(this.yaw + 0.35) * Math.cos(this.pitch) * r]; }
    else { this.st += dt; const D = 15; if (this.st > D) { this.st = 0; this.shot++; this.stage.fade = 1; } this.stage.fadeTo = this.st > D - 0.5 ? 1 : 0; const k = this.st / D, s = this.shot % 4, L = (a, b) => a.map((v, i) => lerp(v, b[i], k)), w = (v) => [X + v[0], Y + v[1], Z + v[2]];
      if (s === 0) { p = w(L([12.5, 1.5, 17.5], [9, 1.9, 20.5])); q = w([1.6, 1.9, 4.5]); f = 38; } else if (s === 1) { p = w(L([6.8, 1.62, 12.1], [5.8, 1.66, 11.8])); q = w([5.1, 1.52, 8.9]); f = 34; } else if (s === 2) { p = w(L([5.1, 0.7, 13.6], [0.8, 0.9, 15.0])); q = w([1.4, 1.9, 4.6]); f = 40; } else { p = w(L([-13, 4.2, 13], [-17, 3.1, 6])); q = w([1, 1.4, 0]); f = 40; } }
    c.fov = wide ? f : f * 1.35; c.aspect = asp; c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...q); const hg = this.mode === 'hangar'; if (wide) c.setViewOffset(innerWidth, innerHeight, -innerWidth * (hg ? 0.15 : 0.17), 0, innerWidth, innerHeight); else c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (hg ? 0.2 : 0.18), innerWidth, innerHeight); c.updateProjectionMatrix(); c.updateMatrixWorld(true); this.world.focus(c.position, c.getWorldDirection(V()), Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); this.draw(c, dt);
  }
  draw(c, dt, scene) { const u = this.stage.u; u.uFilm.value = 0.6; u.uExp.value = this.world.S.exp || 1; this.stage.render(scene || this.scene, c, null, null, dt); }
  // the opening film plays on the same apron, in the radar aircraft and in the air
  async intro() {
    const app = this.app, { X, Y, Z } = this, v = settings.variant, F = this.film = new Film({ scene: this.scene, world: this.world, stage: this.stage, app, cam: this.cam, jet: { pos: V(X, 900, Z), hdg: 0.6 }, load0: legal(PRESETS.swing, v), o: { country: this.country, variant: v }, m: { start: {} } }), w = (x, y, z) => [X + x, Y + y, Z + z], L = (a, b, k) => a.map((q, i) => lerp(q, b[i], k)), P = this.pilot, C = this.chief, tick = (t, dt) => { this.jet.update(dt, { gear: 1 }); for (const q of this.cast) q.update(dt); }; this.show(null); audio.play('menu', 3);
    const set = cabin(this.country === 'se' ? 'controller' : 'controller_nato', this.world.chart, this.scene.environment);
    await F.run([
      { ...F.flyby(X - 60, Z - 330, PI / 2 + 0.12, 6, { sp: 130, roll: 0.9 }), line: 'intro1', title: ['Gripen', 'Gripen', 'Gripen'] },
      { d: 5.5, line: 'intro2', up: tick, cam: (t, k) => [...L(w(2.6, 0.95, 11.6), w(6.6, 1.5, 11.2), k), ...L(w(-1.0, 1.5, 4), w(3, 1.6, 5), k), 40] },
      { d: 4.6, start: () => { C.talking = 0.8; P.play('helmet'); }, up: tick, cam: (t, k) => [...L(w(5.6, 1.62, 11.0), w(5.2, 1.6, 10.8), k), ...w(4.8, 1.56, 8.8), 32, 0.5] },
      { d: 5, set, line: 'intro3', start: () => { set.who.talking = 0; }, cam: (t, k) => [...L([1.25, 1.45, -0.7], [0.75, 1.42, -0.75], k), 0.02, 1.34, -0.1, 42, 0.4] },
      F.aewShot('globaleye', 4.5), F.cockpitShot(4.4, { visorAt: 1.4 }), { ...F.flyby(X + 60, Z - 330, PI / 2, 6.5, { sp: 120, roll: 1.4 }), line: 'intro4' }]);
    P.play('helmet'); C.talking = 0.8; this.film = null; this.stage.cut(1); this.st = 0; this.shot = 0; audio.play('menu', 1);
  }
  dispose() { this.show(null); this.film?.dispose(); this.world?.dispose(); this.disposed = true; }
}

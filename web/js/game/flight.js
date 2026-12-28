// Flight model for every fast aircraft, ours and theirs. A fly-by-wire delta: the
// stick asks for body rates inside the g and alpha limits, the flight path
// follows the nose with a lag, and energy is spent on g, speed and stores.
// The same autopilot flies the wingmen, the enemy, the demo and the easy grades.
import { THREE, V, clamp, damp, lerp } from '../gfx/common.js';

export const GRAV = 9.81;
const tq = new THREE.Quaternion(), tv = V(), tf = V(), ax = V(), ay = V(), az = V(), UP = V(0, 1, 0);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Jet {
  // o: pos, hdg, speed, thrust, g (limit), top (drag factor), assist 0..2, fuel, mass
  constructor(o) {
    this.pos = V(...o.pos); this.q = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI - o.hdg);
    this.vel = V(0, 0, o.speed ?? 230).applyQuaternion(this.q); this.rate = V(); this.stick = { x: 0, y: 0, z: 0 };
    this.throttle = o.throttle ?? 0.7; this.burner = 0; this.brake = 0; this.thrust = o.thrust || 1; this.gmax = o.g || 9; this.dragK = o.drag || 1; this.mass = o.mass || 1; this.big = !!o.big;
    this.assist = o.assist || 0; this.fuel = o.fuel ?? 0.8; this.hp = o.hp || 100; this.engine = 1; this.controls = 1; this.g = 1; this.aoa = 2; this.buffet = 0; this.stall = false; this.ground = false; this.gear = 0; this.angles();
  }
  angles() {
    ax.set(1, 0, 0).applyQuaternion(this.q); ay.set(0, 1, 0).applyQuaternion(this.q); az.set(0, 0, 1).applyQuaternion(this.q);
    this.pitch = Math.asin(clamp(az.y, -1, 1)); this.hdg = Math.atan2(az.x, -az.z); this.roll = Math.atan2(ax.y, ay.y); this.speed = this.vel.length(); this.kmh = this.speed * 3.6; this.mach = this.speed / 335; this.vs = this.vel.y;
  }
  dir(o = V()) { return o.set(0, 0, 1).applyQuaternion(this.q); }
  // Stick deflection that turns the nose towards the unit vector d. hard: 0..1 g.
  steer(d, hard = 1, out = this.cmd ??= { x: 0, y: 0, z: 0 }) {
    const l = tv.copy(d); if (this.agl < 2200 && l.y < 0.25 && l.dot(this.dir(tf)) < 0.6) { const k = clamp((2200 - this.agl) / 1400); l.y = lerp(l.y, 0.12 + 0.2 * k, k); l.normalize(); } l.applyQuaternion(tq.copy(this.q).invert()); const off = Math.acos(clamp(l.z, -1, 1)), V0 = Math.max(70, this.speed), qmax = Math.min(0.62, this.gmax * GRAV / V0);
    if (off < 0.16 || this.big) { // small corrections: bank a little and hold the path
      const eh = wrap(Math.atan2(d.x, -d.z) - this.hdg) * Math.max(0.2, Math.cos(this.pitch)), ep = Math.asin(clamp(d.y, -1, 1)) - this.pitch, lim = this.big ? 0.55 : 1.15, bank = clamp(Math.atan(V0 * clamp(eh * 1.5, -0.6, 0.6) / GRAV), -lim, lim) * clamp(Math.abs(eh) / 0.02);
      const lv = GRAV / V0 * Math.sin(Math.abs(this.roll)) * Math.min(3, Math.abs(Math.tan(clamp(this.roll, -1.2, 1.2))));
      out.x = clamp((bank - this.roll) * 1.5 - this.rate.z * 0.12, -1, 1); out.y = clamp((ep * 2.4 * Math.cos(this.roll) + eh * Math.sin(this.roll) * 1.4 + (this.assist ? 0 : lv)) / qmax, -0.5, 1) * hard; out.z = clamp(eh * Math.cos(this.roll) * 3 - ep * Math.sin(this.roll) * 2, -1, 1);
    } else { // roll the lift vector onto the target, then pull
      const want = Math.atan2(l.x, l.y); // left is +x
      out.x = clamp(-want * 1.7 - this.rate.z * 0.12, -1, 1); const al = Math.cos(want); out.y = clamp(off * 2.6, 0.12, 1) * clamp((al - 0.25) / 0.6) * hard; out.z = 0;
    }
    return out;
  }
  step(dt, floor, surface) { this.agl = floor === undefined ? 1e4 : this.pos.y - floor; // floor: ground height, surface: 'run' where wheels may roll
    const s = this.stick, V0 = Math.max(1, this.speed), ctl = this.controls * (0.55 + 0.45 * clamp(this.hp / 60)), auth = clamp((V0 - 38) / 75, 0.05, 1) * ctl;
    const lim = this.gmax * (this.gear > 0.5 ? 0.55 : 1) * (1 - 0.12 * clamp(this.mass - 1, 0, 1)), qmax = Math.min(this.big ? 0.2 : 0.62, lim * GRAV / Math.max(60, V0)) * (0.3 + 0.7 * clamp((V0 - 55) / 85));
    let p = s.x * (this.big ? 0.55 : 4.1 / (1 + 0.35 * (this.mass - 1))) * auth, q = (s.y > 0 ? s.y : s.y * 0.42) * qmax * ctl, r = s.z * 0.16 * auth;
    if (this.assist && !this.ground) { // hold height in a bank and level out when the stick is free
      const f = clamp(this.roll, -1.31, 1.31), tn = Math.min(3.6, Math.abs(Math.tan(f))); if (Math.abs(this.roll) < 1.7) { q += GRAV / V0 * Math.sin(Math.abs(f)) * tn * 0.97; r += GRAV / V0 * Math.sin(f) * 0.97; } if (Math.abs(s.x) < 0.06 && Math.abs(this.roll) < (this.assist > 1 ? 1.25 : 0.25)) p -= this.roll * 1.1;
      if (this.assist > 1 && floor !== undefined) { const h = this.pos.y - floor, sink = -this.vel.y, need = clamp((sink * sink / (2 * GRAV * 3.2) + 55 - h) / 45) * (this.gear > 0.5 ? 0 : 1); this.gcas = need; if (need > 0) { p = lerp(p, -this.roll * 3.4, need); if (Math.abs(this.roll) < 1.3) q = lerp(q, qmax * 0.9, need); } }
    }
    const hang = clamp((78 - 22 * this.gear - V0) / 26); this.stall = hang > 0.25 && !this.ground; if (hang > 0 && !this.ground) { q = q * (1 - hang) - hang * 0.22 * Math.cos(this.roll); p += hang * Math.sin(this.pos.x * 0.03 + this.pos.y * 0.05) * 0.4; }
    if (this.ground) { p = 0; r = s.z * clamp(V0 / 8) * 0.3 / (1 + V0 / 60) - s.x * clamp(V0 / 8) * 0.2 / (1 + V0 / 60); q = V0 > 58 ? Math.max(0, s.y) * 0.16 : 0; if (this.pitch > 0.01 && s.y < 0.1) q = -0.06; if (this.pitch > 0.24) q = Math.min(q, 0); r = -r; }
    this.rate.x = damp(this.rate.x, -q, this.big ? 2.5 : 8, dt); this.rate.y = damp(this.rate.y, -r, 5, dt); this.rate.z = damp(this.rate.z, p, this.big ? 2 : 9, dt);
    const w = this.rate.length() * dt; if (w > 1e-7) this.q.multiply(tq.setFromAxisAngle(tv.copy(this.rate).normalize(), w)).normalize();
    ax.set(1, 0, 0).applyQuaternion(this.q); ay.set(0, 1, 0).applyQuaternion(this.q); az.set(0, 0, 1).applyQuaternion(this.q);
    // load factor and angle of attack from the pull
    const n = -this.rate.x * V0 / GRAV + ay.y; this.g = damp(this.g, this.ground ? 1 : n, 10, dt); const al = clamp(0.012 + 0.030 * this.g * (190 / Math.max(75, V0)) ** 2 * this.mass, -0.12, 0.42); this.aoa = al * 57.3; const trim = clamp(0.012 + 0.030 * ay.y * (190 / Math.max(75, V0)) ** 2 * this.mass, -0.05, 0.24); // the nose sits this much above the path in level flight this.buffet = damp(this.buffet, clamp((al - 0.2) / 0.16), 5, dt);
    // energy
    const alt = clamp(this.pos.y / 11000), dry = 6.1 * this.thrust * Math.min(1, this.throttle / 0.85), ab = this.throttle > 0.88 ? (this.throttle - 0.88) / 0.12 : 0; this.burner = damp(this.burner, ab, 5, dt); const T = this.fuel > 0 ? (dry + 7 * this.thrust * this.burner) * this.engine * (1 - alt * 0.35) / this.mass : 0;
    const m = V0 / 335, wave = 1 + 0.75 * clamp((m - 0.93) / 0.12) * (1 - 0.35 * clamp((m - 1.15) / 0.5)), D = 6.1e-5 * V0 * V0 * wave * this.dragK * (1 - alt * 0.3) * (1 + this.brake * 1.7 + this.gear * 0.8) + 6400 * n * n / Math.max(3600, V0 * V0) * this.mass * (this.ground ? 0.1 : 1);
    let v = (this.ground ? this.speed : V0) + (T - D - (this.ground ? 0 : GRAV * this.vel.y / V0)) * dt;
    if (this.ground) { v -= (0.35 + this.brake * 6.5 + (surface === 'run' ? 0 : 4)) * dt * (v > 0.3 ? 1 : 0); v = Math.max(0, v); const f = tv.copy(az); f.y = 0; f.normalize(); this.vel.copy(f).multiplyScalar(v); if (this.pitch > 0.1 && v > 68) { this.ground = false; this.vel.y = 3; this.emit?.('liftoff'); } }
    else { const want = tv.copy(az).applyAxisAngle(ax, (al - trim) * (1 - 0.4 * this.gear)), k = 1 - Math.exp(-dt * (this.big ? 2.2 : 5.5)); this.vel.normalize().lerp(want, k).normalize().multiplyScalar(Math.max(24, v)); if (hang > 0) this.vel.y -= hang * 9 * dt * 4; }
    this.pos.addScaledVector(this.vel, dt); if (this.pos.y > 14000) this.pos.y = 14000;
    this.fuel = Math.max(0, this.fuel - dt * (0.00016 + this.throttle * 0.00062 + this.burner * 0.0022) * (this.burnK || 1) * (this.leak ? 2 : 1)); this.angles();
  }
}

// Smoke trails, condensation and vapour: camera-facing ribbons in one draw call.
// A puff-by-puff trail would need thousands of particles at jet speed.
import { THREE, V } from './common.js';

const N = 56, PT = V(), DIR = V(), SIDE = V();
export class Trails {
  constructor(scene, max = 40) {
    this.max = max; this.list = []; const g = this.g = new THREE.BufferGeometry(), at = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(max * N * 2 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = at('position', 3); this.dat = at('aD', 4); this.col = at('aC', 3); const ix = new Uint32Array(max * (N - 1) * 6); this.ix = new THREE.BufferAttribute(ix, 1); this.ix.setUsage(THREE.DynamicDrawUsage); g.setIndex(this.ix);
    this.u = { uSun: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Color() }, uDen: { value: 0.0001 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec4 aD; attribute vec3 aC; varying vec4 vD; varying vec3 vC; varying float vZ; void main(){ vD=aD; vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); vZ=-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec4 vD; varying vec3 vC; varying float vZ; uniform vec3 uSun,uFog; uniform float uDen;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float e=abs(vD.x), a=vD.y, s=vD.z; float t=n(vec2(s*.045,vD.x*1.7+s*.01))*.6+n(vec2(s*.14,vD.x*4.))*.4; float w=1.-smoothstep(.25,1.,e+(t-.5)*.9*min(1.,a*4.)); float k=w*vD.w*smoothstep(6.,40.,vZ); if(k<.004) discard; vec3 c=vC*uSun*(.75+.4*t-.2*vD.x); float f=1.-exp(-uDen*uDen*vZ*vZ); gl_FragColor=vec4(mix(c,uFog,f),k*(1.-f*.5)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh); this.scene = scene;
  }
  light(S) { this.u.uSun.value.copy(S.sunColor).multiplyScalar(0.3 + S.sunK * 0.16).add(S.ambient); this.u.uFog.value.copy(S.fog); this.u.uDen.value = S.density; }
  // o: life s, w0 start width, w1 end width, a alpha, c colour, step m
  add(o) { if (this.list.length >= this.max) { const i = this.list.findIndex((t) => t.done); this.list.splice(Math.max(0, i), 1); } const t = { p: [], life: 5, w0: 0.6, w1: 5, a: 0.6, c: [0.9, 0.9, 0.92], step: 24, s: 0, done: false, on: 1, ...o }; this.list.push(t); return t; }
  push(t, x, y, z, k = 1) { const l = t.p[t.p.length - 1]; if (l) { const d = Math.hypot(l.x - x, l.y - y, l.z - z); if (d < t.step) { t.hx = x; t.hy = y; t.hz = z; t.hk = k; return; } t.s += d; } t.p.push({ x, y, z, t: 0, s: t.s, k }); t.hx = x; t.hy = y; t.hz = z; t.hk = k; if (t.p.length > N - 1) t.p.shift(); }
  update(dt, cam) {
    let v = 0, q = 0; const P = this.pos.array, D = this.dat.array, C = this.col.array, I = this.ix.array, c = cam.position;
    for (let i = this.list.length - 1; i >= 0; i--) { const t = this.list[i]; for (const p of t.p) p.t += dt; while (t.p.length && t.p[0].t > t.life) t.p.shift(); if (!t.p.length && t.done) this.list.splice(i, 1); }
    for (const t of this.list) { const l = t.p; if (l.length < 1 || t.hx === undefined) continue; const n = l.length + 1, v0 = v; for (let i = 0; i < n; i++) { const p = i < l.length ? l[i] : { x: t.hx, y: t.hy, z: t.hz, t: t.done ? l[l.length - 1].t : 0, s: t.s + 10, k: t.hk }, a = l[Math.max(0, i - 1)], b = i + 1 < l.length ? l[i + 1] : { x: t.hx, y: t.hy, z: t.hz }, u = p.t / t.life; DIR.set(b.x - a.x, b.y - a.y, b.z - a.z); SIDE.crossVectors(DIR, PT.set(c.x - p.x, c.y - p.y, c.z - p.z)).normalize(); const w = t.w0 + (t.w1 - t.w0) * Math.sqrt(u), al = t.a * (1 - u) ** 1.4 * p.k * (i === 0 ? 0 : 1); for (const s of [1, -1]) { P.set([p.x + SIDE.x * w * s, p.y + SIDE.y * w * s, p.z + SIDE.z * w * s], v * 3); D.set([s, u, p.s, al], v * 4); C.set(t.c, v * 3); v++; } } for (let i = 0; i < n - 1; i++) { const a = v0 + i * 2; I.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], q); q += 6; } }
    this.g.setDrawRange(0, q); for (const a of [this.pos, this.dat, this.col, this.ix]) { a.clearUpdateRanges(); a.addUpdateRange(0, a === this.ix ? q : v * a.itemSize); a.needsUpdate = true; }
  }
  dispose() { this.scene.remove(this.mesh); this.g.dispose(); this.mesh.material.dispose(); }
}

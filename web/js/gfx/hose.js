// The two refuelling hoses of the tanker, each with its basket.
import { THREE, V } from './common.js';

const N = 20, M = 7, up = V(0, 1, 0), s = V(), e = V(), d = V(), x = V(), y = V(), p = V();

function basket() { // opens along -z, towards the receiver; the coupling is at the origin
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.55, metalness: 0.5 }), cloth = new THREE.MeshStandardMaterial({ color: 0xc9ccc6, roughness: 0.85, side: THREE.DoubleSide }), lamp = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  const add = (geo, mat, z, turn = true) => { const m = new THREE.Mesh(geo, mat); if (turn) m.rotation.x = Math.PI / 2; m.position.z = z; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.085, 0.105, 0.42, 16), dark, 0.16); add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16), dark, -0.05);
  for (let i = 0; i < 24; i++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.62), dark), turn = new THREE.Group(); rib.position.set(0.27, 0, -0.35); rib.rotation.y = -0.5; turn.rotation.z = i / 24 * Math.PI * 2; turn.add(rib); g.add(turn); }
  add(new THREE.CylinderGeometry(0.47, 0.42, 0.13, 32, 1, true), cloth, -0.62).rotation.x = -Math.PI / 2; add(new THREE.TorusGeometry(0.47, 0.022, 8, 36), cloth, -0.69, false);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), lamp); m.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, -0.55); g.add(m); }
  return g;
}

export class Hoses {
  constructor(scene) {
    this.scene = scene; this.mat = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.7 });
    this.sides = [0, 1].map(() => { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * M * 3), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); } g.setIndex(idx); const hose = new THREE.Mesh(g, this.mat), end = basket(); hose.frustumCulled = false; scene.add(hose, end); return { hose, end }; });
  }
  // tanker: unit, end(side): where that basket is, in the world
  update(tanker, end) {
    const on = !!tanker?.alive && !!tanker.model; for (const [i, q] of this.sides.entries()) {
      q.hose.visible = q.end.visible = on; if (!on) continue; const G = tanker.model.group; s.set(...tanker.model.F.hoses[i]).applyQuaternion(G.quaternion).add(G.position); e.copy(end(i)); q.end.position.copy(e); q.end.quaternion.copy(G.quaternion); q.hose.position.copy(s); e.sub(s); const P = q.hose.geometry.attributes.position, Q = q.hose.geometry.attributes.normal, n = s.set(0, 0, 1).applyQuaternion(G.quaternion), back = e.dot(n);
      const at = (k, o) => o.copy(n).multiplyScalar(back * k).addScaledVector(p.copy(e).addScaledVector(n, -back), 1 - (1 - k) * (1 - k)); // falls at first, then trails level
      for (let j = 0; j <= N; j++) { const k = j / N, c = at(k, V()); at(Math.min(1, k + 0.02), d).sub(at(Math.max(0, k - 0.02), x)).normalize(); x.crossVectors(up, d).normalize(); y.crossVectors(d, x); for (let m = 0; m < M; m++) { const a = m / M * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), nx = x.x * u + y.x * v, ny = x.y * u + y.y * v, nz = x.z * u + y.z * v, h = j * M + m; P.setXYZ(h, c.x + nx * 0.055, c.y + ny * 0.055, c.z + nz * 0.055); Q.setXYZ(h, nx, ny, nz); } }
      P.needsUpdate = Q.needsUpdate = true;
    }
  }
  dispose() { for (const q of this.sides) { this.scene.remove(q.hose, q.end); q.hose.geometry.dispose(); } }
}

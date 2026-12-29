// Paint schemes. Every aircraft wears one atlas with four views of itself (from
// above, below, left and right), painted in metres; the material projects it
// back onto the shape, so panel lines, stains and markings land where they should.
import { THREE, canvas, rng, hash, noise2, clamp, TEX, V } from './common.js';

const PI = Math.PI;
const star = (g, x, y, r, inner = 0.382) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const disc = (g, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
// National insignia, drawn around the origin with radius 1.
export const ROUNDEL = {
  se(g) {
    disc(g, 1, '#f3c613'); disc(g, 0.9, '#1a4c8f'); g.fillStyle = '#f3c613';
    for (const [x, y] of [[-0.36, -0.22], [0.36, -0.22], [0, 0.36]]) { g.save(); g.translate(x, y); g.scale(0.3, 0.3); g.beginPath(); g.moveTo(-0.72, 0.72); g.lineTo(0.72, 0.72); g.lineTo(0.72, 0.46); g.lineTo(1, -0.42); g.lineTo(0.5, 0.0); g.lineTo(0.36, -0.7); g.lineTo(0, -0.1); g.lineTo(-0.36, -0.7); g.lineTo(-0.5, 0); g.lineTo(-1, -0.42); g.lineTo(-0.72, 0.46); g.closePath(); g.fill(); g.restore(); }
  },
  us(g) { g.fillStyle = '#4d565e'; g.fillRect(-1.9, -0.36, 3.8, 0.72); g.fillStyle = '#9aa2a8'; g.fillRect(-1.78, -0.24, 3.56, 0.48); disc(g, 1, '#4d565e'); g.fillStyle = '#c3c9cc'; star(g, 0, 0, 0.98); g.fill(); },
  nato(g) { disc(g, 1, '#e8ecef'); disc(g, 0.92, '#17367e'); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = i * PI / 2, p = [Math.cos(a), Math.sin(a)], q = [-p[1], p[0]]; for (const s of [1, -1]) { g.fillStyle = s > 0 ? '#fff' : '#93a6d4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(p[0] * 0.78, p[1] * 0.78); g.lineTo((p[0] + q[0] * s) * 0.14, (p[1] + q[1] * s) * 0.14); g.fill(); } } g.strokeStyle = '#fff'; g.lineWidth = 0.06; g.beginPath(); g.arc(0, 0, 0.5, 0, 7); g.stroke(); },
  fi(g) { disc(g, 1, '#1b4f9c'); disc(g, 0.72, '#f1f3f5'); }, dk(g) { disc(g, 1, '#c5203b'); disc(g, 0.7, '#f1f3f5'); disc(g, 0.42, '#c5203b'); g.fillStyle = '#f1f3f5'; },
  no(g) { disc(g, 1, '#b3202e'); disc(g, 0.72, '#f1f3f5'); disc(g, 0.44, '#1d3f7c'); }, pl(g) { g.fillStyle = '#c8102e'; g.fillRect(-1, -1, 2, 2); g.fillStyle = '#fff'; g.fillRect(-0.9, -0.9, 0.9, 0.9); g.fillRect(0, 0, 0.9, 0.9); g.fillStyle = '#c8102e'; g.fillRect(0, -0.9, 0.9, 0.9); g.fillRect(-0.9, 0, 0.9, 0.9); },
  gb(g) { disc(g, 1, '#5b7ea3'); disc(g, 0.52, '#b98088'); }, fr(g) { disc(g, 1, '#c8d0d6'); disc(g, 0.93, '#b5343c'); disc(g, 0.66, '#f1f3f5'); disc(g, 0.36, '#23468f'); },
  ua(g) { disc(g, 1, '#ffd500'); disc(g, 0.68, '#1f5fbf'); }, ru(g) { g.fillStyle = '#e9ecef'; star(g, 0, 0, 1.12); g.fill(); g.fillStyle = '#27418c'; star(g, 0, 0, 1.0); g.fill(); g.fillStyle = '#c4222b'; star(g, 0, 0, 0.86); g.fill(); },
};
// base: upper side, under: lower side, camo: blotches, dark: radome and edges
export const SCHEMES = {
  gripen: { base: '#838c93', under: '#99a2a8', dark: '#757e85', soft: 1 },
  splinter: { base: '#53663f', under: '#8d9aa2', dark: '#2b2f2c', splinter: ['#2f3d2b', '#8a6f4a', '#1f2321', '#66794b'] },
  winter: { base: '#dfe4e6', under: '#a9b3b9', dark: '#8b959b', splinter: ['#b9c3c9', '#87949c', '#f3f6f7'] },
  hornet: { base: '#7f8a92', under: '#98a4ab', dark: '#707b83', soft: 1 }, stealth: { base: '#5d666c', under: '#5d666c', dark: '#50585e', seams: '#6e777c' }, viper: { base: '#6f7a82', under: '#8f9aa1', dark: '#5e686f' },
  flanker: { base: '#5a6d7d', under: '#8fb0c4', dark: '#c9ced0', blobs: ['#46586a', '#7b93a5'], hi: '#c9ced0' }, su35: { base: '#4a5359', under: '#8099a8', dark: '#3d4549', blobs: ['#5b666c'] },
  su34: { base: '#4d7282', under: '#93b8cb', dark: '#e0e3e4', blobs: ['#35525f', '#6f97a6'] }, felon: { base: '#7a858d', under: '#9dbdd0', dark: '#6b757c', splinter: ['#5c676f', '#939da4', '#4a545b'] },
  fulcrum: { base: '#7c878c', under: '#9db0ba', dark: '#d7dadb', blobs: ['#66757d', '#8a9890'] }, foxhound: { base: '#7d8388', under: '#959ca1', dark: '#5c6266' },
  typhoon: { base: '#8b959b', under: '#949ea4', dark: '#7f898f', soft: 1 }, rafale: { base: '#6d767c', under: '#7d868c', dark: '#596267', soft: 1 },
  su30: { base: '#6f8c9d', under: '#93b6c8', dark: '#d3d7d9', blobs: ['#4f6a7c', '#8aa6b3'], hi: '#d3d7d9' }, fencer: { base: '#8f999d', under: '#c7cccd', dark: '#e2e4e4', blobs: ['#7f8a8f'] }, backfire: { base: '#6d7a80', under: '#cfd3d4', dark: '#dcdfe0', blobs: ['#5f6c72'] },
  frogfoot: { base: '#8a8360', under: '#8fb3c6', dark: '#7a7455', blobs: ['#4e6040', '#6b5338', '#5f6f49'] }, bare: { base: '#a9aeb1', under: '#a3a8ab', dark: '#8f9497', metal: 1 }, white: { base: '#dcdfe0', under: '#d4d8da', dark: '#c3c7c9' },
  aew: { base: '#8e979d', under: '#9ea7ac', dark: '#7b848a' }, tanker: { base: '#7c858a', under: '#7c858a', dark: '#6b7378' }, drone: { base: '#c9ccca', under: '#c1c5c4', dark: '#a7abaa' }, dark: { base: '#34393d', under: '#3b4145', dark: '#2a2e31' },
};

export function paintAtlas(F, scheme, o = {}) { // F: airframe, o: {roundel, number, code, unit, size}
  const C = SCHEMES[scheme], Q = o.size || 1024, L = F.L[1] - F.L[0], S = F.S, [y0, y1] = F.H, H = y1 - y0, r = rng(hash(scheme + (o.number || '') + F.S)), n = noise2(hash(scheme) % 977), k = F.big ? 2.2 : 1;
  const c = canvas(Q * 2, Q * 2, (g) => {
    const px = Q / L; // pixels per metre along the fuselage: line widths follow it
    const view = (qx, qy, m, fn) => { g.save(); g.beginPath(); g.rect(qx, qy, Q, Q); g.clip(); g.translate(qx, qy); g.transform(...m); fn(); g.restore(); };
    // matrices from metres (z, across) to pixels in each quadrant
    const sx = Q / L, sp = Q / S, sh = Q / H, z0 = F.L[0], z1 = F.L[1];
    const M = { top: [sx, 0, 0, -sp, -z0 * sx, Q / 2], bottom: [sx, 0, 0, sp, -z0 * sx, Q / 2], left: [-sx, 0, 0, -sh, z1 * sx, Q + y0 * sh], right: [sx, 0, 0, -sh, -z0 * sx, Q + y0 * sh] };
    const at = { top: [0, 0], bottom: [Q, 0], left: [0, Q], right: [Q, Q] };
    const V4 = (v, fn) => view(...at[v], M[v], fn), fus = F.fus, half = (z) => { for (let i = 1; i < fus.length; i++) if (z >= fus[i][0]) { const a = fus[i - 1], b = fus[i], t = (z - b[0]) / (a[0] - b[0]); return b[3] + (a[3] - b[3]) * t; } return 0; };
    const area = { top: [z0, -S / 2, L, S], bottom: [z0, -S / 2, L, S], left: [z0, y0, L, H], right: [z0, y0, L, H] };
    const blot = (col, list, kind, sz) => { g.fillStyle = col; for (const [z, w, q] of list) { g.beginPath(); if (kind) { for (let i = 0; i < 5; i++) { const a = (i + q[i]) / 5 * 2 * PI, l = sz * (0.5 + q[i + 5]); g.lineTo(z + Math.cos(a) * l * 1.3, w + Math.sin(a) * l * 0.8); } } else { const N = 12; for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, l = sz * (0.55 + 0.6 * n(q[0] * 50 + Math.cos(a) * 1.2, q[1] * 50 + Math.sin(a) * 1.2)); g.lineTo(z + Math.cos(a) * l * 1.5, w + Math.sin(a) * l); } } g.closePath(); g.fill(); } };
    const spots = (num) => Array.from({ length: num }, () => [z0 + r() * L, (r() - 0.5) * S, Array.from({ length: 10 }, () => r())]);
    for (const v of ['top', 'bottom', 'left', 'right']) V4(v, () => {
      const A = area[v]; g.fillStyle = v === 'bottom' ? C.under : C.base; g.fillRect(...A);
      if (v !== 'bottom') { const cols = C.splinter || C.blobs || []; cols.forEach((col, i) => blot(col, spots(Math.round((C.splinter ? 26 : 13) / (i * 0.4 + 1))), !!C.splinter, k * (C.splinter ? 1.3 : 1.5))); }
      if (v === 'left' || v === 'right') { const e = g.createLinearGradient(0, -0.35 * k, 0, -0.05 * k); e.addColorStop(0, C.under); e.addColorStop(1, C.under + '00'); g.fillStyle = e; g.fillRect(z0, y0, L, H); }
      // radome and leading edges
      const nz = F.fus[0][0], rd = F.big ? 2.0 : 1.75; if (C.dark) { g.fillStyle = C.dark; g.globalAlpha = 0.85; g.fillRect(nz - rd, A[1], rd + 3, A[3]); g.globalAlpha = 1; }
    });
    // --- lines -----------------------------------------------------------------
    const line = (pts, a = 0.42, w = 1.15, col = C.seams || '#1d2327') => { g.save(); g.strokeStyle = col; g.globalAlpha = a; g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); const t = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = w * Q / 1024; g.stroke(); g.setTransform(t); g.restore(); };
    const rect = (z, w, dz, dw, a, wd) => line([[z, w], [z + dz, w], [z + dz, w + dw], [z, w + dw], [z, w]], a, wd);
    const lights = (pts) => line(pts.map(([a, b]) => [a + 1.2 / px, b]), 0.22, 1, '#ffffff'); // the lit edge of a gap
    const step = F.big ? 2.4 : 0.82;
    for (const v of ['top', 'bottom', 'left', 'right']) V4(v, () => {
      const side = v === 'left' || v === 'right'; for (let z = F.fus[F.fus.length - 1][0]; z < F.fus[0][0] - 0.3; z += step * (0.7 + r() * 0.6)) { const w = side ? 3 : half(z), a = side ? -w : -w, b = side ? w * 0.42 : w; line([[z, a], [z, b]], 0.34); lights([[z, a], [z, b]]); }
      for (const f of side ? [-0.45, -0.1, 0.3] : [-0.55, 0, 0.55]) { const pts = []; for (let z = F.fus[F.fus.length - 1][0]; z < F.fus[0][0] - (F.big ? 2 : 1.7); z += 0.4) pts.push([z, side ? f * k : f * half(z)]); line(pts, 0.24); }
      for (let i = 0; i < 46; i++) { const z = z0 + L * (0.1 + r() * 0.75), w = side ? (r() - 0.6) * 1.4 * k : (r() - 0.5) * 2 * half(z) * 0.8, d = (0.12 + r() * 0.4) * k; rect(z, w, d, d * (0.4 + r() * 0.5) * (r() < 0.5 ? 1 : -1), 0.3); if (r() < 0.35) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.globalAlpha = 0.045; g.fillRect(z, w, d * 1.6, d); g.globalAlpha = 1; } }
    });
    // wings and tails: spars, ribs, control surfaces
    const surf = (sec, ax, ctl, mirror) => { const views = ax === 0 ? ['top', 'bottom'] : ['left', 'right'], P = (s, f, m) => { const i = Math.min(sec.length - 2, Math.floor(s)), t = s - i, a = sec[i], b = sec[i + 1], w = a[ax] + (b[ax] - a[ax]) * t, le = a[2] + (b[2] - a[2]) * t, ch = a[3] + (b[3] - a[3]) * t; return [le - f * ch, w * m]; }, E = sec.length - 1;
      for (const v of views) V4(v, () => { for (const m of mirror && ax === 0 ? [1, -1] : [1]) {
        // shading: slightly paler towards the front, dirt towards the rear
        const poly = [P(0, 0, m), P(E, 0, m), P(E, 1, m), P(0, 1, m)]; void poly;
        for (const f of [0.1, 0.36, 0.62]) { const l = Array.from({ length: 9 }, (_, i) => P(i / 8 * E, f, m)); line(l, 0.36); lights(l); }
        const ribs = F.big ? 11 : 6; for (let i = 1; i < ribs; i++) { const s = i / ribs * E; line([P(s, 0.1, m), P(s, 1 - (ctl || 0.1), m)], 0.3); }
        if (ctl) { const l = [P(0.04 * E, 1 - ctl, m), P(0.96 * E, 1 - ctl, m)]; line(l, 0.85, 1.9); line([P(0.5 * E, 1 - ctl, m), P(0.5 * E, 1, m)], 0.85, 1.7); line([P(0.96 * E, 1 - ctl, m), P(0.96 * E, 1, m)], 0.7, 1.6); }
        line([P(0.02 * E, 0.045, m), P(E * 0.98, 0.045, m)], 0.5, 1.4, C.metal ? '#5b6165' : '#3f474c');
        for (let i = 0; i < (F.big ? 30 : 16); i++) { const s = r() * E * 0.94, f = 0.12 + r() * 0.5, [z, w] = P(s, f, m), d = (0.14 + r() * 0.3) * k; rect(z, w, d, d * 0.6 * m, 0.24); }
        for (let i = 0; i < 26; i++) { const s = r() * E * 0.96, f = 0.3 + r() * 0.6, [z, w] = P(s, f, m), e = g.createLinearGradient(z, 0, z - 0.9 * k, 0); e.addColorStop(0, 'rgba(22,20,18,.16)'); e.addColorStop(1, 'rgba(22,20,18,0)'); g.fillStyle = e; g.fillRect(z - 0.9 * k, w, 0.9 * k, (0.02 + r() * 0.05) * k); }
      } }); };
    for (const w of F.wings || []) surf(w.sec, 0, w.ctl, w.both); for (const w of F.canards || []) surf(w.sec, 0, 0, 1); for (const f of F.fins || []) surf(f.sec, 1, f.ctl);
    // soot behind the engines, wear around the cockpit
    for (const q of F.nozzles || []) for (const v of ['top', 'bottom', 'left', 'right']) V4(v, () => { const w = v === 'top' ? q.x : v === 'bottom' ? q.x : q.y, e = g.createLinearGradient(q.z - 0.4, 0, q.z + 1.7, 0); e.addColorStop(0, 'rgba(30,27,24,.72)'); e.addColorStop(1, 'rgba(30,27,24,0)'); g.fillStyle = e; g.fillRect(q.z - 0.8, w - q.r * 1.15, 2.5, q.r * 2.3); });
    // --- weather: a noise veil over everything --------------------------------------
    const im = g.getImageData(0, 0, Q * 2, Q * 2), d = im.data; for (let j = 0; j < Q * 2; j++) for (let i = 0; i < Q * 2; i++) { const p = (j * Q * 2 + i) * 4, w = 1 + (n.fbm(i / Q * 9 + 3, j / Q * 34 + 9, 4) - 0.5) * (C.metal ? 0.3 : 0.2) + (n(i / 3.1, j / 2.3) - 0.5) * 0.035; for (let q = 0; q < 3; q++) d[p + q] *= w; } g.putImageData(im, 0, 0);
    // --- markings ----------------------------------------------------------------
    const mark = (v, z, w, size, fn, rot = 0) => V4(v, () => { g.translate(z, w); const flip = v === 'left' ? [-1, -1] : v === 'bottom' ? [1, 1] : [1, -1]; g.scale(...flip); g.rotate(rot); g.scale(size, size); fn(); });
    const text = (v, z, w, h, s, col, o2 = {}) => mark(v, z, w, h / 100, () => { g.fillStyle = col; g.globalAlpha = o2.a ?? 0.9; g.font = `700 100px "Saira Condensed", "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 6); g.globalAlpha = 1; }, o2.rot || 0);
    const R = ROUNDEL[o.roundel], ink = o.ink || '#2e353a', w0 = F.wings[0].sec, mid = (f) => { const i = w0.length - 2, a = w0[i], b = w0[i + 1]; return [a[2] + (b[2] - a[2]) * f - (a[3] + (b[3] - a[3]) * f) * 0.42, a[0] + (b[0] - a[0]) * f]; };
    if (R) {
      const [mz, mx] = mid(F.big ? 0.55 : 0.36), rs = F.big ? 0.9 : 0.4; mark('top', mz, mx, rs, () => R(g), o.roundel === 'ru' ? 0 : 0); if (o.roundel !== 'us') mark('top', mz, -mx, rs, () => R(g)); mark('bottom', mz, mx, rs, () => R(g)); if (o.roundel !== 'us') mark('bottom', mz, -mx, rs, () => R(g));
      const f0 = F.fins[0].sec, fz = (f0[0][2] + f0[f0.length - 1][2]) / 2 - f0[f0.length - 1][3] * 0.62, fy = (f0[0][1] + f0[f0.length - 1][1]) / 2; if (o.roundel === 'ru') for (const v of ['left', 'right']) mark(v, fz, fy + 0.2, F.big ? 0.8 : 0.42, () => R(g)); else for (const v of ['left', 'right']) mark(v, F.gripen ? F.L[1] - 5.75 : F.big ? 4 : F.canopy ? F.canopy[F.canopy.length - 1][0] - 1.6 : 0, F.gripen ? 0.0 : 0.05, F.big ? 0.62 : 0.31, () => R(g));
      if (F.big && o.flag) for (const v of ['left', 'right']) mark(v, fz, fy + 1.2, 0.5, () => o.flag(g));
    }
    if (o.number) for (const v of ['left', 'right']) { if (F.gripen) { text(v, F.L[1] - 2.55 - 0.95, -0.2, 0.42, o.number, ink); text(v, -4.6, 1.55, 0.85, o.code || o.number, ink, { a: 0.8 }); text(v, -5.2, 2.65, 0.26, o.tag || '', ink, { a: 0.7 }); } else if (o.roundel === 'ru') { text(v, F.canopy ? F.canopy[0][0] - 1.4 : 0, 0.05, F.big ? 1.1 : 0.55, o.number, o.numCol || '#c8322f'); text(v, 1.2, F.big ? 0.9 : 0.45, F.big ? 0.7 : 0.26, o.tag || 'ВКС РОССИИ', '#23282c', { a: 0.75 }); } else { text(v, F.big ? -1.5 : F.fins[0].sec[0][2] - 1.9, F.big ? 0.62 : 1.7, F.big ? 0.62 : 0.34, o.number, ink, { a: 0.8 }); } }
    if (F.seats) for (const z of [].concat(F.seats)) for (const v of ['left', 'right']) mark(v, z - 0.05, 0.12, 0.13, () => { g.fillStyle = '#b8322a'; g.beginPath(); g.moveTo(-1, -0.8); g.lineTo(1, -0.8); g.lineTo(0, 0.95); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.font = '700 0.62px Arial'; });
    if (F.gripen) for (const v of ['left', 'right']) { mark(v, 2.95, 0.02, 1, () => { g.strokeStyle = '#b8322a'; g.lineWidth = 0.04; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(0.22, -0.42); g.lineTo(-0.02, 0); g.lineTo(0.22, 0.42); g.stroke(); g.globalAlpha = 1; }); for (const [z, y, s] of [[1.6, 0.44, 'NO STEP'], [-0.5, 0.5, 'RESCUE'], [-3.2, 0.3, '27 MM'], [0.3, -0.42, 'FARA']]) text(v, z, y, 0.07, s, ink, { a: 0.75 }); }
    for (const v of ['left', 'right']) V4(v, () => { for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? '#222a2e' : '#dfe3e5'; g.globalAlpha = 0.45; g.fillRect(z0 + L * (0.12 + r() * 0.7), (r() - 0.55) * 1.2 * k, 0.05 * k * (1 + r()), 0.013 * k); } g.globalAlpha = 1; });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// The projecting material. Attribute aP/aN: position and normal in the airframe.
export function jetMaterial(F, atlas, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.18, envMapIntensity: o.env ?? 0.95 });
  const u = { tA: { value: atlas }, tN: { value: TEX.metal?.nor || null }, uL: { value: new THREE.Vector2(F.L[0], F.L[1] - F.L[0]) }, uW: { value: F.S }, uH: { value: new THREE.Vector2(F.H[0], F.H[1] - F.H[0]) }, uBurn: { value: 0 }, uCut: { value: new THREE.Vector4(...(F.cut || [0, 1, 1, 99])) } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP, aN; varying vec3 vP, vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = aP; vQ = aN;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP, vQ; uniform sampler2D tA, tN; uniform vec2 uL, uH; uniform float uW, uBurn; uniform vec4 uCut; uniform mat3 normalMatrix;
float gLum;
vec3 livery() { vec3 n = normalize(vQ); float t = clamp((vP.z - uL.x) / uL.y, .002, .998), w = clamp(vP.x / uW + .5, .002, .998), h = clamp((vP.y - uH.x) / uH.y, .002, .998);
  vec2 a; if (abs(n.y) > .62) a = n.y > 0. ? vec2(t * .5, .5 + w * .5) : vec2(.5 + t * .5, .5 + (1. - w) * .5); else a = n.x > 0. ? vec2((1. - t) * .5, h * .5) : vec2(.5 + t * .5, h * .5);
  vec2 g = vec2(t, abs(n.y) > .62 ? w : h) * .5, gx = dFdx(g), gy = dFdy(g); float q = max(dot(gx, gx), dot(gy, gy)); if (q > .001) { gx = gy = vec2(0.); } return textureGrad(tA, a, gx, gy).rgb; }`)
      .replace('#include <map_fragment>', '{ vec2 c = vec2(vP.x / uCut.z, (vP.z - uCut.x) / uCut.y); c *= c; if (vP.y > uCut.w && dot(c * c, vec2(1.)) < 1.) discard; } vec3 lv = livery(); gLum = dot(lv, vec3(.33)); diffuseColor.rgb *= lv;')
      .replace('#include <roughnessmap_fragment>', 'float gn = texture2D(tN, vP.zx * .6 + vP.y * .31).x - .5; float roughnessFactor = clamp(roughness + gn * .5 - (gLum - .3) * .15, .18, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = texture2D(tN, vP.zx * .9 + vP.y * .3).xyz * 2. - 1.; normal = normalize(normal + normalMatrix * vec3(q.x, q.y * .4, q.y) * .05); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .22, .04) * uBurn * smoothstep(uL.x + .9, uL.x + .1, vP.z) * step(-1.5, vP.y) * .05;');
  };
  m.customProgramCacheKey = () => 'jet'; return m;
}
void clamp; void V;

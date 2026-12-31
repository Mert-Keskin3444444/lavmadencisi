import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function rng(s) { return (a = 1, b) => { s = s * 16807 % 2147483647; const r = s / 2147483647; return b === undefined ? r * a : a + r * (b - a); }; }
// lattice hash, remembered: building the terrain asks for the same few thousand values millions of times
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }, HN = 512, memo = new Float64Array(HN * HN).fill(-1);
const h2 = (x, y) => { const i = x + 256, j = y + 256; if (i < 0 || j < 0 || i >= HN || j >= HN) return hash(x, y); const k = j * HN + i, v = memo[k]; return v >= 0 ? v : (memo[k] = hash(x, y)); };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const fb = (x, y) => vn(x, y) * .55 + vn(x * 2.1, y * 2.1) * .3 + vn(x * 4.3, y * 4.3) * .15;

// Tileable RGBA noise: R voronoi edge distance, G cell id, B soft fbm, A fine fbm
export function noiseTexture(size = 512) {
  const d = new Uint8Array(size * size * 4), n = 7, r = rng(4711);
  const px = [], py = [], id = [];
  for (let i = 0; i < n * n; i++) { px.push(r(.08, .92)); py.push(r(.08, .92)); id.push(r()); }
  const grids = {}; const lat = (p) => grids[p] || (grids[p] = Float32Array.from({ length: p * p }, () => r()));
  const pn = (x, y, p) => { const g = lat(p); x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i0 = i % p, i1 = (i + 1) % p, j0 = (j % p) * p, j1 = ((j + 1) % p) * p; return (g[j0 + i0] * (1 - u) + g[j0 + i1] * u) * (1 - v) + (g[j1 + i0] * (1 - u) + g[j1 + i1] * u) * v; };
  for (let y = 0, o = 0; y < size; y++) for (let x = 0; x < size; x++, o += 4) {
    const u = x / size, v = y / size;
    const f1 = pn(u, v, 4) * .5 + pn(u, v, 9) * .3 + pn(u, v, 19) * .2, f2 = pn(u, v, 16) * .45 + pn(u, v, 37) * .33 + pn(u, v, 80) * .22;
    const wx = u * n + (pn(u, v, 11) - .5) * .7, wy = v * n + (pn(v, u, 11) - .5) * .7;
    const ci = Math.floor(wx), cj = Math.floor(wy); let a = 9, b = 9, c = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const k = ((cj + j + n) % n) * n + (ci + i + n) % n, dx = ci + i + px[k] - wx, dy = cj + j + py[k] - wy, q = Math.sqrt(dx * dx + dy * dy);
      if (q < a) { b = a; a = q; c = id[k]; } else if (q < b) b = q;
    }
    d[o] = clamp((b - a) * 1.15) * 255; d[o + 1] = c * 255; d[o + 2] = clamp((f1 - .5) * 1.7 + .5) * 255; d[o + 3] = clamp((f2 - .5) * 1.8 + .5) * 255;
  }
  const t = new T.DataTexture(d, size, size, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), c0 = new T.Color(), c1 = new T.Color();
// Collects coloured parts and bakes them into one geometry. Material spec: {c, g(bottom colour), r, m, e, id}
export class Build {
  constructor() { this.parts = []; this.M = [new T.Matrix4()]; }
  at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)); this.M.push(this.M[this.M.length - 1].clone().multiply(m)); return this; }
  end() { this.M.pop(); return this; }
  geo(g, s, x = 0, y = 0, z = 0, r, k) {
    if (s.flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    const n = g.attributes.position.count;
    if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new T.BufferAttribute(ix, 1)); }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.morphAttributes = {};
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]), 'YXZ')), k ? new T.Vector3(...k) : new T.Vector3(1, 1, 1));
    g.applyMatrix4(m.premultiply(this.M[this.M.length - 1]));
    const col = new Float32Array(n * 3), mat = new Float32Array(n * 4), p = g.attributes.position;
    c0.set(s.c); c1.set(s.g || s.c); let lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) { const y1 = p.getY(i); if (y1 < lo) lo = y1; if (y1 > hi) hi = y1; }
    for (let i = 0; i < n; i++) {
      const t = s.g ? (p.getY(i) - lo) / (hi - lo + 1e-6) : 1;
      col[i * 3] = lerp(c1.r, c0.r, t); col[i * 3 + 1] = lerp(c1.g, c0.g, t); col[i * 3 + 2] = lerp(c1.b, c0.b, t);
      mat[i * 4] = s.r ?? .6; mat[i * 4 + 1] = s.m ?? 0; mat[i * 4 + 2] = s.e ?? 0; mat[i * 4 + 3] = s.id ?? 0;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aMat', new T.BufferAttribute(mat, 4));
    this.parts.push(g); return this;
  }
  box(w, h, d, s, x, y, z, r, b = .06, seg = 1) { return this.geo(b ? new RoundedBoxGeometry(w, h, d, seg, Math.min(b, w / 2.1, h / 2.1, d / 2.1)) : new T.BoxGeometry(w, h, d), s, x, y, z, r); }
  cyl(a, b, h, seg, s, x, y, z, r, open = false) { return this.geo(new T.CylinderGeometry(a, b, h, seg, 1, open), s, x, y, z, r); }
  sph(a, s, x, y, z, k, w = 14, h = 10) { return this.geo(new T.SphereGeometry(a, w, h), s, x, y, z, null, k); }
  torus(a, t, s, x, y, z, r, ts = 8, rs = 28, arc = Math.PI * 2) { return this.geo(new T.TorusGeometry(a, t, ts, rs, arc), s, x, y, z, r); }
  beam(a, b, t, s, seg = 6) {
    V.set(...a); W.set(...b); const l = V.distanceTo(W); const g = new T.CylinderGeometry(t, t, l, seg, 1); Q.setFromUnitVectors(UP, W.clone().sub(V).normalize()); g.applyQuaternion(Q);
    return this.geo(g, s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  bar(a, b, w, h, s) { // square bar
    V.set(...a); W.set(...b); const l = V.distanceTo(W); const g = new T.BoxGeometry(w, l, h); Q.setFromUnitVectors(UP, W.clone().sub(V).normalize()); g.applyQuaternion(Q);
    return this.geo(g, s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  build() { const g = mergeGeometries(this.parts, false); g.computeBoundingSphere(); this.parts.length = 0; return g; }
}

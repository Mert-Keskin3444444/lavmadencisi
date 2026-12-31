import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ss, fb, rng, clamp, lerp } from './util.js';
import { U, MAP, litMaterial } from './lit.js';
import { POS } from '../config.js';
import { ST, OPEN } from './regions/stage.js';

export const FALLS = [{ x: -6.4, w: 2.5, z0: -31, z1: -8.0 }, { x: 4.4, w: 1.35, z0: -31, z1: -8.7 }, { x: -15.5, w: .8, z0: -24, z1: -3.2, side: true }];
export const fallX = (f, z) => f.side ? f.x - (z + 4) * .12 + (z > -8 ? (z + 8) * 1.15 : 0) + Math.sin(z * .5) * .3 : f.x + Math.sin(z * .42 + f.x) * .55;
export const CRYSTALS = [
  [-13.4, -4.4, 0, 1.55, 9], [-15.4, -13.6, 1, 1.7, 9], [-.9, -13.2, 0, 1.5, 9], [8.4, -12.4, 2, 1.3, 8], [13.6, -9.6, 1, 1.5, 8], [-14.4, 6.4, 2, 1.25, 9],
  [-18.6, -8.5, 1, 1.9, 9], [13.9, 7.6, 0, 1.05, 8], [18.8, -8, 0, 1.6, 7], [-1.8, -20.6, 1, 1.9, 8], [-11.8, 11.2, 1, .95, 7], [19.2, 4.4, 1, 1.35, 8], [-22, 2.5, 0, 1.7, 7], [10.8, -19, 0, 1.8, 8], [6.2, 11.8, 2, .75, 6],
];
const SUN = new T.Vector3(-13, 21, 9).normalize();
export { SUN };
const pad = (x, z, px, pz, r0, r1) => 1 - ss(r0, r1, Math.hypot(x - px, z - pz));

export function groundH(x, z) {
  const a = Math.atan2(z, x), r = Math.hypot(x, z) + .01;
  const q = Math.hypot(x, z * 1.12) + (fb(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) - .5) * 3.4;
  const back = ss(.78, -.5, z / r + x / r * .1);
  let y = -2.2 + ss(9.2, 10.3, q) * 3.05 + (fb(x * .5, z * .5) - .5) * .55;
  const rough = .7 + fb(x * .16 + 5, z * .16) * .75;
  let w = (ss(13.2, 15.4, q) * 4.6 + ss(17.2, 19.2, q) * 5 + ss(22, 26, q) * 6 + ss(28, 38, q) * 9) * rough;
  const st = 1.55, tq = Math.floor(w / st), tf = w / st - tq; w = lerp(w, (tq + ss(.25, .8, tf)) * st, .7); // rock terraces
  y += back * w + (fb(x * .9, z * .9) - .5) * ss(12.5, 17, q) * 2.2;
  y += (1 - back) * (ss(12.5, 16, Math.abs(x)) * 1.6 + ss(17, 26, q) * 3 - ss(11, 15, q) * .5);
  y = Math.max(y, lerp(-9, 1.0 + fb(x * .55, z * .55) * .75, ss(9.9, 10.5, q)));
  for (const f of FALLS) if (z < f.z1 + 2.5) { const d = (x - fallX(f, z)) / f.w, e = ss(f.z1 + 2.5, f.z1 - 1, z); y -= Math.exp(-d * d * 1.3) * 1.25 * e; y += Math.exp(-Math.pow((Math.abs(d) - 1.25) * 2.2, 2)) * .5 * e; if (z > f.z1 - 1.6) y = lerp(y, Math.min(y, -1), Math.exp(-d * d * 1.6) * e * .9); }
  y = lerp(y, 1.0 + (fb(x, z) - .5) * .2, pad(x, z, POS.mast.x, POS.mast.z, 1.5, 2.9));
  y = lerp(y, 1.85 + (fb(x, z) - .5) * .15, pad(x, z, 15, -1.7, 3, 5));
  y = lerp(y, 1.9, pad(x, z, -9.9, -10.4, 3, 4.6)); // ledge for the layer's landmark
  return y;
}

// Fast lookup grid
const GN = 260, GE = 52, grid = new Float32Array((GN + 1) * (GN + 1));
const gridH = (x, z) => { const u = clamp((x / GE + 1) * .5 * GN, 0, GN - .001), v = clamp((z / GE + 1) * .5 * GN, 0, GN - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * (GN + 1) + i; return (grid[o] * (1 - a) + grid[o + 1] * a) * (1 - b) + (grid[o + GN + 1] * (1 - a) + grid[o + GN + 2] * a) * b; };

const DIR = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4 + .2), Math.sin(i * Math.PI / 4 + .2)]);
function shade(x, y, z) {
  let oc = 0; for (const [dx, dz] of DIR) { let m = 0; for (const d of [.7, 1.6, 3.4, 7]) { const s = (gridH(x + dx * d, z + dz * d) - y) / d; if (s > m) m = s; } oc += m / Math.sqrt(1 + m * m); }
  const ao = 1 - oc / 8 * 1.15; let sh = 1; const l = Math.hypot(SUN.x, SUN.z);
  for (let d = 1; d < 18; d *= 1.45) { const g = gridH(x + SUN.x / l * d, z + SUN.z / l * d) - (y + SUN.y / l * d + .15); sh = Math.min(sh, 1 - ss(-.3, .5, g)); }
  return clamp(ao, .16, 1) * lerp(.5, 1, sh);
}
const lamps = [[14.2, 4.4, 1.2, 2.4], [8.3, 3, 7.4, 2], [5.5, 2.8, 2, 1.5], [10.6, 3, -1.4, 1.5]];
const fallPts = []; 
function glow(out, x, y, z) {
  out[0] = out[1] = out[2] = out[3] = 0;
  for (const c of CRYSTALS) { const dx = x - c[0], dz = z - c[1], dy = y - c[5]; const d = (dx * dx + dy * dy + dz * dz) / (5.2 * c[3] * c[3]); if (d < 8) out[c[2]] += .9 * Math.exp(-d * 1.05); }
  for (const f of fallPts) { const dx = x - f[0], dy = y - f[1], dz = z - f[2], d = (dx * dx + dy * dy + dz * dz) / (f[3] * f[3]); if (d < 9) out[3] = Math.max(out[3], Math.exp(-d) * .95); }
  for (const f of lamps) { const dx = x - f[0], dy = y - f[1], dz = z - f[2], d = (dx * dx + dy * dy + dz * dz) / (f[3] * f[3]); if (d < 6) out[3] += .55 * Math.exp(-d); }
}
// The big meshes take a few hundred ms to shape, so their builders are generators: run in one go while loading, or in small slices during play
const finish = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };
// per-triangle attributes: aRock (floor/cliff, strata, char, shade), aGlow (crystal A,B,C, fall)
function* dress(g, r, opt = {}) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, R = new Uint8Array(N * 4), G = new Uint8Array(N * 4), X = new Uint8Array(N * 4), gl = [0, 0, 0, 0];
  for (let i = 0; i < N; i += 3) {
    if (i % 36 === 0) yield;
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const ny = n.getY(i), up = ss(.42, .9, ny), j = r(.84, 1.16), f = fb(x * .35 + 20, z * .35);
    const bandY = y * .95 + fb(x * .2, z * .2 + 40) * 2.4, band = ss(.62, .8, Math.abs((bandY % 1.9) / 1.9 - .5) * 2);
    const strata = clamp((1 - up) * band * .75 * ss(1.4, 3, y) + up * ss(.52, .72, f) * .4), char = clamp(ss(.95, .15, y) * .9 + (opt.char || 0));
    for (let k = 0; k < 3; k++) {
      const o = (i + k) * 4, vx = p.getX(i + k), vy = p.getY(i + k), vz = p.getZ(i + k);
      const s = opt.lift ? shade(vx, vy + .1, vz) * lerp(.62, 1.1, ss(gridH(vx, vz) - .2, gridH(vx, vz) + 1.1, vy)) : shade(vx, vy, vz);
      glow(gl, vx, vy, vz);
      R[o] = up * 255; R[o + 1] = strata * 255; R[o + 2] = char * 255; R[o + 3] = clamp(s * j / 1.3) * 255;
      for (let q = 0; q < 4; q++) G[o + q] = clamp(gl[q]) * 255; X[o] = ss(.46, .6, fb(vx * .24 + 11, vz * .24 + 90)) * ss(.5, 1.1, vy) * 255; X[o + 1] = opt.root ? 235 + opt.root[i + 2] * 10 : clamp((y + 3) / 36) * 230; X[o + 2] = clamp(((opt.root ? opt.root[i] : x) + 48) / 96) * 255; X[o + 3] = clamp(((opt.root ? opt.root[i + 1] : z) + 58) / 90) * 255;
    }
  }
  g.setAttribute('aRock', new T.BufferAttribute(R, 4, true)); g.setAttribute('aGlow', new T.BufferAttribute(G, 4, true)); g.setAttribute('aOre', new T.BufferAttribute(X, 4, true)); g.deleteAttribute('uv'); return g;
}

function* terrainGeo(nx, nz) {
  const r = rng(77), pos = [], P = [], wx = (u) => 48 * (u * .52 + u * u * u * .48), H = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    if (i % 84 === 0) yield;
    const u = i / nx * 2 - 1, v = j / nz * 2 - 1, cell = 48 / nx; let x = wx(u) + r(-.42, .42) * cell * (.5 + u * u * 1.5), z = wx(v) * .86 - 4 + r(-.42, .42) * cell * (.5 + v * v * 1.5);
    P.push([x, groundH(x, z), z]);
  }
  const tri = (a, b, c) => { if (Math.max(a[1], b[1], c[1]) < -.75) return; if (a[2] > 27 && b[2] > 27) return; pos.push(...a, ...b, ...c); };
  yield;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i], d = P[(j + 1) * (nx + 1) + i + 1]; if ((i + j) & 1) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); } }
  yield; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); yield; g.computeVertexNormals(); yield; return yield* dress(g, r);
}

const free = (x, z, r) => Math.hypot(x - 8.4, z - 4.4) > 4.2 + r && Math.hypot(x - 14.9, z + 1.8) > 3.6 + r && Math.hypot(x - 10.6, z + 3.2) > 2.1 + r && Math.hypot(x + 9.9, z + 10.4) > 3.6 + r && Math.hypot(x + 6.9, z - 9.7) > 2.4 + r && Math.hypot(x - 3.3, z - 11.1) > 1.7 + r && FALLS.every((f) => z > f.z1 + 1 || Math.abs(x - fallX(f, z)) > f.w * .8 + r);
function* rocksGeo(k) {
  const r = rng(301), list = [], root = [], o = new T.Object3D(); o.rotation.order = 'YXZ'; let kind = 0; // root: foot of the rock and its kind (0 column, 1 boulder, 2 shore) for every triangle
  const put = (g, x, y, z, rx, ry, rz, sx, sy, sz) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); g.applyMatrix4(o.matrix); list.push(g); for (let i = 0; i < g.attributes.position.count; i += 3) root.push(x, z, kind); };
  const boulder = (x, z, s, y) => { const g = new T.IcosahedronGeometry(.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), m = .6 + .8 * fb(a * 3 + x, b * 3 + c * 3 + z); p.setXYZ(i, a * m, b * m, c * m); } put(g, x, (y ?? gridH(x, z)) + s * .12, z, r(6), r(6), r(6), s * r(.8, 1.35), s * r(.65, 1), s * r(.8, 1.3)); };
  const hex = (x, z, w, h, tilt = 0) => { // bevelled basalt column
    const y = gridH(x, z) - .6, a = r(6); const prof = [new T.Vector2(w, 0), new T.Vector2(w * .97, h - w * .28), new T.Vector2(w * .74, h), new T.Vector2(0, h + w * r(-.05, .12))];
    put(new T.LatheGeometry(prof, 6), x, y, z, tilt * r(-1, 1), a, tilt * r(-1, 1), 1, 1, 1);
  };
  const colony = (cx, cz, n, sp, hMax, w = .42) => { // columns packed on a hex lattice
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = cx + (i + (j & 1) * .5) * w * 1.76, z = cz + j * w * 1.53, d = Math.hypot(x - cx, (z - cz)) / sp; if (d > 1 || !free(x, z, .3)) continue; const h = .6 + hMax * Math.pow(1 - d, .7) * r(.55, 1.1); hex(x, z, w * r(.93, 1), h); }
  };
  yield; colony(-14.2, -9.6, 1, 1.9, 3.4); colony(-1.4, -10.6, 1, 2.2, 2.4); colony(1.4, -12.4, 1, 1.7, 3.6); colony(8.2, -8.6, 1, 1.7, 2.6); colony(-13.6, .8, 1, 1.8, 2.6); colony(14, -7.4, 1, 1.9, 3.2);
  yield; colony(-12.2, 7.9, 1, 1.5, 1.5, .38); colony(16.4, 5.8, 1, 1.9, 2.1); colony(-15.6, -6.6, 1, 2.2, 3.6, .5); colony(-3.4, -15.5, 1, 2.2, 3.2, .5); colony(18.8, -5.2, 1, 2.2, 4, .55); colony(11.8, -14.5, 1, 2.3, 3.2, .52); colony(-9.6, 12.2, 1, 1.5, 1.1, .36); colony(11.4, 11.2, 1, 1.7, 1.2, .38);
  kind = 1;
  for (let i = 0; i < 200 * k; i++) { if (i % 10 === 0) yield; const a = r(6.283), q = r(10.3, 23), x = Math.cos(a) * q, z = Math.sin(a) * q * .92, s = r() < .1 ? r(1., 1.6) : r(.25, .8); if (free(x, z, s * .5) && gridH(x, z) > .4) boulder(x, z, s); }
  kind = 2;
  for (let i = 0; i < 46; i++) { if (i % 10 === 0) yield; const a = r(6.283), x = Math.cos(a) * 9.75, z = Math.sin(a) * 8.75; if (free(x, z, .2)) boulder(x, z, r(.4, 1.15), Math.max(gridH(x, z), -.15)); } // shoreline
  yield; const g = mergeGeometries(list, false); yield; g.computeVertexNormals(); yield; return yield* dress(g, r, { lift: true, root });
}

function crystalGeo() {
  const r = rng(909), pos = [], ex = [], foot = [], o = new T.Object3D(), v = new T.Vector3();
  for (const [cx, cz, grp, k, n] of CRYSTALS) for (let i = 0; i < n; i++) {
    const main = i === 0, a = i * 2.4 + r(.6); let d = main ? 0 : r(.35, .95) * k * (cz < -11 ? .5 : .9); const gy = gridH(cx, cz); while (d > .3 && Math.abs(gridH(cx + Math.cos(a) * d, cz + Math.sin(a) * d) - gy) > .55 * k) d -= .12; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    const h = (main ? r(2.7, 3.1) : r(1.15, 2.15)) * k * .92, w = (main ? .42 : r(.2, .33)) * k, lean = main ? .08 : .14 + d / k * .34, id = r();
    o.position.set(x, Math.min(gridH(x, z), gy + .5) - .55, z); o.rotation.set(Math.sin(a) * lean, r(6), -Math.cos(a) * lean); o.updateMatrix();
    const ring = (y, q, tw = 0) => Array.from({ length: 6 }, (_, j) => { const b = (j + tw) * Math.PI / 3; const e = j % 2 ? 1 : .84; return [Math.cos(b) * q * e, y, Math.sin(b) * q * e]; });
    const A = ring(0, w * .72), B = ring(h * .3, w), Ct = ring(h * .74, w * .86), tip = [w * r(-.25, .25), h, w * r(-.25, .25)];
    const tri = (...t) => { for (const q of t) { v.set(...q).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); ex.push(q[1] / h, grp, id); foot.push(o.position.x, o.position.y, o.position.z); } };
    for (let j = 0; j < 6; j++) { const m = (j + 1) % 6; tri(A[j], B[j], B[m]); tri(A[j], B[m], A[m]); tri(B[j], Ct[j], Ct[m]); tri(B[j], Ct[m], B[m]); tri(Ct[j], tip, Ct[m]); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aCry', new T.Float32BufferAttribute(ex, 3)); g.setAttribute('aFoot', new T.Float32BufferAttribute(foot, 3)); g.computeVertexNormals(); return g;
}

export function fallGeo(f) {
  const n = 96, m = 10, pos = [], uv = [], ix = [], ys = []; let y = -.15, len = 0;
  for (let j = 0; j <= n; j++) { const z = lerp(f.z1 + .5, f.z0, j / n); let h = -9; for (const o of [-.22, 0, .22]) h = Math.max(h, groundH(fallX(f, z) + o * f.w, z)); y = Math.max(y, h + .32); ys.push(y); }
  for (let j = 0; j <= n; j++) {
    const z = lerp(f.z1 + .5, f.z0, j / n), x = fallX(f, z), dz = (f.z1 + .5 - f.z0) / n; if (j) len += Math.hypot(dz, ys[j] - ys[j - 1]);
    const steep = j < n ? clamp((ys[Math.min(n, j + 1)] - ys[j]) / dz / 3) : 0, w = f.w * (1 + .1 * Math.sin(z * .9)) * (1 - steep * .06);
    if (j === 0) ys[0] = Math.min(ys[1], .25) - .4;
    for (let i = 0; i <= m; i++) { const s = i / m * 2 - 1; pos.push(x + s * w * .95, ys[j] + .16 - s * s * s * s * .75 + (1 - s * s) * steep * .25, z + (1 - s * s) * steep * .5); uv.push(s, len); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

function lavaMap() { // R lava proximity, GB direction to the lake, A ground height
  const n = 192, m = new Float32Array(n * n), t = new Float32Array(n * n), d = new Uint8Array(n * n * 4), w = (i) => ((i + .5) / n - .5) * MAP;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = w(i), z = w(j); m[j * n + i] = ss(.25, -.25, gridH(x, z)) * (Math.hypot(x, z) < 13 ? 1 : 0); }
  const blur = (R) => { for (let pass = 0; pass < 2; pass++) for (const ax of [0, 1]) { for (let j = 0; j < n; j++) { let s = 0; const at = (i) => { i = clamp(i, 0, n - 1); return ax ? m[i * n + j] : m[j * n + i]; }; for (let i = -R; i <= R; i++) s += at(i); for (let i = 0; i < n; i++) { t[ax ? i * n + j : j * n + i] = s / (2 * R + 1); s += at(i + R + 1) - at(i - R); } } m.set(t); } };
  blur(5); const near = m.slice(); blur(12);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * n + i, gx = m[j * n + Math.min(n - 1, i + 1)] - m[j * n + Math.max(0, i - 1)], gz = m[Math.min(n - 1, j + 1) * n + i] - m[Math.max(0, j - 1) * n + i], l = Math.hypot(gx, gz) + 1e-5, k = Math.min(1, l / .02) / l;
    d[o * 4] = clamp(near[o] * .7 + m[o] * .45) * 255; d[o * 4 + 1] = (gx * k * .5 + .5) * 255; d[o * 4 + 2] = (gz * k * .5 + .5) * 255; d[o * 4 + 3] = clamp((gridH(w(i), w(j)) + 1.5) / 3) * 255;
  }
  const x = new T.DataTexture(d, n, n, T.RGBAFormat); x.magFilter = x.minFilter = T.LinearFilter; x.needsUpdate = true; return x;
}

export function createTerrain(scene) {
  for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) grid[j * (GN + 1) + i] = groundH((i / GN * 2 - 1) * GE, (j / GN * 2 - 1) * GE);
  for (const c of CRYSTALS) c[5] = gridH(c[0], c[1]) + 1;
  for (const f of FALLS) for (let z = f.z1; z > f.z0; z -= 1.2) fallPts.push([fallX(f, z), gridH(fallX(f, z), z) + .4, z, 1 + f.w * .8]);
  U.uLavaMap.value = lavaMap();
  const GONE = `{vec2 c0=aOre.zw*vec2(96.,90.)-vec2(48.,58.);float rk0=rnd2(aOre.zw),k0=openAt(c0,rk0),kd=(aOre.y*255.-235.)*.1;
if(kd>-.3){vec3 sc=uRockS;float keep=kd<.5?sc.x:kd<1.5?sc.y:sc.z;if(rk0>keep||(kd<1.5&&rimAt(c0)>.3))k0=1.;transformed.xz=mix(transformed.xz,c0,k0);transformed.y=mix(transformed.y,-4.,k0);}
else{transformed.y=rim(transformed);if(k0>0.){float q0=k0*k0;transformed=mix(transformed,vec3(c0.x,aOre.y*39.9-3.,c0.y),q0);transformed+=vec3(c0.x*.25,-9.,-7.)*q0*k0;}}}`;
  const FOOT = 'float kc=max(openAt(aFoot.xz,.5),1.-(aCry.y<.5?uCryS.x:aCry.y<1.5?uCryS.y:uCryS.z));transformed=mix(transformed,aFoot,kc);transformed.y+=rim(aFoot)-aFoot.y;';
  // the shadow pass has to drop the same rocks
  const cast = (vp, vm) => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, ST); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vm); }; m.customProgramCacheKey = () => vp; return m; };
  const rock = litMaterial(new T.MeshLambertMaterial({ color: '#fff' }), {
    key: 'rock', gain: 3.2, uniforms: ST,
    vp: OPEN + 'uniform vec3 uRockS,uCryS;uniform float uFallG;attribute vec4 aRock,aGlow,aOre;varying vec4 vRock,vGlow;varying float vOre;', vm: GONE + 'vRock=aRock;vGlow=aGlow;vGlow.xyz*=uCryS;vGlow.w*=mix(1.,uFallG,step(1.3,aOre.y*39.9-3.)*step(aOre.w*90.-58.,-6.));vOre=aOre.x;',
    fp: 'uniform sampler2D uNoise;uniform vec3 uRockA,uRockB,uRockC,uRockD,uCryA,uCryB,uCryC,uOre,uSheen;uniform vec4 uSurf;uniform float uBeat,uFlash;varying vec4 vRock,vGlow;varying float vOre;',
    fc: `vec4 nz=texture2D(uNoise,vLitP.xz*.075+vec2(vLitP.y*.05,vLitP.y*.06));
vec3 rk=mix(uRockB,uRockA,vRock.x);rk=mix(rk,uRockC,vRock.y);rk=mix(rk,uRockD,vRock.z);
diffuseColor.rgb=rk*(vRock.w*1.3)*(.8+.42*nz.b)*(.9+.2*nz.a);float ov=uSurf.w*vOre*(1.-smoothstep(.034,.06,nz.r+(1.-vOre)*.05));
if(uSurf.y>.01)diffuseColor.rgb*=1.+uSurf.y*vRock.x*(sin((vLitP.x*.8+vLitP.z*2.6)+nz.b*9.+sin(vLitP.x*.7)*1.3)*.13);diffuseColor.rgb=mix(diffuseColor.rgb,uOre*(.22+.62*vRock.w),ov);`,
    fe: `totalEmissiveRadiance+=diffuseColor.rgb*uLavaLight*(litF.r*litF.r*2.6+litF.r*.35)*exp(-max(vLitP.y-uLavaY,0.)*.55)*(.6+.4*litN.y);
vec3 rv=reflect(normalize(vLitP-cameraPosition),litN);float gl=max(dot(rv,vec3(${SUN.x.toFixed(3)},${SUN.y.toFixed(3)},${SUN.z.toFixed(3)})),0.);gl*=gl;gl*=gl;
totalEmissiveRadiance+=uSheen*(gl*gl*.9+gl*.25)*vRock.w+uOre*ov*(.22+gl*1.4+.25*smoothstep(.8,1.,sin(uTime*.8+vLitP.x*1.1+vLitP.z*.7)))*(.35+.65*vRock.w);
vec3 cg=(uCryA*vGlow.x+uCryB*vGlow.y+uCryC*vGlow.z);float pu=.92+.08*sin(uTime*1.3+vLitP.x*.4);
totalEmissiveRadiance+=(diffuseColor.rgb*1.7+.03)*cg*pu*vRock.w;
totalEmissiveRadiance+=(diffuseColor.rgb*2.6+.02)*uLavaLight*vGlow.w*vRock.w;
float ck=1.-smoothstep(.0,.075,nz.r);float cm=smoothstep(.22,.75,litF.r)*smoothstep(.35,.7,nz.b+uAnger*.35)*exp(-max(vLitP.y-uLavaY,0.)*.5);
totalEmissiveRadiance+=uLavaLight*ck*cm*(.35+uAnger*2.2)*(.75+.25*sin(uTime*1.7+nz.b*9.));
if(uSurf.x>.01){float ca=min(texture2D(uNoise,vLitP.xz*.062+vec2(uTime*.011,uTime*.007)+nz.ba*.03).r,texture2D(uNoise,vLitP.xz*.062+vec2(.4-uTime*.009,uTime*.012)).r);ca=1.-smoothstep(0.,.3,ca);totalEmissiveRadiance+=uCryA*ca*ca*uSurf.x*(.25+.75*max(litN.y,0.))*(.35+.65*vRock.w);}
if(uSurf.z>.01){vec2 gp=vLitP.xz*7.+vLitP.y*3.,gi=floor(gp);float gh=fract(sin(dot(gi,vec2(127.1,311.7)))*43758.5453);float gs=smoothstep(.25,.05,length(gp-gi-.5));totalEmissiveRadiance+=uSurf.z*gs*step(.93,gh)*pow(.5+.5*sin(uTime*1.6+gh*900.+cameraPosition.x*2.),10.)*vRock.w*2.5;}
totalEmissiveRadiance+=diffuseColor.rgb*(uCryC*uBeat*1.5+vec3(.75,.85,1.)*uFlash*1.6)*vRock.w;`,
  });
  const land = new T.Mesh(new T.BufferGeometry(), rock); land.receiveShadow = true; land.renderOrder = 4; land.matrixAutoUpdate = false; scene.add(land);
  const rocks = new T.Mesh(new T.BufferGeometry(), rock); rocks.receiveShadow = rocks.castShadow = true; rocks.customDepthMaterial = cast(OPEN + 'uniform vec3 uRockS;attribute vec4 aOre;', GONE); rocks.renderOrder = 3; rocks.matrixAutoUpdate = false; scene.add(rocks);
  const cry = new T.Mesh(crystalGeo(), litMaterial(new T.MeshStandardMaterial({ roughness: .14, metalness: 0, envMapIntensity: 1.6 }), {
    key: 'cry', gain: .5, uniforms: ST, vp: OPEN + 'uniform vec3 uCryS;attribute vec3 aCry,aFoot;varying vec3 vCry;', vm: FOOT + 'vCry=aCry;',
    fp: 'uniform vec3 uCryA,uCryB,uCryC;varying vec3 vCry;',
    fc: `vec3 cc=vCry.y<.5?uCryA:(vCry.y<1.5?uCryB:uCryC);diffuseColor.rgb=cc*mix(.12,.6,vCry.x);`,
    fe: `vec3 cv=normalize(cameraPosition-vLitP);float nv=abs(dot(litN,cv));float fr=pow(1.-nv,2.5);
float fac=fract(sin(dot(floor(litN*6.),vec3(12.9,78.2,37.7)))*4375.5);
float core=pow(nv,3.)*smoothstep(1.05,.05,vCry.x);float pu=.9+.16*sin(uTime*1.2+vCry.z*9.);
float vein=smoothstep(.75,1.,sin(vCry.x*9.+fac*7.+dot(cv,litN)*5.)*.5+.5);
totalEmissiveRadiance+=cc*cc*(.05+core*.75+fr*.7+fac*fac*.75+vein*.25)*pu*mix(.35,1.05,smoothstep(0.,.5,vCry.x))+mix(cc,vec3(1.),.4)*(fr*.3+smoothstep(.9,1.,vCry.x)*.4);`,
  })); cry.castShadow = true; cry.customDepthMaterial = cast(OPEN + 'uniform vec3 uCryS;attribute vec3 aCry,aFoot;', FOOT); cry.matrixAutoUpdate = false; scene.add(cry);
  const lod = {}, lodOf = (q) => (q === 'low' && !lod[1] ? 0 : 1); // dropping to low mid-game keeps the built mesh: no rebuild hitch
  function* build(q) { const L = lodOf(q); if (lod[L]) return; const g = [yield* (L ? terrainGeo(168, 150) : terrainGeo(112, 100)), yield* rocksGeo(L ? 1 : .55)]; lod[L] ||= g; }
  return {
    heightAt: groundH, gridH, land, rocks, cry, build, built: (q) => !!lod[lodOf(q)],
    setQuality(q) {
      finish(build(q)); const L = lodOf(q);
      land.geometry = lod[L][0]; rocks.geometry = lod[L][1];
    },
  };
}

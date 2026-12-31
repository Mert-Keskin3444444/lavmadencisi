import * as T from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { rng, vn, ss, clamp, lerp } from '../util.js';

// Sculpting kit of the guardians. Every guardian is ONE skinned mesh: parts are placed in rest pose, each one hangs on a bone (or on a chain of bones, for necks and tentacles).
export const TAU = Math.PI * 2, HALF = Math.PI / 2;
// light channels: a part with id n glows with uK[n], so eyes, heart, mouth and hands are played by numbers
export const ID = { on: 0, eye: 1, heart: 2, mouth: 3, hand: 4, a: 5, b: 6, flame: 7, stars: 8, crystal: 9, pulse: 10 };
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), c0 = new T.Color(), c1 = new T.Color(), ONE = new T.Vector3(1, 1, 1);

export function convex(pts) {
  const h = new ConvexHull().setFromPoints(pts.map((p) => (p.isVector3 ? p : new T.Vector3(...p)))), pos = [];
  for (const f of h.faces) { let e = f.edge; const a = e.head().point; e = e.next; let b = e.head().point; e = e.next; while (e !== f.edge) { const c = e.head().point; pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); b = c; e = e.next; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
}
export const loop = (n, r, y, o = 0, kz = 1) => Array.from({ length: n }, (_, i) => [Math.cos((i + o) / n * TAU) * r, y, Math.sin((i + o) / n * TAU) * r * kz]);
// pointed crystal standing on y = 0
export const gem = (r, h, n = 6, sh = .68) => convex([...loop(n, r * .72, 0), ...loop(n, r, h * .22, .12), ...loop(n, r * .74, h * sh, .12), [r * .12, h, r * .06]]);
export const cham = (w, h, d, b = .12) => { const p = [], x = w / 2, y = h / 2, z = d / 2; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) p.push([i * (x - b), j * (y - b), k * z], [i * (x - b), j * y, k * (z - b)], [i * x, j * (y - b), k * (z - b)]); return convex(p); };
// flat outline [[x, y], …] with thickness and a soft edge, facing +z
export const slab = (pts, d = .2, bevel = .05, seg = 1) => { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; };
export const lathe = (p, n = 16, a = 0, w = TAU) => new T.LatheGeometry(p.map((q) => new T.Vector2(q[0], q[1])), n, a, w);

export class Sculpt {
  constructor(seed = 1) { this.parts = []; this.veils = []; this.M = [new T.Matrix4()]; this.bones = []; this.idx = {}; this.cur = 0; this.soft = null; this.r = rng(seed); this.seed = seed; this.spots = []; this.pts = {}; this.dark = 1; }
  // ---------- bones: rest position in model space ----------
  bone(name, parent, x, y, z) { this.idx[name] = this.bones.length; this.bones.push({ name, p: parent == null ? -1 : this.idx[parent], x, y, z }); return this; }
  chain(name, parent, pts) { pts.forEach((p, i) => this.bone(name + i, i ? name + (i - 1) : parent, ...p)); return pts.map((_, i) => name + i); }
  on(name) { this.cur = this.idx[name]; this.soft = null; if (this.cur === undefined) throw new Error('bone ' + name); return this; }
  // weight between two bones for what follows: f(x, y, z) => 0..1 share of the second
  blend(a, b, f) { const i = this.idx[a], j = this.idx[b]; this.soft = (x, y, z, o) => { o[0] = i; o[1] = j; o[2] = clamp(f(x, y, z)); }; return this; }
  at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { this.M.push(this.M[this.M.length - 1].clone().multiply(new T.Matrix4().compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), B.set(s, s, s)))); return this; }
  end() { this.M.pop(); return this; }
  // sprite that glows at a point of a bone: channel, size, colour, kind (0 soft, 1 star)
  spot(bone, x, y, z, size, c, ch = 0, kind = 0) { this.spots.push({ b: this.idx[bone], x, y, z, size, c: new T.Color(c), ch, kind }); return this; }
  pt(name, bone, x, y, z) { this.pts[name] = { b: this.idx[bone], x, y, z }; return this; }

  bake(g, s, x, y, z, r, k, list) {
    if (typeof g === 'function') g = g(); if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, m = new T.Matrix4().compose(A.set(x, y, z), Q.setFromEuler(r ? E.set(r[0], r[1], r[2], 'YXZ') : E.set(0, 0, 0)), k ? B.set(k[0], k[1], k[2]) : B.copy(ONE)).premultiply(this.M[this.M.length - 1]);
    if (s.smooth && !g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(m); const flip = m.determinant() < 0; if (!s.smooth || !g.attributes.normal) g.computeVertexNormals();
    const o = { n, pos: p.array, nor: g.attributes.normal.array, uv: g.attributes.uv?.array, col: new Float32Array(n * 3), s, si: new Uint8Array(n * 2), sw: new Float32Array(n) }, P = o.pos, w = [0, 0, 0], ti = g.attributes.tint?.array;
    if (flip) { const sw3 = (a, i, j) => { for (let q = 0; q < 3; q++) { const t = a[i * 3 + q]; a[i * 3 + q] = a[j * 3 + q]; a[j * 3 + q] = t; } }; for (let i = 0; i < n; i += 3) { sw3(P, i + 1, i + 2); sw3(o.nor, i + 1, i + 2); if (o.uv) for (let q = 0; q < 2; q++) { const t = o.uv[(i + 1) * 2 + q]; o.uv[(i + 1) * 2 + q] = o.uv[(i + 2) * 2 + q]; o.uv[(i + 2) * 2 + q] = t; } if (ti) { const t = ti[i + 1]; ti[i + 1] = ti[i + 2]; ti[i + 2] = t; } } if (!s.smooth) for (let i = 0; i < n * 3; i++) o.nor[i] *= -1; }
    c0.set(s.c); c1.set(s.g || s.c); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const v = P[i * 3 + 1]; if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < n; i++) {
      const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], t = ti ? ti[i] : s.g ? (Y - lo) / (hi - lo + 1e-6) : 1; o.col[i * 3] = lerp(c1.r, c0.r, t); o.col[i * 3 + 1] = lerp(c1.g, c0.g, t); o.col[i * 3 + 2] = lerp(c1.b, c0.b, t);
      if (this.soft) { this.soft(X, Y, Z, w); o.si[i * 2] = w[0]; o.si[i * 2 + 1] = w[1]; o.sw[i] = w[2]; } else o.si[i * 2] = o.si[i * 2 + 1] = this.cur;
    }
    if (g.userData.w) for (let i = 0; i < n; i++) { o.si[i * 2] = g.attributes.bi.array[i * 2]; o.si[i * 2 + 1] = g.attributes.bi.array[i * 2 + 1]; o.sw[i] = g.attributes.bw.array[i]; }
    list.push(o); return this;
  }
  // g is a shape or a function that makes it: the functions wait until the part is baked, so a body can grow over many frames
  // spec: c top colour, g bottom colour, r rough, m metal, e glow, id channel, v veins 0..1, smooth, j jitter of the facets
  geo(g, s, x = 0, y = 0, z = 0, r, k) { return this.bake(g, s, x, y, z, r, k, this.parts); }
  // see-through parts: kind 0 membrane, 1 swirling disc, 2 flame, 3 force field, 4 beam; a = opacity
  veil(g, s, x = 0, y = 0, z = 0, r, k) { return this.bake(g, { smooth: true, ...s }, x, y, z, r, k, this.veils); }

  // ---------- shapes ----------
  box(w, h, d, s, x, y, z, r, b = .1) { return this.geo(() => b ? cham(w, h, d, Math.min(b, w / 2.2, h / 2.2, d / 2.2)) : new T.BoxGeometry(w, h, d), s, x, y, z, r); }
  cyl(a, b, h, n, s, x, y, z, r, k) { return this.geo(() => new T.CylinderGeometry(a, b, h, n, 1), { smooth: s.smooth, ...s }, x, y, z, r, k); }
  cone(a, h, n, s, x, y, z, r, k) { return this.geo(() => new T.ConeGeometry(a, h, n, 1).translate(0, h / 2, 0), s, x, y, z, r, k); }
  sph(a, s, x, y, z, k, w = 12, h = 8, r) { return this.geo(() => new T.SphereGeometry(a, w, h), s, x, y, z, r, k); }
  ico(a, d, s, x, y, z, k, r) { return this.geo(() => new T.IcosahedronGeometry(a, d), s, x, y, z, r, k); }
  torus(a, t, s, x, y, z, r, ts = 6, rs = 24, arc = TAU, k) { return this.geo(() => new T.TorusGeometry(a, t, ts, rs, arc), s, x, y, z, r, k); }
  gem(r, h, s, x, y, z, rot, n = 6, k) { return this.geo(() => gem(r, h, n), s, x, y, z, rot, k); }
  slab(pts, s, x, y, z, r, d = .2, bevel = .05, k) { return this.geo(() => slab(pts, d, bevel), s, x, y, z, r, k); }
  // boulder: a ball cut by random planes, crisp facets with small ones between them
  rock(R, s, x, y, z, k, r, d = 2, cuts = 9, deep = .24) {
    const q = this.r, pl = []; for (let i = 0; i < cuts; i++) { N.set(q(-1, 1), q(-1, 1), q(-1, 1)).normalize(); pl.push([N.x, N.y, N.z, R * (1 - q(deep * .4, deep))]); }
    const o = q(50), cut = () => { const g = new T.IcosahedronGeometry(R, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); A.multiplyScalar(1 + (vn(A.x / R * 1.6 + 9 + o, A.y / R * 1.6 + A.z / R * 1.3 + 9) - .5) * .2); for (const c of pl) { const e = A.x * c[0] + A.y * c[1] + A.z * c[2] - c[3]; if (e > 0) { A.x -= c[0] * e; A.y -= c[1] * e; A.z -= c[2] * e; } } p.setXYZ(i, A.x, A.y, A.z); } return g; };
    return this.geo(cut, s, x, y, z, r, k);
  }
  bar(a, b, w, h, s, seg = 4) { A.set(...a); B.set(...b); const l = A.distanceTo(B), g = seg === 4 ? new T.BoxGeometry(w, l, h) : new T.CylinderGeometry(h, w, l, seg, 1); Q.setFromUnitVectors(N.set(0, 1, 0), C.copy(B).sub(A).normalize()); g.applyQuaternion(Q); return this.geo(g, s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
  // tube along points that hangs on a chain of bones (one bone per point); rad(u) radius, o: n sides, per rings per point, up direction of its back, flat [width, height], deco(u, p, up, side, dir, radius)
  limb(pts, bones, rad, s, o = {}) {
    const n = o.n || 8, per = o.per || 3, K = pts.length, R = (K - 1) * per, cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), up = new T.Vector3(...(o.up || [0, 0, 1])), fx = o.flat?.[0] || 1, fy = o.flat?.[1] || 1, ids = bones.map((b) => this.idx[b]), q = this.r, jit = o.jit ?? .05;
    const ring = [], tang = new T.Vector3(), nn = new T.Vector3(), bb = new T.Vector3(), fr = [];
    const wt = (u) => { const f = clamp(u * (K - 1) - .5, 0, ids.length - 1), i = Math.min(ids.length - 1, Math.floor(f)), j = Math.min(ids.length - 1, i + 1); return [ids[i], ids[j], ss(0, 1, f - i)]; };
    const dent = Array.from({ length: (R + 1) * n }, () => 1 + q(-jit, jit)); for (let i = 0; i <= R; i++) fr.push(wt(i / R));
    const skin = () => { for (let i = 0; i <= R; i++) {
      const u = i / R, p = cv.getPoint(u); cv.getTangent(u, tang); nn.copy(up).addScaledVector(tang, -up.dot(tang)); if (nn.lengthSq() < 1e-4) nn.set(1, 0, 0); nn.normalize(); bb.crossVectors(tang, nn); const rr = rad(u), row = [];
      for (let k = 0; k <= n; k++) { const a = (k % n) / n * TAU + (o.tw || 0) * i, c = Math.cos(a), e = Math.sin(a), j = dent[i * n + k % n], l = rr * j; row.push({ x: p.x + nn.x * c * l * fy + bb.x * e * l * fx, y: p.y + nn.y * c * l * fy + bb.y * e * l * fx, z: p.z + nn.z * c * l * fy + bb.z * e * l * fx, t: o.tint ? o.tint(u, c, e) : .5 + .5 * c, uv: [k / n, u] }); }
      ring.push(row);
    }
    const P = [], TI = [], W = [], BI = [], BW = [], put = (v, f) => { P.push(v.x, v.y, v.z); TI.push(v.t); BI.push(f[0], f[1]); BW.push(f[2]); };
    for (let i = 0; i < R; i++) for (let k = 0; k < n; k++) { const a = ring[i][k], b = ring[i][k + 1], c = ring[i + 1][k], d = ring[i + 1][k + 1], f = fr[i], h = fr[i + 1]; if ((i + k) & 1) { put(a, f); put(b, f); put(c, h); put(b, f); put(d, h); put(c, h); } else { put(a, f); put(b, f); put(d, h); put(a, f); put(d, h); put(c, h); } }
    const cap = (row, f, rev) => { const m = { x: 0, y: 0, z: 0, t: row[0].t }; for (let k = 0; k < n; k++) { m.x += row[k].x / n; m.y += row[k].y / n; m.z += row[k].z / n; } for (let k = 0; k < n; k++) { if (rev) { put(row[k + 1], f); put(row[k], f); } else { put(row[k], f); put(row[k + 1], f); } put(m, f); } };
    cap(ring[0], fr[0], true); cap(ring[R], fr[R], false);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(TI, 1)); g.setAttribute('bi', new T.Float32BufferAttribute(BI, 2)); g.setAttribute('bw', new T.Float32BufferAttribute(BW, 1)); g.userData.w = true;
    if (s.smooth) smoothNormals(g); return g; };
    this.geo(skin, s);
    if (o.deco) { const keep = this.soft; for (let i = 0; i <= R; i++) { const u = i / R, p = cv.getPoint(u); cv.getTangent(u, tang); nn.copy(up).addScaledVector(tang, -up.dot(tang)).normalize(); bb.crossVectors(tang, nn); const w = fr[i]; this.soft = (x, y, z, out) => { out[0] = w[0]; out[1] = w[1]; out[2] = w[2]; }; o.deco(u, p, nn, bb, tang, rad(u), i); } this.soft = keep; }
    return this;
  }
  // puts a shape that stands on y = 0 so that it points along `dir` with its front toward `front`
  stick(g, s, p, dir, k, front) { const y = B.copy(dir).normalize(), z = C.copy(front || (Math.abs(y.z) > .9 ? N.set(1, 0, 0) : N.set(0, 0, 1))); const m = new T.Matrix4(), zz = z.clone().addScaledVector(y, -z.dot(y)).normalize(), xx = new T.Vector3().crossVectors(y, zz); m.makeBasis(xx, y.clone(), zz); if (k) m.multiply(new T.Matrix4().makeScale(k[0], k[1], k[2])); g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); return this.geo(g, s, p.x, p.y, p.z); }

  // ---------- packing ----------
  // every triangle joins the nearest of `cells` seeds: these are the pieces the body breaks into
  build(cells) { const it = this.pack(cells); let s; do s = it.next(); while (!s.done); return s.value; }
  // the same in small steps, for building during play
  *pack(cells = 84) {
    const parts = this.parts; let n = 0; for (const p of parts) n += p.n; const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ch = new Int16Array(n * 4), F = n / 3, cen = new Float32Array(F * 3), r = rng(this.seed * 7 + 3);
    let o = 0; for (const p of parts) { pos.set(p.pos, o * 3); o += p.n; } yield; for (let f = 0; f < F; f++) for (let q = 0; q < 3; q++) cen[f * 3 + q] = (pos[f * 9 + q] + pos[f * 9 + 3 + q] + pos[f * 9 + 6 + q]) / 3;
    // occupancy grid for contact shadows between the parts
    const GX = 40, GY = 32, GZ = 32, S = .42, grid = new Uint8Array(GX * GY * GZ), cell = (x, y, z) => { const i = Math.floor(x / S + GX / 2), j = Math.floor((y + 1) / S), k = Math.floor(z / S + GZ / 2); return i < 0 || j < 0 || k < 0 || i >= GX || j >= GY || k >= GZ ? -1 : (k * GY + j) * GX + i; };
    for (let f = 0; f < F; f++) { const i = cell(cen[f * 3], cen[f * 3 + 1], cen[f * 3 + 2]); if (i >= 0 && grid[i] < 255) grid[i]++; }
    const solid = (x, y, z) => { const i = cell(x, y, z); return i >= 0 && grid[i] > 0 ? 1 : 0; };
    yield; const sd = []; for (let k = 0; k < cells; k++) { let bi = 0, bd = -1; for (let t = 0; t < 6; t++) { const f = Math.floor(r() * F), x = cen[f * 3], y = cen[f * 3 + 1], z = cen[f * 3 + 2]; let d = 1e9; for (const q of sd) d = Math.min(d, (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2); if (d > bd) { bd = d; bi = f; } } sd.push([cen[bi * 3], cen[bi * 3 + 1], cen[bi * 3 + 2], 0, 0, 0, 0, r()]); }
    const own = new Uint8Array(F); for (let f = 0; f < F; f++) { if (f % 400 === 0) yield; let bd = 1e9, b = 0; for (let k = 0; k < cells; k++) { const q = sd[k], d = (q[0] - cen[f * 3]) ** 2 + (q[1] - cen[f * 3 + 1]) ** 2 + (q[2] - cen[f * 3 + 2]) ** 2; if (d < bd) { bd = d; b = k; } } own[f] = b; const q = sd[b]; q[3] += cen[f * 3]; q[4] += cen[f * 3 + 1]; q[5] += cen[f * 3 + 2]; q[6]++; }
    o = 0; let hot = 0;
    for (const p of parts) {
      const s = p.s, e = s.e ?? 0, jit = s.j ?? .07; if (e > hot) hot = e;
      for (let i = 0; i < p.n; i += 3) {
        const f = (o + i) / 3; if (f % 120 === 0) yield; const x = cen[f * 3], y = cen[f * 3 + 1], z = cen[f * 3 + 2]; let nx = 0, ny = 0, nz = 0; for (let q = 0; q < 3; q++) { nx += p.nor[(i + q) * 3]; ny += p.nor[(i + q) * 3 + 1]; nz += p.nor[(i + q) * 3 + 2]; } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        let ao = 0; if (s.ao !== 0 && !(e > .8)) { for (const [d, w] of [[.62, .34], [1.05, .3], [1.7, .22]]) { ao += w * solid(x + nx * d, y + ny * d, z + nz * d); ao += w * .4 * (solid(x + nx * d + ny * d * .5, y + ny * d + nz * d * .5, z + nz * d + nx * d * .5) + solid(x + nx * d - ny * d * .5, y + ny * d - nz * d * .5, z + nz * d - nx * d * .5)); } ao = Math.min(ao, 1.2) * .52 * (s.ao ?? 1); }
        const k = (1 - ao) * (1 + (r() - .5) * 2 * jit), q = sd[own[f]], m = q[6] || 1;
        for (let v = 0; v < 3; v++) {
          const a = i + v, t = o + a; for (let w = 0; w < 3; w++) { nor[t * 4 + w] = clamp(p.nor[a * 3 + w], -1, 1) * 127; col[t * 4 + w] = Math.sqrt(clamp(p.col[a * 3 + w] * k)) * 255; ch[t * 4 + w] = q[3 + w] / m / 16 * 32767; }
          col[t * 4 + 3] = clamp(s.v || 0) * 255; mat[t * 4] = (s.r ?? .7) * 255; mat[t * 4 + 1] = (s.m ?? 0) * 255; mat[t * 4 + 2] = clamp(e / 6) * 255; mat[t * 4 + 3] = (s.id || 0) * 15; ch[t * 4 + 3] = q[7] * 32767; const w1 = Math.round(p.sw[a] * 255); si[t * 4] = p.si[a * 2]; si[t * 4 + 1] = p.si[a * 2 + 1]; sw[t * 4] = 255 - w1; sw[t * 4 + 1] = w1;
        }
      }
      o += p.n;
    }
    const g = new T.BufferGeometry(), set = (g, k, a, i, nrm) => g.setAttribute(k, new T.BufferAttribute(a, i, nrm)); set(g, 'position', pos, 3); set(g, 'normal', nor, 4, true); set(g, 'aCol', col, 4, true); set(g, 'aMat', mat, 4, true); set(g, 'skinIndex', si, 4); set(g, 'skinWeight', sw, 4, true); set(g, 'aCh', ch, 4, true); g.boundingSphere = new T.Sphere(new T.Vector3(0, 4, 0), 14);
    yield; let vg = null; if (this.veils.length) {
      n = 0; for (const p of this.veils) n += p.n; const P = new Float32Array(n * 3), N4 = new Int8Array(n * 4), C4 = new Uint8Array(n * 4), V4 = new Float32Array(n * 3), I4 = new Uint8Array(n * 4), W4 = new Uint8Array(n * 4); o = 0;
      for (const p of this.veils) { for (let i = 0; i < p.n; i++) { const t = o + i; for (let w = 0; w < 3; w++) { P[t * 3 + w] = p.pos[i * 3 + w]; N4[t * 4 + w] = clamp(p.nor[i * 3 + w], -1, 1) * 127; C4[t * 4 + w] = Math.sqrt(clamp(p.col[i * 3 + w])) * 255; } C4[t * 4 + 3] = clamp(p.s.a ?? .5) * 255; V4[t * 3] = p.uv ? p.uv[i * 2] : 0; V4[t * 3 + 1] = p.uv ? p.uv[i * 2 + 1] : 0; V4[t * 3 + 2] = (p.s.kind || 0) + (p.s.k ?? 0) * .1; const w1 = Math.round(p.sw[i] * 255); I4[t * 4] = p.si[i * 2]; I4[t * 4 + 1] = p.si[i * 2 + 1]; W4[t * 4] = 255 - w1; W4[t * 4 + 1] = w1; } o += p.n; }
      vg = new T.BufferGeometry(); set(vg, 'position', P, 3); set(vg, 'normal', N4, 4, true); set(vg, 'aCol', C4, 4, true); set(vg, 'aV', V4, 3); set(vg, 'skinIndex', I4, 4); set(vg, 'skinWeight', W4, 4, true); vg.boundingSphere = g.boundingSphere;
    }
    this.parts = this.veils = null; return { body: g, veil: vg, bones: this.bones, idx: this.idx, spots: this.spots, pts: this.pts, tris: F };
  }
}
// shared normals for shapes that come without an index
function smoothNormals(g) {
  g.computeVertexNormals(); const p = g.attributes.position.array, n = g.attributes.normal.array, m = new Map(), key = (i) => `${Math.round(p[i] * 500)},${Math.round(p[i + 1] * 500)},${Math.round(p[i + 2] * 500)}`;
  for (let i = 0; i < p.length; i += 3) { const k = key(i), v = m.get(k) || [0, 0, 0]; v[0] += n[i]; v[1] += n[i + 1]; v[2] += n[i + 2]; m.set(k, v); } for (let i = 0; i < p.length; i += 3) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n[i] = v[0] / l; n[i + 1] = v[1] / l; n[i + 2] = v[2] / l; }
}

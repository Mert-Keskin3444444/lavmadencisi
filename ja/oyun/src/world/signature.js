import * as T from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { Build, rng } from './util.js';
import { U, propMaterial } from './lit.js';
import { DK, IR } from './palette.js';
import { lookOf } from '../config.js';
import { placeOf } from './themes.js';
import { ALONE } from './regions/looks.js';

// One landmark per layer plus matching foreground dressing: a single merged mesh each, only the current one is drawn.
// ids: 1 spins on y and bobs, 2 turns like a wheel, 3 heartbeat, 4 eyes (wake with anger), 5 pulsing light, 6 portal swirl, 7 floats
export const ALTAR = { x: -10.2, z: -10.4, r: 3.1 };
const YAW = .36, NOOK = { x: -6.9, z: 9.7 }, SPOT = { x: 3.3, z: 11.1 };
const PIV = [[0, 0, 0], [0, 4.35, .1], [0, 4.7, 0], [0, 3.35, 0], [0, 3.75, 0], [0, 0, 0], [0, 3.9, 0], [0, 5.1, 0], [0, 4.3, 0], [0, 4.2, 0]];

function convex(pts) {
  const h = new ConvexHull().setFromPoints(pts), pos = [];
  for (const f of h.faces) { let e = f.edge; const a = e.head().point; e = e.next; let b = e.head().point; e = e.next; while (e !== f.edge) { const c = e.head().point; pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); b = c; e = e.next; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const ring = (n, r, y, o = 0) => Array.from({ length: n }, (_, i) => new T.Vector3(Math.cos((i + o) / n * Math.PI * 2) * r, y, Math.sin((i + o) / n * Math.PI * 2) * r));
const brilliant = (k) => convex([...ring(8, 1.25 * k, .95 * k), ...ring(8, 1.9 * k, .62 * k, .5), ...ring(16, 2.2 * k, .15 * k), ...ring(8, 1.35 * k, -.85 * k, .5), new T.Vector3(0, -2.05 * k, 0)]);
const spike = (r, h, n = 6) => { const p = [...ring(n, r * .8, 0), ...ring(n, r, h * .3, .1), ...ring(n, r * .7, h * .74, .1), new T.Vector3(r * .2, h, r * .1)]; return convex(p); };
const tube = (pts, r, seg = 18, rs = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, rs);
const taper = (g, seg, rs, f) => { const p = g.attributes.position, c = new T.Vector3(), v = new T.Vector3(); for (let i = 0; i <= seg; i++) { c.set(0, 0, 0); for (let j = 0; j < rs; j++) c.add(v.fromBufferAttribute(p, i * (rs + 1) + j)); c.divideScalar(rs); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(f(i / seg)).add(c); p.setXYZ(k, v.x, v.y, v.z); } } return g; };
const cog = (b, R, w, n, s, s2, x, y, z, r, id = 0) => {
  b.at(x, y, z, r[1], 1, r[0], r[2]); const S = { ...s, id }, S2 = { ...s2, id };
  b.geo(new T.TorusGeometry(R * .84, R * .15, 4, n * 2), S, 0, 0, 0, null, [1, 1, w / (R * .2)]); b.cyl(R * .26, R * .26, w * 1.5, 10, S2, 0, 0, 0, [Math.PI / 2, 0, 0]);
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; b.box(R * .24, R * .3, w * 1.05, S, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 0, [0, 0, a - Math.PI / 2], 0); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.bar([Math.cos(a) * R * .2, Math.sin(a) * R * .2, 0], [Math.cos(a) * R * .8, Math.sin(a) * R * .8, 0], R * .15, w * .7, S2); } b.end();
};

const D = [];
// 0: a sleeping copper giant, green with age, its eyes light up when the volcano gets angry
D[0] = (b, at, r) => {
  const CU = { c: '#f08a4c', g: '#a8481e', r: .38, m: .35 }, PAT = { c: '#4fe0bd', g: '#d8743c', r: .5, m: .2 }, PA2 = { c: '#2fb798', g: '#1d7f74', r: .55, m: .15 }, GL = { c: '#5cffe0', e: 2.6, r: .4, id: 4 };
  at.altar(); b.at(-.2, 1.25, .2, .06, 1.08, -.1, .1);
  b.box(4.1, 3.7, 3.4, PAT, 0, 0, 0, null, .85, 3); b.box(4.3, .42, 3.6, CU, 0, 1.0, 0, null, .12); b.box(4.26, .3, 3.56, PA2, 0, -.75, 0, null, .1);
  b.box(3.3, 1.25, .3, { c: '#33203a', r: .6 }, 0, .28, 1.68, null, .12);
  for (const s of [-1, 1]) {
    b.cyl(.56, .56, .2, 16, CU, s * .82, .28, 1.82, [Math.PI / 2, 0, 0]); b.cyl(.42, .42, .1, 14, GL, s * .82, .24, 1.94, [Math.PI / 2, 0, 0]); b.box(1.12, .42, .3, PAT, s * .82, .62, 1.9, [.15, 0, -s * .1], .06);
    b.cyl(.72, .72, .5, 12, CU, s * 2.2, .1, 0, [0, 0, Math.PI / 2]); b.cyl(.4, .5, .5, 10, PA2, s * 2.5, .1, 0, [0, 0, Math.PI / 2]);
    for (const y of [1.0]) for (const x of [.6, 1.25, 1.85]) b.sph(.09, { c: '#ffc08a', r: .35, m: .4 }, s * x, y, 1.84, null, 6, 5);
  }
  b.box(.46, .8, .5, CU, 0, .02, 1.9, [-.12, 0, 0], .1); b.box(2.5, .66, .26, DK, 0, -.98, 1.7, null, .08); for (let k = 0; k < 6; k++) b.box(.2, .7, .2, k % 2 ? PA2 : CU, -1.05 + k * .42, -.98, 1.82, null, .04);
  b.cyl(.5, .8, .5, 12, CU, 0, 1.95, 0); b.cyl(.2, .26, 1.0, 8, PA2, .0, 2.5, 0); b.sph(.34, GL, 0, 3.1, 0, null, 10, 8); b.torus(.36, .07, CU, 0, 3.1, 0, [Math.PI / 2, 0, 0], 5, 12); b.end();
  b.sph(1.7, PA2, -.2, -.35, -.1, [1.55, .55, 1.1], 12, 7); for (const s of [-1, 1]) { b.sph(.95, PAT, -.2 + s * 2.1, -.15, .1, [1, .9, 1], 10, 7); b.torus(.92, .1, CU, -.2 + s * 2.1, -.1, .1, [Math.PI / 2, 0, 0], 5, 14); }
  // one huge hand resting on the ledge
  b.at(1.75, .05, 2.75, -.15, 1.05); b.box(1.3, .7, 1.1, PAT, 0, .25, 0, null, .2); for (let k = 0; k < 4; k++) { b.box(.29, .34, .75, k % 2 ? PA2 : CU, -.48 + k * .32, .32, .8, [.25, 0, 0], .1); b.box(.27, .3, .6, PAT, -.48 + k * .32, -.02, 1.28, [.95, 0, 0], .1); } b.end();
  cog(b, 1.55, .36, 11, PA2, CU, -3.2, .9, 1.2, [-.25, .35, .2]); b.end();
  at.nook(); cog(b, 1.5, .34, 11, { ...PAT, g: '#b8582a' }, CU, 0, .35, 0, [-.75, .3, .1]); cog(b, .72, .26, 8, CU, PA2, 1.75, .3, .55, [-1.2, .4, 0]);
  b.beam([-2.4, .1, .7], [-1.1, .5, 1.3], .26, PA2, 9); b.torus(.3, .09, CU, -1.1, .5, 1.3, [0, 1.15, 0], 5, 10); b.end();
  at.spot(); cog(b, .8, .24, 9, CU, PA2, 0, .22, 0, [-1.15, .5, 0]); for (let k = 0; k < 6; k++) b.geo(new T.DodecahedronGeometry(r(.16, .32)), k % 2 ? PA2 : CU, r(-1.6, 1.6), .12, r(-.7, .9), [r(6), r(6), 0]); b.end();
};
const coins = (b, r, n, R, h, s = '#ffd23a') => { const C = { c: s, g: '#ffab18', r: .26, m: .45, e: .1 }; for (let k = 0; k < n; k++) { const q = Math.sqrt(r()) * R, a = r(6.283); b.cyl(.2, .2, .06, 7, C, Math.cos(a) * q, Math.max(.04, h * (1 - q / R)) + r(.05), Math.sin(a) * q, [r(-.5, .5), 0, r(-.5, .5)]); } };
// 1: a golden sun idol whose ray crown slowly turns
D[1] = (b, at, r) => {
  const G = { c: '#ffe04a', g: '#ffb820', r: .3, m: .15, e: .2 }, G2 = { c: '#f09a1c', g: '#a8500f', r: .4, m: .2, e: .02 }, RB = { c: '#ff2a58', e: 1.5, r: .15 }, IN = { c: '#5a2068', g: '#38104a', r: .6 };
  at.altar(); b.box(5.8, .7, 3.6, G2, 0, .1, 0, null, .1); b.box(5.3, .22, 3.3, IN, 0, .52, 0, null, .04); b.box(4.5, .6, 2.8, G, 0, .85, 0, null, .1); b.box(3, .6, 2, G2, 0, 1.4, 0, null, .1);
  for (let k = 0; k < 7; k++) b.geo(new T.OctahedronGeometry(.2), RB, -2.4 + k * .8, .13, 1.83, null, [1, 1, .5]);
  b.at(0, PIV[1][1], PIV[1][2]);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, l = k % 2 ? .95 : 1.5, g = new T.ConeGeometry(.42, l, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .45).translate(0, 2.0 + l / 2, 0).rotateZ(a); b.geo(g, { ...(k % 2 ? G2 : G), id: 2 }); if (!(k % 2)) b.geo(new T.OctahedronGeometry(.19), { ...RB, id: 2 }, -Math.sin(a) * 2.22, Math.cos(a) * 2.22, .22); }
  b.cyl(2.12, 2.12, .5, 28, G2, 0, 0, 0, [Math.PI / 2, 0, 0]); b.torus(2.02, .16, G, 0, 0, .24, null, 6, 28); b.cyl(1.68, 1.78, .3, 24, { c: '#ffc832', g: '#f59a18', r: .32, m: .15, e: .1 }, 0, 0, .34, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { b.box(.86, .56, .16, IN, s * .66, .32, .5, [0, 0, s * .12], .06); b.geo(new T.OctahedronGeometry(.27), { ...RB, e: 2.4, id: 4 }, s * .66, .3, .58, null, [1.25, .85, .5]); b.box(1.0, .2, .3, G2, s * .66, .68, .54, [0, 0, s * .2], .05); b.sph(.24, G2, s * 1.05, -.42, .46, [1, 1, .4], 8, 6); }
  b.geo(new T.ConeGeometry(.34, 1.05, 4).rotateY(Math.PI / 4), G2, 0, .08, .56, null, [1, 1, .8]); b.box(1.3, .46, .14, IN, 0, -.86, .5, null, .06); for (let k = 0; k < 5; k++) b.box(.2, .34, .12, G, -.48 + k * .24, -.84, .58, null, .03);
  b.geo(new T.OctahedronGeometry(.34), { ...RB, e: 2 }, 0, 1.22, .5, null, [.8, 1.1, .5]); b.end();
  for (const s of [-1, 1]) { b.cyl(.36, .46, 1.7, 8, G, s * 2.45, 1.9, .5); b.box(1, .26, 1, G2, s * 2.45, 2.8, .5, null, .06); b.geo(new T.OctahedronGeometry(.5), { ...RB, e: 1.1 }, s * 2.45, 3.4, .5, null, [.85, 1.15, .85]); }
  b.at(2.4, .1, 2.3); coins(b, r, 34, 1.5, .5); b.end(); b.at(-2.3, .1, 2.2); coins(b, r, 30, 1.4, .45); b.end(); b.end();
  // treasure chest
  const W = { c: '#8e4a2a', g: '#5c2c1c', r: .7 }; at.nook(); b.at(-.2, .1, -.3, .45, 1.15); b.box(2, .95, 1.25, W, 0, .5, 0, null, .06); b.geo(new T.CylinderGeometry(.63, .63, 2, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), W, 0, 1.12, -.72, [-1.15, 0, 0]);
  b.at(0, 1.12, -.72, 0, 1, -1.15).box(1.96, .06, 1.24, { c: '#c23a5a', g: '#7a1c4a', r: .9 }, 0, .02, 0, null, .02).end();
  for (const x of [-.8, 0, .8]) { b.box(.2, 1, 1.32, G, x, .5, 0, null, .03); b.geo(new T.TorusGeometry(.64, .06, 4, 10, Math.PI).rotateY(Math.PI / 2), G, x, 1.12, -.72, [-1.15, 0, 0]); } b.box(.42, .5, .1, G, 0, .8, .66, null, .04); b.geo(new T.OctahedronGeometry(.13), RB, 0, .8, .74);
  b.at(0, .95, .02, 0, .62); coins(b, r, 40, 1.2, .7); b.end(); for (const [x, z] of [[-.5, .1], [.35, -.1], [.62, .3]]) b.geo(new T.OctahedronGeometry(.2), RB, x, 1.3, z, [r(3), r(3), 0]); b.end(); b.at(1.5, 0, .9); coins(b, r, 26, 1.1, .3); b.end(); b.at(-1.9, 0, .8); coins(b, r, 14, .8, .16); b.end(); b.end();
  at.spot(); coins(b, r, 30, 1.2, .42); b.geo(new T.OctahedronGeometry(.3), RB, .4, .5, .4, [.4, .2, .3]); b.geo(new T.OctahedronGeometry(.22), RB, -.9, .25, .5, [1, .2, .3]); b.end();
};
// 2: a colossal floating diamond over a crown of ice
D[2] = (b, at, r) => {
  const DI = { c: '#7fe2ff', g: '#2f8cff', r: .06, id: 1 }, ICE = { c: '#7fdcff', g: '#1c62c0', r: .14, e: .12 }, SN = { c: '#b4dcf6', g: '#5a9ad8', r: .85 };
  at.altar(); b.geo(brilliant(1.08), DI, 0, PIV[2][1], 0, [.16, 0, .1]);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; b.geo(new T.OctahedronGeometry(r(.16, .3)), DI, Math.cos(a) * 2.9, PIV[2][1] + r(-1.1, 1), Math.sin(a) * 2.9, [r(3), r(3), 0], [.7, 1.3, .7]); }
  for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + .1, q = k % 2 ? 2.5 : 1.85, l = k % 2 ? .5 : .28; b.geo(spike(r(.34, .5), k % 2 ? r(2.4, 3.6) : r(1.3, 2)), ICE, Math.cos(a) * q, -.3, Math.sin(a) * q, [Math.sin(a) * l, 0, -Math.cos(a) * l]); }
  b.sph(1.5, SN, 0, -.35, 0, [1.5, .55, 1.3], 12, 7); b.end();
  // mammoth tusks rising from the ice
  const IV = { c: '#fff0d2', g: '#d8a878', r: .5 };
  at.nook(); for (const s of [-1, 1]) b.geo(taper(tube([[s * .5, -.3, -.5], [s * 1.35, .7, .1], [s * 1.75, 1.8, .5], [s * 1.25, 2.75, .5], [s * .5, 3.05, .3]], .3, 16, 8), 16, 8, (t) => 1.1 - t * .95), IV);
  b.sph(.95, SN, 0, -.1, -.4, [1.5, .7, 1.1], 12, 8); for (let k = 0; k < 8; k++) { const a = r(6.283); b.geo(spike(r(.18, .34), r(.7, 1.5)), ICE, Math.cos(a) * r(1.2, 2.3), -.15, Math.sin(a) * r(.6, 1.2) - .4, [r(-.4, .4), 0, r(-.4, .4)]); } b.end();
  at.spot(); b.sph(.7, SN, 0, -.12, 0, [1.7, .5, 1], 10, 6); for (let k = 0; k < 6; k++) b.geo(spike(r(.16, .3), r(.6, 1.25)), ICE, r(-1.2, 1.2), -.1, r(-.5, .6), [r(-.4, .4), 0, r(-.5, .5)]); b.end();
};
// 3: an obsidian gate with a living green portal
D[3] = (b, at, r) => {
  const OB = { c: '#6a4cc0', g: '#251848', r: .16, m: .1 }, OB2 = { c: '#443084', g: '#1a1034', r: .2, m: .1 }, RU = { c: '#a4ff4a', e: 2.6, r: .4, id: 5 };
  at.altar(); b.box(5.4, .55, 3, OB2, 0, .1, 0, null, .08); b.box(4, .5, 2.4, OB, 0, .5, .1, null, .08);
  b.geo(new T.CircleGeometry(2.05, 40), { c: '#8cff3c', e: 1, r: .5, id: 6 }, 0, PIV[3][1], 0);
  for (let k = 0; k < 13; k++) { const a = -Math.PI / 2 + (k + .5) / 13 * 6.283, q = 2.42 + (k % 3) * .06; b.box(1.22, r(.72, .95), r(.8, 1.05), k % 2 ? OB : OB2, Math.cos(a) * q, PIV[3][1] + Math.sin(a) * q, 0, [0, 0, a - Math.PI / 2 + r(-.06, .06)], .12); b.box(.14, .4, .06, RU, Math.cos(a) * q, PIV[3][1] + Math.sin(a) * q, .52, [0, 0, a + r(-.6, .6)], 0); if (k > 3 && k < 10) b.geo(new T.ConeGeometry(.3, r(.8, 1.5), 4), OB, Math.cos(a) * (q + .75), PIV[3][1] + Math.sin(a) * (q + .75), -.1, [0, 0, a - Math.PI / 2]); }
  for (const s of [-1, 1]) { b.geo(spike(.5, 3 - s * .4, 4), OB, s * 2.7, -.3, 1.5, [0, .4, -s * .08]); for (let k = 0; k < 3; k++) b.box(.1, .3, .05, RU, s * (2.72 + k * .04), .6 + k * .52, 2.02 - k * .03, [0, 0, k % 2 ? .6 : -.5], 0); }
  for (let k = 0; k < 6; k++) b.geo(new T.OctahedronGeometry(r(.2, .4)), { ...OB, id: 7 }, r(-3, 3), PIV[3][1] + r(2.9, 4), r(-.6, .6), [r(3), r(3), 0], [.7, 1.4, .7]); b.end();
  at.nook(); b.geo(spike(.85, 2.9, 5), OB, .2, -.4, -.3, [.05, .3, .16]); for (let k = 0; k < 4; k++) b.box(.13, .42, .06, RU, .08 - k * .09, .55 + k * .52, .52 - k * .04, [-.08, 0, k % 2 ? .7 : -.4], 0); b.geo(spike(.5, 1.6, 5), OB2, 1.35, -.3, .2, [.1, 0, -.35]); b.geo(spike(.42, 1.2, 5), OB, -1.2, -.3, .3, [.2, 0, .4]);
  for (let k = 0; k < 4; k++) b.geo(new T.OctahedronGeometry(r(.12, .24)), { ...OB, id: 7 }, r(-1.2, 1.2), r(2.4, 3.2), r(-.5, .5), [r(3), r(3), 0], [.7, 1.4, .7]); b.end();
  at.spot(); for (let k = 0; k < 6; k++) b.geo(spike(r(.2, .36), r(.6, 1.4), 5), k % 2 ? OB : OB2, r(-1.3, 1.3), -.2, r(-.5, .5), [r(-.3, .3), 0, r(-.5, .5)]); for (let k = 0; k < 3; k++) b.sph(.13, RU, -1 + k * .9, .12, .8, null, 7, 5); b.end();
};
// 4: the beating heart of the volcano in a golden cradle
D[4] = (b, at, r) => {
  const HE = { c: '#ff62cc', g: '#d0108c', r: .14, id: 3 }, G = { c: '#ffdc62', g: '#e88a1c', r: .28, m: .45, e: .08 }, VE = { c: '#ff6ad0', e: 1.7, r: .4, id: 5 };
  const h = new T.IcosahedronGeometry(5, 5), p = h.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 1.7 + z * 2.1) * Math.sin(y * 1.9 + z) * .22; p.setXYZ(i, -x * (1.02 + n * .1), -(4 + 1.2 * y - Math.abs(x) * Math.sqrt((20 - Math.abs(x)) / 15)) + 3.6 + n, z * (.66 - y * .05) + n); }
  at.altar(); b.at(0, PIV[4][1], 0, 0, .36, 0, -.1); b.geo(h, HE);
  const V = { c: '#ffe08a', g: '#ff9a4a', r: .3, m: .3, id: 3 }; b.geo(tube([[-.8, 3.2, 0], [-1.1, 5.2, .2], [-.2, 6.6, .3], [1.6, 6.8, .2], [2.6, 6, 0]], .85, 16, 8), V); b.geo(tube([[1.2, 3, -.4], [1.8, 5, -.6], [3.2, 6.6, -.8]], .6, 10, 7), V); b.geo(tube([[-2, 3, 0], [-2.8, 4.8, 0], [-4, 5.8, .2]], .55, 10, 7), V);
  for (const l of [[[0, 2.9, 3.0], [-.4, 1, 3.75], [-1.5, -1, 3.35], [-1.3, -3.2, 2.2]], [[-.4, 1, 3.75], [1.1, -.4, 3.65], [1.7, -2.2, 2.75]], [[2.2, 2.9, 2.9], [3.3, 1.2, 2.9], [3.2, -.8, 2.4]], [[-2.4, 3, 2.9], [-3.5, 1.2, 2.7], [-3.3, -.8, 2.2]]]) b.geo(taper(tube(l, .2, 12, 5), 12, 5, (t) => 1.2 - t * .9), { c: '#ffe9a0', e: 1.3, id: 3 }); b.end();
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .5, c = Math.cos(a), s = Math.sin(a), H = s > 0 ? .78 : 1.15; b.geo(taper(tube([[c * 1.0, -.2, s * 1.0], [c * 2.5, .7, s * 2], [c * 2.95, 2.3 * H, s * 2.3], [c * 2.4, 3.8 * H, s * 1.9]], .34, 12, 6), 12, 6, (t) => 1.15 - t * 1.05), G); }
  b.cyl(1.7, 2.5, .8, 10, G, 0, .05, 0); b.torus(2.0, .16, { c: '#7a1a86', r: .5 }, 0, .4, 0, [Math.PI / 2, 0, 0], 5, 20);
  for (const l of [[[1.5, .3, 1.2], [2.5, .1, 1.9], [2.9, -.9, 2.5]], [[-1.4, .3, 1.4], [-2.3, .1, 2.1], [-2.7, -.9, 2.7]], [[.1, .3, 2], [.4, .05, 2.9], [.6, -1.1, 3.4]]]) b.geo(taper(tube(l, .2, 10, 5), 10, 5, (t) => 1.2 - t * .7), VE); b.end();
  // golden buds on curling stalks
  const bud = (x, z, h, k) => { const s = x < 0 ? -1 : 1; b.geo(taper(tube([[x, -.2, z], [x + s * .3, h * .5, z], [x + s * .1, h * .92, z + .1], [x - s * .35, h, z + .2]], .13 * k, 10, 5), 10, 5, (t) => 1.3 - t * .7), { c: '#c02aa8', g: '#5a0f6a', r: .5 }); b.geo(new T.IcosahedronGeometry(.36 * k, 1), { c: '#ffd860', e: 1.0, r: .3, id: 5 }, x - s * .42, h - .14 * k, z + .22); for (let q = 0; q < 4; q++) { const a = q * 1.571 + .5; b.geo(new T.ConeGeometry(.17 * k, .55 * k, 4), G, x - s * .42 + Math.cos(a) * .24 * k, h + .16 * k, z + .22 + Math.sin(a) * .24 * k, [Math.sin(a) * .5, 0, -Math.cos(a) * .5]); } };
  at.nook(); bud(-.7, -.2, 2.3, 1.15); bud(.5, -.3, 3, 1.35); bud(1.4, .4, 1.5, .9); bud(-1.6, .5, 1.2, .8); b.sph(.7, { c: '#8a2a96', g: '#3a0e4c', r: .8 }, 0, -.2, 0, [2, .5, 1.1], 10, 6); b.end();
  at.spot(); bud(-.6, 0, 1.2, .8); bud(.5, .2, 1.6, .95); b.end();
};

// 5: a furnace with a grinning mouth and three chimneys, rubies spilling out
D[5] = (b, at, r) => {
  const BR = { c: '#a8323c', g: '#5a1424', r: .75 }, BR2 = { c: '#7a2030', g: '#3a0c1c', r: .8 }, IRN = { c: '#6a5a78', g: '#352a44', r: .4, m: .5 }, RU = { c: '#ff3a58', g: '#c00a30', r: .08, e: .35 }, HOT = { c: '#ffb040', e: 2.6, r: .5, id: 5 }, EY = { c: '#ffd23f', e: 2.4, r: .4, id: 4 };
  at.altar(); b.cyl(2.3, 2.75, 3.9, 14, BR, 0, 1.6, 0); for (const y of [.5, 2.1, 3.45]) b.torus(2.5 - y * .09, .14, IRN, 0, y, 0, [Math.PI / 2, 0, 0], 6, 22); b.cyl(1.2, 2.35, 1.2, 14, BR2, 0, 4.1, 0); b.cyl(.75, .95, 1.5, 10, BR, 0, 5.3, 0); b.torus(.8, .15, IRN, 0, 6.05, 0, [Math.PI / 2, 0, 0], 5, 14); b.cyl(.66, .66, .1, 12, HOT, 0, 6.05, 0);
  for (const s of [-1, 1]) { b.cyl(.42, .52, 2.4, 9, BR2, s * 1.75, 4.3, -.5, [0, 0, -s * .08]); b.torus(.46, .1, IRN, s * 1.84, 5.5, -.5, [Math.PI / 2, 0, 0], 5, 12); b.cyl(.38, .38, .08, 10, HOT, s * 1.84, 5.52, -.5); b.cyl(.44, .44, .2, 12, IRN, s * .85, 2.95, 2.18, [Math.PI / 2 - .05, 0, 0]); b.cyl(.31, .31, .12, 12, EY, s * .85, 2.95, 2.3, [Math.PI / 2 - .05, 0, 0]); }
  b.box(2.9, 1.45, .4, IRN, 0, 1.25, 2.3, null, .18); b.box(2.5, 1.05, .3, HOT, 0, 1.25, 2.4, null, .14); for (let k = 0; k < 6; k++) b.geo(new T.ConeGeometry(.2, .5, 4).rotateY(Math.PI / 4), IRN, -1.02 + k * .41, k % 2 ? 1.62 : .9, 2.56, [k % 2 ? Math.PI : 0, 0, 0]);
  b.box(2.2, .22, 1.3, IRN, 0, .3, 2.9, [.22, 0, 0], .06); for (let k = 0; k < 16; k++) b.geo(new T.OctahedronGeometry(r(.16, .38)), RU, r(-1.5, 1.5), r(.2, .6), r(2.9, 4.1), [r(3), r(3), r(3)], [.8, 1.15, .8]); b.end();
  at.nook(); b.geo(brilliant(.62), RU, 0, 1.15, 0, [.5, .3, .35]); for (let k = 0; k < 12; k++) b.geo(new T.OctahedronGeometry(r(.16, .42)), RU, r(-1.9, 1.9), r(.05, .3), r(-.5, 1), [r(3), r(3), r(3)]); b.end();
  at.spot(); b.box(1.5, .75, .9, IRN, -.2, .35, 0, [0, .3, 0], .08); for (let k = 0; k < 9; k++) b.geo(new T.OctahedronGeometry(r(.16, .3)), k % 3 ? RU : HOT, r(-.75, .4), .78 + r(.2), r(-.3, .3), [r(3), r(3), r(3)]); b.end();
};
// 6: a crystal tree, its emerald crown slowly turns
D[6] = (b, at, r) => {
  const TR = { c: '#8a6a3a', g: '#4a3420', r: .8 }, EM = { c: '#3cf59a', g: '#0c9a5a', r: .08, id: 1 }, E2 = { c: '#30d882', g: '#0a7a48', r: .1, e: .1 }, PK = { c: '#ff8ade', e: 1.4, r: .4 }, MO = { c: '#7ad85a', g: '#2a6a3a', r: .9 }, CAP = { c: '#ff6ac0', g: '#b02a80', r: .5, e: .25 };
  at.altar(); b.geo(taper(tube([[0, -.4, 0], [.35, 1.2, .1], [-.2, 2.6, 0], [.1, 4.2, 0]], .72, 16, 9), 16, 9, (t) => 1.35 - t * .85), TR);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + .3; b.geo(taper(tube([[Math.cos(a) * .4, .5, Math.sin(a) * .4], [Math.cos(a) * 1.5, .15, Math.sin(a) * 1.5], [Math.cos(a) * 2.6, -.4, Math.sin(a) * 2.6]], .3, 8, 6), 8, 6, (t) => 1.2 - t * .8), TR); }
  for (const [x, y, z, k] of [[0, 5.2, 0, 1.55], [-1.6, 4.1, .4, 1.15], [1.65, 4.2, .2, 1.2], [.2, 4.1, 1.4, 1.05], [-.2, 4.2, -1.5, 1.1], [-1, 5.5, -.6, .85], [1.1, 5.6, .5, .9]]) b.geo(new T.IcosahedronGeometry(k, 0), EM, x, y, z, [r(3), r(3), r(3)], [1, 1.08, 1]);
  for (let k = 0; k < 9; k++) { const a = k * 2.4; b.sph(.15, { ...PK, id: 1 }, Math.cos(a) * 2.1, 3.3 + r(2), Math.sin(a) * 2.1, null, 8, 6); }
  b.sph(1.7, MO, 0, -.4, 0, [1.7, .5, 1.4], 14, 7); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; b.geo(spike(r(.2, .36), r(.8, 1.7), 5), E2, Math.cos(a) * 2.5, -.2, Math.sin(a) * 2.2, [Math.sin(a) * .4, 0, -Math.cos(a) * .4]); } b.end();
  const shroom = (x, z, h, k) => { b.cyl(.16 * k, .24 * k, h, 8, { c: '#fff0d8', g: '#d8b890', r: .8 }, x, h / 2, z); b.geo(new T.SphereGeometry(.62 * k, 14, 7, 0, 6.283, 0, 1.6), CAP, x, h - .08, z, null, [1, .75, 1]); for (let q = 0; q < 5; q++) { const a = q * 1.257; b.sph(.08 * k, { c: '#fff0ff', e: 1, r: .5 }, x + Math.cos(a) * .4 * k, h + .27 * k, z + Math.sin(a) * .4 * k, null, 6, 5); } };
  at.nook(); shroom(-.6, 0, 1.6, 1.5); shroom(.8, .3, 1, 1.05); shroom(1.7, -.2, .6, .7); shroom(-1.9, .5, .7, .8); b.sph(.8, MO, 0, -.25, 0, [2.6, .5, 1.3], 12, 6); b.end();
  at.spot(); shroom(-.5, 0, .7, .8); shroom(.5, .3, .45, .6); for (let k = 0; k < 4; k++) b.geo(spike(r(.14, .24), r(.5, .9), 5), E2, r(-1.3, 1.3), -.1, r(-.4, .5), [r(-.3, .3), 0, r(-.4, .4)]); b.end();
};
// 7: a storm tower, rings turn around a ball of lightning
D[7] = (b, at, r) => {
  const ME = { c: '#8a94c8', g: '#3a4278', r: .3, m: .5 }, CO = { c: '#ffb04a', g: '#b8601a', r: .35, m: .4 }, BL = { c: '#bfe0ff', e: 3, r: .3, id: 5 }, YE = { c: '#ffe94a', e: 2.2, r: .4, id: 5 }, ST = { c: '#4a5288', g: '#1c2148', r: .7 };
  at.altar(); b.cyl(2, 2.5, .7, 8, ST, 0, .1, 0); b.cyl(1.3, 1.7, .5, 8, ME, 0, .65, 0); b.cyl(.42, .8, 3.2, 10, ME, 0, 2.3, 0); for (let k = 0; k < 9; k++) b.torus(.86 - k * .045, .1, CO, 0, 1.1 + k * .3, 0, [Math.PI / 2, 0, 0], 6, 18);
  for (let k = 0; k < 4; k++) { const a = k * 1.571 + .4; b.beam([Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1], [Math.cos(a) * .5, 3.4, Math.sin(a) * .5], .1, ST, 6); b.cyl(.18, .24, 1.5, 7, ME, Math.cos(a + .78) * 2.6, .6, Math.sin(a + .78) * 2.6); b.sph(.24, YE, Math.cos(a + .78) * 2.6, 1.5, Math.sin(a + .78) * 2.6, null, 9, 7); }
  b.sph(.82, BL, 0, PIV[7][1], 0, null, 18, 12); b.torus(1.45, .11, { ...CO, id: 2 }, 0, PIV[7][1], 0, [.35, 0, 0], 6, 30); b.torus(1.95, .1, { ...ME, id: 1 }, 0, PIV[7][1], 0, [1.2, 0, .3], 6, 34);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; let p = [Math.cos(a) * .8, PIV[7][1] + Math.sin(a) * .8, .1]; for (let q = 1; q < 5; q++) { const n = [Math.cos(a + r(-.25, .25)) * (.8 + q * .42), PIV[7][1] + Math.sin(a + r(-.25, .25)) * (.8 + q * .42), r(-.3, .3)]; b.beam(p, n, .055 - q * .008, YE, 4); p = n; } } b.end();
  at.nook(); for (const [x, h, k] of [[-.9, 2.5, 1], [.6, 1.8, .85], [1.7, 1.1, .7]]) { b.cyl(.2 * k, .34 * k, h, 7, ME, x, h / 2 - .1, 0); for (let q = 0; q < 4; q++) b.torus(.38 * k, .07, CO, x, h * .35 + q * .24, 0, [Math.PI / 2, 0, 0], 5, 12); b.sph(.34 * k, BL, x, h + .12, 0, null, 10, 8); } b.end();
  at.spot(); for (let k = 0; k < 5; k++) b.geo(spike(r(.18, .32), r(.6, 1.3), 5), k % 2 ? ST : { c: '#fff06a', g: '#d8a818', r: .12, e: .3 }, r(-1.3, 1.3), -.15, r(-.4, .5), [r(-.4, .4), 0, r(-.5, .5)]); b.end();
};
// 8: a fallen star caught by a crane of moonstone, with its own small ring of moons
D[8] = (b, at, r) => {
  const SR = { c: '#fff2b0', g: '#ffb84a', r: .2, e: .5, id: 1 }, MO = { c: '#cfc4ff', g: '#6a54c0', r: .4 }, M2 = { c: '#5a48a8', g: '#241a58', r: .6 }, CY = { c: '#7af6ff', e: 1.8, r: .3, id: 5 }, Y0 = PIV[8][1];
  at.altar(); { const p = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + Math.PI / 2, q = k % 2 ? 1.0 : 2.2; p.push([Math.cos(a) * q, Math.sin(a) * q]); }
    for (const s of [1, -1]) for (let k = 0; k < 10; k++) { const A = p[k], B = p[(k + 1) % 10], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s > 0 ? [0, 0, .75, ...A, 0, ...B, 0] : [0, 0, -.75, ...B, 0, ...A, 0], 3)); g.computeVertexNormals(); b.geo(g, SR, 0, Y0, 0, null); } }
  b.torus(2.95, .07, { ...CY, id: 1 }, 0, Y0, 0, [1.25, .25, 0], 5, 44); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; b.sph(r(.16, .32), { ...MO, id: 1 }, Math.cos(a) * 2.95, Y0 - Math.sin(a) * .9, Math.sin(a) * 2.8, null, 10, 8); }
  b.sph(1.6, M2, 0, -.35, 0, [1.7, .6, 1.4], 12, 7); for (const s of [-1, 1]) b.geo(taper(tube([[s * 1.2, -.2, .3], [s * 2.6, 1, .4], [s * 2.9, 2.5, .2], [s * 2.1, 3.4, 0]], .4, 12, 7), 12, 7, (t) => 1.2 - t * .95), MO); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; b.torus(.32, .1, M2, Math.cos(a) * 1.5, .42, Math.sin(a) * 1.3, [Math.PI / 2 + r(-.2, .2), 0, 0], 5, 10); } b.end();
  at.nook(); b.sph(.95, MO, 0, .75, 0, null, 16, 11); for (let k = 0; k < 7; k++) { const a = r(6.283), e = r(-.2, 1.1); b.torus(.2, .06, M2, Math.cos(a) * Math.cos(e) * .93, .75 + Math.sin(e) * .93, Math.abs(Math.sin(a)) * Math.cos(e) * .93, [e, a, 0], 5, 9); } b.torus(1.45, .06, CY, 0, .8, 0, [1.35, .2, 0], 5, 30); for (let k = 0; k < 5; k++) b.geo(new T.OctahedronGeometry(r(.14, .28)), { ...SR, id: 0 }, r(-2, 2), .1, r(.4, 1), [r(3), r(3), 0]); b.end();
  at.spot(); for (let k = 0; k < 6; k++) b.geo(new T.OctahedronGeometry(r(.16, .34)), k % 2 ? { ...SR, id: 0 } : MO, r(-1.3, 1.3), .15, r(-.5, .5), [r(3), r(3), 0], [.8, 1.3, .8]); b.end();
};
// 9: the core of the Earth beats inside a golden gyroscope
D[9] = (b, at, r) => {
  const CO = { c: '#ffd890', g: '#ff8a20', r: .3, id: 3 }, G = { c: '#ffe07a', g: '#d88a1c', r: .25, m: .5, e: .05 }, W = { c: '#fff6e0', g: '#d8a868', r: .5 }, HO = { c: '#fff0b0', e: 2, r: .4, id: 5 }, Y0 = PIV[9][1];
  at.altar(); { const g = new T.IcosahedronGeometry(1.5, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .07 * Math.sin(x * 5 + y * 3) * Math.sin(z * 5 + y * 2); p.setXYZ(i, x * n, y * n, z * n); } b.geo(g, CO, 0, Y0, 0); }
  b.torus(2.15, .15, { ...G, id: 2 }, 0, Y0, 0, null, 7, 44); b.torus(2.55, .14, { ...G, c: '#fff2c0', id: 1 }, 0, Y0, 0, [1.571, 0, 0], 7, 48); b.torus(2.95, .17, G, 0, Y0, 0, [0, .25, 0], 8, 52); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; b.geo(new T.OctahedronGeometry(.2), { c: '#ff6a2a', e: 1.6, r: .2 }, Math.cos(a) * 2.95 * Math.cos(.25), Y0 + Math.sin(a) * 2.95, -Math.cos(a) * 2.95 * Math.sin(.25), null, [.8, .8, 1.3]); }
  b.cyl(1.9, 2.6, .8, 12, W, 0, .1, 0); b.cyl(1.2, 1.8, .6, 12, G, 0, .75, 0); b.cyl(.35, .7, .7, 10, W, 0, 1.2, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; b.box(.3, .34, .1, HO, Math.sin(a) * 2.33, .15, Math.cos(a) * 2.33, [-.2, a, 0], .03); }
  for (const s of [-1, 1]) { b.cyl(.34, .46, 2.6, 8, W, s * 3.4, 1, .8); b.box(.95, .24, .95, G, s * 3.4, 2.4, .8, null, .05); b.geo(new T.OctahedronGeometry(.44), HO, s * 3.4, 3, .8, null, [.8, 1.3, .8]); } b.end();
  at.nook(); cog(b, 1.35, .3, 12, G, W, 0, .5, 0, [-.6, .3, .1]); for (const [x, h] of [[-1.7, 1.5], [1.7, 2.1]]) { b.geo(new T.ConeGeometry(.42, h, 4), W, x, h / 2, -.1, [0, .5, 0]); b.geo(new T.OctahedronGeometry(.2), HO, x, h + .22, -.1); } b.end();
  at.spot(); for (let k = 0; k < 7; k++) b.geo(new T.DodecahedronGeometry(r(.16, .34)), k % 2 ? G : HO, r(-1.4, 1.4), .14, r(-.5, .6), [r(3), r(3), 0]); b.end();
};

export function createSignature(scene, terrain) {
  const uP = { value: new T.Vector3() }, y0 = terrain.gridH(ALTAR.x, ALTAR.z), beat = { value: 1 };
  const F = `vec3(${Math.sin(YAW).toFixed(4)},0.,${Math.cos(YAW).toFixed(4)})`, RT = `vec3(${Math.cos(YAW).toFixed(4)},0.,${(-Math.sin(YAW)).toFixed(4)})`;
  const mat = propMaterial({
    key: 'sig', fog: .35, gain: 1.1, uniforms: { uP, uBeat: beat }, vp: 'uniform float uTime,uBeat;uniform vec3 uP;',
    vm: `float sid=aMat.w;if(sid>.5){vec3 q=transformed-uP;
if(sid<1.5){float a=uTime*.35,c=cos(a),s=sin(a);q.xz=mat2(c,-s,s,c)*q.xz;q.y+=sin(uTime*.9)*.22;}
else if(sid<2.5){float a=uTime*.12,c=cos(a),s=sin(a),u=dot(q,${RT}),v=q.y;vec3 r=q-${RT}*u-vec3(0.,v,0.);q=r+${RT}*(u*c-v*s)+vec3(0.,u*s+v*c,0.);}
else if(sid<3.5)q*=uBeat;
else if(sid>6.5)q.y+=sin(uTime*.8+position.x*3.)*.2;
transformed=q+uP;}`,
    fp: 'uniform sampler2D uNoise;uniform vec3 uP,uShaft;uniform float uBeat;',
    fe: `float sid=vMat.w;vec3 cv=normalize(cameraPosition-vLitP);float nv=abs(dot(litN,cv));
totalEmissiveRadiance+=(diffuseColor.rgb+.04)*(uLavaLight*pow(max(dot(litN,vec3(.93,-.1,.35)),0.),3.)*1.+uShaft*pow(1.-nv,3.)*.5);
if(sid>.5){
if(sid<1.5||(sid>2.5&&sid<3.5)){float fc=.5+.5*sin(dot(litN,vec3(9.,13.,7.)));float fr=pow(1.-nv,2.);
 float hb=sid>2.?(uBeat-.96)*9.:.35;diffuseColor.rgb*=.3;totalEmissiveRadiance+=mix(vColor*vColor,vColor,fc*.6)*(.10+fc*fc*(.7+hb*.6)+fr*.5+pow(nv,5.)*hb)+vec3(.9)*smoothstep(.82,1.,fc)*smoothstep(.3,.8,nv)*(sid<2.?1.3:.15);}
else if(sid>3.5&&sid<4.5)em*=mix(.55+.12*sin(uTime*1.1),1.7+.3*sin(uTime*9.),smoothstep(.35,.95,uAnger))*step(.04,fract(uTime*.13));
else if(sid<5.5&&sid>4.5)em*=.65+.45*sin(uTime*1.7+vLoc.y*1.6+vLoc.x*.7);
else if(sid>5.5&&sid<6.5){vec3 d=vLoc-uP;vec2 p=vec2(dot(d,${RT}),d.y);float r=length(p)/2.05;float a=atan(p.y,p.x);
 float n=texture2D(uNoise,vec2(a/6.2832*2.+r*1.1+uTime*.05,r*.55-uTime*.09)).b,n2=texture2D(uNoise,vec2(a/6.2832*3.-r*.8+uTime*.08,r*.9-uTime*.16)).r;
 float g=smoothstep(.35,.85,n)*.9+(1.-smoothstep(0.,.25,n2))*.7;diffuseColor.rgb*=.1;em=0.;
 totalEmissiveRadiance+=mix(vec3(.02,.05,.04),vColor,clamp(g,0.,1.))*(.35+g*1.1+smoothstep(.55,1.,r)*.9)+vec3(.8,1.,.6)*pow(max(0.,1.-r*1.5),2.)*1.1;}}`,
  }, { flatShading: true, side: T.FrontSide });
  // the first five are built while the game loads, the deeper ones when the player gets near them
  const meshes = [], build = (i) => {
    if (meshes[i]) return meshes[i]; const make = D[i]; const b = new Build(), at = { altar: () => b.at(ALTAR.x, y0, ALTAR.z, YAW), nook: () => b.at(NOOK.x, terrain.gridH(NOOK.x, NOOK.z), NOOK.z, .1), spot: () => b.at(SPOT.x, terrain.gridH(SPOT.x, SPOT.z), SPOT.z, 0) };
    make(b, at, rng(100 + i * 7)); const g = b.build(); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; scene.add(m); return (meshes[i] = m);
  };
  for (let i = 0; i < 5; i++) build(i);
  const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 60));
  const p = new T.Matrix4().compose(new T.Vector3(ALTAR.x, y0, ALTAR.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), YAW), new T.Vector3(1, 1, 1));
  let cur = 1, shown = true;
  return {
    meshes, tris: () => meshes.map((m) => m.geometry.index.count / 3),
    set(n) { const i = lookOf(n); cur = i; shown = !ALONE.has(placeOf(n)); build(i); meshes.forEach((m, k) => { m.visible = shown && k === i; }); if (n > 2) idle(() => build(lookOf(n + 1))); uP.value.set(...(PIV[i] || PIV[0])).applyMatrix4(p); },
    warmAll(on) { meshes.forEach((m, k) => { m.visible = on || (shown && k === cur); }); },
    update(t) { const s = 1.05 + U.uAnger.value * .75, k = (t * s) % 1, l = k < .16 ? Math.sin(k / .16 * Math.PI) : k > .24 && k < .42 ? Math.sin((k - .24) / .18 * Math.PI) * .6 : 0; beat.value = .97 + l * .075; },
  };
}

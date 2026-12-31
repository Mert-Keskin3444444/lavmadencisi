import * as T from 'three';
import { Kit, FLOAT, GO, SWIM } from './kit.js';
import { SCENES } from './scenes.js';
import { LOOKS } from './looks.js';
import { coat, linear } from './skin.js';
import { WONDERS } from './wonders.js';
import { ss, lerp } from '../util.js';
import { viewOf, pairOf, dice } from '../../deep.js';
import { DESERT, COSMOS, STORM } from './sky.js';
import { RAINY } from '../lava.js';
import { DOT, STREAK, FLAKE, PETAL, BUBBLE, GLINT, ASH, EMBER } from './weather.js';

// The places below layer 100. A zone (ten layers) takes the scenery of two known places, cuts them along one line of sight, sews the ground together and gives everything a new coat;
// sky, lake, weather and colours come from the zone too. Nothing here needs a shader that the first hundred layers do not have.
const EYE = [7.5, 31.5], CUT = -.335; // seen from the camera: left of the line stands the big figure and the landmark, right of it the land behind the lake
const side = (x, z) => (x - EYE[0]) / (EYE[1] - z);
// colours of the scenes as they are built, so that a zone knows how far it has to turn them
const OWN = [.06, .13, .55, .72, .94, .02, .3, .62, .72, .06, .57, .07, .3, .1, .48, .78, .02, .7, .1];

export class DeepKit extends Kit {
  constructor(h, layer, skin) {
    super(h, layer); this.skin = skin; this.ground = null; this.heart = -1; const b = this.b, base = Object.getPrototypeOf(b);
    b.geo = (g, s, ...a) => base.geo.call(b, g, skin.spec(s), ...a); // boxes, balls, rings and bars all end up here
  }
  core() { this.flush(); this.heart = this.b.parts.length; }
  land(...a) { this.ground = a; return this; } // built last, together with the ground of the other place
  // from now on everything is built smaller around another point: cards do not know the matrix of the parts
  fit(s, from, to) { this.s = s; this.off = to.map((v, i) => v - from[i] * s); this.b.at(...this.off, 0, s); return this; }
  pt(p) { return this.s ? p.map((v, i) => v * this.s + this.off[i]) : p; }
  mv(o, fn) { return super.mv(this.s && o.a && [FLOAT, GO, SWIM].includes(o.k) ? { ...o, a: o.k === FLOAT ? [o.a[0] * this.s, ...o.a.slice(1)] : [...o.a.slice(0, 3).map((v) => v * this.s), o.a[3]] } : o, fn); }
  card(list, kind, x, y, z, w, h, c, k, o) { const s = this.s || 1; [x, y, z] = this.pt([x, y, z]); return super.card(list, kind, x, y, z, w * s, h * s, this.skin.card(c), k, o); }
  rune(x, y, z, r, c, k, o) { [x, y, z] = this.pt([x, y, z]); return super.rune(x, y, z, r * (this.s || 1), this.skin.card(c), k, o); }
  beam(a, b, w0, w1, c, k, o) { const s = this.s || 1; return super.beam(this.pt(a), this.pt(b), w0 * s, w1 * s, this.skin.card(c), k, o); }
  curtain(p, h, c, k, o) { return super.curtain(p, h, this.skin.card(c), k, o); }
  bolt(a, b, w, c, o) { return super.bolt(a, b, w, this.skin.card(c), o); }
  build(...a) { return super.land(...a); }
}

// things that stand alone are kept or dropped as a whole: parts that touch each other belong together
function* groups(K) {
  const ps = K.b.parts, n = ps.length, up = new Int32Array(n), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, B = [], keys = new Map();
  for (let i = 0; i < n; i++) {
    up[i] = i; const g = ps[i], p = g.attributes.aPiv, w = p.getW(0), moves = Math.floor(w) % 20; g.computeBoundingBox(); const b = g.boundingBox; B.push(b);
    if (moves || w >= 20) { const k = [p.getX(0).toFixed(2), p.getY(0).toFixed(2), p.getZ(0).toFixed(2), w.toFixed(3)].join(); if (keys.has(k)) up[i] = keys.get(k); else keys.set(k, i); }
    if (i % 400 === 399) yield;
  }
  yield; const order = [...B.keys()].sort((i, j) => B[i].min.x - B[j].min.x); let live = [], t = 0;
  for (const i of order) { const b = B[i], next = []; for (const j of live) { if (B[j].max.x < b.min.x) continue; next.push(j); t++; if (b.min.y <= B[j].max.y && b.max.y >= B[j].min.y && b.min.z <= B[j].max.z && b.max.z >= B[j].min.z) { const p = root(i), q = root(j); if (p !== q) up[p] = q; } } next.push(i); live = next; if (t > 20000) { t = 0; yield; } }
  const S = new Map(); for (let i = 0; i < n; i++) { const r = root(i), b = B[i], v = Math.max(.001, (b.max.x - b.min.x) * (b.max.y - b.min.y) + (b.max.z - b.min.z) * .5); let s = S.get(r); if (!s) S.set(r, s = { x: 0, w: 0, hero: false }); s.x += v * side((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); s.w += v; if (ps[i].attributes.aPiv.getW(0) >= 20) s.hero = true; }
  return (i) => { const s = S.get(root(i)); return s.hero ? -9 : s.x / s.w; };
}
const mid = (e) => { const p = e.pts ? e.pts[0][0] : e.line ? { x: e.line.reduce((s, q) => s + q[0], 0) / e.line.length, z: e.line[0][2] } : e.kind === 4 ? { x: e.a[0], z: e.a[2] } : e; return side(p.x, p.z); };

export function* deepScene(K, n) {
  const z = viewOf(n), [a, b] = pairOf(n), h = K.h0, skins = [a, b].map((f) => coat(z, linear(z.hue) - linear(OWN[f]) + (n % 10 - 4.5) * .008, n % 10));
  const A = new DeepKit(h, n, skins[0]), kits = [A]; for (const s of SCENES[a](A, A.r, A.v, n)) yield s; A.flush(); yield;
  let near = A.heart < 0 ? A.b.parts.length : A.heart, core = A.b.parts.slice(0, near), rest = A.b.parts.slice(near);
  if (a !== b) {
    const B = new DeepKit(h, n + 5000, skins[1]); kits.push(B); for (const s of SCENES[b](B, B.r, B.v, n)) yield s; B.flush(); yield;
    core = []; rest = []; for (const [Q, left] of [[A, true], [B, false]]) { const at = yield* groups(Q), cut = Q.heart < 0 ? Q.b.parts.length : Q.heart; Q.b.parts.forEach((g, i) => { if (at(i) < CUT === left) (i < cut ? core : rest).push(g); }); yield; }
    for (const l of ['small', 'big']) K[l].push(...A[l].filter((e) => mid(e) < CUT), ...B[l].filter((e) => mid(e) >= CUT)); K.falls.push(...A.falls.filter(([p]) => side(p[0][0], p[0][2]) < CUT), ...B.falls.filter(([p]) => side(p[0][0], p[0][2]) >= CUT));
  } else { K.small.push(...A.small); K.big.push(...A.big); K.falls.push(...A.falls); }
  // one great thing in the sky that only exists down here; its parts wear the tints of the palette
  const O = new DeepKit(h, n + 9000, skins[kits.length - 1]); O.fit(.72, [-1, 9.5, -35], [2, .2, -26.4]); for (const s of WONDERS[z.wonder % WONDERS.length](O, O.r, n % 10)) yield s; O.flush(); rest.push(...O.b.parts); K.small.push(...O.small); K.big.push(...O.big); yield;
  // the ground: each place brings its own hills and colours, in between one runs into the other
  const G = kits.map((Q) => Q.ground); if (G.some(Boolean)) {
    const [l, r = l] = G, any = l || r, f = (g, x, z) => (g ? g[6](x, z) : -13), at = (x, z) => (l === r ? 0 : ss(CUT - .07, CUT + .07, side(x, z))), o = any[8] || {}, L = kits[0], R = kits[1] || L;
    const cols = [0, 1, 2].map((i) => [l || r, r || l].map((g, j) => new T.Color(skins[l ? j : 1].spec({ c: g[7][i] || g[7][0], r: .85 }).c)));
    K.skinned = [cols, at]; K.landMix((x, z) => lerp(f(l, x, z), f(r, x, z), at(x, z)), cols, at, any, (x, y, z) => lerp(l?.[8]?.mix?.(x, y, z) ?? 0, r?.[8]?.mix?.(x, y, z) ?? 0, at(x, z)), { r: o.r, e: o.e, cut: o.cut }); yield; void L; void R;
  }
  const ground = K.b.parts.splice(0); K.done = 0; const lay = (g, k, land) => skins[k].lay?.(g, land); const mine = new Set(kits[1]?.b.parts || []); let i = 0;
  for (const g of ground) { g.computeVertexNormals(); lay(g, 0, true); }
  for (const g of [...core, ...rest]) { lay(g, mine.has(g) ? 1 : 0, false); if (++i % 60 === 0) yield; }
  yield; K.b.parts.push(...ground, ...core); K.done = K.b.parts.length; Kit.prototype.core.call(K); K.b.parts.push(...rest); K.done = K.b.parts.length;
}
// a kit that gathers what the two places leave
export class Patch extends Kit {
  constructor(h, layer) { super(h, layer); this.h0 = h; }
  landMix(f, cols, at, g, mix, o) { // colours are mixed corner by corner afterwards
    super.land(g[0], g[1], g[2], g[3], g[4], g[5], f, ['#ff0000', '#00ff00', '#0000ff'], { ...o, mix }); const m = this.b.parts[this.b.parts.length - 1], C = m.attributes.color, P = m.attributes.position, c = new T.Color(), d = new T.Color();
    for (let i = 0; i < C.count; i += 3) { const k = at((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3), w = [C.getX(i), C.getY(i), C.getZ(i)]; c.setRGB(0, 0, 0); for (let j = 0; j < 3; j++) { d.copy(cols[j][0]).lerp(cols[j][1], k); c.r += d.r * w[j]; c.g += d.g * w[j]; c.b += d.b * w[j]; } for (let j = 0; j < 3; j++) C.setXYZ(i + j, c.r, c.g, c.b); }
  }
}

// ---------- weather: fourteen kinds, their colours follow the palette of the layer ----------
const WINDS = [
  ...[0, 1, 2, 3, 4, 6, 9, 10, 14].map((p) => LOOKS[p].wx),
  [{ v: [0, 9, 0], sway: [.1, .8, 0], size: [.018, .032], len: 18, shape: STREAK, ta: 4, tb: 1, hot: 1.5, k: .8, share: .7 }, { v: [.1, 1.2, 0], sway: [.5, .8, 0], size: [.07, .16], shape: GLINT, ta: 2, tb: 1, blink: 1, hot: 1.6 }], // rain that falls up
  [{ v: [-7, .4, .3], sway: [.2, 1, .5], size: [.03, .06], len: 20, shape: STREAK, ta: 3, tb: 1, hot: 1.6, share: .5 }, { v: [-1.6, .1, .1], sway: [.5, .6, .3], size: [.08, .24], shape: GLINT, ta: 1, tb: 2, blink: .9, hot: 1.5 }], // star wind
  [{ v: [.05, .5, 0], sway: [.5, 1, 0], size: [.14, .42], shape: BUBBLE, ta: 1, tb: 3, k: .9, share: .35 }, { v: [.2, -.35, .1], sway: [1.2, .9, .4], size: [.07, .15], shape: EMBER, ta: 2, tb: 3, blink: .9, hot: 1.6 }], // big slow bubbles and fireflies
  [{ v: [1.4, -.9, .2], sway: [1.1, 1, .2], size: [.12, .28], shape: PETAL, ta: 1, tb: 3, solid: .85, share: .6 }, { v: [2.2, -.2, .1], sway: [.7, .8, .3], size: [.05, .1], shape: DOT, ta: 2, tb: 1, hot: 1.3 }], // a storm of leaves
  [{ v: [.3, -.9, .1], sway: [.9, .7, .2], size: [.06, .16], shape: ASH, a: '#141018', b: '#54505c', solid: .95, k: .85, share: .5 }, { v: [.2, -2.6, 0], sway: [.3, 1.2, 0], size: [.05, .1], len: 5, shape: STREAK, ta: 4, tb: 2, hot: 2 }], // ash with falling sparks
];
void DOT; void FLAKE; const c = new T.Color(), looks = new Map();
// sky, lake, weather, light of layer i, in the shape of an entry of LOOKS
export const forget = () => looks.clear(); // another universe
export function deepLook(i) {
  let L = looks.get(i); if (L) return L; const z = viewOf(i), [a, b] = pairOf(i), A = LOOKS[a], B = LOOKS[b], u = (s) => dice(z.k, 20 + s), skin = coat(z, 0, i % 10), tint = (s) => { c.set(s); return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < .12 ? s : skin.card(s); };
  const list = WINDS[z.wind], wx = (typeof list === 'function' ? list(i % 10) : list).map((w) => ({ ...w, ...(w.a ? { a: tint(w.a) } : null), ...(w.b ? { b: tint(w.b) } : null) }));
  L = {
    open: A.open, sky: z.sky, lake: z.lake, rocks: B.rocks, cry: z.skin === 'gem' ? [1, 1, 1] : B.cry, surf: [Math.max(Math.min(A.surf[0], .45), z.skin === 'gem' ? .3 : 0), B.surf[1], Math.max(A.surf[2], B.surf[2], z.skin === 'cover' || z.skin === 'gem' ? .8 : 0), z.skin === 'neon' || z.skin === 'ember' ? 1 : u(3) < .4 ? 0 : B.surf[3]],
    falls: [0, 0, 0], bank: u(1) * .55, ray: .2 + u(2) * .7, hero: A.hero, hor: z.sky === DESERT ? -5 : undefined, px: z.sky === COSMOS && a === 8 ? 42 : 0, hx: z.sky === COSMOS && a === 8 ? -14 : 13,
    beat: a === 4 || b === 4 ? 1 : 0, storm: z.sky === STORM || z.lake === RAINY ? .9 : 0, wx, left: a,
  };
  if (looks.size > 30) looks.clear(); looks.set(i, L); return L;
}


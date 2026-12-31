// Forms and ranks without an end (see evrim.js for what they are). A later form takes one of the ten drawn bodies, dyes it in two colours of its own, gives it another skin and hangs
// new things on it; a rank only adds one more thing. Everything runs on the materials that exist already, so nothing is compiled while somebody plays.
import * as T from 'three';
import { lookOf, wornBy, WEAR, hex } from '../evrim.js';
import { Kit, Glow, G, S, A, FORMS, GD, leaf, horn, tube, shard, gemG, torusG, ringG, mat4 } from './forms.js';

const PI = Math.PI, TAU = PI * 2, D = PI / 180, { sin, cos } = Math, SRGB = T.SRGBColorSpace;
export const keyOf = (n, rank = 0) => n * 10 + rank, formAt = key => Math.floor(key / 10), rankAt = key => key % 10;

// ---------- dye: the colours of the drawing become two colours of the new form, light and dark stay as they were drawn ----------
const c0 = new T.Color(), q0 = {};
function dyer(from, L) {
  c0.set(from).getHSL(q0, SRGB); const h0 = q0.h, memo = {}, styles = new Map();
  const hx = (x) => memo[x] ??= (() => {
    c0.set(x).getHSL(q0, SRGB); let { h, s, l } = q0, d = h - h0; d -= Math.round(d);
    if (l > .95) return x; if (s < .24) { s = Math.min(.5, s + .24); h = L.h; } else h = Math.abs(d) < .14 ? L.h + d * .6 : L.h2 + d * .12;
    return '#' + c0.setHSL(h - Math.floor(h), s, l, SRGB).getHexString();
  })();
  return (s) => { if (typeof s === 'string') return hx(s); let r = styles.get(s); if (!r) { r = { ...s, c: hx(s.c), id: s.id === S.sun ? S.orb : s.id }; if (s.g) r.g = hx(s.g); if (s.id === S.sun) r.c = L.a; styles.set(s, r); } return r; };
}
// the shell of the bowl: six skins
const SKINS = [
  (L) => ({ c: hex(L.h, .5, .1), r: .2, id: S.void }), (L) => ({ c: hex(L.h, .9, .78), g: hex(L.h2, .8, .5), r: .1, id: S.ice, flat: 1 }), (L) => ({ c: hex(L.h, .3, .24), g: hex(L.h2, .4, .1), r: .7, id: S.crack, flat: 1 }),
  (L) => ({ c: hex(L.h, .85, .56), g: hex(L.h2, .7, .24), r: .3, m: .4, id: S.scale }), (L) => ({ c: hex(L.h, .95, .6), g: hex(L.h2, .9, .42), e: .4, r: .1, m: .1, id: S.gem, flat: 1 }), (L) => ({ c: hex(L.h, .9, .55), id: S.orb }),
];
const METAL = [GD, { c: '#eef3ff', g: '#96a6cc', r: .2, m: .75 }, { c: '#5a4c72', g: '#241a34', r: .28, m: .6 }];

// ---------- the things it can wear; k: solid parts, g: light. High ones sit above what the body has up there ----------
const jewel = (c, e = .6) => ({ c, e, r: .1, m: .1, id: S.gem, flat: 1 }), shine = (c, e = 2.2) => ({ c, e, r: .5 });
const DRESS = {
  moons: { k(k, L) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, R = 2.95 + i * .16, y = .55 + i * .28; k.on(i & 1 ? A.spinB : A.spin, .4 + i * .15, 0, [0, y, 0]); const x = sin(a) * R, z = cos(a) * R; k.sph(.25 - i * .03, i & 1 ? { c: L.a2, g: hex(L.h2, .7, .3), r: .6, e: .35 } : { c: L.a, g: hex(L.h, .7, .3), r: .6, e: .35 }, x, y, z, null, 14, 10); if (i !== 1) k.geo(torusG(.42, .035, 4, 24).scale(1, .5, 1).rotateZ(.4 - i * .4), shine(L.a2, 1.2), x, y, z); } },
    g(g, L) { for (let i = 0; i < 6; i++) g.quad(G.mote, [3 + (i % 3) * .16, .5 + (i % 4) * .25, 0], .09, L.a, 2.4, i * .161); } },
  rings: { k(k, L) { [[2.5, A.gyroA, L.a, 5], [2.86, A.gyroB, L.a2, 7]].forEach(([R, an, c, n], j) => { k.on(an, .35 + j * .15, 0, [0, 0, 0]); k.geo(ringG(R, .05, .09, 56), L.M); k.torus(R - .056, .03, shine(c, 2.4), 0, 0, 0, [PI / 2, 0, 0], 4, 56); for (let i = 0; i < n; i++) k.geo(gemG(.13), jewel(i & 1 ? L.a2 : L.a), sin(i / n * TAU) * R, 0, cos(i / n * TAU) * R, null, [1, 1.3, 1]); }); } },
  crown: { k(k, L) { const y = L.top; k.on(0, .7, 0, [0, y, 0]); k.torus(.62, .09, L.M, 0, y, 0, [PI / 2, 0, 0], 7, 26); k.torus(.62, .03, shine(L.a2), 0, y + .1, 0, [PI / 2, 0, 0], 4, 26); for (let i = 0; i < 8; i++) { const b = i & 1; k.rim(i / 8 * TAU, .62, y, .22).geo(leaf(.17, b ? .5 : .85, .06, .06, (t) => (1 - t) * (.8 + t), 5, 5), L.M).geo(gemG(b ? .07 : .11), jewel(b ? L.a2 : L.a, .9), 0, b ? .55 : .92, .06, null, [1, 1.3, 1]).end(); } },
    g(g, L) { g.quad(G.halo, [0, L.top + .4, 0], 1.3, L.a, .8, 5, .1); g.quad(G.star, [0, L.top + .95, .5], .9, '#ffffff', 1.4, .41); } },
  blades: { k(k, L) { k.on(A.spinB, .4, 0, [0, -.95, 0]); k.torus(1.75, .06, L.M, 0, -.95, 0, [PI / 2, 0, 0], 5, 40); for (let i = 0; i < 9; i++) k.at(sin(i / 9 * TAU) * 1.78, -.95, cos(i / 9 * TAU) * 1.78, i / 9 * TAU + .55, 1, 1.42).geo(leaf(.2, .95, .035, .35, (t) => (1 - t) * (.75 + t * .9), 6, 5), i % 3 ? L.M : jewel(L.a, .8)).end(); } },
  wings: { k(k, L) { for (const s of [-1, 1]) { const root = [s * 1.5, .75, -1.05]; k.on(A.wing, .5, 0, root); for (let i = 0; i < 6; i++) k.at(...root, s * .35, 1, -.12, -s * (.35 + i * .3)).geo(leaf(.24 - i * .015, 2.35 - i * .24, .045, .1, (t) => Math.pow(sin(PI * Math.min(1, t * .8 + .1)), .7) * (1 - t * .25), 7, 5), i & 1 ? jewel(L.a2, .55) : jewel(L.a, .5)).end(); k.sph(.22, L.M, ...root, null, 10, 8); } },
    g(g, L) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.quad(G.star, [s * (2.5 + i * .6), 2.4 - i * .7, -1.1], .6, '#ffffff', 1.3, i * .31 + (s > 0 ? .1 : .55)); } },
  petals: { k(k, L) { for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, f = cos(a) > .3; k.on(cos(a) > 0 ? A.front : A.back, .2 + i * .03, 1).rim(a, 1.55, -1.2, .68).geo(leaf(.44, f ? 1.02 : 1.55, .06, .34, undefined, 7, 6), i & 1 ? { c: L.a, g: hex(L.h, .8, .3), r: .35, m: .2 } : { c: L.a2, g: hex(L.h2, .8, .3), r: .35, m: .2 }).end(); } } },
  shards: { k(k, L) { for (let i = 0; i < 11; i++) { const a = i * 2.39996 + .4, R = 2.55 + (i % 3) * .3, y = -.5 + (i % 5) * .5; k.on(A.bob, .3 + i * .05).at(sin(a) * R, y, cos(a) * R, a, 1, .3 - (i % 4) * .2, (i % 3) * .3 - .3).geo(gemG(.2 + (i % 3) * .05), i % 3 ? jewel(L.a, .7) : jewel(L.a2, .8), 0, 0, 0, null, [.62, 1.9, .62]).end(); } } },
  horns: { k(k, L) { for (const s of [-1, 1]) { k.on(0, .4, 0, [s * 1.9, .2, -.4]); k.geo(horn([[s * 1.72, -.1, -.35], [s * 2.35, .1, -.55], [s * 2.95, .85, -.6], [s * 2.8, 1.75, -.4], [s * 2.25, 2.3, -.15]], .32, 16, 8, .75), { c: L.a, g: hex(L.h2, .5, .16), r: .3, m: .35, e: 0, e2: .9 }); for (const [x, y, z, r] of [[1.98, -.06, -.44, .3], [2.42, .16, -.56, .28], [2.75, .55, -.6, .25]]) k.torus(r, .045, L.M, s * x, y, z, [0, PI / 2, s * (.5 + x * .1)], 5, 16); } },
    g(g, L) { for (const s of [-1, 1]) g.quad(G.halo, [s * 2.25, 2.3, -.1], .6, L.a, 1.2, s + 2, .1); } },
  gear: { k(k, L) { k.on(A.spin, .35, 0, [0, -.5, 0]); k.geo(ringG(2.08, .11, .13, 40), L.M, 0, -.5, 0); k.torus(2.2, .035, shine(L.a), 0, -.5, 0, [PI / 2, 0, 0], 4, 44); for (let i = 0; i < 14; i++) k.rim(i / 14 * TAU, 2.3, -.5).box(.3, .24, .26, i % 2 ? L.M : { ...L.M, c: L.a }, 0, 0, 0, null, .05).end(); } },
  bolts: { k(k, L) { for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; k.on(0, .45, 1).rim(a, 2.04, -.05).cyl(.09, .13, .5, 8, L.M, 0, 0, 0).geo(gemG(.15), shine(L.a, 1.8), 0, .38, 0).end(); } },
    g(g, L) { const P = Array.from({ length: 6 }, (_, i) => { const a = (i + .5) / 6 * TAU; return [sin(a) * 2.04, .33, cos(a) * 2.04]; }); P.forEach((p, i) => { g.line(G.bolt, p, P[(i + 1) % 6], .085, L.a, 1.9, i * 2.3 + 1, .5); g.line(G.bolt, p, [0, 2.4, 0], .06, L.a2, 1.7, i * 1.7 + 9, .5); g.quad(G.halo, p, .4, L.a, .9, i); }); } },
  nebula: { g(g, L) { g.disc(G.disc, 2.05, 3.7, L.a, 1.2, .3, mat4(-.16, 0, -.1, 0, -.05, 0)); for (let i = 0; i < 12; i++) g.quad(G.mote, [2.2 + (i % 5) * .3, -.1 + (i % 4) * .1, 0], .075, i % 2 ? L.a : L.a2, 2.6, i * .083); } },
  flames: { g(g, L) { for (let i = 0; i < 11; i++) { const a = (180 + (i - 5) * 25) * D, b = Math.abs(i - 5); g.quad(G.flame, [sin(a) * 1.9, .02, cos(a) * 1.9], .44, i & 1 ? L.a2 : L.a, 1.5, i * .37 + .1, 0, [0, 1.35 - b * .12, 0]); } g.quad(G.halo, [0, .1, -1], 2.8, L.a, .5, 0, -1.6); } },
};
const TOP = [2.95, 3.15, 3.55, 3.2, 3.35, 3.2, 3.95, 3.85, 3.4, 3.6]; // where a crown clears each of the ten bodies

// ---------- one machine, ready for the crane ----------
const made = new Map();
export function formOf(key) {
  let F = made.get(key); if (F) return F;
  const n = formAt(key), L0 = lookOf(n), base = FORMS[L0.shape], worn = wornBy(n, rankAt(key)).map((i) => DRESS[WEAR[i].id]);
  if (!worn.length) F = { ...base, base };
  else {
    const L = { ...L0, M: METAL[L0.metal], top: TOP[L0.shape], a: L0.own ? base.glow : L0.a }, dye = L0.own ? null : dyer(base.glow, L), skin = L0.own ? null : SKINS[L0.skin](L);
    F = { base, glow: L.a, glow2: L0.own ? base.glow2 : L.a2, paint: L0.own ? base.paint : { a: hex(L.h, .62, .52), d: hex(L.h2, .45, .16), r: .3, m: .4, k: L.paint }, dye,
      *body(k) { k.dye = dye; k.skin = skin; yield* base.body(k); k.dye = k.skin = null; for (const w of worn) if (w.k) { yield; w.k(k, L); } },
      light(g) { g.dye = dye; base.light?.(g); g.dye = null; for (const w of worn) w.g?.(g, L); },
      cable(k) { k.dye = dye; base.cable(k); k.dye = null; }, mast: base.mast && function* (k) { k.dye = dye; yield* base.mast(k); k.dye = null; }, boom: base.boom && function* (k) { k.dye = dye; yield* base.boom(k); k.dye = null; } };
  }
  made.set(key, F); if (made.size > 12) made.delete(made.keys().next().value); return F;
}
// Builds a form in small steps, so a phone never drops a frame for it: next() does one step and says whether it is finished.
export function formJob(key) {
  const F = formOf(key), out = {}, steps = function* () {
    const k = new Kit(); yield* F.body(k); yield; out.body = yield* k.merge(); k.on(); F.cable(k); yield; out.cable = yield* k.merge();
    if (F.mast) { k.on(); yield* F.mast(k); yield; out.mast = yield* k.merge(); } if (F.boom) { k.on(); yield* F.boom(k); yield; out.boom = yield* k.merge(); } yield; const g = new Glow(); F.light?.(g); out.light = g.build(); out.lit = !!F.light;
  }();
  return { out, next: () => steps.next().done };
}

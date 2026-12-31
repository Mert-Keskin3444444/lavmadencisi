import * as T from 'three';
import { lerp, ss, clamp } from '../util.js';

// Below layer 100 the scenery wears another coat in every zone. The scenes keep their own code: every colour and material they ask for goes through one of these first.
// No new shader: a coat only changes the numbers that are baked into the mesh (colour, rough, metal, own light, id).
const c = new T.Color(), d = new T.Color(), q = { h: 0, s: 0, l: 0 }, wrap = (h) => ((h % 1) + 1) % 1;
const luma = (k) => .2126 * k.r + .7152 * k.g + .0722 * k.b;
// a number in 0..1 that belongs to a colour, so that everything made of one stuff gets the same coat
const chance = (s) => { let a = 2166136261; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619); a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); return ((a ^ a >>> 15) >>> 0) / 4294967296; };
// turns the hue and keeps most of the brightness (a yellow that becomes blue would look black otherwise)
// the hues of the zones are written the way the eye sees them; colours are reckoned with in linear light, where they lie elsewhere (orange above all)
export const linear = (h) => { c.setHSL(wrap(h), 1, .5, T.SRGBColorSpace).getHSL(q); return q.h; };
export const swing = (k, h, s = 1, l = 1) => { const y = luma(k); k.getHSL(q); k.setHSL(wrap(q.h + h), Math.min(1, q.s * s), clamp(q.l * l)); const f = ((y * l + .002) / (luma(k) + .002)) ** .55; k.multiplyScalar(f); const m = Math.max(k.r, k.g, k.b); if (m > 1) { const w = Math.min(.6, (m - 1) * .5); k.multiplyScalar(1 / m); k.lerp(d.setRGB(1, 1, 1), w); } return k; };
const hsl = (h, s, l) => c.setHSL(wrap(h), clamp(s), clamp(l));
const lum = (s) => { c.set(s); return Math.sqrt(luma(c)); }; // 0 black .. 1 white, evenly spread for the eye
const mode = (id) => Math.floor((id || 0) / 4), GEM = 4, PULSE = 1;

// z: the zone, turn: how far the colours of the scene are swung, seed: number of the layer in its zone
export function coat(z, turn, seed) {
  const H = linear(z.hue), S = z.sat, W = linear(z.hue + (seed % 2 ? .42 : .55)), seen = new Map(), kind = z.skin;
  const own = (s, sat = 1, l = 1) => swing(c.set(s), turn, S * sat, l);
  const glow = (s) => ({ duo: () => hsl(chance(s) < .5 ? H : W, 1, .62), ghost: () => hsl(H, .7, .75), neon: () => hsl(chance(s) < .5 ? H : W, 1, .6), rain: () => hsl(chance(s) + H, 1, .62) }[kind]?.() || own(s)).clone();
  // light = colour asked for, o = the part's {r, m, e, id}; the answer is a colour and what to change in o
  const make = {
    own: (s) => [own(s)],
    gem: (s, o, k) => (k < .62 && !o.id ? [hsl(H + (k - .3) * .22, .9 * Math.min(1, S + .1), .34 + lum(s) * .34), { r: .12, m: 0, id: GEM * 4 }] : [own(s, 1, .8), { r: .3 }]),
    metal: (s, o, k) => { const l = lum(s); return k < .24 ? [hsl(H + .5, .16, .05 + l * .16), { r: .42, m: .75 }] : [hsl(H + (l - .5) * .05, .62 * S, .1 + l * .62), { r: .24, m: .82 }]; },
    pale: (s, o, k) => { const l = lum(s); return k < .16 ? [hsl(.115, .8, .3 + l * .3), { r: .3, m: .75 }] : [hsl(H + (1 - l) * .06, .5 * S * (1.15 - l), .34 + l * .56), { r: .38, m: 0 }]; },
    neon: (s, o, k) => { const l = lum(s); return k < .26 ? [hsl(k < .13 ? H : W, 1, .56), { r: .4, m: 0, e: 1.5, id: PULSE * 4 }] : [hsl(H + .06, .55, .02 + l * .085), { r: .3, m: .35 }]; },
    ember: (s, o, k) => { const l = lum(s); return [hsl(H + (k - .5) * .05, .5 * S, .04 + l * .2), { r: .8, m: 0 }]; },
    cover: (s) => [own(s, .85, .9), { r: .85, m: 0 }],
    ghost: (s, o, k) => { const l = lum(s); return [hsl(H + (k - .5) * .1, .55 * S, .2 + l * .55), { r: .35, m: 0, e: Math.max(o.e || 0, .22 + l * .3), id: PULSE * 4 }]; },
    duo: (s, o, k) => { const l = lum(s); return [hsl(k < .32 ? W : H, .82, .05 + l * .55)]; },
    rain: (s) => [own(s, 1.1)],
  }[kind];
  const one = (s, o) => { const id = s + '|' + (o.id || 0) + (o.e ? 'e' : ''); let a = seen.get(id); if (!a) { const k = chance(String(s)); if (o.e > .3 && mode(o.id) !== GEM) a = ['#' + glow(String(s)).getHexString(), null]; else { const [n, x] = make(String(s), o, k); a = ['#' + n.getHexString(), x || null]; } seen.set(id, a); } return a; };
  const api = {
    // material of a part; parts that wear a tint of the palette keep it, so that they follow the sky
    spec(s) {
      if (s.id % 4 && kind !== 'gem') return s; // eslint-disable-line
      const [a, x] = one(s.c, s), g = s.g ? one(s.g, s)[0] : null; return { ...s, ...(s.id % 4 ? null : x), c: a, ...(g ? { g } : null) };
    },
    // colour of a card of light
    card(s) { return typeof s === 'string' ? '#' + glow(s).getHexString() : s; },
    // what lies on the parts: done per corner, after the part has its place in the world
    lay: { cover: 1, ember: 1, rain: 1 }[kind] ? (g, land) => {
      const P = g.attributes.position, C = g.attributes.color, M = g.attributes.aMat, N = g.attributes.normal, n = P.count; if (mode(M.getW(0)) === GEM) return;
      if (kind === 'cover') { hsl(H, .85 * S, seed % 3 === 1 ? .7 : .58); const R = c.r, G = c.g, B = c.b; for (let i = 0; i < n; i++) { const u = ss(.42, .74, N.getY(i)) * (M.getZ(i) > .3 ? 0 : .94); if (u) { C.setXYZ(i, lerp(C.getX(i), R, u), lerp(C.getY(i), G, u), lerp(C.getZ(i), B, u)); M.setX(i, lerp(M.getX(i), .7, u)); } } return; }
      if (kind === 'ember') { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const y = P.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; } if (hi - lo < (land ? 0 : .35)) return; hsl(H, 1, .56); const R = c.r, G = c.g, B = c.b; for (let i = 0; i < n; i++) { const u = land ? ss(-2.6, -5.5, P.getY(i)) : (1 - (P.getY(i) - lo) / (hi - lo)) ** 2.2; if (u > .02 && !M.getW(i)) { C.setXYZ(i, lerp(C.getX(i), R, u), lerp(C.getY(i), G, u), lerp(C.getZ(i), B, u)); M.setZ(i, Math.max(M.getZ(i), u * (land ? .9 : 1.5))); } } return; }
      for (let i = 0; i < n; i++) { if (M.getW(i) % 4) continue; c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); const y = luma(c); c.getHSL(q); const h = H + P.getX(i) * .024 + P.getY(i) * .05 + P.getZ(i) * .012; hsl(h, Math.max(.78, q.s), clamp(q.l, .06, .82)); const f = ((y + .004) / (luma(c) + .004)) ** .4; C.setXYZ(i, Math.min(1, c.r * f), Math.min(1, c.g * f), Math.min(1, c.b * f)); }
    } : null,
  };
  return api;
}

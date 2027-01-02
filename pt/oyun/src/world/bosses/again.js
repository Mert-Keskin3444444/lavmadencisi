import * as T from 'three';
import { ID, TAU, HALF, slab } from './kit.js';
import { clamp, lerp, ss } from '../util.js';

// A guardian that comes back from below layer 100: the same bones and moves in a new coat, with armour, floating shards and one star for every hundred layers it has survived.
// B = bossAt(layer): rock (light colour of the coat), dark, glow, skin, star. Everything is baked into the one mesh of the guardian, no new material.
const c = new T.Color(), d = new T.Color(), q = { h: 0, s: 0, l: 0 }, luma = (k) => .2126 * k.r + .7152 * k.g + .0722 * k.b;
const chance = (s) => { let a = 2166136261; for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619); a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); return ((a ^ a >>> 15) >>> 0) / 4294967296; };
const five = (R, r = R * .46) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + HALF, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k]; });

export function dress(s, B) {
  const A = new T.Color(B.rock), K = new T.Color(B.dark), G = new T.Color(B.glow), hot = G.clone().lerp(new T.Color('#ffffff'), .45), seen = new Map(), kind = B.skin; let bare = false;
  const X = { gem: { r: .14, m: .1 }, metal: { r: .26, m: .85 }, neon: { r: .3, m: .3, v: 1 }, ember: { v: 1, r: .85 }, ghost: { r: .4 }, pale: { r: .4 }, cover: { r: .8 }, rain: { r: .4 } }[kind] || {};
  const paint = (hex) => { let o = seen.get(hex); if (o) return o; c.set(hex); const l = Math.sqrt(luma(c)), k = chance(String(hex)); c.getHSL(q); // bones, teeth and white cloth stay light
    d.copy(K).lerp(A, ss(.06, .72, l)); if (q.s < .45 && l > .72) d.lerp(new T.Color('#fff6e8'), .55); if (k < .2) d.lerp(G, .4).multiplyScalar(kind === 'neon' ? .35 : .8); if (l < .16) d.multiplyScalar(.5); seen.set(hex, o = '#' + d.getHexString()); return o; };
  const shine = (hex, k) => { c.set(hex); return '#' + d.copy(G).lerp(hot, clamp(luma(c) * k)).getHexString(); };
  const spec = (p) => (bare ? p : (p.e || 0) > .45 ? { ...p, c: shine(p.c, 1.1), ...(p.g ? { g: shine(p.g, .5) } : null) } : { ...p, c: paint(p.c), ...(p.g ? { g: paint(p.g) } : null), ...(p.r === undefined || p.m ? null : X), ...(kind === 'ghost' ? { e: Math.max(p.e || 0, .3), id: p.id || ID.pulse } : null) });
  const bake = s.bake.bind(s), spot = s.spot.bind(s);
  s.bake = (g, p, x, y, z, r, k, list) => { bake(g, spec(p), x, y, z, r, k, list); const o = list[list.length - 1]; if (!bare && !(p.e > .45) && list === s.parts) {
    if (kind === 'cover') { c.set('#ffffff').lerp(A, .15); for (let i = 0; i < o.n; i++) { const u = ss(.45, .8, o.nor[i * 3 + 1]); for (let j = 0; j < 3; j++) o.col[i * 3 + j] = lerp(o.col[i * 3 + j], [c.r, c.g, c.b][j], u * .9); } }
    if (kind === 'rain') for (let i = 0; i < o.n; i++) { const y1 = Math.sqrt(luma(d.setRGB(o.col[i * 3], o.col[i * 3 + 1], o.col[i * 3 + 2]))); c.setHSL(((o.pos[i * 3] * .05 + o.pos[i * 3 + 1] * .11) % 1 + 1) % 1, .85, clamp(.06 + y1 * .55)); o.col[i * 3] = c.r; o.col[i * 3 + 1] = c.g; o.col[i * 3 + 2] = c.b; }
  } return s; };
  s.spot = (b, x, y, z, size, col, ch, kind2) => spot(b, x, y, z, size, shine(col, .6), ch, kind2);
  // after the body is made: shoulder plates, a crest of stars over the head, shards that circle the chest
  return (D) => {
    bare = true; const n = B.star, P = { c: '#' + d.copy(A).lerp(new T.Color('#ffffff'), .25).getHexString(), g: '#' + d.copy(K).multiplyScalar(.7).getHexString(), r: .28, m: .7 }, E = { c: '#' + hot.getHexString(), g: B.glow, e: 2.2, r: .3, id: ID.pulse }, Q = (e) => ({ c: '#fff6c8', g: '#ffc02e', e, r: .3, id: ID.pulse }), top = D.h + .35;
    for (const [b, S] of [['armL', -1], ['armR', 1]]) { const j = s.bones[s.idx[b]]; if (!j) continue; s.on(b); const m = Math.min(3, 1 + (n >> 1)); for (let k = 0; k < m; k++) s.slab([[-.75, -.35], [.75, -.35], [.62, .3], [0, .75], [-.62, .3]], k % 2 ? { ...P, m: .3 } : P, j.x + S * (.5 + k * .36), j.y + .75 - k * .34, j.z + .1, [-HALF * .55, S * HALF, S * (.35 + k * .28)], .16, .05, [1.15 - k * .12, 1.15 - k * .1, 1]); s.gem(.2, 1.1 + Math.min(1, n * .12), E, j.x + S * .55, j.y + 1.05, j.z, [-.15, 0, S * -.45], 5); }
    const w = Math.max(...s.bones.map((b) => Math.abs(b.x))), R = clamp(w + .9, 3.2, 5.2), Y = D.heart, many = 3 + Math.min(6, n); s.bone('xring', null, 0, Y, -.3); s.on('xring'); for (let k = 0; k < many; k++) { const a = k / many * TAU, x = Math.cos(a) * R, z = -.3 + Math.sin(a) * R * .8, y = Y + (k % 2 ? .8 : -.7); s.gem(.3, 1.25, k % 2 ? E : P, x, y - .6, z, [0, -a, .25], 5); s.gem(.16, .5, k % 2 ? P : E, x, y - 1.15, z, [.1, a, -.25], 4); }
    // five small stars make a big one; more than five big ones are written as spikes around the middle one
    const big = Math.min(5, Math.floor(n / 5)), small = n > 29 ? 0 : n % 5, row = [...Array(big).fill(.62), ...Array(small).fill(.4)], m = row.length; s.bone('xcrest', null, 0, top, -.2); s.on('xcrest'); row.forEach((r, k) => { const a = (k - (m - 1) / 2) * .3, x = Math.sin(a) * 3.4, y = top + (Math.cos(a) - 1) * 3.4; s.slab(five(r), Q(1.7), x, y, -.2, [0, 0, -a], .16, .05); s.spot('xcrest', x, y, 0, r * 2.6, '#ffc02e', 0, 0); }); if (n > 29) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; s.cone(.12, .8, 4, E, Math.cos(a) * .9, top + Math.sin(a) * .9, -.35, [0, 0, a - HALF]); }
  };
}

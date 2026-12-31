import { RING } from './decals.js';
import { BLAST } from './blast.js';
import { GLOW } from './particles.js';
import { eruptLook } from '../world/eruption.js';
import { dice } from './show.js';

// What flies around the column of an eruption that has a look (world/eruption.js): towers of light around the mound, then rings and pictures of stars that rise behind the camera on its way out.
// Times are those of the shot in world/rig.js: it breaks out after 1.02 s and the camera leaves for 118 units within the next 1.98 s.
const DOWN = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0]; // right, up and towards the player for a camera that looks down the throat
const high = (t) => { const k = Math.max(0, (t - 1.02) / 1.98); return 6.2 + k * k * (1.9 - 0.9 * k) * 118; };
export function createErupt({ glow, rings, blasts, show, camera, num, now, ground }) {
  const hue = (h, w = 0) => { const f = (n) => { const k = (n + (((h % 1) + 1) % 1) * 12) % 12; return Math.max(0.05, 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0) * 2 + w, f(8) * 1.8 + w, f(4) * 2.1 + w]; };
  return function erupt(n, calm) {
    const o = eruptLook(n); if (!o) return null; const t0 = now(), d = dice(n * 7 + 5), a = hue(o.h, 0.15), b = hue(o.h2, 0.2), X = 0, Z = 5, TAU = Math.PI * 2;
    if (!calm) {
      // the ground lets go: towers of light, one after the other around the hill
      for (let i = 0; i < o.towers; i++) { const w = i / o.towers * TAU * o.turn + 0.6, x = -1.5 + Math.cos(w) * 8.2, z = -0.6 + Math.sin(w) * 5.4, c = i & 1 ? b : a, t = t0 + 0.42 + i * 0.5 / o.towers; blasts.add(t, x, ground(x, z) - 0.4, z, 0.8, 22 + d() * 14, 1.1, BLAST.COLUMN, c[0], c[1], c[2]); rings.add(t, x, ground(x, z) + 0.2, z, 0, 1, 0, 0.3, 3.4, 0.6, RING.BLAST, c[0], c[1], c[2], 1); }
      blasts.add(t0 + 1.02, -1.5, 0, -0.5, 1.5, 19, 0.5, BLAST.DOME, b[0] * 0.3, b[1] * 0.3, b[2] * 0.3);
      for (let i = 0; i < o.rings; i++) { const u = 1.32 + i * 1.05 / o.rings, c = i & 1 ? b : a, y = high(u) - 15, s = 9 + d() * 7; for (let j = 0; j <= o.pairs; j++) rings.add(t0 + u + j * 0.05, X, y - j * 3, Z, 0, 1, 0, 1.5, s + j * 4, 0.75, RING.BLAST, c[0], c[1], c[2], 1); }
      // a thread of sparks winds up the throat, as many as the column has arms
      const arms = Math.min(4, o.arms); for (let i = 0, m = num(150); i < m; i++) { const u = 1.05 + i / m * 1.35, w = (i % arms) / arms * TAU + u * 7 * o.turn, r = 4.6 + d() * 0.8, c = i % 3 ? a : b, co = Math.cos(w), si = Math.sin(w); glow.add(X + co * r, high(u) - 11 - d() * 6, Z + si * r, t0 + u, -si * 7 * o.turn, 16, co * 7 * o.turn, 0.55 + d() * 0.4, c[0] + 0.4, c[1] + 0.4, c[2] + 0.4, 1, 0.55 + d() * 0.6, 0.12, 0, 0.5, d(), 0, 0, i % 4 ? GLOW.STAR : GLOW.STREAK, true); }
    }
    show(n * 104729 + 11, calm ? { n: Math.min(4, o.shells), tint: o.h, delay: 0.3 } : { n: o.shells, tint: o.h2, size: 1.5, eyes: DOWN, path: (i, m, r) => { const u = 1.3 + i * 0.95 / m, w = i * 2.4 + r() * 1.2, q = 5 + r() * 3; return [t0 + u, X + Math.cos(w) * q, high(u) - 17, Z + Math.sin(w) * q]; } });
    return o;
  };
}

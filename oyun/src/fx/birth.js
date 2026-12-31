// How the machine is born again, never twice the same way. Before the flash light pours into it (seven ways), at the flash a picture of stars bursts out of it (every shape of show.js,
// two or three layers, turned and sized by the seed), and rings and pillars follow. Uses the particles that exist already: no new shader, no new object.
import { GLOW } from './particles.js';
import { RING } from './decals.js';
import { BLAST } from './blast.js';
import { SHAPES, O, dice } from './show.js';

const TAU = Math.PI * 2, { sin, cos, max } = Math;
const lit = (c, w = 0) => { const l = max(c.r, c.g, c.b, 0.25); return [c.r / l * 1.9 + w, c.g / l * 1.9 + w, c.b / l * 1.9 + w]; };

export function createBirth({ glow, rings, blasts, camera, num, now, ground }) {
  const R = Math.random, q = [0, 0, 0];
  // a point of light that flies from a, b, c to x, y, z and arrives at time t1
  function fly(a, b, c, x, y, z, t1, life, h, size, kind) { glow.add(a, b, c, t1 - life, (x - a) / life, (y - b) / life, (z - c) / life, life, h[0], h[1], h[2], 1, size, size * 0.4, 0, 0, R(), 0, 0, kind, true); }
  const WAYS = [
    (i, m, d) => { const a = i / m * TAU * 5, k = i / m; return [sin(a) * 6.5, -2.5 + k * 7, cos(a) * 6.5, 0.55 * (1 - k)]; }, // a spiral that climbs
    (i, m, d) => { const a = d() * TAU, r = 1 + d() * 4.5; return [sin(a) * r, 8 + d() * 4, cos(a) * r, d() * 0.75]; }, // rain of stars
    (i, m, d) => { const a = (i % 9) / 9 * TAU, k = i / m; return [sin(a) * 5.5, -4.2, cos(a) * 5.5, k * 0.7]; }, // nine springs from the ground
    (i, m, d) => { const p = i % 2 ? 1 : -1, k = i / m, a = k * TAU * 2.5; return [p * cos(a) * 3.2, -4 + k * 13, p * sin(a) * 3.2, Math.abs(k - 0.35) * 0.9]; }, // two strands around each other
    (i, m, d) => { const y = 1 - (i + 0.5) / m * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = i % 3; return [cos(a) * r * 6.5, y * 6.5, sin(a) * r * 6.5, k * 0.3]; }, // three hollow balls, one after the other
    (i, m, d) => { const n = 5, a = (i % n) / n * TAU + 0.3, k = Math.floor(i / n) / (m / n); return [sin(a) * (4 + k * 6), 1.5 + k * 5, cos(a) * (4 + k * 6) * 0.8, k * 0.65]; }, // five arms
    (i, m, d) => { const s = i % 2 ? 1 : -1, k = i / m; return [s * 9, -1 + sin(k * TAU * 2) * 3.4, -2 + cos(k * TAU * 2) * 3.4, k * 0.7]; }, // from both sides
  ];
  function gather(x, y, z, A, B, seed, sec) {
    const d = dice(seed), way = WAYS[seed % WAYS.length], m = num(110), t1 = now() + sec, a = lit(A, 0.15), b = lit(B, 0.15), life = 0.62;
    for (let i = 0; i < m; i++) { const p = way(i, m, d); fly(x + p[0], max(0.3, y + p[1]), z + p[2], x, y, z, t1 - Math.min(sec - life, p[3]), life, i % 3 ? a : b, i % 4 ? 0.22 : 0.8, i % 4 ? GLOW.STREAK : GLOW.STAR); }
    for (let i = 0; i < 4; i++) glow.add(x, y, z, t1 - 0.9 + i * 0.22, 0, 0, 0, 0.3, a[0] * 0.8, a[1] * 0.8, a[2] * 0.8, 0.8, 1 + i * 0.7, 2 + i, 0, 0, R(), 0, 0, GLOW.SOFT, true);
    camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; for (let i = 0; i < 3; i++) rings.add(t1 - 0.85 + i * 0.27, x, y, z, e[8], e[9], e[10], 5.5 - i, 0.5, 0.34, RING.SOFT, b[0], b[1], b[2], 0.9); // closing rings
  }
  function burst(x, y, z, B, seed) {
    const d = dice(seed + 5), t = now(), a = lit(B, 0.1), w = [2.1, 2, 1.7], fl = ground(x, z), first = Math.floor(d() * SHAPES.length), hop = 1 + Math.floor(d() * (SHAPES.length - 1)), n = 2 + (seed % 2);
    camera.updateMatrixWorld(); const e = camera.matrixWorld.elements;
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 3; j++) q[j] = d(); const draw = SHAPES[(first + k * hop) % SHAPES.length], m = num(70), S = (4.6 - k * 1.1) * 2.6, tw = (d() - 0.5) * 0.9, c = cos(tw), s = sin(tw), h = k % 2 ? w : a, life = 1.25 + k * 0.25;
      for (let i = 0; i < m; i++) { draw(i, m, q); const u = (O[0] * c - O[1] * s) * S, v = (O[0] * s + O[1] * c) * S, f = O[2] * S * 0.4; glow.add(x, y, z, t + 0.03 + k * 0.13, e[0] * u + e[4] * v + e[8] * f, e[1] * u + e[5] * v + e[9] * f, e[2] * u + e[6] * v + e[10] * f, life * (0.8 + d() * 0.3), h[0], h[1], h[2], 1, i % 3 ? 0.55 : 0.95, 0.14, 0.4, 2.6, R(), 0, 0, i % 3 ? GLOW.STREAK : GLOW.STAR, true); }
    }
    const extra = seed % 5;
    if (extra === 0) for (let i = 0; i < 5; i++) rings.add(t + 0.1 + i * 0.09, x, fl + 0.4 + i * 1.7, z, 0, 1, 0, 0.6, 3.6 - i * 0.4, 0.7, RING.SOFT, a[0], a[1], a[2], 1); // rings climb up a tower
    else if (extra === 1) for (let i = 0; i < 6; i++) { const g = i / 6 * TAU + d(); blasts.add(t + 0.12 + i * 0.05, x + sin(g) * 4.6, fl - 0.3, z + cos(g) * 4.6, 0.55, 9, 0.9, BLAST.COLUMN, a[0] * 0.6, a[1] * 0.6, a[2] * 0.6); } // six pillars around it
    else if (extra === 2) for (let i = 0; i < 4; i++) { const g = i / 4 * Math.PI; rings.add(t + 0.06 * i, x, y, z, sin(g), 0.35, cos(g), 0.8, 6.8, 0.95, RING.BLAST, i % 2 ? w[0] : a[0], i % 2 ? w[1] : a[1], i % 2 ? w[2] : a[2], 1); } // rings on every axis, like an atom
    else if (extra === 3) for (let i = 0, m = num(64); i < m; i++) { const g = i / m * TAU, r = 7 + (i % 2) * 4; glow.add(x, fl + 0.5, z, t + 0.05, sin(g) * r, 1.2 + (i % 4) * 0.8, cos(g) * r, 1.1, a[0], a[1], a[2], 1, 0.6, 0.15, 0, 1.4, R(), 0, 0, i % 2 ? GLOW.STAR : GLOW.SOFT, true); } // a wave over the ground
    else for (let i = 0, m = num(80); i < m; i++) { const g = i / m * TAU * 6, r = 1.2 + i / m * 3.6; glow.add(x + sin(g) * r, y - 0.5, z + cos(g) * r, t + i / m * 0.5, cos(g) * 5, 3 + i / m * 5, -sin(g) * 5, 1.2, i % 3 ? a[0] : w[0], i % 3 ? a[1] : w[1], i % 3 ? a[2] : w[2], 1, 0.6, 0.12, 0, 1.1, R(), 0, 0, GLOW.STAR, true); } // a whirl of stars
  }
  return { gather, burst };
}

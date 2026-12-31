// Fireworks without an end. A number is the whole script of a show: shapes, colours, sizes, order and places all come from it,
// so milestone 7 of the scoop looks the same for everybody and like nothing that was seen before. Uses the star particles that exist already: no new shader, no new object.
import * as THREE from 'three';
import { GLOW } from './particles.js';
import { RING } from './decals.js';

const TAU = Math.PI * 2, { sin, cos, PI, floor, min, max } = Math;
export function dice(seed) { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// a bright colour in light units, h = 0..1
const hue = (h, w = 0) => { const f = n => { const k = (n + (((h % 1) + 1) % 1) * 12) % 12; return max(0.06, 0.5 - 0.5 * max(-1, min(k - 3, 9 - k, 1))); }; return [f(0) * 2.1 + w, f(8) * 1.9 + w, f(4) * 2.2 + w]; };

// Each shape gives point i of m as x, y (towards the player's right and up) and z (towards the player), within about 1. q: random numbers of this one burst.
export const O = [0, 0, 0]; const put = (x, y, z = 0) => { O[0] = x; O[1] = y; O[2] = z; };
export const SHAPES = [
  (i, m) => { const y = 1 - (i + 0.5) / m * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; put(cos(a) * r, y, sin(a) * r); }, // ball
  (i, m, q) => { const a = i / m * TAU, t = q[0] * PI; put(cos(a), sin(a) * cos(t) * 0.9, sin(a) * sin(t)); }, // ring, tilted
  (i, m) => { const a = i / m * TAU; put(sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16 + 0.1); }, // heart
  (i, m, q) => { const n = 5 + floor(q[1] * 3), a = i / m * TAU + PI / 2, k = (a * n / TAU) % 1, r = 0.42 + 0.58 * Math.abs(1 - 2 * k); put(cos(a) * r, sin(a) * r); }, // star
  (i, m, q) => { const arms = 2 + floor(q[0] * 4), k = floor(i / arms) / (m / arms), a = (i % arms) / arms * TAU + k * (2.4 + q[1] * 3) * (q[2] < 0.5 ? 1 : -1); put(cos(a) * k, sin(a) * k); }, // galaxy
  (i, m, q) => { const n = 3 + floor(q[0] * 6), a = i / m * TAU, r = 0.25 + 0.75 * Math.abs(cos(a * n / 2)); put(cos(a) * r, sin(a) * r); }, // flower
  (i, m) => { const a = i / m * TAU, d = 1 + sin(a) ** 2; put(1.35 * cos(a) / d, 1.35 * sin(a) * cos(a) / d); }, // endless eight
  (i, m, q) => { if (i < m * 0.55) { const y = 1 - (i + 0.5) / (m * 0.55) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; put(cos(a) * r * 0.52, y * 0.52, sin(a) * r * 0.52); } else { const a = i / (m * 0.45) * TAU, t = 0.3 + q[0] * 0.5; put(cos(a) * 1.15, sin(a) * 0.32 + cos(a) * t * 0.6, sin(a)); } }, // planet with its ring
  (i, m, q) => { const n = 5 + floor(q[0] * 3), a = (i % n) / n * TAU + q[1] * 6, k = 0.25 + 0.75 * floor(i / n) / (m / n); put(cos(a) * k, 0.35 + sin(a) * k * 0.75, sin(a * 2) * 0.3 * k); }, // palm
  (i, m) => { const k = i / m, x = k * 2 - 1, up = 1 - Math.abs(((k * 5) % 1) * 2 - 1); if (i % 3) put(x, -0.35 + up * (0.55 + 0.3 * sin(k * PI))); else put(x, -0.42); }, // crown
  (i, m, q) => { const k = i / m, w = 1.5 + q[0] * 1.6; put(k * 2.4 - 1.2, sin(k * w * TAU + q[1] * 6) * 0.42 * (0.4 + k), cos(k * w * TAU) * 0.4); }, // dragon in the sky
  (i, m, q) => { const n = 3 + floor(q[0] * 5), k = i / m * n, a = floor(k), f = k - a, a0 = a / n * TAU + PI / 2, a1 = (a + 1) / n * TAU + PI / 2; put(cos(a0) * (1 - f) + cos(a1) * f, sin(a0) * (1 - f) + sin(a1) * f); }, // cut gem
  (i, m, q) => { const a = i / m * TAU, n = 2 + floor(q[0] * 5); put(cos(a) * 0.75 + cos(a * (n + 1)) * 0.3, sin(a) * 0.75 - sin(a * (n + 1)) * 0.3); }, // turning wheel
];
const FONT = { x: '00000 00000 10001 01010 00100 01010 10001', 0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110' };

// The mine dims while a show runs: one dark sheet right behind the stars, so they shine on any layer, however bright it is.
export function makeDusk() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying float v;void main(){v=position.y*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;varying float v;void main(){gl_FragColor=vec4(.012,.004,.03,k*(.42+.36*smoothstep(.1,.9,v)));}' }));
  m.frustumCulled = false; m.renderOrder = 31; m.matrixAutoUpdate = false; m.visible = false; return m;
}

export function createShow({ glow, rings, camera, num, now }) {
  const q = [0, 0, 0], R = Math.random;
  function rocket(t, x, y0, y1, z, T, c) {
    const v = (y1 - y0) / T; glow.add(x, y0, z, t, 0, v, 0, T, c[0] + 0.6, c[1] + 0.6, c[2] + 0.5, 1, 0.3, 0.16, 0, 0, R(), 0, 0, GLOW.STREAK, true);
    for (let i = 1, n = num(8); i < n; i++) glow.add(x + (R() - 0.5) * 0.12, y0 + (y1 - y0) * i / n, z, t + T * i / n, (R() - 0.5) * 0.7, -1.2, 0, 0.45 + R() * 0.3, 2, 1.2, 0.4, 0.9, 0.16, 0.04, 2, 1, R(), 0, 0, GLOW.SOFT, true);
  }
  // one shell opens at x, y, z: `draw` gives its points, e is the picture's own right / up / towards the player
  function shell(t, x, y, z, size, draw, m, c, c2, life, d, e) {
    glow.add(x, y, z, t, 0, 0, 0, 0.2, c[0] + 1, c[1] + 1, c[2] + 1, 1, size * 0.5, size * 0.9, 0, 0, R(), 0, 0, GLOW.FLASH, true); glow.add(x, y, z, t, 0, 0, 0, 0.7, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0.6, size * 0.9, size * 1.5, 0, 0, R(), 0, 0, GLOW.SOFT, true);
    const drag = 2.4, v = size * drag;
    for (let i = 0; i < m; i++) {
      draw(i, m, q); const w = i % 4 === 0, h = w ? c2 : c, a = O[0] * v, b = O[1] * v, f = O[2] * v * 0.7, l = life * (0.75 + d() * 0.35);
      glow.add(x, y, z, t + 0.02, e[0] * a + e[4] * b + e[8] * f, e[1] * a + e[5] * b + e[9] * f, e[2] * a + e[6] * b + e[10] * f, l, h[0], h[1], h[2], 1, w ? 1.15 : 0.78, 0.16, 1.5, drag, R(), 0, 0, w || i % 2 ? GLOW.STAR : GLOW.STREAK, true);
    }
  }
  const letters = text => { const dots = []; let ox = 0; for (const ch of text) { const f = FONT[ch]; if (!f) continue; f.split(' ').forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '1') dots.push([ox + i, 6 - j]); }); ox += 6; } const w = max(1, ox - 1); for (const p of dots) { p[0] = (p[0] - (w - 1) / 2) / 3.2; p[1] = (p[1] - 3) / 3.2; } return dots; };

  // path(i, n, dice) -> [time, x, y, z]: shells without rockets on a way of their own, eyes: the plane they are drawn in (right, up, towards the player). For the flight of an eruption.
  // seed: any whole number. n: how many shells (1..9). word: digits and x, written in stars. tint: 0..1, the colour the show is built around
  return function show(seed, { n = 3, word = '', tint, size = 1, delay = 0, path, eyes } = {}) {
    const d = dice(seed | 0), base = tint ?? d(), step = [0.5, 0.33, 0.12, 0.618][floor(d() * 4)], t0 = now() + delay, wide = min(1, camera.aspect / 1.3), first = floor(d() * SHAPES.length), hop = 1 + floor(d() * (SHAPES.length - 1)), order = floor(d() * 3);
    camera.updateMatrixWorld(); const e = eyes || camera.matrixWorld.elements;
    n = max(1, min(9, n));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) q[k] = d();
      const f = n > 1 ? i / (n - 1) * 2 - 1 : 0, side = order === 0 ? f : order === 1 ? (i % 2 ? 1 : -1) * (0.25 + 0.75 * i / n) : d() * 2 - 1; // left to right, from the middle outwards, or anywhere
      const x = 1 + side * 9.5 * wide, y = 6.4 + d() * 2.8 - Math.abs(side), z = -1 + d() * 3, T = 0.5 + d() * 0.2, t = t0 + i * (0.16 + d() * 0.1), c = hue(base + i * step), c2 = hue(base + i * step + 0.12, 0.7);
      if (path) { const p = path(i, n, d); shell(p[0], p[1], p[2], p[3], size * (2.5 + d() * 1.3), SHAPES[(first + i * hop) % SHAPES.length], num(54), c, c2, 0.9, d, e); continue; }
      rocket(t, x + (d() - 0.5), 0.6, y, z, T, c); shell(t + T, x, y, z, size * (2.5 + d() * 1.3), SHAPES[(first + i * hop) % SHAPES.length], num(54), c, c2, 1.45, d, e);
    }
    if (word) {
      const dots = letters(String(word)), c = hue(base, 0.25), c2 = [2.2, 1.9, 1.1], t = t0 + 0.16 * n + 0.45, x = 1, y = 8.6, z = 0, k = 1.35 * size * min(1, wide * 1.15);
      rocket(t - 0.45, x, 0.6, y, z, 0.45, c2); rings.add(t, x, y, z, e[8], e[9], e[10], 0.4, 6.5 * size, 0.8, RING.BLAST, 1.9, 1.4, 0.5, 1);
      glow.add(x, y, z, t, 0, 0, 0, 0.25, 2.4, 2, 1.2, 1, 3, 5, 0, 0, R(), 0, 0, GLOW.FLASH);
      dots.forEach((p, i) => { const a = p[0] * k * 5, b = p[1] * k * 5, h = i % 3 ? c2 : c; glow.add(x, y, z, t, e[0] * a + e[4] * b, e[1] * a + e[5] * b, e[2] * a + e[6] * b, 2 + d() * 0.25, h[0], h[1], h[2], 1, 0.62 * size, 0.3, 0, 5, R(), 0, 0, GLOW.STAR); });
    }
    return t0 + 0.2 * n + 0.6 + (word ? 1.6 : 0.7) - now(); // seconds until most of it has faded
  };
}

// What a universe looks like, reckoned from its number alone, so there is always another one. 0 is the universe everybody starts in.
// Names and laws are in adlar.js, numbers of the Süpernova in config.js. No text and no three.js here.
// One line for every first word of the names (UNI_A in adlar.js, same order): hue as the eye sees it, strength of colour, material the world is made of, hue of the second light
const LOOK = [
  [0.115, 1, 'gem', 0.03], [0.55, 0.35, 'metal', 0.62], [0.79, 0.9, 'duo', 0.33], [0.93, 0.9, 'cover', 0.52], [0.44, 1, 'neon', 0.86], [0.68, 0.6, 'ghost', 0.58], [0.6, 0.75, 'metal', 0.15], [0.51, 0.9, 'gem', 0.75], [0.96, 0.45, 'pale', 0.1], [0.09, 0.75, 'metal', 0.45], [0.62, 0.2, 'metal', 0.08],
  [0.3, 0.95, 'duo', 0.9], [0.61, 1, 'cover', 0.47], [0.21, 1, 'cover', 0.83], [0.015, 0.85, 'cover', 0.48], [0.37, 1, 'neon', 0.13], [0.005, 1, 'ember', 0.13], [0.75, 0.9, 'metal', 0.98], [0.53, 0.7, 'pale', 0.9], [0.12, 0.3, 'pale', 0.02], [0.72, 0.5, 'ghost', 0.95], [0.16, 1, 'neon', 0.6],
  [0.13, 0.95, 'ember', 0.98], [0.42, 0.8, 'gem', 0.12], [0.28, 0.85, 'cover', 0.07], [0.85, 0.9, 'rain', 0.4], [0.83, 0.8, 'cover', 0.1], [0.05, 1, 'ember', 0.7], [0.65, 0.4, 'ghost', 0.3], [0.54, 0.55, 'pale', 0.68], [0.15, 0.9, 'gem', 0.88]];
const wrap = (x) => ((x % 1) + 1) % 1;
export function hsl(h, s, l) { const f = (n) => { const k = (n + wrap(h) * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }

// The three universes offered after the n-th Süpernova (n from 1): never one that was offered before
export const offered = (n) => [0, 1, 2].map((i) => (Math.max(1, Math.floor(n)) - 1) * 3 + 1 + i);

const cache = new Map();
export function skyOf(n) {
  n = Math.max(0, Math.floor(+n || 0)); let o = cache.get(n); if (o) return o;
  if (!n) o = { n, h: 0.05, s: 1, skin: '', h2: 0.95, turn: 0, a: '#ff7a1c', b: '#ff3d6e', c: '#ffe2a0' };
  else {
    const m = n - 1, L = LOOK[m % LOOK.length], lap = Math.floor(m / LOOK.length), h = wrap(L[0] + lap * 0.061), h2 = wrap(L[3] + lap * 0.137), s = L[1]; // every round through the names moves on around the wheel
    o = { n, h, s, h2, skin: L[2], turn: wrap(h - 0.05), a: hsl(h, s, 0.56), b: hsl(h2, Math.max(0.55, s), 0.55), c: hsl(h, s * 0.8, 0.86) };
  }
  if (cache.size > 60) cache.clear(); cache.set(n, o); return o;
}

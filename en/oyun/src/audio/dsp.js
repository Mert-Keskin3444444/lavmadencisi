// Plain JS building blocks for the sample bank: noise, resonators, filters, oscillators, a hall.
import { makeRng, mtof, ifft } from './util.js';

export const SR = 48000;
export let rng = makeRng(90210);
export const R = (a, b) => a + (b - a) * rng();
export const len = s => Math.round(s * SR);
// a sample with its own fixed dice, so the order in which the bank is computed does not change it
export const own = (seed, f) => () => { const keep = rng; rng = makeRng(seed); try { return f(); } finally { rng = keep; } };

export function peak(d, p = 0.9) { const a = Array.isArray(d) ? d : [d]; let m = 1e-9; for (const x of a) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } const k = p / m; for (const x of a) for (let i = 0; i < x.length; i++) x[i] *= k; return d; }
export function rms(d, r = 0.2) { const a = Array.isArray(d) ? d : [d]; let s = 0, n = 0; for (const x of a) { for (let i = 0; i < x.length; i++) s += x[i] * x[i]; n += x.length; } const k = r / Math.sqrt(s / n + 1e-12); for (const x of a) for (let i = 0; i < x.length; i++) x[i] *= k; return d; }
export function edges(d, a = 0.0006, r = 0.012) { const na = Math.max(1, len(a)), nr = Math.min(d.length, len(r)); for (let i = 0; i < na; i++) d[i] *= i / na; for (let i = 0; i < nr; i++) d[d.length - 1 - i] *= i / nr; return d; }
export function drive(d, k) { const n = Math.tanh(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k) / n; return d; }

// damped sine added into d (wraps when loop is true). dec = seconds to -60 dB
export function ping(d, at, f, a, dec, ph = 0, loop = false) {
  const n = d.length, r = Math.pow(0.001, 1 / (dec * SR)), w = 2 * Math.PI * f / SR, c = r * Math.cos(w), s = r * Math.sin(w);
  let x = a * Math.cos(ph), y = a * Math.sin(ph), i = at | 0;
  const m = Math.min(loop ? n : n - i, len(dec * 1.15));
  for (let k = 0; k < m; k++) { d[i] += y; const t = x * c - y * s; y = x * s + y * c; x = t; if (++i >= n) i = 0; }
}
export function biquad(d, type, f, q = 0.707) {
  const w = 2 * Math.PI * f / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  let b0, b1, b2;
  if (type === 'lp') { b1 = 1 - cs; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + cs); b0 = b2 = (1 + cs) / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  b0 /= a0; b1 /= a0; b2 /= a0; const a1 = -2 * cs / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
  return d;
}
export const noise = (n, a = 1) => { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = (rng() * 2 - 1) * a; return d; };
export const expEnv = (d, dec, att = 0) => { const k = Math.pow(0.001, 1 / (dec * SR)), na = len(att); let e = 1; for (let i = 0; i < d.length; i++) { if (i < na) d[i] *= i / na; else { d[i] *= e; e *= k; } } return d; };
export const add = (d, x, g = 1, at = 0) => { for (let i = 0; i < x.length && i + at < d.length; i++) d[i + at] += x[i] * g; return d; };
export function seamless(make, sec, fade = 0.25) { const n = len(sec), f = len(fade), s = make(n + f), d = s.slice(0, n); for (let i = 0; i < f; i++) { const a = i / f; d[i] = s[i] * Math.sqrt(a) + s[n + i] * Math.sqrt(1 - a); } return d; }
export function sweep(sec, f0, f1, tau, dec) { const d = new Float32Array(len(sec)); let ph = 0; const k = Math.pow(0.001, 1 / (dec * SR)); let e = 1; for (let i = 0; i < d.length; i++) { ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-i / SR / tau)) / SR; d[i] = Math.sin(ph) * e; e *= k; } return d; }
export const modal = (sec, f, parts, click = 0, att = 0.0006) => { const d = new Float32Array(len(sec)); for (const [r, a, dec] of parts) if (f * r < 17000) ping(d, 0, f * r, a, dec, 0); if (click) add(d, expEnv(biquad(noise(len(0.012)), 'hp', 2500), 0.008), click); return peak(edges(d, att)); };

export function pink(n) { const d = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = rng() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = b0 + b1 + b2 + w * 0.1848; } return d; }
export function brown(n) { const d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { y = y * 0.996 + (rng() * 2 - 1) * 0.06; d[i] = y; } return biquad(d, 'hp', 28); }

export function pad(harm, count, cents, base = 60) {
  const n = 1 << 17, re = new Float64Array(n), im = new Float64Array(n), f0 = mtof(base);
  for (let h = 1; h <= count; h++) {
    const f = f0 * h, a = harm(h, f); if (a < 1e-4 || f > 15000) continue;
    const s = Math.max(0.35, (Math.pow(2, cents / 1200) - 1) * f * 0.5), bin = f * n / SR, sb = s * n / SR, w = Math.ceil(sb * 3), g = a / Math.sqrt(sb);
    for (let k = Math.max(1, Math.floor(bin - w)); k <= bin + w; k++) { const x = (k - bin) / sb, m = g * Math.exp(-0.5 * x * x); let p = rng() * 6.2832; re[k] += m * Math.cos(p); im[k] += m * Math.sin(p); p = rng() * 6.2832; re[n - k] += m * Math.cos(p); im[n - k] += m * Math.sin(p); }
  }
  ifft(re, im);
  return rms([Float32Array.from(re), Float32Array.from(im)], 0.2);
}
export const formant = (f, list) => list.reduce((s, [c, w, g]) => s + g * Math.exp(-Math.pow((f - c) / w, 2)), 0.06);

// ---------- moving parts ----------
const fn = v => (typeof v === 'function' ? v : () => v);
// envelope through points [time, value]; e = curve towards the next point (1 straight, above 1 late, below 1 early)
export const env = (...p) => t => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) { const a = p[i - 1], b = p[i]; let u = (t - a[0]) / (b[0] - a[0]); if (b[2]) u = Math.pow(u, b[2]); return a[1] + (b[1] - a[1]) * u; } return p[p.length - 1][1]; };
export const shape = (d, f) => { let a = f(0), b = a; for (let i = 0; i < d.length; i++) { const k = i & 31; if (!k) { a = b; b = f((i + 32) / SR); } d[i] *= a + (b - a) * k / 32; } return d; };
// state variable filter whose frequency and width may move
export function svf(d, mode, f, q = 0.7) {
  f = fn(f); q = fn(q); let a = 0, b = 0, k = 1, g1 = 0, g2 = 0, g3 = 0;
  for (let i = 0; i < d.length; i++) {
    if (!(i & 15)) { const t = i / SR, g = Math.tan(Math.PI * Math.min(Math.max(10, f(t)), SR * 0.45) / SR); k = 1 / q(t); g1 = 1 / (1 + g * (g + k)); g2 = g * g1; g3 = g * g2; }
    const x = d[i], v3 = x - b, v1 = g1 * a + g2 * v3, v2 = b + g2 * a + g3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    d[i] = mode === 'lp' ? v2 : mode === 'bp' ? k * v1 : x - k * v1 - v2;
  }
  return d;
}
// oscillators with a moving frequency; saw is band limited
export function saw(n, f, ph = rng()) { f = fn(f); const d = new Float32Array(n); let w = 0; for (let i = 0; i < n; i++) { if (!(i & 15)) w = f(i / SR) / SR; ph += w; if (ph >= 1) ph -= 1; let y = 2 * ph - 1; if (ph < w) { const x = ph / w; y -= x + x - x * x - 1; } else if (ph > 1 - w) { const x = (ph - 1) / w; y -= x * x + x + x + 1; } d[i] = y; } return d; }
export function tone(n, f, ph = 0) { f = fn(f); const d = new Float32Array(n); let w = 0; for (let i = 0; i < n; i++) { if (!(i & 15)) w = 2 * Math.PI * f(i / SR) / SR; ph += w; d[i] = Math.sin(ph); } return d; }
export const hush = (d, sec) => { const n = Math.min(d.length, len(sec)); for (let i = 0; i < n; i++) { const u = i / n; d[d.length - 1 - i] *= u * u * (3 - 2 * u); } return d; };
export const soft = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); return d; };
// eight-line hall, added to L and R in place
export function hall(L, Rr, wet, { t60 = 3, damp = 0.35, size = 1, lo = 90 } = {}) {
  const T = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2903].map(x => Math.round(x * size)), D = T.map(n => new Float32Array(n)), P = new Int32Array(8), S = new Float64Array(8), Q = new Float64Array(8), g = T.map(n => Math.pow(10, -3 * n / (SR * t60))), A = [new Float32Array(347), new Float32Array(521)], ap = [0, 0], c = 2 * Math.PI * lo / SR; let hl = 0, hr = 0;
  for (let i = 0; i < L.length; i++) {
    let x = L[i], y = Rr[i], u = A[0][ap[0]], v = A[1][ap[1]]; const ux = x - 0.6 * u, vy = y - 0.6 * v; A[0][ap[0]] = ux; A[1][ap[1]] = vy; x = u + 0.6 * ux; y = v + 0.6 * vy; if (++ap[0] === 347) ap[0] = 0; if (++ap[1] === 521) ap[1] = 0;
    let sum = 0; for (let k = 0; k < 8; k++) { S[k] += (1 - damp) * (D[k][P[k]] - S[k]); Q[k] = S[k] * g[k]; sum += Q[k]; } sum *= 0.25;
    for (let k = 0; k < 8; k++) { D[k][P[k]] = (k & 1 ? y : x) * 0.5 + Q[k] - sum; if (++P[k] === T[k]) P[k] = 0; }
    const a = Q[0] - Q[2] + Q[4] - Q[6], b = Q[1] - Q[3] + Q[5] - Q[7]; hl += c * (a - hl); hr += c * (b - hr); L[i] += wet * (a - hl); Rr[i] += wet * (b - hr);
  }
}

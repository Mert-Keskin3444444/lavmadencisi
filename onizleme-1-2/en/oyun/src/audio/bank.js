// Every sample is computed here once in plain JS (modal, granular and PADsynth synthesis), then played by cheap buffer sources.
import { makeRng, mtof, ifft } from './util.js';

export const SR = 48000;
const rng = makeRng(90210);
const R = (a, b) => a + (b - a) * rng();
const len = s => Math.round(s * SR);

function peak(d, p = 0.9) { const a = Array.isArray(d) ? d : [d]; let m = 1e-9; for (const x of a) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } const k = p / m; for (const x of a) for (let i = 0; i < x.length; i++) x[i] *= k; return d; }
function rms(d, r = 0.2) { const a = Array.isArray(d) ? d : [d]; let s = 0, n = 0; for (const x of a) { for (let i = 0; i < x.length; i++) s += x[i] * x[i]; n += x.length; } const k = r / Math.sqrt(s / n + 1e-12); for (const x of a) for (let i = 0; i < x.length; i++) x[i] *= k; return d; }
function edges(d, a = 0.0006, r = 0.012) { const na = Math.max(1, len(a)), nr = Math.min(d.length, len(r)); for (let i = 0; i < na; i++) d[i] *= i / na; for (let i = 0; i < nr; i++) d[d.length - 1 - i] *= i / nr; return d; }
function drive(d, k) { const n = Math.tanh(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k) / n; return d; }

// damped sine added into d (wraps when loop is true). dec = seconds to -60 dB
function ping(d, at, f, a, dec, ph = 0, loop = false) {
  const n = d.length, r = Math.pow(0.001, 1 / (dec * SR)), w = 2 * Math.PI * f / SR, c = r * Math.cos(w), s = r * Math.sin(w);
  let x = a * Math.cos(ph), y = a * Math.sin(ph), i = at | 0;
  const m = Math.min(loop ? n : n - i, len(dec * 1.15));
  for (let k = 0; k < m; k++) { d[i] += y; const t = x * c - y * s; y = x * s + y * c; x = t; if (++i >= n) i = 0; }
}
function biquad(d, type, f, q = 0.707) {
  const w = 2 * Math.PI * f / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  let b0, b1, b2;
  if (type === 'lp') { b1 = 1 - cs; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + cs); b0 = b2 = (1 + cs) / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  b0 /= a0; b1 /= a0; b2 /= a0; const a1 = -2 * cs / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; }
  return d;
}
const noise = (n, a = 1) => { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = (rng() * 2 - 1) * a; return d; };
const expEnv = (d, dec, att = 0) => { const k = Math.pow(0.001, 1 / (dec * SR)), na = len(att); let e = 1; for (let i = 0; i < d.length; i++) { if (i < na) d[i] *= i / na; else { d[i] *= e; e *= k; } } return d; };
const add = (d, x, g = 1, at = 0) => { for (let i = 0; i < x.length && i + at < d.length; i++) d[i + at] += x[i] * g; return d; };
function seamless(make, sec, fade = 0.25) { const n = len(sec), f = len(fade), s = make(n + f), d = s.slice(0, n); for (let i = 0; i < f; i++) { const a = i / f; d[i] = s[i] * Math.sqrt(a) + s[n + i] * Math.sqrt(1 - a); } return d; }
function sweep(sec, f0, f1, tau, dec) { const d = new Float32Array(len(sec)); let ph = 0; const k = Math.pow(0.001, 1 / (dec * SR)); let e = 1; for (let i = 0; i < d.length; i++) { ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-i / SR / tau)) / SR; d[i] = Math.sin(ph) * e; e *= k; } return d; }
const modal = (sec, f, parts, click = 0, att = 0.0006) => { const d = new Float32Array(len(sec)); for (const [r, a, dec] of parts) if (f * r < 17000) ping(d, 0, f * r, a, dec, 0); if (click) add(d, expEnv(biquad(noise(len(0.012)), 'hp', 2500), 0.008), click); return peak(edges(d, att)); };

function gem(v) {
  const j = () => 1 + R(-0.006, 0.006);
  const sets = [
    [[1, 1, 0.5], [1.004, 0.4, 0.62], [2.003, 0.34, 0.26], [2.76 * j(), 0.24, 0.17], [5.4 * j(), 0.14, 0.07], [8.1, 0.05, 0.03]],
    [[1, 1, 0.42], [0.9965, 0.35, 0.5], [2.01, 0.42, 0.22], [3.01 * j(), 0.2, 0.14], [4.17 * j(), 0.16, 0.09], [6.8, 0.07, 0.04]],
    [[1, 1, 0.58], [1.0025, 0.5, 0.7], [2.0, 0.2, 0.3], [3.93 * j(), 0.24, 0.1], [6.1 * j(), 0.08, 0.05]],
    [[1, 1, 0.36], [2.006, 0.5, 0.3], [2.004, 0.2, 0.34], [2.98 * j(), 0.12, 0.2], [5.05 * j(), 0.2, 0.06], [7.4, 0.07, 0.03]],
    [[1, 1, 0.46], [1.006, 0.3, 0.4], [2.7 * j(), 0.32, 0.2], [4.4 * j(), 0.12, 0.1], [5.9 * j(), 0.12, 0.05]],
  ];
  return modal(0.72, 1000, sets[v].map(([r, a, d]) => [r, r > 1.5 ? a * 1.45 : a, d]), 0.24 + 0.05 * v);
}
function grains(d, dR, count, opts, loop) {
  const n = d.length, { fLo, fHi, dLo, dHi, env } = opts;
  for (let g = 0; g < count; g++) {
    const u = rng(), at = Math.floor((env ? Math.pow(rng(), env) * 0.8 : rng()) * n), big = Math.pow(rng(), 5), a = (0.07 + 0.93 * big) * (env ? 1 - 0.75 * at / n : 1);
    const pan = R(0.15, 0.85), gl = a * Math.cos(pan * 1.57), gr = a * Math.sin(pan * 1.57), m = 2 + (u * 3 | 0);
    for (let k = 0; k < m; k++) { const f = fLo * Math.pow(fHi / fLo, rng()) * (1 - 0.45 * big), dec = R(dLo, dHi) * (1 + big), ph = R(0, 0.6); ping(d, at, f, gl * R(0.4, 1), dec, ph, loop); if (dR) ping(dR, at, f, gr * R(0.4, 1), dec, ph, loop); }
  }
}
function crunch() { const d = new Float32Array(len(0.34)); grains(d, null, 34, { fLo: 650, fHi: 5200, dLo: 0.006, dHi: 0.03, env: 1.7 }); add(d, expEnv(biquad(noise(len(0.2)), 'bp', R(900, 1500), 0.8), 0.14, 0.004), 0.7); add(d, sweep(0.12, 170, 75, 0.02, 0.12), 0.35); return peak(edges(biquad(d, 'hp', 60))); }
function crunchLoop(o, count, sec) { const L = new Float32Array(len(sec)), Rr = new Float32Array(len(sec)); grains(L, Rr, count, o, true); for (const d of [L, Rr]) { rms(biquad(d, 'hp', 220), 0.3); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i]); edges(d, 0.004, 0.004); } return rms([L, Rr], 0.16); }
function bubbles() {
  const n = len(9), L = new Float32Array(n), Rr = new Float32Array(n);
  for (let b = 0; b < 46; b++) {
    const f0 = 75 * Math.pow(5, rng()), up = R(1.35, 2.3), d = R(0.05, 0.2) * Math.pow(140 / f0, 0.3), m = len(d * 1.6), at = Math.floor(rng() * n), a = Math.pow(rng(), 1.6) * 0.9 + 0.1, p = rng() * 1.2 + 0.18;
    let ph = 0;
    for (let i = 0; i < m; i++) { const x = i / m, f = f0 * (1 + (up - 1) * x * x); ph += 2 * Math.PI * f / SR; const y = (Math.sin(ph) + 0.18 * Math.sin(2 * ph)) * a * Math.sin(Math.PI * Math.min(1, x * 6) / 2) * Math.pow(1 - x, 1.5), k = (at + i) % n; L[k] += y * Math.cos(p); Rr[k] += y * Math.sin(p); }
    if (rng() < 0.4) { const k = (at + m) % n; ping(L, k, f0 * up * 2.4, a * 0.25, 0.03, 0, true); ping(Rr, k, f0 * up * 2.4, a * 0.25, 0.03, 0, true); }
  }
  return rms([L, Rr], 0.12);
}
function pink(n) { const d = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = rng() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = b0 + b1 + b2 + w * 0.1848; } return d; }
function brown(n) { const d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { y = y * 0.996 + (rng() * 2 - 1) * 0.06; d[i] = y; } return biquad(d, 'hp', 28); }
function impulse() {
  const n = len(2.1), out = [];
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(n); let lp = 0, lo = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, k = 0.12 + 0.62 * Math.exp(-t * 2.6); lp += k * ((rng() * 2 - 1) - lp); lo += 0.025 * (lp - lo); d[i] = (lp - lo) * Math.exp(-t * 3.3) * Math.min(1, t / 0.018); }
    for (let r = 0; r < 14; r++) { const at = len(R(0.007, 0.075)); d[at] += R(-1, 1) * 1.6 * (1 - at / len(0.1)); }
    out.push(edges(d, 0.0005, 0.2));
  }
  return peak(out, 0.7);
}
function pad(harm, count, cents, base = 60) {
  const n = 1 << 17, re = new Float64Array(n), im = new Float64Array(n), f0 = mtof(base);
  for (let h = 1; h <= count; h++) {
    const f = f0 * h, a = harm(h, f); if (a < 1e-4 || f > 15000) continue;
    const s = Math.max(0.35, (Math.pow(2, cents / 1200) - 1) * f * 0.5), bin = f * n / SR, sb = s * n / SR, w = Math.ceil(sb * 3), g = a / Math.sqrt(sb);
    for (let k = Math.max(1, Math.floor(bin - w)); k <= bin + w; k++) { const x = (k - bin) / sb, m = g * Math.exp(-0.5 * x * x); let p = rng() * 6.2832; re[k] += m * Math.cos(p); im[k] += m * Math.sin(p); p = rng() * 6.2832; re[n - k] += m * Math.cos(p); im[n - k] += m * Math.sin(p); }
  }
  ifft(re, im);
  return rms([Float32Array.from(re), Float32Array.from(im)], 0.2);
}
const formant = (f, list) => list.reduce((s, [c, w, g]) => s + g * Math.exp(-Math.pow((f - c) / w, 2)), 0.06);
const harmonic = (sec, f, n, tilt, dec, dtilt, click) => modal(sec, f, Array.from({ length: n }, (_, i) => [(i + 1) * (1 + 0.0002 * i * i), Math.pow(i + 1, -tilt) * (i % 5 === 4 ? 0.4 : 1), dec * Math.pow(i + 1, -dtilt)]), click, 0.0012);
const shaker = (d, a, f) => peak(edges(expEnv(biquad(noise(len(d * 1.3)), 'hp', f), d, a), 0.001));

// saturated low end: the added harmonics carry the weight on small speakers
function blast(sec, f0, f1, tau, nz, lpTau) {
  const n = len(sec), d = sweep(sec, f0, f1, tau, sec * 0.8), b = brown(n); let y = 0, z = 0, x = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, k = 0.012 + 0.16 * Math.exp(-t / lpTau); y += k * (b[i] - y); z += k * (y - z); x = z * nz * Math.exp(-t * 3.2 / sec) * Math.min(1, t / 0.004); d[i] = Math.tanh((d[i] * 1.1 + x) * 2.6) * Math.min(1, Math.exp(-t * 2.6 / sec) * 1.6); }
  return peak(edges(biquad(biquad(d, 'hp', 85, 0.8), 'lp', 2600), 0.001, sec * 0.3));
}
const rumble = () => { const d = rms(biquad(seamless(brown, 5.3), 'lp', 420), 0.5); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 2.4); return rms(biquad(d, 'hp', 75, 0.6)); };

export const DEFS = {
  blast0: () => blast(1.7, 210, 52, 0.16, 5, 0.22), blast1: () => blast(1.5, 240, 60, 0.12, 7, 0.16), thud: () => blast(0.55, 230, 62, 0.05, 3, 0.06), rumble,
  white: () => rms(seamless(n => noise(n), 2.3)), pink: () => rms(seamless(pink, 4.1)), brown: () => rms(seamless(brown, 4.7)),
  ir: impulse,
  gem0: () => gem(0), gem1: () => gem(1), gem2: () => gem(2), gem3: () => gem(3), gem4: () => gem(4),
  bell: () => modal(1.7, 1000, [[1, 1, 1.35], [1.003, 0.5, 1.6], [2.001, 0.42, 0.9], [2.997, 0.18, 0.55], [4.01, 0.16, 0.4], [5.42, 0.12, 0.2], [6.8, 0.06, 0.1], [0.5, 0.12, 0.9]], 0.1, 0.0008),
  coin0: () => modal(0.6, 1000, [[1, 0.6, 0.4], [1.012, 0.4, 0.46], [2.41, 0.75, 0.34], [2.43, 0.45, 0.38], [3.9, 0.5, 0.26], [5.21, 0.32, 0.17], [7.3, 0.22, 0.09]], 0.25),
  coin1: () => modal(0.6, 1000, [[1, 0.6, 0.36], [0.989, 0.4, 0.42], [2.33, 0.7, 0.38], [3.62, 0.55, 0.24], [3.66, 0.35, 0.27], [5.6, 0.3, 0.15], [7.7, 0.2, 0.08]], 0.25),
  crunch0: crunch, crunch1: crunch, crunch2: crunch, crunch3: crunch, crunch4: crunch, crunch5: crunch,
  crunchLoop: () => crunchLoop({ fLo: 520, fHi: 5000, dLo: 0.005, dHi: 0.024 }, 620, 5.3),
  glassLoop: () => crunchLoop({ fLo: 1500, fHi: 7200, dLo: 0.02, dHi: 0.085 }, 190, 6.7),
  bubbles,
  clank0: () => { const d = modal(0.9, 310, [[1, 0.8, 0.5], [1.51, 0.7, 0.42], [2.37, 0.7, 0.36], [3.16, 0.5, 0.3], [4.7, 0.45, 0.2], [6.35, 0.35, 0.14], [9.1, 0.2, 0.08], [12.3, 0.12, 0.05]], 0.5); return peak(add(d, sweep(0.2, 190, 80, 0.02, 0.18), 0.6)); },
  clank1: () => { const d = modal(0.7, 420, [[1, 0.8, 0.34], [1.72, 0.7, 0.3], [2.61, 0.6, 0.26], [3.9, 0.5, 0.18], [5.3, 0.4, 0.13], [8.2, 0.2, 0.06]], 0.6); return peak(add(d, sweep(0.16, 230, 95, 0.015, 0.14), 0.5)); },
  tick: () => modal(0.09, 1500, [[1, 1, 0.035], [1.62, 0.5, 0.022], [2.9, 0.2, 0.012]], 0.3, 0.0003),
  kick: () => peak(edges(drive(add(sweep(0.42, 190, 54, 0.026, 0.3), expEnv(biquad(noise(len(0.03)), 'lp', 1800), 0.018), 0.4), 1.8), 0.001)),
  taiko0: () => { const d = add(add(sweep(1.1, 132, 58, 0.035, 0.95), sweep(0.6, 260, 112, 0.035, 0.42), 1), expEnv(biquad(noise(len(0.14)), 'lp', 1300), 0.1), 0.9); return peak(edges(drive(d, 1.9), 0.001)); },
  taiko1: () => { const d = add(add(sweep(0.8, 178, 84, 0.03, 0.62), sweep(0.45, 340, 160, 0.03, 0.3), 0.9), expEnv(biquad(noise(len(0.1)), 'lp', 1900), 0.07), 0.9); return peak(edges(drive(d, 1.7), 0.001)); },
  drumLo: () => { const d = modal(0.5, 128, [[1, 1, 0.34], [1.59, 0.4, 0.2], [2.14, 0.25, 0.14], [2.65, 0.14, 0.1]], 0); return peak(edges(add(d, expEnv(biquad(noise(len(0.05)), 'bp', 700, 0.8), 0.035), 0.9), 0.001)); },
  drumHi: () => { const d = modal(0.28, 268, [[1, 1, 0.18], [1.59, 0.5, 0.1], [2.3, 0.3, 0.07]], 0); return peak(edges(add(d, expEnv(biquad(noise(len(0.04)), 'bp', 1900, 0.8), 0.025), 1.1), 0.0008)); },
  shake0: () => shaker(0.075, 0.016, 5200), shake1: () => shaker(0.06, 0.011, 6000), shake2: () => shaker(0.1, 0.022, 4700),
  hat: () => shaker(0.055, 0.0006, 7600), hatOpen: () => shaker(0.26, 0.001, 6900),
  brush: () => peak(edges(expEnv(biquad(biquad(noise(len(0.24)), 'bp', 1900, 0.6), 'hp', 500), 0.17, 0.003), 0.001)),
  rim: () => modal(0.08, 1240, [[1, 1, 0.045], [1.43, 0.6, 0.03], [2.4, 0.25, 0.018]], 0.15),
  kalimba: () => { const d = modal(1.3, 523.25, [[1, 1, 1.05], [1.002, 0.25, 1.2], [2.0, 0.1, 0.5], [3.01, 0.05, 0.3], [5.75, 0.13, 0.09], [6.3, 0.07, 0.06]], 0.04, 0.001); return peak(add(d, sweep(0.06, 240, 170, 0.02, 0.05), 0.16)); },
  marimba: () => modal(1.0, 523.25, [[1, 1, 0.62], [1.001, 0.3, 0.7], [3.95, 0.24, 0.13], [9.3, 0.05, 0.03], [2, 0.05, 0.3]], 0.05, 0.0012),
  celesta: () => modal(2.0, 523.25, [[1, 1, 1.7], [1.0022, 0.45, 1.9], [2.001, 0.24, 1.1], [3.0, 0.1, 0.7], [4.03, 0.15, 0.36], [6.7, 0.05, 0.1]], 0.04, 0.001),
  koto: () => harmonic(1.5, 523.25, 11, 1.25, 1.25, 0.72, 0.05),
  orbell: () => modal(2.1, 523.25, [[1, 1, 1.5], [1.0025, 0.45, 1.8], [2.0, 0.42, 1.0], [2.004, 0.2, 1.1], [3.0, 0.2, 0.7], [4.0, 0.18, 0.45], [5.02, 0.08, 0.25], [0.5, 0.2, 1.0]], 0.05, 0.001),
  bassSoft: () => peak(drive(peak(harmonic(1.9, 73.42, 9, 1.05, 1.8, 0.6, 0), 1), 1.5)),
  bassGrit: () => peak(biquad(drive(peak(harmonic(1.7, 73.42, 16, 0.7, 1.5, 0.42, 0.02), 1), 2.4), 'lp', 2000)),
  padWarm: () => pad((h) => Math.pow(h, -1.55) * (h % 2 ? 1 : 0.75), 18, 26),
  padGold: () => pad((h, f) => Math.pow(h, -1.35) * (0.5 + formant(f, [[700, 350, 0.9], [1500, 600, 0.5]])), 20, 30),
  padGlass: () => pad((h) => (h === 1 ? 1 : h === 2 ? 0.55 : h === 3 ? 0.16 : h === 4 ? 0.3 : h === 8 ? 0.1 : 0.03 / h), 9, 18),
  padDark: () => pad((h) => Math.pow(h, -1.25) * (h % 2 ? 1 : 0.35), 26, 34),
  padChoir: () => pad((h, f) => Math.pow(h, -0.55) * formant(f, [[560, 170, 1], [980, 210, 0.62], [2500, 420, 0.2], [262, 120, 0.8]]), 22, 36),
};

const cache = new Map();
export function put(name, d) { if (!cache.has(name)) cache.set(name, d); }
export function data(name) { let d = cache.get(name); if (!d) { d = DEFS[name](); if (!Array.isArray(d)) d = [d]; cache.set(name, d); } return d; }

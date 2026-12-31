// The big moments of 2.0. Each one is baked whole (layers, filters, hall), so playing it later costs a voice or two.
import { R, rng, len, own, peak, rms, edges, ping, biquad, noise, expEnv, add, seamless, sweep, modal, pink, brown, pad, env, shape, svf, saw, tone, hush, soft, hall, SR } from './dsp.js';

const TAU = Math.PI * 2, fn = v => (typeof v === 'function' ? v : () => v), sin = Math.sin, exp = Math.exp, cos = Math.cos, min = Math.min, max = Math.max;
const pair = sec => [new Float32Array(len(sec)), new Float32Array(len(sec))];
const put = (o, d, g, at = 0, pan = 0) => { const p = (pan + 1) * Math.PI / 4; add(o[0], d, g * cos(p) * 1.414, len(at)); add(o[1], d, g * sin(p) * 1.414, len(at)); };
const wide = (o, make, g, at = 0) => { for (const c of o) add(c, make(), g, len(at)); };
const done = (o, k, fade, p = 0.95) => { for (const c of o) { soft(biquad(c, 'hp', 28), k); hush(c, fade); edges(c, 0.0008, 0.002); } return peak(o, p); };
const level = o => peak(o, 1);

// large inharmonic metal that opens up after it is struck
function gong(sec, lo, hi, count, bloom) {
  const n = len(sec), d = new Float32Array(n);
  for (let k = 0; k < count; k++) {
    const u = (k + rng()) / count, f = lo * Math.pow(hi / lo, u), r = Math.pow(0.001, 1 / (sec * (1.15 - u * 0.8) * R(0.8, 1.2) * SR)), w = TAU * f / SR, c = r * cos(w), z = r * sin(w), ph = R(0, 6), g = Math.pow(1 - u * 0.75, 1.6) * R(0.4, 1), kb = exp(-1 / ((bloom * u + 0.002) * SR));
    let x = g * cos(ph), y = g * sin(ph), b = 1; for (let i = 0; i < n; i++) { d[i] += y * (1 - b); b *= kb; const t = x * c - y * z; y = x * z + y * c; x = t; }
  }
  return peak(d, 1);
}
// falling stones and glass
function debris(o, from, to, count, lo, hi, g, late = 1.6) {
  for (let k = 0; k < count; k++) { const u = Math.pow(rng(), late), at = from + (to - from) * u, f = lo * Math.pow(hi / lo, rng()), d = new Float32Array(len(0.4)); for (let j = 0; j < 3; j++) ping(d, 0, f * R(1, 2.9), R(0.3, 1), R(0.03, 0.12) * Math.pow(900 / f, 0.35), 0.4); put(o, d, g * Math.pow(rng(), 1.8) * (1 - 0.7 * u), at, R(-0.9, 0.9)); }
}
const rocks = (o, from, to, count, g) => { for (let k = 0; k < count; k++) { const u = rng(), f = R(70, 150); put(o, soft(add(sweep(0.4, f * 2.2, f, 0.03, R(0.14, 0.3)), expEnv(biquad(noise(len(0.2)), 'lp', R(700, 2200)), 0.09), 0.8), 2), g * R(0.3, 1) * (1 - 0.6 * u), from + (to - from) * u, R(-0.8, 0.8)); } };

function nova() {
  const T = 6.4, n = len(T), o = pair(T);
  wide(o, () => expEnv(biquad(noise(len(0.16)), 'hp', 1100), 0.09), 0.55);
  put(o, svf(soft(shape(tone(n, t => 37 + 38 * exp(-t / 0.5) + 170 * exp(-t / 0.045)), t => min(1, t / 0.002) * exp(-t * 1.25)), 2.6), 'lp', t => 300 + 1800 * exp(-t / 0.3)), 0.7);
  put(o, soft(shape(tone(n, t => 55 - 4 * t), t => env([0.25, 0], [0.8, 1], [5.2, 0, 0.7])(t) * (0.68 + 0.32 * sin(TAU * (7.5 - 0.6 * t) * t))), 2.4), 0.3);
  wide(o, () => shape(svf(soft(add(rms(brown(n), 0.35), rms(pink(n), 0.3)), 1.5), 'lp', t => 150 + 9500 * exp(-t / 0.2) + 1700 * exp(-t / 1.1), 0.8), t => min(1, t / 0.004) * exp(-t * 1.3)), 1.9);
  wide(o, () => shape(svf(noise(len(2.4)), 'bp', t => 260 + 3600 * exp(-Math.pow((t - 0.55) / 0.3, 2)), 0.9), t => env([0, 0], [0.55, 1, 2], [2.3, 0, 0.5])(t)), 0.9, 0.12);
  debris(o, 0.25, 3.6, 130, 480, 2600, 0.3); rocks(o, 0.35, 3, 16, 0.4);
  for (const p of [-0.7, 0.7]) put(o, gong(T, 88, 2600, 34, 0.5), 0.6, 0.01, p);
  level(o); hall(o[0], o[1], 0.5, { t60: 5.5, damp: 0.4, size: 1.35 }); level(o);
  return done(o, 1.7, 1.6);
}

// a throat: jittering pulses and breath through a mouth that opens and shuts
function throat(sec, f0, amp, mouth, { rough = 28, jitter = 0.05, breath = 0.5, sub = 0.6, grit = 2.6, top = 5200, flutter = 0.55 } = {}) {
  const n = len(sec), s = new Float32Array(n), b = noise(n); let ph = 0, a = 1, w = 1, even = 0, fl = 0, fv = 0;
  for (let i = 0; i < n; i++) {
    const f = f0(i / SR) * w / SR; ph += f;
    if (ph >= 1) { ph -= 1; even ^= 1; a = (even ? 1 : 1 - sub * rng()) * R(0.6, 1); w = 1 + R(-jitter, jitter); }
    const p = Math.pow(1 - ph, 2.2) * min(1, ph / 0.06); fv += (rng() - 0.5) * 0.02 - fv * 0.004; fl += fv * 0.02; s[i] = a * (p * 2 - 0.42) + b[i] * breath * (0.25 + p); b[i] = 0;
  }
  rough = fn(rough); const out = new Float32Array(n), dry = s.slice();
  for (const [f, q, g] of mouth) add(out, svf(s.slice(), 'bp', f, q), g);
  add(out, svf(dry, 'lp', 300), 0.22);
  let y = 0; const rk = 1 - exp(-TAU * 45 / SR); // gargle
  let tr = 0, th = rng(); for (let i = 0; i < n; i++) { th += rough(i / SR) * (1 + 0.35 * sin(i / SR * 9.1) + 0.2 * sin(i / SR * 23.7)) / SR; tr += rk * ((sin(TAU * th) > -0.2 ? 1 : 0) - tr); y = 1 - flutter * tr; out[i] *= y; }
  shape(out, amp); peak(out, 1); soft(out, grit); biquad(out, 'lp', top); return peak(biquad(out, 'hp', 80), 1);
}
const chest = (sec, f0, amp, k = 3) => biquad(soft(shape(tone(len(sec), f0), amp), k), 'lp', 420);

// 0 beast, 1 machine, 2 serpent
function roar(kind) {
  const T = 3.1, o = pair(T);
  if (kind === 0) {
    const f = env([0, 62], [0.18, 78], [0.55, 104, 0.6], [1.25, 92], [2.1, 58], [2.7, 44]), a = env([0, 0], [0.05, 0.5], [0.24, 0.42], [0.42, 1], [1.35, 0.95], [1.9, 0.55], [2.2, 0.45], [2.65, 0]);
    const open = k => t => k * env([0, 0.55], [0.45, 1.25, 0.7], [1.3, 1.1], [2.4, 0.5])(t);
    put(o, throat(2.7, f, a, [[open(560), 2.2, 1], [open(1080), 3, 1.15], [open(1900), 3, 0.8], [open(3000), 3, 0.3]], { rough: t => 34 - 8 * t, grit: 5, breath: 0.7 }), 0.85, 0, -0.15);
    put(o, throat(2.7, t => f(t) * 1.51, a, [[open(690), 3, 1], [open(1350), 3, 1], [open(2500), 4, 0.5]], { rough: t => 41 - 9 * t, breath: 0.9, grit: 4 }), 0.6, 0.012, 0.4);
    put(o, chest(2.7, f, a), 0.26);
  } else if (kind === 1) {
    const f = env([0, 40], [0.3, 58], [0.9, 66], [1.8, 52], [2.6, 30]), a = env([0, 0], [0.03, 0.9], [0.25, 0.8], [0.9, 1], [1.7, 0.85], [2.6, 0]);
    const m = throat(2.7, f, a, [[t => 340 + 160 * sin(t * 3), 9, 1], [t => 760 + 300 * sin(t * 2.2 + 1), 11, 0.8], [t => 1630 + 420 * sin(t * 2.7), 12, 0.45]], { rough: 21, jitter: 0.012, sub: 0.25, breath: 0.25, grit: 4, flutter: 0.7 });
    for (const [ms, g] of [[5.3, 0.62], [3.17, 0.55], [2.11, 0.4]]) { const k = len(ms / 1000), z = m.slice(); for (let i = k; i < z.length; i++) z[i] += z[i - k] * g; peak(z, 1); add(m, z, 0.6); }
    put(o, peak(m, 1), 0.95);
    const sc = tone(len(2.7), t => 300 + 420 * env([0, 0], [0.7, 1, 0.6], [1.4, 0.8], [2.4, 0])(t) + 16 * sin(TAU * 31 * t)), rg = tone(len(2.7), 87); for (let i = 0; i < sc.length; i++) sc[i] = Math.tanh(sc[i] * 3) * (0.5 + 0.5 * rg[i]);
    put(o, shape(biquad(sc, 'bp', 700, 0.5), a), 0.5, 0.04, 0.35); put(o, chest(2.7, t => f(t) * 1.5, a), 0.26);
  } else {
    const f = env([0, 70], [0.25, 120], [0.8, 150], [1.7, 96], [2.5, 60]), a = env([0, 0], [0.1, 0.8], [0.6, 1], [1.5, 0.8], [2.6, 0]);
    put(o, throat(2.7, f, a, [[t => 480 + 260 * sin(t * 2.4), 5, 0.9], [t => 1350 + 500 * sin(t * 1.9), 5, 0.8], [t => 2500 + 500 * sin(t * 3.3), 4, 0.4]], { rough: t => 48 - 11 * t, breath: 1.5, jitter: 0.08, flutter: 0.45, grit: 3.4 }), 0.85);
    const g = env([0, 520], [0.22, 900, 0.6], [0.7, 1180], [1.3, 940], [2.4, 430]), wh = tone(len(2.7), t => g(t) * (1 + 0.018 * sin(TAU * 13 * t))), wr = tone(len(2.7), 71); for (let i = 0; i < wh.length; i++) wh[i] = Math.tanh(wh[i] * 1.8) * (0.62 + 0.38 * wr[i]);
    put(o, shape(wh, a), 0.24, 0.05, -0.4); put(o, shape(wh.map((x, i) => x * (0.6 + 0.4 * sin(i * 0.0017))), a), 0.14, 0.13, 0.5); put(o, chest(2.7, t => f(t) * 0.7, a), 0.2);
    wide(o, () => shape(svf(noise(len(2.7)), 'bp', t => 1900 + 900 * sin(t * 2.6), 1.1), a), 0.2);
  }
  level(o); hall(o[0], o[1], 0.32, { t60: 1.9, damp: 0.5, size: 1.1 }); level(o);
  return done(o, 1.5, 0.6);
}

// the call of the phoenix: fifth, octave, a held trill and a long fall; base note = 1000 Hz. Neutral in major and minor
function phoenix() {
  const T = 4.2, o = pair(T), C = 1.95, n = len(C);
  const st = env([0, -12], [0.1, -5, 0.7], [0.2, -5], [0.34, 0.25, 0.6], [0.42, 0], [1.12, 0], [1.24, 2], [1.36, 0], [1.62, -5, 1.4], [1.95, -12, 1.6]);
  const vib = t => env([0.45, 0], [0.85, 0.32], [1.2, 0.2], [1.5, 0.35])(t) * sin(TAU * (5.4 + 1.2 * t) * t), f = t => 1000 * Math.pow(2, (st(t) + vib(t)) / 12);
  const a = env([0, 0], [0.07, 0.5], [0.2, 0.42], [0.34, 1], [0.9, 0.86], [1.24, 1], [1.6, 0.6], [1.95, 0]);
  const v = new Float32Array(n);
  for (const [h, g, d] of [[1, 1, 0], [2, 0.3, 1], [3, 0.17, 2], [4, 0.05, 3], [0.5, 0.16, 0]]) add(v, shape(tone(n, t => f(t) * h), t => g * Math.pow(a(t), 1 + d * 0.6)), 1);
  const rasp = tone(n, 64), br = noise(n); for (let i = 0; i < n; i++) { const t = i / SR, k = 0.38 * exp(-Math.pow((t - 0.3) / 0.12, 2)) + 0.14 * exp(-Math.pow((t - 1.62) / 0.2, 2)); v[i] *= 1 - k + k * rasp[i]; }
  add(v, shape(svf(br, 'bp', t => f(t) * 1.02, 9), a), 0.5); add(v, shape(svf(noise(n), 'bp', t => f(t) * 2, 5), a), 0.12);
  soft(peak(v, 1), 1.3);
  put(o, v, 0.8, 0, -0.12);
  // two more voices far below and above, then the crater answers
  const low = new Float32Array(n); for (const [h, g] of [[0.5, 1], [1, 0.35], [1.5, 0.22], [2, 0.1]]) add(low, shape(tone(n, t => f(max(0, t - 0.03)) * h * 1.003), t => g * a(t)), 1); put(o, peak(low, 1), 0.17, 0.03, 0.4);
  for (const [d, g, p, c] of [[0.42, 0.34, 0.75, 2400], [0.84, 0.2, -0.75, 1800], [1.29, 0.12, 0.5, 1400]]) put(o, biquad(v.slice(), 'lp', c), g, d, p);
  level(o); hall(o[0], o[1], 0.42, { t60: 3.6, damp: 0.3, size: 1.3, lo: 250 }); level(o);
  return done(o, 1.15, 1.2);
}

// roaring wind that turns round the listener; loops
function wind() {
  const T = 6, turn = 1.5, bands = [[92, 1.4, 1.1, 0], [210, 5, 1, 0.13], [330, 7, 0.9, 0.41], [520, 8, 0.62, 0.66], [840, 6, 0.36, 0.27], [1500, 2.5, 0.2, 0.8]];
  const side = c => seamless(n => {
    const d = new Float32Array(n);
    for (const [f, q, g, ph] of bands) add(d, shape(rms(svf(noise(n), 'bp', t => f * (1 + 0.24 * sin(TAU * (t / T * 2 + ph)) + 0.13 * sin(TAU * (t / T * 5 + ph * 3))), q), 0.3), t => 0.5 + 0.5 * Math.pow(0.5 + 0.5 * cos(TAU * (turn * t + ph * 0.5 + c * 0.3)), 1.5)), g);
    for (let k = 0; k < 90; k++) { const x = expEnv(biquad(noise(len(0.03)), 'bp', R(900, 3200), 1.2), R(0.004, 0.02)); add(d, x, R(0.1, 0.9), len(rng() * (n / SR - 0.04))); }
    return soft(d, 0.95);
  }, T, 0.4);
  return rms([side(0), side(1)], 0.2);
}

// the flight of 'arrive': down the throat of the volcano, rocks flying by, almost into the hill (1.83 s), and back up into the seat (3.2 s)
function dive() {
  const T = 3.5, o = pair(T), n = len(T), v = env([0, 0.12], [0.4, 0.34], [1.2, 0.8], [1.83, 1, 1.5], [1.95, 0.42, 0.5], [2.35, 0.55], [2.8, 0.38], [3.2, 0.1], [3.45, 0]);
  for (const c of o) { add(c, shape(rms(svf(pink(n), 'bp', t => 240 + 2500 * Math.pow(v(t), 2.2), t => 0.7 + 0.5 * v(t)), 0.3), t => Math.pow(v(t), 1.6)), 0.6); add(c, shape(rms(svf(noise(n), 'bp', t => 520 + 700 * v(t) + 90 * sin(t * 7), 9), 0.3), t => Math.pow(v(t), 1.6) * (0.7 + 0.3 * sin(t * 11))), 0.3); add(c, shape(rms(svf(brown(n), 'lp', t => 120 + 260 * v(t)), 0.3), v), 0.8); }
  [[0.62, 0.3], [0.92, 0.27], [1.16, 0.24], [1.36, 0.22], [1.52, 0.2], [1.66, 0.18], [1.77, 0.16], [1.9, 0.24], [2.42, 0.34]].forEach(([at, w], i) => { const k = i & 1 ? 1 : -1; for (const c of [0, 1]) add(o[c], shape(svf(noise(len(w * 2)), 'bp', t => 420 + 1500 / (1 + exp((t - w) * 26)), 1.6), t => exp(-Math.pow((t - w) / (w * 0.32), 2)) * (0.5 + 0.5 * (c ? 1 : -1) * k * Math.tanh((t - w) * 9))), (i === 7 ? 2.4 : i === 8 ? 0.9 : 1.4 + i * 0.07), len(max(0, at - w))); });
  const g = gong(1.7, 300, 5200, 40, 0.01).reverse(); wide(o, () => shape(g.slice(), t => Math.pow(t / 1.7, 2.5)), 0.45, 0.13);
  level(o); hall(o[0], o[1], 0.3, { t60: 1.6, damp: 0.4 }); level(o);
  return done(o, 1.5, 0.45);
}

// the machine turns white hot and rebuilds itself; everything rises and tightens until 1.6 s, then hangs
function morph() {
  const T = 2.3, H = 1.6, o = pair(T), n = len(T), k = env([0, 0.05], [H, 1, 1.7], [H + 0.06, 0.2], [T, 0]);
  for (let j = 0; j < 7; j++) { const p = j / 7, x = saw(n, t => { const u = (p + min(t, H) / H * 0.9) % 1; return 110 * Math.pow(2, u * 4); }); for (const [i, c] of o.entries()) add(c, shape(svf(x.slice(), 'lp', t => 300 + 4200 * k(t), 0.9), t => { const u = (p + min(t, H) / H * 0.9) % 1; return k(t) * Math.pow(sin(Math.PI * u), 2) * (1 + 0.5 * (i ? 1 : -1) * sin(j * 2 + t * 5)); }), 0.2); }
  wide(o, () => shape(svf(noise(n), 'bp', t => 700 + 5200 * Math.pow(min(1, t / H), 2.4), 1.4), t => Math.pow(k(t), 1.5) * (0.6 + 0.4 * sin(TAU * (4 * t + 9 * t * t)))), 0.6);
  for (let j = 0; j < 90; j++) { const u = Math.pow(rng(), 0.55), d = new Float32Array(len(0.25)), f = 500 * Math.pow(6, u) * R(0.8, 1.25); ping(d, 0, f, 1, R(0.04, 0.14), 0.3); ping(d, 0, f * 2.71, 0.5, R(0.02, 0.07), 0.3); put(o, d, 0.13 * (0.3 + u), u * H, R(-0.9, 0.9)); }
  level(o); hall(o[0], o[1], 0.25, { t60: 1.4 }); level(o);
  return done(o, 1.3, 0.4);
}

// ---------- instruments ----------
// low brass and strings slammed together; base C2
function braam() {
  const T = 3, o = pair(T), f = 65.41, a = env([0, 0], [0.02, 1], [0.5, 0.86], [1.5, 0.6], [2.7, 0]);
  for (const [i, c] of o.entries()) {
    const m = new Float32Array(len(T)); for (const [h, g] of [[0.5, 0.6], [1, 1], [1, 0.9], [2, 0.75], [2, 0.6], [3, 0.35], [4, 0.3]]) add(m, saw(len(T), t => f * h * (1 + R(-0.0005, 0.0005) + (i ? 1 : -1) * 0.0022 * h ** -0.3 * R(0.5, 1) + 0.0012 * sin(t * (3 + h)))), g);
    svf(m, 'lp', t => 200 + 3000 * exp(-Math.pow((t - 0.09) / (t < 0.09 ? 0.06 : 0.5), 2)) + 700 * exp(-t / 0.9), 1.1); add(c, shape(m, t => a(t) * (1 - 0.28 * exp(-t / 0.5) * (0.5 + 0.5 * sin(TAU * 27 * t)))), 1);
  }
  level(o); for (const c of o) soft(c, 2.4); level(o); hall(o[0], o[1], 0.2, { t60: 1.8, damp: 0.5 }); level(o); return done(o, 1.1, 0.7);
}
// four horns; base C4
function horn() {
  const T = 2.5, m = new Float32Array(len(T));
  for (let k = 0; k < 4; k++) { const d = [-6, -2, 3, 7][k], l = R(0, 0.012), x = saw(len(T), t => 261.63 * Math.pow(2, (d - 26 * exp(-t / 0.03) + 5 * env([0.4, 0], [1, 1])(t) * sin(TAU * (4.7 + k * 0.23) * t + k)) / 1200)); add(m, svf(x, 'lp', t => 420 + 3300 * exp(-Math.pow((t - 0.07) / (t < 0.07 ? 0.035 : 0.16), 2)) + 1500 * min(1, t / 0.08), 0.9), 1, len(l)); }
  add(m, svf(m.slice(), 'bp', 720, 1.4), 0.6); add(m, shape(svf(noise(len(0.12)), 'bp', 1400, 1), t => exp(-t * 60)), 0.6);
  return peak(edges(shape(soft(peak(m, 1), 1.4), env([0, 0], [0.028, 1], [0.12, 0.86], [1.9, 0.72], [2.45, 0])), 0.001, 0.05));
}
// short bow stroke; base C3
function spicc() { const T = 0.5, m = new Float32Array(len(T)); for (const d of [-11, -5, 0, 6, 12]) add(m, saw(len(T), 130.81 * Math.pow(2, d / 1200)), 1); add(m, svf(noise(len(T)), 'bp', 2600, 1.2), 1.1); const b = new Float32Array(len(T)); for (const [f, q, g] of [[290, 3, 1], [470, 4, 0.8], [1150, 3, 0.7], [2700, 2, 0.4]]) add(b, svf(m.slice(), 'bp', f, q), g); add(b, svf(m, 'lp', 5200), 0.35); return peak(edges(shape(b, t => min(1, t / 0.007) * (0.8 * exp(-t * 17) + 0.2 * exp(-t * 7))), 0.001, 0.06)); }
// plucked double strings (saz); base C4
function saz() {
  const T = 1.7, o = new Float32Array(len(T));
  for (const [f, g, at] of [[261.63, 1, 0], [262.5, 0.8, 0.004], [523.9, 0.42, 0.008]]) {
    const D = SR / f - 0.2, N = Math.ceil(D) - 1, fr = N + 1 - D, L = new Float32Array(N + 1), e = noise(N + 1); let y = 0; for (let i = 0; i <= N; i++) { y += 0.34 * (e[i] - y); L[i] = y; } const c = (N * 0.17) | 0, x = L.slice(); for (let i = 0; i <= N; i++) L[i] = x[i] - x[(i + c) % (N + 1)];
    let p = 0, z = 0; const d = new Float32Array(len(T)), k = Math.pow(0.001, 1 / (1.5 * f)); for (let i = 0; i < d.length; i++) { const a = L[p], q = L[(p + 1) % (N + 1)], v = a * (1 - fr) + q * fr; d[i] = v; const w = (0.8 * v + 0.2 * z) * k; z = v; L[p] = w; if (++p > N) p = 0; }
    add(o, d, g, len(at));
  }
  add(o, svf(o.slice(), 'bp', 430, 1.6), 1.1); add(o, expEnv(biquad(noise(len(0.02)), 'bp', 1900, 1), 0.008), 0.25); return peak(edges(biquad(o, 'hp', 120), 0.0008, 0.3));
}
// breathy reed flute (ney); base C5
function ney() {
  const T = 2, n = len(T), f = t => 523.25 * Math.pow(2, (-70 * exp(-t / 0.05) + 16 * env([0.45, 0], [1.1, 1])(t) * sin(TAU * 5.1 * t)) / 1200), a = env([0, 0], [0.09, 1], [0.3, 0.84], [1.5, 0.78], [1.95, 0]), o = new Float32Array(n);
  for (const [h, g, d] of [[1, 1, 1], [2, 0.42, 1.4], [3, 0.2, 1.8], [4, 0.07, 2], [5, 0.04, 2.4]]) add(o, shape(tone(n, t => f(t) * h), t => g * Math.pow(a(t), d)), 1);
  add(o, shape(svf(noise(n), 'bp', t => f(t), 14), a), 0.9); add(o, shape(svf(noise(n), 'bp', t => f(t) * 2.02, 5), t => a(t) * (0.5 + 1.4 * exp(-t / 0.06))), 0.2); return peak(edges(o, 0.001, 0.04));
}
// davul, darbuka and the kit for the fast moments
const davul = () => { const d = add(add(sweep(1.1, 150, 56, 0.045, 0.9), sweep(0.5, 390, 168, 0.03, 0.3), 1), expEnv(biquad(noise(len(0.2)), 'bp', 560, 0.7), 0.13), 1.6); add(d, expEnv(biquad(noise(len(0.02)), 'bp', 2100, 1), 0.01), 0.35); return peak(edges(soft(d, 2.4), 0.0008)); };
const twig = () => { const d = modal(0.18, 430, [[1, 1, 0.07], [1.6, 0.7, 0.05], [2.7, 0.4, 0.03]]); return peak(edges(add(d, expEnv(biquad(noise(len(0.12)), 'bp', 2300, 0.7), 0.055), 1.3), 0.0005)); };
const dum = () => peak(edges(soft(add(add(sweep(0.5, 176, 92, 0.02, 0.34), modal(0.4, 238, [[1, 0.6, 0.2], [1.52, 0.4, 0.12], [2.1, 0.25, 0.07]]), 0.75), expEnv(biquad(noise(len(0.05)), 'bp', 900, 0.8), 0.03), 0.9), 1.9), 0.0008));
const tek = f => peak(edges(add(modal(0.22, f, [[1, 1, 0.1], [1.49, 0.75, 0.08], [2.06, 0.55, 0.05], [2.93, 0.3, 0.03]]), expEnv(biquad(noise(len(0.06)), 'hp', 1800), 0.03), 0.7), 0.0005));
const clap = () => { const d = new Float32Array(len(0.32)); for (const [at, g] of [[0, 0.6], [0.011, 0.7], [0.023, 1]]) add(d, expEnv(biquad(noise(len(0.25)), 'bp', 1350, 0.9), at > 0.02 ? 0.16 : 0.012), g, len(at)); return peak(edges(biquad(d, 'hp', 500), 0.0005)); };
const snare = () => peak(edges(soft(add(add(sweep(0.2, 260, 178, 0.02, 0.13), sweep(0.16, 420, 330, 0.02, 0.08), 0.5), expEnv(biquad(noise(len(0.22)), 'hp', 1500), 0.14), 0.8), 1.5), 0.0006));
const crash = () => { const o = pair(3); for (const c of o) { add(c, gong(3, 420, 9000, 60, 0.02), 1); add(c, expEnv(biquad(noise(len(2.6)), 'hp', 3800), 1.7), 0.35); hush(c, 0.6); } return peak(o); };
const trem = () => { const d = pad(h => Math.pow(h, -1.05) * (h % 2 ? 1 : 0.8), 24, 22), n = d[0].length; d.forEach((c, k) => { for (let i = 0; i < n; i++) { const p = i / n * 34; c[i] *= 0.45 + 0.55 * Math.pow(0.5 + 0.5 * sin(TAU * (p + k * 0.07)), 0.7) * (0.85 + 0.15 * sin(TAU * i / n * 5)); } }); return rms(d, 0.2); };

// in the order in which they are likely to be needed
export const EPIC = {
  dive: own(1, dive), horn: own(2, horn), davul: own(3, davul), crash: own(5, crash), snare: own(17, snare), braam: own(6, braam), trem: own(19, trem), nova: own(8, nova), wind: own(7, wind), phoenix: own(10, phoenix), morph: own(9, morph),
  dum: own(13, dum), tek: own(14, () => tek(930)), ka: own(15, () => tek(1210)), clap: own(16, clap), twig: own(4, twig), spicc: own(18, spicc), saz: own(11, saz), ney: own(12, ney),
  roar0: own(20, () => roar(0)), roar1: own(21, () => roar(1)), roar2: own(22, () => roar(2)),
};

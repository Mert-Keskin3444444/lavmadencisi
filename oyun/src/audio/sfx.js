// One-shot effects. t = start time, v = volume, p = pitch multiplier, pan = -1..1
import { clamp, mtof } from './util.js';

// timbre of the ground per layer: [rate, brightness Hz]
const GROUND = [[0.92, 5200], [1.08, 7500], [1.3, 10000], [0.74, 4200], [1.18, 9000]];
// the ten guardians by region: [throat, pitch, colour that joins in]
const VOICES = [['roar0', 0.84, 'stone'], ['roar2', 0.86, 'glass'], ['roar1', 0.82, 'metal'], ['roar2', 1.2, 'slime'], ['roar0', 0.7, 'sand'], ['roar2', 0.66, 'slime'], ['roar1', 1.16, 'glass'], ['roar0', 1.04, 'fire'], ['roar1', 0.6, 'dark'], ['roar0', 0.75, 'fire']];
const STEP = [0, 4, 2, 7, 4, 9, 7, 12];
const GEMS = [[0, 2, 4], [0, 1, 3], [1, 3, 4], [2, 4, 0], [1, 0, 3]];

export function createSfx(e, th) {
  const { rng } = e, R = rng.range;
  const st = i => Math.pow(2, i / 12), deg = d => th.deg(d, true), snap = x => th.snap(x, true);
  const nz = (kind, t, g, dest, o) => e.swell(kind, t, g, o.rate || 1, dest, o);
  const bell = (t, midi, g, dest, name = 'bell') => e.hit(name, t, g, mtof(midi) / 1000 * (1 + R(-0.0015, 0.0015)), dest);
  const lead = (name, t, midi, g, dest) => e.hit(name, t, g, mtof(midi) / 523.25, dest);
  const padn = (name, t, midi, g, dest, o) => e.swell(name, t, g, mtof(midi) / 261.63, dest, o);
  const horn = (t, midi, d, g, dest) => e.swell('horn', t, g, mtof(midi) / 261.63, dest, { loop: false, off: 0, a: 0.002, h: Math.max(0.03, d), r: 0.2 });
  const saz = (t, midi, g, dest) => e.hit('saz', t, g, mtof(midi) / 261.63, dest);
  const brass = (t, midi, d, g, dest, bright = 2600) => { if (midi <= 74) return horn(t, midi, d + 0.05, g * 1.1, dest); const f = mtof(midi); for (const det of [-7, 6]) e.osc('sawtooth', t, g * 0.5, f, dest, { a: 0.03, h: d, r: 0.35, det: det + R(-2, 2), lp: 380 + f, lp1: bright, lpt: 0.14, q: 0.8 }); };
  const sparkle = (t, dur, n, lo, hi, g, pan) => { for (let i = 0; i < n; i++) { const u = i / n; bell(t + u * dur + R(0, 0.025), th.base(lo) + deg(Math.floor(R(0, (hi - lo) / 2.4))), g * (1 - u * 0.65) * R(0.55, 1), e.far(clamp((pan || 0) + R(-0.9, 0.9), -1, 1)), 'gem' + ((rng() * 5) | 0)); } };
  const bright = () => (th.style.minor ? 3 : 0); // fanfares borrow the relative major so they shine without clashing
  const third = () => (th.style.minor ? 15 : 16);
  const tri = () => (th.style.minor ? [0, 3, 7, 12] : [0, 4, 7, 12]);
  let lastGem = 0, lastCrunch = 0, clinkAt = 0, clinkN = 0, clinkHeat = 0, clinkT = 0, streak = 0, streakT = -99, coinAt = 0, coinN = 0, veinStep = 0;

  const boom = (t, v, p, pan, size) => {
    const n = e.near(pan), f = e.far(pan);
    e.osc('sine', t, 0.27 * v, 128 * p, n, { a: 0.003, h: 0.04, r: 0.7 * size, f1: 34 * p, ft: 0.45 * size });
    e.hit(rng() < 0.5 ? 'blast0' : 'blast1', t, 0.75 * v, p / Math.pow(size, 0.6), f);
    e.osc('triangle', t, 0.45 * v, 240 * p, n, { a: 0.002, h: 0.02, r: 0.4 * size, f1: 58 * p, ft: 0.28 });
    nz('white', t, 1.15 * v, f, { a: 0.002, h: 0.05, r: 0.95 * size, lp: 7000 * p, lp1: 170, lpt: 0.7 * size, rate: 0.7 });
    nz('brown', t + 0.03, 0.25 * v, n, { a: 0.03, h: 0.12, r: 1.5 * size, lp: 900, lp1: 140, rate: 0.9 });
    for (let i = 0; i < 3; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.09 + i * R(0.07, 0.16), 0.42 * v * (1 - i * 0.2), R(0.42, 0.8), e.far(clamp(pan + R(-0.5, 0.5), -1, 1)));
  };

  // the guardian's throat: v volume, p pitch, big = with its colour; off/h/r cut a piece out; bend = pitch at the end
  const voice = (t, v, p, big, off = 0, h = 2.4, r = 0.4, bend = 0.94) => {
    const [n, pr, col] = VOICES[th.region || 0], hero = big ? e.hero : e.near(0), f = big ? e.heroFar : e.far(0), L = h + r;
    nz(n, t, 0.95 * v, hero, { loop: false, off, a: off ? 0.04 : 0.004, h, r, rate: pr * p, rate1: pr * p * bend, rt: L });
    if (big) nz(n, t + 0.03, 0.4 * v, f, { loop: false, off, a: 0.05, h, r, rate: pr * p * 0.5, rate1: pr * p * 0.5 * bend, rt: L });
    const g = v * (big ? 1 : 0.7);
    if (col === 'stone') for (let i = 0; i < (big ? 7 : 2); i++) e.hit('crunch' + i % 6, t + 0.1 + i * R(0.12, 0.24), 0.4 * g, R(0.3, 0.5), e.far(R(-1, 1)));
    else if (col === 'glass') { nz('glassLoop', t, 0.6 * g, f, { a: 0.2, h: h * 0.6, r, rate: 0.75 }); if (big) for (let i = 0; i < 6; i++) e.hit('gem' + i % 5, t + 0.2 + i * R(0.15, 0.3), 0.16 * g, R(1.2, 2.2), e.far(R(-1, 1))); }
    else if (col === 'metal') for (let i = 0; i < (big ? 5 : 1); i++) e.hit('clank' + (i & 1), t + 0.02 + i * 0.36, 0.3 * g, 0.45 + 0.05 * i, e.far(i & 1 ? 0.6 : -0.6));
    else if (col === 'slime') nz('bubbles', t, 1.5 * g, f, { a: 0.1, h: h * 0.8, r: r + 0.3, rate: 0.8 });
    else if (col === 'sand') nz('pink', t, 0.34 * g, f, { a: 0.3, h: h * 0.5, r: r + 0.4, ft: 'bandpass', q: 0.7, lp: 1400, lp1: 4200 });
    else if (col === 'fire') nz('white', t + 0.12, 0.26 * g, f, { a: 0.25, h: h * 0.5, r: r + 0.5, ft: 'bandpass', q: 0.5, lp: 700, lp1: 2400 });
    else if (big) for (const s of [0, 1, 6]) padn('padDark', t, th.base(45) + s, 0.16 * g, f, { a: 0.5, h, r: 1, lp: 700, lp1: 3000 });
  };

  const D = {
    dig: { max: 4, gap: 0.06, len: 0.35, f(t, v, p, pan) {
      let k = (rng() * 6) | 0; if (k === lastCrunch) k = (k + 1) % 6; lastCrunch = k;
      const g = GROUND[th.layer];
      nz('crunch' + k, t, 0.62 * v * R(0.85, 1.1), e.near(pan), { loop: false, off: 0, a: 0.001, h: 0.3, r: 0.05, lp: g[1], rate: g[0] * p * R(0.86, 1.18) });
      e.osc('sine', t, 0.3 * v, 130 * p * R(0.9, 1.1), e.near(pan), { a: 0.003, r: 0.12, f1: 62 });
    } },
    clink: { max: 14, gap: 0, len: 0.45, f(now, v, p, pan) {
      const t = Math.max(now, clinkAt + R(0.026, 0.04)); if (t - now > 0.16) return false;
      const was = clinkAt; clinkHeat = clinkHeat * Math.exp(-(t - clinkT) / 0.3) + 1; clinkT = clinkAt = t;
      const set = GEMS[th.layer]; let k = rng.pick(set); if (k === lastGem) k = rng.pick(set); lastGem = k;
      // a harp that climbs with the pitch, in small steps up and down, and never leaves the warm octaves
      clinkN = t - was > 0.35 ? 0 : clinkN + 1; const semi = snap(12 * Math.log2(clamp(p, 0.25, 4)) + STEP[clinkN % 8] + (rng() < 0.12 ? 12 : 0));
      let m = th.base(70) + semi; while (m > 98) m -= 12; const dens = 1 / (1 + 0.16 * Math.max(0, clinkHeat - 1)), acc = clinkN % 4 === 0 ? 1.15 : 0.9;
      e.hit('gem' + k, t, 0.34 * v * acc * dens * R(0.85, 1.1) * Math.pow(1000 / mtof(m), 0.25), mtof(m) / 1000 * (1 + R(-0.004, 0.004)), (rng() < 0.6 ? e.far : e.near)(clamp((pan || 0) + R(-0.3, 0.3), -1, 1)));
    } },
    full: { max: 2, gap: 0.25, len: 0.7, duck: [0.12, 0.15], f(t, v, p, pan) {
      const b = th.base(74), n = e.near(pan), f = e.far(pan);
      e.hit('clank1', t, 0.2 * v, 1.25 * p, n);
      bell(t, b + deg(3) - 12, 0.3 * v, f); bell(t + 0.085, b, 0.42 * v, f); bell(t + 0.085, b + 12, 0.12 * v, f);
    } },
    perfect: { max: 2, gap: 0.2, len: 1.6, prio: 1, duck: [0.32, 0.45], f(t, v, p, pan) {
      if (Math.abs(p - 1) < 0.01) { streak = t - streakT < 16 ? Math.min(streak + 1, 6) : 0; } else streak = 0;
      streakT = t;
      const n = e.near(pan), f = e.far(pan), b = th.base(72) + Math.min(14, snap(21 * Math.log2(p))) + (streak ? deg(streak) : 0), c = [0, 7, 12, th.style.minor ? 15 : 16, 19];
      e.osc('sine', t, 0.4 * v, 165, n, { a: 0.003, r: 0.22, f1: 62, ft: 0.1 });
      c.forEach((s, i) => { bell(t + i * 0.052, b + s, (0.3 + 0.05 * i) * v * (i === 4 ? 0.7 : 1), f); if (i > 1) lead('orbell', t + i * 0.052, b + s - 12, 0.16 * v, f); });
      padn('padChoir', t + 0.1, b, 0.1 * v, f, { a: 0.09, h: 0.35, r: 0.8 }); padn('padChoir', t + 0.1, b - 5, 0.08 * v, f, { a: 0.09, h: 0.35, r: 0.8 });
      nz('white', t + 0.12, 0.075 * v, f, { a: 0.12, h: 0.05, r: 0.7, ft: 'highpass', lp: 7000 });
      sparkle(t + 0.24, 0.5, 5 + streak, 91, 106, 0.13 * v, pan);
    } },
    unload: { max: 2, gap: 0.2, len: 1.1, duck: [0.15, 0.3], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan), g = GROUND[th.layer];
      e.hit('clank0', t, 0.34 * v, 0.72 * p * R(0.95, 1.06), f);
      e.hit('thud', t + 0.05, 0.5 * v, 0.9 * p, f); e.osc('sine', t + 0.05, 0.3 * v, 130 * p, n, { a: 0.004, h: 0.03, r: 0.36, f1: 44, ft: 0.18 });
      nz('brown', t + 0.05, 0.25 * v, n, { a: 0.01, h: 0.08, r: 0.5, lp: 1100, lp1: 220 });
      for (let i = 0; i < 6; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.05 + i * i * 0.018 + R(0, 0.03), 0.55 * v * (1 - i * 0.1), g[0] * R(0.6, 0.95) * p, i & 1 ? n : f);
      nz('glassLoop', t + 0.06, 0.4 * v, f, { a: 0.03, h: 0.2, r: 0.6, rate: g[0], ft: 'highpass', lp: 1500 });
    } },
    coin: { max: 9, gap: 0, len: 0.4, f(now, v, p, pan) {
      const t = Math.max(now, coinAt + R(0.045, 0.06)); if (t - now > 0.2) return false;
      coinN = t - coinAt > 0.5 ? 0 : coinN + 1; coinAt = t;
      const b = th.base(76) + snap(12 * Math.log2(clamp(p, 0.25, 4)) + Math.min(12, coinN * 0.7)), d = clamp(1 - coinN * 0.04, 0.6, 1), o = e.far(clamp((pan || 0) + R(-0.2, 0.2), -1, 1));
      bell(t, b, 0.17 * v * d, o, 'coin' + (coinN & 1)); bell(t + 0.055, b + (th.style.minor ? 5 : 7), 0.26 * v * d * R(0.85, 1.1), o, 'coin' + (rng() < 0.5 ? 1 : 0));
    } },
    buy: { max: 3, gap: 0.05, len: 0.6, duck: [0.1, 0.12], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan), b = th.base(67) + snap(12 * Math.log2(p)), c = tri(), inv = (rng() * 3) | 0;
      e.hit('rim', t, 0.42 * v, 0.7, n); e.osc('sine', t, 0.42 * v, 180, n, { a: 0.002, r: 0.14, f1: 72 });
      for (let i = 0; i < 3; i++) lead('marimba', t + 0.03 + i * 0.05, b + c[(i + inv) % 3] + (i + inv >= 3 ? 12 : 0), 0.32 * v, f);
      bell(t + 0.17, b + 24 + (inv === 1 ? 7 : 0), 0.22 * v, f, 'coin0');
    } },
    deny: { max: 1, gap: 0.12, len: 0.3, f(t, v, p, pan) {
      const n = e.near(pan), f = mtof(th.base(57)) * p;
      for (const [d, m, g] of [[0, 1.06, 0.4], [0.1, 1, 0.5]]) { e.osc('triangle', t + d, g * v, f * m, n, { a: 0.004, h: 0.035, r: 0.1, lp: 1800 }); e.osc('square', t + d, g * 0.22 * v, f * m, n, { a: 0.004, h: 0.03, r: 0.07, lp: 1400 }); }
      e.hit('tick', t, 0.12 * v, 0.55, n);
    } },
    click: { max: 3, gap: 0.03, len: 0.1, f(t, v, p, pan) { e.hit('tick', t, 0.42 * v, p * R(0.94, 1.08), e.near(pan)); e.osc('sine', t, 0.16 * v, 520 * p, e.near(pan), { a: 0.001, r: 0.05, f1: 300 }); } },
    hot: { max: 2, gap: 0.12, len: 0.5, f(t, v, p, pan) {
      const n = e.near(pan), f = 640 * p;
      nz('white', t, 0.17 * v, n, { a: 0.02, h: 0.05, r: 0.34, ft: 'bandpass', q: 0.9, lp: 3600 * p, lp1: 6800 });
      e.hit('crunch' + ((rng() * 6) | 0), t + 0.02, 0.16 * v, 1.9, n);
      e.osc('triangle', t, 0.21 * v, f, n, { a: 0.004, h: 0.03, r: 0.08 }); e.osc('triangle', t + 0.095, 0.25 * v, f * st(3), n, { a: 0.004, h: 0.04, r: 0.12 });
    } },
    overheat: { max: 1, gap: 0.5, len: 1.9, prio: 1, duck: [0.35, 0.8], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan);
      nz('white', t, 0.44 * v, f, { a: 0.015, h: 0.25, r: 1.3, ft: 'bandpass', q: 0.5, lp: 5200 * p, lp1: 900, lpt: 1.4 });
      e.osc('sawtooth', t, 0.3 * v, 330 * p, f, { a: 0.02, h: 0.3, r: 0.7, f1: 58, ft: 0.95, lp: 1900, lp1: 240 });
      e.osc('sawtooth', t, 0.2 * v, 349 * p, n, { a: 0.02, h: 0.3, r: 0.7, f1: 55, ft: 1.05, lp: 1700, lp1: 220 });
      e.hit('clank0', t, 0.34 * v, 0.6, n); nz('bubbles', t + 0.25, 1.1 * v, n, { a: 0.1, h: 0.6, r: 0.8, rate: 1.3 });
      e.osc('sine', t, 0.5 * v, 110, n, { a: 0.004, h: 0.05, r: 0.5, f1: 40 });
    } },
    warn: { max: 3, gap: 0.14, len: 0.6, f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan), b = mtof(th.base(57)) * p;
      for (const [d, m, g] of [[0, 1, 0.75], [0.13, st(1), 1]]) { e.osc('sawtooth', t + d, 0.22 * g * v, b * m, f, { a: 0.008, h: 0.06, r: 0.16, lp: 2600, lp1: 700, q: 2 }); e.osc('square', t + d, 0.1 * g * v, b * 2 * m, n, { a: 0.006, h: 0.05, r: 0.12, lp: 2400 }); }
      e.hit('drumHi', t, 0.3 * v, 0.8, n); e.hit('drumHi', t + 0.13, 0.36 * v, 0.7, n);
    } },
    bomb: { max: 4, gap: 0.05, len: 1.7, duck: [0.35, 0.35], f(t, v, p, pan) { boom(t, v, p * R(0.88, 1.12), pan || 0, 1); } },
    hit: { max: 2, gap: 0.12, len: 1.1, prio: 1, duck: [0.45, 0.5], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan);
      e.hit('clank0', t, 0.6 * v, 0.62 * p * R(0.95, 1.05), f); e.hit('clank1', t + 0.012, 0.44 * v, 0.8 * p, n);
      e.osc('sine', t, 0.38 * v, 170, n, { a: 0.002, h: 0.04, r: 0.35, f1: 50, ft: 0.16 }); e.hit('thud', t, 0.7 * v, 1.05 * p, f);
      nz('white', t, 0.5 * v, n, { a: 0.001, h: 0.02, r: 0.3, lp: 6500, lp1: 400 });
      const b = mtof(th.base(45)); e.osc('sawtooth', t + 0.03, 0.2 * v, b * 2, f, { a: 0.01, h: 0.12, r: 0.5, f1: b * 1.5, lp: 1500, lp1: 300 }); e.osc('sawtooth', t + 0.03, 0.16 * v, b * 2 * st(1), f, { a: 0.01, h: 0.12, r: 0.5, f1: b * 1.5 * st(1), lp: 1500, lp1: 300 });
    } },
    geyser: { max: 2, gap: 0.15, len: 1.8, duck: [0.2, 0.5], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan);
      nz('white', t, 0.42 * v, f, { a: 0.16, h: 0.45, r: 0.9, ft: 'bandpass', q: 0.6, lp: 420 * p, lp1: 3000 * p, lpt: 0.5 });
      nz('brown', t, 0.4 * v, n, { a: 0.05, h: 0.6, r: 0.8, lp: 260, lp1: 700, lpt: 0.4 }); nz('rumble', t, 0.7 * v, f, { a: 0.08, h: 0.55, r: 0.8, lp: 240, lp1: 1200, lpt: 0.5, rate: p });
      nz('bubbles', t + 0.05, 1.3 * v, n, { a: 0.08, h: 0.8, r: 0.6, rate: 1.7 });
      e.osc('sine', t, 0.3 * v, 70, n, { a: 0.03, h: 0.15, r: 0.7, f1: 120, ft: 0.4 });
    } },
    frost: { max: 1, gap: 0.4, len: 2.4, prio: 1, duck: [0.3, 0.7], f(t, v, p, pan) {
      const f = e.far(pan), n = e.near(pan), b = th.base(76);
      nz('white', t, 0.24 * v, f, { a: 0.1, h: 0.25, r: 1.4, ft: 'bandpass', q: 1.2, lp: 9000, lp1: 1500, lpt: 1.5 });
      for (let i = 0; i < 13; i++) bell(t + Math.pow(i / 13, 0.8) * 0.8 + R(0, 0.02), b + deg(i), 0.22 * v * (1 - i * 0.045), e.far(i / 6 - 1), 'gem' + (i % 5));
      padn('padGlass', t, b - 12, 0.22 * v, f, { a: 0.25, h: 0.7, r: 1.1 }); padn('padGlass', t, b - 5, 0.2 * v, f, { a: 0.3, h: 0.7, r: 1.1 });
      e.osc('sine', t, 0.28 * v, 160, n, { a: 0.004, h: 0.04, r: 0.4, f1: 60 });
      for (let i = 0; i < 4; i++) e.hit('tick', t + 0.3 + i * R(0.08, 0.2), 0.2 * v, R(2.2, 3.2), e.far(R(-1, 1)));
    } },
    magnet: { max: 1, gap: 0.3, len: 1.3, prio: 1, duck: [0.2, 0.4], f(t, v, p, pan) {
      const f = e.far(pan), n = e.near(pan), b = mtof(th.base(43)) * p;
      for (const [m, g] of [[1, 0.34], [1.007, 0.3], [2.004, 0.17]]) e.osc('sawtooth', t, g * v, b * m * 0.5, n, { a: 0.18, h: 0.35, r: 0.6, f1: b * m * 2, ft: 0.5, lp: 260, lp1: 2400, lpt: 0.5, q: 3 });
      bell(t + 0.42, th.base(74), 0.3 * v, f); bell(t + 0.48, th.base(74) + 7, 0.26 * v, f);
      e.osc('sine', t + 0.4, 0.45 * v, 140, n, { a: 0.004, r: 0.3, f1: 60 });
    } },
    dynamite: { max: 2, gap: 0.2, len: 2, prio: 1, duck: [0.5, 0.6], f(t, v, p, pan) {
      e.hit('clank1', t, 0.25 * v, 0.6, e.near(pan)); nz('white', t, 0.5 * v, e.near(pan), { a: 0.0008, h: 0.012, r: 0.09, ft: 'highpass', lp: 1800 });
      boom(t, 1.05 * v, 1.12 * p, pan || 0, 1.25);
      nz('glassLoop', t + 0.12, 0.8 * v, e.far(pan), { a: 0.06, h: 0.35, r: 1, rate: 1.1 }); sparkle(t + 0.2, 0.9, 9, 84, 102, 0.17 * v, pan);
    } },
    vein: { max: 3, gap: 0.1, len: 0.9, f(t, v, p, pan) {
      const f = e.far(pan), b = th.base(71) + snap(12 * Math.log2(p)); veinStep = (veinStep + 1 + ((rng() * 2) | 0)) % 5;
      for (let i = 0; i < 3; i++) bell(t + i * 0.06, b + deg(veinStep + i * 2), (0.25 - i * 0.03) * v, f, i === 1 ? 'gem1' : 'bell');
      padn('padGlass', t, b - 12 + deg(veinStep), 0.12 * v, f, { a: 0.05, h: 0.12, r: 0.5 }); sparkle(t + 0.15, 0.3, 3, 88, 100, 0.1 * v, pan);
    } },
    combo: { max: 2, gap: 0.08, len: 0.7, duck: [0.12, 0.15], f(t, v, p, pan) {
      const f = e.far(pan), b = th.base(69) + snap(12 * Math.log2(clamp(p, 0.25, 4)));
      e.osc('sine', t, 0.3 * v, 190, e.near(pan), { a: 0.002, r: 0.12, f1: 85 });
      lead('kalimba', t, b, 0.4 * v, f); lead('kalimba', t + 0.07, b + 7, 0.42 * v, f); lead('orbell', t + 0.14, b + 12, 0.32 * v, f);
    } },
    comboLost: { max: 1, gap: 0.3, len: 1, f(t, v, p, pan) {
      streak = 0; const f = e.far(pan), b = th.base(62);
      [[0, 7], [0.13, 3], [0.28, -2]].forEach(([d, s], i) => { const fr = mtof(b + s) * p; e.osc('triangle', t + d, 0.36 * v, fr * 1.02, f, { a: 0.01, h: 0.05, r: i === 2 ? 0.5 : 0.2, f1: fr * (i === 2 ? 0.88 : 0.99), lp: 1500, lp1: 500 }); });
      e.hit('drumLo', t + 0.28, 0.3 * v, 0.8, f);
    } },
    angry: { max: 1, gap: 1, len: 4.4, prio: 1, duck: [0.55, 1.6], f(t, v, p, pan) {
      const n = e.near(0), f = e.far(0), b = mtof(th.base(33)) * p;
      e.hit('taiko0', t, 0.42 * v, 0.8, f); e.osc('sine', t, 0.16 * v, 110, n, { a: 0.004, h: 0.12, r: 0.9, f1: 38, ft: 0.8 });
      for (const [m, det, g] of [[1, -9, 1], [1, 8, 1], [2, -5, 0.8], [2, 6, 0.8], [2 * st(1), 0, 0.45], [3, 4, 0.4]]) e.osc('sawtooth', t + 0.02, 0.26 * g * v, b * m, f, { a: 0.12, h: 1.2, r: 1.9, f1: b * m * 0.97, det, lp: 300, lp1: 3400, lpt: 0.55, q: 1.4 });
      padn('padDark', t, th.base(45) + 1, 0.2 * v, f, { a: 0.5, h: 1.4, r: 1.6, lp: 900, lp1: 3200, lpt: 1.4 });
      nz('brown', t, 0.18 * v, n, { a: 0.4, h: 1.7, r: 1.6, lp: 420, lp1: 190, rate: 0.8 }); nz('rumble', t, 0.45 * v, f, { a: 0.3, h: 1.8, r: 1.6, lp: 1400, lp1: 300, rate: 0.95 }); e.hit('blast0', t, 0.35 * v, 0.8, f); e.hit('braam', t, 0.3 * v, b / 65.41, f);
      nz('pink', t + 0.1, 0.4 * v, f, { a: 1.1, h: 0.3, r: 1.4, ft: 'bandpass', q: 0.7, lp: 260, lp1: 1500, lpt: 1.4 });
      for (let i = 0; i < 6; i++) e.hit('crunch' + i, t + 0.4 + i * R(0.2, 0.34), 0.34 * v, R(0.3, 0.5), e.far(R(-1, 1)));
      e.hit('taiko0', t + 1.05, 0.4 * v, 0.9, f); e.hit('taiko0', t + 1.3, 0.55 * v, 0.8, f);
    } },
    survive: { max: 1, gap: 0.8, len: 2.4, prio: 1, duck: [0.5, 1.3], f(t, v, p) {
      const f = e.far(0), n = e.near(0), b = th.base(62) + bright(), c = [0, 4, 7, 12, 16];
      e.hit('taiko1', t, 0.35 * v, 1, n);
      c.forEach((s, i) => { brass(t + i * 0.085, b + s, i === 4 ? 0.55 : 0.09, 0.17 * v, f, 3000 * p); bell(t + i * 0.085, b + 12 + s, 0.24 * v, f); });
      for (const s of [0, 7, 16]) padn('padGold', t + 0.3, b + s, 0.17 * v, f, { a: 0.12, h: 0.7, r: 1 });
      e.hit('taiko0', t + 0.34, 0.36 * v, 1.1, n); sparkle(t + 0.45, 1, 14, 86, 105, 0.16 * v, 0);
    } },
    layerDone: { max: 1, gap: 1, len: 4.6, prio: 1, duck: [0.7, 2.7, 0.8], f(t, v) {
      const f = e.far(0), n = e.near(0), k = th.base(57) + bright(), q = 0.17;
      const seq = [[0, [0, 7], 0.1], [1, [0, 7], 0.05], [2, [4, 7], 0.1], [3, [7, 12], 0.12], [5, [5, 9, 12], 0.3], [8, [7, 11, 14], 0.3], [11, [0, 7, 12, 16], 1.2]];
      for (const [i, c, d] of seq) { for (const s of c) brass(t + i * q, k + s, d, (c.length > 3 ? 0.13 : 0.16) * v, f, i === 11 ? 3800 : 2600); bell(t + i * q, k + 24 + c[c.length - 1], 0.22 * v, f); }
      for (const [i, r] of [[0, 1], [3, 1.1], [5, 0.9], [8, 0.95], [11, 0.75]]) e.hit(i === 11 ? 'taiko0' : 'taiko1', t + i * q, (i === 11 ? 0.55 : 0.34) * v, r, n);
      for (const i of [9.5, 10, 10.5]) e.hit('taiko1', t + i * q, 0.35 * v, 1.2, n);
      e.osc('triangle', t + 11 * q, 0.2 * v, mtof(k - 12), n, { a: 0.01, h: 1, r: 1.2 });
      for (const s of [0, 4, 7, 14]) padn('padChoir', t + 11 * q - 0.1, k + s, 0.19 * v, f, { a: 0.15, h: 1.3, r: 1.5 });
      nz('white', t + 11 * q, 0.2 * v, f, { a: 0.003, h: 0.05, r: 1.6, ft: 'highpass', lp: 5200 }); sparkle(t + 11.5 * q, 1.7, 22, 84, 106, 0.17 * v, 0);
    } },
    prestige: { max: 1, gap: 2, len: 9, prio: 1, duck: [0.92, 6, 1.4], f(t, v) {
      const f = e.far(0), n = e.near(0), k = th.base(50), H = t + 2.9;
      nz('brown', t, 0.2 * v, n, { a: 2.6, h: 0.1, r: 0.5, lp: 160, lp1: 900, lpt: 2.8 }); nz('rumble', t, 0.65 * v, f, { a: 2.6, h: 0.1, r: 0.3, lp: 160, lp1: 1600, lpt: 2.8 }); nz('white', t, 0.26 * v, f, { a: 2.75, h: 0.02, r: 0.12, ft: 'bandpass', q: 0.8, lp: 300, lp1: 7000, lpt: 2.8 });
      for (const [m, det] of [[1, -8], [1, 8], [1.5, 3], [2, -4]]) e.osc('sawtooth', t, 0.1 * v, mtof(k - 12) * m, f, { a: 2.6, h: 0.15, r: 0.15, f1: mtof(k) * m, ft: 2.8, det, lp: 220, lp1: 3000, lpt: 2.8 });
      for (let i = 0, x = 0; x < 2.75; i++) { e.hit('taiko1', t + x, (0.16 + 0.34 * x / 2.8) * v, 0.8 + x * 0.12, i & 1 ? e.far(-0.5) : e.far(0.5)); x += 0.36 - 0.095 * x; }
      boom(H, 0.8 * v, 0.9, 0, 1.7); e.hit('taiko0', H, 0.55 * v, 0.7, f);
      const ch = [[0, [0, 7, 12, 16, 19]], [1.25, [-4, 8, 12, 15, 20]], [2.5, [-2, 10, 14, 17, 22]], [3.75, [0, 12, 16, 19, 24]]];
      ch.forEach(([d, c], i) => { const last = i === 3, L = last ? 1.5 : 0.95; c.forEach((s, j) => { if (j < 4) brass(H + d, k + s, L * 0.8, 0.105 * v, f, last ? 4200 : 3000); padn('padChoir', H + d - 0.05, k + s + 12, 0.13 * v, f, { a: 0.12, h: L, r: last ? 2 : 0.6 }); bell(H + d + j * 0.07, k + s + 24, 0.2 * v, f); }); e.osc('triangle', H + d, 0.2 * v, mtof(k + c[0]), n, { a: 0.01, h: L, r: last ? 1.4 : 0.35 }); if (i) e.hit('taiko0', H + d, 0.42 * v, 0.9, n); });
      sparkle(H + 0.2, 3.6, 26, 84, 106, 0.13 * v, 0); sparkle(H + 3.8, 1.8, 20, 86, 108, 0.17 * v, 0);
    } },
    robotDown: { max: 2, gap: 0.15, len: 0.9, f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan); e.hit('clank1', t, 0.36 * v, 1.2, f);
      [[0.06, 620, 430], [0.24, 470, 300], [0.44, 340, 120]].forEach(([d, a, b], i) => { e.osc('square', t + d, 0.15 * v, a * p, n, { a: 0.006, h: 0.06, r: i === 2 ? 0.3 : 0.08, f1: b * p, lp: 2000, lp1: 600 }); e.osc('sine', t + d, 0.26 * v, a * p, n, { a: 0.006, h: 0.06, r: i === 2 ? 0.3 : 0.08, f1: b * p }); });
    } },
    robotFix: { max: 2, gap: 0.1, len: 0.6, f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan), b = th.base(72); e.hit('rim', t, 0.26 * v, 1.3, n);
      [0, 2, 3, 5].forEach((d, i) => { const fr = mtof(b + deg(d)) * p; e.osc('sine', t + 0.03 + i * 0.065, 0.3 * v, fr * 0.94, f, { a: 0.005, h: 0.02, r: 0.1, f1: fr * 1.02, ft: 0.05 }); e.osc('square', t + 0.03 + i * 0.065, 0.055 * v, fr, n, { a: 0.005, h: 0.02, r: 0.07, lp: 2600 }); });
      bell(t + 0.3, b + 12, 0.2 * v, f);
    } },
    // ---------- 2.0: the big moments. H = the instant everything lands ----------
    ultReady: { max: 1, gap: 0.6, len: 1.8, prio: 1, duck: [0.35, 0.6], f(t, v) {
      const f = e.far(0), n = e.near(0), b = th.base(62);
      nz('white', t, 0.16 * v, f, { a: 0.2, h: 0.01, r: 0.4, ft: 'bandpass', q: 0.8, lp: 700, lp1: 6200, lpt: 0.2 });
      [0, 7, 12].forEach((s, i) => { const d = i * 0.085; horn(t + d, b + s, i === 2 ? 0.45 : 0.05, 0.15 * v, f); lead('orbell', t + d, b + 12 + s, 0.3 * v, f); });
      e.osc('sine', t + 0.17, 0.3 * v, 150, n, { a: 0.003, h: 0.03, r: 0.3, f1: 55 }); e.hit('dum', t + 0.17, 0.3 * v, 0.9, f);
      for (const s of [0, 7, third()]) padn('padChoir', t + 0.17, b + 12 + s, 0.1 * v, f, { a: 0.08, h: 0.4, r: 0.8 });
      bell(t + 0.17, b + 36, 0.2 * v, f); bell(t + 0.34, b + 43, 0.12 * v, f); sparkle(t + 0.25, 0.7, 8, 86, 104, 0.12 * v, 0);
    } },
    // an upgrade passes a milestone: a quick climb, everybody lands on the chord, fireworks crackle behind it
    milestone: { max: 2, gap: 0.3, len: 3, prio: 2, duck: [0.55, 0.9, 0.5], hush: [0.3, 0.6, 0.4], f(t, v, p) {
      const f = e.heroFar, n = e.hero, k = th.base(55) + snap(12 * Math.log2(p)), H = t + 0.3;
      [0, 5, 7, 12].forEach((s, i) => { horn(t + i * 0.075, k + s, 0.05, 0.17 * v, f); lead('orbell', t + i * 0.075, k + 12 + s, 0.24 * v, f); e.hit('dum', t + i * 0.075, (0.14 + 0.05 * i) * v, 0.9 + i * 0.12, n); });
      for (const s of [0, 7, 12, 12 + third()]) { horn(H, k + s, 0.6, 0.17 * v, f); padn('padChoir', H, k + 12 + s, 0.1 * v, f, { a: 0.03, h: 0.7, r: 1.2 }); }
      e.hit('davul', H, 0.45 * v, 0.95, n); e.hit('crash', H, 0.42 * v, 1.15, n); e.hit('snare', H, 0.25 * v, 0.85, f); bell(H, k + 36, 0.22 * v, f); bell(H + 0.12, k + 43, 0.16 * v, f);
      for (let i = 0; i < 4; i++) { const d = H + 0.35 + i * 0.21 + R(0, 0.05), q = R(-0.7, 0.7); e.osc('sine', d - 0.3, 0.035 * v, 900 + i * 160, e.far(q), { a: 0.05, h: 0.14, r: 0.06, f1: 2300 + i * 260, ft: 0.28 }); e.hit('dum', d, 0.24 * v, 0.55 + i * 0.06, e.far(q)); nz('white', d, 0.13 * v, e.far(q), { a: 0.002, h: 0.02, r: 0.45, ft: 'bandpass', q: 0.7, lp: 2600, lp1: 900 }); for (let j = 0; j < 7; j++) e.hit('tick', d + 0.08 + R(0, 0.5), R(0.05, 0.14) * v, R(1.4, 2.6), e.far(q)); }
      sparkle(H + 0.3, 1.1, 12, 84, 104, 0.12 * v, 0);
    } },
    ult: { max: 1, gap: 1.5, len: 3, prio: 2, duck: [0.96, 0.67, 0.04], hush: [0.75, 0.75, 0.25], drop: 0.72, f(t, v) {
      const f = e.heroFar, n = e.hero, H = t + 0.72, b = th.base(36);
      nz('wind', t, 0.62 * v, n, { a: 0.6, h: 0.02, r: 0.03, rate: 0.55, rate1: 2.4, rt: 0.64, lp: 300, lp1: 8000, lpt: 0.62 }); nz('white', t, 0.2 * v, n, { a: 0.62, h: 0.01, r: 0.02, ft: 'bandpass', q: 1.4, lp: 420, lp1: 8500, lpt: 0.62 });
      for (const [m, det, g] of [[1, -9, 1], [1, 9, 1], [2, 4, 0.7], [3, -3, 0.4]]) e.osc('sawtooth', t, 0.055 * g * v, mtof(b + 12) * m, n, { a: 0.58, h: 0.05, r: 0.03, f1: mtof(b + 36) * m, ft: 0.64, det, lp: 260, lp1: 6500, lpt: 0.62, q: 1.6 });
      [0, 0.17, 0.3, 0.4, 0.48, 0.54, 0.59, 0.63].forEach((d, i) => { bell(t + d, th.base(74) + deg(i), (0.07 + 0.02 * i) * v, n, 'gem' + i % 5); e.hit('dum', t + d, (0.1 + 0.03 * i) * v, 1 + i * 0.09, n); });
      e.hit('braam', H, 0.5 * v, mtof(b) / 65.41, n); e.hit('nova', H, 0.4 * v, 1.5, n); e.hit('davul', H, 0.5 * v, 0.9, n); e.hit('crash', H, 0.5 * v, 0.9, n); e.hit('snare', H, 0.4 * v, 0.7, f);
      e.osc('sine', H, 0.4 * v, 165, n, { a: 0.002, h: 0.04, r: 0.9, f1: 33, ft: 0.4 });
      for (const s of [0, 7, 12, 19]) horn(H, b + 24 + s, 0.55, 0.2 * v, f);
      nz('wind', H, 0.6 * v, n, { a: 0.01, h: 0.3, r: 1.1, rate: 1.7, rate1: 1, rt: 1, lp: 12000, lp1: 1500, lpt: 1.4 });
    } },
    nova: { max: 2, gap: 0.4, len: 6, prio: 2, duck: [0.97, 1.7, 1], hush: [0.75, 0.9, 0.6], f(t, v, p) {
      const f = e.heroFar, n = e.hero, b = th.base(48);
      e.hit('nova', t, 1.15 * v, clamp(p, 0.7, 1.4), n); e.hit('blast0', t, 0.35 * v, 0.62 * p, f); e.osc('sine', t, 0.3 * v, 135 * p, n, { a: 0.002, h: 0.1, r: 1.5, f1: 27, ft: 0.7 }); e.hit('crash', t, 0.4 * v, 0.72, n);
      e.hit('braam', t, 0.25 * v, mtof(b - 12) / 65.41, f);
      [0, 7, 12, third()].forEach((s, i) => padn('padChoir', t + 0.15, b + 12 + s, 0.15 * v, f, { a: 0.5, h: 1.8 - i * 0.1, r: 2.8 }));
      for (let i = 0; i < 26; i++) { const u = i / 26; bell(t + 0.6 + u * 2.7 + R(0, 0.06), th.base(86) + deg(Math.round(9 - u * 9 + R(-1, 1))), 0.14 * v * (1 - u * 0.6) * R(0.5, 1), f, 'gem' + ((rng() * 5) | 0)); }
    } },
    evolve: { max: 1, gap: 1, len: 2.4, prio: 2, duck: [0.92, 1.7, 0.5], hush: [0.6, 1.5, 0.4], f(t, v) {
      const f = e.riserFar, n = e.riser, k = th.base(50) + bright(); e.riser.gain.cancelScheduledValues(t); e.riser.gain.setValueAtTime(1, t);
      e.hit('morph', t, 0.7 * v, 1, n); nz('rumble', t, 0.3 * v, n, { a: 1.5, h: 0.05, r: 0.15, lp: 200, lp1: 1500, lpt: 1.6 });
      for (const [s, g] of [[-5, 1], [2, 0.8], [7, 0.8], [11, 0.7], [19, 0.5]]) padn('trem', t, k + 12 + s, 0.1 * g * v, f, { a: 1.5, h: 0.08, r: 0.15, lp: 700, lp1: 9000, lpt: 1.5 });
      [0.12, 0.42, 0.67, 0.87, 1.03, 1.16, 1.27, 1.36, 1.44, 1.51].forEach((d, i) => { e.hit(i & 1 ? 'clank1' : 'clank0', t + d, (0.13 + 0.03 * i) * v, 0.85 + i * 0.09, f); e.hit('dum', t + d, (0.12 + 0.03 * i) * v, 0.85 + i * 0.06, f); });
      nz('white', t, 0.16 * v, f, { a: 1.55, h: 0.01, r: 0.08, ft: 'highpass', lp: 3000 });
    } },
    evolveDone: { max: 1, gap: 1, len: 4.2, prio: 2, duck: [0.9, 2.3, 0.8], hush: [0.5, 1, 0.5], f(t, v, p) {
      const f = e.heroFar, n = e.hero, k = th.base(50) + bright() + snap(12 * Math.log2(p)), Q = 0.15; e.riser.gain.setTargetAtTime(0, t, 0.012);
      e.hit('crash', t, 0.6 * v, 1, n); e.hit('davul', t, 0.5 * v, 0.9, f); e.hit('snare', t, 0.35 * v, 0.8, f); e.hit('blast0', t, 0.3 * v, 0.9, f); e.osc('sine', t, 0.3 * v, 140, n, { a: 0.003, h: 0.04, r: 0.6, f1: mtof(k - 12), ft: 0.2 }); nz('white', t, 0.25 * v, f, { a: 0.002, h: 0.03, r: 0.7, lp: 12000, lp1: 900 });
      // tonic, a short call climbing to the subdominant, dominant, and home with everybody
      const go = (i, c, d, g, h) => { c.forEach(s => horn(t + i * Q, k + s, d, g * v, f)); if (h) c.slice(1).forEach(s => padn('padChoir', t + i * Q, k + 12 + s, 0.12 * v, f, { a: 0.04, h, r: i === 9 ? 1.8 : 0.25 })); };
      go(0, [0, 7, 12, 16], 0.16, 0.24, 0.2); go(2, [12, 24], 0.06, 0.24, 0); go(3, [14, 26], 0.06, 0.25, 0); go(4, [5, 12, 17, 28], 0.3, 0.2, 0.4); go(7, [7, 14, 19, 26], 0.2, 0.22, 0.25); go(9, [0, 7, 16, 24, 31], 1.3, 0.21, 1.2);
      [[4, 1], [7, 1.1], [8, 1.2], [9, 0.85]].forEach(([i, r]) => e.hit('davul', t + i * Q, (i === 9 ? 0.55 : 0.32) * v, r, f)); e.hit('crash', t + 9 * Q, 0.5 * v, 1.12, n); e.hit('braam', t + 9 * Q, 0.16 * v, mtof(k - 12) / 65.41, f);
      for (const [i, s] of [[0, 24], [2, 24], [3, 26], [4, 28], [7, 26], [9, 31]]) { bell(t + i * Q, k + 12 + s, 0.22 * v, f); lead('orbell', t + i * Q, k + s, 0.2 * v, f); }
      [0, 7, 12, 16, 19, 24].forEach((s, i) => bell(t + 9 * Q + 0.06 + i * 0.05, k + 24 + s, 0.17 * v, f)); sparkle(t + 9 * Q + 0.35, 1.5, 20, 86, 106, 0.16 * v, 0);
    } },
    phoenix: { max: 1, gap: 2, len: 4.4, prio: 2, duck: [0.72, 2.1, 1], hush: [0.45, 1.6, 0.6], f(t, v, p) {
      const f = e.heroFar, b = th.base(77);
      e.hit('phoenix', t, 0.85 * v, mtof(b) / 1000 * p, e.hero);
      [-12, -5, 0, 2].forEach((s, i) => padn(i ? 'padChoir' : 'padWarm', t + 0.2, b - 12 + s, 0.1 * v, f, { a: 0.5, h: 1.2, r: 2 }));
      nz('white', t, 0.1 * v, f, { a: 0.35, h: 0.2, r: 1.1, ft: 'bandpass', q: 0.8, lp: 500, lp1: 2600, lpt: 0.6 }); nz('brown', t + 0.1, 0.2 * v, f, { a: 0.3, h: 0.1, r: 0.8, lp: 500, lp1: 160 });
      for (let i = 0; i < 12; i++) bell(t + 1.5 + i * 0.075, b + deg(8 - i), 0.1 * v * (1 - i * 0.05), e.far(Math.sin(i)), 'gem' + i % 5);
    } },
    phoenixHit: { max: 2, gap: 0.12, len: 1.2, prio: 1, duck: [0.4, 0.4], f(t, v, p, pan) {
      const f = e.far(pan), n = e.near(pan), b = th.base(77), s = snap(12 * Math.log2(p));
      nz('phoenix', t, 0.7 * v, f, { loop: false, off: 1.12, a: 0.015, h: 0.12, r: 0.3, rate: mtof(b + s) / 1000 * 1.05, rate1: mtof(b + s) / 1000 * 0.86, rt: 0.35 });
      nz('white', t, 0.45 * v, f, { a: 0.003, h: 0.05, r: 0.5, lp: 6000, lp1: 500 }); e.hit('thud', t, 0.45 * v, 1.2, n); e.osc('sine', t, 0.3 * v, 190, n, { a: 0.002, h: 0.02, r: 0.25, f1: 62 });
      [0, 7, 12].forEach((k, i) => bell(t + 0.04 + i * 0.05, b + s + k, 0.22 * v, f)); sparkle(t + 0.1, 0.5, 7, 88, 106, 0.15 * v, pan);
    } },
    treasure: { max: 1, gap: 0.8, len: 3.2, prio: 1, duck: [0.6, 1.6, 0.6], f(t, v) {
      const f = e.far(0), n = e.near(0), k = th.base(55) + bright(), H = t + 0.42;
      e.hit('clank1', t, 0.3 * v, 0.8, n); e.osc('sine', t, 0.3 * v, 150, n, { a: 0.003, r: 0.2, f1: 60 });
      for (let i = 0; i < 12; i++) saz(t + 0.03 + i * 0.033, k + [0, 4, 7, 12][i % 4] + 12 * (i >> 2), (0.15 + 0.012 * i) * v, e.far(i / 6 - 1));
      [0, 7, 12, 16].forEach(s => { horn(H, k + s, 0.6, 0.18 * v, f); padn('padChoir', H, k + 12 + s, 0.13 * v, f, { a: 0.06, h: 0.8, r: 1.4 }); }); e.hit('davul', H, 0.35 * v, 1, f); e.hit('crash', H, 0.35 * v, 1.2, f); lead('orbell', H, k + 24, 0.3 * v, f);
      for (let i = 0; i < 26; i++) { const u = i / 26, a = e.far(R(-0.9, 0.9)); bell(H + 0.05 + 1.7 * Math.pow(u, 0.8) + R(0, 0.03), k + 24 + deg((rng() * 7) | 0), 0.17 * v * (1 - u * 0.6) * R(0.5, 1), a, 'coin' + (i & 1)); }
      sparkle(H + 0.2, 1.4, 14, 88, 106, 0.13 * v, 0);
    } },
    // follows the entrance: out of the lava at 0.7 s, fists down at 1.4, mouth open at 1.6; the fight music falls in at 2.6 (setBoss)
    bossIn: { max: 1, gap: 2, len: 4.4, prio: 2, duck: [0.6, 0.4, 0.6], hush: [0.6, 2, 0.6], f(t, v) {
      const f = e.heroFar, n = e.hero, B = t + 0.7, S = t + 1.4;
      nz('rumble', t, 0.6 * v, n, { a: 0.6, h: 0.5, r: 1.3, lp: 200, lp1: 1500, lpt: 0.7, rate: 0.8 }); nz('bubbles', t, 1.2 * v, f, { a: 0.3, h: 0.5, r: 0.5, rate: 0.7 });
      e.hit('davul', t + 0.02, 0.3 * v, 0.75, f); e.hit('davul', t + 0.36, 0.38 * v, 0.78, f);
      boom(B, 0.5 * v, 0.8, 0, 1.4); e.hit('braam', B, 0.3 * v, mtof(th.base(33)) / 65.41, f); e.hit('crash', B, 0.35 * v, 0.7, f); nz('white', B, 0.3 * v, f, { a: 0.01, h: 0.12, r: 1, ft: 'bandpass', q: 0.5, lp: 3500, lp1: 700 });
      for (let i = 0; i < 9; i++) e.hit('crunch' + i % 6, B + 0.05 + i * R(0.06, 0.12), 0.4 * v * (1 - i * 0.07), R(0.35, 0.7), e.far(R(-1, 1)));
      e.hit('davul', S, 0.6 * v, 0.72, f); e.hit('blast1', S, 0.45 * v, 0.8, f); e.hit('clank0', S, 0.3 * v, 0.42, f); e.hit('snare', S, 0.24 * v, 0.55, f);
      voice(t + 1.56, 1.2 * v, 1, 1, 0.16, 1.15, 0.55);
    } },
    roar: { max: 1, gap: 0.6, len: 2, prio: 1, duck: [0.45, 0.7], f(t, v, p, pan) { voice(t, 0.9 * v, p * R(0.96, 1.08), 0, 0.34, 0.65, 0.7); e.hit('thud', t, 0.3 * v, 0.7, e.near(pan)); } },
    rage: { max: 1, gap: 3, len: 3.2, prio: 2, duck: [0.8, 1.1, 0.4], hush: [0.5, 1, 0.4], f(t, v) {
      const f = e.heroFar, b = th.base(33); if (e.rage) e.rage();
      voice(t, 1.1 * v, 1.12, 1, 0.1, 1.9, 0.6); e.hit('braam', t, 0.3 * v, mtof(b) / 65.41, e.hero); e.hit('braam', t + 0.02, 0.16 * v, mtof(b + 1) / 65.41, f); e.hit('davul', t, 0.45 * v, 0.8, f); e.hit('crash', t, 0.45 * v, 0.8, f);
      [0.9, 1.1, 1.26, 1.39, 1.5].forEach((d, i) => e.hit('davul', t + d, (0.2 + i * 0.05) * v, 1 + i * 0.06, f));
    } },
    bossHurt: { max: 2, gap: 0.14, len: 1, prio: 1, duck: [0.22, 0.25], f(t, v, p, pan) {
      const f = e.far(pan), n = e.near(pan);
      e.hit('thud', t, 0.6 * v, 1.05 * p * R(0.94, 1.06), f); e.osc('sine', t, 0.3 * v, 185, n, { a: 0.002, h: 0.02, r: 0.25, f1: 50, ft: 0.12 }); e.hit('clank0', t, 0.34 * v, 0.62 * p, f); e.hit('snare', t, 0.26 * v, 0.7 * p, f);
      for (let i = 0; i < 3; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.015 + i * 0.05, 0.55 * v * (1 - i * 0.25), R(0.6, 0.95) * p, i & 1 ? n : f);
      nz('white', t, 0.3 * v, n, { a: 0.001, h: 0.01, r: 0.16, lp: 7000, lp1: 900 }); voice(t + 0.05, 0.55 * v, 1.22 * p * R(0.92, 1.1), 0, R(0.4, 0.95), 0.1, 0.32);
    } },
    // follows the death: a last cry, light through the cracks, it bursts at 1.02 s, the rest goes under at 1.92, then the fanfare
    bossDown: { max: 1, gap: 2, len: 6.5, prio: 2, duck: [0.97, 4.4, 1.2], hush: [0.7, 3, 0.8], f(t, v) {
      const f = e.heroFar, n = e.hero, H = t + 1.02, S = t + 1.92, k = th.base(50) + bright(), Q = 0.16, W = t + 2.72;
      voice(t, 0.85 * v, 1.1, 1, 0.3, 0.68, 0.3, 0.62); nz('rumble', t, 0.4 * v, n, { a: 0.9, h: 0.06, r: 0.04, lp: 200, lp1: 1800, lpt: 0.95 });
      [0.05, 0.3, 0.5, 0.66, 0.79, 0.88, 0.95].forEach((d, i) => { e.hit('crunch' + i % 6, t + d, 0.45 * v, 0.6 + i * 0.05, f); e.hit('gem' + i % 5, t + d + 0.02, 0.18 * v, 1.4 + i * 0.15, f); nz('glassLoop', t + d, 0.35 * v, f, { a: 0.01, h: 0.08, r: 0.3, rate: 1 + i * 0.06 }); });
      e.hit('nova', H, 1 * v, 1, n); e.hit('crash', H, 0.45 * v, 0.7, n); e.osc('sine', H, 0.3 * v, 130, n, { a: 0.002, h: 0.1, r: 1, f1: 30, ft: 0.5 }); e.hit('braam', H, 0.24 * v, mtof(k - 12) / 65.41, f);
      e.hit('blast0', S, 0.45 * v, 0.7, f); e.hit('davul', S, 0.4 * v, 0.65, f); nz('bubbles', S, 1.6 * v, f, { a: 0.05, h: 0.6, r: 0.8, rate: 0.75 });
      for (const [i, c, h] of [[0, [0, 12, 16, 19], 0.22], [2, [0, 12, 16, 19], 0.06], [3, [0, 12, 16, 19], 0.06], [4, [5, 12, 17, 21], 0.5], [8, [7, 14, 19, 23], 0.45], [12, [0, 12, 19, 24, 28], 1.4]]) { c.forEach(s => horn(W + i * Q, k + s, h, (i === 12 ? 0.18 : 0.16) * v, f)); if (h > 0.2) c.slice(1).forEach(s => padn('padChoir', W + i * Q, k + 12 + s, 0.1 * v, f, { a: 0.05, h, r: i === 12 ? 1.8 : 0.2 })); bell(W + i * Q, k + 12 + c[c.length - 1], 0.18 * v, f); }
      for (const [i, r] of [[0, 1], [4, 0.95], [8, 1.05], [10, 1.15], [11, 1.2], [12, 0.85]]) e.hit('davul', W + i * Q, (i === 12 ? 0.5 : 0.3) * v, r, f); e.hit('crash', W + 12 * Q, 0.5 * v, 1, n); sparkle(W + 12 * Q + 0.1, 1.8, 20, 86, 106, 0.16 * v, 0);
    } },
    arrive: { max: 1, gap: 2, len: 6.4, prio: 2, duck: [0.985, 3.15, 0.08], hush: [0.8, 3, 0.4], drop: 3.2, f(t, v) {
      const f = e.heroFar, n = e.hero, A = t + 0.44, B = t + 1.83, H = t + 3.2, k = th.base(50) + bright();
      const chord = (at, c, h, g, last) => c.forEach(s => { horn(at, k + s, h, g * v, f); padn('padChoir', at, k + 12 + s, g * 0.62 * v, f, { a: 0.03, h, r: last ? 1.9 : 0.25 }); });
      e.hit('dive', t, 0.5 * v, 1, n); nz('white', t, 0.16 * v, f, { a: 0.42, h: 0.005, r: 0.03, ft: 'bandpass', q: 1, lp: 600, lp1: 7000, lpt: 0.43 });
      e.hit('davul', A, 0.42 * v, 0.8, f); e.hit('clank0', A, 0.3 * v, 0.5, f); e.hit('snare', A, 0.24 * v, 0.6, f); e.hit('crash', A, 0.4 * v, 0.85, n); e.hit('braam', A, 0.2 * v, mtof(k + 5 - 12) / 65.41, f); chord(A, [5, 12, 17, 21], 1.1, 0.13);
      for (let i = 0, x = 0.95; x < 1.76; i++) { e.hit('davul', t + x, (0.1 + 0.16 * (x - 0.95)) * v, 0.95 + 0.2 * (x - 0.95), e.far(i & 1 ? 0.5 : -0.5)); x += 0.2 - 0.12 * (x - 0.95); }
      e.hit('nova', B, 0.34 * v, 1.6, n); e.hit('davul', B, 0.5 * v, 0.75, f); e.hit('blast0', B, 0.3 * v, 0.85, f); e.hit('crash', B, 0.3 * v, 0.75, n); e.hit('braam', B, 0.2 * v, mtof(k + 7 - 12) / 65.41, f); chord(B, [7, 14, 19, 23], 1.05, 0.15);
      padn('trem', B + 0.1, k + 31, 0.09 * v, f, { a: 1.2, h: 0.02, r: 0.04, lp: 1500, lp1: 9000, lpt: 1.2 }); [0.75, 0.93, 1.06, 1.16, 1.24, 1.3].forEach((d, i) => e.hit('dum', B + d, (0.16 + 0.05 * i) * v, 0.9 + i * 0.07, f));
      e.hit('nova', H, 0.3 * v, 1.35, n); e.hit('davul', H, 0.55 * v, 0.85, f); e.hit('crash', H, 0.6 * v, 1, n); e.hit('snare', H, 0.3 * v, 0.7, f); e.osc('sine', H, 0.35 * v, 150, n, { a: 0.002, h: 0.05, r: 0.9, f1: mtof(k - 24), ft: 0.35 }); e.hit('braam', H, 0.22 * v, mtof(k - 12) / 65.41, f);
      chord(H, [0, 7, 16, 24, 31], 1.3, 0.2, true); [0, 7, 16, 24, 31].forEach((s, i) => bell(H + i * 0.055, k + 24 + s, 0.24 * v, f)); sparkle(H + 0.3, 1.8, 22, 86, 106, 0.16 * v, 0);
    } },
    slam: { max: 2, gap: 0.15, len: 1.5, prio: 1, duck: [0.35, 0.3], f(t, v, p, pan) {
      const f = e.far(pan), n = e.near(pan);
      e.hit('davul', t, 0.45 * v, 0.9 * p, f); e.hit('blast1', t, 0.5 * v, 1.05 * p, f); e.hit('clank0', t, 0.4 * v, 0.5 * p, f); e.hit('snare', t, 0.42 * v, 0.55 * p, f); e.osc('sine', t, 0.25 * v, 150 * p, n, { a: 0.002, h: 0.04, r: 0.5, f1: 33 * p, ft: 0.25 });
      nz('white', t, 0.6 * v, f, { a: 0.001, h: 0.02, r: 0.35, lp: 7000, lp1: 350 }); nz('rumble', t + 0.02, 0.4 * v, n, { a: 0.03, h: 0.1, r: 0.7, lp: 1100, lp1: 220, rate: 0.9 });
      for (let i = 0; i < 6; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.02 + i * R(0.03, 0.08), 0.65 * v * (1 - i * 0.13), R(0.5, 0.85) * p, e.far(clamp((pan || 0) + R(-0.5, 0.5), -1, 1)));
    } },
    step: { max: 2, gap: 0.2, len: 0.7, f(t, v, p, pan) {
      const f = e.far(pan); e.hit('davul', t, 0.4 * v, 0.8 * p * R(0.95, 1.05), f); e.hit('thud', t, 0.6 * v, 0.95 * p, f); e.hit('clank0', t, 0.12 * v, 0.45 * p, f); nz('rumble', t, 0.3 * v, e.near(pan), { a: 0.01, h: 0.05, r: 0.4, lp: 800, lp1: 200 });
      for (let i = 0; i < 4; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.02 + i * R(0.03, 0.08), 0.6 * v, R(0.5, 0.8), f);
    } },
    ignite: { max: 1, gap: 0.5, len: 2.2, prio: 1, duck: [0.6, 0.35, 0.15], f(t, v) {
      const f = e.far(0), n = e.near(0), b = th.base(50);
      nz('white', t, 0.4 * v, f, { a: 0.12, h: 0.1, r: 1, ft: 'bandpass', q: 0.6, lp: 500, lp1: 4200, lpt: 0.35 }); nz('wind', t, 0.5 * v, f, { a: 0.05, h: 0.2, r: 1, rate: 1.6, rate1: 0.9, lp: 9000, lp1: 900 }); e.hit('davul', t + 0.14, 0.4 * v, 0.95, f); e.hit('blast1', t + 0.14, 0.25 * v, 1.1, f); e.hit('crash', t + 0.14, 0.45 * v, 1.1, f);
      [0, 7, 12, 19, 24].forEach((s, i) => { horn(t + 0.14, b + s, 0.5, 0.18 * v, f); bell(t + 0.14 + i * 0.045, b + 24 + s, 0.22 * v, f); });
    } },
    wing: { max: 2, gap: 0.15, len: 0.6, f(t, v, p, pan) { nz('pink', t, 0.6 * v, e.far(pan), { a: 0.1, h: 0.03, r: 0.3, ft: 'bandpass', q: 0.8, lp: 1300 * p, lp1: 340 * p }); nz('brown', t, 0.3 * v, e.near(pan), { a: 0.09, h: 0.02, r: 0.26, lp: 520 * p, lp1: 160 * p }); } },
    // the Süpernova in three parts (world/nova.js): the volcano swells for 3 s, then white
    omen: { max: 1, gap: 2, len: 3.6, prio: 2, duck: [0.92, 3, 0.3], hush: [0.6, 3, 0.4], f(t, v) {
      const f = e.far(0), n = e.near(0), k = th.base(38);
      nz('rumble', t, 0.8 * v, n, { a: 2.8, h: 0.1, r: 0.2, lp: 140, lp1: 1900, lpt: 2.9 }); nz('white', t, 0.24 * v, f, { a: 2.85, h: 0.02, r: 0.1, ft: 'bandpass', q: 0.8, lp: 260, lp1: 7500, lpt: 2.9 });
      for (const [m, det] of [[1, -9], [1, 9], [1.4983, 4], [2, -5]]) e.osc('sawtooth', t, 0.1 * v, mtof(k) * m, f, { a: 2.75, h: 0.12, r: 0.12, f1: mtof(k + 14) * m, ft: 2.95, det, lp: 200, lp1: 3200, lpt: 2.9 });
      padn('trem', t + 0.8, k + 36, 0.12 * v, f, { a: 1.9, h: 0.1, r: 0.12, lp: 900, lp1: 9000, lpt: 2 });
      for (let i = 0, x = 0.1; x < 2.9; i++) { e.hit('davul', t + x, (0.14 + 0.36 * x / 3) * v, 0.72 + x * 0.13, e.far(i & 1 ? -0.5 : 0.5)); x += 0.46 - 0.125 * x; }
    } },
    // out of the white: the old world cracks (1 to 3.2 s), falls into itself, a breath of nothing, and it bursts at 4.05
    supernova: { max: 1, gap: 2, len: 11, prio: 2, duck: [0.985, 7, 2], hush: [0.8, 6, 1.2], f(t, v) {
      const f = e.heroFar, n = e.hero, k = th.base(38), H = t + 4.05;
      e.hit('nova', t, 0.4 * v, 1.3, f); e.osc('sine', t, 0.32 * v, 150, n, { a: 0.002, h: 0.1, r: 1.1, f1: 30, ft: 0.6 }); e.hit('crash', t, 0.3 * v, 0.8, f);
      padn('trem', t + 0.9, k + 25, 0.1 * v, f, { a: 1.8, h: 0.5, r: 0.12, lp: 700, lp1: 5200, lpt: 2.2 }); nz('rumble', t + 1, 0.55 * v, n, { a: 2, h: 0.2, r: 0.15, lp: 180, lp1: 1500, lpt: 2.3 });
      for (let i = 0; i < 15; i++) { const x = 1 + 2.25 * Math.pow(i / 14, 0.72), p = i & 1 ? 0.6 : -0.6; e.hit('crunch' + i % 6, t + x, (0.3 + 0.025 * i) * v, 0.42 + i * 0.02, e.far(p)); e.hit('gem' + i % 5, t + x + 0.01, 0.13 * v, 0.7 + i * 0.05, f); if (i % 4 === 0) e.hit('davul', t + x, 0.34 * v, 0.62 + i * 0.012, f); }
      nz('white', t + 3.1, 0.42 * v, n, { a: 0.72, h: 0.01, r: 0.03, ft: 'bandpass', q: 0.7, lp: 9000, lp1: 500, lpt: 0.75 }); e.osc('sine', t + 3.1, 0.26 * v, 420, n, { a: 0.6, h: 0.1, r: 0.05, f1: 34, ft: 0.75 });
      e.hit('nova', H, 1.3 * v, 0.78, n); e.hit('nova', H + 0.03, 0.5 * v, 1.25, f); e.hit('blast0', H, 0.5 * v, 0.55, f); e.hit('davul', H, 0.6 * v, 0.6, n); e.hit('crash', H, 0.6 * v, 0.66, n); e.osc('sine', H, 0.42 * v, 130, n, { a: 0.002, h: 0.2, r: 2.2, f1: 25, ft: 0.9 }); e.hit('braam', H, 0.34 * v, mtof(k - 5) / 65.41, f);
      [[0.5, [0, 7, 12, 19, 26]], [3, [5, 12, 17, 21, 28]]].forEach(([d, c], i) => c.forEach((s, j) => padn('padChoir', H + d, k + 12 + s, 0.14 * v, f, { a: i ? 1.1 : 1.4, h: i ? 1.4 : 1.6, r: i ? 2.6 : 1.4 })));
      for (let i = 0; i < 30; i++) { const u = i / 30; bell(H + 0.8 + u * 4.4 + R(0, 0.08), th.base(86) + deg(Math.round(10 - u * 8 + R(-2, 2))), 0.13 * v * (1 - u * 0.6) * R(0.5, 1), f, 'gem' + ((rng() * 5) | 0)); }
    } },
    // through the tunnel into the chosen universe; full light at 1.85 s
    warp: { max: 1, gap: 1, len: 6, prio: 2, duck: [0.9, 2.6, 0.9], hush: [0.6, 1.9, 0.5], f(t, v) {
      const f = e.heroFar, n = e.hero, k = th.base(50) + bright(), H = t + 1.85;
      e.hit('morph', t, 0.4 * v, 1.1, f); nz('wind', t, 0.55 * v, n, { a: 1.6, h: 0.15, r: 0.7, rate: 0.7, rate1: 2.4, rt: 1.8, lp: 900, lp1: 14000, lpt: 1.8 }); nz('white', t, 0.22 * v, f, { a: 1.8, h: 0.01, r: 0.1, ft: 'bandpass', q: 0.7, lp: 500, lp1: 9000, lpt: 1.8 });
      for (const [s, g] of [[0, 1], [7, 0.8], [12, 0.8], [19, 0.6]]) padn('trem', t, k + s, 0.1 * g * v, f, { a: 1.7, h: 0.08, r: 0.12, lp: 600, lp1: 9000, lpt: 1.8 });
      for (let i = 0, x = 0.2; x < 1.8; i++) { e.hit('dum', t + x, (0.14 + 0.16 * x) * v, 0.85 + x * 0.3, e.far(i & 1 ? 0.7 : -0.7)); x += 0.27 - 0.11 * x; }
      e.hit('nova', H, 0.34 * v, 1.4, n); e.hit('crash', H, 0.55 * v, 1, n); e.hit('davul', H, 0.5 * v, 0.85, f); e.osc('sine', H, 0.32 * v, 150, n, { a: 0.002, h: 0.05, r: 0.9, f1: mtof(k - 24), ft: 0.35 });
      [[0, [0, 7, 12, 16], 0.42], [0.5, [5, 12, 17, 21], 0.42], [1, [0, 12, 19, 24, 28], 1.5]].forEach(([d, c, h], i) => c.forEach((s, j) => { horn(H + d, k + s, h, 0.18 * v, f); if (j) padn('padChoir', H + d, k + 12 + s, 0.12 * v, f, { a: 0.05, h, r: i === 2 ? 2 : 0.25 }); bell(H + d + j * 0.05, k + 24 + s, 0.17 * v, f); })); e.hit('davul', H + 1, 0.45 * v, 0.9, f); sparkle(H + 1.2, 1.8, 22, 86, 106, 0.16 * v, 0);
    } },
    achievement: { max: 1, gap: 0.4, len: 2, prio: 1, duck: [0.35, 0.8], f(t, v) {
      const f = e.far(0), b = th.base(67) + bright();
      [[0, [0, 4, 7]], [0.17, [5, 9, 12]], [0.36, [7, 11, 14, 19]]].forEach(([d, c], i) => c.forEach((s, j) => { lead('orbell', t + d + j * 0.012, b + s, 0.21 * v, f); if (i === 2) padn('padGold', t + d, b + s - 12, 0.1 * v, f, { a: 0.08, h: 0.5, r: 0.9 }); }));
      e.osc('sine', t + 0.36, 0.3 * v, mtof(b - 17), e.near(0), { a: 0.005, h: 0.3, r: 0.6 }); sparkle(t + 0.45, 0.9, 12, 88, 106, 0.15 * v, 0);
    } },
  };

  const TRIM = { dig: 1.292, clink: 0.647, full: 0.601, perfect: 0.422, unload: 0.526, coin: 1.467, buy: 0.894, deny: 0.523, click: 0.837, hot: 0.846, overheat: 0.443, warn: 1.536, bomb: 0.711, hit: 1.287, geyser: 0.388, frost: 0.958, magnet: 0.502, dynamite: 0.398, vein: 0.724, combo: 0.726, comboLost: 0.52, angry: 0.393, survive: 0.584, layerDone: 0.648, prestige: 0.737, robotDown: 0.478, robotFix: 0.575, achievement: 0.466, ultReady: 0.599, ult: 0.709, nova: 0.9, evolve: 0.498, evolveDone: 0.582, phoenix: 0.376, phoenixHit: 0.432, treasure: 0.569, bossIn: 0.377, roar: 0.338, rage: 0.352, bossHurt: 0.588, bossDown: 0.503, arrive: 0.6, slam: 0.83, step: 0.51, ignite: 0.43, wing: 1.127, omen: 0.95, supernova: 0.6, warp: 0.5 };
  const state = {}; for (const n in D) state[n] = { ends: new Float64Array(D[n].max), last: -9, trim: TRIM[n] || 1 };
  let busy = new Float64Array(28);

  return {
    names: Object.keys(D), defs: D,
    play(name, v, p, pan) {
      const d = D[name]; if (!d) return false;
      const s = state[name], now = e.ctx.currentTime, t = now + 0.004;
      if (!(v > 0.004) || now - s.last < d.gap || e.live > (d.prio === 2 ? 340 : d.prio ? 240 : 150)) return false;
      let k = -1; for (let i = 0; i < s.ends.length; i++) if (s.ends[i] <= now) { k = i; break; }
      if (k < 0) return false;
      let b = -1; for (let i = 0; i < busy.length; i++) if (busy[i] <= now) { b = i; break; }
      if (b < 0 && !d.prio) return false;
      if (d.f(t, Math.min(v, 1.6) * s.trim, clamp(p, 0.25, 4), pan) === false) return false;
      s.last = now; s.ends[k] = now + d.len; if (b >= 0) busy[b] = now + d.len;
      if (d.duck) e.duck(t, d.duck[0] * Math.min(1, v), d.duck[1], d.duck[2]);
      if (d.hush) e.hush(t, d.hush[0] * Math.min(1, v), d.hush[1], d.hush[2]);
      if (d.drop && e.drop) e.drop(t + d.drop); // the music comes back in on the hit
      return true;
    },
  };
}

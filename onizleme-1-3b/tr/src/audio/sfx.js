// One-shot effects. t = start time, v = volume, p = pitch multiplier, pan = -1..1
import { clamp, mtof } from './util.js';
import { SFX } from '../config.js';

// timbre of the ground per layer: [rate, brightness Hz]
const GROUND = [[0.92, 5200], [1.08, 7500], [1.3, 10000], [0.74, 4200], [1.18, 9000]];
const GEMS = [[0, 2, 4], [0, 1, 3], [1, 3, 4], [2, 4, 0], [1, 0, 3]];

export function createSfx(e, th) {
  const { rng } = e, R = rng.range;
  const st = i => Math.pow(2, i / 12);
  const nz = (kind, t, g, dest, o) => e.swell(kind, t, g, o.rate || 1, dest, o);
  const bell = (t, midi, g, dest, name = 'bell') => e.hit(name, t, g, mtof(midi) / 1000 * (1 + R(-0.0015, 0.0015)), dest);
  const lead = (name, t, midi, g, dest) => e.hit(name, t, g, mtof(midi) / 523.25, dest);
  const padn = (name, t, midi, g, dest, o) => e.swell(name, t, g, mtof(midi) / 261.63, dest, o);
  const brass = (t, midi, d, g, dest, bright = 2600) => { const f = mtof(midi); for (const det of [-7, 6]) e.osc('sawtooth', t, g * 0.5, f, dest, { a: 0.03, h: d, r: 0.35, det: det + R(-2, 2), lp: 380 + f, lp1: bright, lpt: 0.14, q: 0.8 }); };
  const sparkle = (t, dur, n, lo, hi, g, pan) => { for (let i = 0; i < n; i++) { const u = i / n; bell(t + u * dur + R(0, 0.025), th.base(lo) + th.deg(Math.floor(R(0, (hi - lo) / 2.4))), g * (1 - u * 0.65) * R(0.55, 1), e.far(clamp((pan || 0) + R(-0.9, 0.9), -1, 1)), 'gem' + ((rng() * 5) | 0)); } };
  const bright = () => (th.style.minor ? 3 : 0); // fanfares borrow the relative major so they shine without clashing
  const tri = () => (th.style.minor ? [0, 3, 7, 12] : [0, 4, 7, 12]);
  let lastGem = 0, lastCrunch = 0, clinkAt = 0, clinkHeat = 0, clinkT = 0, streak = 0, streakT = -99, coinAt = 0, coinN = 0, veinStep = 0;

  const boom = (t, v, p, pan, size) => {
    const n = e.near(pan), f = e.far(pan);
    e.osc('sine', t, 0.27 * v, 128 * p, n, { a: 0.003, h: 0.04, r: 0.7 * size, f1: 34 * p, ft: 0.45 * size });
    e.hit(rng() < 0.5 ? 'blast0' : 'blast1', t, 0.75 * v, p / Math.pow(size, 0.6), f);
    e.osc('triangle', t, 0.45 * v, 240 * p, n, { a: 0.002, h: 0.02, r: 0.4 * size, f1: 58 * p, ft: 0.28 });
    nz('white', t, 1.15 * v, f, { a: 0.002, h: 0.05, r: 0.95 * size, lp: 7000 * p, lp1: 170, lpt: 0.7 * size, rate: 0.7 });
    nz('brown', t + 0.03, 0.25 * v, n, { a: 0.03, h: 0.12, r: 1.5 * size, lp: 900, lp1: 140, rate: 0.9 });
    for (let i = 0; i < 3; i++) e.hit('crunch' + ((rng() * 6) | 0), t + 0.09 + i * R(0.07, 0.16), 0.42 * v * (1 - i * 0.2), R(0.42, 0.8), e.far(clamp(pan + R(-0.5, 0.5), -1, 1)));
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
      clinkHeat = clinkHeat * Math.exp(-(t - clinkT) / 0.3) + 1; clinkT = clinkAt = t;
      const set = GEMS[th.layer]; let k = rng.pick(set); if (k === lastGem) k = rng.pick(set); lastGem = k;
      const r = rng(), semi = th.snap(12 * Math.log2(clamp(p, 0.25, 4))), extra = r < 0.56 ? 0 : r < 0.72 ? 12 : r < 0.86 ? 7 : -5;
      const m = th.base(78) + th.snap(semi + extra), soft = extra === 12 ? 0.85 : 1, dens = 1 / (1 + 0.16 * Math.max(0, clinkHeat - 1));
      e.hit('gem' + k, t, 0.34 * v * soft * dens * R(0.82, 1.1) * Math.pow(mtof(m) / 1000, 0.15), mtof(m) / 1000 * (1 + R(-0.004, 0.004)), (rng() < 0.6 ? e.far : e.near)(clamp((pan || 0) + R(-0.3, 0.3), -1, 1)));
    } },
    full: { max: 2, gap: 0.25, len: 0.7, duck: [0.12, 0.15], f(t, v, p, pan) {
      const b = th.base(74), n = e.near(pan), f = e.far(pan);
      e.hit('clank1', t, 0.2 * v, 1.25 * p, n);
      bell(t, b + th.deg(3) - 12, 0.3 * v, f); bell(t + 0.085, b, 0.42 * v, f); bell(t + 0.085, b + 12, 0.12 * v, f);
    } },
    perfect: { max: 2, gap: 0.2, len: 1.6, prio: 1, duck: [0.32, 0.45], f(t, v, p, pan) {
      if (Math.abs(p - 1) < 0.01) { streak = t - streakT < 16 ? Math.min(streak + 1, 6) : 0; } else streak = 0;
      streakT = t;
      const n = e.near(pan), f = e.far(pan), b = th.base(72) + Math.min(14, th.snap(21 * Math.log2(p))) + (streak ? th.deg(streak) : 0), c = [0, 7, 12, th.style.minor ? 15 : 16, 19];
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
      const b = th.base(83) + th.snap(12 * Math.log2(clamp(p, 0.25, 4)) + Math.min(12, coinN * 0.7)), d = clamp(1 - coinN * 0.04, 0.6, 1), o = e.far(clamp((pan || 0) + R(-0.2, 0.2), -1, 1));
      bell(t, b, 0.17 * v * d, o, 'coin' + (coinN & 1)); bell(t + 0.055, b + (th.style.minor ? 5 : 7), 0.26 * v * d * R(0.85, 1.1), o, 'coin' + (rng() < 0.5 ? 1 : 0));
    } },
    buy: { max: 3, gap: 0.05, len: 0.6, duck: [0.1, 0.12], f(t, v, p, pan) {
      const n = e.near(pan), f = e.far(pan), b = th.base(67) + th.snap(12 * Math.log2(p)), c = tri(), inv = (rng() * 3) | 0;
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
      for (let i = 0; i < 13; i++) bell(t + Math.pow(i / 13, 0.8) * 0.8 + R(0, 0.02), b + th.deg(i), 0.22 * v * (1 - i * 0.045), e.far(i / 6 - 1), 'gem' + (i % 5));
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
      const f = e.far(pan), b = th.base(76) + th.snap(12 * Math.log2(p)); veinStep = (veinStep + 1 + ((rng() * 2) | 0)) % 5;
      for (let i = 0; i < 3; i++) bell(t + i * 0.06, b + th.deg(veinStep + i * 2), (0.25 - i * 0.03) * v, f, i === 1 ? 'gem1' : 'bell');
      padn('padGlass', t, b - 12 + th.deg(veinStep), 0.12 * v, f, { a: 0.05, h: 0.12, r: 0.5 }); sparkle(t + 0.15, 0.3, 3, 93, 106, 0.1 * v, pan);
    } },
    combo: { max: 2, gap: 0.08, len: 0.7, duck: [0.12, 0.15], f(t, v, p, pan) {
      const f = e.far(pan), b = th.base(69) + th.snap(12 * Math.log2(clamp(p, 0.25, 4)));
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
      e.hit('taiko0', t, 0.42 * v, 0.8, f); e.osc('sine', t, 0.2 * v, 92, n, { a: 0.004, h: 0.15, r: 1.2, f1: 32, ft: 0.9 });
      for (const [m, det, g] of [[1, -9, 1], [1, 8, 1], [2, -5, 0.8], [2, 6, 0.8], [2 * st(1), 0, 0.45], [3, 4, 0.4]]) e.osc('sawtooth', t + 0.02, 0.21 * g * v, b * m, f, { a: 0.12, h: 1.2, r: 1.9, f1: b * m * 0.97, det, lp: 220, lp1: 2400, lpt: 0.55, q: 1.4 });
      padn('padDark', t, th.base(45) + 1, 0.2 * v, f, { a: 0.5, h: 1.4, r: 1.6, lp: 900, lp1: 3200, lpt: 1.4 });
      nz('brown', t, 0.18 * v, n, { a: 0.4, h: 1.7, r: 1.6, lp: 420, lp1: 190, rate: 0.8 }); nz('rumble', t, 0.6 * v, f, { a: 0.3, h: 1.8, r: 1.6, lp: 900, lp1: 260, rate: 0.85 }); e.hit('blast0', t, 0.4 * v, 0.7, f);
      nz('pink', t + 0.1, 0.28 * v, f, { a: 1.1, h: 0.3, r: 1.4, ft: 'bandpass', q: 0.7, lp: 260, lp1: 1500, lpt: 1.4 });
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
      [0, 2, 3, 5].forEach((d, i) => { const fr = mtof(b + th.deg(d)) * p; e.osc('sine', t + 0.03 + i * 0.065, 0.3 * v, fr * 0.94, f, { a: 0.005, h: 0.02, r: 0.1, f1: fr * 1.02, ft: 0.05 }); e.osc('square', t + 0.03 + i * 0.065, 0.055 * v, fr, n, { a: 0.005, h: 0.02, r: 0.07, lp: 2600 }); });
      bell(t + 0.3, b + 12, 0.2 * v, f);
    } },
    achievement: { max: 1, gap: 0.4, len: 2, prio: 1, duck: [0.35, 0.8], f(t, v) {
      const f = e.far(0), b = th.base(67) + bright();
      [[0, [0, 4, 7]], [0.17, [5, 9, 12]], [0.36, [7, 11, 14, 19]]].forEach(([d, c], i) => c.forEach((s, j) => { lead('orbell', t + d + j * 0.012, b + s, 0.21 * v, f); if (i === 2) padn('padGold', t + d, b + s - 12, 0.1 * v, f, { a: 0.08, h: 0.5, r: 0.9 }); }));
      e.osc('sine', t + 0.36, 0.3 * v, mtof(b - 17), e.near(0), { a: 0.005, h: 0.3, r: 0.6 }); sparkle(t + 0.45, 0.9, 12, 88, 106, 0.15 * v, 0);
    } },
  };

  const TRIM = { dig: 1.305, clink: 1.002, full: 0.63, perfect: 0.488, unload: 0.63, coin: 1.712, buy: 0.938, deny: 0.523, click: 0.846, hot: 0.845, overheat: 0.465, warn: 1.589, bomb: 0.708, hit: 1.446, geyser: 0.398, frost: 0.952, magnet: 0.501, dynamite: 0.409, vein: 0.843, combo: 0.769, comboLost: 0.551, angry: 0.544, survive: 0.639, layerDone: 0.617, prestige: 0.574, robotDown: 0.506, robotFix: 0.609, achievement: 0.493 };
  const state = {}; for (const n of SFX) state[n] = { ends: new Float64Array(D[n].max), last: -9, trim: TRIM[n] || 1 };
  let busy = new Float64Array(28);

  return {
    names: SFX, defs: D,
    play(name, v, p, pan) {
      const d = D[name]; if (!d) return false;
      const s = state[name], now = e.ctx.currentTime, t = now + 0.004;
      if (!(v > 0.004) || now - s.last < d.gap || (e.live > 150 && !d.prio)) return false;
      let k = -1; for (let i = 0; i < s.ends.length; i++) if (s.ends[i] <= now) { k = i; break; }
      if (k < 0) return false;
      let b = -1; for (let i = 0; i < busy.length; i++) if (busy[i] <= now) { b = i; break; }
      if (b < 0 && !d.prio) return false;
      if (d.f(t, Math.min(v, 1.6) * s.trim, clamp(p, 0.25, 4), pan) === false) return false;
      s.last = now; s.ends[k] = now + d.len; if (b >= 0) busy[b] = now + d.len;
      if (d.duck) e.duck(t, d.duck[0] * Math.min(1, v), d.duck[1], d.duck[2]);
      return true;
    },
  };
}

// Sustained sounds. Levels are plain targets; tick() smooths them so callers may set them every frame for free.
import { mtof } from './util.js';

const RATE = [0.88, 1.02, 1.16, 0.74, 1.1], GLASS = [0.12, 0.4, 0.95, 0.5, 0.75], BRIGHT = [3800, 5600, 9000, 3400, 7500];

export function createLoops(e, th) {
  const { ctx, rng } = e, R = rng.range;
  const src = (name, rate, to) => { const s = ctx.createBufferSource(); s.buffer = e.buf(name); s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(ctx.currentTime, rng() * s.buffer.duration * 0.9); return s; };
  const osc = (type, f, to, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(); return o; };
  const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const G = e.gain;

  // build(out) returns { nodes to stop, nodes to disconnect, set(level, time constant) }
  const DEF = {
    dig(out) {
      const lp = filt('lowpass', 2500, 0.5, out), a = G(0, lp), g = G(0, lp), b = G(0, out), bp = filt('bandpass', 420, 0.7, b), s = src('crunchLoop', 0.9, a), z = src('glassLoop', 1, g), r = src('pink', 0.8, bp), low = G(0, out), l2 = filt('lowpass', 130, 0.7, low), q = src('brown', 1, l2);
      return { stop: [s, z, r, q], all: [s, z, r, q, a, g, b, bp, lp, low, l2], set(v) { const L = th.layer, w = R(0.8, 1.15); e.ramp(a.gain, v * 0.95 * w, 0.045); e.ramp(g.gain, v * GLASS[L] * 0.8, 0.05); e.ramp(b.gain, v * 0.5 * w, 0.06); e.ramp(low.gain, v * 0.5, 0.06); e.ramp(lp.frequency, 900 + BRIGHT[L] * v, 0.06); e.ramp(bp.frequency, R(330, 560), 0.12); e.ramp(s.playbackRate, RATE[L] * (0.9 + 0.16 * v), 0.1); e.ramp(z.playbackRate, 0.8 + 0.3 * v, 0.1); } };
    },
    crane(out) {
      const g = G(0, out), lp = filt('lowpass', 420, 0.8, g), w = G(0, out), wl = filt('bandpass', 700, 1.5, w), o1 = osc('sawtooth', 52, lp), o2 = osc('sawtooth', 52, lp, 13), o3 = osc('triangle', 312, wl), o4 = osc('triangle', 312, wl, 9), n = G(0, out), nf = filt('bandpass', 1100, 0.7, n), s = src('pink', 0.7, nf);
      return { stop: [o1, o2, o3, o4, s], all: [o1, o2, o3, o4, s, g, lp, w, wl, n, nf], set(v) { const f = 44 + 34 * v; e.ramp(g.gain, v * 0.2, 0.07); e.ramp(lp.frequency, 320 + 700 * v, 0.1); e.ramp(w.gain, v * v * 0.05, 0.1); e.ramp(n.gain, v * 0.06, 0.1); e.ramp(o1.frequency, f, 0.12); e.ramp(o2.frequency, f, 0.12); e.ramp(o3.frequency, f * 6, 0.12); e.ramp(o4.frequency, f * 6, 0.12); e.ramp(wl.frequency, f * 9, 0.12); } };
    },
    lava(out) {
      const g = G(0, out), s = src('bubbles', 0.85, g), r = G(0, out), lp = filt('lowpass', 240, 0.5, r), q = src('rumble', 0.7, lp), h = G(0, out), hf = filt('bandpass', 900, 0.4, h), p = src('pink', 0.5, hf);
      return { stop: [s, q, p], all: [s, q, p, g, r, lp, h, hf], set(v, A) { e.ramp(g.gain, v * (0.5 + 0.35 * A), 0.3); e.ramp(r.gain, v * (0.3 + 0.75 * A * A), 0.4); e.ramp(h.gain, v * (0.035 + 0.1 * A * A), 0.4); e.ramp(s.playbackRate, 0.82 + 0.35 * A, 0.5); e.ramp(lp.frequency, 260 + 420 * A, 0.5); } };
    },
    magnet(out) {
      const g = G(0, out), am = G(0.75, g), dep = G(0.25, am.gain), lfo = osc('sine', 7, dep), lp = filt('lowpass', 900, 3, am), f = mtof(th.base(43)), o1 = osc('sawtooth', f, lp, -6), o2 = osc('sawtooth', f, lp, 7), o3 = osc('sine', f * 3, am), hg = G(0, out), hf = filt('highpass', 2500, 0.7, hg), z = src('glassLoop', 1.3, hf);
      return { stop: [lfo, o1, o2, o3, z], all: [lfo, o1, o2, o3, z, g, am, lp, dep, hg, hf], set(v) { e.ramp(g.gain, v * 0.13, 0.1); e.ramp(lp.frequency, 400 + 1300 * v, 0.15); e.ramp(lfo.frequency, 5 + 5 * v, 0.2); e.ramp(hg.gain, v * 0.3, 0.12); } };
    },
    // optional extra: feed the scoop heat (0..1) for a rising sizzle and a thin, tightening tone
    heat(out) {
      const g = G(0, out), bp = filt('bandpass', 3500, 0.6, g), s = src('white', 0.9, bp), c = G(0, out), k = src('crunchLoop', 1.8, c), t = G(0, out), am = G(0.6, t), dep = G(0.4, am.gain), lfo = osc('sine', 4, dep), f = mtof(th.base(57)), o1 = osc('triangle', f, am, -5), o2 = osc('triangle', f, am, 6);
      return { stop: [s, k, lfo, o1, o2], all: [s, k, lfo, o1, o2, g, bp, c, t, am, dep], set(v) { const x = Math.max(0, (v - 0.35) / 0.65), y = x * x; e.ramp(g.gain, y * 0.13, 0.08); e.ramp(bp.frequency, 2600 + 3600 * x, 0.1); e.ramp(c.gain, y * 0.3, 0.08); e.ramp(t.gain, y * 0.15, 0.08); e.ramp(lfo.frequency, 3.5 + 11 * y, 0.1); const p = mtof(th.base(57)) * Math.pow(2, x * 7 / 12); e.ramp(o1.frequency, p, 0.1); e.ramp(o2.frequency, p * (1 + 0.012 * y), 0.1); } };
    },
  };
  // the lava tornado: wind that turns, ore rattling round in it, a low growl. Its own sample may arrive late, then noise stands in
  DEF.tornado = out => {
    const name = e.buf('wind') ? 'wind' : 'pink', g = G(0, out), lp = filt('lowpass', 1200, 0.6, g), w = src(name, 0.8, lp), w2 = src(name, 0.52, lp), lo = G(0, out), lf = filt('lowpass', 210, 0.6, lo), q = src('rumble', 0.7, lf);
    const ore = G(0, out), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : G(1), am = G(0.6, pan), k = src('crunchLoop', 1.05, am), z = G(0.5, am), gl = src('glassLoop', 0.92, z); pan.connect(ore);
    const l1 = osc('sine', 1.5, (() => { const d = G(0.75); if (pan.pan) d.connect(pan.pan); return d; })()), l2 = osc('sine', 3, G(0.38, am.gain)), dn = G(0, g), f = mtof(th.base(33)), o1 = osc('sawtooth', f, lp2(dn), -8), o2 = osc('sawtooth', f * 1.5, lp2(dn), 7);
    function lp2(to) { return filt('lowpass', 420, 1, to); }
    return { stop: [w, w2, q, k, gl, l1, l2, o1, o2], all: [w, w2, q, k, gl, l1, l2, o1, o2, g, lp, lo, lf, ore, pan, am, z, dn], set(v) { const u = Math.sqrt(v), W = R(0.92, 1.08); e.ramp(g.gain, u * 0.8 * W, 0.08); e.ramp(lp.frequency, 500 + 6500 * v * W, 0.12); e.ramp(w.playbackRate, 0.62 + 0.42 * v * W, 0.2); e.ramp(w2.playbackRate, 0.42 + 0.2 * v, 0.2); e.ramp(lo.gain, u * 0.55, 0.1); e.ramp(ore.gain, v * 0.62, 0.1); e.ramp(k.playbackRate, 0.8 + 0.35 * v * W, 0.2); e.ramp(l1.frequency, 0.8 + 1.1 * v, 0.2); e.ramp(l2.frequency, 1.6 + 2.2 * v, 0.2); e.ramp(dn.gain, v * 0.14, 0.15); } };
  };
  const LEVEL = { dig: 0.25, crane: 0.22, lava: 0.32, magnet: 0.32, heat: 0.48, tornado: 0.3 }, outs = {}; for (const n in LEVEL) outs[n] = G(LEVEL[n], e.loopOut);
  const names = Object.keys(DEF), L = {}; for (const n of names) L[n] = { target: 0, cur: -1, node: null, idle: 0, a: -1 };

  return {
    set(name, v) { const l = L[name]; if (l) l.target = v > 0 ? (v < 1 ? +v : 1) : 0; },
    active() { let n = 0; for (const k of names) if (L[k].node) n++; return n; },
    tick(dt, anger) {
      for (let i = 0; i < names.length; i++) {
        const n = names[i], l = L[n], v = l.target;
        if (!l.node) { if (v < 0.004) continue; l.node = DEF[n](outs[n]); l.cur = -1; }
        if (v < 0.004) { l.idle += dt; if (l.idle > (n === 'lava' ? 3 : n === 'tornado' ? 0.5 : 1)) { for (const s of l.node.stop) s.stop(); for (const s of l.node.all) s.disconnect(); l.node = null; continue; } } else l.idle = 0;
        // dig keeps wobbling so the grind stays alive; others only move when their value moved
        if (n === 'dig' || n === 'tornado' ? v > 0 || l.cur !== 0 : Math.abs(v - l.cur) > 0.004 || (n === 'lava' && Math.abs(anger - l.a) > 0.01) || (v === 0 && l.cur !== 0)) { l.node.set(v, anger); l.cur = v; l.a = anger; }
      }
    },
  };
}

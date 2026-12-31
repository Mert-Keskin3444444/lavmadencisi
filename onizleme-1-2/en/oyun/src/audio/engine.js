// Context, buses, limiter, reverb, cheap voice helpers.
import { clamp } from './util.js';
import { data, SR } from './bank.js';

const PANS = 7;
const curve = v => Math.pow(clamp(+v || 0, 0, 1), 1.5);

function cleanup() { const a = this._chain; if (!a) return; this._chain = null; this.onended = null; for (let i = 0; i < a.length; i++) a[i].disconnect(); this._e.live--; }

export function createEngine(ctx, rng) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const e = { ctx, rng, live: 0, made: 0 };

  // master: rumble filter -> limiter -> makeup trim -> hard safety curve
  const clip = ctx.createWaveShaper(), N = 4097, c = new Float32Array(N), K = 0.82;
  for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x) * 2; c[i] = Math.sign(x) * (a < K ? a : K + (0.97 - K) * Math.tanh((a - K) / (0.97 - K))); }
  clip.curve = c; clip.connect(ctx.destination);
  const post = G(0.5 * 0.8, clip);
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -7; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(post);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30; hp.Q.value = 0.5; hp.connect(lim);
  const mix = e.mix = G(1, hp);

  const buffers = new Map();
  e.buf = name => {
    let b = buffers.get(name);
    if (!b) { const d = data(name); b = ctx.createBuffer(d.length, d[0].length, name === 'ir' ? ctx.sampleRate : SR); for (let i = 0; i < d.length; i++) b.getChannelData(i).set(d[i]); buffers.set(name, b); }
    return b;
  };

  const conv = ctx.createConvolver(); conv.normalize = true; conv.buffer = e.buf('ir'); // (its buffer must match the device rate)
  conv.connect(G(1.15, mix));

  // sfx: a fixed grid of pan positions, each with a dry and a wet entry
  const sfxVol = G(1, mix), sfxSend = G(0.4, conv), dry = [], far = [];
  for (let i = 0; i < PANS; i++) {
    let p = sfxVol;
    if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = (i / (PANS - 1) * 2 - 1) * 0.8; p.connect(sfxVol); }
    dry.push(G(1, p)); const f = G(1, p); f.connect(sfxSend); far.push(f);
  }
  const slot = p => Math.round((clamp(p || 0, -1, 1) + 1) / 2 * (PANS - 1));
  e.near = p => dry[slot(p)]; e.far = p => far[slot(p)];
  e.loopOut = G(1, sfxVol);

  // music: rhythm stays dry, tone goes through a mood filter and into the reverb
  const tVol = G(0.72, mix), rVol = G(0.72, mix), tDuck = G(1, tVol), rDuck = G(1, rVol), mSend = G(0.4, conv); tVol.connect(mSend);
  const tone = e.toneFilter = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 1500; tone.Q.value = 0.4; tone.connect(tDuck);
  e.musicSend = mSend;
  const mp = [];
  for (let i = 0; i < 5; i++) { let p = tone; if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = (i - 2) * 0.3; p.connect(tone); } mp.push(p); }
  e.tone5 = mp; e.tone = tone; e.rhythm = rDuck;

  let mv = 1, sv = 1;
  const ramp = (p, v, tc) => p.setTargetAtTime(v, ctx.currentTime, tc);
  e.ramp = ramp;
  e.setMusic = v => { mv = 0.72 * curve(v); ramp(tVol.gain, mv, 0.05); ramp(rVol.gain, mv, 0.05); };
  e.setSfx = v => { sv = curve(v); ramp(sfxVol.gain, sv, 0.03); ramp(sfxSend.gain, 0.4 * sv, 0.03); };
  let duckEnd = 0, duckAmt = 0;
  e.duck = (t, amt, hold, rel = 0.35) => {
    amt *= Math.min(1, sv * 1.3);
    if (t < duckEnd && amt < duckAmt) return;
    duckAmt = amt; duckEnd = t + hold;
    for (const p of [tDuck.gain, rDuck.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(1 - amt, t, 0.025); p.setTargetAtTime(1, t + hold, rel); }
  };

  const own = (src, ...chain) => { src._chain = [src, ...chain]; src._e = e; src.onended = cleanup; e.live++; e.made++; return src; };

  // one-shot sample
  e.hit = (name, t, g, rate, dest) => {
    const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = e.buf(name); s.playbackRate.value = rate; a.gain.value = g; s.connect(a); a.connect(dest); s.start(t); return own(s, a);
  };
  // enveloped (optionally looped, filtered) sample. o: a attack, h hold, r release, lp/lp1/lpt filter sweep, ft type, q, rate1/rt pitch glide, off offset
  e.swell = (name, t, g, rate, dest, o) => {
    const s = ctx.createBufferSource(), a = ctx.createGain(), b = e.buf(name); s.buffer = b; s.loop = o.loop !== false; s.playbackRate.value = rate;
    const at = o.a || 0.005, h = o.h || 0, r = o.r || 0.1;
    a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.setTargetAtTime(0, t + at + h, r / 4.6);
    if (o.rate1) { s.playbackRate.setValueAtTime(rate, t); s.playbackRate.exponentialRampToValueAtTime(o.rate1, t + (o.rt || at + h + r)); }
    a.connect(dest); let f = null;
    if (o.lp) { f = ctx.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.Q.value = o.q || 0.6; f.frequency.value = o.lp; if (o.lp1) { f.frequency.setValueAtTime(o.lp, t); f.frequency.exponentialRampToValueAtTime(o.lp1, t + (o.lpt || at + h + r)); } s.connect(f); f.connect(a); } else s.connect(a);
    s.start(t, o.off === undefined ? rng() * b.duration * 0.9 : o.off); s.stop(t + at + h + r * 1.5 + 0.02);
    return f ? own(s, f, a) : own(s, a);
  };
  // enveloped oscillator. o: a, h, r, f1/ft glide, lp/lp1, q, det
  e.osc = (type, t, g, f, dest, o) => {
    const s = ctx.createOscillator(), a = ctx.createGain(); s.type = type; s.frequency.value = f; if (o.det) s.detune.value = o.det;
    const at = o.a || 0.004, h = o.h || 0, r = o.r || 0.1;
    if (o.f1) { s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(o.f1, t + (o.ft || at + h + r)); }
    a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.setTargetAtTime(0, t + at + h, r / 4.6);
    a.connect(dest); let fl = null;
    if (o.lp) { fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || 0.7; fl.frequency.value = o.lp; if (o.lp1) { fl.frequency.setValueAtTime(o.lp, t); fl.frequency.exponentialRampToValueAtTime(o.lp1, t + (o.lpt || at + h + r)); } s.connect(fl); fl.connect(a); } else s.connect(a);
    s.start(t); s.stop(t + at + h + r * 1.5 + 0.02);
    return fl ? own(s, fl, a) : own(s, a);
  };
  e.gain = G;
  return e;
}

// Generative score. A 16-step lookahead sequencer; sections of 8 bars choose harmony, motif and arrangement,
// and the smoothed anger decides how many instruments join in. Guardians have a score of their own (fight), the fever
// puts a faster layer on top of whatever is playing, and drop(t) lets a big effect bring the music back in exactly on its hit.
import { clamp, mtof } from './util.js';

// two-bar melodic rhythms on a 32-step grid
const RHYTHMS = [
  [0, 3, 6, 12, 16, 19, 24], [0, 4, 7, 10, 20, 24], [2, 6, 8, 14, 18, 22], [0, 6, 12, 14, 16, 22, 28], [4, 7, 10, 16, 23, 26],
  [0, 3, 8, 11, 16, 24, 27, 30], [0, 8, 14, 16, 26], [6, 8, 11, 16, 22, 24], [0, 10, 12, 16, 20, 23, 26],
];
const SPARSE = [[0, 12, 20], [4, 10, 24], [0, 6, 22], [8, 14, 16], [0, 19, 24]];
const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 2, 4, 3, 1], [3, 1, 2, 0, 3, 2, 4, 2], [0, 3, 1, 4, 2, 3, 1, 2], [0, 2, 4, 3, 1, 3, 2, 4], [4, 3, 2, 1, 0, 1, 2, 3]];
const BASS = [
  [[0, 0, 1], [10, 0, 0.6]], [[0, 0, 1], [6, 0, 0.55], [8, 7, 0.7], [14, 12, 0.5]], [[0, 0, 1], [3, 0, 0.5], [6, 12, 0.6], [10, 7, 0.7], [14, -5, 0.45]],
  [[0, 0, 1], [7, 7, 0.55], [10, 12, 0.6], [12, 7, 0.55]], [[0, 0, 1], [4, 0, 0.4], [6, 0, 0.7], [11, 7, 0.5], [14, 12, 0.6]],
];
const KICK = [[[0, 1], [10, 0.6]], [[0, 1], [7, 0.5], [10, 0.75]], [[0, 1], [6, 0.6], [8, 0.8], [14, 0.4]], [[0, 1], [3, 0.45], [8, 0.9], [11, 0.55]]];
const HAND = [[3, 6, 11, 14], [2, 5, 7, 10, 13], [3, 4, 7, 10, 12, 15], [6, 7, 11, 13, 14]];
const OST = [0, 0, 12, 0, 0, 7, 0, 0, 0, 0, 12, 0, 7, 0, 5, 7];
const WAR = [[1, 0, 0, 0.5, 0, 0, 0.8, 0, 0.55, 0, 0.8, 0, 0.9, 0, 0.5, 0.6], [1, 0, 0.4, 0.5, 0, 0.6, 0.85, 0, 1, 0, 0.45, 0.5, 0, 0.8, 0.6, 0.7]];
// how a section is played; a kind never follows itself. gap = drums stay out for that many bars, talk = a second voice answers
const KINDS = {
  song: { lead: true, arp: 0.35 }, groove: { lead: false, arp: 1 }, talk: { lead: true, arp: 0.2, talk: true }, air: { lead: false, arp: 0.7, airy: true },
  rise: { lead: true, arp: 0.6, gap: 4 }, low: { lead: false, arp: 0, talk: true, gap: 0, bass: true },
};
const NEXT = { song: ['groove', 'talk', 'low', 'air'], groove: ['song', 'rise', 'talk'], talk: ['air', 'groove', 'low'], air: ['rise', 'song'], rise: ['talk', 'groove', 'low'], low: ['song', 'rise'] };
// darbuka patterns: d = düm, t = tek, k = ka
const DARBUKA = ['d.t...t.d...t.k.', 'd..td.t.d..tt.k.', 'dk.tk.t.d.k.t.kk'];
// guardians: themes over four bars [step, scale degree, length], string figures (degrees), chords per phrase
const THEMES = [
  [[0, 0, 6], [6, 1, 2], [8, 2, 4], [12, 1, 4], [16, 0, 14], [32, 4, 6], [38, 3, 2], [40, 2, 4], [44, 1, 4], [48, 0, 14]],
  [[0, 4, 4], [4, 5, 4], [8, 4, 7], [16, 2, 4], [20, 3, 4], [24, 2, 7], [32, 1, 7], [40, 2, 4], [44, 1, 4], [48, 0, 14]],
  [[0, 0, 2], [3, 0, 2], [6, 4, 9], [16, 0, 2], [19, 0, 2], [22, 5, 9], [32, 0, 2], [35, 0, 2], [38, 6, 5], [44, 5, 4], [48, 4, 14]],
  [[0, 7, 8], [8, 6, 4], [12, 5, 4], [16, 4, 14], [32, 3, 8], [40, 2, 4], [44, 3, 4], [48, 1, 6], [54, 0, 9]],
];
const FIGURES = [[0, 0, 1, 0, 2, 0, 1, 0], [0, 2, 1, 0, 4, 2, 1, 0], [0, 4, 0, 5, 0, 4, 0, 2], [0, 0, 4, 0, 0, 5, 4, 1]];
const FOE_CHORDS = { hicaz: ['I I bII I', 'iv I bII bvii'], phryg: ['i i bII i', 'VI bvii bII V'], last: ['i i VI V', 'i VI II V'] };
const HEARTBEAT = [1, 0, 0, 0.5, 0, 0, 0.9, 0, 0, 0, 0.8, 0, 0.6, 0, 0, 0.45], HUNT = [1, 0, 0.4, 0.7, 0, 0, 0.95, 0.3, 0.6, 0, 0.9, 0.4, 0.8, 0, 0.6, 0.7];

export function createMusic(e, th) {
  const { ctx, rng } = e, R = rng.range, LOOK = 0.24;
  const m = { anger: 0, I: 0, calm: false, pending: null, bars: 0, skipped: 0, foe: false, rage: 0, fever: 0, F: 0 };
  let next = -1, step = 0, bar = 0, long = 16, sec = null, section = -1, chord = null, center = 63, lastI = -1, lastCalm = null, lastF = 0, filt = 0;
  let prog = null, lastProg = -1, motif = null, other = null, kind = 'groove', transBars = 0, cut = false, foe = null, wish = '';

  const v = (name, base, t, midi, g, dest) => e.hit(name, t, g, mtof(midi) / base, dest);
  const BASE = { horn: 261.63, saz: 261.63 };
  const sing = (name, t, midi, g, dest, d = 0.4) => (name === 'horn' ? e.swell('horn', t, g, mtof(midi) / 261.63, dest, { loop: false, off: 0, a: 0.004, h: d, r: 0.16 }) : name === 'ney' ? e.swell('ney', t, g * 0.7, mtof(midi) / 523.25, dest, { loop: false, off: 0, a: 0.01, h: d, r: 0.3 }) : v(name, BASE[name] || 523.25, t, midi, name === 'celesta' ? g * 0.85 : g, dest));
  const vary = (i, n) => (i + 1 + ((rng() * (n - 1)) | 0)) % n;

  function makeMotif(sparse) {
    const r = rng.pick(sparse ? SPARSE : RHYTHMS), pos = []; let d = R(3, 7) | 0;
    for (let i = 0; i < r.length; i++) { const u = rng(); d += u < 0.36 ? -1 : u < 0.72 ? 1 : u < 0.82 ? 0 : u < 0.92 ? 2 : -3; if (d < 0) d = 1; if (d > 9) d = 7; pos.push(d); }
    return { r, pos, alt: (R(-2, 3) | 0) || 1 };
  }
  // the same tune in a new light: upside down, answered from another degree, or with a new rhythm
  function turn(q) {
    const u = rng(), mid = Math.round(q.pos.reduce((a, b) => a + b, 0) / q.pos.length);
    if (u < 0.34) return { ...q, pos: q.pos.map(p => clamp(2 * mid - p, 0, 9)) };
    if (u < 0.67) { const k = rng.chance(0.5) ? 2 : -2; return { ...q, pos: q.pos.map(p => clamp(p + k, 0, 9)), alt: -q.alt }; }
    const r = rng.pick(RHYTHMS); return { r, pos: r.map((x, i) => q.pos[i % q.pos.length]), alt: q.alt };
  }
  function newSection() {
    section++; const st = th.style;
    const idx = lastProg < 0 ? 0 : vary(lastProg, st.progs.length); lastProg = idx; prog = st.progs[idx];
    // every ~40 bars the key drifts so an hour never sits on one tonic
    transBars += 8; if (transBars > 40 && !m.calm) { transBars = 0; th.trans = th.trans ? 0 : rng.pick([-2, 3, 2]); }
    kind = wish || (section === 0 ? 'groove' : rng.pick(NEXT[kind])); wish = ''; const K = KINDS[kind], sparse = m.calm || st.half || rng.chance(0.25);
    // two tunes live side by side: one comes back in a new light, now and then a new one replaces the older
    if (!motif) motif = makeMotif(sparse); else if (rng.chance(0.3)) { other = motif; motif = makeMotif(sparse); } else if (other && rng.chance(0.45)) { const x = motif; motif = other; other = x; } else if (rng.chance(0.7)) { other = other || motif; motif = turn(motif); }
    const li = st.leads[section % 5 === 4 || rng.chance(0.3) ? 1 : 0];
    sec = { lead: K.lead, arp: rng.chance(K.arp), arpPat: rng.pick(ARPS), arpRate: rng.chance(0.35) ? 1 : 2, airy: !!K.airy, gap: K.gap || 0, talk: !!K.talk, solo: !!K.bass, bass: rng.pick(BASS), kick: rng.pick(KICK), kick2: rng.pick(KICK), hand: rng.pick(HAND), dar: rng.pick(DARBUKA), slow: rng.chance(st.half ? 0.6 : 0.3), high: rng.chance(0.5), war: rng.pick(WAR), oct: rng.chance(0.3) ? 12 : 0, li, two: st.leads[li === st.leads[0] ? 1 : 0], fill: (rng() * 4) | 0, nine: st.hicaz && rng.chance(0.6) };
  }
  function voice(pcs, root) {
    center = clamp(center + R(-1.5, 1.5), 60, 66); const out = [];
    for (let i = pcs.length > 4 ? 1 : 0; i < pcs.length; i++) { const pc = (root + pcs[i]) % 12; let x = pc + 12 * Math.round((center - pc) / 12); while (out.includes(x)) x += 12; out.push(x); }
    out.sort((a, b) => a - b); if (out.length > 3) { out[out.length - 2] -= 12; out.sort((a, b) => a - b); }
    return out;
  }
  const snapChord = midi => { let b = midi, bd = 99; for (const n of chord.v) { const x = n + 12 * Math.round((midi - n) / 12), d = Math.abs(x - midi); if (d < bd) { bd = d; b = x; } } return b; };
  const chordRoot = from => { const x = th.root() + chord.b; return from + (((x - from) % 12) + 12) % 12; };

  function startBar(t, sd, war) {
    if (m.pending) { th.set(...m.pending); m.pending = null; lastProg = -1; section = -1; motif = other = null; bar = 0; th.trans = 0; e.ramp(e.musicSend.gain, th.style.send, 0.8); }
    if (bar % 8 === 0 || !sec) newSection();
    const st = th.style, I = m.I, root = th.root(), hold = sec.slow || m.calm ? 2 : 1, dur = 16 * sd * hold;
    long = sec.nine && bar % 8 === 7 && !m.calm && !war ? 18 : 16; // the last bar of a phrase may be a 9/8 one
    if (war) {
      const pcs = bar % 4 === 2 ? [1, 8] : bar % 4 === 3 ? [10, 5] : [0, 7]; chord = { b: pcs[0], v: [root + pcs[0], root + pcs[1], root + pcs[0] + 12] };
      for (const x of chord.v) e.swell('padDark', t, 0.085, mtof(x) / 261.63, e.tone, { a: 0.05, h: 15 * sd, r: 0.5, lp: 1400, lp1: 3600 });
      e.swell('trem', t, 0.05, mtof(root + 25) / 261.63, e.tone5[bar & 1 ? 3 : 1], { a: 14 * sd, h: sd, r: 0.3 });
      if (bar % 4 === 0) e.hit('crash', t, 0.1, R(0.9, 1.05), e.rhythm);
    } else if (bar % hold === 0 || !chord || chord.war) {
      const pcs = prog[((bar / hold) | 0) % 4], vs = voice(pcs, root); chord = { b: pcs[0], v: vs };
      const g = (m.calm ? 0.125 : 0.085 - 0.015 * I) * (sec.airy ? 1.15 : 1);
      vs.forEach((x, i) => e.swell(st.pad, t + i * 0.018, g * (x > 66 ? 0.8 : 1), mtof(x) / 261.63, e.tone5[[1, 3, 2, 0, 4][i] || 2], { a: st.half ? 1.1 : 0.6, h: Math.max(0.1, dur - (st.half ? 1.1 : 0.6)), r: 1.5 }));
      if (m.calm) e.swell(st.pad, t, 0.09, mtof(chordRoot(38)) / 261.63, e.tone, { a: 0.8, h: dur - 0.8, r: 1.4 });
      if (I > 0.6) e.swell('padDark', t, 0.12 * (I - 0.5), mtof(root - 12 < 40 ? root : root - 12) / 261.63, e.tone, { a: 1, h: dur - 1, r: 1, lp: 1800 });
    }
    chord.war = war;
    if (I > 0.72 && !war && !m.calm) e.swell('trem', t, 0.05 * (I - 0.6), mtof(root + 24 + (bar & 1 ? 7 : 0)) / 261.63, e.tone5[bar & 1 ? 0 : 4], { a: 10 * sd, h: 2 * sd, r: 0.5 });
  }

  // the colour of the region in the drums
  function perc(kindOf, t, s, I, rh) {
    if (kindOf === 'darbuka') { const c = sec.dar[s % 16]; if (c === 'd') e.hit('dum', t, 0.24 + 0.08 * I, R(0.98, 1.02), rh); else if (c === 't' || c === 'k') e.hit(c === 't' ? 'tek' : 'ka', t, (c === 't' ? 0.17 : 0.1) * R(0.8, 1.1), R(0.97, 1.03), rh); else if (I > 0.35 && s & 1 && rng() < 0.3) e.hit('ka', t, 0.05, 1.1, rh); }
    else if (kindOf === 'metal') { if (s % 8 === 6 || (I > 0.3 && s % 8 === 3)) e.hit('clank1', t, 0.045 * R(0.8, 1.2), s === 6 ? 1.9 : 1.5, rh); if (s % 4 === 2) e.hit('tick', t, 0.14, 1.6, rh); }
    else if (kindOf === 'ice') { if (s % 8 === 4 && rng() < 0.6) e.hit('gem' + ((rng() * 5) | 0), t, 0.035, mtof(th.base(86) + th.deg((rng() * 5) | 0)) / 1000, e.tone5[(rng() * 5) | 0]); }
    else if (kindOf === 'wood') { if ([0, 3, 7, 10, 13].includes(s)) e.hit('drumHi', t, 0.08 * R(0.7, 1.1), s === 7 ? 1.35 : 1.1, rh); if (s === 6 || s === 15) e.hit('rim', t, 0.08, 0.7, rh); }
    else if (kindOf === 'march') { if (s % 4 === 0 || s === 6 || s === 7 || s === 14 || s === 15) e.hit('snare', t, (s === 4 || s === 12 ? 0.11 : 0.04) * R(0.8, 1.15) * (0.7 + 0.6 * I), 1.1, rh); if (s === 0) e.hit('davul', t, 0.13, 0.95, rh); }
    else if (kindOf === 'deep') { if (s === 0 || (s === 10 && rng() < 0.5)) e.hit('davul', t, 0.13, 0.82, rh); }
  }
  // aksak: 2+2+2+3
  function nine(t, s, g, rh) { if (s % 4 === 0 && s < 16) e.hit('dum', t, 0.3 * g, 1, rh); if (s % 4 === 2 || s === 16) e.hit('tek', t, 0.22 * g, 1, rh); if (s & 1 && rng() < 0.4) e.hit('ka', t, 0.08 * g, 1.05, rh); if (s === 0) e.hit('davul', t, 0.2 * g, 1, rh); }

  function playStep(t0, sd) {
    if (m.foe) return fightStep(t0, sd);
    const st = th.style, I = m.I, s = step, calm = m.calm, war = !calm && I > 0.94, F = calm ? 0 : m.F;
    if (s === 0) startBar(t0, sd, war);
    const t = t0 + (s & 1 ? sd * st.swing * (1 - F) : 0), rh = e.rhythm, odd = long === 18, out = sec.gap > bar % 8 && F < 0.1, on = !calm && !sec.airy && !out, fill = bar % 8 === 7 && s >= 12 && !calm && !odd;
    const b16 = (bar & 1) * 16 + s, br = chordRoot(st.half ? 33 : 35);

    // bass
    if (war) {
      const o = OST[s % 8 + (bar & 1) * 8], pc = chord.b > 6 ? chord.b - 12 : chord.b;
      e.swell('padDark', t, (s % 4 === 0 ? 0.2 : 0.13) * R(0.85, 1.1), mtof(th.base(45) + pc + o) / 261.63, e.tone5[s & 1 ? 1 : 3], { a: 0.008, h: sd * 0.45, r: 0.12, lp: 4200, lp1: 1500 });
      e.hit('spicc', t, (s % 4 === 0 ? 0.15 : 0.09) * R(0.85, 1.1), mtof(th.base(45) + pc + o) / 130.81, e.tone5[s & 1 ? 1 : 3]);
      if (bar % 2 === 0 && s === 0) for (const x of [0, 7, 12]) sing('horn', t, th.base(52) + pc + x, 0.075, e.tone, sd * 6);
      if (s % 2 === 0) v('bassGrit', 73.42, t, chordRoot(33) + (s % 8 === 6 ? 12 : 0), (s % 4 === 0 ? 0.17 : 0.11), e.tone);
    } else if (!calm) for (const [p, iv, g] of sec.bass) if (p === s && (g > 0.65 || I > 0.18 + rng() * 0.3 || sec.solo)) v(I > 0.7 || F > 0.3 ? 'bassGrit' : st.bass, 73.42, t, br + iv, (0.15 + 0.02 * I + (sec.solo ? 0.025 : 0)) * g * R(0.92, 1.05), e.tone);

    // drums
    if (war) { const g = sec.war[s]; if (g) e.hit(g > 0.75 ? 'taiko0' : 'taiko1', t, 0.25 * g * R(0.88, 1.05), R(0.94, 1.04), rh); if (s === 0 || s === 8) e.hit('kick', t, 0.22, 0.95, rh); e.hit('shake1', t, s % 4 === 0 ? 0.17 : 0.1, R(0.9, 1.1), rh); if (s === 4 || s === 12) { e.hit('brush', t, 0.3, 0.9, rh); e.hit('snare', t, 0.1, 0.9, rh); } }
    else if (odd) nine(t, s, 0.8 + 0.3 * I, rh);
    else if (on || (sec.airy && I > 0.5)) {
      const kick = bar & 4 ? sec.kick2 : sec.kick;
      for (const [p, g] of kick) if (p === s && (g > 0.9 || I > 0.1 + (1 - g) * 0.5)) e.hit('kick', t, (0.17 + 0.07 * I) * g, R(0.97, 1.03), rh);
      if (I > 0.55 && (s === 4 || s === 12) && !st.half) e.hit('kick', t, 0.12, 1.02, rh);
      const acc = s % 4 === 2 ? 1 : s % 2 === 0 ? 0.6 : 0.3; if ((s % 2 === 0 || I > 0.32) && rng() < 0.95) e.hit('shake' + (acc === 1 ? 2 : s & 1), t + R(0, 0.004), (0.1 + 0.06 * I) * acc * R(0.75, 1.15), R(0.92, 1.08), rh);
      if (st.half ? s === 8 : s === 4 || s === 12) { e.hit('rim', t, 0.11 + 0.03 * I, R(0.97, 1.03), rh); if (I > 0.22) e.hit('brush', t, 0.12 + 0.15 * I, R(0.95, 1.05), rh); }
      if (st.perc) perc(st.perc, t, s, I, rh);
      if (st.perc !== 'darbuka' && sec.hand.includes(s) && rng() < 0.45 + 0.5 * I) e.hit(rng() < 0.6 ? 'drumHi' : 'drumLo', t + R(0, 0.005), (0.12 + 0.12 * I) * R(0.6, 1.1), R(0.94, 1.06) * (st.half ? 0.85 : 1), rh);
      if (I > 0.45 && s % 4 === 2 && !st.half) e.hit(rng() < 0.12 ? 'hatOpen' : 'hat', t, 0.13 * I, R(0.95, 1.05), rh);
      if (I > 0.7 && (s === 0 || s === 11)) e.hit('taiko0', t, 0.13 * I, R(0.95, 1.02), rh);
      if (fill && I > 0.12) {
        const k = s - 12, g = (0.1 + 0.09 * I) * (0.7 + k * 0.12);
        if (sec.fill === 0) { if (rng() < 0.55 + 0.4 * I) e.hit(I > 0.5 ? 'taiko1' : 'drumLo', t, g, 1.25 - k * 0.1, rh); }
        else if (sec.fill === 1) e.hit(k & 1 ? 'ka' : 'tek', t, g * 0.8, 1 + k * 0.03, rh);
        else if (sec.fill === 2) { for (const d of k === 3 ? [0, 0.33, 0.66] : [0]) e.hit('drumHi', t + d * sd, g * 1.1, 1.2 - k * 0.06, rh); }
        else if (k === 0 || k === 3) e.hit('dum', t, g * 1.6, 1.1, rh);
      }
    } else if (out && !war && bar % 8 === sec.gap - 1 && s >= 8) e.hit('dum', t, 0.05 + 0.016 * (s - 8), 0.9 + (s - 8) * 0.02, rh); // the drums find their way back
    if (bar % 8 === 0 && s === 0 && !calm && !war && section > 0 && (I > 0.3 || F > 0.1)) e.hit('crash', t, 0.05 + 0.05 * I, R(0.95, 1.05), rh);

    // arpeggio
    if (!war && (calm ? s % 4 === 2 : sec.arp || I > 0.5) && s % (calm ? 4 : I > 0.62 ? 1 : sec.arpRate) === 0 && rng() < (calm ? 0.55 : 0.88)) {
      const a = sec.arpPat[(calm ? (b16 >> 2) : sec.arpRate === 1 || I > 0.62 ? s : s >> 1) % 8], n = chord.v[a % chord.v.length] + (a >= chord.v.length ? 12 : 0) + (sec.high || calm ? 12 : 0);
      sing(calm ? st.leads[0] : st.arp, t + R(0, 0.006), n, (calm ? 0.15 : 0.105 + 0.03 * I) * (s % 4 === 0 ? 1.2 : 0.85) * R(0.75, 1.15), e.tone5[(b16 >> 1) % 5]);
    }

    // melody: motif, repeat with a new ending, transposed answer, rest
    if (!war && (sec.lead || calm)) {
      const ph = (bar % 8) >> 1, i = motif.r.indexOf(b16);
      if (i >= 0 && !(ph === 3 && i > motif.r.length / 2) && rng() < 0.96) {
        let d = motif.pos[i]; if (ph === 1 && i >= motif.r.length - 2) d += motif.alt; if (ph === 2) d += 1; if (ph === 3) d = Math.max(0, d - 2);
        let n = th.base(62) + sec.oct + th.deg(d); if (b16 % 8 === 0 || i === motif.r.length - 1) { const c = snapChord(n); if (Math.abs(c - n) <= 3) n = c; }
        while (n > 88) n -= 12;
        const g = (calm ? 0.24 : 0.25) * (b16 % 4 === 0 ? 1.08 : 0.88) * R(0.82, 1.1), len = ((motif.r[i + 1] || 32) - b16) * sd, li = calm ? st.leads[0] : sec.li;
        sing(li, t + R(0, 0.009), n, g, e.tone5[1 + (i % 3)], Math.min(1.4, len * 0.9));
        // a small grace note from above, the way a saz player would
        if (st.hicaz && len > 0.35 && rng() < 0.4) sing(li, t + sd, n + (th.deg(d + 1) - th.deg(d)), g * 0.5, e.tone5[1 + (i % 3)], sd * 0.8);
        if (rng() < 0.1 + 0.15 * I) sing(li, t + sd * 3, n + (rng() < 0.5 ? 12 : 0), g * 0.35, e.tone5[i & 1 ? 0 : 4], sd * 2);
      }
    }
    // the second voice: long chord notes in the gaps
    if (sec.talk && !calm && !war && s % 8 === 4 && (bar & 1) && rng() < 0.85) { const n = snapChord(th.base(62) + th.deg(R(1, 6) | 0)); sing(sec.two, t, n, 0.17, e.tone5[3], sd * 8); if (rng() < 0.6) sing(sec.two, t + sd * 4, snapChord(n + rng.pick([-4, 3, 5])), 0.13, e.tone5[1], sd * 7); }
    if (F > 0.06) feverStep(t0, sd, s, F, br, false);
  }

  // four on the floor, claps, open hats, a running arpeggio in threes against the beat and stabs of brass
  let run = 0;
  function feverStep(t, sd, s, F, br, light) {
    const rh = e.rhythm;
    if (s % 4 === 0) { if (!light) e.hit('kick', t, 0.25 * F, 1.04, rh); e.pump(t, 0.4 * F, sd * 4); }
    if (s % 4 === 2) e.hit('hatOpen', t, 0.09 * F, R(0.97, 1.03), rh); e.hit('shake' + (s & 1), t, (s % 4 === 2 ? 0.1 : 0.055) * F * R(0.8, 1.1), 1.12, rh);
    if (s === 4 || s === 12) { e.hit('clap', t, 0.2 * F, R(0.98, 1.03), rh); e.hit('snare', t, 0.09 * F, 1.1, rh); }
    if (bar % 4 === 3 && s >= 12) e.hit('snare', t, (0.05 + 0.03 * (s - 12)) * F, 1 + (s - 12) * 0.05, rh);
    if (bar % 4 === 0 && s === 0) e.hit('crash', t, 0.13 * F, 1.05, rh);
    if (!light && s % 4) v('bassGrit', 73.42, t, br + (s % 4 === 2 ? 12 : 0), 0.13 * F * (s % 4 === 2 ? 1 : 0.7), e.tone);
    const n = chord.v.length, k = run++ % 12, up = k < 7 ? k : 12 - k, x = chord.v[up % n] + 12 * Math.floor(up / n) + 12;
    v(run & 1 ? 'orbell' : 'celesta', 523.25, t, x > 96 ? x - 12 : x, 0.1 * F * (run % 3 === 1 ? 1.25 : 0.8), e.tone5[run % 5]);
    if ((bar & 1 ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 10]).includes(s)) for (const y of chord.v.slice(0, 3)) sing('horn', t, y, (light ? 0.028 : 0.042) * F, e.tone, sd * 0.9);
  }

  // ---------- guardians ----------
  // heat 0: the hunt begins, 1: the theme, 2: choir and double strings, 3: everything at once
  function fightStep(t, sd) {
    const st = th.style, s = step, rh = e.rhythm, q = m.rage; let P = bar % 8;
    if (s === 0) {
      if (!foe || bar % 4 === 0) { const heat = q > 0.64 ? 3 : q > 0.33 ? 2 : bar >= 4 ? 1 : 0; if (foe && heat === 3 && foe.heat < 3) th.trans += 1; const set = FOE_CHORDS[st.mode]; foe = { heat, prog: set[(bar >> 2) & 1 && bar >= 8 ? 1 : 0].split(' ').map(k => st.chords[k]) }; e.hit('crash', t, 0.12 + 0.02 * heat, R(0.9, 1.05), rh); }
      const pcs = foe.prog[bar % 4], root = th.root(); chord = { b: pcs[0], v: voice(pcs, root), war: true }; long = P === 7 ? 18 : 16;
      const h = foe.heat, dur = long * sd;
      // the ground: a dark drone, tremolo strings that climb through the phrase, a low blow on the first bar
      for (const x of chord.v) e.swell('padDark', t, 0.05, mtof(x - 12) / 261.63, e.tone, { a: 0.04, h: dur * 0.9, r: 0.3, lp: 900 + 500 * h });
      const hi = th.base(74) + th.snap([0, 0, 1, 0, 3, 5, 7, 8][P]);
      e.swell('trem', t, 0.05 + 0.018 * h, mtof(hi) / 261.63, e.tone5[P & 1 ? 0 : 4], { a: dur * 0.8, h: dur * 0.12, r: 0.12, lp: 3000, lp1: 9000 });
      if (P === 0 || P === 4) e.hit('braam', t, 0.1 + 0.02 * h, mtof(chordRoot(33)) / 65.41, e.tone);
      if (h >= 2) chord.v.forEach((x, i) => e.swell('padChoir', t, 0.07 + 0.02 * (h - 2), mtof(x) / 261.63, e.tone5[[1, 3, 2, 0][i] ?? 2], { a: 0.08, h: dur * 0.86, r: 0.25 }));
    }
    const h = foe.heat, odd = long === 18, br = chordRoot(33);
    // drums: a heart that turns into a hunt
    if (odd) { nine(t, s, 1.1, rh); if (s % 4 === 0 && s < 16) for (const x of [0, 7, 12]) sing('horn', t, chordRoot(45) + x, 0.05, e.tone, sd * 1.4); if (s >= 14) e.hit('snare', t, 0.08 + 0.03 * (s - 14), 1.05, rh); }
    else {
      const g = (h ? HUNT : HEARTBEAT)[s]; if (g) e.hit(g > 0.75 ? 'davul' : 'taiko1', t, 0.165 * g * R(0.92, 1.05), g > 0.75 ? 1 : R(0.95, 1.05), rh);
      if (s % 8 === 4) { e.hit('twig', t, 0.3, 1, rh); e.hit('snare', t, 0.12 + 0.03 * h, 0.9, rh); }
      if (s === 14 || (h && s === 7)) e.hit('twig', t, 0.17, 1.12, rh);
      if (h >= 1) e.hit('shake' + (s & 1), t, (s % 4 === 2 ? 0.13 : 0.07) * R(0.85, 1.1), R(0.95, 1.05), rh);
      if (h >= 2 && s & 1) e.hit('snare', t, 0.035 * R(0.7, 1.2), 1.15, rh);
      if (h >= 3) { if (s % 4 === 0) { e.hit('kick', t, 0.2, 1, rh); e.pump(t, 0.25, sd * 4); } if (s % 4 === 2) e.hit('hatOpen', t, 0.07, 1, rh); }
      if (P === 3 && s >= 12) e.hit('dum', t, 0.2, 1 + (s - 12) * 0.08, rh);
    }
    // bass gallop
    if (h ? s % 4 !== 1 : [0, 3, 6, 10, 12].includes(s)) v('bassGrit', 73.42, t, br + (s === 14 && h ? 1 : s % 8 === 6 ? 12 : 0), (s % 4 === 0 ? 0.15 : 0.1) * R(0.94, 1.05), e.tone);
    // strings: one figure, moved with the harmony
    if (h || !(s & 1)) { const f = FIGURES[st.figure], d = f[s % 8], n = th.base(48) + th.deg(d) + (chord.b > 6 ? chord.b - 12 : chord.b), g = (s % 8 === 0 ? 0.26 : s % 2 === 0 ? 0.18 : 0.13) * (h ? 1 : 0.8); const w = n - th.root(), z = th.root() + th.snap(w); e.hit('spicc', t, g, mtof(z) / 130.81, e.tone5[s & 1 ? 1 : 3]); if (h >= 2) e.hit('spicc', t, g * 0.7, mtof(z + 12) / 130.81, e.tone5[s & 1 ? 0 : 4]); }
    // the theme: horns, later with the octave
    if (h >= 1 && (h >= 2 || P >= 4 || bar < 8)) {
      const p = (bar % 4) * 16 + s; for (const [a, d, l] of THEMES[st.theme]) if (a === p) { let n = th.base(55) + th.deg(d); const len = l * sd * 0.92; sing('horn', t, n, 0.2, e.tone5[2], len); if (h >= 2) sing('horn', t, n - 12, 0.11, e.tone5[1], len); if (h >= 3) { sing('horn', t, n + 12, 0.1, e.tone5[3], len); e.swell('padChoir', t, 0.09, mtof(n + 12) / 261.63, e.tone, { a: 0.03, h: len, r: 0.2 }); } }
    }
    // a run on the saz at the end of the half phrase
    if (h && P === 3 && s >= 6) { const n = th.base(69) + th.deg(9 - (s - 6)); e.hit('saz', t, 0.2, mtof(n) / 261.63, e.tone5[s % 5]); }
    if (m.F > 0.06) feverStep(t, sd, s, m.F, br, true);
  }
  // rises until the drop when a guardian wakes
  function omen(t, T) { const d = Math.max(0.3, T - t), r = th.base(50); for (const [s, g] of [[0, 1], [1, 0.8], [7, 0.8], [12, 0.6]]) e.swell('trem', t, 0.1 * g, mtof(r + s) / 261.63, e.tone, { a: d * 0.95, h: 0.02, r: 0.05, lp: 500, lp1: 9000, lpt: d }); for (let i = 0, x = Math.max(0, d - 1.5); x < d - 0.05; i++) { e.hit('davul', t + x, 0.08 + 0.12 * i / 9, 0.9 + i * 0.03, e.rhythm); x += 0.24 - 0.014 * i; } }

  m.setLayer = (i, region) => { if (m.foe) { m.pending = [i, region]; return; } if (i !== th.layer || region !== th.region || m.pending) { m.pending = [i, region]; if (next >= 0 && step > 0) { while (step % 4) step--; cut = true; } } };
  // silence until t, then bar one with everybody
  m.drop = t => { next = t; step = 0; bar = 0; cut = false; if (!m.foe) { sec = null; wish = 'song'; section = Math.max(0, section); } };
  // wait: seconds until the fight music slams in (the entrance of the guardian)
  m.setFoe = (on, rage, wait = 2.6) => {
    if (rage !== undefined) m.rage = on ? rage : 0; if (on === m.foe) return;
    m.foe = on; foe = null; e.musicScale(on ? 0.84 : 1); if (rage === undefined) m.rage = 0; th.trans = 0; if (m.pending) { th.set(...m.pending); m.pending = null; } th.fight(on); e.ramp(e.musicSend.gain, th.style.send, 0.5);
    const now = ctx.currentTime; if (on) { omen(now + 0.02, now + wait); m.drop(now + wait); } else { sec = null; motif = other = null; lastProg = -1; section = 0; kind = 'groove'; long = 16; m.drop(now + 0.15); }
  };
  m.tick = dt => {
    const now = ctx.currentTime, tgt = m.calm ? 0 : m.anger;
    m.I += (tgt - m.I) * (1 - Math.exp(-dt / (tgt > m.I ? 0.7 : 2.2))); m.F += (m.fever - m.F) * (1 - Math.exp(-dt / (m.fever > m.F ? 0.12 : 0.7))); if (m.F < 0.004) m.F = 0;
    if (Math.abs(m.I - lastI) > 0.015 || m.calm !== lastCalm || Math.abs(m.F - lastF) > 0.04 || m.foe !== m.wasFoe) { lastI = m.I; lastCalm = m.calm; lastF = m.F; m.wasFoe = m.foe; const f = m.calm ? 2200 : m.foe ? 12000 : Math.min(15000, 6200 + 8000 * m.I + 7000 * m.F); if (Math.abs(f - filt) > 60) { filt = f; e.ramp(e.toneFilter.frequency, f, m.F > 0.1 ? 0.08 : 0.5); } }
    if (next < 0) next = now + 0.12;
    const S = th.style, sd = 60 / (S.bpm * (m.foe ? 1 + 0.09 * m.rage + 0.03 * m.F : m.calm ? 0.88 : 1 + 0.07 * m.I + 0.07 * m.F)) / 4;
    if (next < now - 0.015) { // woke up late: jump ahead on the grid, never replay missed notes
      let n = Math.ceil((now + 0.05 - next) / sd); m.skipped += n;
      if (n > 32) { step = 0; next = now + 0.06; } else { next += n * sd; step += n; if (step >= 16) { step = 0; bar++; } }
    }
    let guard = 0;
    while (next < now + LOOK && guard++ < 24) {
      if (cut && step % 4 === 0) { cut = false; step = 0; bar = 0; }
      playStep(next, sd); next += sd; if (++step >= long) { step = 0; bar++; m.bars++; }
    }
  };
  e.drop = m.drop; e.rage = () => { m.rage = Math.max(m.rage, 0.7); };
  e.musicSend.gain.value = th.style.send;
  return m;
}

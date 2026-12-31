// Generative score. A 16-step lookahead sequencer; sections of 8 bars choose harmony, motif and arrangement,
// and the smoothed anger decides how many instruments join in.
import { clamp, mtof } from './util.js';

// two-bar melodic rhythms on a 32-step grid
const RHYTHMS = [
  [0, 3, 6, 12, 16, 19, 24], [0, 4, 7, 10, 20, 24], [2, 6, 8, 14, 18, 22], [0, 6, 12, 14, 16, 22, 28], [4, 7, 10, 16, 23, 26],
  [0, 3, 8, 11, 16, 24, 27, 30], [0, 8, 14, 16, 26], [6, 8, 11, 16, 22, 24], [0, 10, 12, 16, 20, 23, 26],
];
const SPARSE = [[0, 12, 20], [4, 10, 24], [0, 6, 22], [8, 14, 16], [0, 19, 24]];
const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 2, 4, 3, 1], [3, 1, 2, 0, 3, 2, 4, 2], [0, 3, 1, 4, 2, 3, 1, 2]];
const BASS = [
  [[0, 0, 1], [10, 0, 0.6]], [[0, 0, 1], [6, 0, 0.55], [8, 7, 0.7], [14, 12, 0.5]], [[0, 0, 1], [3, 0, 0.5], [6, 12, 0.6], [10, 7, 0.7], [14, -5, 0.45]],
  [[0, 0, 1], [7, 7, 0.55], [10, 12, 0.6], [12, 7, 0.55]], [[0, 0, 1], [4, 0, 0.4], [6, 0, 0.7], [11, 7, 0.5], [14, 12, 0.6]],
];
const KICK = [[[0, 1], [10, 0.6]], [[0, 1], [7, 0.5], [10, 0.75]], [[0, 1], [6, 0.6], [8, 0.8], [14, 0.4]], [[0, 1], [3, 0.45], [8, 0.9], [11, 0.55]]];
const HAND = [[3, 6, 11, 14], [2, 5, 7, 10, 13], [3, 4, 7, 10, 12, 15], [6, 7, 11, 13, 14]];
const OST = [0, 0, 12, 0, 0, 7, 0, 0, 0, 0, 12, 0, 7, 0, 5, 7];
const WAR = [[1, 0, 0, 0.5, 0, 0, 0.8, 0, 0.55, 0, 0.8, 0, 0.9, 0, 0.5, 0.6], [1, 0, 0.4, 0.5, 0, 0.6, 0.85, 0, 1, 0, 0.45, 0.5, 0, 0.8, 0.6, 0.7]];

export function createMusic(e, th) {
  const { ctx, rng } = e, R = rng.range, LOOK = 0.24;
  const m = { anger: 0, I: 0, calm: false, pending: -1, bars: 0, skipped: 0 };
  let next = -1, step = 0, bar = 0, sec = null, section = -1, chord = null, center = 63, lastI = -1, lastCalm = null, filt = 0;
  let prog = null, lastProg = -1, motif = null, lastLead = 0, transBars = 0;

  const v = (name, base, t, midi, g, dest) => e.hit(name, t, g, mtof(midi) / base, dest);
  const vary = (i, n) => (i + 1 + ((rng() * (n - 1)) | 0)) % n;

  function makeMotif(sparse) {
    const r = rng.pick(sparse ? SPARSE : RHYTHMS), pos = []; let d = R(3, 7) | 0;
    for (let i = 0; i < r.length; i++) { const u = rng(); d += u < 0.36 ? -1 : u < 0.72 ? 1 : u < 0.82 ? 0 : u < 0.92 ? 2 : -3; if (d < 0) d = 1; if (d > 9) d = 7; pos.push(d); }
    return { r, pos, alt: (R(-2, 3) | 0) || 1 };
  }
  function newSection() {
    section++; const st = th.style, k = section % 4;
    const idx = lastProg < 0 ? 0 : vary(lastProg, st.progs.length); lastProg = idx; prog = st.progs[idx];
    // every ~40 bars the key drifts so an hour never sits on one tonic
    transBars += 8; if (transBars > 40 && !m.calm) { transBars = 0; th.trans = th.trans ? 0 : rng.pick([-2, 3, 2]); }
    const withLead = lastLead >= 1 ? false : rng.chance(0.72) || k === 1; lastLead = withLead ? lastLead + (rng.chance(0.55) ? 1 : 0) : 0;
    if (!motif || rng.chance(0.6)) motif = makeMotif(m.calm || st.half || rng.chance(0.25));
    sec = { lead: withLead, arp: rng.chance(withLead ? 0.35 : 0.85), arpPat: rng.pick(ARPS), arpRate: rng.chance(0.35) ? 1 : 2, airy: k === 3 && rng.chance(0.5), bass: rng.pick(BASS), kick: rng.pick(KICK), hand: rng.pick(HAND), slow: rng.chance(st.half ? 0.6 : 0.3), high: rng.chance(0.5), war: rng.pick(WAR), oct: rng.chance(0.3) ? 12 : 0 };
  }
  function voice(pcs, root) {
    center = clamp(center + R(-1.5, 1.5), 60, 66); const out = [];
    for (let i = pcs.length > 4 ? 1 : 0; i < pcs.length; i++) { const pc = (root + pcs[i]) % 12; let x = pc + 12 * Math.round((center - pc) / 12); while (out.includes(x)) x += 12; out.push(x); }
    out.sort((a, b) => a - b); if (out.length > 3) { out[out.length - 2] -= 12; out.sort((a, b) => a - b); }
    return out;
  }
  const snapChord = midi => { let b = midi, bd = 99; for (const n of chord.v) { const x = n + 12 * Math.round((midi - n) / 12), d = Math.abs(x - midi); if (d < bd) { bd = d; b = x; } } return b; };

  function startBar(t, sd, war) {
    if (m.pending >= 0) { th.set(m.pending); m.pending = -1; lastProg = -1; section = -1; motif = null; bar = 0; th.trans = 0; e.ramp(e.musicSend.gain, th.style.send, 0.8); }
    if (bar % 8 === 0 || !sec) newSection();
    const st = th.style, I = m.I, root = th.root(), hold = sec.slow || m.calm ? 2 : 1, dur = 16 * sd * hold;
    if (war) {
      const pcs = bar % 4 === 2 ? [1, 8] : bar % 4 === 3 ? [10, 5] : [0, 7]; chord = { b: pcs[0], v: [root + pcs[0], root + pcs[1], root + pcs[0] + 12] };
      for (const x of chord.v) e.swell('padDark', t, 0.085, mtof(x) / 261.63, e.tone, { a: 0.05, h: 15 * sd, r: 0.5, lp: 1400, lp1: 3600 });
      e.swell('padDark', t, 0.05, mtof(root + 25) / 261.63, e.tone5[bar & 1 ? 3 : 1], { a: 14 * sd, h: sd, r: 0.3 });
    } else if (bar % hold === 0 || !chord || chord.war) {
      const pcs = prog[((bar / hold) | 0) % 4], vs = voice(pcs, root); chord = { b: pcs[0], v: vs };
      const g = (m.calm ? 0.125 : 0.085 - 0.015 * I) * (sec.airy ? 1.15 : 1);
      vs.forEach((x, i) => e.swell(st.pad, t + i * 0.018, g * (x > 66 ? 0.8 : 1), mtof(x) / 261.63, e.tone5[[1, 3, 2, 0, 4][i] || 2], { a: st.half ? 1.1 : 0.6, h: Math.max(0.1, dur - (st.half ? 1.1 : 0.6)), r: 1.5 }));
      if (m.calm) e.swell(st.pad, t, 0.09, mtof(chordRoot(38)) / 261.63, e.tone, { a: 0.8, h: dur - 0.8, r: 1.4 });
      if (I > 0.6) e.swell('padDark', t, 0.12 * (I - 0.5), mtof(root - 12 < 40 ? root : root - 12) / 261.63, e.tone, { a: 1, h: dur - 1, r: 1, lp: 1800 });
    }
    chord.war = war;
    if (I > 0.72 && !war && !m.calm) e.swell('padDark', t, 0.05 * (I - 0.6), mtof(root + 24 + (bar & 1 ? 7 : 0)) / 261.63, e.tone5[bar & 1 ? 0 : 4], { a: 10 * sd, h: 2 * sd, r: 0.5 });
  }
  const chordRoot = from => { const x = th.root() + chord.b; return from + (((x - from) % 12) + 12) % 12; };

  function playStep(t0, sd) {
    const st = th.style, I = m.I, s = step, calm = m.calm, war = !calm && I > 0.94;
    if (s === 0) startBar(t0, sd, war);
    const t = t0 + (s & 1 ? sd * st.swing : 0), rh = e.rhythm, on = !calm && !sec.airy, fill = bar % 8 === 7 && s >= 12 && !calm,
      S = st;
    const b16 = (bar & 1) * 16 + s, br = chordRoot(S.half ? 33 : 35);

    // bass
    if (war) {
      const o = OST[s % 8 + (bar & 1) * 8]; e.swell('padDark', t, (s % 4 === 0 ? 0.24 : 0.16) * R(0.85, 1.1), mtof(th.base(45) + (chord.b > 6 ? chord.b - 12 : chord.b) + o) / 261.63, e.tone5[s & 1 ? 1 : 3], { a: 0.008, h: sd * 0.45, r: 0.12, lp: 4200, lp1: 1500 });
      if (bar % 2 === 0 && s === 0) for (const x of [0, 7, 12]) e.swell('padDark', t, 0.15, mtof(th.base(52) + (chord.b > 6 ? chord.b - 12 : chord.b) + x) / 261.63, e.tone, { a: 0.03, h: sd * 5, r: 0.9, lp: 900, lp1: 5000, lpt: sd * 4 });
      if (s % 2 === 0) v('bassGrit', 73.42, t, chordRoot(33) + (s % 8 === 6 ? 12 : 0), (s % 4 === 0 ? 0.17 : 0.11), e.tone);
    } else if (!calm) for (const [p, iv, g] of sec.bass) if (p === s && (g > 0.65 || I > 0.18 + rng() * 0.3)) v(I > 0.7 ? 'bassGrit' : S.bass, 73.42, t, br + (iv), (0.15 + 0.02 * I) * g * R(0.92, 1.05), e.tone);

    // drums
    if (war) { const g = sec.war[s]; if (g) e.hit(g > 0.75 ? 'taiko0' : 'taiko1', t, 0.25 * g * R(0.88, 1.05), R(0.94, 1.04), rh); if (s === 0 || s === 8) e.hit('kick', t, 0.22, 0.95, rh); e.hit('shake1', t, s % 4 === 0 ? 0.17 : 0.1, R(0.9, 1.1), rh); if (s === 4 || s === 12) e.hit('brush', t, 0.34, 0.9, rh); }
    else if (on || (sec.airy && I > 0.5)) {
      for (const [p, g] of sec.kick) if (p === s && (g > 0.9 || I > 0.1 + (1 - g) * 0.5)) e.hit('kick', t, (0.17 + 0.07 * I) * g, R(0.97, 1.03), rh);
      if (I > 0.55 && (s === 4 || s === 12) && !S.half) e.hit('kick', t, 0.12, 1.02, rh);
      const acc = s % 4 === 2 ? 1 : s % 2 === 0 ? 0.6 : 0.3; if ((s % 2 === 0 || I > 0.32) && rng() < 0.95) e.hit('shake' + (acc === 1 ? 2 : s & 1), t + R(0, 0.004), (0.1 + 0.06 * I) * acc * R(0.75, 1.15), R(0.92, 1.08), rh);
      if (S.half ? s === 8 : s === 4 || s === 12) { e.hit('rim', t, 0.11 + 0.03 * I, R(0.97, 1.03), rh); if (I > 0.22) e.hit('brush', t, 0.12 + 0.15 * I, R(0.95, 1.05), rh); }
      if (sec.hand.includes(s) && rng() < 0.45 + 0.5 * I) e.hit(rng() < 0.6 ? 'drumHi' : 'drumLo', t + R(0, 0.005), (0.12 + 0.12 * I) * R(0.6, 1.1), R(0.94, 1.06) * (S.half ? 0.85 : 1), rh);
      if (I > 0.45 && s % 4 === 2 && !S.half) e.hit(rng() < 0.12 ? 'hatOpen' : 'hat', t, 0.13 * I, R(0.95, 1.05), rh);
      if (I > 0.7 && (s === 0 || s === 11)) e.hit('taiko0', t, 0.13 * I, R(0.95, 1.02), rh);
      if (fill && I > 0.12 && rng() < 0.55 + 0.4 * I) e.hit(I > 0.5 ? 'taiko1' : 'drumLo', t, (0.1 + 0.09 * I) * (0.7 + (s - 12) * 0.12), 1.25 - (s - 12) * 0.1, rh);
    }

    // arpeggio
    if (!war && (calm ? s % 4 === 2 : sec.arp || I > 0.5) && s % (calm ? 4 : I > 0.62 ? 1 : sec.arpRate) === 0 && rng() < (calm ? 0.55 : 0.88)) {
      const a = sec.arpPat[(calm ? (b16 >> 2) : sec.arpRate === 1 || I > 0.62 ? s : s >> 1) % 8], n = chord.v[a % chord.v.length] + (a >= chord.v.length ? 12 : 0) + (sec.high || calm ? 12 : 0);
      v(calm ? S.lead : S.arp, 523.25, t + R(0, 0.006), n, (calm ? 0.15 : 0.105 + 0.03 * I) * (s % 4 === 0 ? 1.2 : 0.85) * R(0.75, 1.15), e.tone5[(b16 >> 1) % 5]);
    }

    // melody: motif, repeat with a new ending, transposed answer, rest
    if (!war && (sec.lead || calm)) {
      const ph = (bar % 8) >> 1, i = motif.r.indexOf(b16);
      if (i >= 0 && !(ph === 3 && i > motif.r.length / 2) && rng() < 0.96) {
        let d = motif.pos[i]; if (ph === 1 && i >= motif.r.length - 2) d += motif.alt; if (ph === 2) d += 1; if (ph === 3) d = Math.max(0, d - 2);
        let n = th.base(62) + sec.oct + th.deg(d); if (b16 % 8 === 0 || i === motif.r.length - 1) { const c = snapChord(n); if (Math.abs(c - n) <= 3) n = c; }
        while (n > 88) n -= 12;
        const g = (calm ? 0.24 : 0.25) * (b16 % 4 === 0 ? 1.08 : 0.88) * R(0.82, 1.1);
        v(S.lead, 523.25, t + R(0, 0.009), n, g, e.tone5[1 + (i % 3)]);
        if (rng() < 0.1 + 0.15 * I) v(S.lead, 523.25, t + sd * 3, n + (rng() < 0.5 ? 12 : 0), g * 0.35, e.tone5[i & 1 ? 0 : 4]);
      }
    }
  }

  m.setLayer = i => { if (i !== th.layer || m.pending >= 0) { m.pending = i; if (next >= 0 && step > 0) { while (step % 4) step--; m.cut = true; } } };
  m.tick = dt => {
    const now = ctx.currentTime, tgt = m.calm ? 0 : m.anger;
    m.I += (tgt - m.I) * (1 - Math.exp(-dt / (tgt > m.I ? 0.7 : 2.2)));
    if (Math.abs(m.I - lastI) > 0.015 || m.calm !== lastCalm) { lastI = m.I; lastCalm = m.calm; const f = m.calm ? 2200 : 5600 + 8000 * m.I; if (Math.abs(f - filt) > 60) { filt = f; e.ramp(e.toneFilter.frequency, f, 0.5); } }
    if (next < 0) next = now + 0.12;
    const S = th.style, sd = 60 / (S.bpm * (m.calm ? 0.88 : 1 + 0.07 * m.I)) / 4;
    if (next < now - 0.015) { // woke up late: jump ahead on the grid, never replay missed notes
      let n = Math.ceil((now + 0.05 - next) / sd); m.skipped += n;
      if (n > 32) { step = 0; next = now + 0.06; } else { next += n * sd; step += n; if (step >= 16) { step = 0; bar++; } }
    }
    let guard = 0;
    while (next < now + LOOK && guard++ < 24) {
      if (m.cut && step % 4 === 0) { m.cut = false; step = 0; bar = 0; }
      playStep(next, sd); next += sd; if (++step >= 16) { step = 0; bar++; m.bars++; }
    }
  };
  e.musicSend.gain.value = th.style.send;
  return m;
}

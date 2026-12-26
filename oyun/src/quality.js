// Automatic quality: pure logic, fed with raw frame intervals (seconds). tools/perf/adapt.test.mjs runs it on simulated displays.
// Ladder of [tier, resolution scale]; k = rough share of the full cost at that tier, used to jump straight to a step that should fit.
const LOW = [['low', 0.85, 0.26], ['low', 0.7, 0.19], ['low', 0.55, 0.14]];
const LADDERS = {
  ultra: [['ultra', 1, 1.7], ['high', 1, 1], ['high', 0.85, 0.78], ['high', 0.72, 0.6], ['medium', 0.72, 0.43], ['medium', 0.62, 0.34], ...LOW],
  high: [['high', 1, 1], ['high', 0.85, 0.78], ['high', 0.72, 0.6], ['medium', 0.72, 0.43], ['medium', 0.62, 0.34], ...LOW],
  medium: [['medium', 1, 0.8], ['medium', 0.85, 0.6], ['medium', 0.72, 0.43], ['medium', 0.62, 0.34], ...LOW],
  low: [['low', 1, 0.34], ...LOW],
};
const TARGET = 1 / 60, WIN = 0.5, NMAX = 240;

// apply(tier, scale) switches, ready(tier) tells whether that tier's shaders are compiled, prepare(tier) starts compiling them
export function createAdapter({ tier, apply, ready = () => true, prepare = () => {} }) {
  const LADDER = LADDERS[tier] || LADDERS.high, first = 0, last = LADDER.length - 1;
  const buf = new Float32Array(NMAX), sorted = new Float32Array(NMAX), fails = new Uint8Array(LADDER.length);
  let at = first, cap = TARGET, n = 0, acc = 0, hold = 2, slow = 0, good = 0, climbed = 0, naps = 0, eased = false;
  let from = -1, before = 0, probing = false; // the step and frame time a slowdown started at; probing = at the floor to learn whether quality matters at all
  const go = i => { if (i === at) return; at = i; apply(LADDER[i][0], LADDER[i][1]); };
  const usable = i => { while (i > at && !ready(LADDER[i][0])) { prepare(LADDER[i][0]); i--; } return i; };
  const clear = s => { n = 0; acc = 0; hold = s; };

  function judge(mean) {
    const want = Math.max(TARGET, cap), late = mean > want * 1.13;
    if (cap > TARGET && mean < cap * 0.85) cap = Math.max(TARGET, mean); // battery saver ended, or a faster screen
    if (climbed > 0) climbed -= WIN;
    if (from >= 0) { // judging a drop
      if (!late) { if (probing) { probing = false; go(Math.max(from + 1, Math.min(last, at) - 2)); clear(0.5); before = mean; } from = -1; slow = 0; return; }
      if (mean > before * 0.92 && LADDER[at][2] < LADDER[from][2] * 0.65) {
        if (at === last) { cap = mean; probing = false; go(from); from = -1; slow = 0; clear(0.6); return; } // even the floor is not faster: the screen or the processor sets the pace, so give the picture back
        const f = usable(last); if (f === last) { probing = true; go(f); clear(0.6); return; }
      }
    }
    if (!late) { slow = 0; good += WIN; climb(); return; }
    good = 0; slow++;
    if (slow < (mean > want * 1.5 ? 2 : 3) || at === last) return;
    const need = LADDER[at][2] * want / mean; let i = at + 1; while (i < last && LADDER[i][2] > need * 1.05 && i < at + 4) i++;
    i = usable(i); if (i === at) return;
    fails[at]++;
    if (from < 0) { from = at; before = mean; }
    slow = 0; eased = true; go(i); clear(0.6);
  }
  // one step up after a long steady stretch; a step that failed twice is never tried again
  function climb() {
    if (at <= first || cap > TARGET && good < 60) return; const up = at - 1; if (fails[up] >= 2 || good < (fails[up] ? 45 : eased ? 20 : 5) || !ready(LADDER[up][0])) return;
    good = 0; climbed = 15; go(up); clear(0.6);
  }

  return {
    get tier() { return LADDER[at][0]; }, get scale() { return LADDER[at][1]; }, get cap() { return cap; }, get step() { return at; }, fps: 0,
    // one measured frame at boot (ms of real work): a clearly weak machine starts lower instead of stuttering through the first seconds
    boot(ms) { if (!(ms > 22)) return; let i = 0; while (i < last && LADDER[i][2] > LADDER[0][2] * 15 / ms) i++; go(usable(i)); },
    pause(s = 1) { clear(Math.max(hold, s)); slow = 0; }, // hidden tab, cutscene, resize
    frame(dt) {
      if (dt <= 0.3) naps = 0; else if (++naps < 4) { clear(Math.max(hold, 0.3)); return; } else dt = 0.3; // one long gap is a sleeping tab and says nothing about quality, a row of them is a machine that cannot keep up
      if (hold > 0) { hold -= dt; return; }
      if (n < NMAX) buf[n++] = dt; acc += dt; if (acc < WIN || n < 5) return;
      const s = sorted.subarray(0, n); s.set(buf.subarray(0, n)); s.sort(); const top = s[n >> 1] * 3; let sum = 0, c = 0; for (let i = 0; i < n; i++) if (s[i] <= top) { sum += s[i]; c++; }
      n = 0; acc = 0; this.fps = Math.round(c / sum); judge(sum / c);
    },
  };
}

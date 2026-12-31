// Lav Madencisi 3D: all sound is synthesised here, no files. Every public call is safe with no, blocked or broken WebAudio.
import { styleOf } from './config.js';
import { COUNT, bossAt } from './atlas.js';
import { mixOf } from './deep.js';
import { clamp, makeRng } from './audio/util.js';
import { DEFS, data, put } from './audio/bank.js';
import { EPIC } from './audio/epic.js';
import { createEngine } from './audio/engine.js';
import { createTheory } from './audio/theory.js';
import { createSfx } from './audio/sfx.js';
import { createLoops } from './audio/loops.js';
import { createMusic } from './audio/music.js';

const TICK = 40;

// opts (tests only): context = an OfflineAudioContext, seed = fixed randomness; the result then also has tick(dt) and debug()
export function createAudio(opts = {}) {
  const rng = makeRng(opts.seed || (Date.now() ^ (Math.random() * 1e9))), th = createTheory(), offline = !!opts.context, web = typeof window !== 'undefined';
  let ctx = null, e = null, sfx = null, loops = null, music = null, timer = 0, dead = false, held = false, last = 0;
  let mv = 1, sv = 1, anger = 0, calm = false, layer = 0, region = 0, foe = false, rage, fever = 0;
  const want = { dig: 0, crane: 0, lava: 0, magnet: 0, heat: 0, tornado: 0 };
  const guard = f => (...a) => { if (dead) return; try { return f(...a); } catch (err) { if (offline) throw err; if (opts.debug) console.error(err.stack); } };
  const running = () => ctx && (offline || ctx.state === 'running');
  const hidden = () => web && typeof document !== 'undefined' && document.hidden;

  function build() {
    if (e || dead) return !!e;
    try {
      const C = opts.context ? null : web && (window.AudioContext || window.webkitAudioContext);
      if (!opts.context && !C) { dead = true; return false; }
      ctx = opts.context || new C({ latencyHint: 'interactive' });
      e = createEngine(ctx, rng, !offline); sfx = createSfx(e, th); loops = createLoops(e, th); music = createMusic(e, th);
      th.set(layer, region); e.musicSend.gain.value = th.style.send; e.setMusic(mv); e.setSfx(sv); music.anger = anger; music.calm = calm; music.fever = fever; if (foe) music.setFoe(true, rage, 0.5);
      for (const k in want) loops.set(k, want[k]);
      if (!offline) { ctx.onstatechange = () => { if (!held && !hidden() && ctx.state !== 'running' && ctx.state !== 'closed') arm(); }; timer = setInterval(tickLive, TICK); if (away) warm(k => e.buf(k)); }
    } catch (err) { if (offline) throw err; if (opts.debug) console.error(err.stack); dead = true; e = null; try { if (ctx) ctx.close(); } catch (e2) { } ctx = null; return false; }
    return true;
  }
  function tick(dt) { e.tick(); loops.tick(dt, anger); music.tick(dt); }
  const tickLive = guard(() => { if (!running()) return; const n = ctx.currentTime, dt = clamp(n - last, 0, 0.5); last = n; tick(dt); });

  const resumeCtx = () => { if (ctx && !offline && !held && !hidden() && ctx.state !== 'running' && ctx.state !== 'closed') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } };
  const suspendCtx = () => { if (ctx && !offline && ctx.state === 'running') { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } };

  // the first gesture anywhere unlocks sound; re-armed if the system interrupts it
  const GEST = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
  let armed = false;
  const onGesture = guard(() => { if (!build()) return disarm(); resumeCtx(); if (ctx.state === 'running') disarm(); });
  function arm() { if (armed || !web || !window.addEventListener) return; armed = true; for (const g of GEST) window.addEventListener(g, onGesture, { capture: true, passive: true }); }
  function disarm() { if (!armed) return; armed = false; for (const g of GEST) window.removeEventListener(g, onGesture, { capture: true }); }

  // the synthesis runs in a worker; without one it falls back to idle slices on this thread
  function warmAway() {
    let w = null, ok = false, seen = performance.now(); const plain = () => { if (!ok) { ok = away = true; warm(k => { data(k); if (e) e.buf(k); }, true); } w?.terminate(); };
    try {
      w = new Worker(new URL('./audio/worker.js', import.meta.url), { type: 'module' }); w.onerror = plain; w.onmessageerror = plain;
      w.onmessage = m => { seen = performance.now(); if (m.data) put(m.data[0], m.data[1]); else { ok = true; away = true; if (e) warm(k => e.buf(k)); } };
      const watch = () => { if (ok) return; if (performance.now() - seen > 15000) plain(); else setTimeout(watch, 4000); }; setTimeout(watch, 4000);
    } catch (err) { plain(); }
  }
  let away = false;

  // compute the samples in small idle slices so the first sounds never hitch a frame
  function warm(fn, here = false) {
    const list = Object.keys(DEFS); let i = 0, cost = 0;
    const idle = window.requestIdleCallback ? f => window.requestIdleCallback(f, { timeout: 500 }) : f => setTimeout(f, 24);
    // without a worker a slow device does without the long samples: every effect also has a plain part
    const go = () => { if (i >= list.length || dead || (here && cost > 1200 && list[i] in EPIC)) return; const t = performance.now(); try { fn(list[i++]); } catch (err) { return; } cost += performance.now() - t; idle(go); };
    idle(go);
  }
  if (!offline && web) guard(() => { arm(); warmAway(); if (typeof document !== 'undefined') document.addEventListener('visibilitychange', guard(() => { if (document.hidden) suspendCtx(); else resumeCtx(); })); })();
  if (offline) build();

  const num = (x, d) => (Number.isFinite(x) ? x : d);
  const api = {
    unlock: guard(() => { if (build()) { resumeCtx(); } }),
    sfx: guard((name, o) => {
      if (!running() || sv <= 0) return;
      sfx.play(name, o ? num(o.v, 1) : 1, o ? num(o.pitch, 1) : 1, o ? num(o.pan, 0) : 0);
    }),
    setLoop: guard((name, level) => { if (!(name in want)) return; want[name] = clamp(num(level, 0), 0, 1); if (loops) loops.set(name, want[name]); }),
    setMusic: guard(v => { v = clamp(num(v, 0), 0, 1); if (v === mv) return; mv = v; if (e) e.setMusic(v); }),
    setSfx: guard(v => { v = clamp(num(v, 0), 0, 1); if (v === sv) return; sv = v; if (e) e.setSfx(v); }),
    setAnger: guard(a => { anger = clamp(num(a, 0), 0, 1); if (music) music.anger = anger; }),
    setLayer: guard(i => { i = Math.max(0, num(i, 0) | 0); const r = i < COUNT ? Math.floor(i / 10) : i % 10 === 9 ? bossAt(i).id : mixOf(i)[0] % 10; i = styleOf(i); if (i === layer && r === region) return; layer = i; region = r; if (music) music.setLayer(i, r); else th.set(i, r); }),
    setCalm: guard(b => { calm = !!b; if (music) music.calm = calm; }),
    // a guardian is up: its own music. r = 0..1, how far it has been beaten (1 - hp); without it the music keeps to its first gear until sfx('rage')
    setBoss: guard((on, r) => { on = !!on; r = r === undefined ? undefined : clamp(num(r, 0), 0, 1); if (on === foe && r === rage) return; foe = on; rage = r; if (music) music.setFoe(on, r); }),
    // 0..1: tornado or Anka Ateşi, a faster layer over whatever is playing
    setFever: guard(k => { fever = clamp(num(k, 0), 0, 1); if (music) music.fever = fever; }),
    suspend: guard(() => { held = true; suspendCtx(); }),
    resume: guard(() => { held = false; resumeCtx(); }),
  };
  if (offline || opts.debug) { api.tick = tick; api.debug = () => ({ e, sfx, loops, music, th, ctx, timer, dead }); }
  return api;
}

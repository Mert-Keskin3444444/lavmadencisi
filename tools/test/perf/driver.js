// In-page driver: module timings + bot, exposed as window.__pf
import { makeBot } from '../sim/bot.js';
import { makeRng } from '../../../oyun/src/field/sim.js';
const L = window.__lm, G = window.__gl, gl = L.renderer.getContext(), canvas = L.renderer.domElement, px = new Uint8Array(4);
const T = {}, cur = {}, wrap = (o, n, k) => { const f = o[n]; T[k] = []; cur[k] = 0; o[n] = function (...a) { const t = performance.now(), r = f.apply(this, a); cur[k] += performance.now() - t; return r; }; };
for (const k of Object.keys(L.audio)) if (typeof L.audio[k] === 'function') { const f = L.audio[k]; L.audio[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; cur.audio += d; if (d > 4) (window.__slow ||= []).push(k + ' ' + a[0] + ' ' + d.toFixed(1)); return r; }; } T.audio = []; cur.audio = 0;
for (const k of Object.keys(L.fx)) if (typeof L.fx[k] === 'function' && k !== 'update') { const f = L.fx[k]; L.fx[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; cur.fxcalls += d; if (d > 3) (window.__slow ||= []).push('fx.' + k + ' ' + d.toFixed(1)); return r; }; } T.fxcalls = []; cur.fxcalls = 0;
wrap(L.game, 'update', 'game'); wrap(L.field, 'update', 'field'); wrap(L.fx, 'update', 'fx'); wrap(L.world, 'update', 'world'); wrap(L.ui, 'update', 'ui'); wrap(L.world, 'render', 'render');
T.total = []; T.up = []; T.tex = []; T.calls = []; T.tri = []; T.what = [];
const fake = { x: 0, z: 0, down: false, active: true }, ev = (n, x, y, t = window) => t.dispatchEvent(new PointerEvent(n, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', bubbles: true, button: 0 }));
const rng = makeRng(5), bot = makeBot({ state: L.game.state, pointer: fake, debug: L.game.debug, actions: L.game.actions }, L.field, rng, 'expert');
let down = false;
const drive = dt => {
  bot.update(dt); const P = L.game.project(fake.x, Math.hypot(fake.x - 8.6, fake.z - 3.4) < 1 ? 2.5 : Math.max(0, L.field.heightAt(fake.x, fake.z)), fake.z);
  ev('pointermove', P.x, P.y); if (fake.down !== down) { down = fake.down; down ? ev('pointerdown', P.x, P.y, canvas) : ev('pointerup', P.x, P.y); }
};
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return +(s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0).toFixed(3); };
window.__pf = {
  T, play(sec, { draw = true, hz = 60, bots = true, sync = 6 } = {}) {
    const n = Math.round(sec * hz), dt = 1 / hz;
    for (let i = 0; i < n; i++) {
      for (const k in cur) cur[k] = 0; if (bots) drive(dt); const u = G.up, x = G.tex, c = G.calls, a = performance.now(); L.step(dt, draw); T.total.push(performance.now() - a);
      for (const k in cur) T[k].push(cur[k]); T.up.push(G.up - u); T.tex.push(G.tex - x); T.calls.push(G.calls - c); T.tri.push(L.renderer.info.render.triangles); T.what.push(L.game.state.phase + (L.game.state.erupting ? '!' : ''));
      if (draw && i % sync === 0) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
    return { phase: L.game.state.phase, layer: L.game.state.layer, prog: L.game.state.progress, erupt: L.game.state.erupting, blocked: L.ui.isBlocking() };
  },
  clear() { for (const k in T) T[k].length = 0; },
  stats() { const o = {}; for (const k in T) if (k !== 'what') o[k] = { p50: q(T[k], .5), p95: q(T[k], .95), p99: q(T[k], .99), max: q(T[k], 1) }; o.frames = T.total.length; return o; },
  worst(n = 6) { return T.total.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([v, i]) => ({ i, ms: +v.toFixed(2), ...Object.fromEntries(Object.keys(cur).map(k => [k, +T[k][i].toFixed(2)])), what: T.what[i] })); },
  programs: () => L.renderer.info.programs.length,
};

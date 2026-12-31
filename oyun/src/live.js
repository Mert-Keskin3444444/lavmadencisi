// Anonymous "someone is playing" signal for the owner's private counter (panel.html on the site).
// Runs only on our own site, only while the game is open, visible and past the title screen, and in a worker so frames stay smooth.
import { count, ours } from './stats.js';
import { startPlaytime } from './playtime.js';

export function startLive(playing, depth) {
  if (!ours() || typeof Worker === 'undefined') return;
  if (window.top === window) count('z'); // opened directly, not inside the site's own page
  let w = null, on = false;
  const worker = () => { if (!w) { w = new Worker(new URL('./live.worker.js', import.meta.url), { type: 'module' }); w.onerror = () => {}; w.onmessage = e => time.ack(e.data); } return w; };
  const time = startPlaytime(playing, depth, t => { try { worker().postMessage(t); } catch { /* no worker: the time stays in storage */ } });
  const look = () => {
    const now = !document.hidden && playing(); if (now === on) return; if (now) count('o');
    try { worker().postMessage(now); on = now; } catch { /* no worker: this visit is not counted */ }
  };
  document.addEventListener('visibilitychange', look); addEventListener('pagehide', () => { if (on) { w.postMessage(false); on = false; } }); setInterval(look, 3000);
}

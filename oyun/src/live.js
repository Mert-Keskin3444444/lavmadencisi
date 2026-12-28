// Anonymous "someone is playing" signal for the owner's private counter (panel.html on the site).
// Runs only on our own site, only while the game is open, visible and past the title screen, and in a worker so frames stay smooth.
import { count, ours } from './stats.js';

export function startLive(playing) {
  if (!ours() || typeof Worker === 'undefined') return;
  if (window.top === window) count('z'); // opened directly, not inside the site's own page
  let w = null, on = false;
  const look = () => {
    const now = !document.hidden && playing(); if (now === on) return; if (now) count('o');
    try { w ??= new Worker(new URL('./live.worker.js', import.meta.url), { type: 'module' }); w.onerror = () => {}; w.postMessage(now); on = now; } catch { /* no worker: this visit is not counted */ }
  };
  document.addEventListener('visibilitychange', look); addEventListener('pagehide', () => { if (on) { w.postMessage(false); on = false; } }); setInterval(look, 3000);
}

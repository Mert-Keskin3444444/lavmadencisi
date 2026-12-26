// Anonymous "someone is playing" signal for the owner's private counter (panel.html on the site).
// Runs only on our own site, only while the game is open, visible and past the title screen, and in a worker so frames stay smooth.
const ours = () => location.hostname === 'mert-keskin3444444.github.io' || /[?&]live\b/.test(location.search);

export function startLive(playing) {
  if (!ours() || typeof Worker === 'undefined') return;
  let w = null, on = false;
  const look = () => {
    const now = !document.hidden && playing(); if (now === on) return;
    try { w ??= new Worker(new URL('./live.worker.js', import.meta.url), { type: 'module' }); w.onerror = () => {}; w.postMessage(now); on = now; } catch { /* no worker: this visit is not counted */ }
  };
  document.addEventListener('visibilitychange', look); addEventListener('pagehide', () => { if (on) { w.postMessage(false); on = false; } }); setInterval(look, 3000);
}

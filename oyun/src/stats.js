// Anonymous daily counts for the owner's private panel: 'z' = opened the site, 'o' = started playing.
// The browser itself remembers that it was counted today, so no visitor number ever leaves the device.
import { RELAYS, STAT, STAT_TAG, STAT_D, dayOf, seal, skew } from './live.common.js';
const HOSTS = ['mert-keskin3444444.github.io', 'lavaminer.com.tr']; // our addresses, see tools/adres.mjs
export const ours = () => HOSTS.includes(location.hostname) || /[?&]live\b/.test(location.search);
const busy = new Set();

export async function count(what) {
  if (!ours() || navigator.webdriver && !/[?&]live\b/.test(location.search) || busy.has(what)) return;
  const key = 'lm-sayac-' + what; let was;
  // without storage a visitor would be counted again on every page, so they are left out; so is the owner's own browser
  try { if (localStorage.getItem('lm-panel')) return; was = localStorage.getItem(key); localStorage.setItem(key, was ?? ''); } catch { return; }
  if (was === dayOf(Date.now() / 1000)) return;
  busy.add(what);
  try {
    const at = Math.floor(Date.now() / 1000 + await skew(import.meta.url)), day = dayOf(at); if (was === day) return;
    const lib = await import('../vendor/noble/secp256k1.js');
    const ev = await seal(lib, { w: what, n: was ? 0 : 1, l: document.documentElement.lang === 'en' ? 'en' : 'tr' }, at, STAT, [['d', STAT_D], ['t', STAT_TAG]]);
    if ((await Promise.all(RELAYS.map(u => hand(u, ev, () => localStorage.setItem(key, day))))).some(Boolean)) localStorage.setItem(key, day);
  } catch { /* offline or blocked: the next page tries again */ } finally { busy.delete(what); }
}
function hand(url, ev, ok) {
  return new Promise(done => {
    let w; const end = r => { clearTimeout(t); try { w?.close(); } catch { /* closed */ } done(r); }, t = setTimeout(() => end(false), 8000);
    try { w = new WebSocket(url); } catch { return end(false); }
    w.onopen = () => w.send(JSON.stringify(['EVENT', ev])); w.onerror = w.onclose = () => end(false);
    w.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'OK' && d[1] === ev.id) { if (d[2]) ok(); end(d[2]); } } catch { /* not for us */ } };
  });
}

// How long this browser really played today, for the owner's private panel.
// Counts only while the game is visible, past the title screen and touched within the last two minutes.
// One record per browser and day: it has a random key of its own, so a newer total replaces the older one on the relays
// and two days cannot be linked. The total is also kept here, so time that could not be sent goes out on the next visit.
import { dayOf, skew } from './live.common.js';
import { ours } from './stats.js';
const K = 'lm-sure', IDLE = 120, MIN = 5;
const read = () => { try { const v = JSON.parse(localStorage.getItem(K)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
// close together at first, so that a short visit is not lost
const gap = s => s < 60 ? 15 : s < 300 ? 30 : 60;

// The record also says how deep this player has ever been (layer number), so the owner can see where people stop.
export function startPlaytime(playing, depth, send) {
  const none = { ack() {} };
  if (!ours() || navigator.webdriver && !/[?&]live\b/.test(location.search)) return none;
  try { if (localStorage.getItem('lm-panel')) return none; localStorage.setItem(K, JSON.stringify(read())); } catch { return none; }
  let off = 0, last = performance.now(), was = false, touched = -1e9, held = false, acc = 0, sent = 0, saved = last;
  skew(import.meta.url).then(o => { off = o; });
  const touch = () => { touched = performance.now(); };
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, touch, { capture: true, passive: true });
  addEventListener('pointerdown', () => { held = true; }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { held = false; }, true);

  // storage is read again every time, so two open tabs add up instead of overwriting each other
  const save = force => {
    const day = dayOf(Date.now() / 1000 + off), v = read(); saved = performance.now();
    if (v.d !== day) { const old = (v.old ?? []).slice(-6); if (v.k && v.s > (v.u ?? 0) && v.s >= MIN) { old.push({ d: v.d, k: v.k, s: v.s, l: v.l }); send({ k: v.k, d: v.d, m: Math.round(v.s), l: v.l }); } Object.assign(v, { d: day, k: newKey(), s: 0, u: 0, l: 0, old }); sent = 0; }
    v.s = Math.min(86400, v.s + acc); acc = 0; v.l = Math.max(v.l ?? 0, depth());
    try { localStorage.setItem(K, JSON.stringify(v)); } catch { return; }
    if (v.s >= MIN && v.s - (v.u ?? 0) >= 1 && (force || v.s - sent >= gap(v.s))) { sent = v.s; send({ k: v.k, d: v.d, m: Math.round(v.s), l: v.l }); }
  };
  const tick = () => {
    const now = performance.now(); if (held) touched = now;
    if (was) acc += Math.min(5, (now - last) / 1000); last = now; // the cap leaves out a computer that was asleep
    const before = was; was = !document.hidden && playing() && now - touched < IDLE * 1000;
    if (before && !was) save(true); else if (acc && now - saved > 4500) save(false);
  };
  const leave = () => { tick(); if (was || acc) { was = false; save(true); } };
  setInterval(tick, 1000); document.addEventListener('visibilitychange', tick); addEventListener('pagehide', leave);
  // what an earlier visit could not send
  setTimeout(() => { const v = read(); for (const o of v.old ?? []) send({ k: o.k, d: o.d, m: Math.round(o.s), l: o.l }); if (v.k && v.s >= MIN && v.s - (v.u ?? 0) >= 1) send({ k: v.k, d: v.d, m: Math.round(v.s), l: v.l }); }, 4000);
  return {
    ack({ k, m }) { const v = read(); if (v.k === k) v.u = Math.max(v.u ?? 0, m); v.old = (v.old ?? []).filter(o => o.k !== k || Math.round(o.s) > m); try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* storage full */ } },
  };
}

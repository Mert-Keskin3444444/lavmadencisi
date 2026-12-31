// "Görüş bildir": a player's note goes to the owner without an account or an address in this public code.
// It is encrypted for the owner's key and kept by the same free public servers as the daily counts; only the owner can open it.
import { OWNER, RELAYS, seal, skew, unsealNote, NOTE, NOTE_TAG, NOTE_D } from './live.common.js';
import { ours } from './stats.js';
export const NOTE_MAX = 500, NOTE_MIN = 4;
const GAP = 60, KEY = 'lm-gorus';
// copies on other sites and portal builds do not show the form
export const canWrite = () => !!OWNER && ours() && !window.PORTAL;

// '' when it was handed in, otherwise why not: 'short' | 'wait' | 'net'
export async function sendNote(text, extra = {}) {
  text = String(text ?? '').replace(/\s+\n/g, '\n').trim().slice(0, NOTE_MAX); if (text.length < NOTE_MIN) return 'short';
  try { if (Date.now() - (+localStorage.getItem(KEY) || 0) < GAP * 1000) return 'wait'; } catch { /* storage blocked: no pause */ }
  try {
    const at = Math.floor(Date.now() / 1000 + await skew(import.meta.url)), lib = await import('../vendor/noble/secp256k1.js');
    const ev = await seal(lib, { w: 'g', x: text, ...extra }, at, NOTE, [['d', NOTE_D], ['t', NOTE_TAG]]);
    if (!(await Promise.all(RELAYS.map(u => hand(u, ev)))).some(Boolean)) return 'net';
    try { localStorage.setItem(KEY, Date.now()); } catch { /* storage blocked */ }
    return '';
  } catch { return 'net'; }
}
function hand(url, ev) {
  return new Promise(done => {
    let w; const end = r => { clearTimeout(t); try { w?.close(); } catch { /* closed */ } done(r); }, t = setTimeout(() => end(false), 8000);
    try { w = new WebSocket(url); } catch { return end(false); }
    w.onopen = () => w.send(JSON.stringify(['EVENT', ev])); w.onerror = w.onclose = () => end(false);
    w.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'OK' && d[1] === ev.id) end(d[2] === true); } catch { /* not for us */ } };
  });
}

// For the owner's panel: every note the relays still hold, newest first. sk = the owner's key as bytes.
export async function readNotes(lib, sk, relays = RELAYS) {
  const all = new Map();
  await Promise.all(relays.map(u => new Promise(done => {
    let w; const end = () => { clearTimeout(t); try { w?.close(); } catch { /* closed */ } done(); }, t = setTimeout(end, 12000);
    try { w = new WebSocket(u); } catch { return end(); }
    w.onopen = () => w.send(JSON.stringify(['REQ', 'n', { kinds: [NOTE], '#t': [NOTE_TAG], limit: 500 }])); w.onerror = w.onclose = end;
    w.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'EVENT') all.set(d[2].id, d[2]); else if (d[0] === 'EOSE' || d[0] === 'CLOSED') end(); } catch { /* not for us */ } };
  })));
  const out = []; for (const ev of all.values()) { const n = await unsealNote(lib, sk, ev); if (n) out.push(n); }
  return out.sort((a, b) => b.at - a.at);
}

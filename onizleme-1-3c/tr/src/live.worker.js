import * as lib from '../vendor/noble/secp256k1.js';
import { RELAYS, BEAT, STAT, STAT_TAG, STAT_D, seal, skew } from './live.common.js';
const s = lib.etc.bytesToHex(crypto.getRandomValues(new Uint8Array(8))), KEEP = 4;
const order = RELAYS.map(u => [Math.random(), u]).sort((a, b) => a[0] - b[0]).map(x => x[1]), open = new Map();
let on = false, timer = 0, next = 0, last = null, off = skew(new URL('./live.common.js', import.meta.url));

// play time by its key: the newest record of each, sent again on every new line
const times = new Map(); let bye = 0;
// all relays; when a line drops, the next beat tries again
function dial() {
  for (let i = 0; i < order.length && open.size < KEEP; i++) {
    const u = order[next++ % order.length]; if (open.has(u)) continue;
    let w; try { w = new WebSocket(u); } catch { continue; }
    open.set(u, w); const t = setTimeout(() => { if (w.readyState === 0) w.close(); }, 8000);
    w.onopen = () => { if (last) w.send(last); for (const t of times.values()) if (t.msg) w.send(t.msg); };
    w.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] !== 'OK') return; if (d[2] === false && !/^(duplicate|replaced)/.test(d[3] ?? '')) return w.close(); for (const t of times.values()) if (t.id === d[1]) postMessage({ k: t.k, m: t.m }); } catch { /* not for us */ } };
    w.onclose = () => { clearTimeout(t); if (open.get(u) === w) open.delete(u); };
  }
}
async function send(body) {
  const m = JSON.stringify(['EVENT', await seal(lib, body, Math.floor(Date.now() / 1000 + await off))]);
  if (!body.x && !on) return; last = body.x ? null : m;
  for (const w of open.values()) if (w.readyState === 1) w.send(m);
}
async function time({ k, d, m, l }) {
  const t = { k, m, at: Math.max(Math.floor(Date.now() / 1000 + await off), (times.get(k)?.at ?? 0) + 1) }; if (m < (times.get(k)?.m ?? 0)) return; times.set(k, t);
  const ev = await seal(lib, l > 0 ? { w: 't', m, d, l } : { w: 't', m, d }, t.at, STAT, [['d', STAT_D], ['t', STAT_TAG]], lib.etc.hexToBytes(k));
  t.id = ev.id; t.msg = JSON.stringify(['EVENT', ev]); if (times.get(k) !== t) return;
  for (const w of open.values()) if (w.readyState === 1) w.send(t.msg);
  if (!on) { dial(); hang(9000); }
}
function hang(ms) { clearTimeout(bye); bye = setTimeout(() => { if (!on) { for (const w of open.values()) w.close(); open.clear(); } }, ms); }
function beat() { if (!on) return; dial(); send({ s }); timer = setTimeout(beat, (BEAT + Math.random() * 6 - 3) * 1000); }
onmessage = e => {
  if (typeof e.data === 'object') return void time(e.data);
  if (e.data === on) return; on = e.data; clearTimeout(timer);
  if (on) beat(); else { last = null; send({ s, x: 1 }); hang(5000); }
};

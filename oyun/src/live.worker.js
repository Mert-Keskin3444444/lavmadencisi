import * as lib from '../vendor/noble/secp256k1.js';
import { RELAYS, BEAT, seal, skew } from './live.common.js';
const s = lib.etc.bytesToHex(crypto.getRandomValues(new Uint8Array(8))), KEEP = 2;
const order = RELAYS.map(u => [Math.random(), u]).sort((a, b) => a[0] - b[0]).map(x => x[1]), open = new Map();
let on = false, timer = 0, next = 0, last = null, off = skew(new URL('./live.common.js', import.meta.url));

// two lines are enough; when one drops, the next beat tries the next relay
function dial() {
  for (let i = 0; i < order.length && open.size < KEEP; i++) {
    const u = order[next++ % order.length]; if (open.has(u)) continue;
    let w; try { w = new WebSocket(u); } catch { continue; }
    open.set(u, w); const t = setTimeout(() => { if (w.readyState === 0) w.close(); }, 8000);
    w.onopen = () => { if (last) w.send(last); };
    w.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'OK' && d[2] === false && !/^duplicate/.test(d[3] ?? '')) w.close(); } catch { /* not for us */ } };
    w.onclose = () => { clearTimeout(t); if (open.get(u) === w) open.delete(u); };
  }
}
async function send(body) {
  const m = JSON.stringify(['EVENT', await seal(lib, body, Math.floor(Date.now() / 1000 + await off))]);
  if (!body.x && !on) return; last = body.x ? null : m;
  for (const w of open.values()) if (w.readyState === 1) w.send(m);
}
function beat() { if (!on) return; dial(); send({ s }); timer = setTimeout(beat, (BEAT + Math.random() * 6 - 3) * 1000); }
onmessage = e => {
  if (e.data === on) return; on = e.data; clearTimeout(timer);
  if (on) beat(); else { last = null; send({ s, x: 1 }).finally(() => setTimeout(() => { if (!on) { for (const w of open.values()) w.close(); open.clear(); } }, 1500)); }
};

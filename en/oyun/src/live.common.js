// shared by the game's worker and the private panel
export const OWNER = '5ff49853e460d55fb051bf1416ef7ec345e70ec6d6a4c864b9212bfffbb7932d';
export const RELAYS = ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub'];
// an ephemeral kind: relays pass it on and do not keep it
export const KIND = 24978, TAG = 'lavmadencisi-canli', BEAT = 40, GONE = 95;
// daily counts are kept by the relays; every record has its own key, so none replaces another
export const STAT = 30078, STAT_TAG = 'lavmadencisi-sayac', STAT_D = 'lavmadencisi/sayac/1';
// feedback notes from players, one key each
export const NOTE = 30078, NOTE_TAG = 'lavmadencisi-gorus', NOTE_D = 'lavmadencisi/gorus/1';
// days turn at midnight in Turkey (UTC+3 all year)
export const dayOf = t => new Date((t + 10800) * 1000).toISOString().slice(0, 10);
const enc = s => new TextEncoder().encode(s), b64 = b => btoa(String.fromCharCode(...b)), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function box(lib, sk, pub) {
  const x = lib.getSharedSecret(sk, lib.etc.hexToBytes('02' + pub)).slice(1), h = await crypto.subtle.digest('SHA-256', x);
  return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
// every signal has a new key (play time: one key per browser and day), so only the owner can tell which ones come from the same player
export async function seal(lib, body, at, kind = KIND, tags = [['t', TAG]], sk = lib.utils.randomSecretKey()) {
  const key = await box(lib, sk, OWNER), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc(JSON.stringify(body))));
  const ev = { pubkey: lib.etc.bytesToHex(lib.schnorr.getPublicKey(sk)), created_at: at, kind, tags, content: b64(iv) + '.' + b64(c) };
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', enc(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))));
  ev.id = lib.etc.bytesToHex(id); ev.sig = lib.etc.bytesToHex(await lib.schnorr.signAsync(id, sk)); return ev;
}
export async function unseal(lib, sk, ev, kind = KIND) {
  if (ev?.kind !== kind || typeof ev.content !== 'string' || ev.content.length > 200 || !/^[0-9a-f]{64}$/.test(ev.pubkey)) return null;
  try { const [iv, c] = ev.content.split('.'), d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(iv) }, await box(lib, sk, ev.pubkey), un(c)))); return kind === STAT ? (d.w === 'z' || d.w === 'o' || (d.w === 't' && d.m > 0 && d.m <= 86400 && /^\d{4}-\d\d-\d\d$/.test(d.d)) ? d : null) : typeof d.s === 'string' && d.s.length <= 24 ? d : null; } catch { return null; }
}
// { at, text, v: game version, l: deepest layer, k: 'tr' | 'en', c: 1 = touch screen }; the text comes from strangers, show it only as text
export async function unsealNote(lib, sk, ev) {
  if (ev?.kind !== NOTE || typeof ev.content !== 'string' || ev.content.length > 4000 || !/^[0-9a-f]{64}$/.test(ev.pubkey)) return null;
  try { const [iv, c] = ev.content.split('.'), d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(iv) }, await box(lib, sk, ev.pubkey), un(c)))); return d.w === 'g' && typeof d.x === 'string' ? { id: ev.id, at: ev.created_at, text: d.x.slice(0, 500), v: String(d.v ?? '').slice(0, 8), l: Number.isInteger(d.l) ? d.l : 0, k: d.k === 'en' ? 'en' : 'tr', c: d.c === 1 ? 1 : 0 } : null; } catch { return null; }
}
// relays refuse signals from a wrong clock, so the time comes from our own site
export async function skew(url) {
  try { const t = Date.parse((await fetch(url, { method: 'HEAD', cache: 'no-store' })).headers.get('date')); const d = t / 1000 - Date.now() / 1000; return Math.abs(d) > 5 ? d : 0; } catch { return 0; }
}

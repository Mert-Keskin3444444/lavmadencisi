// World leaderboard without accounts or a server of our own: every player keeps a signing key in the browser
// and writes one replaceable score record to free public Nostr relays.
import { lg, pow } from './numbers.js';
export const RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub'];
const KIND = 30078, KEY = 'lav-madencisi-rank', TAG = 'lavmadencisi', D = 'lavmadencisi/skor/1';
const GAP = 120, SHOW = 100, PAGE = 500, PAGES = 40, HEX64 = /^[0-9a-f]{64}$/, HEX128 = /^[0-9a-f]{128}$/;
export const NAME_MAX = 16;

const BAD = ['amk', 'aminak', 'aminako', 'amcik', 'orospu', 'siktir', 'sikis', 'sikerim', 'sikeyim', 'yarrak', 'yarak', 'pezevenk', 'gavat', 'kahpe', 'ibne', 'gotver', 'gotune', 'serefsiz', 'fuck', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'porn', 'hitler'];
const plain = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/[^a-z]/g, '');
export const cleanName = s => [...String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
export function nameProblem(s) {
  const n = cleanName(s);
  if ([...n].length < 2 || !/[\p{L}\p{N}]/u.test(n)) return 'Use pelo menos 2 letras.';
  const p = plain(n); if (p === 'nazi' || p === 'shit' || BAD.some(b => p.includes(b))) return 'Esse nome não é permitido, tente outro.';
  return '';
}

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
// what a record may claim for its play time; far above real play, it only drops nonsense
const roof = p => 1e4 * (1 + p / 60) ** 6;
// below the Heart the numbers outgrow that limit. Copies of the first version (other sites host some) drop a record with a layer over 4
// or earnings over the roof, so l and e are cut to what they accept, and d (layer) and g (log10 of the earnings) carry the real values.
// They also drop a whole record whose five layers took under three minutes, so b stays at that and f carries the real seconds.
const FAST = 180, OLD_LAYER = 4, OLD_DEEP = 1e4, OLD_LOG = 299, deepest = p => OLD_LAYER + 1 + p / 60;
// since 1.2 the deep layers pay far more: about two more zeros per layer down to the 62nd, and never faster than anyone can dig
const mostLog = (d, p) => Math.max(13 + 1.15 * d, Math.min(23.5 + Math.min(6, 0.5 * Math.max(0, d - 9)) + 2.05 * Math.max(0, Math.min(d, 62) - 9) + 1.15 * Math.max(0, d - 62), 20 + 0.4 * p / 60));
// Since 2.1 nothing has an end: k is the real layer and z the real log10 of the earnings, both without a ceiling. d and g then hold the most that a copy from before 2.1 accepts,
// so that those copies still show the player, only not so far ahead. The only limit left is how fast anyone can play.
const DEEP_MIN = 3, LOG_MIN = 4, deepOk = (k, p) => k <= OLD_LAYER + 4 + DEEP_MIN * p / 60, logOk = (z, p) => z <= 40 + LOG_MIN * p / 60;
// the flag a player may pick; ISO 3166 codes, names come from the browser
export const COUNTRIES = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ');
const country = v => (typeof v === 'string' && COUNTRIES.includes(v) ? v : '');
export function readRecord(ev, now = Date.now() / 1000) {
  if (!ev || ev.kind !== KIND || !HEX64.test(ev.pubkey) || !HEX64.test(ev.id) || !HEX128.test(ev.sig) || !Number.isInteger(ev.created_at) || ev.created_at > now + 600) return null;
  if (typeof ev.content !== 'string' || ev.content.length > 400 || !Array.isArray(ev.tags) || ev.tags.length > 8 || !ev.tags.some(t => t?.[0] === 'd' && t[1] === D)) return null;
  let c; try { c = JSON.parse(ev.content); } catch { return null; }
  if (!c || typeof c !== 'object') return null;
  const r = { id: ev.pubkey, at: ev.created_at, ev, gone: c.x === 1 };
  if (r.gone) return r;
  const p = num(c.p, 0, 1e9), e = num(c.e, 0, 1e30), l = num(c.l, 0, 4), b = num(c.b ?? 0, 0, 1e7);
  if (p === null || e === null || l === null || b === null || e > roof(p) || b > p + 5 || (b > 0 && b < FAST)) return null;
  r.name = nameProblem(c.n) ? 'Mineração Secreta' : cleanName(c.n);
  r.land = country(c.c); r.lg = lg(e); r.earned = e; r.layer = Math.floor(l); r.best = b; r.play = p; r.deep = r.layer;
  const f = num(c.f, 30, FAST); if (b === FAST && f !== null) r.best = f;
  const d = num(c.d, 0, OLD_DEEP), g = num(c.g, 0, OLD_LOG), k = num(c.k, 0, 1e9), z = num(c.z, 0, 1e15);
  if (d !== null && r.layer === OLD_LAYER && d >= OLD_LAYER && d <= deepest(p)) { r.deep = Math.floor(d); if (g !== null && g > r.lg && g <= mostLog(r.deep, p)) r.lg = g; }
  if (k !== null && r.layer === OLD_LAYER && k > r.deep && deepOk(k, p)) r.deep = Math.floor(k);
  if (z !== null && z > r.lg && logOk(z, p)) r.lg = z;
  if (r.lg > lg(e)) r.earned = pow(r.lg); // the closest plain number; the board goes by lg
  return r;
}

export function createRank({ getScore, relays = RELAYS, socket = u => new WebSocket(u), store = () => { try { return globalThis.localStorage; } catch { return null; } }, clock = () => Date.now() / 1000 }) {
  let me = load(), lib = null, busy = null, sending = null, timer = 0;
  const seen = new Map(), good = new Set(), healed = new Map();
  const state = { status: 'idle', name: me.name, land: me.c, id: me.id, sent: 'none', version: 0, count: 0 };
  const touch = () => { state.name = me.name; state.land = me.c; state.id = me.id; state.version++; };

  function load() {
    let d = null; try { d = JSON.parse(store()?.getItem(KEY)); } catch { /* unreadable: start over */ }
    const ok = d && HEX64.test(d.sk) && HEX64.test(d.id);
    return { sk: ok ? d.sk : '', id: ok ? d.id : '', name: ok && !nameProblem(d.name) ? cleanName(d.name) : '', c: country(d?.c), at: num(d?.at, 0, 1e11) ?? 0, e: num(d?.e, 0, 1e300) ?? 0, z: Math.max(num(d?.z, 0, 1e15) ?? 0, lg(num(d?.e, 0, 1e300) ?? 0), 0), l: num(d?.l, 0, 1e9) ?? 0, b: num(d?.b, 0, 1e7) ?? 0, p: num(d?.p, 0, 1e9) ?? 0, last: typeof d?.last === 'string' ? d.last : '' };
  }
  const save = () => { try { store()?.setItem(KEY, JSON.stringify(me)); } catch { /* storage blocked: the name lasts for this visit */ } };
  const crypto2 = async () => (lib ??= await import('../vendor/noble/secp256k1.js'));
  const enc = s => new TextEncoder().encode(s);
  const hash = async ev => { const { etc } = await crypto2(); return etc.bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))))); };

  async function sign(kind, tags, content, at) {
    const { schnorr, etc } = await crypto2();
    const ev = { pubkey: me.id, created_at: at, kind, tags, content }; ev.id = await hash(ev);
    ev.sig = etc.bytesToHex(await schnorr.signAsync(etc.hexToBytes(ev.id), etc.hexToBytes(me.sk)));
    return ev;
  }
  async function valid(ev) {
    if (good.has(ev.id)) return true;
    try { const { schnorr, etc } = await crypto2(); if (await hash(ev) !== ev.id || !await schnorr.verifyAsync(etc.hexToBytes(ev.sig), etc.hexToBytes(ev.id), etc.hexToBytes(ev.pubkey))) return false; good.add(ev.id); return true; } catch { return false; }
  }

  // one short visit to one relay: optional question, optional records to hand in
  function visit(url, ask, events = []) {
    return new Promise(done => {
      let ws, over = false; const got = [], ok = new Set(), wait = new Set(events.map(e => e.id)), ids = new Set(); let asked = !!ask, full = false, all = false, pages = 0, fresh = 0, count = 0, oldest = Infinity;
      const end = reached => { if (over) return; over = true; clearTimeout(t); try { ws?.close(); } catch { /* already closed */ } done({ url, reached, got, ok, full, all }); };
      let t = setTimeout(() => end(full), 7000); const check = () => { if (!asked && !wait.size) end(true); };
      try { ws = socket(url); } catch { return end(false); }
      ws.onerror = ws.onclose = () => end(full);
      ws.onopen = () => { try { if (ask) ws.send(JSON.stringify(['REQ', 's', ask])); for (const e of events) ws.send(JSON.stringify(['EVENT', e])); } catch { end(false); } check(); };
      ws.onmessage = m => {
        let d; try { d = JSON.parse(m.data); } catch { return; } if (!Array.isArray(d)) return;
        if (d[0] === 'EVENT') { const e = d[2]; if (!asked || typeof e?.id !== 'string' || ++count > PAGE * 2) return; if (e.created_at < oldest) oldest = e.created_at; if (!ids.has(e.id)) { ids.add(e.id); fresh++; got.push(e); } }
        else if (d[0] === 'EOSE') {
          full = true; pages++;
          // a relay hands out so many at a time; ask for the older ones until nothing new comes
          if (count >= 100 && fresh && pages < PAGES && ask) { clearTimeout(t); t = setTimeout(() => end(true), 7000); count = fresh = 0; try { ws.send(JSON.stringify(['REQ', 's', { ...ask, until: oldest }])); return; } catch { /* keep what is here */ } }
          all = !(count >= 100 && fresh); asked = false; check();
        }
        else if (d[0] === 'CLOSED') { asked = false; check(); }
        else if (d[0] === 'OK') { wait.delete(d[1]); if (d[2] === true || /^duplicate/.test(d[3] ?? '')) ok.add(d[1]); check(); }
      };
    });
  }

  const take = r => { const o = seen.get(r.id); if (!o || r.at > o.at || (r.at === o.at && r.ev.id < o.ev.id)) { seen.set(r.id, r); return true; } return false; };
  const order = { earned: (a, b) => b.lg - a.lg || a.at - b.at, speed: (a, b) => a.best - b.best || a.at - b.at, deep: (a, b) => b.deep - a.deep || b.lg - a.lg || a.at - b.at };
  function sorted(tab, land = '') { return [...seen.values()].filter(r => !r.gone && (!land || r.land === land) && !r.bad && (tab !== 'speed' || r.best > 0)).sort(order[tab]); }
  // show: how many rows the panel has room for so far; it asks for more while the player scrolls
  function board(tab, land = '', show = SHOW) {
    const all = sorted(tab, land), mine = all.findIndex(r => r.id === me.id);
    return { rows: all.slice(0, show), mine: mine < 0 ? null : { place: mine + 1, row: all[mine] }, total: all.length };
  }

  function refresh() {
    if (busy) return busy;
    state.status = seen.size ? 'updating' : 'loading'; touch();
    busy = (async () => {
      try {
        const has = new Map(), bad = new Set();
        // every answer goes on the board as it arrives, so one slow relay does not hold back the list
        const read = async r => {
          const s = new Set(); has.set(r.url, s); let since = Date.now();
          for (const ev of r.got) {
            if (Date.now() - since > 12) { await new Promise(q => setTimeout(q)); since = Date.now(); } // thousands of signatures must not freeze the page
            const rec = readRecord(ev, clock()); if (!rec || bad.has(rec.ev.id)) continue;
            const cur = seen.get(rec.id), known = cur?.ev.id === rec.ev.id;
            if (!known && !(cur && cur.at >= rec.at) && !await valid(ev)) { bad.add(rec.ev.id); continue; }
            s.add(rec.ev.id); if (!known) take(rec);
          }
          if (s.size) { state.status = 'updating'; touch(); }
          return r;
        };
        const res = await Promise.all(relays.map(u => visit(u, { kinds: [KIND], '#t': [TAG], limit: PAGE }).then(read))), any = res.some(r => r.reached);
        state.status = any ? 'ready' : seen.size ? 'stale' : 'error'; state.count = sorted('earned').length;
        if (any) heal(res.filter(r => r.reached), has);
      } catch { state.status = seen.size ? 'stale' : 'error'; }
      busy = null; touch();
    })();
    return busy;
  }
  // records are signed, so any player can carry the best ones to a relay that lost them
  function heal(res, has) {
    const best = [...new Set([...sorted('earned').slice(0, 30), ...sorted('speed').slice(0, 15), ...sorted('deep').slice(0, 15)])];
    for (const r of res) {
      const n = healed.get(r.url) ?? 0; if (n >= 6 || !r.all) continue;
      const miss = best.filter(b => !has.get(r.url).has(b.ev.id)).slice(0, 6 - n).map(b => b.ev);
      if (miss.length) { healed.set(r.url, n + miss.length); visit(r.url, null, miss); }
    }
  }

  function mergeScore() {
    const s = getScore() || {};
    me.e = Math.max(me.e, num(s.earned, 0, 1e300) ?? 0); me.z = Math.max(me.z, num(s.lg, 0, 1e15) ?? 0, lg(me.e)); me.l = Math.max(me.l, num(s.layer, 0, 1e9) ?? 0); me.p = Math.max(me.p, num(s.play, 0, 1e9) ?? 0);
    const b = num(s.best, 1, 1e7); if (b) me.b = me.b ? Math.min(me.b, b) : b;
  }
  const content = () => {
    const p = Math.floor(me.p), l = Math.floor(me.l), e = Math.floor(Math.min(me.e, 1e30, roof(p) * 0.999)), b = Math.floor(me.b), quick = b > 0 && b < FAST, c = { n: me.name, e, l: Math.min(l, OLD_LAYER), p, b: !quick ? b : p >= FAST ? FAST : 0 };
    if (quick && c.b) c.f = b;
    if (me.c) c.c = me.c;
    const four = v => Math.floor(v * 1e4) / 1e4, z = four(me.z), more = me.z > lg(e) + 0.004;
    if (l > OLD_LAYER) { c.d = Math.min(l, OLD_DEEP, Math.floor(deepest(p))); if (more) c.g = Math.min(z, OLD_LOG, four(mostLog(c.d, p))); if (c.d < l) c.k = l; }
    if (more && z > (c.g ?? 0)) c.z = z;
    return JSON.stringify(c);
  };
  async function push(body, extra) {
    const at = Math.max(Math.floor(clock()), me.at + 1), ev = await sign(KIND, [['d', D], ['t', TAG]], body, at), events = [ev];
    if (extra) events.push(await sign(5, [['a', `${KIND}:${me.id}:${D}`]], '', at));
    const res = await Promise.all(relays.map(u => visit(u, null, events)));
    if (!res.some(r => r.ok.has(ev.id))) return false;
    me.at = at; me.last = body; save(); good.add(ev.id); const rec = readRecord(ev, clock()); if (rec) take(rec);
    return true;
  }
  // now = true skips the pause between automatic updates
  function submit(now = false) {
    if (!me.name || !me.sk) return Promise.resolve(false);
    if (sending) return sending.then(() => submit(now));
    mergeScore(); const body = content();
    if (body === me.last && state.sent !== 'fail') { state.sent = 'ok'; touch(); return Promise.resolve(true); }
    if (!now && clock() - me.at < GAP) return Promise.resolve(false);
    state.sent = 'sending'; touch();
    sending = push(body).catch(() => false).then(ok => { state.sent = ok ? 'ok' : 'fail'; sending = null; touch(); return ok; });
    return sending;
  }
  // land: a country code the player picked, or '' to show none
  async function join(name, land = me.c) {
    const why = nameProblem(name); if (why) return why;
    try {
      if (!me.sk) { const { utils, schnorr, etc } = await crypto2(), sk = utils.randomSecretKey(); me.sk = etc.bytesToHex(sk); me.id = etc.bytesToHex(schnorr.getPublicKey(sk)); }
    } catch { return 'Seu navegador não é compatível com o ranking.'; }
    me.name = cleanName(name); me.c = country(land); save(); touch();
    return await submit(true) ? '' : 'Sem conexão. Seu nome está salvo, vamos tentar de novo em breve.';
  }
  async function leave() {
    if (sending) await sending;
    const ok = me.at ? await push('{"x":1}', true).catch(() => false) : true; if (!ok) return false;
    me.name = ''; me.c = ''; me.last = ''; state.sent = 'none'; save(); touch(); return true;
  }
  // cheap enough to call every few seconds
  function tick() { if (me.name && clock() - timer > 30) { timer = clock(); submit(); } }
  return { state, refresh, board, join, leave, submit, tick };
}

import test from 'node:test'; import assert from 'node:assert/strict';
import { createRank, cleanName, nameProblem, readRecord } from '../../../oyun/src/rank.js';
// small in-memory relays that follow the parts of the protocol the game uses
function relay({ dead = false, evil = false } = {}) {
  const db = new Map(); let n = 0;
  return { db, get writes() { return n; }, socket() {
    const ws = { send(s) { const m = JSON.parse(s); setTimeout(() => {
      if (m[0] === 'REQ') { for (const e of db.values()) if (e.kind === m[2].kinds[0]) ws.onmessage?.({ data: JSON.stringify(['EVENT', 's', evil ? { ...e, content: e.content.replace(/"e":\d+/, '"e":9999') } : e]) }); ws.onmessage?.({ data: '["EOSE","s"]' }); }
      if (m[0] === 'EVENT') { const e = m[1], k = e.kind + e.pubkey, o = db.get(k); n++; if (!o || e.created_at > o.created_at) db.set(k, e); ws.onmessage?.({ data: JSON.stringify(['OK', e.id, true, '']) }); }
    }, 1); }, close() {} };
    setTimeout(() => (dead ? ws.onerror?.() : ws.onopen?.()), 1); return ws; } };
}
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
function player(net, score, mem = memory(), time = { t: 1.8e9 }) { return { time, mem, score, r: createRank({ getScore: () => score, relays: Object.keys(net), socket: u => net[u].socket(), store: () => mem, clock: () => time.t }) }; }
const S = (earned, play = 3600, best = 0, layer = 1) => ({ earned, play, best, layer });

test('two players see each other in order, across relays, with one dead', async () => {
  const net = { a: relay(), b: relay({ dead: true }), c: relay() }, x = player(net, S(5000)), y = player(net, S(9000, 3600, 1500, 4));
  assert.equal(await x.r.join('Ayşe'), ''); assert.equal(await y.r.join('Çağrı 07'), ''); await x.r.refresh();
  const b = x.r.board('earned'); assert.deepEqual(b.rows.map(r => r.name), ['Çağrı 07', 'Ayşe']); assert.equal(b.mine.place, 2);
  assert.deepEqual(x.r.board('speed').rows.map(r => r.name), ['Çağrı 07']);
});
test('a forged record is dropped', async () => {
  const good = relay(), evil = relay({ evil: true }), x = player({ evil }, S(5000)), z = player({ evil }, S(1));
  await x.r.join('Mert'); await z.r.refresh(); assert.equal(z.r.board('earned').rows.length, 0); assert.ok(good);
});
test('rename and new score replace the old record; a progress reset keeps the best', async () => {
  const net = { a: relay() }, x = player(net, S(5000)); await x.r.join('Eski'); x.time.t += 5; await x.r.join('Yeni');
  x.score.earned = 10; x.time.t += 500; await x.r.submit(true); await x.r.refresh(); const b = x.r.board('earned');
  assert.equal(b.rows.length, 1); assert.equal(b.rows[0].name, 'Yeni'); assert.equal(b.rows[0].earned, 5000);
});
test('automatic updates are spaced out and skip unchanged scores', async () => {
  const a = relay(), x = player({ a }, S(5000)); await x.r.join('Can'); const w = a.writes; x.score.earned = 6000; x.time.t += 20; await x.r.submit(); assert.equal(a.writes, w);
  x.time.t += 200; await x.r.submit(); assert.equal(a.writes, w + 1); x.time.t += 200; await x.r.submit(); assert.equal(a.writes, w + 1);
});
test('identity survives a reload, leaving removes the player', async () => {
  const net = { a: relay() }, x = player(net, S(5000)); await x.r.join('Can'); const again = player(net, S(7000), x.mem, x.time); assert.equal(again.r.state.name, 'Can'); assert.equal(again.r.state.id, x.r.state.id);
  x.time.t += 5; assert.equal(await again.r.leave(), true); const o = player(net, S(1)); await o.r.refresh(); assert.equal(o.r.board('earned').rows.length, 0); assert.equal(again.r.state.name, '');
  x.time.t += 5; assert.equal(await again.r.join('Can'), ''); await o.r.refresh(); assert.equal(o.r.board('earned').rows.length, 1);
});
test('a lost record is carried to the relay that misses it', async () => {
  const a = relay(), b = relay(), x = player({ a }, S(5000)); await x.r.join('Can'); const o = player({ a, b }, S(1)); await o.r.refresh(); await new Promise(r => setTimeout(r, 30)); assert.equal(b.db.size, 1);
});
test('no connection gives a clear state and keeps the name', async () => {
  const x = player({ a: relay({ dead: true }) }, S(5000)); assert.match(await x.r.join('Can'), /yeniden/); await x.r.refresh(); assert.equal(x.r.state.status, 'error'); assert.equal(x.r.state.name, 'Can');
});
test('a finish under three minutes keeps the player on every board', async () => {
  const net = { a: relay() }, x = player(net, S(5000, 90000, 131.6, 4)), y = player(net, S(9000, 90000, 200, 4)); await x.r.join('Hızlı'); await y.r.join('Yavaş'); await y.r.refresh();
  assert.deepEqual(y.r.board('speed').rows.map(r => [r.name, r.best]), [['Hızlı', 131], ['Yavaş', 200]]); assert.equal(y.r.board('earned').rows.length, 2);
  const c = JSON.parse([...net.a.db.values()].find(e => e.content.includes('Hızlı')).content); assert.equal(c.b, 180); assert.equal(c.f, 131); // versions before 2.0 read b and drop anything lower
});
test('names and records are cleaned', () => {
  assert.equal(cleanName('  <b>İnci\u202e  Şen</b> '), 'bİnci Şenb'); assert.ok(nameProblem('a')); assert.ok(nameProblem('0r0spu')); assert.ok(nameProblem('...')); assert.equal(nameProblem('Işık Öz'), ''); for (const n of ['Kamil', 'Nazik', 'Amina', 'Raşit', 'Işık', 'Sıkı Kazıcı']) assert.equal(nameProblem(n), '', n);
  const ev = c => ({ kind: 30078, pubkey: 'a'.repeat(64), id: 'b'.repeat(64), sig: 'c'.repeat(128), created_at: 1e9, tags: [['d', 'lavmadencisi/skor/1']], content: JSON.stringify(c) });
  assert.ok(readRecord(ev({ n: 'Can', e: 5, l: 0, p: 60, b: 0 }))); assert.equal(readRecord(ev({ n: 'Can', e: 1e25, l: 0, p: 60, b: 0 })), null); assert.equal(readRecord(ev({ n: 'Can', e: 5, l: 0, p: 9000, b: 3 })), null); assert.equal(readRecord(ev({ n: 'Can', e: null })), null);
});

test('a relay that never answers does not hold back the list', async () => {
  const sent = [];
  const net = u => { const ws = { close() {}, send(t) { const m = JSON.parse(t); if (u === 'slow') return; setTimeout(() => { if (m[0] === 'EVENT') { sent.push(m[1]); ws.onmessage({ data: JSON.stringify(['OK', m[1].id, true, '']) }); } else { for (const e of sent) ws.onmessage({ data: JSON.stringify(['EVENT', 's', e]) }); ws.onmessage({ data: '["EOSE","s"]' }); } }, 1); } }; setTimeout(() => ws.onopen(), 1); return ws; };
  const mk = relays => { const m = {}; return createRank({ relays, socket: net, getScore: () => ({ earned: 50, play: 60, best: 0, layer: 0 }), store: () => ({ getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }) }); };
  assert.equal(await mk(['fast']).join('Hızlı'), '');
  const b = mk(['fast', 'slow']), all = b.refresh(); await new Promise(r => setTimeout(r, 700));
  assert.equal(b.board('earned').rows[0]?.name, 'Hızlı'); assert.equal(b.state.status, 'updating');
  await all; assert.equal(b.state.status, 'ready');
});

// ---- since 2.1: no ceiling
const deepS = (z, layer, play) => ({ earned: 10 ** Math.min(300, z), lg: z, play, best: 1500, layer });
test('earnings past 1e308 and any layer keep their order', async () => {
  const net = { a: relay() }, w = 3600, who = [['Bin', deepS(1000, 900, 400 * w)], ['Az', deepS(290, 250, 60 * w)], ['Çok', deepS(5123.5, 4100, 2000 * w)], ['Yeni', S(5000)], ['Kıl', deepS(5123.6, 4099, 2000 * w)]];
  let last; for (const [n, s] of who) { last = player(net, s); assert.equal(await last.r.join(n), ''); } await last.r.refresh();
  assert.deepEqual(last.r.board('earned').rows.map(r => r.name), ['Kıl', 'Çok', 'Bin', 'Az', 'Yeni']); assert.deepEqual(last.r.board('deep').rows.map(r => r.name).slice(0, 3), ['Çok', 'Kıl', 'Bin']);
  const top = last.r.board('earned').rows[0]; assert.equal(top.lg, 5123.6); assert.equal(top.deep, 4099); assert.ok(Number.isFinite(top.earned));
});
test('a claim faster than anyone can play is not believed', async () => {
  const net = { a: relay() }, x = player(net, deepS(9e6, 8e6, 3600)); await x.r.join('Hile'); await x.r.refresh(); const r = x.r.board('earned').rows[0]; assert.ok(r.lg < 400 && r.deep < 100, r.lg + ' ' + r.deep);
});
test('the best survives a reload past 1e308', async () => {
  const net = { a: relay() }, x = player(net, deepS(4000, 3000, 4e6)); await x.r.join('Can'); const again = player(net, S(7, 4e6), x.mem, x.time); x.time.t += 500; await again.r.submit(true); await again.r.refresh(); assert.equal(again.r.board('earned').rows[0].lg, 4000);
});
test('a relay that hands out a hundred at a time still gives the whole list', async () => {
  const net = { a: relay() }, time = { t: 1.8e9 }; for (let i = 0; i < 130; i++) { time.t += i % 3; await player(net, S(100 + i), memory(), time).r.join('Oyuncu ' + i); }
  const all = [...net.a.db.values()].sort((a, b) => b.created_at - a.created_at); let asked = 0;
  const paged = u => { const ws = { close() {}, send(t) { const m = JSON.parse(t); if (m[0] !== 'REQ') return; asked++; setTimeout(() => { for (const e of all.filter(e => e.created_at <= (m[2].until ?? Infinity)).slice(0, 100)) ws.onmessage({ data: JSON.stringify(['EVENT', 's', e]) }); ws.onmessage({ data: '["EOSE","s"]' }); }, 1); } }; setTimeout(() => ws.onopen(), 1); return ws; };
  const o = createRank({ getScore: () => S(1), relays: ['p'], socket: paged, store: memory, clock: () => time.t }); await o.refresh();
  assert.equal(o.board('earned').total, 130); assert.equal(o.board('earned').rows.length, 100); assert.equal(o.board('earned', '', 200).rows.length, 130); assert.ok(asked <= 5, 'asked ' + asked);
});

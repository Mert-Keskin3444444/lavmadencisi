// Numbers without a ceiling: the floating units of numbers.js, fit() and convert() in game.js, the save beyond 1e300.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createGame } from '../../../oyun/src/game.js'; import { blankSave, sanitize, encodeSave, decodeSave } from '../../../oyun/src/save.js';
import { UPGRADES, levelsFor, lgPrice, layerAt } from '../../../oyun/src/config.js'; import { nodeOf } from '../../../oyun/src/magma.js';
import { unit, lg, lgAdd, coin, essence, fmt, fmtLg, zeroName, thousandName, longNameLg, digitsLg, roadNeed, roadStepLg, suffix } from '../../../oyun/src/numbers.js';
import { stubs, stubUI, mulberry } from './stubs.js'; import { realField } from './realfield.js';

const DT = 1 / 30, near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ~ ${b}`);
const finite = (o, path = 's') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); } };
function make(save, o = {}) {
  Math.random = mulberry(7); // two runs of one test must see the same luck
  const clock = { t: 1.8e12 }, st = stubs({ rng: mulberry(3), field: realField(4), ...o }), ui = stubUI(st.log), game = createGame({ ...st, rng: mulberry(5), headless: true, now: () => clock.t }); game.ui = ui;
  game.load({ ...blankSave(), t: clock.t, seen: true, tut: 9, ...save }); const S = game.state, G = game.debug; if (o.force) G.fit(o.force); game.start();
  // the autopilot plays and shops, skills and the tornado come in between
  const run = sec => { for (let t = 0; t < sec; t += DT) { st.tick(DT); ui.tick(DT); game.update(DT); if (S.phase === 'done') game.actions.nextLayer(); if (Math.round(t / DT) % 400 === 0) { game.actions.skill('dynamite'); game.actions.ult(); } } };
  return { game, S, G, run, clock, ui, purse: () => lg(S.money) + unit.U };
}
const auto = { ...blankSave().settings, auto: true }, life = n => ({ deliveries: 50, robotsBought: 9, playTime: 1e6, earned: Math.min(1e300, 10 ** n), lgEarned: n });
// a player whose purse holds 10^m in layer i and who bought what that money bought on the way
const at = (i, m, x = {}) => ({ layer: i, bestLayer: i, runs: 1, big: { u: Math.max(0, Math.floor((m - 150) / 3) * 3), m: 10 ** (m - Math.max(0, Math.floor((m - 150) / 3) * 3)), r: 10 ** (m - Math.max(0, Math.floor((m - 150) / 3) * 3)), e: 0, s: 5 }, money: 10 ** Math.min(300, m), runEarned: 10 ** Math.min(300, m), up: Object.fromEntries(UPGRADES.map(u => [u.id, levelsFor(u, 0, u.opens ? Math.min(400, m * 0.8) : m * (u.id === 'armor' ? 0.9 : 0.8))])), life: life(m), settings: auto, ...x });

test('the game goes on the same whatever the unit is', () => {
  const save = at(40, 62, { remaining: 0.6, tree: { might: 9, eye: 3, crew: 2 } }), see = force => { const g = make(save, { force }); g.run(150); return { l: g.G.L.lgEarned, m: g.purse(), layer: g.S.layer, up: { ...g.G.up }, d: g.G.L.deliveries, best: g.G.L.lgDelivery, gain: lg(g.S.essenceGain) + unit.E, rate: lg(g.S.moneyPerSec) + unit.U, u: { ...unit } }; };
  const a = see(), b = see({ U: 30, H: 9, M: 12, E: 3 }); assert.equal(a.u.U, 0); assert.equal(b.u.U, 30); assert.equal(b.u.H, 9);
  assert.deepEqual(b.up, a.up); assert.equal(b.layer, a.layer); assert.equal(b.d, a.d); for (const k of ['l', 'm', 'best', 'rate']) near(b[k], a[k], 1e-6, k); near(b.gain, a.gain, 1e-3, 'gain');
});
for (const [i, m] of [[330, 420], [1500, 1700], [20000, 22500]]) test(`layer ${i + 1} with 10^${m}`, () => {
  const g = make(at(i, m)), l0 = g.G.L.lgEarned; assert.ok(unit.U > 0); near(g.purse(), m, 1e-6); g.run(60); finite(g.S); finite(g.G.D, 'D');
  assert.ok(g.G.L.lgEarned > l0, 'earns'); assert.ok(g.S.money < 1e260 && g.S.cap < 1e260 && g.S.moneyPerSec > 0); assert.ok(g.G.L.deliveries > 53, 'digs ' + g.G.L.deliveries);
  const s = g.game.getSnapshot(), text = JSON.stringify(s), back = decodeSave(encodeSave(s)); assert.ok(!/null,"r"|Infinity|NaN/.test(text)); assert.ok(s.money <= 1e300); const want = lg(s.big.m) + s.big.u; near(lg(back.big.m) + back.big.u, want, 1e-9);
  const h = make(back); near(h.purse(), want, 1e-6, 'purse after reload'); assert.equal(h.S.layer, g.S.layer); near(h.G.L.lgEarned, g.G.L.lgEarned, 1e-9);
  assert.ok(/^x?[\d,]+(\w*|e\d+)$/.test(coin(h.S.money)), coin(h.S.money)); for (const u of UPGRADES) assert.ok(h.S.upgrades[u.id].value && !/NaN|∞|undefined/.test(h.S.upgrades[u.id].value + h.S.upgrades[u.id].next), u.id + h.S.upgrades[u.id].value);
});
test('rebirth past 1e308: essence gets its own unit, the new run starts small', () => {
  const g = make(at(2000, 2300, { tree: { might: 40 } })); near(lg(g.S.essenceGain) + unit.E, lg(0.22) + 0.195 * 2300, 0.01); assert.ok(unit.E > 0); const least = lg(g.S.essenceGain) + unit.E; assert.equal(g.game.actions.prestige(), true); g.run(5); assert.equal(unit.U, 0, 'units of the run are back'); g.run(15); finite(g.S); const want = lg(g.S.essence) + unit.E;
  assert.equal(g.S.runs, 2); assert.ok(want > least - 1e-3 && want < least + 8, `10^${want}, promised 10^${least}`); /* the crew still earns while the volcano erupts */ assert.ok(g.S.layer < 400 && g.purse() < 1500, `layer ${g.S.layer}, 10^${g.purse()}`);
  assert.ok(g.game.actions.buyTree('might', 'max') > 100); near(lgPrice(nodeOf('might'), g.G.tree.might), want, 1); g.run(30); finite(g.S); const s = decodeSave(encodeSave(g.game.getSnapshot())); assert.equal(s.tree.might, g.G.tree.might);
});
test('a saved purse from before the units opens unchanged, even one that stopped at 1e300', () => {
  for (const m of [5, 1e9, 3.3e120, 1e286, 1e300]) { const s = { ...blankSave(), money: m, runEarned: m, layer: 9, bestLayer: 9, life: { earned: m }, seen: true }; delete s.big; const g = make(s); near(g.purse(), lg(m), 1e-9); near(g.G.L.lgEarned, lg(m), 1e-9); }
});
test('time away pays at any size', () => { const s = at(1500, 1700, { t: 1.8e12 - 7200e3 }), g = make(s); g.run(1); assert.ok(g.G.L.lgEarned > 1700.0001, String(g.G.L.lgEarned)); finite(g.S); });
test('names, digits and the road never end', () => {
  assert.equal(suffix(100), 'NNg'); assert.equal(fmtLg(3002.5), fmtLg(3002.5)); assert.equal(fmtLg(4567.1), '1,25e4567'); assert.equal(fmtLg(1234567.8), 'e1,23M'); assert.equal(fmt(1284000), '1,28M'); assert.equal(zeroName(100), '1 googol'); assert.equal(zeroName(303), '1 sentilyon'); assert.equal(zeroName(3003), '1 milinilyon');
  const seen = new Set(); for (let e = 1; e < 5000; e++) { const n = thousandName(e); assert.ok(n && !seen.has(n), n); seen.add(n); }
  for (const l of [2, 99, 1e3, 1e5, 1e9, 1e14]) { assert.ok(longNameLg(l).length < 90); assert.ok(digitsLg(l).text.length < 420); }
  for (let k = 0, z = 0; k < 400; k++) { const n = roadNeed(k); assert.ok(n > z); z = n; assert.equal(roadStepLg(n), k + 1); assert.equal(roadStepLg(n - 0.5), k); }
  near(lgAdd(500, 500), 500 + Math.log10(2), 1e-12); assert.equal(lgAdd(-Infinity, -Infinity), -Infinity); assert.equal(lgAdd(-Infinity, 7), 7);
});

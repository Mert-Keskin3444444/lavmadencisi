// node --test tools/test/sim/ach.test.js : achievements without an end, tasks that grow, old saves
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../../oyun/src/game.js';
import { sanitize, blankSave } from '../../../oyun/src/save.js';
import { FAMILIES, goalOf, gainOf, metal, goalText } from '../../../oyun/src/ach.js';
import { dailyTasks, dailyScale, dailyEssence, dayKey, DAILY_IDS } from '../../../oyun/src/daily.js';
import { stubs, stubUI, mulberry } from './stubs.js';

const DAY = 864e5, T0 = new Date(2026, 11, 31, 12).getTime();
function make(save, o = {}) {
  let t = T0; const st = stubs({ rng: mulberry(3), keep: true }), ui = stubUI(st.log, {}), said = [], g = createGame({ ...st, rng: mulberry(4), headless: true, now: () => t }); g.ui = new Proxy({ ...ui, toast: (x) => said.push(x), banner: (a, b) => said.push(a + ' | ' + b) }, { get: (o, k) => o[k] || (() => {}) });
  if (save) g.load({ ...blankSave(), ...save }); g.start(); const run = (s) => { for (let i = 0; i < s * 20; i++) { st.tick(0.05); g.update(0.05); } };
  return { g, S: g.state, L: g.debug.L, D: g.debug.D, run, said, day: (n) => { t += n * DAY; }, stars: g.state.stars };
}

test('goals grow for ever and are round numbers', () => {
  for (const f of FAMILIES) {
    let last = 0; for (let i = 0; i < 60; i++) { const v = goalOf(f, i); assert.ok(Number.isFinite(v) && v > last, `${f.id} ${i}: ${v} after ${last}`); assert.ok(i < f.ids.length || v / last >= 1.25, `${f.id} ${i}`); last = v; }
    assert.equal(new Set(FAMILIES.map(x => x.id)).size, FAMILIES.length); assert.ok(goalText(f, 1234).length > 5);
  }
  assert.deepEqual([4, 5, 6, 7, 8].map(i => goalOf(FAMILIES.find(f => f.id === 'perfects'), i)), [1000, 2000, 5000, 10000, 20000]);
  assert.deepEqual([metal(0), metal(5), metal(6), metal(35), metal(36)].map(m => [m.n, m.lit]), [[0, 0], [0, 5], [1, 1], [6, 5], [7, 1]]);
});

test('every achievement keeps its own goal inside its family', () => {
  const g = make(), ctx = { L: Object.fromEntries(Object.keys(g.L).map(k => [k, 0])), runs: 0, bestLayer: -1, relics: 0, form: -1, zeros: 0, essence: 0 };
  for (const f of FAMILIES) f.ids.forEach((id, i) => { if (id) { const a = g.S.achievements.find(x => x.id === id); assert.ok(a, id); const n = (a.desc.match(/\d+/) || [])[0]; if (n && !['zero20'].includes(id)) assert.equal(+n, f.goals[i], `${id}: ${a.desc} / ${f.goals[i]}`); } });
  assert.ok(ctx);
});

test('stars follow the counters, give income and are told once', () => {
  const g = make(); g.L.deliveries = 1; g.run(1); const v = g.D.value, p = g.stars.percent; g.said.length = 0;
  g.L.perfects = 199; g.run(1); assert.equal(g.said.filter(x => /yıldız/.test(x)).length, 0, g.said.join());
  g.L.perfects = 200; g.run(1); assert.equal(g.said.filter(x => /3\. yıldız \(\+%1 kazanç\)/.test(x)).length, 1, g.said.join()); g.run(2); assert.equal(g.said.filter(x => /3\. yıldız/.test(x)).length, 1);
  assert.equal(g.stars.percent, p + 3); assert.ok(g.D.value > v, 'income goes up');
  g.L.perfects = 1000; g.run(1); assert.ok(g.said.some(x => /Bronz!/.test(x)), 'five stars: a new metal'); g.L.perfects = 2000; g.run(1); assert.ok(g.said.some(x => /6\. yıldız \(\+%2 kazanç\)/.test(x)), g.said.join());
});

test('an old save keeps every achievement and gets its stars quietly', () => {
  const life = { deliveries: 5200, perfects: 2600, bestStreak: 41, veins: 420, royals: 30, chests: 60, cleanEruptions: 90, dailies: 9, dailyBest: 4, purchases: 900, playTime: 40000, robotFixes: 66, dynamites: 12, frosts: 80, magnets: 30, earned: 1e60, essenceTotal: 5000, wins: 3, bosses: 2 };
  const ach = ['first', 'perfect1', 'perfect50', 'perfect500', 'melt', 'ouch', 'brave', 'robot1', 'robot20', 'daily7'], g = make({ life, ach, layer: 14, bestLayer: 14, runs: 6, tut: 8 });
  assert.ok(!g.said.some(x => /yıldız \(/.test(x)), 'no flood: ' + g.said.join()); g.run(1.2); assert.ok(!g.said.some(x => /yıldız \(/.test(x)), g.said.join());
  for (const id of ach) assert.ok(g.S.achievements.find(a => a.id === id).done, id); assert.ok(g.stars.percent >= g.S.achievements.filter(a => a.done).length);
  assert.equal(g.stars.rows.find(r => r.id === 'dayrow').star, 2, 'a won achievement counts as its star even if the counter is lower');
  const s = sanitize(JSON.parse(JSON.stringify(g.g.getSnapshot()))), h = make(s); assert.equal(h.stars.percent, g.stars.percent, 'same after a reload'); assert.deepEqual(h.stars.rows.map(r => r.star), g.stars.rows.map(r => r.star)); assert.equal(Object.keys(s.life).length <= 40, true);
});

test('a very advanced save: huge counters, finite numbers, still a next goal', () => {
  const life = Object.fromEntries(['deliveries', 'perfects', 'veins', 'royals', 'chests', 'cleanEruptions', 'ults', 'birds', 'bosses', 'purchases', 'playTime', 'autoTime', 'dailies', 'dailyBest', 'wins', 'robotFixes', 'dynamites', 'frosts', 'magnets', 'bestStreak'].map(k => [k, 4e9])); life.earned = 1e299; life.essenceTotal = 1e200;
  const t = Date.now(), g = make({ life, layer: 99, bestLayer: 99, runs: 5e5, tut: 8, up: { ...blankSave().up, scoop: 400, refinery: 400, armor: 900 }, nova: { ...blankSave().nova, n: 40, u: 40, dust: 300, from: 99, best: 99, laws: ['slowmo', 'windy'] } }); g.run(2);
  for (const r of g.stars.rows) { assert.ok(Number.isFinite(r.goal) && r.goal > r.have, r.id); assert.ok(r.star > 1 || ['relics', 'forms'].includes(r.id), r.id); } assert.ok(Number.isFinite(g.stars.percent) && Number.isFinite(g.D.value)); assert.ok(Date.now() - t < 4000);
});

test('daily tasks: same first day as always, then goals grow slowly and never stop', () => {
  assert.deepEqual(dailyTasks('2026-12-31').map(t => t.goal), dailyTasks('2026-12-31', { days: 0 }).map(t => t.goal)); assert.equal(dailyScale(0), 1);
  for (const [a, b] of [[0, 9], [9, 45], [45, 400], [400, 4000]]) assert.ok(dailyScale(b) > dailyScale(a)); assert.ok(dailyScale(400) < 5, 'no task becomes hours of work');
  for (let d = 1; d < 29; d++) for (const set of [0, 1, 5]) { const k = `2027-02-${String(d).padStart(2, '0')}`, t = dailyTasks(k, { days: d * 9, set, used: () => true }); assert.equal(new Set(t.map(x => x.id)).size, 3); for (const x of t) assert.ok(DAILY_IDS.includes(x.id) && Number.isInteger(x.goal) && x.goal >= 1 && x.goal < 1e6); }
  for (let d = 1; d < 29; d++) for (const x of dailyTasks(`2027-02-${String(d).padStart(2, '0')}`)) assert.ok(!['ults', 'magnets', 'dynamites', 'robotFixes'].includes(x.id), 'a new player is only asked for what they know');
  const amount = (n, l) => Math.round(10 ** dailyEssence(n, l)); let last = 0; for (let n = 1; n < 2000; n++) { const e = dailyEssence(n, 6); assert.ok(e >= last); last = e; } assert.deepEqual([1, 2, 3, 6, 7, 10, 13].map(n => amount(n)), [1, 1, 2, 2, 3, 4, 5]);
  assert.equal(amount(1, 6), 10001); assert.equal(amount(100, 3), 134); assert.ok(Math.abs(dailyEssence(4, 5000) - (5000 - 2 + 0.30103)) < 1e-4, 'far beyond the end of a plain number');
});

test('daily tasks: streak, extra sets on the same day, next day, reload', () => {
  const g = make({ life: { deliveries: 50, dailies: 3 }, tut: 8 }); g.run(1); const D = () => g.S.daily, finish = () => { for (const t of D().tasks) g.L[t.id] += t.goal; g.run(1); }; const e0 = g.S.essence;
  assert.equal(D().set, 0); finish(); assert.equal(g.S.essence, e0 + 1); assert.equal(D().set, 1); assert.equal(D().all, true); assert.equal(D().streak, 1); assert.equal(D().done, 0, 'the next set waits'); assert.equal(g.L.dailies, 4);
  finish(); assert.equal(D().set, 2); assert.equal(D().streak, 1, 'extra sets do not lengthen the streak'); assert.equal(g.L.dailies, 4); assert.equal(g.S.essence, e0 + 2);
  const h = make(sanitize(JSON.parse(JSON.stringify(g.g.getSnapshot())))); h.run(1); assert.ok(h.S.daily.set >= 1, 'the day stays done after a reload'); assert.equal(h.S.daily.streak, 1); assert.deepEqual(h.S.daily.tasks.map(t => t.goal), D().tasks.map(t => t.goal));
  g.day(1); g.run(1); assert.equal(D().set, 0); assert.equal(D().streak, 1); finish(); assert.equal(D().streak, 2); g.day(1); g.run(1); finish(); assert.equal(D().streak, 3); assert.equal(D().next[0].day, 4);
  g.day(2); g.run(1); assert.equal(D().streak, 0, 'a missed day ends it'); assert.equal(D().set, 0);
});

test('a day finished in 2.0 goes on with extra tasks after the update', () => {
  const k = dayKey(T0), g = make({ tut: 8, life: { deliveries: 100, dailies: 5, dailyBest: 5 }, daily: { d: k, t: [{ id: 'veins', goal: 4, base: 0, done: true }, { id: 'chests', goal: 2, base: 0, done: true }, { id: 'frosts', goal: 2, base: 0, done: true }], streak: 5, last: k } });
  g.run(1); assert.equal(g.S.daily.set, 1); assert.equal(g.S.daily.streak, 5); assert.equal(g.S.daily.tasks.filter(t => t.done).length, 0); assert.equal(g.L.dailies, 5);
});

test('the new things are told once each, in the right moment, and not to a newcomer', () => {
  const g = make({ life: { deliveries: 5 }, tut: 8 }), tips = []; g.g.ui = new Proxy({}, { get: (o, k) => (k === 'tutorial' ? (x) => tips.push(x) : () => {}) }); g.run(20); assert.ok(!tips.some(x => ['star', 'ring', 'stars'].includes(x)), tips.join());
  g.g.debug.up.crane = 23; g.g.debug.refresh(); g.run(3); assert.equal(g.S.tutCard, 'crane'); assert.ok(tips.includes('star'), tips.join());
  g.run(60); assert.equal(tips.filter(x => x === 'star').length, 1, 'once'); Object.assign(g.g.debug.tree, { might: 60, swift: 60 }); g.g.debug.refresh(); assert.ok(g.S.treeOpen > 1); g.L.perfects = 1e5; g.L.deliveries = 1e5; g.L.veins = 1e4; g.run(80);
  assert.equal(tips.filter(x => x === 'ring').length, 1); assert.equal(tips.filter(x => x === 'stars').length, 1); assert.equal(g.g.getSnapshot().tut, 15); g.run(60); assert.equal(tips.filter(x => ['star', 'ring', 'stars'].includes(x)).length, 3);
  const n = make(), first = []; n.g.ui = new Proxy({}, { get: (o, k) => (k === 'tutorial' ? (x) => first.push(x) : () => {}) }); n.L.deliveries = 0; n.run(20); assert.ok(!first.some(x => ['star', 'ring', 'stars'].includes(x)), first.join());
});

test('beyond the end of a plain number: 10^5000 earned, 10^4000 Magma Essence', () => {
  const g = make({ life: { deliveries: 1e5, lgEarned: 5000, lgEssence: 4000, essenceTotal: 1e300, earned: 1e300, dailies: 60, dailyBest: 40 }, big: { u: 4998, e: 3999, m: 50, r: 50, s: 5 }, layer: 40, bestLayer: 60, runs: 900, tut: 15 }); g.run(1);
  const row = id => g.stars.rows.find(r => r.id === id); assert.equal(row('zeros').have, 5000); assert.ok(row('zeros').goal > 5000 && row('essence').goal > 4000); assert.ok(Number.isFinite(g.stars.percent));
  const before = g.L.lgEssence, e = g.S.essence; g.said.length = 0; for (const t of g.S.daily.tasks) g.L[t.id] += t.goal; g.run(1); assert.equal(g.S.daily.set, 1);
  assert.ok(g.L.lgEssence > before && Math.abs(g.L.lgEssence - before - Math.log10(1.01)) < 0.002, 'one percent of the total on the first day'); assert.ok(g.S.essence > e && Number.isFinite(g.S.essence)); assert.ok(g.said.some(x => /Magma Özü/.test(x) && !/NaN|∞/.test(x)), g.said.join());
  const s = sanitize(JSON.parse(JSON.stringify(g.g.getSnapshot()))), h = make(s); h.run(1); assert.deepEqual(h.stars.rows.map(r => r.star), g.stars.rows.map(r => r.star)); assert.equal(h.S.daily.streak, 1);
});

// node --test tools/test/sim/deep.test.js : everything below layer 100 is made from the number, so it is checked far down
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../../oyun/src/game.js';
import { sanitize, blankSave } from '../../../oyun/src/save.js';
import { layerAt } from '../../../oyun/src/config.js';
import * as A from '../../../oyun/src/atlas.js';
import * as D from '../../../oyun/src/deep.js';
import { relicMult } from '../../../oyun/src/events.js';
import { stubs, stubUI, mulberry } from './stubs.js';

const DT = 1 / 60, clone = o => JSON.parse(JSON.stringify(o));
function make(save) {
  const st = stubs({ rng: mulberry(3), keep: true }), ui = stubUI(st.log, {}), game = createGame({ ...st, rng: mulberry(4), headless: true }); game.ui = ui; st.world.cam = null;
  game.load({ ...blankSave(), seen: true, form: 9, tut: 99, ...save }); game.start(); game.debug.L.deliveries = 1;
  return { game, S: game.state, G: game.debug, st, run: sec => { for (let t = 0; t < sec; t += DT) { st.tick(DT); ui.tick(DT); game.update(DT); } } };
}
const far = [100, 109, 110, 199, 240, 340, 999, 1009, 12345, 99999, 999999];

test('every layer has a name, a goal, rules, a relic and a law, however deep', () => {
  for (let i = 100; i < 30000; i += i < 2000 ? 1 : 37) for (const s of [A.nameAt(i), A.relicAt(i), A.regionOf(i), A.goalOf(i).text, A.lawAt(i).name, A.lawAt(i).text]) assert.ok(s && !/undefined|NaN|null|\|/.test(s), `${i}: ${s}`);
  for (const i of far) { const L = layerAt(i); assert.equal(L.name, A.nameAt(i)); assert.match(L.gem, /^#[0-9a-f]{6}$/); assert.ok(A.goalOf(i).n > 0); assert.ok(A.rulesAt(i).every(r => A.RULES[r]), String(i)); }
});
test('names and relics do not repeat within the first ten thousand layers', () => {
  const n = new Set(), r = new Set(), z = new Set(); for (let i = 100; i < 10000; i++) { n.add(A.nameAt(i)); if (i % 10 !== 9) r.add(A.relicAt(i)); if (i % 10 === 0) z.add(A.regionOf(i)); }
  assert.equal(n.size, 9900); assert.equal(r.size, 8910); assert.equal(z.size, 990);
});
test('regions that follow each other, or lie a hundred layers apart, look different', () => {
  for (let k = 0; k < 3000; k++) for (const d of [1, 2, 10]) { const a = D.zoneAt(k), b = D.zoneAt(k + d); const same = ['a', 'skin', 'sky', 'lake', 'wind', 'wonder', 'base', 'name'].filter(q => String(a[q]) === String(b[q])); assert.ok(a.name[0] !== b.name[0] && same.length <= 2, `${k}+${d}: ${same}`); }
});
test('a guardian comes back with one star and one attack more', () => {
  for (let i = 109; i < 40000; i += 10) { const B = A.bossAt(i), P = i > 199 ? A.bossAt(i - 100) : null; assert.equal(B.star, Math.floor(i / 100)); assert.ok(B.id >= 0 && B.id < 10 && B.moves.length > A.BOSSES[B.id].moves.length); assert.equal(new Set(B.moves).size, B.moves.length, `${i} ${B.moves}`); if (P) assert.notEqual(P.name, B.name); }
});
test('the museum below layer 100 survives a save and drops what cannot be true', () => {
  const set = new Set([3, 100, 101, 109, 250, 341]), s = sanitize(clone({ ...blankSave(), layer: 341, bestLayer: 341, relics: [3], deep: D.packDeep(set) }));
  assert.deepEqual(D.readDeep(s.deep), [100, 101, 109, 250, 341]); assert.deepEqual(D.readDeep(sanitize(clone({ ...blankSave(), layer: 200, bestLayer: 200, deep: D.packDeep(set) })).deep), [100, 101, 109]);
  assert.equal(sanitize(clone({ ...blankSave(), deep: 42 })).deep, ''); assert.equal(sanitize(clone({ ...blankSave(), bestLayer: 400, deep: '!!??zz' })).deep.replace(/0/g, ''), '');
  const old = clone(blankSave()); delete old.deep; assert.equal(sanitize(old).deep, '');
});
test('a layer below 100 gives its relic, pays for it, and the save keeps it', () => {
  const g = make({ layer: 109, bestLayer: 109, remaining: 0.41, up: { scoop: 400, crane: 20, armor: 900, robots: 0, belt: 0, refinery: 5 } }), before = g.G.ev.mult();
  g.run(6); assert.ok(g.S.boss, 'the guardian is awake'); assert.equal(g.S.boss.star, 1); g.G.ev.onStorm(100); g.run(3.4);
  assert.ok(g.S.goal.done); assert.ok(g.G.ev.mult() > before); const s = clone(g.game.getSnapshot()); assert.deepEqual(D.readDeep(s.deep), [109]); assert.deepEqual(s.relics, []); const h = make(s); assert.ok(h.G.ev.relics.has(109)); assert.equal(h.S.goal.done, true);
});
test('the law of a region changes the numbers and ends with it', () => {
  const g = make({ layer: 100, bestLayer: 130, up: { scoop: 300, crane: 20, armor: 900, robots: 0, belt: 0, refinery: 5 } }); g.run(1); assert.equal(g.S.law.name, A.lawAt(100).name);
  const h = make({ layer: 50, bestLayer: 130, up: { scoop: 300, crane: 20, armor: 900, robots: 0, belt: 0, refinery: 5 } }); h.run(1); assert.equal(h.S.law, null);
});
test('ten relics of a region count as a set, and any number of them stays a number', () => {
  assert.equal(relicMult(new Set(Array.from({ length: 10 }, (_, k) => 200 + k))).toFixed(4), (1.2 * 1.15).toFixed(4)); const all = new Set(); for (let i = 0; i < 100000; i++) all.add(i); assert.ok(Number.isFinite(relicMult(all)));
});
test('the way back stops at a guardian that still stands near the record, by hand only, and never takes hours', () => {
  const go = (gone, auto, best) => { const from = 156; const set = new Set(); for (let i = 100; i < 2400; i++) if (!gone.includes(i)) set.add(i); const g = make({ layer: from, bestLayer: best, runs: 1, relics: [...Array(100).keys()], deep: D.packDeep(set), settings: { ...blankSave().settings, auto }, up: { scoop: 1500, crane: 20, armor: 2600, robots: 0, belt: 0, refinery: 5 } }); g.run(auto ? 12 : 1); return g.S.layer === from ? g.S.drop : g.S.layer - from; };
  const far = go([], false, 2400); assert.ok(far > 20, 'falls far: ' + far); assert.equal(go([157, 159], false, 2400), far, 'a long way back is not held up'); const free = go([], false, 235); assert.ok(free > 3, 'far enough to matter: ' + free); const near = go([157, 159], false, 235); assert.equal(near, 3, 'a missing treasure does not stop it, a guardian does'); assert.equal(go([157, 159], true, 235), free);
});

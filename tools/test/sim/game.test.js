// node --test tools/test/sim/game.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, TUNE, fmt } from '../../../oyun/src/game.js';
import { offered, skyOf } from '../../../oyun/src/evren.js';
import { LAYERS, POS, UPGRADES, TREE, SFX, STAR, layerAt, lgPrice, lgSum, levelsFor, lgMass, pace, leap, PACE, NOVA, novaNeed, novaDust, novaQuick, LAW, lawsFit, lawFx as W } from '../../../oyun/src/config.js';
import { LAWS, universeName } from '../../../oyun/src/adlar.js';
import { nodeOf, ringIds, treeFx } from '../../../oyun/src/magma.js';
import { unit } from '../../../oyun/src/numbers.js';
import { MASTERY, reachOf, payOf, gainText, addText } from '../../../oyun/src/ustalik.js';
import { ULT } from '../../../oyun/src/power.js';
import { FIRST, MADE, GOOD, BAD, isRule, ruleOf, ruleFx, drawRules, boostOf, BOOST_IDS } from '../../../oyun/src/kurallar.js';
import { sanitize, blankSave, SAVE_KEY } from '../../../oyun/src/save.js';
import { stubs, stubUI, mulberry } from './stubs.js';
import { realField } from './realfield.js';

const DT = 1 / 60;
function make(o = {}) {
  const st = stubs({ rng: mulberry(o.seed || 3), keep: true, ...o }), ui = stubUI(st.log, o.ui || {});
  const game = createGame({ ...st, rng: mulberry((o.seed || 3) + 1), headless: true, ...(o.game || {}) }); game.ui = ui;
  const run = (sec, fn, dt = DT) => { for (let t = 0; t < sec; t += dt) { st.tick(dt); ui.tick(dt); fn && fn(t); game.update(dt); } };
  if (o.save) game.load({ ...blankSave(), ...o.save });
  if (!o.noStart) game.start();
  const P = game.pointer, S = game.state, G = game.debug;
  if (!o.fresh && !G.L.deliveries) G.L.deliveries = 1; // past the very first load, where nothing can go wrong yet
  const until = (cond, max = 20, fn) => { for (let t = 0; t < max; t += DT) { st.tick(DT); ui.tick(DT); fn && fn(t); game.update(DT); if (cond()) return true; } return false; };
  const goTo = (x, z) => { P.x = x; P.z = z; P.down = false; return until(() => Math.hypot(G.scoop.x - x, G.scoop.z - z) < 0.25, 10); };
  const digTo = (f, x = POS.field.cx, z = POS.field.cz) => { goTo(x, z); P.down = true; const ok = until(() => S.fill >= f || S.stunned, 8); P.down = false; run(DT); return ok; };
  const unload = () => { goTo(POS.hopper.x, POS.hopper.z); const ok = until(() => S.load === 0, 5); return ok; };
  const calm = () => { G.vein.on = false; G.vein.t = 1e9; };
  return { st, ui, game, run, until, goTo, digTo, unload, calm, P, S, G, log: st.log };
}
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} ~ ${b}`);
const finite = (o, path = 's') => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); } };
const rich = (extra = {}) => ({ money: 1e9, up: { scoop: 30, crane: 20, armor: 20, robots: 0, belt: 0, refinery: 5 }, ...extra });

test('money: gems arrive over time and add up exactly', () => {
  const g = make(); g.calm(); g.digTo(0.7); const units = g.S.load; assert.ok(units > 0);
  near(units, (1 - g.st.field.remaining) * LAYERS[0].mass, 1e-6, 'dug volume equals the load');
  const expect = Math.round(units * LAYERS[0].value * g.G.D.value);
  g.unload(); assert.ok(g.S.money < expect, 'not paid at once'); assert.equal(g.S.money + g.G.pending(), expect);
  g.run(3); assert.equal(g.S.money, expect); assert.equal(g.G.pending(), 0);
});

test('money: exact even when fx never reports arrivals, and total = money + spent', () => {
  const g = make({ dropStreams: true }); g.calm(); g.digTo(0.7); const e = Math.round(g.S.load * g.G.D.value); g.unload(); g.run(8); assert.equal(g.S.money, e);
  const h = make({ save: rich({ up: { scoop: 8, crane: 4, armor: 3, robots: 4, belt: 3, refinery: 3 }, money: 0 }) });
  for (let i = 0; i < 25; i++) { h.digTo(0.95); h.unload(); h.game.actions.buy(UPGRADES[i % 6].id); }
  h.P.down = false; h.run(6);
  near(h.G.L.earned, h.S.money + h.G.spent, 1e-6); near(h.G.L.earned, Object.values(h.G.by).reduce((a, b) => a + b, 0), 1e-6);
  assert.ok(h.G.by.robot > 0);
});

test('overheat melts the load, stuns, breaks the combo', () => {
  const g = make(); g.calm(); g.digTo(0.95); g.unload(); assert.equal(g.S.combo, 1);
  g.goTo(POS.field.cx, POS.field.cz); g.P.down = true; assert.ok(g.until(() => g.S.stunned, 10));
  assert.equal(g.S.load, 0); assert.equal(g.S.combo, 0); assert.equal(g.log.count['sfx.overheat'], 1);
  g.P.down = false; let t = 0; g.until(() => { t += DT; return !g.S.stunned; }, 5); near(t, TUNE.stun, 0.06);
  assert.ok(g.S.heat < 0.5); assert.ok(g.digTo(0.5) && g.S.load > 0, 'usable again');
});

test('perfect window is 92..100 percent', () => {
  for (const [f, want] of [[0.86, false], [0.925, true], [0.985, true]]) { const g = make(); g.calm(); g.digTo(f); assert.equal(g.S.perfect, want, `fill ${g.S.fill}`); }
  const g = make(); g.calm(); g.goTo(POS.field.cx, POS.field.cz); g.P.down = true; g.until(() => g.S.fill > 1.02, 6); g.P.down = false; g.run(0.05); assert.equal(g.S.perfect, false); assert.equal(g.S.load, g.S.cap);
  const a = make(); a.calm(); a.digTo(0.95); const plain = a.S.load * a.G.D.value * (1 + TUNE.comboStep); a.unload(); a.run(3); assert.equal(a.S.money, Math.round(plain * (1 + TUNE.perfect)));
  // a person needs a window they can hit
  const w = make(); w.calm(); w.goTo(POS.field.cx, POS.field.cz); w.P.down = true; let t = 0; w.until(() => { if (w.S.fill >= 0.92 && w.S.fill < 1) t += DT; return w.S.fill >= 1; }, 6); assert.ok(t >= 0.13, `window ${t}`);
});

test('combo grows with full loads, survives partial ones, times out', () => {
  const g = make(); g.calm(); g.digTo(0.95); g.unload(); g.digTo(0.95); g.unload(); assert.equal(g.S.combo, 2);
  g.digTo(0.4); g.unload(); assert.equal(g.S.combo, 2); g.run(TUNE.comboTime + 0.5); assert.equal(g.S.combo, 0); assert.equal(g.S.comboMult, 1);
});

test('vein pays five times for its share', () => {
  const g = make(); g.goTo(POS.field.cx, POS.field.cz); Object.assign(g.G.vein, { on: true, x: POS.field.cx, z: POS.field.cz, y: 3, r: 1.25, t: 99, budget: 3, royal: false });
  g.digTo(0.7); near(g.G.bonus, 3 * (TUNE.veinMult - 1), 1e-6); assert.equal(g.G.vein.on, false); assert.equal(g.G.L.veins, 1);
});

test('eruption: clean survival pays a chest, a hit does not', () => {
  const g = make({ save: { anger: 0.94 } }); g.calm(); g.digTo(0.95); g.unload(); assert.ok(g.until(() => g.S.erupting, 30)); assert.equal(g.S.anger, 1);
  g.run(16, () => { let h = g.G.hazards.find(q => q.on && Math.hypot(q.x - g.G.scoop.x, q.z - g.G.scoop.z) < 3.2); if (h) { g.P.x = h.x > 0 ? h.x - 5 : h.x + 5; g.P.z = 0; } });
  assert.equal(g.G.L.hits, 0); assert.equal(g.G.L.cleanEruptions, 1); assert.ok(g.G.by.bonus > 0); assert.equal(g.S.erupting, false); assert.ok(g.S.anger < 0.1); assert.ok(g.log.count['fx.bomb'] >= LAYERS[0].bombs - 1);
  const b = make({ save: { anger: 0.94 }, seed: 9 }); b.calm(); b.until(() => b.S.erupting, 30); b.digTo(0.8);
  b.until(() => b.G.L.hits > 0, 14, () => { const h = b.G.hazards.find(q => q.on); if (h) { b.P.x = h.x; b.P.z = h.z; } });
  assert.ok(b.G.L.hits > 0); b.run(16); assert.equal(b.G.L.cleanEruptions, 0); assert.ok(!b.G.by.bonus);
});

test('robots mine alone, fall to bombs, get up on click or after 25 s', () => {
  const g = make({ save: rich({ money: 0, up: { robots: 3, belt: 4 } }) }); g.P.x = 9; g.run(30); assert.ok(g.G.by.robot > 0); assert.ok(g.st.field.remaining < 1);
  const r = g.G.robots[0]; r.down = true; r.downT = 25; assert.equal(g.game.actions.clickAt(r.x + 0.4, r.z), true); assert.equal(r.down, false); assert.equal(g.game.actions.clickAt(-9, -7), false);
  r.down = true; r.downT = 25; g.run(25.2); assert.equal(r.down, false);
});

test('skills: frost, magnet, dynamite', () => {
  const lock = make(); assert.equal(lock.game.actions.skill('dynamite'), false); assert.equal(lock.game.actions.skill('nope'), false);
  const g = make({ save: rich({ layer: 2, bestLayer: 2, money: 0 }) }); g.calm(); g.run(0.1);
  assert.equal(g.game.actions.skill('frost'), true); assert.equal(g.game.actions.skill('frost'), false); g.goTo(POS.field.cx, POS.field.cz); g.P.down = true; g.run(3); assert.equal(g.S.heat, 0); assert.ok(g.S.frost > 0.9); g.P.down = false; g.run(5); assert.ok(g.S.frost < 0.1);
  g.unload(); g.goTo(POS.field.cx, POS.field.cz); g.game.actions.skill('magnet'); g.run(3); near(g.S.fill, 0.97, 0.01); assert.equal(g.S.perfect, true); g.unload(); g.run(4);
  const m = g.S.money, r = g.st.field.remaining; g.G.vein.on = false; assert.equal(g.game.actions.skill('dynamite'), true); g.run(0.95); const dug = (r - g.st.field.remaining) * LAYERS[2].mass; g.run(5);
  assert.ok(dug > g.S.cap); near(g.S.money - m, dug * LAYERS[2].value * g.G.D.value * TUNE.dynShare, 1.01);
  g.run(60); assert.ok(g.S.skills.frost.cd === 0);
});

test('armour gate never traps the player', () => {
  const g = make({ save: { remaining: 0.026, up: { scoop: 10, armor: 0 } } }); g.calm();
  assert.ok(g.until(() => g.S.phase === 'done', 60), 'crumbs collect themselves');
  assert.equal(g.S.phase, 'done'); assert.ok(!g.log.done, 'the reward is seen first'); g.run(TUNE.doneWait + 0.1); assert.equal(g.log.done.canDescend, false); assert.equal(g.log.done.armorNeed, LAYERS[1].armor);
  g.run(2); assert.equal(g.S.phase, 'play'); assert.ok(g.st.field.remaining > 0.4, 'mound refilled'); assert.equal(g.game.actions.nextLayer(), false); assert.equal(g.S.armorNeed, LAYERS[1].armor);
  const m = g.S.money; g.digTo(0.9); g.unload(); g.run(3); assert.ok(g.S.money > m, 'can still earn');
  const s = g.game.getSnapshot(); s.money = 1e5; g.game.load(s); g.S.phase = 'play'; g.game.actions.buy('armor', LAYERS[1].armor);
  if (g.S.phase === 'play') g.game.actions.nextLayer(); g.run(6); assert.equal(g.S.layer, 1); assert.equal(g.S.phase, 'play'); near(g.st.field.remaining, 1, 0.05);
});

test('full flow through all five layers to the win, then prestige', () => {
  let win = 0; const g = make({ save: rich({ money: 1e15, up: { scoop: 58, crane: 30, armor: 20, robots: 6, belt: 20, refinery: 20 } }), ui: { onWin: () => { win++; } } });
  const seen = new Set();
  for (let i = 0; i < 2500 && !win; i++) { if (g.S.phase === 'play') { seen.add(g.S.layer); const p = g.st.field.topPoint(); g.digTo(0.95, p.x, p.z); if (g.S.load) g.unload(); } else g.run(0.5); finite(g.S); }
  assert.equal(win, 1); assert.deepEqual([...seen], [0, 1, 2, 3, 4]); assert.ok(g.S.won && g.S.canPrestige && g.S.essenceGain > 0);
  g.run(3); assert.equal(g.S.phase, 'play'); assert.ok(g.st.field.remaining > 0.3);
  const gain = g.S.essenceGain; g.game.actions.buyTree('might'); assert.equal(g.game.actions.prestige(), true); g.run(8);
  assert.ok(g.S.essence >= gain); assert.equal(g.S.runs, 1); assert.equal(g.S.phase, 'play'); assert.equal(g.S.layer, 0); assert.ok(FIRST.includes(g.S.mutator)); assert.ok(g.S.money < 1e4); assert.equal(g.S.won, false);
  for (const u of UPGRADES) assert.equal(g.S.upgrades[u.id].level, 0);
  assert.ok(g.S.achievements.find(a => a.id === 'win').done); assert.ok(g.S.skills.dynamite.unlocked, 'skills stay');
});

test('prestige keeps the tree, needs layer 3, works when the cinematic never calls back', () => {
  const no = make({ save: { layer: 1 } }); assert.equal(no.game.actions.prestige(), false);
  const g = make({ autoCine: false, save: rich({ layer: 2, runEarned: 1e9, essence: 5, tree: { might: 2, crew: 1 } }) }); assert.equal(g.game.actions.prestige(), true); g.run(9);
  assert.equal(g.S.phase, 'play'); assert.equal(g.S.runs, 1); assert.equal(g.S.tree.might.level, 2); assert.equal(g.G.robots.length, 1); assert.ok(g.S.essence > 5);
});

test('mutator choice survives a reload', () => {
  const g = make({ save: { runs: 1, pendingMut: ['rush', 'glass', 'storm'] }, ui: { pick: l => l[1].id } }); assert.equal(g.S.phase, 'cinematic'); g.run(2); assert.equal(g.S.mutator, 'glass'); assert.equal(g.S.phase, 'play');
});

test('save and load round trip loses nothing', () => {
  const g = make({ save: rich({ money: 0, up: { scoop: 9, crane: 3, armor: 4, robots: 3, belt: 2, refinery: 4 }, layer: 1, tree: { might: 3 }, essence: 7 }) }); g.digTo(0.95); g.unload(); g.digTo(0.6);
  const s = JSON.parse(JSON.stringify(g.game.getSnapshot())); assert.ok(s.money > g.S.money, 'load and flying gems counted');
  const h = make({ save: s }); assert.equal(h.S.money, s.money); near(h.st.field.remaining, s.remaining, 1e-9); assert.equal(h.S.upgrades.scoop.level, 9); assert.equal(h.S.essence, 7); assert.equal(h.S.layer, 1); assert.equal(h.S.cap, g.S.cap);
  const again = h.game.getSnapshot(); for (const k of ['money', 'up', 'tree', 'layer', 'remaining', 'ach', 'settings', 'runEarned']) assert.deepEqual(again[k], s[k], k);
});

test('corrupt saves never break the game', () => {
  for (const bad of [null, '', '{', '[]', 'null', '42', { v: 99 }, { v: 'x' }]) assert.equal(sanitize(bad), null);
  const s = sanitize({ v: 1, money: NaN, essence: -4, layer: 77, remaining: 'x', up: { scoop: 1e9, crane: null, armor: '7' }, tree: 5, mutator: 'hack', pendingMut: [1, 'rush', 'rush'], ach: [1, 'win'], settings: { music: 9, quality: 'x' }, life: { hits: Infinity }, anger: 5, cd: { frost: 1e9 } });
  finite(s); assert.equal(s.layer, 77); assert.ok(s.up.scoop <= 1e9); assert.equal(s.mutator, null); assert.deepEqual(s.pendingMut, ['rush']);
  const g = make({ save: s }); g.run(3); finite(g.S);
  for (const txt of ['{broken', '{"v":1,"money":null}', '\u0000']) {
    const mem = { [SAVE_KEY]: txt }; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
    const h = make({ game: { headless: false, persist: true } }); h.run(1); finite(h.S); h.game.save(); assert.ok(sanitize(mem[SAVE_KEY])); delete globalThis.localStorage;
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  const b = make({ game: { headless: false, persist: true } }); b.run(1); b.game.actions.resetSave(); finite(b.S); delete globalThis.localStorage;
});

test('offline income: robots only, 40 percent, capped at 8 hours', () => {
  const pay = (hours, robots) => { let t = 1e12; const mk = { now: () => t }; const s = { ...blankSave(), t: 1e12 - hours * 3600e3, up: { robots, belt: 5 }, money: 0 }; const g = make({ noStart: true, game: mk }); g.game.load(s); g.game.start(); return [g.S.money, g]; };
  assert.equal(pay(5, 0)[0], 0); assert.equal(pay(0.01, 3)[0], 0);
  const [a, g] = pay(8, 3), [b] = pay(500, 3), [c] = pay(4, 3); assert.equal(a, b); near(c, a / 2, 1); near(a, g.G.robotRate() * 0.4 * 8 * 3600, 2); assert.equal(g.log.offline, a);
  assert.equal(pay(-50, 3)[0], 0, 'clock moved back');
});

test('hostile timing and input: huge dt, NaN pointer, pause, zero dt', () => {
  const g = make({ save: rich({ layer: 3, up: { scoop: 20, crane: 10, armor: 12, robots: 8, belt: 6 } }) });
  for (let i = 0; i < 400; i++) { const dt = [0, 0.016, 0.05, 0.4, 5, 1e9, NaN, -3, Infinity][i % 9]; g.P.x = i % 13 === 0 ? NaN : Math.sin(i) * 40; g.P.z = i % 17 === 0 ? undefined : Math.cos(i) * 40; g.P.down = i % 7 < 3; g.st.tick(0.05); g.ui.tick(0.05); g.game.update(dt); finite(g.S); finite(g.G.scoop); assert.ok(g.G.scoop.x >= POS.reach.minX - 0.01 && g.G.scoop.x <= POS.reach.maxX + 0.01); }
  g.game.actions.pause(true); const m = JSON.stringify([g.S.money, g.S.anger]); g.game.update(1); assert.equal(JSON.stringify([g.S.money, g.S.anger]), m); g.game.actions.pause(false);
  assert.equal(g.game.actions.buy('nope'), 0); assert.equal(g.game.actions.buy('scoop', NaN) >= 0, true); assert.ok(!g.game.actions.buyTree('nope'));
});

test('buying: single, many, max; robots never exceed 14', () => {
  const g = make({ save: { money: 1000 } }); assert.equal(g.game.actions.buy('scoop'), 1); assert.equal(g.game.actions.buy('scoop', 3), 3); const n = g.game.actions.buy('scoop', 'max'); assert.ok(n > 0); assert.ok(g.S.money >= 0 && g.S.money < g.S.upgrades.scoop.cost);
  const h = make({ save: { money: 1e40, tree: { crew: 5 } } }); h.game.actions.buy('robots', 'max'); assert.equal(h.G.robots.length, 14); assert.equal(h.S.upgrades.robots.can, false); for (const u of UPGRADES) h.game.actions.buy(u.id, 'max'); h.run(2); finite(h.S);
});

test('text, sounds and per frame calls follow the contract', () => {
  const g = make({ save: rich({ layer: 2, bestLayer: 2 }) }); g.digTo(0.95); g.unload(); g.run(3);
  for (const k of Object.keys(g.log.count)) if (k.startsWith('sfx.')) assert.ok(SFX.includes(k.slice(4)), k);
  for (const u of Object.values(g.S.upgrades)) for (const k of ['value', 'next', 'unit', 'note']) assert.equal(typeof u[k], 'string');
  assert.equal(g.S.achievements.length >= 24, true); assert.equal(fmt(1280000), '1,28M'); assert.equal(fmt(999.6), '999'); assert.equal(fmt(18400), '18,4K'); assert.equal(fmt(0), '0'); assert.equal(fmt(12), '12');
  assert.equal(new Set(TREE.map(t => t.id)).size, TREE.length);
});

test('tutorial walks through every step', () => {
  const steps = []; const g = make(); const u = g.ui; g.game.ui = new Proxy(u, { get: (t, k) => (k === 'tutorial' ? s => steps.push(s) : t[k]) });
  g.run(0.2); g.goTo(-6, 0); g.goTo(POS.field.cx, POS.field.cz); g.digTo(0.95); g.run(0.1); g.unload(); g.run(8); g.digTo(0.95); g.unload(); g.run(2); g.game.actions.buy('scoop'); g.until(() => g.S.erupting, 130, () => { g.P.x = 9; });
  g.run(16); for (const s of ['move', 'dig', 'release', 'unload', 'heat', 'upgrade', 'anger']) assert.ok(steps.includes(s), s + ' in ' + steps); assert.equal(steps.at(-1), null);
});

test('plays on the shipped sand simulation', () => {
  const g = make({ field: realField(2) }); g.calm(); let units = 0;
  for (let i = 0; i < 4; i++) { const p = g.st.field.topPoint(); g.digTo(0.95, p.x, p.z); assert.ok(g.S.load > g.S.cap * 0.9, `load ${i}`); units += g.S.load; g.unload(); }
  near((1 - g.st.field.remaining) * LAYERS[0].mass, units, 1e-6); g.run(3); finite(g.S);
});

test('one finger is enough: press far away travels first, press on the hopper unloads', () => {
  const g = make(); g.calm(); g.goTo(POS.hopper.x, POS.hopper.z); g.P.x = POS.field.cx; g.P.z = POS.field.cz; g.P.down = true;
  let low = 9; g.until(() => { if (Math.hypot(g.G.scoop.x - g.P.x, g.G.scoop.z - g.P.z) > 2) low = Math.min(low, g.G.scoop.y); return g.S.fill >= 0.95; }, 8); assert.ok(low > 4, 'travels raised');
  g.P.x = POS.hopper.x; g.P.z = POS.hopper.z; assert.ok(g.until(() => g.G.L.deliveries === 1, 5), 'dragged to the hopper without letting go'); assert.equal(g.G.L.perfects, 1); g.run(1); assert.equal(g.S.heat < 0.5, true);
});

test('a release a blink too late still counts, later it does not', () => {
  for (const [f, want] of [[1.012, true], [1.04, false]]) { const g = make(); g.calm(); g.goTo(POS.field.cx, POS.field.cz); g.P.down = true; g.until(() => g.S.fill >= f, 6); g.P.down = false; g.run(DT); assert.equal(g.S.perfect, want, `fill ${f}`); }
});

test('lesson goes back to digging when the load melts, and restarts after a reset', () => {
  const steps = [], g = make(), u = g.ui; g.calm(); g.game.ui = new Proxy(u, { get: (t, k) => (k === 'tutorial' ? s => steps.push(s) : t[k]) });
  g.goTo(-6, 0); g.goTo(POS.field.cx, POS.field.cz); g.P.down = true; g.until(() => g.S.stunned, 8); g.P.down = false; g.run(8); assert.equal(steps.at(-1), 'dig');
  g.digTo(0.95); g.run(0.1); assert.equal(steps.at(-1), 'unload'); g.unload(); g.run(1); assert.equal(steps.at(-1), 'heat');
  g.game.actions.resetSave(); g.run(0.05); assert.equal(steps.at(-1), 'move');
});

test('menu time is no absence, a sleeping computer is; settings on the title do not eat offline income', () => {
  let t = 1e12; const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  try {
    const opt = { headless: false, persist: true, now: () => t }; mem[SAVE_KEY] = JSON.stringify({ ...blankSave(), t: t - 7200e3, up: { robots: 3 } });
    const a = make({ noStart: true, game: opt }); a.game.actions.setSetting('music', 0.2); assert.equal(sanitize(mem[SAVE_KEY]).t, t - 7200e3);
    const g = make({ game: opt }); assert.ok(g.log.offline > 0, 'paid after the restart'); g.log.offline = 0;
    for (let i = 0; i < 200; i++) { t += 1000; g.game.hold(); } g.run(0.1); assert.equal(g.log.offline, 0);
    t += 3600e3; g.game.hold(); g.run(0.1); assert.ok(g.log.offline > 0);
  } finally { delete globalThis.localStorage; }
});

test('closing the game during the opening scene keeps the offline income', () => {
  let t = 1e12; const world = new Proxy(stubs().world, { get: (w, k) => (k === 'cam' ? { play() {} } : w[k]) }), opt = { world, now: () => t }, s = { ...blankSave(), t: t - 4 * 3600e3, bestLayer: 3, up: { robots: 3, belt: 5 } };
  const a = make({ noStart: true, game: opt }); a.game.load(s); a.game.start(); a.run(2); assert.equal(a.S.phase, 'cinematic'); assert.ok(!a.log.offline); const left = a.game.getSnapshot();
  t += 5000; const b = make({ noStart: true, game: opt }); b.game.load(left); b.game.start(); b.run(12); assert.ok(b.log.offline > 0, 'paid at the next start'); assert.ok(b.game.getSnapshot().t === t, 'and only once');
});

test('staying on a cleared layer refills it, and the way down stays open', () => {
  const g = make({ save: { remaining: 0.001, cleared: true, up: { scoop: 9, armor: 3 } }, noStart: true, fresh: true }); g.calm(); let stay; g.game.ui = new Proxy(g.ui, { get: (t, k) => (k === 'showLayerDone' ? (i, next, s) => { stay = s; } : t[k]) });
  g.game.start(); assert.equal(g.S.phase, 'done'); stay(); assert.equal(g.S.phase, 'play'); assert.ok(g.st.field.remaining > 0.4); g.digTo(0.95); g.unload(); assert.ok(g.G.L.deliveries === 1);
  assert.equal(g.game.actions.nextLayer(), true); g.run(6); assert.equal(g.S.layer, 1);
});

test('the scoop is told when it stands in a circle', () => {
  const g = make({ save: { anger: 0.94 } }); g.calm(); g.until(() => g.S.erupting, 30); let told = 0;
  g.until(() => g.G.L.hits > 0, 14, () => { const h = g.G.hazards.find(q => q.on); if (h) { g.P.x = h.x; g.P.z = h.z; } if (g.S.danger) told += DT; }); assert.ok(g.G.L.hits > 0 && told > 0.5, `warned ${told}`); g.game.actions.skill('frost'); g.run(0.1); assert.equal(g.S.danger, false);
});
test('a guardian that falls leaves its relic, scene or not', () => {
  for (const film of [false, true]) {
    const g = make({ save: rich({ layer: 9, bestLayer: 9, remaining: 0.41, seen: true, form: 5, up: { scoop: 30, crane: 20, armor: 90, robots: 0, belt: 0, refinery: 5 } }) }); g.st.world.cam = film ? { play() {}, storm() {}, punch() {} } : null;
    g.run(6); assert.ok(g.S.boss, 'the guardian is awake'); g.G.ev.onStorm(100); g.run(film ? 4 : 3.2);
    assert.equal(g.G.L.bosses, 1); assert.equal(g.S.phase, 'play'); assert.equal(g.S.goal.done, true); assert.equal(g.game.getSnapshot().relics.length, 1);
  }
});

test('no upgrade has a last level, and its price always fits', () => {
  for (const u of [...UPGRADES, ...ringIds(0).map(nodeOf), ...ringIds(9).map(nodeOf)]) {
    assert.equal(u.max, undefined, u.id); let last = -Infinity;
    for (const l of [0, 1, 49, 50, 1000, 1e6]) { const p = lgPrice(u, l); assert.ok(Number.isFinite(p) && p > last, `${u.id} ${l}`); last = p; const n = levelsFor(u, l, p + 7); assert.ok(n >= 1 && lgSum(u, l, n) <= p + 7 + 1e-9 && lgSum(u, l, n + 1) > p + 7 - 1e-9, `${u.id} ${l} buys ${n}`); }
  }
  let less = treeFx({ might: 10 }); for (const l of [100, 1e4, 1e7]) { const more = treeFx({ might: l, 'r3.0': l, 'r5.2': l }); for (const k in more) assert.ok(Number.isFinite(more[k]), k); assert.ok(more.might > less.might); less = more; }
});

test('a new layer takes minutes at any depth, however weak or strong', () => {
  for (const i of [10, 60, 400, 20000, 9e5]) for (const need of [-1e4, -30, 0, 2.7, 9, 1e4]) for (const deep of [0, 5, 15, 60]) { const s = pace(need, i, i, i - deep); assert.ok(s >= 250 && s <= PACE.par * PACE.high, `${i} ${need} ${deep}: ${s}`); }
  assert.ok(pace(0, 40, 40, 40) < 0.7 * pace(0, 40, 40, 15), 'an eruption lets the pressure out');
  // the whole way back, from the top to the record, is a matter of minutes too
  for (const best of [30, 300, 3000, 1e5]) { let i = 0, sec = 0; while (i < best) { sec += pace(1, i, best, best) + 5; i += Math.min(best - i, leap(1, i, best)); } assert.ok(sec < 5400, `${best}: ${sec / 60} min`); }
});

test('an eruption lets the pressure out, and known layers are passed several at once', () => {
  const g = make({ save: { layer: 60, bestLayer: 60, vent: 40, runs: 3, seen: true, form: 9, tut: 99, remaining: 0.9, tree: { might: 400 }, up: { scoop: 300, crane: 200, armor: 400, robots: 90, belt: 250, refinery: 250 }, money: 1e60, runEarned: 1e60 } });
  assert.equal(g.S.pressure, 20); assert.equal(g.S.drop, 1); const again = sanitize(g.game.getSnapshot()); assert.equal(again.vent, 40);
  assert.equal(g.game.actions.prestige(), true); g.run(12, () => {}); assert.equal(g.S.layer, 0); assert.equal(g.S.vent, 60); assert.equal(g.S.pressure, 0);
  for (let i = 0; i < 100; i++) g.G.ev.relics.add(i); g.S.cleared = true; g.S.phase = 'play'; g.S.money = 1e6; g.game.actions.buy('scoop'); assert.ok(g.S.drop > 1, `falls ${g.S.drop}`); const n = g.S.drop;
  assert.equal(g.game.actions.nextLayer(), true); g.run(6); assert.equal(g.S.layer, n); assert.ok(g.S.upgrades.armor.level >= layerAt(n).armor, 'known ground needs no armour');
  const old = blankSave(); delete old.vent; assert.equal(sanitize({ ...old, bestLayer: 77 }).vent, 77, 'a save from before the pressure starts without any');
});

test('prices follow the unit of the purse', () => {
  const g = make({ save: { layer: 55, bestLayer: 60, vent: 60, runs: 5, seen: true, form: 9, tut: 99, up: { scoop: 1017, crane: 680, armor: 805, robots: 248, belt: 845, refinery: 849, storm: 391, vein: 383, focus: 340, luck: 305 }, money: 1e300, runEarned: 1e300, won: true } });
  g.run(1); assert.ok(unit.U > 0); for (const u of UPGRADES) { const s = g.S.upgrades[u.id]; near(Math.log10(s.cost) + unit.U, s.lgCost, 0.01, u.id); assert.ok(s.can, u.id); }
  assert.ok(g.game.actions.buy('scoop', 'max') > 10); assert.equal(STAR, 25); finite(g.S);
});

test('a Süpernova is always further on, pays for ever, and the way back stays short', () => {
  let ever = 0; for (let n = 0; n < 200; n++) { const need = novaNeed(n, ever); assert.ok(need > ever && need >= 50, `${n}`); ever = need + (n % 3) * 40; }
  for (const best of [50, 700, 9000, 2e5]) { let i = 0, sec = 0, steps = 0; while (i < best) { const s = pace(-50, i, i, i, best, 5); assert.ok(s >= 12 && s <= 300); sec += s + 5; i += leap(-50, i, i, best); steps++; } assert.equal(i, best); assert.ok(steps <= NOVA.steps && sec < 3600, `${best}: ${sec / 60} min`); }
  for (const n of [0, 1, 10, 1000, 1e6]) { const s = pace(0, 500, 500, 480, 480, n, 0.7); assert.ok(s > 0.2 && s <= PACE.par * PACE.high); assert.ok(novaQuick(n + 1) < novaQuick(n)); }
  // stardust feeds on the digits of a universe and lengthens the next one: together with the road it has to stay far below one digit for a digit
  assert.ok((novaDust(1000) - novaDust(0)) / 1000 * 6 < 0.2); assert.equal(novaDust(-5), 0);
});

// ---------- Süpernova ----------
const DEEP = { layer: 60, bestLayer: 60, vent: 60, runs: 3, seen: true, form: 9, tut: 99, tree: { might: 40, 'r1.0': 5 }, essence: 500, up: { scoop: 300, crane: 200, armor: 400, robots: 90, belt: 250, refinery: 250 }, money: 1e60, runEarned: 1e60, relics: [0, 1, 2], life: { earned: 1e240, lgEarned: 240, deliveries: 900, dailies: 4 }, ach: ['first', 'deep50'] };
const nova = (over = {}) => ({ n: 1, dust: 4, lg: 0, from: 60, best: 0, laws: ['windy', 'season'], pick: null, ...over });
const inside = (laws, over = {}, o = {}) => make({ ...o, save: { ...DEEP, layer: 0, tree: {}, essence: 0, money: 1e6, runEarned: 0, vent: 0, nova: nova({ laws }), ...over } });
const plainUniverse = (over, o) => { const g = inside(['windy', 'season'], over, o); return g; };

test('an old save is in the first universe and loses nothing', () => {
  const old = { ...blankSave(), ...DEEP }; delete old.nova; const s = sanitize(old); assert.equal(s.nova.n, 0); assert.equal(s.nova.best, 60); assert.equal(s.vent, 60); assert.equal(s.bestLayer, 60);
  const g = make({ save: DEEP }), N = g.S.nova; assert.equal(N.n, 0); assert.equal(N.open, true, 'whoever is past layer 50 may go at once'); assert.equal(N.at, 50); near(N.gain, 0.02 * 240, 0.02, 'gain'); assert.equal(g.G.deep, 60); assert.equal(N.dust, 0); finite(g.S);
  const young = make({ save: { layer: 40, bestLayer: 45, runs: 2, seen: true } }); assert.equal(young.S.nova.open, false); assert.equal(young.game.actions.supernova(), false); assert.equal(young.S.phase, 'play');
  for (const bad of [5, 'x', [], { n: -3 }, { n: 2, laws: ['nope', 'web'], pick: [[1]] }, { n: 1, from: 1e12, best: 1e12, dust: NaN, lg: Infinity, laws: ['oneman', 'republic'] }]) { const q = sanitize({ ...old, nova: bad }); finite(q.nova); assert.ok(q.nova.best <= 60 && q.nova.from <= 60); const h = make({ save: { ...DEEP, nova: bad } }); h.run(1); finite(h.S); }
});

test('a Süpernova takes the universe and leaves what is for ever; the choice survives a reload', () => {
  const g = make({ save: DEEP }), worth = g.G.D.lgWorth, form = g.S.form; assert.ok(g.S.tree['r1.0']); g.S.money = 1e60;
  assert.equal(g.game.actions.supernova(), true); assert.equal(g.game.actions.supernova(), false, 'not twice'); g.until(() => g.S.nova.picks, 20);
  const S = g.S, N = S.nova; assert.equal(S.phase, 'cinematic'); assert.equal(N.n, 1); assert.equal(S.layer, 0); assert.equal(S.money, 0); assert.equal(S.essence, 0); assert.equal(S.vent, 0); assert.deepEqual(Object.values(g.G.up).filter(Boolean), []); assert.deepEqual(Object.values(g.G.tree).filter(Boolean), []); assert.equal(S.tree['r1.0'], undefined, 'closed rings cannot be bought');
  assert.equal(S.bestLayer, 60, 'the record of all universes stays'); assert.equal(g.G.deep, 0); assert.equal(S.form, form); assert.equal(g.G.ev.relics.size, 3); assert.ok(S.achievements.find(a => a.id === 'deep50').done); assert.ok(g.G.L.lgEarned >= 240); assert.equal(g.G.L.dailies, 4); assert.equal(S.runs, 3);
  near(N.dust, 4.8, 0.05, 'stardust'); assert.ok(g.G.D.lgWorth > 4.8 && g.G.D.lgWorth < worth, 'the cards are gone, the dust pays');
  assert.equal(N.picks.length, 3); const ids = N.picks.flatMap(p => p.laws.map(l => l.id)); assert.equal(new Set(ids).size, 6); for (const p of N.picks) assert.ok(lawsFit(p.laws[0].id, p.laws[1].id));
  // the page is closed in the middle of the choice
  const kept = JSON.parse(JSON.stringify(g.game.getSnapshot())); const h = make({ noStart: true }); h.game.load(kept); h.game.start(); h.run(1); assert.equal(h.S.phase, 'cinematic'); assert.deepEqual(h.S.nova.picks.flatMap(p => p.laws.map(l => l.id)), ids, 'the same three');
  assert.equal(h.game.actions.universe(1), true); assert.equal(h.S.phase, 'play'); assert.equal(h.S.nova.picks, null); assert.deepEqual(h.S.nova.laws.map(l => l.id), ids.slice(2, 4)); assert.equal(h.game.actions.universe(0), false);
  const again = make({ save: h.game.getSnapshot() }); assert.deepEqual(again.S.nova.laws.map(l => l.id), ids.slice(2, 4)); assert.equal(again.S.nova.n, 1); assert.equal(again.S.nova.at, 100); assert.equal(again.S.phase, 'play'); near(again.S.nova.dust, h.S.nova.dust, 1e-9);
});

test('every universe has its own number, sky and name, never one twice', () => {
  const seen = new Set(), names = new Set(); for (let n = 1; n <= 40; n++) for (const u of offered(n)) { assert.ok(!seen.has(u), 'offered twice: ' + u); seen.add(u); names.add(universeName(u)); const o = skyOf(u); for (const c of [o.a, o.b, o.c]) assert.match(c, /^#[0-9a-f]{6}$/); } assert.ok(names.size > 100, 'names: ' + names.size);
  const g = make({ save: DEEP }); g.game.actions.supernova(); g.until(() => g.S.nova.picks, 20); assert.deepEqual(g.S.nova.picks.map(p => p.n), offered(1)); g.game.actions.universe(2); assert.equal(g.S.nova.u, 3); assert.equal(g.S.nova.name, universeName(3));
  const s = sanitize(JSON.parse(JSON.stringify(g.game.getSnapshot()))); assert.equal(s.nova.u, 3); for (const u of [NaN, -4, 'x', null, undefined]) assert.equal(sanitize({ ...s, nova: { ...s.nova, u } }).nova.u, 1, 'a save without the number still has a universe'); assert.equal(sanitize({ ...s, nova: undefined }).nova.u, 0);
});

test('the scene of the Süpernova is asked for, and its absence or silence does no harm', () => {
  for (const mode of ['own', 'silent', 'none']) {
    const g = make({ save: DEEP }), w = { ...g.st.world }; let asked = 0; const st = stubs({ rng: mulberry(4) }), world = new Proxy(st.world, { get: (t, k) => (k === 'nova' ? (mode === 'none' ? undefined : cb => { asked++; if (mode === 'own') cb(); }) : t[k]) });
    const game = createGame({ ...st, world, rng: mulberry(9), headless: true }); game.load({ ...blankSave(), ...DEEP }); game.start(); game.actions.supernova();
    for (let t = 0; t < 14; t += DT) { st.tick(DT); game.update(DT); } assert.equal(asked, mode === 'none' ? 0 : 1); assert.equal(game.state.nova.n, 1, mode); assert.equal(game.state.phase, 'play', mode); // without a window the first one is taken
  }
});

test('the way down in a new universe is short, needs no armour, and new ground begins at the old record', () => {
  const g = inside(['windy', 'season'], { bestLayer: 400, nova: nova({ from: 400 }) }); for (let i = 0; i < 100; i++) g.G.ev.relics.add(i);
  assert.equal(g.S.nova.at, 425); g.G.refresh(); assert.equal(g.S.drop, 4); g.S.cleared = true; assert.equal(g.game.actions.nextLayer(), true); g.run(6); assert.equal(g.S.layer, 4); assert.equal(g.G.deep, 4); assert.equal(g.S.bestLayer, 400); assert.ok(g.S.upgrades.armor.level >= layerAt(4).armor);
  const s = sanitize(g.game.getSnapshot()); assert.equal(s.nova.best, 4); assert.equal(s.bestLayer, 400);
  // an eruption inside the universe: its own record counts, the earnings of the universe go on
  const e = inside(['windy', 'season'], { layer: 30, bestLayer: 60, runEarned: 1e90, money: 1e5, nova: nova({ best: 30, lg: 80 }) }); assert.equal(e.game.actions.prestige(), true); e.run(12); assert.equal(e.S.vent, 30); near(e.G.nova.lg, 90, 0.01); assert.equal(e.S.nova.n, 1); assert.equal(e.S.nova.laws.length, 2, 'laws stay for the whole universe');
});

const pay = g => { g.calm(); g.G.chest.next = 9; g.digTo(0.7); const f = g.S.load / g.G.D.cap; g.unload(); return (g.S.money - 1e6 + g.G.pending()) / f; };
const ratio = (laws, fn, over, o) => fn(inside(laws, over, o)) / fn(plainUniverse(over, o));
test('every law does what its card says', () => {
  assert.deepEqual(Object.keys(LAW).sort(), LAWS.map(l => l.id).sort(), 'each law has a text and an effect'); assert.deepEqual(inside(['slowmo', 'web']).S.nova.laws.map(l => l.id), ['slowmo', 'web']);
  const other = 'season', D = g => g.G.D, crew = { up: { scoop: 60, crane: 50, robots: 30, belt: 60, refinery: 20 } }, calm = 0.75; // the universe it is compared with has the wind farm: -25% while no tornado is on
  const R = (id, fn, want, over = {}, e = 0.03) => near(ratio([id, other], fn, over) / want, 1, e, id);
  const solo = { up: { scoop: 5, crane: 5 } }; R('slowmo', pay, 3 / calm, solo); R('slowmo', pay, 3 / calm, crew); R('slowmo', g => D(g).speed, 0.65);
  R('oneman', pay, 3 / calm, solo); R('oneman', pay, 3 / calm, crew); R('oneman', g => g.G.robotRate(), 0.5 / calm, crew);
  R('republic', g => D(g).carry, 4, crew); R('republic', g => D(g).push / D(g).carry, 1 / 3, crew); R('republic', pay, 1 / 3 / calm, solo); R('republic', pay, 4 / 3 / calm, crew);
  R('chill', g => D(g).heat, 0.5); R('chill', g => D(g).dig, 0.75); R('powder', g => D(g).value, 3 / calm); R('powder', g => D(g).bombs, 2); R('lights', g => D(g).value, 2.5 / calm); R('heaps', g => D(g).value, 3 / calm);
  R('heaps', g => D(g).lgNeed - Math.log10(2), 1, crew, 1e-6 + 0.2); R('web', g => D(g).value, 0.7 / calm); R('web', g => (1 + 10 ** D(g).lgVein) * D(g).value, 5 / calm); R('sleepwalk', g => D(g).value, 0.8 / calm);
  // the wind farm: twice the charge, and the full income as long as the tornado turns
  const w = inside(['windy', 'season']), n = inside(['lights', 'season']); for (const g of [w, n]) { g.G.L.ults = 1; g.S.ult.k = 0; g.G.pw.charge(0.1); } near(w.S.ult.k, 0.2, 1e-9); near(n.S.ult.k, 0.1, 1e-9);
  w.run(2); const low = w.G.D.value; w.S.ult.k = 1; assert.equal(w.game.actions.ult(), true); near(w.G.D.value / low, 4 / 3, 1e-6); w.run(10); assert.equal(w.S.ult.on, false); near(w.G.D.value, low, low * 0.03, 'back to calm');
  assert.equal(W(['season']).taps, 5); assert.equal(W(['season']).birds, 2); assert.equal(W(['windy']).taps, 0);
  // the phoenix wants five hits
  const b = inside(['lights', 'season']); b.game.project = (x, y, z) => ({ x: x * 20 + 400, y: 300 - y * 20 }); b.G.L.deliveries = 50; b.G.pw.summon(); assert.ok(b.until(() => b.S.bird, 8)); assert.equal(b.S.bird.need, 5); for (let k = 0; k < 5; k++) { assert.equal(b.G.L.birds, 0); b.game.tapScreen(b.S.bird.x, b.S.bird.y, 40); } assert.equal(b.G.L.birds, 1);
  // anger, the prize of a clean dodge, combo, chests that run, the dark
  const angry = id => { const g = inside([id, other]); g.run(20); return g.S.anger; }; near(angry('grumpy') / angry('lights'), 2, 0.15, 'anger'); assert.equal(W(['grumpy']).clean, 5);
  const combo = id => { const g = inside([id, other]); g.calm(); g.digTo(0.93); g.unload(); return [g.S.comboMult - 1, g.G.D.comboTime]; }, [k1, t1] = combo('beat'), [k0, t0] = combo('lights'); near(k1 / k0, 2, 1e-6); near(t1 / t0, 0.5, 1e-6);
  const r = inside(['escape', other]); r.calm(); assert.ok(r.until(() => r.G.chest.on, 20), 'a chest without digging'); const c = r.G.chest, x0 = c.x, z0 = c.z; r.goTo(c.x + 0.3, c.z); r.run(1); assert.ok(Math.hypot(c.x - x0, c.z - z0) > 0.4 || !c.on, 'it runs'); assert.ok(!r.S.rules.includes('runner'), 'the layer keeps its own rules');
  const d = inside(['lights', other]); d.run(0.2); assert.equal(d.S.dark, 1); d.S.cleared = false; const p = plainUniverse(); p.run(0.2); assert.equal(p.S.dark, 0);
  // away: three times as much, although playing pays less
  const away = id => { const g = make({ noStart: true, game: { now: () => 1e9 + 7200e3 }, save: { ...DEEP, ...crew, layer: 0, tree: {}, money: 0, runEarned: 0, vent: 0, t: 1e9, nova: nova({ laws: [id, other] }) } }); g.game.start(); g.run(1); return g.log.offline; }; near(away('sleepwalk') / away('windy'), 3 / calm, 0.05, 'away');
  // time: only new ground knows it, and heaps pay with more stardust
  const mound = (id, layer) => D(make({ save: { ...DEEP, ...crew, layer, bestLayer: 70, vent: Math.min(layer, 70), nova: nova({ laws: [id, other], best: layer }) } })).lgMound; near(10 ** (mound('sleepwalk', 70) - mound('grumpy', 70)), 1.1 / 0.88, 1e-6, 'time'); near(mound('sleepwalk', 50), mound('grumpy', 50), 1e-9, 'known ground');
  const dust = id => make({ save: { ...DEEP, nova: nova({ best: 60, lg: 400, laws: [id, other] }) } }).S.nova.gain; near(dust('heaps') - dust('lights'), Math.log10(1.5), 0.01, 'dust');
});

test('a new universe and a wiped game start with plain units, however far the old one was', () => {
  const far = { ...DEEP, layer: 900, bestLayer: 900, vent: 900, won: true, big: { u: 1998, m: 1e60, r: 1e60, e: 399, s: 5 }, life: { ...DEEP.life, lgEarned: 2100 } };
  for (const act of ['supernova', 'resetSave']) { const g = make({ save: far }); g.run(1); assert.ok(unit.E > 300 && unit.U > 1900); assert.notEqual(g.game.actions[act](), false); g.until(() => g.S.nova.picks, 20); if (g.S.nova.picks) g.game.actions.universe(0); g.run(2); assert.deepEqual([unit.U, unit.E, g.S.essence], [0, 0, 0], act); assert.equal(Object.values(g.G.tree).filter(Boolean).length, 0); assert.ok(g.S.essenceGain <= 1); }
});

test('two universes later: numbers past a double, dust adds up, laws change', () => {
  let g = make({ save: { ...DEEP, life: { ...DEEP.life, lgEarned: 9000, earned: 1e300 } } }), last = [];
  for (let k = 1; k <= 3; k++) {
    g.game.actions.supernova(); g.until(() => g.S.nova.picks, 20); for (const p of g.S.nova.picks) for (const l of p.laws) assert.ok(!last.includes(l.id), 'never the same law twice in a row'); g.game.actions.universe(k % 3); last = g.S.nova.laws.map(l => l.id); assert.equal(g.S.nova.n, k); g.run(2); finite(g.S); assert.ok(g.S.nova.dust > 100);
    const s = g.game.getSnapshot(), to = g.S.nova.at - 1; assert.ok(to > s.bestLayer); g = make({ save: { ...s, layer: to, bestLayer: to, up: DEEP.up, nova: { ...s.nova, best: to, lg: 9000 + k * 100 } } }); assert.equal(g.S.nova.open, true); assert.ok(g.S.nova.gain > 0.2, `${g.S.nova.gain}`);
  }
});

// ---------- the abilities grow with use ----------
const USED = n => ({ frosts: n, magnets: n, dynamites: n, ults: n, deliveries: 900 });
test('abilities: a star for use, without an end; the reach levels off, the pay does not', () => {
  for (const id in MASTERY) {
    for (let n = 0, k = 0, p = -1; n < 900; n++) { const a = reachOf(id, n), b = payOf(n); assert.ok(a >= k && a <= 1 + MASTERY[id].reach && b > p && Number.isFinite(b), `${id} ${n}`); k = a; p = b; }
    for (const n of [1, 2, 9, 40, 899]) for (const s of [gainText(id, n, 7), addText(id, n)]) assert.doesNotMatch(s, /NaN|undefined|Infinity|∞/, s);
  }
  const g = make({ save: rich({ layer: 3, bestLayer: 3 }) }), all = [...Object.values(g.S.skills), g.S.ult]; for (const s of all) { assert.equal(s.star, 0); assert.equal(s.gain, ''); assert.ok(s.more && s.goal >= 1); }
  const old = make({ save: rich({ layer: 3, bestLayer: 3, life: USED(700) }) }); for (const s of [...Object.values(old.S.skills), old.S.ult]) { assert.ok(s.star >= 5, `${s.star}`); assert.equal(s.have, 700); assert.equal(s.goal, 1000); assert.ok(s.gain); }
  old.run(3); assert.ok(!old.log.some?.(q => String(q[0] ?? q).includes('mastery')), 'no show for what an old save has already earned'); assert.deepEqual(sanitize(old.game.getSnapshot()).life.frosts, 700);
});

test('abilities: what the stars do', () => {
  const at = n => { const g = make({ save: rich({ layer: 2, bestLayer: 2, money: 0, life: USED(n) }) }); g.calm(); g.run(0.1); return g; };
  const lasts = (id, n) => { const g = at(n); g.goTo(POS.hopper.x, POS.hopper.z); assert.ok(g.game.actions.skill(id)); g.run(DT); let t = DT; while (g.S.skills[id].active > 0 && t < 30) { assert.ok(g.S.skills[id].active <= 1); g.run(DT); t += DT; } return t; };
  for (const [id, sec] of [['frost', 7], ['magnet', 6]]) { near(lasts(id, 0), sec, 0.1, id); const g = at(5000); near(lasts(id, 5000), sec * reachOf(id, g.S.skills[id].star), 0.1, id); }
  const pay = (n, id) => { const g = at(n); if (id === 'magnet') { g.goTo(POS.field.cx, POS.field.cz); g.game.actions.skill('magnet'); g.run(2.5); } else g.digTo(0.6); if (id === 'frost') g.game.actions.skill('frost'); g.G.vein.on = false; const u = g.S.load, m = g.S.money + g.G.pending(); g.unload(); return (g.S.money + g.G.pending() - m) / u / g.G.D.value; };
  for (const id of ['frost', 'magnet']) { const g = at(5000), k = 10 ** payOf(g.S.skills[id].star); near(pay(5000, id) / pay(0, id), k, k * 0.06, id); }
  const boom = n => { const g = at(n); g.goTo(POS.field.cx, POS.field.cz); const r = g.st.field.remaining, m = g.S.money; g.G.vein.on = false; g.game.actions.skill('dynamite'); g.run(0.95); const dug = r - g.st.field.remaining; g.run(5); return [dug, (g.S.money - m) / dug / g.G.D.value]; };
  const [a, p] = boom(0), [b, q] = boom(5000), n = at(5000).S.skills.dynamite.star; assert.ok(b > a * 1.4 && b <= 0.17, `${a} ${b}`); near(q / p, 10 ** payOf(n), 10 ** payOf(n) * 0.05, 'dynamite pays');
});

test('abilities: a new star has its show once', () => {
  const seen = [], g = make({ save: rich({ layer: 3, bestLayer: 3, life: { ...USED(39), magnets: 9 } }) }); g.ui.mastery = o => seen.push(o); g.run(2); assert.equal(seen.length, 0);
  assert.ok(g.game.actions.skill('frost')); g.G.refresh(); g.run(3); assert.equal(seen.length, 1); assert.equal(seen[0].id, 'frost'); assert.equal(seen[0].star, g.S.skills.frost.star); assert.ok(seen[0].name && seen[0].text); assert.equal(g.S.skills.frost.have, 40);
  assert.ok(g.game.actions.skill('magnet')); g.run(3); assert.deepEqual(seen.map(o => o.id), ['frost', 'magnet']); g.run(3); assert.equal(seen.length, 2);
});

test('the tornado never clears new ground in one go, however deep and however often it was used', () => {
  for (const [layer, n] of [[240, 0], [1000, 40], [5000, 1e6]]) {
    const up = Object.fromEntries(Object.entries({ scoop: 17, crane: 11.2, armor: 13.5, robots: 4, belt: 14, refinery: 14, storm: 5.8 }).map(([k, v]) => [k, Math.round(v * layer)]));
    const g = make({ save: { ...DEEP, layer, bestLayer: layer, vent: layer - 5, up, life: { ...DEEP.life, ...USED(n) } } }); g.run(0.5); g.S.ult.k = 1; g.goTo(POS.field.cx, POS.field.cz); const r = g.st.field.remaining; assert.ok(g.game.actions.ult()); g.until(() => !g.S.ult.on, 15);
    const took = r - g.st.field.remaining; assert.ok(took < ULT.share * reachOf('ult', 99) + 0.14, `layer ${layer}: ${took}`); assert.ok(g.S.ult.n > 30, `its force still counts: ${g.S.ult.n}`); finite(g.S);
  }
});

// ---------- the rules of a volcano never run out ----------
test('rules: the first six are at first exactly what they have always been', () => {
  const want = { rush: { lgAll: Math.log10(1.8), anger: 2 }, giant: { cap: 1.7, speed: 0.7 }, ember: { gem: 4, heat: 1.4 }, swarm: { lgCarry: Math.log10(2.5), hand: 0.65 }, glass: { lgPerfect: Math.log10(7), glass: 1 }, storm: { lgClean: Math.log10(4), bombs: 1.6 } }, none = ruleFx();
  assert.deepEqual(FIRST, Object.keys(want)); for (const id of FIRST) { const R = ruleFx(id); for (const k in none) if (k !== 'id') near(R[k], want[id][k] ?? none[k], 1e-12, `${id}.${k}`); }
  assert.deepEqual(['good', 'bad'].map(k => ruleOf('rush')[k]), ['Kazanç x1,8', 'Volkan iki kat çabuk kızar']); assert.deepEqual(['good', 'bad'].map(k => ruleOf('giant')[k]), ['Kapasite x1,7', 'Vinç %30 yavaş']);
});

test('rules: every one has its own name, plain texts and an effect, and grows without breaking', () => {
  const all = [...FIRST, ...MADE], names = new Set(), LEVEL = ['cap', 'charge', 'birds', 'cd', 'heat', 'dig', 'anger', 'speed', 'hand', 'bombs', 'work', 'comboTime', 'stun']; assert.ok(MADE.length > 120); assert.equal(new Set(all).size, all.length);
  for (const id of all) {
    assert.ok(isRule(id)); names.add(ruleOf(id).name);
    for (const r of [0, 1, 2, 9, 60, 5000]) { const q = ruleOf(id, r); assert.equal(q.rank, r); for (const k of ['name', 'good', 'bad', 'ic']) { assert.ok(q[k]); assert.doesNotMatch(q[k], /NaN|undefined|Infinity|∞|-\d+%/, `${id} ${r}: ${q[k]}`); } const R = ruleFx(id, r); finite({ ...R, id: 0 }); for (const k of LEVEL) assert.ok(R[k] >= 0.4 && R[k] <= 2.7, `${id} ${r} ${k} ${R[k]}`); }
    const pays = r => Object.entries(ruleFx(id, r)).filter(([k]) => k.startsWith('lg')).reduce((s, [, v]) => s + v, 0); for (let r = 0; r < 40; r++) assert.ok(pays(r + 1) > pays(r) + 0.05, `${id} pays more at rank ${r + 1}`);
  }
  assert.equal(names.size, all.length); for (const bad of ['', 'hack', 'all_', 'all_anger', 'constructor', '__proto__', null, 7]) assert.ok(!isRule(bad)); assert.equal(ruleOf('hack'), null);
});

test('rules: always one that is new and one that has grown, until all are known, and then they go on growing', () => {
  const rng = mulberry(11), had = {}, total = FIRST.length + MADE.length; let n = 0, fresh = 0;
  for (let run = 1; run <= 900; run++) {
    const l = drawRules(rng, had, run), known = Object.keys(had).length, open = Math.min(total, FIRST.length + (run - 1) * 3); assert.equal(new Set(l).size, 3); assert.ok(l.every(isRule)); if (run === 1) assert.ok(l.every(id => FIRST.includes(id)));
    if (known < open) assert.ok(l.some(id => !had[id]), `new in run ${run}`); if (known) assert.ok(l.some(id => had[id]), `known in run ${run}`);
    const id = l.find(q => !had[q]) || l.sort((a, b) => had[b] - had[a])[0]; if (!had[id]) fresh++; had[id] = (had[id] || 0) + 1; n++;
  }
  assert.equal(fresh, total); assert.ok(Math.max(...Object.values(had)) > 15);
});

test('rules: picking one counts it, a reload keeps the count, an old save loses nothing', () => {
  let list = null; const g = make({ save: { runs: 4, pendingMut: ['rush', 'chest_glass', 'storm'], rules: { rush: 3, hack: 9, storm: -2 } } }); g.ui.showMutatorChoice = (l, cb) => { list = { l, cb }; }; g.game.load(sanitize(g.game.getSnapshot())); g.S.phase = 'title'; g.game.start();
  assert.deepEqual(list.l.map(q => [q.id, q.rank, q.isNew]), [['rush', 3, false], ['chest_glass', 0, true], ['storm', 0, true]]); const w = g.G.D.lgWorth; list.cb('rush'); assert.equal(g.S.rule.rank, 3); near(g.G.D.lgWorth - w, Math.log10(1.8 * 1.2 ** 3), 1e-9);
  const s = sanitize(g.game.getSnapshot()); assert.deepEqual(s.rules, { rush: 4 }); assert.equal(s.mutator, 'rush'); const h = make({ save: s }); assert.equal(h.S.rule.rank, 3); near(h.G.D.lgWorth, g.G.D.lgWorth, 1e-9);
  const old = { ...blankSave(), runs: 2, mutator: 'giant' }; delete old.rules; const o = sanitize(old); assert.deepEqual(o.rules, { giant: 1 }); const q = make({ save: o }); assert.equal(q.S.rule.rank, 0); near(q.S.cap, 17, 1e-9); assert.deepEqual(sanitize({ ...old, mutator: null, rules: [1, 2] }).rules, {}); assert.equal(make().S.rule, null);
});

test('rules: all of them can be played', () => {
  const plain = make({ save: { ...DEEP, mutator: null } }), keys = ['lgCap', 'lgCarry', 'lgHand', 'lgWorth', 'lgPay', 'lgPush', 'speed', 'dig', 'heat', 'lgVein', 'comboTime', 'lgPerfect', 'lgStorm', 'lgBird', 'lgLuck', 'bombs'], P = keys.map(k => plain.G.D[k]);
  for (const id of [...FIRST, ...MADE]) { const g = make({ save: { ...DEEP, mutator: id, rules: { [id]: 6 } } }), D = g.G.D; g.game.actions.skill('dynamite'); g.run(1.5); finite(g.S, id); const [a, b] = FIRST.includes(id) ? [] : id.split('_'), same = keys.every((k, i) => D[k] === P[i]); assert.ok(!same || a === 'clean' || a === 'skill', id); if (b === 'slow') assert.ok(D.speed < plain.G.D.speed * 0.7); if (b === 'vague') assert.ok(g.S.skills.frost.cdMax > plain.S.skills.frost.cdMax); }
});

test('chests: what they hold lasts longer and pays more with every star', () => {
  const at = n => make({ save: rich({ layer: 3, bestLayer: 3, life: { chests: n, birds: n, deliveries: 900 } }) }), a = at(0), b = at(5000);
  for (const id of BOOST_IDS) { const x = a.S.boosts[id], y = b.S.boosts[id]; assert.equal(x.star, 0); assert.ok(y.star > 5 && y.goal > 5000 && y.have === 5000); assert.ok(y.time > x.time * 1.3 && y.time <= x.time * 1.5); assert.ok(y.pay > x.pay); assert.notEqual(x.desc, y.desc); for (const n of [3, 50, 900]) { const q = boostOf(id, n); assert.ok(q.time <= x.time * 1.5 && Number.isFinite(q.pay)); assert.doesNotMatch(q.desc, /NaN|undefined|Infinity|∞/); } }
  assert.equal(a.S.boosts.gold.desc, 'Elle taşıdığın her yük x2 para eder');
  const fire = g => { g.game.project = (x, y, z) => ({ x: x * 20 + 400, y: 300 - y * 20 }); g.run(3); const w = g.G.D.lgWorth; g.G.pw.summon(); g.until(() => g.S.bird, 8); for (let i = 0; i < 40 && g.S.boost !== 'fire'; i++) { g.run(0.1); if (g.S.bird) g.G.pw.tap(g.S.bird.x, g.S.bird.y, true); } return g.S.boost === 'fire' ? g.G.D.lgWorth - w : null; }, x = fire(a), y = fire(b); assert.ok(x !== null && y !== null, "the phoenix was caught"); near(x, Math.log10(3), 0.02); near(y, Math.log10(3) + b.S.boosts.fire.pay, 0.02);
});


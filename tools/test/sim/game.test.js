// node --test tools/test/sim/game.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, TUNE, fmt } from '../../../oyun/src/game.js';
import { LAYERS, POS, UPGRADES, TREE, MUTATORS, SFX, STAR, layerAt, lgPrice, lgSum, levelsFor, lgMass, pace, leap, PACE, NOVA, novaNeed, novaDust, novaQuick } from '../../../oyun/src/config.js';
import { nodeOf, ringIds, treeFx } from '../../../oyun/src/magma.js';
import { unit } from '../../../oyun/src/numbers.js';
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
  assert.ok(g.S.essence >= gain); assert.equal(g.S.runs, 1); assert.equal(g.S.phase, 'play'); assert.equal(g.S.layer, 0); assert.ok(MUTATORS.some(m => m.id === g.S.mutator)); assert.ok(g.S.money < 1e4); assert.equal(g.S.won, false);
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

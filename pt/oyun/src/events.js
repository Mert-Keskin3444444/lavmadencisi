// What happens on each layer. game.js asks this module for multipliers (M) and calls the on… hooks; the rules of a layer come from atlas.js.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { RULES, EN, COUNT, rulesAt, bossAt, goalOf, lawAt, nameAt, relicAt } from './atlas.js';

const t = (tr, en) => (EN ? en : tr), TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const RELIC = 0.02, SETBONUS = 1.15;
// list: a set of layer numbers, there is no last one
export const relicMult = list => { const s = new Map(); let full = 0; for (const i of list) { const k = Math.floor(i / 10), n = (s.get(k) || 0) + 1; s.set(k, n); if (n === 10) full++; } return Math.min(1e300, (1 + RELIC * list.size) * SETBONUS ** full); };

// what a rule pays by hand, so that a harder layer is worth the trouble; checked with tools/denge.mjs
const PAY = { stuck: 1.15, spark: 1.15, wind: 1.2, spring: 1.15, volatile: 2, light: 0.8, crust: 1.5, row: 1.15, gate: 1.4, heavy: 1.7, leak: 1.6, gas: 1.2, ghost: 1.25, tide: 1.35, quake: 1.25, dark: 1.25, tired: 1.2, pole: 1.1, shift: 1, combo: 0.9 };

export function createEvents(g) {
  const { state, scoop, field, fx, rng, vein, chest, robots, HOP, FLD } = g;
  const M = { heat: 1, cool: 1, speed: 1, dig: 1, hand: 1, robot: 1, robotSpeed: 1, anger: 1, comboStep: 1, comboTime: 1, vein: 1, heatAdd: 0 };
  const relics = new Set(), marks = Array.from({ length: 14 }, () => ({ on: false, x: 0, z: 0, r: 1, c: '#ffffff', k: 1 }));
  // things with a body of their own; world/actors.js draws them
  const view = { marks, ghosts: [], drops: [], pole: { on: false, x: 0, z: 0 }, lid: 0, lidOn: false, boss: { on: false, id: 0, hp: 1, hurt: 0, act: 0, x: 0, y: 4, z: 0, dead: 0, mode: '', move: '' } };
  const later = [];
  let rules = [], S = {}, layer = 0, hard = 0, age = 0, goal = goalOf(0), have = 0, stuckAt = null, boss = null, law = null, said = null, sayP = -1, count = false;

  // the laws of the universe may add a rule to every layer; a chest cannot be hidden and run away at once
  const extra = id => !rules.includes(id) && g.W.rules.includes(id) && !(id === 'runner' && rules.includes('hidden')), has = id => rules.includes(id) || extra(id), over = () => Math.hypot(scoop.x - FLD.cx, scoop.z - FLD.cz) < 6.8;
  const dist = o => Math.hypot(scoop.x - o.x, scoop.z - o.z);
  const spot = (min = 0.2) => { const p = field.remaining > 0.02 ? field.randomPoint(min) || field.topPoint() : null; return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : { x: FLD.cx + (rng() - 0.5) * 6, z: FLD.cz + (rng() - 0.5) * 5 }; };
  const after = (s, fn) => later.push({ t: s, fn });
  const say = (text, k = 0, kind = '', p = 1) => { if (p > sayP) { sayP = p; said.text = text; said.k = k; said.kind = kind; } };
  const every = (a, b = a) => (a + (b - a) * rng()) / (1 + 0.45 * hard); // deeper layers come at you faster
  const mark = (x, z, r, c, k = 1) => { const m = marks.find(q => !q.on); if (m) { m.on = true; m.x = x; m.z = z; m.r = r; m.c = c; m.k = k; } };
  const pay = (sec, x, y, z, text) => g.bonus(sec, x, y, z, text);

  // ---------- the goal of the layer and its relic ----------
  function score(id, n = 1) { // n: how many more, or 0 to start over
    if (goal.id !== id || id !== 'boss' && (state.phase !== 'play' || g.auto())) return; // a guardian falls in its own scene, and the autopilot may beat it too
    have = n ? Math.min(goal.n, have + n) : relics.has(layer) ? have : 0;
    if (n && have >= goal.n) win(); else if (n && !relics.has(layer)) g.sfx('combo', 0.5, 0.8 + 0.5 * have / goal.n);
  }
  function best(id, v) { if (goal.id === id && state.phase === 'play' && !g.auto() && v > have) { have = Math.min(goal.n, v); if (have >= goal.n) win(); } }
  function win() {
    if (relics.has(layer)) return;
    relics.add(layer); const k = Math.floor(layer / 10); let n = 0; for (const i of relics) if (Math.floor(i / 10) === k) n++;
    g.relic({ name: nameAt(layer), relic: relicAt(layer) }, n === 10);
  }

  // ---------- single events, used by the rules and by the guardians ----------
  const wind = { t: 0, x: 0, z: 0, k: 0 }, tide = { t: 0, warn: 0, clean: true, up: 0 }, quake = { t: 0, warn: 0, spill: 0, clean: true, next: 0 };
  const gases = [], ghosts = view.ghosts, drops = view.drops;
  function gust(sec = 4) { const a = rng() * TAU; wind.t = sec; wind.x = Math.cos(a); wind.z = Math.sin(a); g.sfx('frost', 0.35, 0.6); }
  function startTide() { if (tide.warn > 0 || tide.t > 0) return; tide.warn = 2.2; tide.clean = true; g.sfx('angry', 0.4, 1.4); }
  function startQuake() { if (quake.warn > 0 || quake.t > 0) return; quake.warn = 1.7; quake.clean = true; quake.next = 0; g.sfx('warn', 0.7, 0.6); g.shake(0.15); }
  function addGas(life = Infinity) { const p = spot(); gases.push({ x: p.x, z: p.z, r: 2.1 + 0.5 * hard, a: rng() * TAU, life, puff: 0 }); }
  function addGhost(life = Infinity) { const a = rng() * TAU; ghosts.push({ x: FLD.cx + Math.cos(a) * 7, z: FLD.cz + Math.sin(a) * 6, y: 2, life, rest: 1.2, k: 0 }); }
  function bolt(x, z, r = 1.5, warn = 0.95) { g.hazard('bolt', x, z, r, warn); }
  function rock(x, z, r = 1.5, warn = 1.35) { g.hazard('bomb', x, z, r, warn); }
  function vent(x, z, r = 1.3, warn = 1) { g.hazard('geyser', x, z, r, warn); }
  function line(n = 6, kind = vent, dt = 0.16) { // marches across the mound through the scoop
    const a = rng() * TAU, cx = scoop.x, cz = scoop.z; let first = g.hitCount();
    for (let k = 0; k < n; k++) { const d = (k - n + 2.2) * 2.05; after(k * dt, () => kind(cx + Math.cos(a) * d, cz + Math.sin(a) * d)); }
    after(n * dt + 2.2, () => { if (g.hitCount() === first) score('row'); });
  }

  // ---------- guardians ----------
  const MOVES = {
    aim() { for (let k = 0; k < 3; k++) after(k * 0.55, () => rock(scoop.x + scoop.vx * 0.3, scoop.z + scoop.vz * 0.3, 1.55)); },
    ring() { const a = rng() * TAU, gap = Math.floor(rng() * 9); for (const [r, s] of [[2.4, 0], [5, 0.7]]) after(s, () => { const n = r > 3 ? 9 : 5; for (let k = 0; k < n; k++) if (k !== gap % n) vent(FLD.cx + Math.cos(a + k / n * TAU) * r, FLD.cz + Math.sin(a + k / n * TAU) * r * 0.85, 1.25, 1.15); }); },
    line() { line(7, rock, 0.13); }, spiral() { const a = rng() * TAU, w = rng() < 0.5 ? 1 : -1; for (let k = 0; k < 12; k++) after(k * 0.17, () => vent(FLD.cx + Math.cos(a + w * k * 0.75) * (0.8 + k * 0.45), FLD.cz + Math.sin(a + w * k * 0.75) * (0.8 + k * 0.38), 1.2, 1)); },
    grid() { const o = rng() < 0.5 ? 0 : 1; for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) if (((i + j) & 1) === o) after(rng() * 0.25, () => rock(FLD.cx + i * 2.7, FLD.cz + j * 3, 1.35, 1.5)); },
    freeze() { boss.slow = 3.5; g.float(scoop.x, scoop.y + 1.4, scoop.z, t('Halat dondu!', 'Cabo congelado!'), 'bad'); fx.frostWave(scoop.x, scoop.z); g.sfx('frost', 0.7); vent(scoop.x, scoop.z, 1.4, 1.5); },
    quake: startQuake, wind() { gust(4.5); after(1.2, () => vent(scoop.x, scoop.z)); }, tide: startTide,
    gas() { addGas(9); addGas(9); }, ghosts() { addGhost(8); addGhost(8); },
    spark() { for (let k = 0; k < 4; k++) after(k * 0.45, () => bolt(scoop.x + (rng() - 0.5), scoop.z + (rng() - 0.5), 1.4, 0.85)); },
    // only the guardians that came back know these
    cross() { const cx = scoop.x, cz = scoop.z, a = rng() * TAU; for (let k = -3; k <= 3; k++) for (const b of k ? [a, a + TAU / 4] : [a]) after(Math.abs(k) * 0.16, () => rock(cx + Math.cos(b) * k * 2.1, cz + Math.sin(b) * k * 2, 1.35, 1.25)); },
    sweep() { const w = rng() < 0.5 ? 1 : -1, gap = Math.floor(rng() * 4); for (let k = 0; k < 6; k++) after(k * 0.42, () => { const o = (gap + k) % 4; for (let j = 0; j < 4; j++) if (j !== o) vent(FLD.cx + w * (k * 2.1 - 5.2), FLD.cz + (j - 1.5) * 2.7, 1.3, 1.05); }); }, // a wall crosses the mine, and the hole in it wanders
    hail() { for (let k = 0; k < 9; k++) after(k * 0.24, () => { const near = k % 3 === 2, a = rng() * TAU, d = Math.sqrt(rng()) * 5.6, x = near ? scoop.x : FLD.cx + Math.cos(a) * d, z = near ? scoop.z : FLD.cz + Math.sin(a) * d * 0.85; (k % 2 ? bolt : rock)(x, z, 1.35, 1.1); }); },
    vortex() { const a = rng() * TAU, w = rng() < 0.5 ? 1 : -1; for (let k = 0; k < 9; k++) for (const o of [0, TAU / 2]) after(k * 0.2, () => vent(FLD.cx + Math.cos(a + o + w * k * 0.55) * (6.2 - k * 0.6), FLD.cz + Math.sin(a + o + w * k * 0.55) * (5.3 - k * 0.52), 1.2, 1.05)); }, // two arms close in from outside
  };
  // below layer 100 a guardian gets stronger by its attacks, not by a bar that takes ever longer
  const bossHp = () => (layer < COUNT ? 20 + layer * 0.16 : Math.min(50, 34 + 2 * bossAt(layer).star)) * (layer < g.bestLayer() ? 0.5 : 1);
  let music = -1, raging = false; // how far the fight music has risen, in steps, so the mixer is not written to with every robot load
  function track() { const k = Math.round((1 - clamp(boss.hp / boss.max, 0, 1)) * 12) / 12; if (k !== music) { music = k; g.track?.(true, k); } if (!raging && boss.hp > 0 && boss.hp < boss.max * 0.35) { raging = true; g.sfx('rage'); g.shake(0.6); boss.t = Math.min(boss.t, 1.4); } }
  function wake() {
    const B = bossAt(layer); boss = { def: B, hp: bossHp(), max: bossHp(), t: 3.2, n: 0, slow: 0, dead: 0, taunt: 0 };
    Object.assign(view.boss, { on: true, id: B.id, star: B.star, def: B, hp: 1, hurt: 0, act: 0, dead: 0, mode: 'rise', move: '' }); music = -1; raging = false;
    g.sfx('bossIn'); g.cam?.(true); g.scene?.('bossIn', null, 2.6); g.cue?.(2.6, () => { if (view.boss.mode === 'rise') view.boss.mode = ''; }); g.cue?.(0.7, () => g.shake(1)); track(); g.banner(B.star ? t('BEKÇİ GERİ DÖNDÜ!', 'O GUARDIÃO VOLTOU!') : t('BEKÇİ UYANDI!', 'O GUARDIÃO ACORDOU!'), B.star ? t(`${B.name}, ${B.star} yıldızlı. Yeni saldırılar öğrenmiş!`, `${B.name}, ${B.star} estrela${B.star > 1 ? 's' : ''}. Aprendeu ataques novos!`) : t(`${B.name} karşında! Boşalttığın her yük onu vurur`, `${B.name} chegou! Cada carga que você descarrega é um golpe`), 'danger', 3.4);
  }
  function hurt(v, big) {
    if (!boss || boss.dead) return; boss.hp -= v; view.boss.hp = Math.max(0, boss.hp / boss.max);
    if (big) { view.boss.hurt = 1; g.shake(0.25); g.shot(view.boss, v >= 2); }
    if (boss.hp > 0) { track(); return; }
    // the scene shows it crack; the light breaks out a second later and the treasure flies
    g.cam?.(false); g.sfx('bossDown'); g.scene?.('bossDown', null, 2.4); const X = view.boss.x, Y = view.boss.y, Z = view.boss.z, id = view.boss.id, B0 = boss;
    g.cue?.(1, () => { g.burst?.(X, Y, Z, id); }); g.cue?.(2.6, () => { if (boss === B0 || !boss) g.track?.(false, 0); });
    boss.dead = 0.001; view.boss.dead = 1; view.boss.mode = 'fall'; later.length = 0; ghosts.length = gases.length = 0; g.clearHazards(); g.bossDown(boss.def.name); if (g.cue) g.cue(2.8, () => score('boss')); else score('boss'); // the relic comes when the scene is over pay(60, view.boss.x, 4, view.boss.z);
  }
  function stepBoss(dt) {
    if (!has('boss')) return;
    if (!boss) { if (field.remaining < 0.42 && !state.cleared && age > 1) wake(); return; }
    if (boss.dead) { boss.dead += dt; if (boss.dead > 2.8) { view.boss.on = false; view.boss.mode = ''; } return; }
    if (boss.slow > 0) { boss.slow -= dt; M.speed *= 0.42; }
    view.boss.hurt = Math.max(0, view.boss.hurt - dt * 3); view.boss.act = Math.max(0, view.boss.act - dt);
    if (g.frozen()) return;
    boss.t -= dt;
    if (boss.t <= 0) {
      const mv = boss.def.moves, open = Math.max(1, Math.ceil(mv.length * (1.35 - boss.hp / boss.max))), k = mv[boss.n++ % Math.min(mv.length, Math.max(2, open))];
      const two = k.split('+'); view.boss.move = two[0]; view.boss.act = 1; g.sfx('roar', 0.7); two.forEach((m, j) => (j ? after(0.8, MOVES[m]) : MOVES[m]())); boss.t = every(6.2, 7.4) * (boss.hp < boss.max * 0.35 ? 0.72 : 1);
    }
  }

  // ---------- rules: each one runs every step while its layer is being dug ----------
  const RUN = {
    hour(dt) {
      const s = S.hour ||= { t: 14, on: false }; s.t -= dt;
      if (s.t <= 0) { s.on = !s.on; s.t = s.on ? 12 : 26; if (s.on) { g.sfx('survive', 0.6, 1.3); g.banner(t('ALTIN SAAT!', 'HORA DOURADA!'), t('12 saniye boyunca elle taşıdığın yük 4 kat para eder', 'Cargas que você leva pagam 4x por 12 segundos'), 'win', 2); } }
      state.gold = s.on ? 1 : 0; if (s.on) { M.hand *= 4; say(t('Altın saat: yükler 4 kat', 'Hora dourada: cargas pagam 4x'), s.t / 12, 'good', 6); } else say(t(`Altın saate ${Math.ceil(s.t)} sn`, `Hora dourada em ${Math.ceil(s.t)}s`), 1 - s.t / 26);
    },
    chain() { const n = S.chain || 0; M.vein *= Math.min(3, 0.8 + 0.25 * n); say(n ? t(`Zincir ${n}: sıradaki damara koş`, `Corrente ${n}: corra para o próximo veio`) : t('Bir damar bul, zincir başlasın', 'Ache um veio para começar a corrente'), n ? clamp(vein.t / 7, 0, 1) : 0, n ? 'good' : '', 2); },
    dark() { state.dark = 1; },
    temper() { M.anger *= 3; },
    stuck() { M.cool *= 0.06; M.heat *= 0.8; if (state.heat > 0.55) say(t('Soğumak için yükü boşalt', 'Descarregue para esfriar'), state.heat, 'bad', 3); },
    runner(dt) {
      const s = S.runner ||= { t: 10 }; if (!chest.on && (s.t -= dt) <= 0) { s.t = every(16); g.addChest(); }
      if (chest.on) {
        const d = dist(chest) || 1, sp = d < 3.6 ? 2.5 + hard : 0.5; let x = chest.x + (chest.x - scoop.x) / d * sp * dt, z = chest.z + (chest.z - scoop.z) / d * sp * dt; const e = Math.hypot((x - FLD.cx) / 5, (z - FLD.cz) / 4.3);
        if (e > 1) { const a = Math.atan2(z - FLD.cz, x - FLD.cx) + 1.6 * dt * (S.runner.w ||= rng() < 0.5 ? 1 : -1); x = FLD.cx + Math.cos(a) * 4.9; z = FLD.cz + Math.sin(a) * 4.2; }
        chest.x = x; chest.z = z; say(t('Kaçak sandık! Peşinden koş', 'Baú fujão! Corra atrás'), 0, 'good', 4);
      }
    },
    spark(dt) {
      const s = S.spark ||= { x: 0, z: 0, t: 0, cd: 0, next: 5 }; s.cd -= dt;
      if (Math.hypot(scoop.x - s.x, scoop.z - s.z) > 0.9) { s.x = scoop.x; s.z = scoop.z; s.t = 0; } else if (over() && !g.frozen()) s.t += dt;
      const lim = 1.15 - 0.25 * hard; if (over() && (s.next -= dt) <= 0) { s.next = every(5, 7); s.t = lim + 1; } if (s.t > 0.5) say(t('Kıpırda! Yıldırım seni arıyor', 'Mexa-se! O raio está atrás de você'), s.t / lim, 'bad', 4);
      if (s.t > lim && s.cd <= 0) { s.cd = 1.4; s.t = 0; bolt(scoop.x, scoop.z); const h = g.hitCount(); after(1.7, () => { if (g.hitCount() === h) score('spark'); }); }
    },
    rain(dt) {
      const s = S.rain ||= { t: 3 }; s.t -= dt;
      if (s.t <= 0) { s.t = every(4.6, 6); const p = spot(0.1); drops.push({ x: p.x, z: p.z, y: 13, t: 2.1, max: 2.1 }); g.sfx('warn', 0.3, 2); }
    },
    ice(dt) {
      M.heat *= 0.4; M.speed *= 1.2; if (S.ice) say(t('Halat buzlu, erken yavaşla', 'Cabo gelado, freie antes'), 0, '', 0);
    },
    wind(dt) { const s = S.wind ||= { t: 5 }; s.t -= dt; if (s.t <= 0) { s.t = every(9, 12); gust(4.2); } },
    spring(dt) {
      const s = S.spring ||= { t: 0, x: 0, z: 0 }; s.t -= dt; if (s.t <= 0) { const p = spot(0.4); s.x = p.x; s.z = p.z; s.t = 22; g.sfx('frost', 0.3, 1.5); }
      s.in = dist(s) < 2.5; mark(s.x, s.z, 2.5, '#5cf2ff'); if (s.in) { M.heat *= 0; M.heatAdd -= 0.35; say(t('Pınardasın, kepçe soğuyor', 'Na fonte a caçamba esfria'), 0, 'good', 2); } else M.heat *= 1.8;
    },
    volatile(dt) {
      const s = S.volatile ||= { t: 0 }; if (state.load <= 0) { s.t = 0; return; }
      const lim = 7 - 1.2 * hard; s.t += dt; say(t(`Yük ${Math.max(0, lim - s.t).toFixed(1).replace('.', ',')} sn sonra patlar`, `A carga explode em ${Math.max(0, lim - s.t).toFixed(1).replace('.', ',')}s`), s.t / lim, s.t > lim * 0.6 ? 'bad' : '', 5);
      if (s.t >= lim) { s.t = 0; fx.explode(scoop.x, scoop.y - 0.6, scoop.z, 1.4); g.sfx('bomb', 0.9, 1.2); g.drop(1, t('Yük patladı!', 'A carga explodiu!')); score('volatile', 0); }
    },
    hidden(dt) {
      const s = S.hidden ||= { t: 3 }; if (!chest.on && (s.t -= dt) <= 0) { s.t = every(12); g.addChest(true); }
      if (chest.on) { chest.hidden = true; const d = dist(chest), k = clamp(1 - d / 8, 0, 1); say(d < 1.9 ? t('Yanıyor! Tam burayı kaz', 'Pegando fogo! Cave bem aqui') : d < 3.4 ? t('Sıcak, çok yakın', 'Quente, bem perto') : d < 5.2 ? t('Ilık', 'Morno') : t('Soğuk, uzaktasın', 'Frio, está longe'), k, d < 3.4 ? 'good' : '', 4); }
    },
    sleepy(dt) {
      const s = S.sleepy ||= { t: 12 }; if (g.crew() < 1) return; s.t -= dt;
      if (s.t <= 0) { M.robotSpeed = 0; say(t('Robotlar uyudu, dolu yükle uyandır', 'Os robôs dormem, acorde-os com uma carga cheia'), 0, 'bad', 4); if ((s.z = (s.z || 0) - dt) < 0) { s.z = 1.6; const r = robots[Math.floor(rng() * robots.length)]; if (r) g.float(r.x, r.y + 1.5, r.z, 'Zzz', 'robot'); } } else { M.robot *= 1.8; say(t(`Robotlar ${Math.ceil(s.t)} sn daha uyanık`, `Robôs acordados por ${Math.ceil(s.t)}s`), s.t / 14); }
    },
    light() { say(t('Işığın altında kaz', 'Cave debaixo da luz'), 0, '', 0); },
    crust(dt) { const s = S.crust ||= { t: 0 }; if (s.t > 0) { s.t -= dt; M.dig *= 1.25; say(t('Kabuk kırıldı, hızlı kaz', 'Crosta quebrada, cave rápido'), s.t / 8, 'good', 3); } else { M.dig *= 0.42; say(t('Sert kabuk: kusursuz kepçeyle kır', 'Crosta dura: quebre com uma carga perfeita'), 0, 'bad', 1); } },
    solo() { M.robotSpeed = 0; say(t('Robotlar izinde, onların payı da senin', 'Robôs de folga, a parte deles é sua'), 0, 'good', 0); },
    shift(dt) { M.robot *= 4; const s = S.shift ||= { t: 6 }; s.t -= dt; if (s.t <= 0 && robots.length) { s.t = every(5.5, 7.5); const up = robots.filter(r => !r.down), r = up[Math.floor(rng() * up.length)]; if (r) rock(r.x, r.z, 1.7, 1.3); } const d = robots.filter(r => r.down).length; if (d) say(t(`${d} robot devrildi, kaldır`, `Robôs caídos: ${d}. Levante-os`), 0, 'bad', 4); },
    row(dt) { const s = S.row ||= { t: 6 }; s.t -= dt; if (s.t <= 0) { s.t = every(9, 11); line(6); } },
    gate(dt) { const s = S.gate ||= { t: 5, open: true, since: 9 }; s.t -= dt; s.since += dt; if (s.t <= 0) { s.open = !s.open; s.t = s.open ? 4.2 : 3 + 0.8 * hard; s.since = 0; g.sfx(s.open ? 'coin' : 'deny', 0.4, 0.8); } view.lidOn = true; view.lid = s.open ? 0 : 1; say(s.open ? t('Kapak açık, boşalt', 'Tampa aberta, descarregue') : t(`Kapak ${Math.ceil(s.t)} sn sonra açılır`, `A tampa abre em ${Math.ceil(s.t)}s`), s.open ? s.t / 4.2 : 1 - s.t / 3.8, s.open ? 'good' : 'bad', 3); },
    pole(dt) { const s = S.pole ||= { a: rng() * TAU }; s.a += dt * 0.32; s.x = FLD.cx + Math.cos(s.a) * 3.9; s.z = FLD.cz + Math.sin(s.a * 1.7) * 3.1; view.pole.on = true; view.pole.x = s.x; view.pole.z = s.z; s.in = dist(s) < 2.6; mark(s.x, s.z, 2.6, '#ff6ad5'); if (s.in) { M.dig *= 1.7; say(t('Mıknatıs cevheri çekiyor', 'O ímã puxa o minério'), 0, 'good', 2); } },
    heavy() { M.speed *= 1 - 0.58 * clamp(state.load / g.D.cap, 0, 1); },
    leak(dt) { if (!state.lowered && state.load > 0) { g.leak(0.1 * dt); say(t('Yük dökülüyor, huniye koş', 'A carga está vazando, corra para o funil'), state.load / g.D.cap, 'bad', 3); } },
    order(dt) {
      const s = S.order ||= { t: 5, left: 0 }; s.t -= dt;
      if (s.left > 0) { say(t(`Sipariş: ${s.left} yük kaldı, ${Math.ceil(s.t)} sn`, `Pedido: faltam ${s.left}, ${Math.ceil(s.t)}s`), s.t / s.max, s.t < 6 ? 'bad' : 'good', 5); if (s.t <= 0) { s.left = 0; s.t = every(9); g.toast(t('Sipariş kaçtı, yenisi yolda', 'Pedido perdido, já vem outro'), 'danger'); } } else if (s.t <= 0) { s.left = 3; s.max = s.t = 21 - 3 * hard; g.sfx('achievement', 0.5, 1.2); g.toast(t('Acil sipariş: 3 dolu yük teslim et', 'Pedido urgente: entregue 3 cargas cheias'), 'win'); } else say(t('Yeni sipariş bekleniyor', 'Esperando um novo pedido'));
    },
    combo() { M.comboStep *= 3; if (g.W.comboTime === 1) M.comboTime *= 0.5; }, // where the law already halves it, a quarter would be over before the next load
    gas() { while (gases.filter(q => q.life === Infinity).length < 2) addGas(); },
    tired() { const s = S.tired ||= { spots: [] }; s.now = s.spots.some(p => dist(p) < 2.1); if (s.now) { M.dig *= 0.35; if (over()) say(t('Bu toprak yorgun, yer değiştir', 'Este chão cansou, mude de lugar'), 0, 'bad', 3); } for (const p of s.spots) mark(p.x, p.z, 2, '#6b5a7a', 0.6); },
    ghost() { if (!ghosts.some(q => q.life === Infinity)) addGhost(); },
    tide(dt) { const s = S.tide ||= { t: 9 }; s.t -= dt; if (s.t <= 0) { s.t = every(15, 19); startTide(); } },
    meteor(dt) {
      const s = S.meteor ||= { t: 3 }; s.t -= dt;
      if (s.t <= 0) { s.t = every(1.9, 2.8); const aim = rng() < 0.45, p = aim ? { x: scoop.x + scoop.vx * 0.3, z: scoop.z + scoop.vz * 0.3 } : spot(0.05); rock(p.x, p.z, 1.6, 1.45); const h = g.hitCount(); after(1.9, () => score('meteor', g.hitCount() === h ? 1 : 0)); }
    },
    quake(dt) { const s = S.quake ||= { t: 9, rich: 0 }; s.t -= dt; if (s.rich > 0) { s.rich -= dt; M.hand *= 1.8; say(t('Deprem zengin maden çıkardı: yükler 1,8 kat', 'O tremor revelou minério rico: cargas pagam 1,8x'), s.rich / 7, 'good', 2); } if (s.t <= 0) { s.t = every(15, 19); startQuake(); } },
  };

  // parts that a rule or a guardian may have started
  function stepShared(dt) {
    for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; if ((l.t -= dt) <= 0) { later.splice(i, 1); if (state.phase === 'play' && !g.frozen()) l.fn(); } }
    wind.t = Math.max(0, wind.t - dt); wind.k += ((wind.t > 0 ? 1 : 0) - wind.k) * Math.min(1, dt * 3); if (wind.k < 0.01) wind.k = 0;
    if (wind.t > 0) { say(t('Rüzgâr esiyor, karşı koy', 'Está ventando, puxe contra o vento'), wind.t / 4.2, 'bad', 3); fx.gust?.(wind.x, wind.z, dt); }
    if (tide.warn > 0) { tide.warn -= dt; say(t('Lav yükseliyor, kepçeyi kaldır', 'A lava sobe, levante a caçamba'), 1 - tide.warn / 2.2, 'bad', 7); if (tide.warn <= 0) tide.t = 3.4; }
    else if (tide.t > 0) { tide.t -= dt; if (state.lowered && !g.frozen()) { tide.clean = false; M.heatAdd += 0.95; } say(t('Lav yüksek, yukarıda bekle', 'A lava está alta, fique no ar'), tide.t / 3.4, 'bad', 7); if (tide.t <= 0) { if (tide.clean) score('tide'); tide.t = 0; } }
    tide.up = tide.t > 0 || (tide.warn > 0 && tide.warn < 1) ? 0.85 : 0;
    if (quake.warn > 0) { quake.warn -= dt; say(t('Deprem geliyor, kepçeyi boşalt', 'Vem tremor, esvazie a caçamba'), 1 - quake.warn / 1.7, 'bad', 7); if (quake.warn <= 0) { quake.t = 2.4; g.sfx('angry', 0.8, 0.6); } }
    else if (quake.t > 0) { quake.t -= dt; g.shake(0.12); say(t('Yer sarsılıyor', 'O chão está tremendo'), quake.t / 2.4, 'bad', 7); if (!g.frozen() && state.load > 0 && (quake.next -= dt) <= 0) { quake.next = 0.7; quake.clean = false; g.drop(0.4, t('Deprem yükü döktü', 'O tremor derrubou a carga')); } if (quake.t <= 0) { quake.t = 0; if (quake.clean) score('quake'); if (S.quake) S.quake.rich = 7; } }
    for (let i = gases.length - 1; i >= 0; i--) {
      const c = gases[i]; if ((c.life -= dt) <= 0) { gases.splice(i, 1); continue; }
      c.a += dt * (0.22 + 0.12 * i); const tx = FLD.cx + Math.cos(c.a) * 3.8, tz = FLD.cz + Math.sin(c.a * 1.4 + i * 2) * 3.2; c.x += (tx - c.x) * dt * 0.5; c.z += (tz - c.z) * dt * 0.5; mark(c.x, c.z, c.r, '#b8ff3a', 0.8);
      if ((c.puff -= dt) <= 0) { c.puff = 0.13; fx.cloud?.(c.x, g.ground(c.x, c.z), c.z, c.r); }
      if (dist(c) < c.r + 0.2 && !g.frozen()) { M.heatAdd += 0.5; M.heat *= 1.5; S.gassed = true; say(t('Gazın içindesin, çık', 'Você está no gás, saia daí'), 0, 'bad', 6); }
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const q = ghosts[i]; if ((q.life -= dt) <= 0) { ghosts.splice(i, 1); continue; }
      q.k += ((q.rest > 0 ? 0.35 : 1) - q.k) * Math.min(1, dt * 3); q.y += (g.ground(q.x, q.z) + 1.5 - q.y) * Math.min(1, dt * 4); if (g.frozen()) continue; if (q.rest > 0) { q.rest -= dt; continue; }
      const d = dist(q) || 1, sp = 2.5 + 1.1 * hard; q.x += (scoop.x - q.x) / d * sp * dt; q.z += (scoop.z - q.z) / d * sp * dt; if (d < 3) say(t('Ruh çok yakın, kaç', 'O espírito está perto, fuja'), 0, 'bad', 5);
      if (d < 1.05) { q.rest = 3; const a = rng() * TAU; q.x = FLD.cx + Math.cos(a) * 7; q.z = FLD.cz + Math.sin(a) * 6; score('ghost', 0); g.sfx('comboLost', 0.8, 0.7); g.drop(0.6, t('Ruh yükünü döktü', 'O espírito derrubou sua carga')); }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i]; p.t -= dt; const q = 1 - p.t / p.max, y = g.ground(p.x, p.z); p.y = y + (1 - q * q) * 14; mark(p.x, p.z, 1.6 + (1 - q) * 1.2, '#ffe27a');
      if (p.t > 0) continue; drops.splice(i, 1);
      if (Math.hypot(scoop.x - p.x, scoop.z - p.z) < 1.9 && !state.stunned) { g.gift(0.55); fx.burst({ x: p.x, y: y + 1, z: p.z }, '#ffe27a', 26, 1.2); g.sfx('vein', 0.8, 1.2); g.float(p.x, y + 2, p.z, t('YAKALADIN!', 'PEGOU!'), 'crit'); score('rain'); } else fx.burst({ x: p.x, y: y + 0.4, z: p.z }, '#ffe27a', 9, 0.7);
    }
  }

  const E = {
    M, relics, view, has, get goal() { return goal; }, get have() { return have; }, get rules() { return rules; }, get boss() { return boss; }, get wind() { return wind; }, S: () => S,
    mult: () => relicMult(relics),
    enter(i) {
      layer = i; rules = rulesAt(i); S = {}; law = lawAt(i); hard = Math.min(1, i / 100); age = 0; goal = goalOf(i); have = relics.has(i) ? goal.n : 0; boss = null; later.length = gases.length = ghosts.length = drops.length = 0;
      wind.t = wind.k = 0; tide.t = tide.warn = tide.up = 0; quake.t = quake.warn = 0; if (view.boss.on || music >= 0) { g.cam?.(false); g.track?.(false, 0); } music = -1; view.boss.on = false; view.boss.mode = ''; view.pole.on = view.lidOn = false; view.lid = 0; state.dark = state.gold = 0; state.rules = rules; for (const m of marks) m.on = false;
      const bits = rules.map(r => RULES[r][0]); state.goal = { text: goal.text, have, n: goal.n, relic: relicAt(i), done: have >= goal.n }; state.ruleText = bits.join(' + '); state.law = law;
    },
    // called once a step, before the scoop moves
    step(dt) {
      for (const k in M) M[k] = k === 'heatAdd' ? 0 : 1; for (const m of marks) m.on = false; said ||= state.event; said.text = ''; said.k = 0; said.kind = ''; sayP = -1; state.dark = 0; state.gold = 0;
      if (state.phase !== 'play') { view.boss.on = view.boss.on && (state.phase === 'done' || state.phase === 'cinematic'); view.lid = 0; later.length = 0; return; }
      age += dt; const wait = state.cleared; // a cleared layer keeps its rules, only the guardian does not come back
      if (law) for (const k in law.m) M[k] *= law.m[k];
      for (const r of rules) { M.hand *= PAY[r] || 1; if (r !== 'boss') RUN[r](dt); }
      for (const r of g.W.rules) if (extra(r)) RUN[r](dt);
      stepShared(dt); if (!wait || boss) stepBoss(dt);
      const G = state.goal; G.have = have; G.done = relics.has(layer); state.boss = boss && !boss.dead ? { name: boss.def.name, star: boss.def.star, hp: clamp(boss.hp / boss.max, 0, 1), rage: raging } : null;
    },
    // where the scoop really heads for, given where the player points
    aim(x, z, dt) {
      if (state.phase !== 'play') return null;
      const hop = Math.hypot(x - HOP.x, z - HOP.z) < 1.8;
      if (has('ice')) { const s = S.ice ||= { x: scoop.x, z: scoop.z, vx: 0, vz: 0 }; s.vx += (24 * (x - s.x) - 3.4 * s.vx) * dt; s.vz += (24 * (z - s.z) - 3.4 * s.vz) * dt; const v = Math.hypot(s.vx, s.vz), m = g.D.speed * 1.3; if (v > m) { s.vx *= m / v; s.vz *= m / v; } s.x += s.vx * dt; s.z += s.vz * dt; x = s.x; z = s.z; }
      if (wind.k > 0) { const k = wind.k * (hop ? 1.45 : 2.3); x += wind.x * k; z += wind.z * k; }
      if (S.pole && !hop) { const dx = S.pole.x - x, dz = S.pole.z - z, d = Math.hypot(dx, dz); if (d < 4.6 && d > 0.1) { const k = 0.42 * (1 - d / 4.6) + 0.12; x += dx * k; z += dz * k; } }
      E.ax = x; E.az = z; return E;
    },
    ax: 0, az: 0,
    lava: () => tide.up,
    canDump: () => !(S.gate && !S.gate.open),
    robotWork: () => (has('solo') ? 0 : has('shift') ? 2.6 : has('sleepy') ? 1.4 : 1), // shift: they carry 4 times, but the bombs keep part of the crew on the ground
    // ---------- hooks ----------
    onLift(f) { // a scoop leaves the ground with f of its room filled
      if (f < 0.6) return; if (S.spring?.in) score('spring'); if (S.pole?.in) score('pole');
      const s = S.tired; if (s) { if (!s.now) { score('tired'); S.fresh = true; } s.spots.push({ x: scoop.x, z: scoop.z }); if (s.spots.length > 3) s.spots.shift(); }
      if (has('light') && S.lit > S.dug * 0.5) S.carryLit = true; S.lit = S.dug = 0;
    },
    onDug(got, lit) { if (has('light')) { S.dug = (S.dug || 0) + got; if (lit) S.lit = (S.lit || 0) + got; } },
    onDeliver(f, full, perfect) {
      if (S.hour?.on) score('hour'); if (has('stuck')) { state.heat = 0; score('stuck'); } if (wind.t > 0) score('wind'); score('volatile'); if (S.gate && S.gate.since < 1.3) score('gate');
      if (f >= 0.97) score('heavy'); if (f >= 0.65) score('leak'); if (full) score('solo'); if (!S.gassed) score('gas'); S.gassed = false; score('ghost'); if (S.carryLit) { S.carryLit = false; score('light'); }
      const s = S.sleepy; if (s && full) { if (s.t <= 0) { s.t = 14; score('sleepy'); g.sfx('robotFix', 0.7); } }
      const o = S.order; if (o && o.left > 0 && f >= 0.8 && --o.left === 0) { o.t = every(8); score('order'); pay(20, HOP.x, HOP.y + 1, HOP.z, t('Sipariş tamam', 'Pedido completo')); }
      if (boss && !boss.dead) hurt(f * (perfect ? 2 : 1), true);
    },
    onRobot() { hurt(0.03, false); },
    onBlast() { hurt(3, true); },
    onStorm(v) { hurt(v, true); },
    onCombo(n) { best('combo', n); },
    onPerfect() { if (has('temper')) { g.calm(0.16); score('temper'); } if (goal.id === 'ice') score('ice'); if (goal.id === '') score(''); if (S.crust || has('crust')) { (S.crust ||= { t: 0 }).t = 8; score('crust'); fx.explode?.(scoop.x, g.ground(scoop.x, scoop.z), scoop.z, 0.9); } },
    onMelt() { score('stuck', 0); },
    onVein() { if (state.dark) score('dark'); if (has('chain')) { S.chain = (S.chain || 0) + 1; best('chain', S.chain); vein.t = 0.05; } },
    onVeinGone() { if (has('chain')) { S.chain = 0; if (goal.id === 'chain') score('chain', 0); } },
    veinSpot() { // a chain goes on close by, so it can be reached in time
      if (!has('chain') || !S.chain) return null; let b = null, bd = 9; for (let k = 0; k < 8; k++) { const p = spot(0.3), d = Math.abs(Math.hypot(p.x - vein.x, p.z - vein.z) - 3.4); if (d < bd) { bd = d; b = p; } } return b;
    },
    veinLife: () => (has('chain') && S.chain ? 7 - 1.5 * hard : 0),
    // the wandering light is a vein that never stops
    drift(dt) { if (!has('light') || field.remaining < 0.03) return false; const a = (S.la = (S.la ?? rng() * TAU) + dt * (0.34 + 0.16 * hard)); vein.on = true; vein.royal = false; vein.r = 1.5; vein.budget = vein.total = g.D.cap; vein.t = 9; vein.x = FLD.cx + Math.cos(a) * 3.9; vein.z = FLD.cz + Math.sin(a * 1.6) * 3; return true; },
    onChest() { if (has('runner')) score('runner'); if (has('hidden')) score('hidden'); },
    onFix() { score('shift'); },
    chestPay: () => (has('runner') || has('hidden') ? 0.6 : 1), chestHidden: () => has('hidden'),
    hold: () => tide.t > 0 || (tide.warn > 0 && tide.warn < 1.2) || quake.t > 0 || quake.warn > 0, // the autopilot waits these out
    pilot() { if (S.spring) return S.spring; if (S.pole) return S.pole; if (S.tired) { for (let k = 0; k < 6; k++) { const p = spot(0.3); if (!S.tired.spots.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 2.6)) return p; } } return null; },
    pilotEvery: () => (has('spark') ? 1.1 : 5), follow: () => has('light'),
    fast: () => !!(boss && boss.dead), fighting: () => !!(boss && !boss.dead) || (has('boss') && !boss && !state.cleared),
  };
  state.event = { text: '', k: 0, kind: '' }; state.goal = { text: '', have: 0, n: 1, relic: '', done: false }; state.boss = null; state.dark = 0; state.gold = 0; state.rules = []; state.law = null;
  return E;
}

import { POS, UPGRADES, SKILLS, HEART, MAX_LAYER, STAR, layerAt, lgMass, lgValue, priceOf, lgPrice, lgSum, levelsFor, starOf, pace, leap, pressure, novaNeed, novaDust, novaQuick, lawFx, drawLaws } from './config.js';
import { nodeOf, ringIds, ringNeed, treeFx, lgNode, bounded } from './magma.js';
import { SAVE_VERSION, readSave, writeSave, clearSave, sanitize, blankSave, encodeSave } from './save.js';
import { unit, lg, lgAdd, pow, coinU, treeU, handU, crewU, coin, essence, fmt, fmtLg, zerosLg, roadNeed, roadStepLg, zeroName } from './numbers.js';
import { createEvents } from './events.js';
import { COUNT, bossAt } from './atlas.js';
import { packDeep, readDeep } from './deep.js';
import { createPower, POWER_ACH, ULT } from './power.js';
import { dayKey, dayBefore, dailyTasks, dailyText, dailyEssence, setPay, DAY } from './daily.js';
import { createStars, starText, metalUp } from './ach.js';
import { LAWS, lawPace, universeName } from './adlar.js';
import { offered, skyOf } from './evren.js';
import { ruleOf, ruleFx, drawRules, boostOf, famOf, BOOST_IDS, CHEST_BOOSTS } from './kurallar.js';
import { MASTERY, ULT_NAME, reachOf, payOf, gainText, addText } from './ustalik.js';

export const TUNE = {
  cap0: 10, capGrow: 1.13, hover: 4.7, low: 3.1,
  speed: 11, craneSpeed: 0.045, craneDig: 0.03, digTime: 0.98, digTimeMin: 0.55, taperFrom: 0.85, taper: 0.55, minWindow: 0.14,
  sweet: 0.92, grace: 0.02, perfect: 0.25, comboStep: 0.08, comboMax: 10, comboTime: 9, comboFill: 0.9,
  coolRate: 0.5, armorCool: 0.1, overHeat: 2.5, stun: 2.2,
  veinMult: 5, veinBudget: 0.42, veinR: 1.25, royalChance: 0.12, royalMult: 2.5,
  refGrow: 1.12, robotCarry: 1.7, robotGrow: 1.2, idleShare: 0.05,
  angerTime: 118, angerDig: 0.0085, eruptTime: 14, bombWarn: 1.4, geyserWarn: 1.1, hitLoss: 0.6, hitHeat: 0.35,
  chestSeconds: 45, doneWait: 1.5, tail: 0.06, tailFirst: 0.13, tailRate: 0.0085, tailRateFirst: 0.013, dynLoads: 3, dynShare: 0.6, magnetTime: 1.5,
  essK: 0.22, essP: 0.195, winEssence: 1.5, regrow: 0.6, offline: 0.4, offlineMax: 8 * 3600,
  chestAt: [0.88, 0.64, 0.4, 0.16], chestR: 1.5, chestDig: 0.45, chestPay: 10, boostHand: 2, boostHeat: 0.3, boostRobot: 3, boostFire: 3, taskPay: 40,
  crew: 12, craneTop: 40, craneHand: 1.09, model: 1.3, liftShare: 0.3, liftAlone: 0.8, autoWait: 2.5, autoSpeed: 0.8,
};

const HOP = POS.hopper, FLD = POS.field;
const DROP = { x: 6.45, z: 2.55 }, PIER = { x: 2.95, z: 2.06 }; // robots cross on the gangway between these two
const UP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const SK = Object.fromEntries(SKILLS.map(u => [u.id, u]));
const TUT = ['move', 'dig', 'release', 'unload'];
const MAX_ROBOTS = 14;
const UNIT = { might: 'ganhos', scoop: 'à mão', robots: 'carga robô', tornado: 'tornado', eye: 'veios', phoenix: 'fênix', luck: 'baús', focus: 'perfeito', dream: 'ausente', swift: 'velocidade', cool: 'frescor', crew: 'robôs', chain: 'combo', arcane: 'recarga' };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d) => (Number.isFinite(v) ? v : d);

const tenth = v => 'x' + (v < 100 ? String(Math.round(v * 10) / 10).replace('.', ',') : fmt(v));
export { fmt };
const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`; };

const ACH = [
  ['first', 'Primeira Carga', 'Entregue sua primeira carga', g => g.L.deliveries >= 1],
  ['perfect1', 'Na Mosca', 'Faça sua primeira carga perfeita', g => g.L.perfects >= 1],
  ['perfect50', 'Olho Clínico', 'Faça 50 cargas perfeitas', g => g.L.perfects >= 50],
  ['perfect500', 'Mão de Joalheiro', 'Faça 500 cargas perfeitas', g => g.L.perfects >= 500],
  ['streak5', 'Como um Relógio', 'Faça 5 cargas perfeitas seguidas', g => g.L.bestStreak >= 5],
  ['streak12', 'Metrônomo', 'Faça 12 cargas perfeitas seguidas', g => g.L.bestStreak >= 12],
  ['combo5', 'Aquecendo as Mãos', 'Chegue a um combo de 5', g => g.L.bestCombo >= 5],
  ['combo10', 'Ninguém Te Segura', 'Chegue a um combo de 10', g => g.L.bestCombo >= 10],
  ['combo18', 'Sinfonia do Guindaste', 'Chegue a um combo de 18', g => g.L.bestCombo >= 18],
  ['vein10', 'Siga a Luz', 'Cave 10 veios brilhantes', g => g.L.veins >= 10],
  ['vein150', 'Detetive de Veios', 'Cave 150 veios brilhantes', g => g.L.veins >= 150],
  ['royal', 'Colher Real', 'Cave um veio real', g => g.L.royals >= 1],
  ['melt', 'Ops, Virou Sopa', 'Derreta a caçamba pela primeira vez', g => g.L.overheats >= 1],
  ['ouch', 'Caiu uma Pedra na Minha Cabeça', 'Leve sua primeira pancada', g => g.L.hits >= 1],
  ['survive', 'Nem um Arranhão', 'Passe por uma erupção sem levar pancada', g => g.L.cleanEruptions >= 1],
  ['survive20', 'Dança na Lava', 'Passe por 20 erupções sem levar pancada', g => g.L.cleanEruptions >= 20],
  ['brave', 'Só Mais um Dia de Trabalho', 'Faça 3 entregas durante uma erupção', g => g.L.braveBest >= 3],
  ['robot1', 'Oi, Lata Velha', 'Compre seu primeiro robô', g => g.L.robotsBought >= 1],
  ['fix10', 'Hospital de Robôs', 'Conserte 10 robôs', g => g.L.robotFixes >= 10],
  ['boom', 'A Arte do Bum', 'Exploda 10 dinamites', g => g.L.dynamites >= 10],
  ['ice', 'Patinação no Vulcão', 'Use a Onda Gélida 10 vezes', g => g.L.frosts >= 10],
  ['layer3', 'Diamantes à Vista', 'Chegue à Caverna de Diamante', g => g.bestLayer >= 2],
  ['heart', 'Viagem ao Coração', 'Chegue ao Coração do Vulcão', g => g.bestLayer >= 4],
  ['win', 'A Lava Obedece', 'Limpe o Coração do Vulcão', g => g.L.wins >= 1],
  ['prestige', 'Renascimento', 'Exploda o vulcão pela primeira vez', g => g.runs >= 1],
  ['prestige10', 'Vício em Erupções', 'Exploda o vulcão 10 vezes', g => g.runs >= 10],
  ['chest1', 'O Que Tinha Dentro?', 'Abra seu primeiro baú do tesouro', g => g.L.chests >= 1],
  ['chest50', 'Caça aos Baús', 'Abra 50 baús do tesouro', g => g.L.chests >= 50],
  ['daily1', 'Expediente do Dia', 'Complete as três missões de um dia', g => g.L.dailies >= 1],
  ['daily7', 'Sete Dias, Sete Noites', 'Complete as missões por 7 dias seguidos', g => g.L.dailyBest >= 7],
  ['deep6', 'Abaixo do Coração', 'Chegue à Fornalha de Rubi', g => g.bestLayer >= 5],
  ['deep10', 'Centro da Terra', 'Chegue ao Núcleo da Terra', g => g.bestLayer >= 9],
  ['deep15', 'Fora do Mapa', 'Chegue à Camada 15', g => g.bestLayer >= 14],
  ['auto60', 'Chefia de Poltrona', 'Deixe o piloto automático trabalhar por 1 hora', g => g.L.autoTime >= 3600],
  ['robot20', 'Mestre da Mecânica', 'Leve seus robôs ao Modelo 5', g => g.model >= 4],
  ['zero20', 'Vinte Zeros', 'Ganhe um total de 20 zeros', g => g.L.earned >= 1e20],
  ['zero50', 'A Calculadora Desistiu', 'Ganhe um total de 50 zeros', g => g.L.earned >= 1e50],
  ['zero100', 'Mineração Googol', 'Ganhe um total de 100 zeros', g => g.L.earned >= 1e100],
  ['deep25', 'Isso Não Tem Fundo', 'Chegue à Camada 25', g => g.bestLayer >= 24],
  ['deep50', 'Metade do Caminho', 'Chegue à Camada 50', g => g.bestLayer >= 49],
  ['deep100', 'Conheça o Espírito do Vulcão', 'Chegue à Camada 100', g => g.bestLayer >= 99],
  ['boss1', 'Quem Acordou Isso Aí?', 'Derrote seu primeiro guardião', g => g.L.bosses >= 1],
  ['boss10', 'Domador de Guardiões', 'Derrote 10 guardiões', g => g.L.bosses >= 10],
  ['relic1', 'Primeira Peça do Museu', 'Encontre sua primeira relíquia', g => g.relics >= 1],
  ['relic10', 'Enchendo a Vitrine', 'Encontre 10 relíquias', g => g.relics >= 10],
  ['relic50', 'Diretoria do Museu', 'Encontre 50 relíquias', g => g.relics >= 50],
  ['relic100', 'Coleção Completa', 'Encontre todas as 100 relíquias', g => g.relics >= 100],
  ...POWER_ACH,
];
const LIFE = ['earned', 'deliveries', 'perfects', 'bestStreak', 'bestCombo', 'veins', 'royals', 'overheats', 'hits', 'eruptions', 'cleanEruptions', 'braveBest', 'robotsBought', 'robotFixes', 'dynamites', 'frosts', 'magnets', 'wins', 'playTime', 'purchases', 'bestDelivery', 'essenceTotal', 'chests', 'dailies', 'dailyBest', 'zeroBest', 'autoTime', 'bosses', 'ults', 'ultBest', 'birds', 'lgEarned', 'lgDelivery', 'lgEssence'];

const TOP = 1e300; // every sum stays a finite number
const AMPLE = 250, LEFT = 150, unitFor = (l, u) => (l - u > AMPLE ? Math.ceil((l - LEFT) / 3) * 3 : u); // see fit()
const shifter = z => { const a = 10 ** Math.round(z / 2), b = 10 ** (z - Math.round(z / 2)); return v => v * a * b; }; // v * 10^z in two steps, because 10^z alone may be too small for a double
const nullUI = new Proxy({}, { get: (_, k) => (k === 'isBlocking' ? () => false : () => undefined) });

export function createGame({ world, fx, field, audio, ui = null, rng = Math.random, headless = false, persist = !headless, now = () => Date.now() }) {
  let UI = ui || nullUI;
  const pointer = { x: FLD.cx, z: FLD.cz, down: false, active: true, moves: 0 };
  const L = Object.fromEntries(LIFE.map(k => [k, 0]));
  const up = {}, tree = {};
  for (const u of UPGRADES) up[u.id] = 0;

  const state = {
    money: 0, moneyPerSec: 0, essence: 0, essenceGain: 0, canPrestige: false, layer: 0, progress: 0, load: 0, cap: TUNE.cap0, fill: 0, heat: 0,
    stunned: false, frost: 0, combo: 0, comboMax: TUNE.comboMax, comboTime: 0, comboMult: 1, anger: 0, erupting: false, eruptLeft: 0,
    phase: 'title', mutator: null, rule: null, runs: 0, runTime: 0, upgrades: {}, skills: {}, tree: {}, scoopScreen: { x: 0, y: 0, visible: false },
    achievements: ACH.map(a => ({ id: a[0], name: a[1], desc: a[2], done: false })), settings: blankSave().settings, stats: {}, fps: 60, armorNeed: null,
    cleared: false, won: false, paused: false, perfect: false, sweet: TUNE.sweet, digging: false, lowered: false, danger: false, tutAt: { x: 0, y: 0 }, bestLayer: 0, vent: 0, pressure: 0, drop: 1, boost: null, boostLeft: 0,
    daily: { tasks: [], done: 0, streak: 0, all: false, set: 0, reward: 1, next: [] }, stars: null, fresh: 0,
    // at: the layer (from 1) of this universe that opens the Süpernova, next: the one after it. dust: log10 of what stardust multiplies all income by now, gain: log10 of how much a Süpernova would multiply it once more, faster: by what share new layers get shorter; u: the number of this universe (evren.js: its sky and its name), best: its own record
    nova: { n: 0, u: 0, name: '', best: 0, open: false, at: 50, next: 100, dust: 0, gain: 0, faster: 0, laws: [], picks: null },
  };
  for (const u of UPGRADES) state.upgrades[u.id] = { level: 0, cost: u.cost, lgCost: 0, can: false, open: !u.opens, star: 0, from: 0, goal: STAR, value: '', next: '', unit: '', note: '' };
  for (const s of SKILLS) state.skills[s.id] = { unlocked: s.layer === 0, cd: 0, cdMax: s.cooldown, active: 0 };

  // derived values, recomputed only when something is bought or reset
  const D = { cap: 10, speed: 10, dig: 10, radius: 1.45, scale: 1, heat: 1, cool: 0.5, robots: 0, carry: 1, walk: 2, value: 1, hand: 1, comboTime: 9, bombs: 1, window: 0.14, mass: 1250, lift: 1, pay: 1 };

  // The universe, see save.js. bestLayer is the record of all universes, `deep` the record of this one, W what its laws do
  let nova = blankSave().nova, deep = 0, W = lawFx();
  let time = 0, runEarned = 0, bestLayer = 0, bestWin = 0, pendingMut = null, tut = 0, tutShown = undefined, tutT = 0, veinT = 0, moved = 0, slept = 0, doneT = 0, doneV = 0, tailSaid = false;
  let lesson = null, lessonT = 0, lessonN = {}, clicks = 0, pressT = 0, early = 0, pileT = 0; // tips that answer a mistake, see teach()
  let bonus = 0, rich = 0, over = 0, stunT = 0, heatWarned = false, blockDig = false, wasDown = false, wasPress = false, engaged = false, dugPress = 0, perfectLoad = false, streak = 0;
  let comboT = 0, anger = 0, eruptT = 0, eruptHits = 0, eruptDeliv = 0, bombsLeft = 0, bombT = 0, angryWarned = false, invuln = 0, lavaY = 0;
  let frostT = 0, magnetT = 0, frostVis = 0, geyserCd = 6, openT = 0, digFx = 0, clinkT = 0, pulseT = 0, magFx = 0;
  let cineT = 0, cineCb = null, cineEnd = 0, layerTime = 0, saveT = 0, secT = 0, secAcc = 0, ema = 0, emaN = 0, dust = 0, sweep = 0, hazardId = 1, denyT = 0, owed = 0;
  let lastWall = now(), angerSent = -1, frostSent = -1, lavaSent = -1, lastX = 0, lastZ = 0;

  const scoop = { x: 2.6, y: TUNE.hover, z: 2.2, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, svx: 0, svz: 0 };
  const craneArg = { x: 0, y: 0, z: 0, sway: { x: 0, z: 0 }, heat: 0, stunned: false, open: 0 };
  const chest = { on: false, x: 0, y: 0, z: 0, hp: 1, next: 0, hidden: false, extra: false }, chestArg = { x: 0, y: 0, z: 0, on: false, shake: 0 };
  let boostT = 0, boostId = '', chestHit = 0, daily = { d: '', t: [], streak: 0, last: '', n: 0 };
  const boosted = id => boostT > 0 && boostId === id;
  const vein = { on: false, x: 0, y: 0, z: 0, r: TUNE.veinR, budget: 0, total: 1, t: 2.5, royal: false };
  const veinArg = { x: 0, y: 0, z: 0, r: 1, on: false, color: '#ffffff' };
  const magArg = { x: 0, y: 0, z: 0, r: 3, on: false };
  const dripArg = { x: 0, y: 0, z: 0, rate: 0 };
  const P1 = { x: 0, y: 0, z: 0 }, P2 = { x: 0, y: 0, z: 0 };
  const scoopPos = { x: 0, y: 0, z: 0 }, scoopFn = () => scoopPos;
  const hopTop = { x: HOP.x, y: HOP.y + 0.35, z: HOP.z }, refIn = { x: POS.refinery.x - 0.9, y: POS.refinery.y + 1.6, z: POS.refinery.z + 0.8 };
  const hazards = Array.from({ length: 40 }, () => ({ on: false, kind: '', id: 0, x: 0, z: 0, r: 1.5, t: 0, warn: 1, done: false }));
  const fuse = { on: false, x: 0, y: 0, z: 0, t: 0 };
  const loops = { dig: -1, crane: -1, lava: -1, magnet: -1, tornado: -1 };
  const robotPool = Array.from({ length: MAX_ROBOTS }, (_, i) => ({ x: DROP.x, y: 0, z: DROP.z, ry: 0, carry: 0, down: false, walk: 0, i, st: 0, t: 0, tx: 0, tz: 0, units: 0, downT: 0, via: false }));
  const robots = [];
  const pays = [];

  const game = {
    state, actions: null, pointer, update, start, getSnapshot, load, clickAt, tapScreen, hold, save, fmt,
    project: null, aspect: () => 1.7, loadView: null, onSetting: null, // optional hooks set by main
    flow: dt => pw.flow(dt), get scene() { return pw.scene; },
    get ui() { return UI; }, set ui(v) { UI = v || nullUI; tutShown = undefined; },
    debug: { D, L, up, get ev() { return ev; }, tree, vein, chest, scoop, hazards, robots, pays, get runEarned() { return runEarned; }, get bonus() { return bonus + more(rich, D.lgVein); }, fit, unit, pending, robotRate, refresh, get time() { return time; }, get pw() { return pw; }, get nova() { return nova; }, get deep() { return deep; }, get W() { return W; } },
  };

  // ---------- helpers ----------
  const sfx = (n, v = 1, pitch = 1, x = 2) => audio.sfx(n, { v, pitch, pan: clamp((x - 1.5) / 12, -0.8, 0.8) });
  const shake = p => { if (state.settings.shake) world.shake(state.settings.reducedMotion ? p * 0.35 : p); };
  // the rule of this volcano (kurallar.js): had = how often each was picked, R = what the present one does, B = what the chests hold by now
  let had = {}, R = ruleFx(); const B = state.boosts = Object.fromEntries(BOOST_IDS.map(id => [id, boostOf(id)]));
  function setRule() { const id = state.mutator, rank = Math.max(0, (had[id] || 1) - 1); if (id === R.id && rank === R.rank) return; R = ruleFx(id, rank); state.rule = ruleOf(id, rank); }
  const layer = () => layerAt(state.layer), below = () => layerAt(state.layer + 1), bottom = () => state.layer >= MAX_LAYER;
  let F = treeFx(tree); // what the tree does, see magma.js
  const robotMax = () => Math.min(TUNE.crew, MAX_ROBOTS - F.crew); // the platform holds this many; every robot bought after that is a better model for the whole crew
  const model = () => Math.max(0, up.robots - robotMax());
  const ground = (x, z) => Math.max(0, fin(field.heightAt(x, z), 0));
  function floatAt(x, y, z, text, kind) {
    const s = game.project ? game.project(x, y, z) : state.scoopScreen;
    if (s) UI.float(s.x, s.y, text, kind);
  }
  const ev = createEvents({
    state, D, get W() { return W; }, scoop, field, fx, rng, vein, chest, robots, HOP, FLD, sfx, shake, ground, hazard, clearHazards, addChest, float: floatAt, frozen: () => frostT > 0, auto: () => auto.on, crew: () => robots.length,
    hitCount: () => L.hits, bestLayer: () => bestLayer, banner: (...a) => UI.banner(...a), toast: (...a) => UI.toast(...a), calm: v => { anger = Math.max(0, anger - v); },
    drop(k, text) { if (state.load > 0) { floatAt(scoop.x, scoop.y + 1.3, scoop.z, text, 'bad'); fx.splash(scoopPos, 0.9); } dropLoad(k); },
    leak(k) { state.load *= 1 - k; bonus *= 1 - k; rich *= 1 - k; }, gift(k) { state.load = Math.min(D.cap, state.load + D.cap * 0.25); bonus += D.cap * k; },
    bonus(sec, x, y, z, text) { const v = Math.max(1, Math.round(chestBase() * sec)); P1.x = x; P1.y = y; P1.z = z; payStream(P1, hopTop, '#ffd75a', 26, { spread: 1.4, arc: 2, time: 1 }, v, 'bonus'); fx.coinBurst(P1, 26); floatAt(x, y + 1.2, z, `${text ? text + ' ' : ''}+${coin(v)}`, 'crit'); },
    scene: (name, at, sec, end) => pw.play(name, at, sec, end), cue: (sec, fn) => pw.cue(sec, fn), cam: on => world.cam?.boss?.(on), track: (on, k) => audio.setBoss?.(on, k),
    shot(b, big) { P2.x = b.x; P2.y = b.y || 3.6; P2.z = b.z; fx.stream(hopTop, P2, field.pickColor(), big ? 16 : 9, { spread: 0.6, arc: 3, time: 0.45 }); fx.burst(P2, big ? '#fff2b0' : '#ffb02e', big ? 30 : 16, big ? 1.6 : 1.1); sfx('bossHurt', big ? 1 : 0.7, 1, b.x); world.cam?.punch?.(big ? 0.8 : 0.45); },
    burst(x, y, z) { fx.nova?.(x, y, z + 1, '#ffd27a', 1); fx.confetti(); world.flash?.('#fff2d0', 0.6); shake(1); pw.slow(0.35, 0.4); world.miner.cheer(); P1.x = x; P1.y = y; P1.z = z + 1; fx.coinBurst(P1, 40); },
    bossDown(name) { L.bosses++; UI.banner(`Derrotado: ${name}!`, 'O resto do monte é seu e voa todo para o funil', 'win', 3.4); },
    relic(a, set) { fx.confetti(); sfx('achievement', 1, 1.1); world.miner.cheer(); UI.banner(`Relíquia: ${a.relic}`, set ? 'Você achou as dez relíquias desta região! Agora ganha 15% a mais para sempre' : `Seu museu já tem ${ev.relics.size}. Agora você ganha 2% a mais para sempre`, 'win', set ? 4.4 : 3); state.relics = [...ev.relics]; refresh(); save(); },
  });
  const loop = (n, v) => { v = Math.round(v * 20) / 20; if (loops[n] !== v) { loops[n] = v; audio.setLoop(n, v); } };
  const pw = createPower({
    state, scoop, scoopPos, world, fx, audio, rng, L, D, get W() { return W; }, get R() { return R; }, B, up, pointer, loop, shake, ground, fmt: coin, UI: () => UI, ev: () => ev, bestLayer: () => bestLayer, deny: () => deny(), refresh: () => refresh(), save: () => save(), deliver: () => deliver(),
    color: () => layer().colors[0], cardName: id => UP[id]?.name || '', project: (x, y, z) => game.project?.(x, y, z), aspect: () => game.aspect(),
    calm() { engaged = false; dugPress = 0; over = 0; stunT = 0; state.heat = 0; clearHazards(); },
    // tears ore out of the hill around the scoop, in loads; whatever a vein or a chest holds comes along
    rip(x, z, r, loads) {
      const m = D.hill, frac = Math.min(loads * D.cap / m, field.remaining); if (!(frac > 0)) return { loads: 0, worth: 0 };
      let q = clamp(fin(field.suck(x, z, r, frac), 0), 0, frac); if (q < frac * 0.9) q += clamp(fin(field.suck(x, z, r * 2.4, (frac - q) * 0.6), 0), 0, frac); // over bare ground the wind still pulls ore in from further away, a little slower
      const got = q * m, keep = rich; rich = 0; mineVein(x, z, r, got); if (got > 0) hitChest(x, z, r, got); const ex = rich; rich = keep;
      return { loads: got / D.cap, worth: more(handPay(got, ex) * ev.M.hand * ULT.pay * state.comboMult, D.lgStorm) };
    },
    throwOre(v, n) { P1.x = scoop.x; P1.y = scoop.y - 1.2; P1.z = scoop.z; payStream(P1, hopTop, field.pickColor(), n, { spread: 1.5, arc: 1.4, time: 0.6, stagger: 0.3 }, v, 'ult'); },
    floatHopper(text, kind = 'money') { floatAt(HOP.x, HOP.y + 1.6, HOP.z, text, kind); },
    addCombo(n) { setCombo(state.combo + n); comboT = D.comboTime * ev.M.comboTime; },
    bonus(sec, x, y, z, l = 0) { const v = Math.max(1, Math.round(more(chestBase() * sec, l))); P1.x = x; P1.y = y; P1.z = z; payStream(P1, hopTop, '#ffd75a', sec > 10 ? 44 : 16, { spread: 1.6, arc: 1.4, time: 1 }, v, 'bonus'); fx.coinBurst(P1, sec > 10 ? 40 : 12); floatAt(x, y + 1, z, '+' + coin(v), 'crit'); },
    boost(id) { boostId = id; boostT = B[id].time; state.boost = id; state.boostLeft = boostT; refresh(); },
  });

  // log10 of the endless part of a card: `grow` per level, doubled at every milestone
  const L2 = Math.log10(2), lgCard = (id, grow, l = up[id]) => l * Math.log10(grow) + starOf(l) * L2;
  // The four late cards: every level helps one side income a little, every milestone doubles all income. So the tornado, the veins and the chests never outrun digging.
  const lgSoft = (id, l = up[id]) => 0.4 * Math.log10(1 + 0.25 * l), lateStars = () => (starOf(up.storm) + starOf(up.vein) + starOf(up.focus) + starOf(up.luck)) * L2;
  function refresh() {
    setRule(); const T = TUNE, s = up.scoop, giant = R.cap > 1, cut = R.id === 'giant'; F = treeFx(tree);
    // everything without an end is summed as log10; convert() turns it into plain numbers
    D.lgCap = Math.log10(T.cap0 * R.cap * W.share) + lgCard('scoop', T.capGrow);
    D.lgCarry = Math.log10(T.robotCarry * W.carry) + R.lgCarry + lgCard('belt', T.robotGrow) + model() * Math.log10(T.model) + starOf(up.robots) * L2 + F.robots;
    D.lgHand = Math.max(0, up.crane - T.craneTop) * Math.log10(T.craneHand) + starOf(up.crane) * L2 + F.scoop + Math.log10(R.hand);
    D.lgWorth = lgCard('refinery', T.refGrow) + lateStars() + F.might + road * L2 + R.lgAll + (boosted('fire') ? lg(T.boostFire) + B.fire.pay : 0) + Math.log10((1 + 0.01 * achCount()) * ev.mult() * W.all * W.ore * (pw.lifted ? 1 : W.calm)) + pw.lgMult() + (nova.n ? lgAdd(0, nova.dust) : 0);
    D.scale = Math.min(1.7, (1 + 0.6 * (1 - Math.exp(-s / 16))) * (giant ? 1.12 : 1));
    D.radius = 1.45 * D.scale;
    const cr = 1 + T.craneSpeed * Math.min(up.crane, T.craneTop);
    D.speed = Math.min(34, T.speed * cr * F.speed * (cut ? R.speed : 1)) * W.speed * (cut ? 1 : R.speed); // Dev Kepçe has always been slower only below the top speed
    D.dig = W.dig * R.dig / Math.max(T.digTimeMin, T.digTime / (1 + T.craneDig * Math.min(up.crane, T.craneTop)));
    D.heat = F.heat * W.heat * R.heat / (1 + T.armorCool * up.armor) * 2 ** Math.max(-3, starOf(layer().armor) - starOf(up.armor)); // a layer that asks for a milestone of armour is as much hotter as the milestone helps
    D.cool = T.coolRate * (1 + 0.03 * Math.min(up.armor, 400));
    D.robots = Math.min(MAX_ROBOTS, Math.min(up.robots, robotMax()) + F.crew);
    D.walk = Math.min(4.6, 2.1 * (1 + 0.035 * up.belt));
    D.lgVein = lg((1 + (T.veinMult - 1) * R.gem) * W.gem / W.ore - 1) + R.lgVein + F.eye + lgSoft('vein'); // ore in a vein pays the plain price and this bonus
    D.comboTime = (T.comboTime + F.chain) * W.comboTime * R.comboTime;
    D.lgPerfect = lg(T.perfect) + R.lgPerfect + F.focus + lgSoft('focus');
    mastery(); D.lgStorm = F.tornado + lgSoft('storm') + D.ult.pay + R.lgStorm; D.lgBird = F.phoenix + R.lgBird; D.lgLuck = F.luck + lgSoft('luck') + R.lgChest; // what the tornado, the phoenix and a chest pay
    D.bombs = Math.min(2.2, R.bombs * W.bombs);
    convert();
    state.cap = D.cap;
    state.comboMax = T.comboMax + 2 * Math.min(5, tree.chain || 0);
    for (const k of SKILLS) state.skills[k.id].cdMax = k.cooldown * F.cd * R.cd;
    world.crane.setScale(D.scale);
    syncRobots();
    describe();
    afford();
  }
  // the stars of the abilities (ustalik.js): D[id].k = how much further it reaches, D[id].pay = log10 of what it pays more; the texts are for the screen
  function mastery() {
    for (const id in MASTERY) {
      const r = stars.rows.find(q => q.id === MASTERY[id].fam), s = id === 'ult' ? state.ult : state.skills[id], m = D[id] ||= { n: -1, k: 1, pay: 0, told: 0 }; s.have = r.have; s.goal = r.goal;
      m.pay = payOf(r.star) + (id === 'ult' ? 0 : R.lgSkill); if (m.n === r.star) continue;
      m.n = s.star = r.star; m.k = reachOf(id, m.n); s.gain = m.n ? gainText(id, m.n, SK[id]?.duration) : ''; s.more = addText(id, m.n + 1);
    }
    for (const id of BOOST_IDS) { const r = stars.rows.find(q => q.id === famOf(id)); if (B[id].star !== r.star) Object.assign(B[id], boostOf(id, r.star)); B[id].have = r.have; B[id].goal = r.goal; }
  }
  // Plain numbers from the logs, in the floating units of numbers.js. The scoop and the crew each have their own, because deep down one is astronomically stronger than the other.
  function convert() {
    const T = TUNE, crew = ev.robotWork() * W.work * R.work, part = W.share * R.cap * R.hand, lgTeam = lg(D.robots / robotTrip()) + D.lgCarry;
    // a crew far too strong for its layer still needs a while: loads keep their full worth, only the mound does not vanish at once
    // Deep down the crew is astronomically stronger than one scoop. So the scoop works at the pace of the crew (lift): a load by hand always counts, however deep the layer.
    // how long the layer lasts is pace()'s to say: `need` is how much stronger the mound is than everything that digs
    const lift = Math.max(0, lg((crew ? T.liftShare : T.liftAlone) * 4.2 * part) + lgTeam - D.lgCap), pay = Math.max(D.lgHand, lift) + lg(W.pay) + R.lgPay;
    D.lgPush = D.lgCap + lift; // what one load of the scoop moves
    const push = lgAdd(D.lgPush - lg(4.2), lg(crew) + lgTeam); D.lgNeed = lgMass(state.layer) + lg(W.mass) - push;
    D.lgMound = lg(pace(D.lgNeed, state.layer, deep, state.vent, bestLayer, nova.n, W.time)) + push;
    D.lgCoin = D.lgWorth + lgValue(state.layer); // money for one unit of ore
    D.cap = unit.H ? handU(D.lgCap) : Math.round(pow(D.lgCap) * 10) / 10; D.carry = crewU(D.lgCarry); D.push = crewU(D.lgPush); D.mass = crewU(D.lgMound);
    D.hill = handU(D.lgMound - lift); // the whole mound in the measure of the scoop
    D.worth = coinU(D.lgCoin + unit.M); D.handWorth = coinU(D.lgCoin + pay + unit.H); D.lgPay = pay;
    D.value = pow(D.lgWorth); D.hand = pow(D.lgHand); D.lift = pow(lift); D.pay = pow(pay); // for the tests and the balance tools
  }
  // v times a bonus that has no end, given as log10
  const more = (v, l) => (l < 200 && v < 1e100 ? v * 10 ** l : v > 0 ? pow(lg(v) + l) : 0);
  // what ore in the scoop pays; the share from glowing veins is kept apart until here, because its bonus has no end
  const handPay = (ore, gem) => ore * D.handWorth + more(gem * D.handWorth, D.lgVein);
  // Keeps every amount far from the end of a double. When one kind outgrows its unit, the unit grows and every amount of that kind in play is rescaled in the same moment.
  // Runs only where nobody holds an amount in a local variable: before a step, after loading and at the start of a run.
  function fit(test) {
    const extra = Math.max(0, D.lgVein + Math.max(0, D.lgStorm, D.lgPerfect), D.lgBird, D.lgLuck, R.lgClean) + B.gold.pay + D.frost.pay + D.magnet.pay + D.dynamite.pay;
    let U = unitFor(Math.max(lg(Math.max(state.money, runEarned)) + unit.U, D.lgCoin + Math.max(D.lgMound, D.lgCap + D.lgPay) + extra), unit.U), H = unitFor(D.lgCap, unit.H), M = unitFor(D.lgMound, unit.M), E = unitFor(Math.max(lg(state.essence) + unit.E, lgGain), unit.E);
    if (test) ({ U, H, M, E } = { ...unit, ...test }); // the tests move a unit by hand: the game must go on exactly as before
    if (U === unit.U && H === unit.H && M === unit.M && E === unit.E) return false;
    if (U !== unit.U) {
      const f = shifter(unit.U - U); state.money = f(state.money); runEarned = f(runEarned); state.moneyPerSec = f(state.moneyPerSec); ema = f(ema); secAcc = f(secAcc); dust = f(dust); doneV = f(doneV); for (const p of pays) { p.total = f(p.total); p.paid = f(p.paid); p.share = f(p.share); } pw.rescale(f);
      game.debug.spent = f(game.debug.spent); for (const id in game.debug.by) game.debug.by[id] = f(game.debug.by[id]);
    }
    if (H !== unit.H) { const f = shifter(unit.H - H); state.load = f(state.load); bonus = f(bonus); rich = f(rich); vein.budget = f(vein.budget); vein.total = f(vein.total); }
    if (M !== unit.M) { const f = shifter(unit.M - M); for (const r of robots) r.units = f(r.units); }
    if (E !== unit.E) state.essence = shifter(unit.E - E)(state.essence);
    unit.U = U; unit.H = H; unit.M = M; unit.E = E; refresh(); preview();
    return true;
  }
  function achCount() { stars.sync(); return stars.percent; } // percent of extra income from all achievements and stars

  function describe() {
    const T = TUNE, U = state.upgrades;
    const set = (id, value, next, word, note) => {
      const u = U[id], l = up[id]; u.level = l; u.star = starOf(l); u.from = u.star * STAR; u.goal = u.from + STAR; u.lgCost = lgPrice(UP[id], l); u.cost = priceOf(UP[id], l, unit.U); u.value = value; u.next = next; u.unit = word; u.note = note; u.open = bestLayer >= (UP[id].opens || 0);
    };
    const pct = (v, d = 0) => (v * 100).toFixed(d).replace('.', ',') + '%', times = l => (l < 2 ? tenth(10 ** l) : 'x' + fmtLg(l)), S = id => starOf(up[id] + 1) * L2;
    // a level must be seen to help: when two values read alike, percentages get more digits and factors show what the level adds
    const two = (a, b) => { let d = 0; while (d < 4 && pct(a, d) === pct(b, d)) d++; return [pct(a, d), pct(b, d)]; };
    const adds = g => { const v = Math.expm1(g * Math.LN10); return '+' + pct(v, clamp((v >= 0.01) - Math.floor(Math.log10(v * 100)), 0, 12)); };
    const grow = (id, f, a, b, word, note) => { const x = f(a), y = f(b); set(id, x, x === y && b > a ? adds(b - a) : y, word, note); };
    grow('scoop', fmtLg, D.lgCap, D.lgCap - lgCard('scoop', T.capGrow) + lgCard('scoop', T.capGrow, up.scoop + 1), 'carga', 'Mais minério por viagem');
    const hand = l => Math.max(0, l - T.craneTop) * Math.log10(T.craneHand) + starOf(l) * L2;
    if (up.crane >= T.craneTop) grow('crane', times, hand(up.crane), hand(up.crane + 1), 'valor', 'O guindaste chegou à velocidade máxima. Agora cada nível valoriza as cargas que você leva');
    else set('crane', pct(1 + T.craneSpeed * up.crane), pct(1 + T.craneSpeed * (up.crane + 1)), 'velocidade', 'Anda e cava mais rápido');
    // past level 40 the percentage hardly moves, so the card shows how many times longer the scoop holds out
    const hold = l => Math.log10(1 + T.armorCool * l) + starOf(l) * L2;
    if (up.armor >= 40) grow('armor', times, hold(up.armor), hold(up.armor + 1), 'resistência', needArmor() ? `A próxima camada pede Nv. ${below().armor}` : 'A caçamba demora mais a esquentar');
    else set('armor', ...two(1 - 10 ** -hold(up.armor), 1 - 10 ** -hold(up.armor + 1)), 'frescor', needArmor() ? `A próxima camada pede Nv. ${below().armor}` : 'A caçamba demora mais a esquentar');
    state.model = model();
    const crew = l => Math.max(0, l - robotMax()) * Math.log10(T.model) + starOf(l) * L2;
    if (up.robots >= robotMax()) grow('robots', times, crew(up.robots), crew(up.robots + 1), 'força', 'A plataforma está cheia. Agora cada compra melhora a equipe toda em um modelo');
    else set('robots', String(D.robots), String(D.robots + 1), 'robôs', 'Carrega minério por conta própria');
    grow('belt', fmtLg, D.lgCarry, D.lgCarry - lgCard('belt', T.robotGrow) + lgCard('belt', T.robotGrow, up.belt + 1), 'carga', D.robots ? 'Os robôs levam mais, e mais rápido' : 'Compre um robô primeiro');
    grow('refinery', l => 'x' + fmtLg(l), lgCard('refinery', T.refGrow), lgCard('refinery', T.refGrow, up.refinery + 1), 'valor', 'Todo minério vende por mais');
    const u2 = l => starOf(l) * L2, soft = (id, word, note) => grow(id, times, lgSoft(id) + u2(up[id]), lgSoft(id, up[id] + 1) + u2(up[id] + 1), word, note);
    soft('storm', 'tornado', 'O Tornado de Lava rende mais. A cada 25 níveis, todos os seus ganhos dobram'); soft('vein', 'veios', 'Veios brilhantes valem mais. A cada 25 níveis, todos os seus ganhos dobram'); soft('focus', 'perfeito', 'Cargas perfeitas pagam mais. A cada 25 níveis, todos os seus ganhos dobram'); soft('luck', 'baús', 'Os baús trazem mais dinheiro. A cada 25 níveis, todos os seus ganhos dobram');
    // the tree: every open ring, and the way to the next one
    let open = 1; const sum = r => ringIds(r).reduce((n, id) => n + (tree[id] || 0), 0); while (sum(open - 1) >= ringNeed(open - 1)) open++;
    const have = sum(open - 1), N = state.treeNext ||= { have: 0, need: 0 }; N.have = have; N.need = ringNeed(open - 1); state.treeOpen = open;
    for (let r = 0; r < open; r++) for (const id of ringIds(r)) {
      const n = nodeOf(id), l = tree[id] || 0, q = state.tree[id] ||= {}; q.level = l; q.star = starOf(l); q.from = q.star * STAR; q.goal = q.from + STAR; q.lgCost = lgPrice(n, l); q.cost = priceOf(n, l, unit.E);
      const early = n.top && l < n.top, v = m => (early ? (id === 'crew' ? String(m) : id === 'chain' ? `+${m} s` : id === 'cool' ? pct(1 - 0.93 ** m) : pct(id === 'arcane' ? 1 - bounded(n, m) : 1 + bounded(n, m))) : times(lgNode(n, m)));
      q.value = v(l); q.next = early && l + 1 > n.top ? times(lgNode(n, l + 1)) : v(l + 1); q.unit = early ? UNIT[id] : UNIT[n.kind]; if (!early && q.next === q.value) q.next = adds(lgNode(n, l + 1) - lgNode(n, l));
    }
    state.drop = dropOf(); state.pressure = state.layer < bestLayer ? 0 : pressure(state.layer, state.vent); // known ground has none
    state.armorNeed = needArmor() && (state.cleared || state.progress > 0.4) ? below().armor : null;
  }
  function afford() {
    for (const u of UPGRADES) { const s = state.upgrades[u.id]; s.can = s.open && state.money >= s.cost; }
    for (const id in state.tree) { const s = state.tree[id]; s.can = state.essence >= s.cost; }
  }
  // Until the first load is in the hopper nothing can go wrong: the scoop neither spills nor melts and the volcano sleeps.
  const training = () => tut < 4 && L.deliveries === 0;
  const firstFloor = () => state.layer === 0 && bestLayer === 0 && state.runs === 0;
  // How much a first-time player has earned; the HUD opens its parts by it. Everyone who has been deeper sees everything.
  const setFresh = () => { state.fresh = bestLayer > 0 || state.runs > 0 ? -1 : L.earned; };
  // layers seen before are known ground: no armour is asked for on the way back down, and it grows back by itself
  const needArmor = () => !bottom() && state.layer >= bestLayer && up.armor < below().armor;
  // How many layers the next way down takes. New ground goes one by one; on the way back the crew falls through many at once, and by hand it stops where a treasure is still missing.
  // Below the first hundred only a guardian near the record holds it up: with a stop at every missing treasure the way back to layer 600 took over two hours instead of twelve minutes.
  function dropOf() {
    const i = state.layer, far = bestLayer - i; if (far < 2) return 1;
    const n = Math.min(far, leap(D.lgNeed, i, deep, bestLayer)); if (!auto.on) for (let k = 1; k < n; k++) if ((i + k < COUNT || ((i + k) % 10 === 9 && far - k <= 100)) && !ev.relics.has(i + k)) return k;
    return n;
  }
  const incomeFloor = () => D.push * D.worth * 0.25;
  const chestBase = () => Math.max(ema, incomeFloor());

  // ---------- money ----------
  function earn(v, kind) {
    if (!Number.isFinite(v)) return;
    state.money = Math.min(TOP, state.money + v); runEarned = Math.min(TOP, runEarned + v);
    // the lifetime total: a plain number as long as it fits, its log10 for ever
    const l = lg(v) + unit.U; if (l < 299 && L.lgEarned < 299) { L.earned += v * 10 ** unit.U; L.lgEarned = Math.max(0, lg(L.earned)); } else { L.lgEarned = lgAdd(L.lgEarned, l); L.earned = pow(L.lgEarned); }
    if (kind !== 'bonus') secAcc += v;
    if (L.lgEarned >= roadAt) walkRoad();
    game.debug.by[kind] = (game.debug.by[kind] || 0) + v;
  }
  // ---------- the road of zeros ----------
  let road = 0, roadAt = 10;
  function setRoad() { road = roadStepLg(L.lgEarned); roadAt = roadNeed(road) - 1e-9; state.road = road; state.earned = L.earned; state.lgEarned = L.lgEarned; }
  function walkRoad() {
    setRoad(); const z = roadNeed(road - 1), end = z === 100;
    if (!L.zeroBest || z > L.zeroBest) {
      L.zeroBest = z; fx.confetti(); sfx('survive', 1, end ? 0.9 : 1.1); world.miner.cheer();
      UI.banner(`${z} ZEROS!`, end ? 'Você ganhou um googol. Todos os seus ganhos dobraram de novo' : `Você já ganhou ${zeroName(z)} no total. Agora tudo paga o dobro para sempre`, 'win', end ? 6 : 3.6);
    }
    refresh();
  }
  game.debug.by = {}; game.debug.spent = 0;
  function pending() { let s = 0; for (const p of pays) if (p.on) s += p.total - p.paid; return s; }
  // Money travels with the gems. Whatever fx does, the exact total is paid once.
  function payStream(from, to, color, count, opt, total, kind) {
    if (!(total > 0)) return;
    count = clamp(Math.round(count), 1, total);
    let p = pays.find(q => !q.on);
    if (!p) { p = { on: false, gen: 0 }; pays.push(p); }
    p.on = true; p.gen++; p.total = total; p.paid = 0; p.n = 0; p.count = count; p.kind = kind; p.share = Math.floor(total / count); p.limit = Infinity;
    const gen = p.gen;
    opt.onEach = () => { if (p.on && p.gen === gen) arrive(p); };
    const sec = fx.stream(from, to, color, count, opt);
    p.limit = time + (sec > 0 ? sec : (opt.time || 1) * 2) + 1.5;
  }
  function arrive(p) {
    p.n++;
    const last = p.n >= p.count, v = last ? p.total - p.paid : p.share;
    p.paid += v; earn(v, p.kind);
    if (last) p.on = false;
    if (time - clinkT > 0.04 && p.kind !== 'robot') {
      clinkT = time;
      sfx('clink', 0.75, 1 + 0.9 * (p.n / p.count) + 0.03 * state.combo, HOP.x);
    } else if (p.kind === 'robot' && last) sfx('coin', 0.22, 0.9 + 0.2 * rng(), HOP.x);
    if (time - pulseT > 0.12) { pulseT = time; world.refinery.pulse(); }
  }
  function settle(p) { const v = p.total - p.paid; p.paid = p.total; p.on = false; if (v > 0) earn(v, p.kind); }
  function settleAll() { for (const p of pays) if (p.on) settle(p); }

  // ---------- combo, load ----------
  function setCombo(n) { state.combo = clamp(n, 0, state.comboMax); state.comboMult = 1 + TUNE.comboStep * W.combo * ev.M.comboStep * state.combo; if (state.combo > L.bestCombo) L.bestCombo = state.combo; }
  function loseCombo() {
    if (state.combo >= 2) { sfx('comboLost', Math.min(1, 0.4 + state.combo * 0.06)); floatAt(scoop.x, scoop.y + 1.6, scoop.z, 'Combo perdido', 'bad'); }
    setCombo(0); comboT = 0;
  }
  function dropLoad(k) { state.load *= 1 - k; bonus *= 1 - k; rich *= 1 - k; perfectLoad = false; over = 0; if (state.load < D.cap * 1e-7) { state.load = 0; bonus = 0; rich = 0; } }
  const loadValue = () => more(handPay(state.load + bonus, rich) * ev.M.hand, boosted('gold') ? lg(TUNE.boostHand) + B.gold.pay : boosted('breeze') ? B.breeze.pay : 0);

  function deliver() {
    const f = state.load / D.cap, tail = field.remaining < 0.12, full = f >= TUNE.comboFill || tail;
    if (full && !auto.on) { const c = state.combo; setCombo(c + 1); ev.onCombo(state.combo); comboT = D.comboTime * ev.M.comboTime; if (state.combo > c && state.combo >= 2) { sfx('combo', 0.7, 1 + state.combo * 0.06); floatAt(HOP.x, HOP.y + 2.6, HOP.z, `Combo x${state.combo}`, 'combo'); } }
    const plain = more(loadValue() * state.comboMult, frostT > 0 ? D.frost.pay : 0), total = Math.max(1, Math.round(plain + (perfectLoad ? more(plain, D.lgPerfect) : 0)));
    L.deliveries++; const size = lg(total) + unit.U; if (size > L.lgDelivery) { L.lgDelivery = size; L.bestDelivery = unit.U ? pow(size) : total; }
    if (state.erupting) eruptDeliv++;
    ev.onDeliver(f, full, perfectLoad); pw.onDeliver(full);
    P1.x = scoop.x; P1.y = scoop.y - 0.6; P1.z = scoop.z;
    payStream(P1, hopTop, field.pickColor(), 10 + 26 * Math.min(1, f), { spread: 0.7, arc: 0.6, time: 0.5, stagger: 0.75 }, total, 'hand');
    floatAt(HOP.x, HOP.y + 1.5, HOP.z, '+' + coin(total), more(rich, D.lgVein) + bonus > state.load * 0.5 ? 'crit' : 'money');
    sfx('unload', 0.8, 1, HOP.x);
    if (more(rich, D.lgVein) + bonus > D.cap) { fx.coinBurst(hopTop, 14); world.miner.cheer(); } else if (perfectLoad && state.combo >= 5) world.miner.cheer();
    game.loadView?.jiggle?.(0.6);
    state.load = 0; bonus = 0; rich = 0; over = 0; perfectLoad = false; state.perfect = false; openT = 0.45;
    if (tut === 3 || (tut < 3 && (f >= 0.6 || L.deliveries > 1))) tut = 4;
    setFresh();
  }

  function overheat() {
    if (!auto.on) teach(state.load >= D.cap * 0.85 ? 'late' : 'edge', 7);
    L.overheats++; ev.onMelt();
    fx.burst(scoopPos, '#ff5a1e', 26, 1.2); fx.splash(scoopPos, 1.3);
    sfx('overheat', 1, 1, scoop.x); shake(0.5); world.miner.scared();
    floatAt(scoop.x, scoop.y + 1.4, scoop.z, state.load > 0 ? 'A carga derreteu!' : 'Superaqueceu!', 'bad');
    dropLoad(1); dugPress = 0; stunT = TUNE.stun * R.stun; streak = 0; state.heat = 1;
    loseCombo();
  }

  function hit(kind) {
    if (invuln > 0 || frostT > 0 || pw.lifted) return;
    invuln = 0.9; L.hits++; streak = 0;
    if (state.erupting) eruptHits++;
    fx.splash(scoopPos, 1.2); sfx('hit', 1, 1, scoop.x); shake(kind === 'bomb' ? 0.8 : 0.5); world.miner.scared();
    if (state.load > 0) floatAt(scoop.x, scoop.y + 1.2, scoop.z, R.glass ? 'Carga perdida!' : 'A carga caiu!', 'bad');
    dropLoad(R.glass ? 1 : TUNE.hitLoss);
    game.loadView?.jiggle?.(1.5);
    scoop.svx += (rng() - 0.5) * 4; scoop.svz += (rng() - 0.5) * 4;
    loseCombo();
    state.heat = Math.min(0.96, state.heat + TUNE.hitHeat);
  }

  // ---------- scoop ----------
  function smooth(cur, vel, target, st, max, dt, axis) {
    const w = 2 / st, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    let ch = cur - target; const mc = max * st; ch = clamp(ch, -mc, mc);
    const tgt = cur - ch, tmp = (vel + w * ch) * dt;
    let v = (vel - w * tmp) * e, o = tgt + (ch + tmp) * e;
    if ((target - cur > 0) === (o > target)) { o = target; v = 0; }
    scoop[axis] = fin(o, target); scoop['v' + axis] = fin(v, 0);
  }

  // ---------- autopilot ----------
  // Digs and unloads by itself while the player's hands are off; touching the game takes the scoop back at once.
  const auto = { x: 0, z: 0, down: false, idle: 0, on: false, dig: true, t: 0, fresh: 0, seen: 0, buyT: 0 };
  function stepPilot(dt) {
    if (!state.autoReady && (L.robotsBought > 0 || bestLayer > 1)) { state.autoReady = true; if (!L.autoTime) UI.toast('Piloto automático liberado! Aperte o botão dele e o guindaste cava sozinho quando você solta', 'win'); }
    if (pointer.down || pointer.moves !== auto.seen) { auto.idle = 0; auto.seen = pointer.moves; } else auto.idle += dt;
    const on = state.autoReady && state.settings.auto && auto.idle > TUNE.autoWait;
    if (on !== auto.on) { auto.on = on; auto.dig = state.load < D.cap * 0.5; auto.t = 0; auto.down = false; engaged = false; auto.x = scoop.x; auto.z = scoop.z; state.drop = dropOf(); }
    state.auto = on;
    if (!on) return false;
    L.autoTime += dt; auto.t -= dt; auto.fresh += dt;
    let flee = null; for (const h of hazards) if (h.on && !h.done && Math.hypot(h.x - auto.x, h.z - auto.z) < h.r + 0.9) flee = h;
    const hold = ev.hold(), hint = auto.dig && vein.on && ev.follow();
    if (hint) { auto.x = vein.x; auto.z = vein.z; }
    if (auto.dig) {
      if (hold || state.fill >= 0.88 || state.heat > 0.84 || state.stunned || flee) { auto.dig = false; auto.down = false; }
      else {
        const stuck = auto.fresh > 1.6 && !state.digging;
        if (auto.t <= 0 || stuck) { const p = (chest.on && !chest.hidden && chest) || ev.pilot() || (vein.on && vein) || field.randomPoint(0.3) || field.topPoint(); if (p) { auto.x = fin(p.x, FLD.cx); auto.z = fin(p.z, FLD.cz); } auto.t = chest.on && !chest.hidden ? 0.5 : ev.pilotEvery(); auto.fresh = 0; }
        auto.down = true;
      }
    }
    if (!auto.dig) {
      auto.down = false; auto.x = HOP.x; auto.z = HOP.z;
      if (state.load <= 0 && state.heat < 0.35 && !state.stunned && !hold) { auto.dig = true; auto.t = 0; }
    }
    return true;
  }
  // spends the money on the best step up; what the next layer needs comes first
  function stepAutoBuy(dt) {
    if (!state.settings.auto || !state.settings.autoBuy || !state.autoReady || state.phase !== 'play' || (auto.buyT += dt) < 0.6) return;
    auto.buyT = 0; const U = state.upgrades, need = state.armorNeed ? U.armor.cost : 0, purse = lg(state.money) + unit.U;
    for (const u of UPGRADES) if (U[u.id].open && U[u.id].lgCost < purse - 3) { const n = levelsFor(u, up[u.id], purse - 1.5); if (n > 1) buy(u.id, n, true); } // far too rich for single steps
    for (let k = 0; k < 8; k++) {
      let best = Infinity, pick = null;
      for (const u of UPGRADES) if (U[u.id].open) best = Math.min(best, U[u.id].cost);
      if (need && state.money >= U.armor.cost) pick = 'armor';
      else for (const id of ['scoop', 'refinery', 'robots', 'belt', 'crane', 'armor', 'storm', 'vein', 'focus', 'luck']) { const u = U[id]; if (u.open && u.cost <= state.money && u.cost <= best * 2.5 && (!need || u.cost < need * 0.2)) { pick = id; break; } }
      if (!pick || !buy(pick, state.money > U[pick].cost * 1e9 ? 10 : 1, true)) break; // far behind its purse (a rebirth deep down) it buys in tens
    }
  }

  function stepScoop(dt) {
    const play = state.phase === 'play', title = state.phase === 'title';
    let px = fin(pointer.x, FLD.cx), pz = fin(pointer.z, FLD.cz);
    if (title) { px = FLD.cx + 4.2 * Math.cos(time * 0.35); pz = FLD.cz + 2.4 * Math.sin(time * 0.5); }
    const self = play && stepPilot(dt); if (self) { px = auto.x; pz = auto.z; }
    const to = play && ev.aim(px, pz, dt); if (to) { px = to.ax; pz = to.az; }
    px = clamp(px, POS.reach.minX, POS.reach.maxX); pz = clamp(pz, POS.reach.minZ, POS.reach.maxZ);
    const press = self ? auto.down : play && pointer.down && pointer.active !== false;
    if (self) blockDig = false; else if (press && !wasPress) blockDig = clickAt(pointer.x, pointer.z);
    if (!press) blockDig = false;
    if (training() && !self) { if (press) pressT += dt; else { if (pressT > 0 && pressT < 0.4 && state.fill < 0.2) { if (++clicks > 1) teach('hold', 6); } else if (pressT > 0) clicks = 0; pressT = 0; } }
    wasPress = press;
    // a press outside the mound only steers; a press far from the scoop travels first, then digs (one finger is enough)
    const inBed = ((px - FLD.cx) / 7.4) ** 2 + ((pz - FLD.cz) / 6.4) ** 2 < 1;
    if (!press || blockDig || !inBed) engaged = false; else if (!engaged && Math.hypot(px - scoop.x, pz - scoop.z) < 1.5) { engaged = true; dugPress = 0; }
    const storm = pw.lifted; if (storm) engaged = false; // the tornado hangs under the raised scoop, nobody digs
    const down = engaged && stunT <= 0;
    if (stunT > 0) { stunT -= dt; if (stunT <= 0) { stunT = 0; state.heat = Math.min(state.heat, 0.3); } }
    state.stunned = stunT > 0; state.lowered = down;

    const vmax = storm ? Math.max(ULT.speed, D.speed * 0.8) : D.speed * ev.M.speed * (down ? 0.42 : 1) * (state.stunned ? 0.45 : 1) * (title ? 0.4 : self ? TUNE.autoSpeed : 1), ovx = scoop.vx, ovz = scoop.vz, ox = scoop.x, oz = scoop.z;
    // speed limit is applied to the 2D direction, so diagonals are not faster
    const dx = px - scoop.x, dz = pz - scoop.z, d = Math.hypot(dx, dz) || 1;
    smooth(scoop.x, scoop.vx, px, storm ? 0.24 : 0.13, Math.max(0.6, vmax * Math.abs(dx) / d), dt, 'x');
    smooth(scoop.z, scoop.vz, pz, storm ? 0.24 : 0.13, Math.max(0.6, vmax * Math.abs(dz) / d), dt, 'z');
    moved += Math.hypot(scoop.x - ox, scoop.z - oz);
    const surf = ground(scoop.x, scoop.z), rim = Math.max(surf + 0.3, 0.55);
    const craneK = 1 + 0.02 * Math.min(up.crane, TUNE.craneTop);
    smooth(scoop.y, scoop.vy, down ? rim : storm ? ULT.y : TUNE.hover + (title ? 0.25 * Math.sin(time) : 0), (down ? 0.15 : storm ? 0.3 : 0.2) / craneK, 34, dt, 'y');
    // sway: damped pendulum pushed by trolley acceleration
    const k = 40, c = 4.4, ax = (scoop.vx - ovx) / dt, az = (scoop.vz - ovz) / dt;
    scoop.svx += (-k * scoop.sx - c * scoop.svx - ax * 0.2) * dt; scoop.svz += (-k * scoop.sz - c * scoop.svz - az * 0.2) * dt;
    scoop.sx = clamp(scoop.sx + scoop.svx * dt, -0.34, 0.34); scoop.sz = clamp(scoop.sz + scoop.svz * dt, -0.34, 0.34);
    if (Math.abs(scoop.svx) > 12) scoop.svx *= 0.5; if (Math.abs(scoop.svz) > 12) scoop.svz *= 0.5;
    scoopPos.x = scoop.x; scoopPos.y = scoop.y; scoopPos.z = scoop.z;

    // digging
    const contact = down && scoop.y <= rim + 0.35, bed = surf > 0.03;
    let digging = false;
    if (contact) {
      const f = state.load / D.cap;
      let rate = D.dig * ev.M.dig * (f >= TUNE.taperFrom || over > 0 ? Math.min(TUNE.taper, (1 - TUNE.sweet) / TUNE.minWindow / D.dig) : 1);
      let want = rate * dt * D.cap;
      if (f < 1 && (bed || field.remaining < 0.03)) {
        const room = D.cap - state.load, need = Math.min(want, room);
        const got = dig(scoop.x, scoop.z, surf - 0.62 * D.scale, D.radius * (1 + 0.8 * clamp(1 - field.remaining / 0.24, 0, 1)), need);
        if (got > 0) { digging = true; dugPress += got; }
        if (want > room && got >= room * 0.999) { state.load = D.cap; over += (want - room) / D.cap; }
      } else if (f >= 1) { over = Math.min(0.2, over + want / D.cap); digging = true; }
      if (f < 1 && state.load >= D.cap * 0.9999) { state.load = D.cap; sfx('full', 0.8, 1, scoop.x); }
    }
    if (training()) over = 0;
    state.digging = digging;

    // heat
    if (stunT > 0) state.heat = Math.max(0.3, state.heat - 0.32 * dt);
    else if (frostT > 0) state.heat = Math.max(0, state.heat - 0.6 * dt);
    else if (down && scoop.y < TUNE.low + surf) {
      const h = layer().heatRate * D.heat * ev.M.heat * clamp(1.22 - 0.09 * surf, 0.85, 1.22) * (over > 0 ? TUNE.overHeat : contact ? (firstFloor() ? (bed ? 0.85 : 0.3) : 1) : 0.4) * (boosted('breeze') ? TUNE.boostHeat : 1);
      state.heat = training() ? Math.min(0.6, state.heat + h * dt) : state.heat + h * dt;
      if (state.heat >= 1) overheat();
      else if (state.heat > 0.72 && !heatWarned) { heatWarned = true; sfx('hot', 0.8, 1, scoop.x); }
    } else state.heat = Math.max(0, state.heat - D.cool * ev.M.cool * dt);
    if (ev.M.heatAdd && stunT <= 0 && frostT <= 0) { state.heat = Math.max(0, state.heat + ev.M.heatAdd * dt); if (state.heat >= 1) overheat(); }
    if (state.heat < 0.5) heatWarned = false;

    // release
    if (wasDown && !down && dugPress > 0 && stunT <= 0) {
      const f = state.load / D.cap; ev.onLift(f);
      if (over > TUNE.grace) { streak = 0; perfectLoad = false; floatAt(scoop.x, scoop.y + 1, scoop.z, 'Transbordou!', 'bad'); teach('late', 6); }
      else if (f >= TUNE.sweet) markPerfect();
      else if (state.load > 0) { perfectLoad = false; if (f < 0.9) streak = 0; }
      dugPress = 0;
      if (tut <= 2 && f >= 0.6) tut = 3;
      else if (tut <= 2 && f > 0.05) { if (early++ < 1 && f < 0.6) teach('more', 5); else tut = 3; }
    }
    if (!down) over = 0;
    wasDown = down;

    if (play && magnetT > 0) magnetPull(dt);

    // unload
    if (openT > 0) openT -= dt;
    if (play && !down && stunT <= 0 && state.load > 0 && ev.canDump() && scoop.y > TUNE.hover - 1.6 && Math.hypot(scoop.x - HOP.x, scoop.z - HOP.z) < 1.7) deliver();

    // dig sparkle, limited rate
    digFx -= dt;
    if (digging && digFx <= 0) {
      digFx = 0.09;
      P1.x = scoop.x + (rng() - 0.5) * D.radius; P1.z = scoop.z + (rng() - 0.5) * D.radius; P1.y = surf + 0.2;
      fx.burst(P1, over > 0 ? '#ff7a2a' : field.pickColor(), over > 0 ? 5 : 3, 0.5);
      sfx('dig', 0.35, 0.85 + 0.5 * Math.min(1, state.load / D.cap), scoop.x);
      game.loadView?.jiggle?.(0.12);
    }
    loop('dig', digging ? 0.6 + 0.4 * Math.min(1, state.load / D.cap) : 0);
    loop('heat', state.stunned ? 0 : clamp((state.heat - 0.45) / 0.55, 0, 1));
    loop('crane', clamp(Math.hypot(scoop.vx, scoop.vz) / D.speed * 0.6 + Math.abs(scoop.vy) / 40, 0, 1));
    const vis = state.load > 0 ? state.load / D.cap + over : Math.max(0, state.fill - dt * 5);
    state.fill = clamp(vis, 0, 1.2); state.perfect = perfectLoad;
  }

  function markPerfect() {
    perfectLoad = true; ev.onPerfect(); streak++; L.perfects++; if (streak > L.bestStreak) L.bestStreak = streak; pw.onPerfect(streak);
    state.heat = Math.max(0, state.heat - 0.15);
    sfx('perfect', 0.9, 1 + Math.min(0.5, streak * 0.04), scoop.x);
    fx.burst(scoopPos, '#fff2a8', 18, 1); shake(0.08);
    floatAt(scoop.x, scoop.y + 1.3, scoop.z, streak > 2 ? `PERFEITO x${streak}` : 'PERFEITO!', 'perfect');
  }

  // takes `units` of mineral into the scoop, vein share included; returns units taken
  function dig(x, z, y, r, units, suck) {
    const m = D.hill, frac = Math.min(units / m, field.remaining);
    if (!(frac > 0)) return 0;
    const got = clamp(fin(suck ? field.suck(x, z, r, frac) : field.dig(x, z, y, r, frac), 0), 0, frac) * m;
    if (!(got > 0)) return 0;
    state.load = Math.min(D.cap, state.load + got);
    ev.onDug(got, mineVein(x, z, r, got) > 0); hitChest(x, z, r, got);
    addAnger(got / D.cap * TUNE.angerDig);
    return got;
  }
  function mineVein(x, z, r, got) {
    if (!vein.on || Math.hypot(x - vein.x, z - vein.z) > vein.r + r * 0.35) return 0;
    const v = Math.min(got, vein.budget), ex = v * ev.M.vein * (vein.royal ? TUNE.royalMult : 1);
    rich += ex; vein.budget -= v;
    if (vein.budget <= vein.total * 1e-9) {
      L.veins++; if (vein.royal) L.royals++;
      P1.x = vein.x; P1.y = vein.y + 0.4; P1.z = vein.z;
      fx.burst(P1, vein.royal ? '#ffe27a' : layer().gem, vein.royal ? 60 : 34, vein.royal ? 1.8 : 1.3);
      sfx('vein', 1, vein.royal ? 1.3 : 1, vein.x); shake(0.15);
      floatAt(vein.x, vein.y + 1.5, vein.z, vein.royal ? 'VEIO REAL!' : 'VEIO!', 'crit');
      vein.on = false; vein.t = 2.4 + rng() * 1.8; ev.onVein(); pw.onVein(vein.royal);
    }
    return ex;
  }

  function magnetPull(dt) {
    const over = Math.hypot(scoop.x - FLD.cx, scoop.z - FLD.cz) < 7.2, top = D.cap * 0.97;
    magFx -= dt;
    if (!over || stunT > 0 || state.load >= top) return;
    const got = dig(scoop.x, scoop.z, 0, 3.2, Math.min(top - state.load, D.cap / TUNE.magnetTime * dt), true);
    bonus += more(got, D.magnet.pay) - got;
    if (got > 0 && magFx <= 0) {
      magFx = 0.12;
      const a = rng() * 6.283; P1.x = scoop.x + Math.cos(a) * 1.8; P1.z = scoop.z + Math.sin(a) * 1.8; P1.y = ground(P1.x, P1.z) + 0.2;
      fx.stream(P1, scoopFn, field.pickColor(), 4, { spread: 0.8, arc: 0.4, time: 0.4 });
    }
    if (state.load >= top - 1e-6 && !perfectLoad) markPerfect();
  }

  // ---------- treasure chests ----------
  // Four per hill, each time a quarter of it is gone. Dig under the light to open one.
  const chestNext = rem => { let n = 0; while (n < TUNE.chestAt.length && TUNE.chestAt[n] >= rem) n++; return n; };
  function stepChest(dt) {
    if (boostT > 0 && state.phase === 'play') { boostT -= dt; if (boostT <= 0) { boostT = 0; sfx('comboLost', 0.4, 1.3); if (boostId === 'fire') { refresh(); pw.boostEnd(); } } }
    state.boost = boostT > 0 ? boostId : null; state.boostLeft = boostT > 0 ? boostT : 0;
    const rem = field.remaining;
    if (state.phase !== 'play') chest.on = false;
    else if (!chest.on) {
      if (chest.next < TUNE.chestAt.length && rem <= TUNE.chestAt[chest.next] && rem > 0.02) {
        const p = field.randomPoint(rem > 0.3 ? 0.8 : 0.15) || field.topPoint();
        if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) {
          chest.on = true; chest.hidden = ev.chestHidden(); chest.extra = false; chest.x = p.x; chest.z = p.z; chest.y = ground(p.x, p.z); chest.hp = 1; chest.next = Math.max(chest.next + 1, chestNext(rem));
          sfx('vein', 0.8, 0.8, chest.x); UI.toast(chest.hidden ? 'Há um baú invisível enterrado em algum lugar' : L.chests && L.chests % 25 === 0 ? 'Um baú nunca visto! Cave em cima dele' : 'Um baú do tesouro! Cave em cima dele', 'win');
        }
      }
    } else chest.y += (ground(chest.x, chest.z) - chest.y) * Math.min(1, dt * 8);
    if (chestHit > 0) chestHit -= dt;
    chestArg.x = chest.x; chestArg.y = chest.y; chestArg.z = chest.z; chestArg.on = chest.on && !chest.hidden; chestArg.shake = Math.max(0, chestHit); chestArg.n = Math.floor(L.chests / 25); chestArg.calm = state.settings.reducedMotion; chestArg.look = world.chest?.look || null; world.chest?.set(chestArg); fx.chest?.set(chestArg);
  }
  function addChest(hidden = false) { // the extra chests of a layer rule: money only, no boost
    const p = field.remaining > 0.05 && (field.randomPoint(0.4) || field.topPoint()); if (chest.on || !p || !Number.isFinite(p.x)) return;
    chest.on = true; chest.hidden = hidden; chest.extra = true; chest.x = p.x; chest.z = p.z; chest.y = ground(p.x, p.z); chest.hp = 0.7; sfx('vein', 0.8, 0.8, p.x);
  }
  function hitChest(x, z, r, got) {
    if (!chest.on || Math.hypot(x - chest.x, z - chest.z) > TUNE.chestR + r * 0.35) return;
    chest.hp -= got / (D.cap * TUNE.chestDig); chestHit = 0.25;
    if (chest.hp <= 0) openChest();
  }
  function openChest() {
    const extra = chest.extra; chest.on = false; L.chests++; ev.onChest(); pw.onChest();
    const pool = CHEST_BOOSTS.filter(id => id !== 'turbo' || D.robots > 0), b = B[pool[Math.floor(rng() * pool.length)] || pool[0]], v = Math.max(1, Math.round(more(chestBase() * TUNE.chestPay * (extra ? 0.6 : 1), D.lgLuck)));
    if (!extra && !boosted('fire')) { boostId = b.id; boostT = b.time; }
    P1.x = chest.x; P1.y = chest.y + 0.8; P1.z = chest.z;
    const K = world.chest?.look; fx.coinBurst(P1, K ? 34 + Math.min(26, K.n * 3) : 34); fx.burst(P1, K ? K.tint : '#7dffb6', 30, 1.4); if (K) fx.burst(P1, K.glint, 10 + Math.min(30, K.n * 4), 1.7); sfx('survive', 0.7, 1.15, chest.x); shake(0.2); world.miner.cheer(); sfx('treasure', 0.7, 1, chest.x);
    payStream(P1, hopTop, '#ffd75a', 22, { spread: 1, arc: 2, time: 0.9 }, v, 'bonus');
    floatAt(chest.x, chest.y + 1.6, chest.z, '+' + coin(v), 'crit');
    if (!extra && !boosted('fire')) UI.banner(b.name + '!', b.desc, 'win', 2.6);
  }

  // ---------- daily tasks ----------
  // The first three of a day keep the streak. After them come extra sets (daily.n counts the finished sets of today), a little harder and better paid each time.
  const extraSet = today => (daily.last === today ? Math.max(1, daily.n || 0) : 0), daySum = row => treeU(dailyEssence(row, L.lgEssence));
  function newTasks(today, set) { daily.t = dailyTasks(today, { days: L.dailies, set, used: id => L[id] > 0 }).map(t => ({ ...t, base: L[t.id] || 0, done: false })); }
  function stepDaily() {
    const today = dayKey(now()), fresh = daily.d !== today;
    if (fresh) { daily.d = today; daily.n = 0; }
    let set = extraSet(today);
    if (fresh || daily.t.every(t => t.done)) newTasks(today, set);
    let n = 0, won = false;
    for (const t of daily.t) {
      if (!t.done && (L[t.id] || 0) - t.base >= t.goal && state.phase !== 'title') {
        t.done = won = true; const v = Math.max(1, Math.round(chestBase() * TUNE.taskPay * setPay(L.dailies, set))); earn(v, 'bonus');
        sfx('achievement', 0.8); UI.toast(DAY.done(set, dailyText(t.id, t.goal), coin(v)), 'win');
      }
      if (t.done) n++;
    }
    if (won && n === daily.t.length) {
      if (!set) { daily.streak = daily.last === dayBefore(today) ? daily.streak + 1 : 1; daily.last = today; L.dailies++; L.dailyBest = Math.max(L.dailyBest, daily.streak); }
      const e = daySum(set ? 1 : daily.streak); giveEssence(e);
      fx.confetti(); sfx('survive'); UI.banner(set ? DAY.extra : DAY.all, set ? DAY.extraSub(essence(e)) : DAY.allSub(essence(e), daily.streak), 'win', 3.4);
      daily.n = set = set + 1; newTasks(today, set); n = 0;
    }
    if (won) { afford(); save(); }
    const alive = daily.last === today || daily.last === dayBefore(today), s = state.daily;
    s.tasks = daily.t.map(t => ({ id: t.id, text: dailyText(t.id, t.goal), have: Math.min(t.goal, Math.max(0, t.done ? t.goal : (L[t.id] || 0) - t.base)), goal: t.goal, done: t.done }));
    s.done = n; s.set = set; s.all = set > 0; s.streak = alive ? daily.streak : 0; s.reward = daySum(set ? 1 : s.streak + 1);
    const first = s.streak + 1; s.next = [0, 1, 2, 3].map(i => ({ day: first + i, e: daySum(first + i) })); // what the next days in a row are worth
  }

  // ---------- vein ----------
  function stepVein(dt) {
    vein.t -= dt;
    if (state.phase !== 'play') vein.on = false;
    else if (ev.drift(dt)) vein.y = ground(vein.x, vein.z);
    else if (vein.t <= 0) {
      if (vein.on) { vein.on = false; vein.t = 0.8; ev.onVeinGone(); }
      else {
        const p = field.remaining > 0.02 ? ev.veinSpot() || field.randomPoint(field.remaining > 0.25 ? 0.7 : 0.15) || field.topPoint() : null;
        if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) {
          vein.on = true; vein.x = p.x; vein.z = p.z; vein.y = ground(p.x, p.z); vein.royal = rng() < TUNE.royalChance;
          vein.r = TUNE.veinR * (vein.royal ? 1.25 : 1); vein.budget = vein.total = D.cap * TUNE.veinBudget * (vein.royal ? 1.4 : 1); vein.t = ev.veinLife() || 8 + rng() * 4;
          if (vein.royal) sfx('vein', 0.5, 1.6, vein.x);
        } else vein.t = 2;
      }
    }
    if (vein.on) vein.y += (ground(vein.x, vein.z) - vein.y) * Math.min(1, dt * 8);
    veinArg.x = vein.x; veinArg.y = vein.y; veinArg.z = vein.z; veinArg.r = vein.r; veinArg.on = vein.on; veinArg.color = vein.royal ? '#ffe27a' : layer().gem;
    fx.vein.set(veinArg);
  }

  // ---------- hazards ----------
  function hazard(kind, x, z, r, warn) {
    const h = hazards.find(q => !q.on); if (!h) return;
    h.on = true; h.kind = kind; h.id = hazardId++; h.x = clamp(x, POS.reach.minX, POS.reach.maxX); h.z = clamp(z, POS.reach.minZ, POS.reach.maxZ); h.r = r; h.t = 0; h.warn = warn; h.done = false;
    fx.warn(h.id, h.x, h.z, r + 0.35, warn);
    if (kind === 'bolt') { sfx('warn', 0.6, 1.8, h.x); return; }
    if (kind === 'bomb') fx.bomb(h.id, h.x, h.z, r, warn);
    sfx('warn', 0.5, kind === 'bomb' ? 1 : 1.25, h.x);
  }
  function clearHazards() { for (const h of hazards) if (h.on) { if (!h.done) fx.clearWarn(h.id); h.on = false; } }
  const near = h => Math.hypot(scoop.x - h.x, scoop.z - h.z) < h.r + 0.35;
  function stepHazards(dt) {
    let inside = false; if (frostT <= 0) for (const h of hazards) if (h.on && !h.done && near(h)) inside = true;
    state.danger = inside;
    for (const h of hazards) {
      if (!h.on) continue;
      h.t += dt;
      if (h.t >= h.warn && !h.done) {
        h.done = true; fx.clearWarn(h.id);
        if (h.kind === 'bomb') {
          const y = ground(h.x, h.z);
          fx.explode(h.x, y, h.z, h.r); sfx(state.boss ? 'slam' : 'bomb', 0.9, 0.9 + rng() * 0.2, h.x); shake(0.35);
          if (near(h)) hit('bomb');
          for (const r of robots) if (!r.down && frostT <= 0 && Math.hypot(r.x - h.x, r.z - h.z) < h.r + 0.3) knock(r);
          if (y > 0.3 && field.remaining > 0.05) {
            const m = D.mass, got = clamp(fin(field.blast(h.x, h.z, h.r, Math.min(0.002, D.push * 0.4 / m)), 0), 0, 1) * m, v = Math.round(got * D.worth);
            if (v > 0) { P1.x = h.x; P1.y = y + 0.4; P1.z = h.z; payStream(P1, hopTop, field.pickColor(), 6, { spread: 1.4, arc: 2.6, time: 0.9 }, v, 'hand'); }
          }
          h.on = false;
        } else if (h.kind === 'bolt') { h.on = false; if (frostT > 0) continue; fx.bolt?.(h.x, ground(h.x, h.z), h.z); sfx('dynamite', 0.55, 1.7, h.x); shake(0.3); if (near(h)) hit('bolt'); }
        else { if (frostT > 0) { h.on = false; continue; } fx.geyser(h.x, h.z, 0.9); sfx('geyser', 0.9, 1, h.x); }
      }
      if (h.on && h.done) { if (h.t < h.warn + 0.6 && near(h)) hit('geyser'); if (h.t > h.warn + 0.7) h.on = false; }
    }
    // geysers haunt the spot where the player works
    geyserCd -= dt;
    if (state.phase === 'play' && layer().geyser > 0 && frostT <= 0 && !state.erupting && geyserCd <= 0 && field.remaining > 0.03 && Math.hypot(scoop.x - FLD.cx, scoop.z - FLD.cz) < 6.6 && rng() < layer().geyser * 1.6 * dt) {
      geyserCd = 4;
      const a = rng() * 6.283, q = rng() * 0.8;
      hazard('geyser', scoop.x + scoop.vx * 0.12 + Math.cos(a) * q, scoop.z + scoop.vz * 0.12 + Math.sin(a) * q, 1.35, TUNE.geyserWarn);
    }
  }

  function addAnger(v) { if (!state.erupting && frostT <= 0) anger += v * Math.min(6, ev.M.anger * R.anger * W.anger); }
  function stepAnger(dt) {
    if (state.phase === 'play') {
      if (!state.erupting) {
        if (!training()) addAnger(dt / TUNE.angerTime);
        if (anger > 0.82 && !angryWarned) { angryWarned = true; sfx('angry', 0.5, 1.2); if (tut !== 6) UI.toast('O vulcão está ficando bravo, prepare-se!', 'danger'); }
        if (anger >= 1 && !pw.lifted) beginEruption();
      } else {
        eruptT -= dt;
        bombT -= dt;
        if (bombsLeft > 0 && bombT <= 0) { bombsLeft--; bombT = Math.max(0.12, (eruptT - 2.2) / Math.max(1, bombsLeft + 0.5)) * (0.7 + 0.6 * rng()); dropBomb(); }
        if (eruptT <= 0) endEruption();
      }
    }
    state.anger = state.erupting ? 1 : clamp(anger, 0, 1); state.eruptLeft = Math.max(0, eruptT);
    const lt = Math.max(state.erupting ? 0.75 : 0, ev.lava()); lavaY += (lt - lavaY) * Math.min(1, dt * 0.7);
    if (Math.abs(state.anger - angerSent) > 0.004) { angerSent = state.anger; world.setAnger(angerSent); fx.setAnger(angerSent); audio.setAnger(angerSent); loop('lava', 0.35 + 0.65 * angerSent); }
    if (Math.abs(lavaY - lavaSent) > 0.003) { lavaSent = lavaY; world.setLavaLevel(lavaY); fx.setLavaLevel?.(lavaY); field.setLavaLevel?.(lavaY); }
  }
  function beginEruption() {
    state.erupting = true; eruptT = TUNE.eruptTime; eruptHits = 0; eruptDeliv = 0; bombsLeft = Math.round(layer().bombs * D.bombs); bombT = 1.1; L.eruptions++;
    sfx('angry', 1); shake(0.9); world.miner.scared();
    UI.banner('O VULCÃO EXPLODIU!', 'Fuja dos círculos: sem levar pancada, o bônus é seu', 'danger', 3);
  }
  function dropBomb() {
    const q = rng(), up_ = robots.length ? robots[Math.floor(rng() * robots.length)] : null;
    let x, z;
    if (q < 0.55) { x = scoop.x + scoop.vx * 0.35 + (rng() - 0.5) * 1.4; z = scoop.z + scoop.vz * 0.35 + (rng() - 0.5) * 1.4; }
    else if (q < 0.75 && up_ && !up_.down) { x = up_.x + (rng() - 0.5); z = up_.z + (rng() - 0.5); }
    else { const a = rng() * 6.283, r = Math.sqrt(rng()); x = FLD.cx + Math.cos(a) * r * 6; z = FLD.cz + Math.sin(a) * r * 5; }
    hazard('bomb', x, z, 1.65, TUNE.bombWarn);
  }
  function endEruption() {
    state.erupting = false; eruptT = 0; anger = 0; angryWarned = false; bombsLeft = 0;
    if (eruptDeliv > L.braveBest) L.braveBest = eruptDeliv;
    if (eruptHits === 0) {
      L.cleanEruptions++; pw.onBrave();
      const v = Math.max(1, Math.round(more(chestBase() * TUNE.chestSeconds * (0.55 + 0.15 * Math.min(4, eruptDeliv)) * W.clean, R.lgClean)));
      setCombo(state.combo + 2); comboT = D.comboTime;
      P1.x = FLD.cx; P1.y = 5; P1.z = FLD.cz;
      payStream(P1, hopTop, '#ffd75a', 46, { spread: 2.2, arc: 2.4, time: 1.2 }, v, 'bonus');
      fx.coinBurst(P1, 30); fx.confetti(); sfx('survive'); world.miner.cheer();
      UI.banner('ILESO!', `Bônus de coragem +${coin(v)}`, 'win', 3);
    } else UI.toast('A erupção acabou. Na próxima, não leve nenhuma pancada e ganhe um bônus enorme!', 'info');
    if (tut === 6) tut = 7;
  }

  // ---------- robots ----------
  function syncRobots() {
    while (robots.length < D.robots) {
      const r = robotPool[robots.length]; r.down = false; r.units = 0; r.carry = 0; r.x = DROP.x + (rng() - 0.5) * 0.7; r.z = DROP.z + (rng() - 0.5) * 0.7; r.y = 0; robots.push(r); aim(r);
    }
    while (robots.length > D.robots) robots.pop();
  }
  function aim(r) {
    r.st = 0; r.t = 0; r.via = true;
    const spread = 1.1, a = 0.25 + ((r.i * 0.618 + 0.2) % 1 * 2 - 1) * spread + (rng() - 0.5) * 0.3;
    const p = field.edgePoint(a);
    r.tx = fin(p?.x, FLD.cx + 5 * Math.cos(a)); r.tz = fin(p?.z, FLD.cz + 4 * Math.sin(a));
  }
  function knock(r) {
    r.down = true; r.downT = 25; sfx('robotDown', 0.8, 1, r.x);
    P1.x = r.x; P1.y = r.y + 0.8; P1.z = r.z; fx.burst(P1, '#8fd8ff', 12, 0.8);
    floatAt(r.x, r.y + 1.6, r.z, 'Robô caído!', 'bad');
  }
  function fix(r, byHand) {
    r.down = false; r.downT = 0;
    if (byHand) {
      L.robotFixes++; ev.onFix(); sfx('robotFix', 0.9, 1, r.x);
      P1.x = r.x; P1.y = r.y + 0.8; P1.z = r.z; fx.burst(P1, '#7dffd0', 16, 0.8);
      floatAt(r.x, r.y + 1.6, r.z, 'Valeu!', 'robot');
    }
  }
  function clickAt(x, z) {
    let b = null, bd = 1.5;
    for (const r of robots) if (r.down) { const d = Math.hypot(r.x - x, r.z - z); if (d < bd) { bd = d; b = r; } }
    if (!b) return false;
    fix(b, true); return true;
  }
  // the same on screen pixels, so that a tap on the robot's body counts, not only on its feet
  function tapScreen(sx, sy, r) {
    if (!game.project || state.phase !== 'play') return false;
    if (pw.tap(sx, sy, r > 30)) return true;
    let b = null, bd = r;
    for (const q of robots) if (q.down) { const p = game.project(q.x, q.y + 0.6, q.z), d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; b = q; } }
    if (!b) return false;
    fix(b, true); return true;
  }
  function robotTrip() { return 2 * 6.2 / D.walk + 0.9; }
  function robotRate() { return D.robots * D.carry / robotTrip() * D.worth * W.work * R.work; }
  function stepRobots(dt) {
    const work = state.phase === 'play' || state.phase === 'done';
    for (const r of robots) {
      if (r.down) { r.downT -= dt; if (r.downT <= 0) fix(r, false); continue; }
      if (r.st === 1) {
        r.t -= dt;
        if (r.t <= 0) {
          const want = D.carry * ev.M.robot, m = D.mass, left = field.remaining;
          const got = work && left > 0 ? clamp(fin(field.takeAnywhere(Math.min(want / m, left), r.x, r.z), 0), 0, 1) * m : 0;
          if (got > 0) { r.units = got; r.carry = clamp(got / want, 0.25, 1); r.st = 2; r.tx = DROP.x + (rng() - 0.5) * 0.7; r.tz = DROP.z + (rng() - 0.5) * 0.7; r.via = true; } else r.t = 0.5;
        }
        continue;
      }
      const gx = r.via ? PIER.x : r.tx, gz = r.via ? PIER.z + (r.i % 3 - 1) * 0.28 : r.tz, dx = gx - r.x, dz = gz - r.z, d = Math.hypot(dx, dz), s = D.walk * W.work * R.work * dt * ev.M.robotSpeed * (boosted('turbo') ? TUNE.boostRobot : 1);
      if (d > s) {
        r.x += dx / d * s; r.z += dz / d * s; r.walk = (r.walk + s * 0.5) % 1;
        let da = Math.atan2(dx, dz) - r.ry; da -= Math.round(da / 6.283185) * 6.283185; r.ry += da * Math.min(1, dt * 9);
      } else if (r.via) r.via = false;
      else {
        r.x = r.tx; r.z = r.tz;
        if (r.st === 0) { r.st = 1; r.t = 0.5; }
        else {
          const v = more(r.units * D.worth, boosted('turbo') ? B.turbo.pay : 0) + dust, w = Math.floor(v); dust = v - w;
          if (w > 0) { P1.x = r.x; P1.y = r.y + 0.9; P1.z = r.z; payStream(P1, hopTop, field.pickColor(), 3, { spread: 0.25, arc: 1.2, time: 0.5 }, w, 'robot'); }
          r.units = 0; r.carry = 0; aim(r); ev.onRobot();
        }
      }
      const g = Math.max(0, ground(r.x, r.z)); r.y += (g - r.y) * Math.min(1, dt * 10);
    }
    world.robots.sync(robots);
    // finished layers keep a trickle going
    if (state.layer > 0 && D.robots > 0 && state.phase !== 'title') {
      const v = robotRate() * TUNE.idleShare * state.layer * dt + dust, w = Math.floor(v); dust = v - w; if (w > 0) earn(w, 'idle');
    }
  }

  // ---------- skills ----------
  function skill(id) {
    const s = state.skills[id], k = SK[id];
    if (!s || !k) return false;
    if (state.phase !== 'play' || state.paused || !s.unlocked || s.cd > 0) { deny(); return false; }
    if (id === 'dynamite' && fuse.on) return false;
    s.cd = s.cdMax;
    if (id === 'frost') {
      frostT = k.duration * D.frost.k; L.frosts++; clearHazards(); fx.frostWave(FLD.cx, FLD.cz); sfx('frost'); shake(0.2);
      UI.toast('Lava congelada! Cave à vontade', 'info');
    } else if (id === 'magnet') { magnetT = k.duration * D.magnet.k; L.magnets++; sfx('magnet'); UI.toast('Ímã ligado, fique em cima do monte', 'info'); }
    else {
      let x = scoop.x, z = scoop.z;
      if (Math.hypot(x - FLD.cx, z - FLD.cz) > 6 || ground(x, z) < 0.25) { const p = vein.on ? vein : field.topPoint(); x = fin(p?.x, FLD.cx); z = fin(p?.z, FLD.cz); }
      fuse.on = true; fuse.x = x; fuse.z = z; fuse.y = ground(x, z); fuse.t = 0.9; L.dynamites++;
      fx.dynamiteDrop(x, fuse.y, z, 0.9); sfx('warn', 0.6, 1.5, x);
    }
    return true;
  }
  function blast() {
    fuse.on = false;
    const m = D.hill, want = Math.min(0.16, TUNE.dynLoads * D.dynamite.k * D.cap / m), r = 2.3 * D.dynamite.k ** 0.3;
    const got = clamp(fin(field.blast(fuse.x, fuse.z, r, Math.min(want, field.remaining)), 0), 0, 1) * m;
    fx.explode(fuse.x, fuse.y, fuse.z, r); sfx('dynamite', 1, 1, fuse.x); shake(1); ev.onBlast();
    const keep = rich; rich = 0; mineVein(fuse.x, fuse.z, r, got); hitChest(fuse.x, fuse.z, r, D.cap); const ex = rich; rich = keep;
    const v = Math.round(more(handPay(got, ex) * TUNE.dynShare, D.dynamite.pay));
    P1.x = fuse.x; P1.y = fuse.y + 0.6; P1.z = fuse.z;
    if (v > 0) { payStream(P1, refIn, field.pickColor(), 48, { spread: 2.4, arc: 4, time: 1.2 }, v, 'dyn'); floatAt(fuse.x, fuse.y + 2.4, fuse.z, '+' + coin(v), 'crit'); }
    for (const q of robots) if (!q.down && Math.hypot(q.x - fuse.x, q.z - fuse.z) < r * 0.6) knock(q);
  }
  function stepSkills(dt) {
    for (const k of SKILLS) {
      const s = state.skills[k.id]; s.unlocked = bestLayer >= k.layer; if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
    }
    const on = state.phase === 'play';
    if (frostT > 0) { frostT -= dt; if (frostT <= 0 || !on) frostT = 0; }
    if (magnetT > 0) { magnetT -= dt; if (magnetT <= 0 || !on) magnetT = 0; }
    state.skills.frost.active = Math.min(1, frostT / (SK.frost.duration * D.frost.k)); state.skills.magnet.active = Math.min(1, magnetT / (SK.magnet.duration * D.magnet.k)); state.skills.dynamite.active = fuse.on ? fuse.t / 0.9 : 0;
    if (fuse.on) { fuse.t -= dt; if (!on) fuse.on = false; else if (fuse.t <= 0) blast(); }
    frostVis += ((frostT > 0.8 ? 1 : 0) - frostVis) * Math.min(1, dt * 4); if (frostVis < 0.004) frostVis = 0;
    state.frost = frostVis;
    if (Math.abs(frostVis - frostSent) > 0.004) { frostSent = frostVis; world.setFrost(frostVis); }
    magArg.x = scoop.x; magArg.y = scoop.y; magArg.z = scoop.z; magArg.on = magnetT > 0; fx.magnet.set(magArg); loop('magnet', magnetT > 0 ? 1 : 0);
  }

  // ---------- layer flow ----------
  function stepLayer(dt) {
    if (doneT > 0 && (doneT -= dt) <= 0) { doneT = 0; if (state.phase === 'done') { if (state.settings.auto && state.autoReady && !(state.layer === HEART && L.wins === 1)) { if (needArmor() || bottom()) toPlay(); else nextLayer(); } else offerNext(doneV); } }
    const rem = clamp(fin(field.remaining, 0), 0, 1), pr = state.cleared ? 1 : clamp((1 - rem) / 0.996, 0, 1);
    if (pr > 0.4 !== state.progress > 0.4) { state.progress = pr; describe(); } else state.progress = pr;
    if (state.phase !== 'play') return;
    if (auto.on && state.cleared && !needArmor() && !bottom()) { nextLayer(); return; }
    layerTime += dt; state.runTime += dt; L.playTime += dt;
    // last crumbs come by themselves, no hunting for the final pebble
    if (rem < 0.1 && ev.fighting()) { field.setLayer(state.layer, 0.3); UI.toast('O guardião cuspiu mais minério, continue atirando!', 'danger'); shake(0.4); return; }
    const fast = ev.fast(), first = firstFloor(); // it must not end in a hunt for pebbles
    if (rem > 0 && (rem < (first ? TUNE.tailFirst : TUNE.tail) || fast)) {
      if (sweep === 0 && !tailSaid && !state.cleared && !fast) { tailSaid = true; UI.toast('As últimas migalhas voam sozinhas!', 'info'); }
      sweep += dt;
      if (sweep > 0.16) {
        const got = clamp(fin(field.takeAnywhere(Math.min(rem, (fast ? 0.12 : first ? TUNE.tailRateFirst : TUNE.tailRate) * sweep), HOP.x, HOP.z), 0), 0, 1) * D.mass; sweep = 0;
        const v = got * D.worth + dust, w = Math.floor(v); dust = v - w;
        if (w > 0) { const p = field.topPoint(); P1.x = fin(p?.x, 0); P1.y = 0.4; P1.z = fin(p?.z, 0); payStream(P1, hopTop, field.pickColor(), 4, { spread: 0.8, arc: 1.6, time: 0.8 }, w, 'hand'); }
      }
    }
    if (rem < 0.004) { if (state.cleared) regrow(); else layerDone(); }
  }
  // the layer introduces itself: a full card the first time and by hand, one line while the autopilot rushes through known ground
  let introT = 0; // the big tip about the tornado waits until the card of the layer has gone
  function introduce() {
    const i = state.layer, g = state.goal; introT = 5.5;
    if ((auto.on && i < bestLayer) || !UI.intro) UI.banner(`${i + 1}. ${layer().name}`, state.ruleText || `${layer().depth} metros de profundidade`, 'info', 2.5);
    else UI.intro({ layer: i, name: layer().name, depth: layer().depth, rules: state.rules, goal: g, law: state.law });
  }
  function regrow() {
    field.setLayer(state.layer, TUNE.regrow); vein.on = false; vein.t = 1.5; chest.on = false; chest.next = chestNext(TUNE.regrow);
    UI.toast('O vulcão cuspiu minério novo!', 'info'); shake(0.3);
  }
  function layerDone() {
    if (state.load > 0) deliver();
    if (state.erupting) endEruption();
    clearHazards(); fuse.on = false; anger = Math.min(anger, 0.5);
    const last = state.layer === HEART, v = Math.max(1, Math.round(chestBase() * 20));
    state.cleared = true; state.progress = 1; state.phase = 'done'; pointer.down = false;
    P1.x = FLD.cx; P1.y = 3; P1.z = FLD.cz; payStream(P1, hopTop, layer().gem, 40, { spread: 2.5, arc: 3, time: 1.2 }, v, 'bonus');
    fx.confetti(); sfx('layerDone'); world.miner.cheer(); audio.setCalm(true);
    if (last) { if (!state.won) { L.wins++; if (!bestWin || state.runTime < bestWin) bestWin = state.runTime; } state.won = true; }
    describe(); checkAch(); preview(); save(); scout();
    doneT = TUNE.doneWait; doneV = v; // the gems and the confetti get their moment before the dialog
  }
  function offerNext(reward) {
    state.phase = 'done';
    describe(); const i = state.layer, next = layerAt(i + state.drop);
    if (i === HEART && reward) { // the finish: the medal first, the way down is in the same dialog
      UI.showWin({ name: layer().name, reward, runTime: state.runTime, time: clock(state.runTime), best: clock(bestWin || state.runTime), earned: coin(runEarned), essenceGain: state.essenceGain, canPrestige: state.canPrestige, runs: state.runs, perfects: L.perfects, bestCombo: L.bestCombo, layer: i }, nextLayer, toPlay);
      return;
    }
    UI.showLayerDone({ layer: i, name: layer().name, next: next.name, armorNeed: needArmor() ? next.armor : null, armorHave: up.armor, canDescend: !needArmor(), reward, rewardText: coin(reward), time: clock(layerTime), relic: state.goal.relic && (state.goal.done ? state.goal.relic : 'Ainda à sua espera, continue cavando'), essenceGain: state.essenceGain, canPrestige: state.canPrestige, bestCombo: L.bestCombo }, nextLayer, toPlay);
  }
  // a fall through many layers lands far from the next one: that place is built while this mound is still being dug
  const scout = () => { const n = dropOf(); if (n > 1) world.regions?.prepare?.(state.layer + n); };
  // back to digging on a refilled mound, so there is always income
  function toPlay() {
    if (state.phase !== 'done') return;
    state.phase = 'play'; audio.setCalm(false); pointer.down = false;
    if (field.remaining < 0.05) regrow();
    const awaitingArmor = needArmor();
    if (awaitingArmor) UI.toast(`Quente demais lá embaixo: precisa de Armadura Térmica Nv. ${below().armor}`, 'danger');
  }
  function nextLayer() {
    if (!state.cleared || (state.phase !== 'done' && state.phase !== 'play')) return false;
    if (bottom() || needArmor()) { if (state.phase === 'done') toPlay(); else deny(); return false; }
    if (state.load > 0) deliver();
    if (state.erupting) endEruption();
    settleAll(); clearHazards();
    const n = dropOf(), was = state.pressure, ripe = state.nova.open; state.phase = 'cinematic'; pw.quit(); world.regions?.prepare?.(state.layer + n);
    cinematic(cb => world.descend(cb, n), 3, 1.15, () => {
      state.layer += n; state.cleared = false; layerTime = 0; deep = Math.max(deep, state.layer); if (state.layer > bestLayer) state.bestLayer = bestLayer = state.layer; else up.armor = Math.max(up.armor, layer().armor);
      if (state.layer > HEART && !state.won) { state.won = true; L.wins++; } // fell right through the Heart
      applyLayer(1, false); refresh(); fit(); preview();
    }, () => { state.phase = 'play'; pw.evolve(landed); });
    const landed = () => { audio.setCalm(false); introduce(); save(); const k = SKILLS.find(q => q.layer === state.layer && state.runs === 0 && !nova.n); if (k) UI.toast(`Nova habilidade: ${k.name} (${k.key})`, 'info'); const p = state.pressure; if ([6, 14, 24].some(q => was < q && p >= q)) UI.toast('A pressão subiu e as novas camadas estão mais duras. Exploda o vulcão para aliviar', 'danger'); if (state.nova.open && !ripe) UI.banner('SUPERNOVA PRONTA!', 'Exploda este universo e recomece com mais força em outro novinho', 'win', 4); };
    return true;
  }
  // cb is expected at the midpoint; if a module never calls it the game goes on by itself
  function cinematic(run, limit, tail, mid, end) {
    let done = false; doneT = 0;
    cineCb = () => { if (done) return; done = true; mid(); cineCb = null; cineT = tail; cineEnd = 1; };
    cineT = limit; cineEnd = 0; cinematic.end = end;
    run(cineCb);
  }
  function stepCine(dt) {
    if (state.phase !== 'cinematic' || (!cineCb && !cineEnd)) return;
    cineT -= dt;
    if (cineT > 0) return;
    if (cineCb) cineCb(); else if (cineEnd) { cineEnd = 0; const e = cinematic.end; cinematic.end = null; e && e(); }
  }
  function applyLayer(remaining, instant) {
    field.setLayer(state.layer, remaining); world.setTheme(state.layer, instant); fx.setTheme?.(state.layer, instant); audio.setLayer(state.layer);
    ev.enter(state.layer); if (state.layer % 10 === 9) world.bosses?.prepare?.(bossAt(state.layer)); tailSaid = false; vein.on = false; vein.t = 2; chest.on = chest.hidden = false; chest.next = remaining < 1 ? chestNext(remaining) : 0; geyserCd = 5; state.load = 0; bonus = 0; rich = 0; over = 0; perfectLoad = false; state.heat = 0; stunT = 0; anger = 0; angryWarned = false;
    for (const r of robots) { r.units = 0; r.carry = 0; r.down = false; r.x = DROP.x + (rng() - 0.5) * 0.7; r.z = DROP.z + (rng() - 0.5) * 0.7; aim(r); }
  }

  // ---------- prestige ----------
  let lgGain = -Infinity;
  function preview() {
    state.canPrestige = state.layer >= 2;
    lgGain = lg(TUNE.essK * (state.won ? TUNE.winEssence : 1)) + TUNE.essP * (lg(runEarned) + unit.U); const g = Math.floor(treeU(lgGain) + 1e-9), least = state.canPrestige ? 1 : 0;
    state.essenceGain = Math.max(least, g);
    const N = state.nova, d = newDust(); N.n = nova.n; N.at = novaNeed(nova.n, nova.from); N.open = deep + 1 >= N.at; N.dust = nova.n ? lgAdd(0, nova.dust) : 0; N.gain = lgAdd(0, d) - N.dust; N.faster = 1 - novaQuick(nova.n + 1) / novaQuick(nova.n); N.next = novaNeed(nova.n + 1, bestLayer); N.best = deep;
  }
  function giveEssence(v) {
    state.essence = Math.min(TOP, state.essence + v);
    if (!unit.E && L.lgEssence < 299) { L.essenceTotal += v; L.lgEssence = Math.max(0, lg(L.essenceTotal)); } else { L.lgEssence = lgAdd(L.lgEssence, lg(v) + unit.E); L.essenceTotal = pow(L.lgEssence); }
  }
  const goesOff = () => fx.erupt?.(state.runs, state.settings.reducedMotion); // every eruption looks different (world/eruption.js, fx/erupt.js)
  function prestige() {
    preview();
    if (!state.canPrestige || (state.phase !== 'play' && state.phase !== 'done')) { deny(); return false; }
    if (state.load > 0) deliver();
    settleAll(); clearHazards(); preview();
    state.phase = 'cinematic'; pw.quit(); sfx('prestige'); audio.setCalm(true);
    cinematic(cb => { world.eruptFinale(cb, state.runs); goesOff(); }, 4, 0.6, () => {
      giveEssence(state.essenceGain); state.runs++; state.vent = deep; if (nova.n) nova.lg = lgAdd(nova.lg, lg(runEarned) + unit.U);
      pendingMut = drawRules(rng, had, state.runs);
      resetRun(); applyLayer(1, true); pw.look(true); refresh(); fit(); preview(); checkAch(); save();
    }, chooseMutator);
    return true;
  }
  function chooseMutator() {
    if (!pendingMut) { state.phase = 'play'; return; }
    state.phase = 'cinematic';
    const list = pendingMut.map(id => ({ ...ruleOf(id, had[id] || 0), isNew: !had[id] }));
    if (UI === nullUI && headless) return pickMutator(pendingMut[0]);
    UI.showMutatorChoice(list, pickMutator);
  }
  function pickMutator(id) {
    if (!pendingMut) return;
    id = state.mutator = pendingMut.includes(id) ? id : pendingMut[0]; pendingMut = null; had[id] = (had[id] || 0) + 1;
    refresh(); state.phase = 'play'; audio.setCalm(false); save();
    const m = state.rule; UI.banner(m.name, `${m.good}. ${m.bad}`, 'info', 3);
  }
  // ---------- Süpernova, the second rebirth ----------
  // Everything of this universe goes: cards, essence, tree, its record. What stays: achievements, treasures, the forms of the machine, the lifetime totals with their road, and the stardust.
  const lgUniverse = () => (nova.n ? lgAdd(nova.lg, lg(runEarned) + unit.U) : L.lgEarned); // the first universe is the whole life so far, so saves from before need no counter of their own
  const newDust = () => lgAdd(nova.n ? nova.dust : -Infinity, novaDust(lgUniverse()) + lg(W.dust));
  function supernova() {
    preview();
    if (!state.nova.open || (state.phase !== 'play' && state.phase !== 'done')) { deny(); return false; }
    if (state.load > 0) deliver();
    settleAll(); clearHazards();
    state.phase = 'cinematic'; pw.quit(); sfx(world.space?.enter ? 'omen' : 'prestige'); audio.setCalm(true);
    // the scene (world/nova.js): the volcano erupts for 3 s, out of the white comes the old world, cracks and bursts. Everything is taken back behind that burst; the nebula stands 2 s later. A scene that never calls back is cut short.
    const own = !!world.nova; cinematic(cb => { goesOff(); return own ? world.nova(cb, offered(nova.n + 1)[1], () => sfx('supernova'), state.runs) : world.eruptFinale(cb, state.runs); }, own ? 10 : 4, own ? 2.2 : 0.6, () => {
      nova = { n: nova.n + 1, u: nova.u, dust: newDust(), lg: 0, from: bestLayer, best: 0, laws: [], pick: drawLaws(rng, nova.laws) }; W = lawFx(); deep = 0; state.vent = 0; clearTree(); state.essence = 0; unit.E = 0;
      resetRun(); applyLayer(1, true); pw.look(true); refresh(); fit(); preview(); showLaws(); checkAch(); save();
    }, chooseUniverse);
    return true;
  }
  const lawOf = id => LAWS.find(l => l.id === id);
  function showLaws() {
    const N = state.nova; N.u = nova.u; N.name = universeName(nova.u); N.laws = nova.laws.map(lawOf);
    N.picks = nova.pick && nova.pick.map((p, id) => { const laws = p.map(lawOf), time = lawFx(p).time; return { id, n: offered(nova.n)[id], laws, time, pace: lawPace(time) }; });
  }
  function chooseUniverse() {
    if (!nova.pick) { state.phase = 'play'; return; }
    state.phase = 'cinematic';
    if (UI === nullUI && headless) return universe(0);
    world.space?.hold?.(offered(nova.n)[1]);
    if (UI.showUniverseChoice) UI.showUniverseChoice(state.nova.picks, universe);
    else UI.showMutatorChoice(state.nova.picks.map(p => ({ id: p.id, name: p.laws.map(l => l.name).join(' + '), good: [...p.laws.map(l => l.good), p.time < 1 && p.pace].filter(Boolean).join('. '), bad: [...p.laws.map(l => l.bad), p.time > 1 && p.pace].filter(Boolean).join('. ') })), universe);
  }
  function universe(i) {
    if (!nova.pick || state.phase !== 'cinematic') return false;
    i = nova.pick[i] ? i : 0; nova.laws = nova.pick[i]; nova.u = offered(nova.n)[i]; nova.pick = null; W = lawFx(nova.laws); showLaws(); world.setUniverse?.(nova.u);
    const born = () => { applyLayer(1, true); refresh(); fit(); preview(); save(); };
    const open = () => {
      state.phase = 'play'; audio.setCalm(false); const N = state.nova, laws = N.laws.map(l => l.name).join(' + '), sky = skyOf(nova.u);
      if (UI.evolve && world.space?.enter) UI.evolve({ kick: 'NOVO UNIVERSO', name: N.name, desc: laws, bonus: `x${fmtLg(N.dust)} nos ganhos`, colors: [sky.a, sky.b], stay: 4 }); else UI.banner(N.name, laws, 'win', 3.6);
    };
    if (world.space?.enter) { sfx('warp'); cinematic(cb => world.space.enter(nova.u, cb), 4, 0.7, born, open); } else { born(); open(); }
    return true;
  }
  function clearTree() { for (const id in tree) delete tree[id]; for (const id in state.tree) delete state.tree[id]; }
  function resetRun() {
    settleAll();
    unit.U = unit.H = unit.M = 0; lgGain = -Infinity; state.money = 0; runEarned = 0; state.runTime = 0; state.layer = 0; state.cleared = false; state.won = false; state.mutator = null; layerTime = 0; ema = 0; emaN = 0; secAcc = 0; dust = 0; anger = 0;
    for (const u of UPGRADES) up[u.id] = 0;
    for (const k of SKILLS) state.skills[k.id].cd = 0;
    state.erupting = false; eruptT = 0; bombsLeft = 0; frostT = 0; magnetT = 0; fuse.on = false; if (boosted('fire')) pw.boostEnd(); boostT = 0; chest.on = false; robots.length = 0; streak = 0; doneT = 0; state.fill = 0;
    setCombo(0); comboT = 0; pointer.down = false;
  }

  // ---------- actions ----------
  function deny() { if (time - denyT > 0.15) { denyT = time; sfx('deny', 0.6); } }
  // how many levels an order means: a number, 'next' or 'star' (up to the next milestone) or 'max'. Always "up to": with less money it is what the purse can pay, and at least one
  const wish = (n, l) => (n === 'max' ? Infinity : n === 'next' || n === 'star' ? (starOf(l) + 1) * STAR - l : clamp(Math.floor(fin(n, 1)), 1, 1e6));
  function order(u, l, n, purse) { return Math.min(wish(n, l), Math.max(1, levelsFor(u, l, purse))); }
  const priceFor = (u, l, k, U) => { if (k <= 1) return priceOf(u, l, U); const p = lgSum(u, l, k); return !U && p < 15 ? Math.ceil(10 ** p - 1e-6) : pow(p - U); };
  const quoted = { n: 1, cost: 0 };
  function quote(id, n = 1) { const u = UP[id], l = up[id]; quoted.n = order(u, l, n, lg(state.money) + unit.U); quoted.cost = priceFor(u, l, quoted.n, unit.U); return quoted; }
  function quoteTree(id, n = 1) { const u = nodeOf(id), l = tree[id] || 0; quoted.n = order(u, l, n, lg(state.essence) + unit.E); quoted.cost = priceFor(u, l, quoted.n, unit.E); return quoted; }
  function buy(id, n = 1, quiet = false) {
    const u = UP[id]; if (!u || !state.upgrades[id].open || state.phase === 'cinematic' || state.phase === 'title') return 0;
    const q = quote(id, n), got = state.money >= q.cost ? q.n : 0, star = starOf(up[id]);
    if (!got) { deny(); return 0; }
    state.money -= q.cost; game.debug.spent += q.cost; up[id] += got;
    if (starOf(up[id]) > star) pw.milestone?.('card', id, starOf(up[id]));
    L.purchases += got; if (id === 'robots') L.robotsBought += got;
    refresh(); pw.look(); if (quiet) return got;
    sfx('buy', 0.9, 1 + Math.min(0.5, up[id] * 0.02));
    if (id === 'refinery') world.refinery.pulse();
    if (id === 'robots') world.miner.cheer();
    if (tut === 5) tut = 6;
    if (id === 'armor' && state.cleared && !bottom() && !needArmor() && state.phase === 'play') { sfx('layerDone', 0.6); UI.banner('Sua armadura está pronta!', `${below().name} espera por você, desça pelo botão lá em cima`, 'win', 3); }
    return got;
  }
  function buyTree(id, n = 1) {
    if (!state.tree[id]) { deny(); return 0; }
    const q = quoteTree(id, n), l = tree[id] || 0; if (state.essence < q.cost) { deny(); return 0; }
    const got = q.n; state.essence -= q.cost; tree[id] = l + got; sfx('buy', 1, 0.8);
    if (starOf(l + got) > starOf(l)) pw.milestone?.('tree', id, starOf(l + got));
    refresh(); save(); return got;
  }
  function setSetting(k, v) {
    const s = state.settings; if (!(k in s)) return;
    if (k === 'music' || k === 'sfx') { v = clamp(fin(Number(v), s[k]), 0, 1); }
    else if (k !== 'quality') v = !!v;
    s[k] = v; if (k === 'music') audio.setMusic(v); if (k === 'sfx') audio.setSfx(v);
    game.onSetting?.(k, v); save();
  }
  function resetSave() {
    if (persist) clearSave();
    const keep = { ...state.settings }, wasTitle = state.phase === 'title';
    load({ ...blankSave(), settings: keep, seen: true }); state.phase = wasTitle ? 'title' : 'play'; tutShown = undefined; save();
  }
  // a save from another browser; what this device needs (quality, sound) stays as it is
  function loadCode(raw) {
    const s = sanitize(raw); if (!s) return false;
    const keep = { ...state.settings }; state.phase = 'title';
    load({ ...s, settings: keep }); tutShown = undefined; writeOnce();
    return true;
  }
  const writeOnce = () => { if (persist) writeSave(getSnapshot()); };
  game.actions = { loadCode, lean: n => world.space?.tint?.(n), exportCode: () => encodeSave(getSnapshot()), start: () => start(), buy, buyTree, prestige, supernova, universe, skill, ult: () => pw.use(), sound: (n, v = 1) => sfx(n, v), nextLayer, setSetting, resetSave, quote, quoteTree, pause(b) { state.paused = !!b; if (b) { pointer.down = false; for (const k in loops) loop(k, 0); } else angerSent = -1; save(); }, click() { sfx('click', 0.5); }, clickAt };

  // ---------- save ----------
  function getSnapshot() {
    let carried = 0; for (const r of robots) carried += r.units;
    const s = blankSave();
    // gems in the air and in the scoop are paid, so a reload never loses anything
    const extra = Math.floor(pending() + loadValue() + carried * D.worth), purse = Math.min(TOP, state.money + extra), sum = Math.min(TOP, runEarned + extra);
    // past 1e250 the amounts go into `big` with their unit; the old fields then hold the closest plain number, so that an older copy of the game still opens the save
    const whole = (v, u) => (u ? pow(lg(v) + u) : v);
    if (unit.U || unit.E) s.big = { u: unit.U, m: purse, r: sum, e: unit.E, s: state.essence };
    Object.assign(s, {
      v: SAVE_VERSION, t: state.phase === 'title' && game.savedAt > 0 ? game.savedAt : owed || now(), money: whole(purse, unit.U), essence: whole(state.essence, unit.E), runs: state.runs, layer: state.layer, remaining: clamp(fin(field.remaining, 1), 0, 1), cleared: state.cleared, won: state.won, relics: [...ev.relics].filter(i => i < COUNT), deep: packDeep(ev.relics),
      up: { ...up }, tree: { ...tree }, mutator: state.mutator, rules: { ...had }, pendingMut: pendingMut ? [...pendingMut] : null, runEarned: whole(sum, unit.U), runTime: state.runTime, anger: clamp(anger, 0, 0.95), bestLayer, vent: state.vent, bestWin, nova: { ...nova, best: deep, laws: [...nova.laws], pick: nova.pick && nova.pick.map(p => [...p]) },
      ach: state.achievements.filter(a => a.done).map(a => a.id), life: { ...L }, settings: { ...state.settings }, tut, daily: { d: daily.d, t: daily.t.map(t => ({ id: t.id, goal: t.goal, base: t.base, done: t.done })), streak: daily.streak, last: daily.last, n: daily.n || 0 },
    });
    for (const k of SKILLS) s.cd[k.id] = state.skills[k.id].cd;
    Object.assign(s, pw.save());
    return s;
  }
  function save() { if (persist) writeSave(getSnapshot()); }
  function load(raw) {
    const s = sanitize(raw); if (!s) return false;
    settleAll(); clearHazards(); resetRun(); clearTree(); cineCb = null; cineEnd = 0; owed = 0;
    nova = s.nova; deep = nova.best; if (nova.n && !nova.laws.length && !nova.pick) nova.pick = drawLaws(rng); W = lawFx(nova.laws); showLaws(); world.space?.stop?.(); world.setUniverse?.(nova.u);
    unit.E = 0; if (s.big) { unit.U = s.big.u; unit.E = s.big.e; s.money = s.big.m; s.runEarned = s.big.r; s.essence = s.big.s; }
    state.money = s.money; state.essence = s.essence; state.runs = s.runs; state.layer = s.layer; state.cleared = s.cleared; state.won = s.won; state.mutator = s.mutator; had = { ...s.rules }; pendingMut = s.pendingMut;
    runEarned = s.runEarned; state.runTime = s.runTime; state.bestLayer = bestLayer = s.bestLayer; state.vent = s.vent; bestWin = s.bestWin; daily = s.daily; tut = s.tut; moved = tut > 0 ? 9 : 0; tutT = 0; veinT = 0; lesson = null; lessonT = 0; lessonN = {}; endId = ''; endT = 6; clicks = early = 0;
    Object.assign(up, s.up); Object.assign(tree, s.tree); for (const k of LIFE) L[k] = fin(s.life[k], 0);
    L.lgEarned = Math.max(L.lgEarned, lg(L.earned)); L.lgDelivery = Math.max(L.lgDelivery, lg(L.bestDelivery)); L.lgEssence = Math.max(L.lgEssence, lg(L.essenceTotal)); // saves from before these had a logarithm
    ev.relics.clear(); for (const i of s.relics) ev.relics.add(i); for (const i of readDeep(s.deep)) ev.relics.add(i); state.relics = [...ev.relics];
    setRoad(); setFresh();
    for (const a of state.achievements) a.done = s.ach.includes(a.id);
    stars.reset();
    for (const k of SKILLS) state.skills[k.id].cd = s.cd[k.id];
    Object.assign(state.settings, s.settings); audio.setMusic(state.settings.music); audio.setSfx(state.settings.sfx);
    refresh(); fit(); applyLayer(s.cleared ? Math.max(s.remaining, 0) : s.remaining, true); anger = s.anger; pw.load(s); stars.quiet(); refresh(); for (const id in MASTERY) D[id].told = D[id].n; fit(); preview(); stats(); game.savedAt = s.t; stepDaily();
    return true;
  }
  function away(sec) {
    if (!(sec > 60) || D.robots === 0 || pendingMut || nova.pick) return 0;
    sec = Math.min(sec, F.hours * 3600);
    const v = Math.floor(robotRate() * (1 + TUNE.idleShare * state.layer) * TUNE.offline * 10 ** F.dream * W.away * sec);
    if (v <= 0) return 0;
    earn(v, 'bonus'); afford(); preview(); save();
    UI.showOffline(v, () => { P1.x = HOP.x; P1.y = HOP.y + 1; P1.z = HOP.z; fx.coinBurst(P1, 24); sfx('coin', 0.8); }, sec);
    return v;
  }
  function start() {
    if (state.phase !== 'title') return;
    state.phase = 'play'; pointer.down = false; lastWall = now(); audio.setCalm(false); stepDaily();
    const from = owed = game.savedAt; game.savedAt = 0; // until begin() pays the time away, a save still carries the old clock: closing the game during the opening scene must not lose it
    pw.open(bestLayer > 0 || state.runs > 0 || L.deliveries > 5, () => begin(from));
  }
  function begin(from) {
    owed = 0;
    if (nova.pick) chooseUniverse();
    else if (pendingMut) chooseMutator();
    else if (state.cleared) { if (needArmor() || bottom()) { state.phase = 'done'; toPlay(); } else offerNext(0); }
    else if (state.layer > 0 || tut >= 5) introduce();
    if (from > 0) away((now() - from) / 1000); // last, so its dialog lies on top
  }

  // ---------- slow tick ----------
  function stats() {
    const s = state.stats;
    s['Total ganho'] = fmtLg(L.lgEarned); s['Ganhos nesta rodada'] = coin(runEarned); s['Tempo de jogo'] = clock(L.playTime); s['Entregas'] = fmt(L.deliveries);
    s['Cargas perfeitas'] = fmt(L.perfects); s['Maior sequência perfeita'] = fmt(L.bestStreak); s['Maior combo'] = fmt(L.bestCombo); s['Maior entrega'] = fmtLg(L.lgDelivery);
    s['Veios cavados'] = fmt(L.veins); s['Erupções sem pancada'] = `${fmt(L.cleanEruptions)} / ${fmt(L.eruptions)}`; s['Robôs consertados'] = fmt(L.robotFixes); s['Pancadas levadas'] = fmt(L.hits); s['Caçambas derretidas'] = fmt(L.overheats);
    s['Vulcões explodidos'] = fmt(state.runs); s['Supernovas'] = fmt(nova.n); if (nova.n) s['Poeira estelar'] = `x${fmtLg(lgAdd(0, nova.dust))} nos ganhos`; s['Final mais rápido'] = bestWin ? clock(bestWin) : 'ainda nenhum'; s['Bônus de conquistas'] = `+${fmt(achCount())}% nos ganhos`;
    s['Camada mais funda'] = `${bestLayer + 1}: ${layerAt(bestLayer).name}`; s['Baús abertos'] = fmt(L.chests); s['Dias completados'] = fmt(L.dailies); s['Maior sequência de dias'] = fmt(L.dailyBest); s['Relíquias encontradas'] = fmt(ev.relics.size); s['Guardiões derrotados'] = fmt(L.bosses);
  }
  const achCtx = {
    get novas() { return nova.n; },
    L, get runs() { return state.runs; }, get bestLayer() { return bestLayer; }, get model() { return model(); }, get relics() { return ev.relics.size; }, get form() { return state.form; },
    get zeros() { return zerosLg(L.lgEarned); }, get formTop() { return Infinity; }, get essence() { return Math.max(0, L.lgEssence); },
  };
  const stars = state.stars = createStars(achCtx, state.achievements);
  function checkAch() {
    if (world.space?.on) return; // nothing in front of the Süpernova; it is said when the new universe stands
    let any = false;
    for (let i = 0; i < ACH.length; i++) if (!state.achievements[i].done && ACH[i][3](achCtx)) {
      state.achievements[i].done = any = true; sfx('achievement', 0.8); UI.toast(`Conquista: ${ACH[i][1]} (+1% nos ganhos)`, 'win');
    }
    const list = stars.news(); mastery(); const won = Object.keys(MASTERY).filter(id => D[id].n > D[id].told);
    for (const id of won) { // an ability has grown: its own show instead of the line of the achievement
      any = true; D[id].told = D[id].n; sfx('milestone', 0.8); UI.mastery({ id, name: SK[id]?.name || ULT_NAME, star: D[id].n, text: addText(id, D[id].n) });
    }
    for (const w of list) {
      any = true; if (w.gain && !won.some(id => MASTERY[id].fam === stars.rows[w.i].id)) { sfx('achievement', 0.8); UI.toast(starText(w.title, w.star, w.gain), 'win'); }
      if (w.star % 5 === 0) { fx.confetti(); UI.banner(...metalUp(w), 'win', 3); } // a row of five is full, the next metal begins
    }
    if (any) refresh();
  }
  function tutorial(dt) {
    if (state.phase !== 'play') return show(null);
    if (tut === 0 && (moved > 5 || state.load > 0)) tut = 1;
    if (tut === 1 && state.load > D.cap * 0.2) tut = 2;
    if ((tut === 2 || tut === 3) && state.load <= 0 && !state.lowered) tut = 1; // melted or spilled: once more
    let s = null;
    if (tut <= 3) s = TUT[tut];
    if (tut === 2 && !state.lowered) s = 'dig';
    if (tut < 3 && (pileT -= dt) <= 0) { pileT = 0.4; const p = field.topPoint(); if (p) { pile.x = fin(p.x, FLD.cx); pile.y = fin(p.y, 2); pile.z = fin(p.z, FLD.cz); } }
    if (tut < 3) tutAt(pile.x, pile.y, pile.z);
    if (tut === 4) { if (tutT === 0) tutT = time + 6; s = 'heat'; if (time > tutT) { tut = 5; } }
    if (tut === 5 && state.upgrades.scoop.can) s = 'upgrade';
    if (tut === 6 && vein.on && L.veins === 0 && veinT < 12) { veinT += dt; s = 'vein'; tutAt(vein.x, vein.y + 0.4, vein.z); }
    if (tut === 6 && (state.erupting || anger > 0.82)) s = !state.erupting ? 'anger' : eruptT > 6 ? 'erupt' : null;
    if (tut >= 5 && chest.on && L.chests === 0 && !state.erupting && s !== 'upgrade') { s = 'chest'; tutAt(chest.x, chest.y + 1.6, chest.z); }
    if (tut === 7 && !state.erupting) tut = 8;
    if (tut >= 5 && L.robotFixes === 0) for (const r of robots) if (r.down) { s = 'robot'; tutAt(r.x, r.y + 1.4, r.z); break; }
    if (introT > 0) introT -= dt; else if ((!s || s === 'chest' || s === 'vein') && state.ult.ready && L.ults === 0 && !state.erupting) s = 'ult'; // the chest waits, and the tornado digs it up too
    if (!s && tut >= 8 && introT <= 0 && !state.erupting && !state.danger) s = endless(dt);
    if (lessonT > 0 && !(state.erupting && lesson !== 'late')) { lessonT -= dt; if (lesson === 'more' && state.lowered && state.fill > 0.5) lessonT = 0; if (lesson === 'hold' && state.fill > 0.3) lessonT = 0; if (lessonT > 0) s = lesson; if (lesson === 'hold') tutAt(pile.x, pile.y, pile.z); }
    show(s);
  }
  // The things without an end, each explained once, the first time it matters. `tut` goes on past 8 with one bit for each, so the save needs no new field.
  const ENDLESS = [
    [1, 'star', () => { for (const id in state.upgrades) { const u = state.upgrades[id]; if (u.goal > 0 && u.level > 0 && u.goal - u.level <= 3) { state.tutCard = id; return true; } } return false; }],
    [2, 'ring', () => state.treeOpen > 1],
    [4, 'stars', () => stars.total >= 12],
  ];
  function endless(dt) {
    if ((endT -= dt) > 0) { if (endId === 'star' && !ENDLESS[0][2]()) { endT = 30; endId = ''; } return endId || null; }
    if (endId) { endId = ''; endT = 30; return null; } // a pause before the next one
    for (const [bit, id, when] of ENDLESS) if (!((tut - 8) & bit) && when()) { tut += bit; endId = id; endT = 9; return id; }
    endT = 0.5; return null;
  }
  let endId = '', endT = 6;
  const pile = { x: FLD.cx, y: 2, z: FLD.cz };
  // answers a mistake where it happens; each one a few times at most
  function teach(id, sec) { if (state.phase !== 'play' || L.playTime > 900 || (lessonN[id] || 0) >= 3) return; lessonN[id] = (lessonN[id] || 0) + 1; lesson = id; lessonT = sec; }
  function tutAt(x, y, z) { const p = game.project?.(x, y, z); if (p) { state.tutAt.x = p.x; state.tutAt.y = p.y; } }
  function show(s) { if (s !== tutShown) { tutShown = s; UI.tutorial(s); } }

  function step(dt) {
    fit(); time += dt;
    if (invuln > 0) invuln -= dt;
    pw.step(dt); ev.step(dt); stepScoop(dt); stepSkills(dt); stepVein(dt); stepChest(dt); stepHazards(dt); stepAnger(dt); stepRobots(dt); stepLayer(dt); stepAutoBuy(dt); stepCine(dt);
    if (state.phase === 'play' && state.combo > 0 && !pw.lifted) { comboT -= dt; if (comboT <= 0) loseCombo(); }
    state.comboTime = state.combo > 0 ? clamp(comboT / (D.comboTime * ev.M.comboTime), 0, 1) : 0;
    for (const p of pays) if (p.on && time > p.limit) settle(p);
    secT += dt;
    if (secT >= 0.5) {
      // average over ~20 s, honest from the first second
      emaN = Math.min(1, emaN + secT / 20); ema += (secAcc / secT - ema) * Math.min(1, secT / (20 * Math.max(0.12, emaN))); state.moneyPerSec = ema < 0.05 ? 0 : ema;
      secT = 0; secAcc = 0; preview(); if (state.progress > 0.5) scout(); checkAch(); stats(); stepDaily(); setFresh();
    }
  }

  // called instead of update while a dialog is open: menu time is no income, but a computer that slept meanwhile is
  function hold() {
    pointer.down = false; for (const k in loops) if (k !== 'lava') loop(k, 0);
    const w = now(), gap = (w - lastWall) / 1000; lastWall = w; if (gap > 60) slept += gap;
  }
  function update(dt) {
    if (state.paused) { hold(); return; }
    if (!headless) {
      const w = now(), gap = (w - lastWall) / 1000 + slept; lastWall = w; slept = 0;
      if (gap > 60 && state.phase === 'play') away(gap);
      saveT += clamp(gap, 0, 1); if (saveT > 10 && state.phase !== 'title') { saveT = 0; save(); }
    }
    dt = clamp(fin(dt, 0), 0, 1);
    if (dt > 0) { const n = Math.ceil(dt / 0.0501), h = dt / n; for (let i = 0; i < n; i++) step(h); }
    afford(); tutorial(dt);
    craneArg.x = scoop.x; craneArg.y = scoop.y; craneArg.z = scoop.z; craneArg.sway.x = scoop.sx; craneArg.sway.z = scoop.sz; craneArg.heat = state.heat; craneArg.stunned = state.stunned; craneArg.open = clamp(openT / 0.45, 0, 1);
    world.crane.set(craneArg); pw.draw(dt);
    dripArg.x = scoop.x; dripArg.y = scoop.y - 0.9; dripArg.z = scoop.z; dripArg.rate = state.stunned ? 1 : clamp((state.heat - 0.45) / 0.55, 0, 1); fx.dripSet(dripArg);
    let pend = 0; for (const p of pays) if (p.on && p.kind !== 'dyn') pend = 1;
    beltV += ((pend ? 1 : Math.min(0.4, robots.length * 0.05)) - beltV) * Math.min(1, dt * 3); if (Math.abs(beltV - beltSent) > 0.02) { beltSent = beltV; world.belt.setLoad(beltV); }
    game.loadView?.set?.(state.fill, state.layer);
  }
  let beltV = 0, beltSent = -1;

  // ---------- boot ----------
  if (!(persist && load(readSave()))) { refresh(); applyLayer(1, true); preview(); stats(); audio.setMusic(state.settings.music); audio.setSfx(state.settings.sfx); }
  if (!headless && typeof document !== 'undefined') {
    const bye = () => { if (state.phase !== 'title') save(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pointer.down = false; bye(); } });
    globalThis.addEventListener?.('pagehide', bye);
  }
  return game;
}

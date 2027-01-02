// What 2.0 brought: the Lava Tornado, the evolution of the machine, the phoenix, and the short film scenes around them.
// game.js calls step(), draw() and the on… hooks. Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { DRAWN, formOf, stageAt, nextOf, stepsOf, tellOf, lookOf, ranksOf } from './evrim.js';
import { lg, fmtLg } from './numbers.js';
import { starOf } from './config.js';

const t = (tr, en) => (EN ? en : tr), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const ULT = {
  time: 9, loads: 8, form: 1.5, bite: 0.03, most: 6, pay: 1.5, r: 3.2, y: 7.7, speed: 15, blast: 2, share: 0.1, known: 0.6, early: 0.3, boss: 0.45, bossNova: 2, combo: 3,
  perfect: 0.018, streak: 0.002, full: 0.012, vein: 0.02, royal: 0.06, chest: 0.06, brave: 0.08, first: 2.2, auto: 0.4, from: 2,
};
export const BIRD = { first: 70, gap: [150, 240], time: 10.5, need: 3, sec: 15, tap: 5, boost: 3, from: 6 };
const L2 = Math.log10(2), FB = 0.1; // income per evolution, form or rank; from the eleventh form on every new form also doubles it

const ROBOT = [4, 10, 18, 28, 42], PLANT = [6, 14, 26, 42]; // levels of Robot Motoru and Rafineri at which the crew and the plant change their look
const coatAt = l => Math.max(0, Math.floor((l || 0) / 25) - 1); // after the drawn looks every star brings a new coat (world/coat.js), without an end
const stepOf = (list, l) => { let n = 0; while (n < list.length && l >= list[n]) n++; return n; };

export const POWER_ACH = [
  ['ult1', t('Hortumu Saldık', 'Soltem o Tornado'), t('İlk Lav Hortumunu kullan', 'Use seu primeiro Tornado de Lava'), g => g.L.ults >= 1],
  ['ult25', t('Bugün Hava Hortumlu', 'Tá Chovendo Lava'), t('Lav Hortumunu 25 kez kullan', 'Use o Tornado de Lava 25 vezes'), g => g.L.ults >= 25],
  ['form5', t('Ejderi Olan Vinç', 'Meu Guindaste Tem um Dragão'), t('Zümrüt Ejder formuna ulaş', 'Chegue à forma Dragão de Esmeralda'), g => g.form >= 4],
  ['form10', t('Güneşi Kafesledim', 'Sol na Gaiola'), t('Güneş Kalbi formuna ulaş', 'Chegue à forma Coração do Sol'), g => g.form >= 9],
  ['bird1', t('Kuş Değil Alev', 'Não É Pássaro, É Fogo'), t('İlk Anka’yı yakala', 'Capture sua primeira fênix'), g => g.L.birds >= 1],
  ['bird25', t('Kuş Gözlemcisi', 'De Olho nos Pássaros'), t('25 Anka yakala', 'Capture 25 fênix'), g => g.L.birds >= 25],
];

export function createPower(g) {
  const { state, scoop, world, fx, audio, rng, L } = g, W = world;
  const u = state.ult = { k: 0, ready: false, on: false, left: 0, n: 0 };
  state.form = 0; state.rank = 0; state.bird = null; state.bars = false;
  const pct = n => (EN ? '+' + Math.round(n * FB * 100) + '%' : '+%' + Math.round(n * FB * 100)), gain = (from, to) => (to.n >= DRAWN && to.n > from.n ? 'x' + fmtLg((to.n - Math.max(DRAWN - 1, from.n)) * L2) : pct(stepsOf(to.n, to.rank) - stepsOf(from.n, from.rank)));
  // the gallery: every form so far (the newest forty) and the next three
  state.forms = [];
  function showForms() {
    const F = state.forms, last = Math.max(DRAWN - 1, state.form + 3); F.length = 0;
    for (let n = Math.max(0, state.form - 40); n <= last; n++) { const f = formOf(n), have = n <= state.form; f.have = have; f.rank = n < state.form ? 9 : n === state.form ? state.rank : 0; f.bonus = !n ? '' : n >= DRAWN ? 'x2' : pct(1); F.push(f); }
  }
  showForms();

  // ---------- things that happen a moment later; they run in every phase except a pause ----------
  const cues = [];
  const cue = (sec, fn) => { cues.push({ t: sec, fn }); };
  function stepCues(dt) { for (let i = cues.length - 1; i >= 0; i--) { const c = cues[i]; if ((c.t -= dt) <= 0) { cues.splice(i, 1); c.fn(); } } }

  // ---------- slow motion: main.js asks how much of the real time passes in the game ----------
  let slowK = 1, slowT = 0;
  const slow = (k, sec) => { if (state.settings.reducedMotion) return; slowK = k; slowT = sec; };
  function flow(dt) { if (slowT <= 0) return dt; slowT -= dt; return dt * (slowT < 0.15 ? slowK + (1 - slowK) * (1 - Math.max(0, slowT) / 0.15) : slowK); }

  // ---------- film scenes: the game holds its breath, the camera plays, then everything goes on ----------
  let scene = null;
  function play(name, at, sec, end, bars = true, seed = 0) {
    if (scene) finish();
    const s = scene = { t: sec + 0.5, end, name }; state.phase = 'cinematic'; state.bars = bars; g.pointer.down = false;
    if (W.cam?.play) W.cam.play(name, at, sec, () => { if (scene === s) finish(); }, seed); else finish();
  }
  function finish() { const s = scene; if (!s) return; scene = null; state.bars = false; if (state.phase === 'cinematic') state.phase = 'play'; s.end?.(); }

  // ---------- evolution ----------
  // the second form comes half way through the very first layer, so that nobody leaves without having seen the machine change
  let early = false;
  const best = () => g.bestLayer(), stage = () => { const s = stageAt(best() + 1); if (early && !s.n) s.n = 1; return s; }, earned = () => stage().n;
  function sooner() {
    if (early || plain || best() > 0 || state.layer > 0 || state.progress < 0.5) return;
    // asked often: on a phone the finger stays down between two loads, and the scoop is only empty and up for a moment
    cue(0.4, function go() { if (early || best() > 0) return; if (state.phase !== 'play' || state.erupting || state.danger || u.on || state.load > 0 || state.lowered) return cue(0.1, go); early = true; evolve(); });
    waiting = true;
  }
  let waiting = false;
  const flashAt = { x: 0, y: 0, z: 0 };
  function wear(s) { state.form = s.n; state.rank = s.rank; showForms(); W.crane.setForm?.(s.n, true, s.rank); }
  function evolve(end) {
    const was = { n: state.form, rank: state.rank }, to = stage(); if (to.n < was.n || (to.n === was.n && to.rank <= was.rank)) { end?.(); return false; }
    const L = lookOf(to.n), F = tellOf(to.n, to.rank), N = nextOf(to.n, to.rank), old = lookOf(was.n).a, seed = L.seed + to.rank * 37, plainOne = to.n < 2;
    audio.sfx('evolve'); W.miner.awe?.(g.scoopPos, 3);
    cue(1.1, () => W.crane.setForm?.(to.n, false, to.rank)); // the old shell bursts half a second later
    if (!plainOne) cue(0.3, () => fx.gather?.(scoop.x, scoop.y, scoop.z, L.a, L.a2, seed, 1.3));
    cue(1.5, () => g.UI().evolve?.({ form: to.n, rank: to.rank, name: F.name, desc: F.desc, bonus: gain(was, to), next: N.rank ? t(`Hortumun da güçlendi. Sıradaki sürpriz ${N.at}. katmanda`, `Seu tornado também ficou mais forte. Próxima surpresa na Camada ${N.at}`) : t(`Hortumun da güçlendi. Sıradaki evrim ${N.at}. katmanda`, `Seu tornado também ficou mais forte. Próxima evolução na Camada ${N.at}`) }));
    cue(1.6, () => { flashAt.x = scoop.x; flashAt.y = scoop.y; flashAt.z = scoop.z; fx.evolve?.(scoop.x, scoop.y, scoop.z, old, L.a, plainOne ? 0 : seed); audio.sfx('evolveDone', { pitch: to.rank ? 1 + 0.06 * to.rank : 1 }); W.miner.cheer(); g.shake(0.6); });
    if (!plainOne) cue(4.1, () => fx.show?.(seed, { n: Math.min(8, 3 + (stepsOf(to.n, to.rank) >> 3)), tint: L.h }));
    state.form = to.n; state.rank = to.rank; showForms(); g.refresh(); g.save();
    play('evolve', g.scoopPos, 4, end, true, seed); return true;
  }

  // ---------- first start of 2.0 ----------
  // A player who comes back sees the mine from above, dives in, the machine leaps to the form it has earned, and the tornado is ready. A new player gets only the dive.
  let seen = false, plain = false;
  function open(old, end) {
    const calm = state.settings.reducedMotion;
    if (plain) { seen = true; wear(stage()); end?.(); return; }
    if (seen || !W.cam?.play) { seen = true; evolve(end); return; }
    seen = true; audio.sfx('arrive');
    if (old) g.UI().arrive?.({ title: t('Madenine hoş geldin', 'Que bom ver você de volta na mina'), sub: t('Volkan hiç bu kadar öfkeli olmamıştı', 'O vulcão nunca esteve tão bravo') });
    play('arrive', null, calm ? 1.6 : 3.2, () => {
      if (old) { u.k = Math.max(u.k, 1); birdT = 5; }
      evolve(end);
    });
  }

  // ---------- milestones: every 25th level of a card or a node doubles its power ----------
  // The first time it is a big moment, and every star after it brings another show. When they come thick and fast (autopilot, buying the maximum) only the machine flares up.
  let showT = 0; const at = { x: 0, y: 0, z: 0 }, KIND = { scoop: 1, crane: 2, armor: 3, robots: 4, belt: 5, refinery: 6, storm: 7, vein: 8, focus: 9, luck: 10 };
  const TINT = { scoop: 0.12, crane: 0.1, armor: 0.03, robots: 0.47, belt: 0.72, refinery: 0.07, storm: 0.05, vein: 0.55, focus: 0.16, luck: 0.36 }, COLOR = { scoop: '#ffc83a', crane: '#ffb52e', armor: '#ff7a35', robots: '#3fd6bd', belt: '#c3a8ff', refinery: '#ff8a4a', storm: '#ff7a1c', vein: '#5cf2ff', focus: '#ffe27a', luck: '#6df0ad' };
  function milestone(kind, id, star) {
    if (kind === 'tree') { audio.sfx('milestone', { pitch: 1 + 0.03 * (star % 8) }); return; } // the tree screen has its own picture
    const plant = id === 'refinery', crew = id === 'robots' || id === 'belt', quiet = showT > 0 || u.on || state.phase !== 'play';
    if (plant) { at.x = 13.4; at.y = 3; at.z = -1; } else if (crew) { at.x = 7.4; at.y = 1.7; at.z = 3.8; } else { at.x = scoop.x; at.y = scoop.y; at.z = scoop.z; }
    fx.power?.(at.x, at.y, at.z, COLOR[id], crew ? 0.9 : 1); W.miner.cheer(); if (crew) W.robots.cheer?.();
    if (quiet) { audio.sfx('milestone', { v: 0.5 }); g.shake(0.2); return; }
    showT = 7; audio.sfx('milestone', { pitch: 1 + 0.03 * (star % 8) }); g.shake(0.45); W.flash?.(COLOR[id], 0.3); W.cam?.punch?.(0.7);
    fx.show?.((KIND[id] || 11) * 7919 + star, { n: Math.min(7, 2 + star), tint: TINT[id], delay: 0.15 }); g.UI().star?.({ id, star, name: g.cardName(id) });
  }

  // ---------- the Lava Tornado ----------
  let ot = 0, ok = 0, payT = 0, pot = 0, acc = 0, shout = 0, bite = 0, hurtT = 0;
  const T = { on: false, x: 0, y: 0, z: 0, top: 0, k: 0, color: '#ffffff' }; let worn = 0, flown = 0; // the newest looks (fx/looks.js) the player was told about: the storm, the phoenix
  function charge(v) {
    if (u.on || state.phase !== 'play' || L.deliveries < ULT.from) return;
    const was = u.k; u.k = Math.min(1, u.k + v * g.W.charge * g.R.charge * (L.ults ? 1 : ULT.first) * (state.auto ? ULT.auto : 1));
    if (u.k >= 1 && was < 1) audio.sfx('ultReady');
  }
  function use() {
    if (state.phase !== 'play' || state.paused || u.on || u.k < 1) { if (!u.on) g.deny(); return false; }
    if (state.load > 0) g.deliver();
    u.on = true; u.k = 0; u.n = 0; u.left = 1; ot = ULT.time; payT = 0.5; pot = acc = shout = bite = 0; hurtT = 0.9; L.ults++; if (g.W.calm !== 1) g.refresh();
    g.calm(); audio.sfx('ult'); audio.setFever?.(1); W.fever?.(1); W.cam?.play?.('ult', g.scoopPos, 1); W.cam?.storm?.(true); slow(0.35, 0.3); g.shake(0.7); W.miner.awe?.(g.scoopPos, 3);
    if (L.ults <= 3) g.UI().banner(t('LAV HORTUMU!', 'TORNADO DE LAVA!'), t('Hortumu yığının üstünde gezdir', 'Guie o tornado pelo monte'), 'win', 2.2);
    else if (starOf(g.up.storm) > worn) g.UI().banner(t('YEPYENİ BİR HORTUM!', 'UM NOVO TORNADO!'), t('Yeni yıldız hortumu baştan yarattı', 'A nova estrela mudou todo o visual dele'), 'win', 2.2);
    worn = Math.max(worn, starOf(g.up.storm));
    return true;
  }
  // every form makes the storm stronger, and it always takes a bite out of the hill that can be seen, as long as the scoop is not hopelessly small for the layer
  // On new ground it never takes more than a set share of the mound, or a deep layer would be gone in one go: the force beyond that share pays instead of digging.
  function force() {
    const k = g.D.ult.k, all = g.D.hill / g.D.cap, b = k * (ULT.loads + ULT.form * stepsOf(state.form, state.rank)), want = clamp(ULT.bite * k * all, b, b * ULT.most);
    F.dig = Math.min(want, all * (state.layer < best() ? ULT.known : k * (state.layer < 9 ? ULT.early : ULT.share))); F.over = want / F.dig;
  }
  const F = { dig: 0, over: 1 };
  function stepUlt(dt) {
    u.ready = !u.on && u.k >= 1;
    if (!u.on || scene) return; // a scene in the middle of it (a guardian falls) holds the storm
    ot -= dt; u.left = clamp(ot / ULT.time, 0, 1);
    if (state.phase !== 'play') { end(true); return; }
    if ((bite += dt) >= 0.1 || ot <= 0) { force(); const got = g.rip(scoop.x, scoop.z, (ULT.r + 0.15 * Math.min(9, state.form)) * Math.max(1, g.D.scale * 0.85), F.dig / ULT.time * bite); bite = 0; pot += got.worth * F.over; acc += got.loads * F.over; } // in loads, veins included in its worth
    const n = Math.floor(acc + 1e-6); if (n > u.n) { L.deliveries += Math.min(n, 12) - Math.min(u.n, 12); u.n = n; } // counts for tasks like a dozen loads at most
    if ((hurtT -= dt) <= 0) { hurtT = ULT.time / 8; g.ev().onStorm(ULT.boss); } // a guardian is hit eight times, whatever the storm carries
    if ((payT -= dt) <= 0) { payT = 0.28; if (pot >= 1) { const v = Math.round(pot); pot = 0; g.throwOre(v, 12); shout += v; if (++T.beat % 3 === 0) { g.floatHopper('+' + g.fmt(shout)); shout = 0; } } }
    if (ot <= 0) end(false);
  }
  T.beat = 0;
  function end(early) {
    u.on = false; u.left = 0; u.ready = false; const x = scoop.x, z = scoop.z, y = g.ground(x, z);
    audio.setFever?.(boostOn() ? 0.6 : 0); W.fever?.(boostOn() ? 0.5 : 0); W.cam?.storm?.(false);
    fx.nova?.(x, y + 0.4, z, g.color(), 1); audio.sfx('nova'); g.shake(1); W.flash?.(g.color(), 0.55); W.cam?.punch?.(1);
    let v = pot; pot = 0;
    if (!early) { slow(0.3, 0.35); v += g.rip(x, z, 3.4, ULT.blast).worth * F.over; g.ev().onStorm(ULT.bossNova); g.addCombo(ULT.combo); W.miner.cheer(); }
    if (v >= 1) { g.throwOre(Math.round(v), 40); g.floatHopper('+' + g.fmt(Math.round(v + shout)), 'crit'); }
    L.ultBest = Math.max(L.ultBest || 0, u.n); shout = 0; if (g.W.calm !== 1) g.refresh();
  }

  // ---------- the phoenix ----------
  let birdT = BIRD.first, bird = null;
  const B = { on: false, x: 0, y: 0, z: 0, ry: 0, roll: 0, hurt: 0, k: 0 }, mark = { x: 0, y: 0, r: 60, hits: 0, need: BIRD.need };
  const boostOn = () => state.boost === 'fire';
  function stepBird(dt) {
    if (!bird) {
      if (state.phase !== 'play' || state.erupting || state.boss || u.on || L.deliveries < BIRD.from) return;
      if ((birdT -= dt) > 0) return;
      const wide = clamp(g.aspect(), 0.45, 2);
      bird = { t: 0, dir: rng() < 0.5 ? 1 : -1, w: 11 + 7.5 * wide, hits: 0, out: 0, wing: 0, low: globalThis.innerHeight < 481 ? 1 : 0 }; // on a phone held sideways it flies lower and nearer, or the panels at the top would cover it
      mark.hits = 0; mark.need = g.W.taps || BIRD.need; B.hurt = 0;
      audio.sfx('phoenix'); W.miner.awe?.(W.phoenix?.pos || B, 4);
      if (!L.birds) g.UI().banner(t('ANKA GELDİ!', 'UMA FÊNIX!'), mark.need === 3 ? t('Üç kez vur, hazinesini düşürsün', 'Acerte três vezes e ela deixa o tesouro cair') : t(`${mark.need} kez vur, hazinesini düşürsün`, `Acerte ${mark.need} vezes e ela deixa o tesouro cair`), 'win', 3);
      else if (Math.floor(L.birds / 10) > flown) g.UI().banner(t('YEPYENİ BİR ANKA!', 'UMA NOVA FÊNIX!'), t('On Anka daha yakaladın, bu kez bambaşka biri geldi', 'Mais dez capturadas, e esta é diferente de todas'), 'win', 2.6);
      flown = Math.max(flown, Math.floor(L.birds / 10));
    }
    const b = bird; b.t += dt; if (b.out > 0) b.out += dt; const s = b.t / BIRD.time * 2 - 1, f = 0.42 * s + 0.58 * s * s * s, df = 0.42 + 1.74 * s * s; // slow in the middle, so that it can be hit
    const px = B.x, py = B.y; B.x = 1 + b.dir * b.w * f; B.z = 1.8 + 2.6 * b.low + Math.sin(b.t * 0.7) * 0.5; B.y = 7.4 - 1.6 * b.low + 0.5 * Math.sin(b.t * 1.3) + 1.6 * s * s + (b.out > 0 ? b.out * b.out * 9 : 0);
    const vx = b.dir * b.w * df * 2 / BIRD.time, vy = b.t > dt ? (B.y - py) / Math.max(dt, 1e-3) : 0;
    B.ry = Math.atan2(vx, 0.25 * Math.cos(b.t * 0.7)); B.roll = clamp(-0.06 * vy, -0.25, 0.25); B.hurt *= Math.exp(-3.5 * dt);
    B.k = clamp(Math.min(b.t / 0.8, (BIRD.time - b.t) / 0.8), 0, 1) * (b.out > 0 ? clamp(1 - b.out / 0.8, 0, 1) : 1); B.on = true;
    if ((b.wing -= dt) <= 0) { b.wing = 1.15; audio.sfx('wing', { v: 0.5 }); }
    if (b.t >= BIRD.time || b.out > 0.85 || (state.phase !== 'play' && state.phase !== 'done')) { bird = null; B.on = false; B.k = 0; state.bird = null; birdT = (BIRD.gap[0] + (BIRD.gap[1] - BIRD.gap[0]) * rng()) / (g.W.birds * g.R.birds); }
  }
  function tap(sx, sy, touch) {
    const b = state.bird; if (!b || !bird || bird.out > 0 || Math.hypot(sx - b.x, sy - b.y) > b.r * (touch ? 1.35 : 1.15)) return false;
    bird.hits++; mark.hits = bird.hits; B.hurt = 1; const P = W.phoenix?.pos || B, last = bird.hits >= mark.need;
    audio.sfx('phoenixHit', { pitch: 1 + 0.18 * bird.hits }); fx.feathers?.(P.x, P.y, P.z, last ? 34 : 14, W.phoenix?.look); W.cam?.punch?.(last ? 0.9 : 0.4); g.shake(last ? 0.5 : 0.15);
    if (!last) { g.bonus(BIRD.tap, P.x, P.y, P.z, g.D.lgBird); return true; }
    bird.out = 0.001; L.birds++; state.bird = null; audio.sfx('treasure'); audio.sfx('ignite'); fx.nova?.(P.x, P.y - 1, P.z, W.phoenix?.look?.tint || '#ffb030', 0.6); W.flash?.(W.phoenix?.look?.tint || '#ffcf70', 0.4); slow(0.3, 0.3); W.miner.cheer();
    g.bonus(BIRD.sec, P.x, P.y, P.z, g.D.lgBird); g.boost('fire'); audio.setFever?.(0.6); W.fever?.(0.5); charge(0.2);
    g.UI().banner(t('ANKA ATEŞİ!', 'FOGO DA FÊNIX!'), t(`${Math.round(g.B.fire.time)} saniye boyunca: ${g.B.fire.desc.toLocaleLowerCase('tr')}`, `Por ${Math.round(g.B.fire.time)} segundos: ${g.B.fire.desc.toLowerCase()}`), 'win', 2.8); g.save();
    return true;
  }

  // ---------- once per picture ----------
  const A = { x: 0, y: 0, z: 0, r: 1.8, k: 0, color: '#ff9a3a' }, E = { x: 0, y: 0 };
  let robotLook = -1, plantLook = -1, robotCoat = 0, plantCoat = 0, late = 0;
  function look(instant) {
    const r = stepOf(ROBOT, g.up.belt), p = stepOf(PLANT, g.up.refinery);
    if (r !== robotLook) { robotLook = r; W.robots.setModel?.(r, instant); }
    if (p !== plantLook) { plantLook = p; W.refinery.setLevel?.(p, instant); }
    const rc = coatAt(g.up.belt), pc = coatAt(g.up.refinery); if (rc !== robotCoat) { robotCoat = rc; W.robots.setCoat?.(rc, instant); } if (pc !== plantCoat) { plantCoat = pc; W.refinery.setCoat?.(pc && pc + 3, instant); }
  }
  function draw(dt) {
    ok += ((u.on ? 1 : 0) - ok) * Math.min(1, dt * (u.on ? 5 : 9)); if (!u.on && ok < 0.01) ok = 0;
    T.on = ok > 0; T.x = scoop.x; T.z = scoop.z; T.y = g.ground(scoop.x, scoop.z); T.top = scoop.y - 0.9; T.k = ok; T.color = g.color(); T.star = starOf(g.up.storm); T.calm = state.settings.reducedMotion; fx.tornado?.set?.(T); W.crane.spin?.(ok); g.loop('tornado', ok);
    const c = state.phase === 'play' && state.combo > 2 ? clamp((state.combo - 2) / Math.max(1, state.comboMax - 2), 0, 1) : 0; A.x = scoop.x; A.y = scoop.y + 0.5; A.z = scoop.z; A.r = 1.8 * g.D.scale; A.k = Math.max(c, ok * 0.6); fx.aura?.set?.(A);
    B.n = Math.floor(L.birds / 10); B.calm = state.settings.reducedMotion; W.phoenix?.set?.(B);
    if (bird && bird.out <= 0 && B.k > 0.5) { const P = W.phoenix?.pos || B, s = g.project(P.x, P.y, P.z); if (s) { mark.x = s.x; mark.y = s.y; const q = g.project(P.x + 2.3, P.y, P.z); E.x = q ? q.x : s.x; mark.r = clamp(Math.abs(E.x - mark.x), 46, 150); state.bird = mark; } } else state.bird = null;
    if (++late % 6 === 0) { const N = nextOf(state.form, state.rank); W.crane.prepare?.(N.n, N.rank); W.robots.prepare?.(Math.min(5, robotLook + 1)); W.refinery.prepare?.(Math.min(4, plantLook + 1)); }
  }

  return {
    u, summon() { birdT = 0; }, skip() { plain = true; }, // for the tests
     flow, slow, cue, play, open, evolve, use, tap, charge, draw, look, boostOn, earned,
    get scene() { return scene ? scene.name : null; }, get lifted() { return u.on; }, get seen() { return seen; },
    lgMult: () => { const s = stage(); return lg(1 + FB * stepsOf(s.n, s.rank)) + Math.max(0, s.n - DRAWN + 1) * L2; }, // log10 of what the evolution adds to all income
    step(dt) { if (showT > 0) showT -= dt; stepCues(dt); if (scene && (scene.t -= dt) <= 0) finish(); stepUlt(dt); stepBird(dt); },
    milestone,
    boostEnd() { if (!u.on) { audio.setFever?.(0); W.fever?.(0); } },
    onPerfect(streak) { charge(ULT.perfect + ULT.streak * Math.min(6, streak)); if (streak > 1) W.cam?.punch?.(0.12 + 0.03 * Math.min(6, streak)); },
    onDeliver(full) { if (full) charge(ULT.full); if (!waiting) sooner(); }, onVein(royal) { charge(royal ? ULT.royal : ULT.vein); }, onChest() { charge(ULT.chest); }, onBrave() { charge(ULT.brave); },
    rescale(f) { pot = f(pot); shout = f(shout); }, // the money of the game changed its unit, see fit() in game.js
    quit() { if (u.on) { u.on = false; u.left = 0; if (g.W.calm !== 1) g.refresh(); W.cam?.storm?.(false); audio.setFever?.(0); W.fever?.(0); } if (bird) { bird = null; B.on = false; B.k = 0; state.bird = null; } pot = 0; },
    save: () => ({ ult: u.k, form: state.form, seen }),
    load(s) {
      if (scene && state.phase === 'cinematic') state.phase = 'play'; cues.length = 0; scene = null; state.bars = false; u.on = false; u.k = clamp(s.ult || 0, 0, 1); u.ready = u.k >= 1; seen = !!s.seen; bird = null; B.on = false; state.bird = null; birdT = BIRD.first;
      waiting = false; early = s.form >= 1; const now = stage(), n = clamp(s.form >= 0 ? s.form : 0, 0, now.n); wear({ n, rank: n === now.n ? now.rank : ranksOf(n) }); robotLook = plantLook = -1; look(true);
      worn = starOf(g.up.storm); flown = Math.floor(L.birds / 10);
    },
  };
}

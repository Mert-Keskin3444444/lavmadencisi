// Yüzlerce saatlik oyunu saniyeler içinde dener: oyunun kendi formülleriyle (config.js, magma.js), her şey log10 olarak.
// NOVA=1: süpernova da yapar, YASA=1: evrenlere rastgele yasa verir (gelir ve süre payı)
// node uzun.mjs [saat] [hiç | duvar (yavaşlayınca patlatır) | akıllı (sık patlatır) | saat sayısı] [güç]    güç: oyuncunun elle ne kadar iyi kazandığı (1 = dikkatli, 0.6 = dalgın, 1.4 = usta)
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), src = pathToFileURL(path.resolve(process.env.SRCDIR || D + '/../../../oyun/src')).href;
const C = await import(src + '/config.js'), M = await import(src + '/magma.js'), { TUNE: T, } = await import(src + '/game.js'), N = await import(src + '/numbers.js'), V = await import(src + '/evrim.js');
const lg = Math.log10, L2 = lg(2), add = (a, b) => { const h = Math.max(a, b), l = Math.min(a, b); return h - l > 17 ? h : h + lg(1 + 10 ** (l - h)); };
const NOVA = !!process.env.NOVA, WALL = +(process.env.DUVAR || 7.5);
const roadOf = z => { let k = 0; while (N.roadNeed(k) <= z) k++; return k; };
export function play({ hours = 100, plan = 'akıllı', skill = 1, step = 6, each } = {}) {
  const U = Object.fromEntries(C.UPGRADES.map(u => [u.id, u])), up = {}, tree = {}; for (const id in U) up[id] = 0;
  let ever = 0, uni = 0, dust = -9, uniE = -9, vent = 0, layer = 0, best = 0, law = { all: 0, time: 1 }, money = -9, run = -9, life = -9, ess = -9, essAll = -9, runs = 0, t = 0, runT = 0, tL = 0, left = 1, road = 0, F = M.treeFx(tree), won = false, buys = 0; const out = [], reb = [], nova = [];
  const star = l => C.starOf(l) * L2, card = (id, g) => up[id] * lg(g) + star(up[id]), soft = id => 0.4 * lg(1 + 0.25 * up[id]);
  const rates = () => {
    const robotMax = Math.min(T.crew, 14 - F.crew), robots = Math.min(14, Math.min(up.robots, robotMax) + F.crew), model = Math.max(0, up.robots - robotMax), trip = 12.4 / Math.min(4.6, 2.1 * (1 + 0.035 * up.belt)) + 0.9;
    const cap = 1 + card('scoop', T.capGrow), carry = lg(T.robotCarry) + card('belt', T.robotGrow) + model * lg(T.model) + star(up.robots) + F.robots, team = robots ? carry + lg(robots / trip) : -9;
    const hand = Math.max(0, up.crane - T.craneTop) * lg(T.craneHand) + star(up.crane) + F.scoop, top = Math.max(ever, best), at = V.stageAt(top + 1), evo = lg(1 + 0.1 * V.stepsOf(at.n, at.rank)) + Math.max(0, at.n - V.DRAWN + 1) * L2;
    const worth = card('refinery', T.refGrow) + star(up.storm) + star(up.vein) + star(up.focus) + star(up.luck) + F.might + road * L2 + evo + (dust > 0 ? lg(1 + 10 ** Math.min(300, dust)) + Math.max(0, dust - 300) : 0) + lg((1 + 0.01 * Math.min(40, 4 * top)) * 1.02 ** Math.min(99, top)) + C.lgValue(layer) + law.all, speed = lg(4.2 / (4.2 / (1 + T.craneSpeed * Math.min(up.crane, T.craneTop)) / F.speed * 0.55 + 4.2 * 0.45));
    const lift = Math.max(0, lg(T.liftShare * 4.2) + team - cap), pay = Math.max(hand, lift);
    // what a player gets out of a load on top of its plain worth: combo, perfect loads, veins; then chests, the tornado and the phoenix
    const extra = lg(1 + 0.55 * skill + 0.25 * 0.5 * skill * 10 ** Math.min(290, F.focus + soft('focus')) + 0.35 * skill * 10 ** Math.min(290, F.eye + soft('vein')) + 0.28 * skill * 10 ** Math.min(290, F.tornado + soft('storm')));
    const handM = worth + cap + pay - lg(4.2) + speed + extra + lg(0.7 + 0.3 * skill), crewM = worth + team, base = add(handM, crewM), gifts = lg(1 + 0.12 * skill * 10 ** Math.min(290, F.luck + soft('luck')) + 0.2 * skill * 10 ** Math.min(290, F.phoenix));
    const move = add(cap + lift - lg(4.2), team), dig = add(cap + lift - lg(4.2) + speed + lg((0.7 + 0.3 * skill) * (1 + 0.25 * skill)), team);
    return { money: base + gifts, move, dig };
  };
  const need = () => up.armor < C.layerAt(layer + 1).armor;
  let R = rates(); const all = ['armor', 'scoop', 'refinery', 'robots', 'belt', 'crane', 'storm', 'vein', 'focus', 'luck'];
  const shop = () => { for (const k of all) { if (Math.max(ever, best) < (U[k].opens || 0) || C.lgPrice(U[k], up[k]) > money - 3) continue; const n = C.levelsFor(U[k], up[k], money - 1.5); if (n > 0) { up[k] += n; buys++; } } // far too rich for single steps: the button that buys as many as the purse allows
    for (let g = 0; g < 60; g++) { let id = null, bc = Infinity; for (const k of all) { if (Math.max(ever, best) < (U[k].opens || 0)) continue; let c = C.lgPrice(U[k], up[k]); if (k === 'armor' && need()) c -= left < 0.4 ? 3 : 0.7; else if (k === 'armor') c += 1.5; if (U[k].opens) c += 0.8; if (c < bc) { bc = c; id = k; } } const p = C.lgPrice(U[id], up[id]); if (p > money) break; money = money - p > 17 ? money : lg(10 ** (money - p) - 1 + 1e-12) + p; up[id]++; buys++; } R = rates(); };
  const grow = () => { let open = 1; const sum = r => M.ringIds(r).reduce((n, id) => n + (tree[id] || 0), 0); for (let g = 0; g < 4000; g++) { while (sum(open - 1) >= M.ringNeed(open - 1)) open++; let id = null, bc = Infinity; for (let r = Math.max(0, open - 9); r < open; r++) for (const k of M.ringIds(r)) { const n = M.nodeOf(k), c = C.lgPrice(n, tree[k] || 0) - (n.kind === 'might' && n.ring !== 0 || k === 'might' ? 0.5 : 0); if (c < bc) { bc = c; id = k; } } const p = C.lgPrice(M.nodeOf(id), tree[id] || 0); if (p > ess) break; ess = ess - p > 17 ? ess : lg(10 ** (ess - p) - 1 + 1e-12) + p; tree[id] = (tree[id] || 0) + 1; } F = M.treeFx(tree); return open; };
  while (t < hours * 3600) {
    t += step; runT += step; const got = R.money + lg(step); money = add(money, got); run = add(run, got); uniE = add(uniE, got); life = add(life, got); const z = roadOf(life); if (z !== road) { road = z; R = rates(); }
    shop(); const sec = C.pace(C.lgMass(layer) - R.move, layer, best, vent, ever, uni, law.time);
    left -= step / sec * 10 ** (R.dig - R.move); each?.({ t, layer, sec, R, up, need: C.lgMass(layer) - R.move });
    if (left <= 0 && !need()) { out.push({ L: layer + 1, dk: (t - tL) / 60, t: t / 60, life, run: runs, sec, fresh: layer >= Math.max(best, ever), need: C.lgMass(layer) - R.move }); tL = t; let n = Math.max(1, C.leap(C.lgMass(layer) - R.move, layer, best, ever)); while (n > 1) { const to = C.layerAt(layer + n).armor; if (up.armor >= to) break; if (C.lgPrice(U.armor, to) < money - 0.5) { up.armor = to; break; } n = n >> 1; } layer += n; t += 3; runT += 3; left = 1; if (layer >= 5) won = true; best = Math.max(best, layer); R = rates(); }
    if (NOVA && sec > WALL * 60 * C.novaQuick(uni) && layer >= best && best + 1 >= C.novaNeed(uni, ever)) {
      dust = add(dust, C.novaDust(uniE)); ever = Math.max(ever, best); uni++; if (process.env.YASA) { const p = C.drawLaws(Math.random)[0], w = C.lawFx(p); law = { all: lg(w.all * w.ore), time: w.time }; } nova.push({ t: t / 3600, ever: ever + 1, dust, uniE }); for (const id in up) up[id] = 0; for (const id in tree) delete tree[id]; F = M.treeFx(tree);
      layer = best = vent = 0; money = run = uniE = ess = essAll = -9; left = 1; won = false; tL = t; runT = 0; R = rates(); continue;
    }
    const gain = lg(T.essK * (won ? T.winEssence : 1)) + T.essP * run;
    if (layer >= 2 && (plan === 'duvar' ? layer >= best && layer >= 9 && sec > WALL * 60 * C.novaQuick(uni) && gain > essAll - 3 : plan === 'akıllı' ? layer >= 9 && runT > 2400 && gain > essAll + (runs ? 0.35 : 0) && layer >= best * 0.9 : +plan ? runT > plan * 3600 : false)) {
      ess = add(ess, gain); essAll = add(essAll, gain); runs++; vent = best; const open = grow(), yol = F.might + Math.max(F.scoop, F.robots) + Math.max(F.eye, F.focus, F.tornado) + Math.max(F.luck, F.phoenix); reb.push({ yol, essAll, t: t / 3600, layer: layer + 1, life, gain, open, might: F.might }); for (const id in up) up[id] = 0; layer = 0; money = run = -9; left = 1; won = false; tL = t; runT = 0; R = rates();
    }
  }
  return { nova, ever: Math.max(ever, best), out, reb, up, tree, life, best, runs, buys };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , hours = 100, plan = 'akıllı', skill = 1] = process.argv, r = play({ hours: +hours, plan, skill: +skill }), f = r.out.filter(o => o.fresh), pick = f.filter((o, i) => i < 14 || i % Math.ceil(f.length / 26) === 0);
  console.log(`${hours} saat, ${plan}, güç ${skill}: en derin ${r.best + 1}, kazanç 10^${r.life.toFixed(0)}, ${r.runs} patlatma, ${r.buys} alım`);
  console.log(' ilk kez geçilen katman: dakika (toplam saat, 10^kazanç, güç farkı)'); console.log(' ' + pick.map(o => `${o.L}:${o.dk.toFixed(1)} (${(o.t / 60).toFixed(1)}s ${o.life.toFixed(0)} ${o.need.toFixed(1)})`).join('  '));
  if (r.reb.length) console.log(' patlatmalar: ' + r.reb.filter((q, i) => i < 8 || i % Math.ceil(r.reb.length / 14) === 0).map(q => `${q.t.toFixed(1)}s K${q.layer} öz10^${q.gain.toFixed(1)} halka${q.open} ağaç10^${q.yol.toFixed(1)}/${q.essAll.toFixed(1)}`).join(' | '));
  if (r.nova.length) console.log(' süpernova: ' + r.nova.filter((q, i) => i < 8 || i % Math.ceil(r.nova.length / 12) === 0).map((q, i) => `${q.t.toFixed(1)}s K${q.ever} toz10^${q.dust.toFixed(1)}`).join(' | '), 'toplam', r.nova.length, 'rekor', r.ever + 1);
  console.log(' kartlar', Object.values(r.up).join('/'));
}

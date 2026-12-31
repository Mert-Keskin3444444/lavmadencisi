// İnsan gibi oynayan üç botla (dalgın, dikkatli, usta) oyunun gerçek mantığını grafiksiz çalıştırır; her katmanın kaç dakika sürdüğünü ve nerede sıkıldığını yazar.
// node olcum.mjs <src klasörü> <dakika> [bot,bot] [tohum sayısı] [json]      SRC içindeki oyun/src
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [, , srcDir, mins = 60, who = 'dalgin,dikkatli,usta', seeds = 2, json = ''] = process.argv, src = pathToFileURL(path.resolve(srcDir)).href;
const { createGame } = await import(src + '/game.js'), { createSim } = await import(src + '/field/sim.js'), C = await import(src + '/config.js'), Gm = await import(src + '/game.js');
const POS = C.POS, F = POS.field, H = POS.hopper;
// reaction s, aim error, release timing error s, and how often the player notices things
// AYAR='{"ULT":{"perfect":0.03},"BIRD":{"sec":15}}' tries other numbers of power.js without touching the game
if (process.env.AYAR) { const P = await import(src + '/power.js'); for (const [k, v] of Object.entries(JSON.parse(process.env.AYAR))) Object.assign(P[k], v); }
const BOTS = {
  dalgin: { react: 0.42, aim: 0.95, relSd: 0.13, relBias: 0.03, dodge: 0.35, vein: 0.2, chest: 0.6, heat: 0.45, buyEvery: 9, skill: 0.25, idle: 0.16, fix: 0.3, pause: 0.55, smart: 0.3 },
  dikkatli: { react: 0.28, aim: 0.42, relSd: 0.055, relBias: 0, dodge: 0.85, vein: 0.7, chest: 0.9, heat: 0.92, buyEvery: 3.2, skill: 0.75, idle: 0.04, fix: 0.85, pause: 0.22, smart: 1 },
  usta: { react: 0.19, aim: 0.2, relSd: 0.026, relBias: 0, dodge: 0.97, vein: 0.95, chest: 1, heat: 1, buyEvery: 1.4, skill: 1, idle: 0, fix: 1, pause: 0.08, smart: 1 },
};
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283 * r());
const any = (over = {}) => new Proxy(over, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return t[k] = any(Object.assign(() => undefined, {})); }, apply: () => undefined });
const stub = over => { const f = () => undefined; return new Proxy(f, { get(t, k) { if (k in over) return over[k]; if (typeof k === 'symbol' || k === 'then') return undefined; return over[k] = stub({}); }, apply: () => undefined }); };

function run(kind, seed, limit) {
  const B = BOTS[kind], rng = mul(seed * 7919), q = []; Math.random = mul(seed + 3); let T = Date.UTC(2026, 11, 31, 9);
  const s = createSim(seed); const shape = C.hillOf || C.lookOf || (i => i);
  const field = { setLayer: (i, r = 1) => s.rebuild(shape(i), r), dig: s.dig, suck: s.suck, blast: s.blast, takeAnywhere: s.takeAnywhere, heightAt: s.heightAt, topPoint: s.topPoint, randomPoint: s.randomPoint, edgePoint: s.edgePoint, get remaining() { return s.remaining; }, pickColor: () => '#ffffff', setQuality() {}, createLoad: () => ({ set() {}, jiggle() {} }), setLavaLevel() {} };
  s.rebuild(0, 1);
  const world = stub({ phoenix: stub({ pos: undefined }), descend: cb => q.push([1.1, cb]), eruptFinale: cb => q.push([3, cb]) });
  const fx = stub({ stream(a, b, c, n, o = {}) { if (o.onEach) for (let i = 0; i < n; i++) q.push([(o.time || 1) * (0.6 + 0.4 * i / n), o.onEach]); return (o.time || 1) + (o.stagger || 0); } });
  const said = {}, ui = stub({ isBlocking: () => false, intro: undefined, showLayerDone: (i, cb) => q.push([1.8, () => cb()]), showWin: (i, cb) => q.push([4, () => cb()]), showOffline: (a, cb) => q.push([1, () => cb?.()]), showMutatorChoice: (l, cb) => q.push([2, () => cb(l[0].id)]), toast: t => { said[t] = (said[t] || 0) + 1; } });
  const audio = stub({});
  const g = createGame({ world, fx, field, audio, rng: mul(seed + 99), headless: true, now: () => T }); g.ui = ui; g.project = (x, y, z) => ({ x: 640 + x * 40, y: 400 - y * 20 + z * 10 }); const g0 = { ult: 0 }; let birdT = 0; const S = g.state, G = g.debug, P = g.pointer, L = G.L; if (S.settings) S.settings.auto = false; g.start();
  let t = 0, mode = 'go', tx = 0, tz = 0, buyT = 0, wait = 0, dodgeT = 0, ddx = 0, ddz = 0, relAt = 0, lf = 0, fr = 0, downT = 0, watch = true, fixT = 0, useVein = false, holdSince = -1, aimT = 0; const seen = new Map();
  const pick = () => {
    const ch = G.chest?.on && !G.chest.hidden && rng() < B.chest ? G.chest : null; useVein = !ch && G.vein.on && rng() < (G.ev?.follow?.() ? Math.max(B.vein, 0.6 * B.smart) : B.vein);
    const p = ch || (rng() < B.smart && G.ev?.pilot?.()) || (useVein ? G.vein : rng() < 0.6 ? field.topPoint() : field.randomPoint(0.8) || field.topPoint()) || { x: F.cx, z: F.cz }; tx = p.x + gauss(rng) * B.aim; tz = p.z + gauss(rng) * B.aim;
  }; pick();
  const shop = () => {
    let best = null, bs = 0; const inc = Math.max(1, S.moneyPerSec), rob = Math.min(0.9, G.robotRate() / inc), TU = Gm.TUNE;
    for (const [id, u] of Object.entries(S.upgrades)) {
      if (u.level >= u.max || u.open === false) continue;
      let v = { scoop: 0.12, crane: u.level < (TU.craneTop ?? 99) ? 0.032 : 0.085, armor: 0.02 + (S.layer >= 1 ? 0.015 : 0), refinery: Math.log(TU.refGrow), robots: G.D.robots ? (u.level >= 12 ? 0.26 * rob : rob / G.D.robots * 0.9) : 0.06, belt: rob * 0.24 }[id] ?? 0.05;
      if (id === 'armor' && C.layerAt && u.level < C.layerAt(S.layer + 1).armor) v += 0.02 + 0.12 * S.progress + (S.cleared ? 9 : 0);
      if (kind === 'dalgin') v = 0.05 + rng() * 0.1;
      const k = v / u.cost; if (k > bs) { bs = k; best = [id, u]; }
    }
    if (!best) return; if (best[1].can) { g.actions.buy(best[0]); if (++shop.n % 12) shop(); }
    else if (best[1].cost > S.money + inc * 25) { let c = null; for (const [id, u] of Object.entries(S.upgrades)) if (u.can && (!c || u.cost < c[1].cost)) c = [id, u]; if (c && c[1].cost < S.money * 0.35) g.actions.buy(c[0]); }
  }; shop.n = 0;
  const bot = dt => {
    if (S.phase !== 'play') { P.down = false; mode = 'go'; return; }
    if ((buyT -= dt) <= 0) { buyT = B.buyEvery * (0.6 + 0.8 * rng()); shop(); for (const k in S.tree) if (S.tree[k].can && k === 'might') g.actions.buyTree(k); }
    if (S.cleared && !S.armorNeed && !S.erupting && rng() < dt / 4) { P.down = false; g.actions.nextLayer(); return; }
    if (S.ult?.ready && rng() < B.skill * dt * 0.7) { g.actions.ult(); g0.ult++; }
    if (S.bird && (birdT -= dt) <= 0) { birdT = 0.55 + B.react * 2 * rng(); if (rng() < B.skill) g.tapScreen(S.bird.x, S.bird.y, 14); }
    if (S.ult?.on) { // steering the tornado: along the tops of the hill
      if ((aimT += dt) > 0.8) { aimT = 0; const p = field.topPoint(); if (p) { tx = p.x + gauss(rng) * B.aim; tz = p.z + gauss(rng) * B.aim; } } P.x = tx; P.z = tz; P.down = true; mode = 'go'; return; }
    dodgeT -= dt;
    for (const h of G.hazards) if (h.on) {
      if (!seen.has(h.id)) seen.set(h.id, { t: t + B.react * (0.8 + 0.5 * rng()), ok: rng() < B.dodge });
      const o = seen.get(h.id), d = Math.hypot(G.scoop.x - h.x, G.scoop.z - h.z);
      if (o.ok && t > o.t && d < h.r + 0.7 && h.t > h.warn - 0.85) { dodgeT = 0.12; const k = d > 0.2 ? 1 / d : 1; ddx = d > 0.2 ? (G.scoop.x - h.x) * k : 1; ddz = d > 0.2 ? (G.scoop.z - h.z) * k : 0; }
    }
    if (seen.size > 60) seen.clear();
    if (dodgeT > 0) { P.down = false; P.x = G.scoop.x + ddx * 3; P.z = G.scoop.z + ddz * 3; if (mode === 'dig') mode = S.load > S.cap * 0.55 ? 'haul' : 'go'; return; }
    if (wait > 0) { wait -= dt; P.down = false; return; }
    if (S.stunned) { P.down = false; mode = 'go'; return; }
    if (G.ev?.hold?.()) { if (holdSince < 0) holdSince = t; if (t - holdSince > B.react * 2 && B.smart > 0.5) { P.down = false; if (mode === 'dig') mode = S.load > S.cap * 0.5 ? 'haul' : 'go'; } } else holdSince = -1;
    if (rng() < B.skill * dt * 0.8) { const k = S.skills; if (k.dynamite.unlocked && !k.dynamite.cd && field.remaining > 0.1) g.actions.skill('dynamite'); else if (k.magnet.unlocked && !k.magnet.cd && mode === 'go') g.actions.skill('magnet'); else if (k.frost.unlocked && !k.frost.cd && (S.erupting ? S.eruptLeft < 11 : S.heat > 0.6 && S.anger < 0.5)) g.actions.skill('frost'); }
    if ((fixT -= dt) <= 0) { fixT = 1.2; for (const r of G.robots) if (r.down && rng() < B.fix * 0.7) { g.actions.clickAt(r.x + gauss(rng) * 0.3, r.z + gauss(rng) * 0.3); break; } }
    if (mode === 'go') {
      if ((aimT += dt) > 4) { aimT = 0; pick(); }
      if (useVein && !G.vein.on) pick(); else if (useVein && G.ev?.follow?.()) { tx = G.vein.x; tz = G.vein.z; }
      P.x = tx; P.z = tz; P.down = false;
      if (S.skills.magnet.active > 0.05 && S.load >= S.cap * 0.9) mode = 'haul';
      else if (Math.hypot(G.scoop.x - tx, G.scoop.z - tz) < 0.5 && (S.heat < (B.heat > 0.8 ? 0.22 : 0.6) || S.load > 0) && holdSince < 0) { mode = 'dig'; downT = 0; relAt = 0; lf = S.load / S.cap; fr = 0; watch = rng() < B.heat; P.down = true; aimT = 0; }
    } else if (mode === 'dig') {
      P.down = true; downT += dt; const f = S.load / S.cap; if (useVein && G.ev?.follow?.() && G.vein.on) { P.x = G.vein.x; P.z = G.vein.z; }
      if (f > lf) fr += ((f - lf) / dt - fr) * (fr ? 0.2 : 1); lf = f;
      if (!relAt && f > 0.86 && fr > 0) relAt = t + (0.965 - f) / Math.min(fr, G.D.dig * Gm.TUNE.taper) + gauss(rng) * B.relSd + B.relBias + (rng() < B.idle ? 0.3 : 0);
      if ((relAt && t >= relAt) || (watch && S.heat > 0.9 && f < 0.88) || downT > 4.5) { P.down = false; mode = f > 0.3 || field.remaining < 0.03 ? 'haul' : 'go'; if (mode === 'go') pick(); }
    } else {
      P.down = false; P.x = H.x + gauss(rng) * 0.02; P.z = H.z;
      if (S.load <= 0) { mode = 'go'; pick(); aimT = 0; wait = B.pause * rng() * 2; if (rng() < B.idle) wait += 2; }
    }
  };
  const DT = 1 / 30, out = []; let cur = null; const first = {};
  const open = () => { cur = { L: S.layer, t0: t, gap: 0, maxGap: 0, base: { ...L }, by: { ...G.by }, gate: 0, quiet: 0, maxQuiet: 0 }; }; open();
  const shut = () => { const d = k => (L[k] || 0) - (cur.base[k] || 0), tot = d('earned') || 1, dt = t - cur.t0; out.push({ L: cur.L + 1, dk: dt / 60, kapi: cur.gate / 60, bosluk: cur.maxGap, sakin: cur.maxQuiet, alim: d('purchases') / (dt / 60), yuk: d('deliveries'), kus: d('perfects') / Math.max(1, d('deliveries')), erime: d('overheats'), isabet: d('hits'), patlama: d('eruptions'), temiz: d('cleanEruptions'), sandik: d('chests'), el: ((G.by.hand || 0) - (cur.by.hand || 0) + (G.by.dyn || 0) - (cur.by.dyn || 0)) / tot, odul: ((G.by.bonus || 0) - (cur.by.bonus || 0)) / tot, lv: Object.values(S.upgrades).map(u => u.level).join('/'), kazanc: L.earned }); };
  while (t < limit) {
    t += DT; T += DT * 1000; for (let i = q.length - 1; i >= 0; i--) if ((q[i][0] -= DT) <= 0) { const cb = q[i][1]; q[i] = q[q.length - 1]; q.pop(); cb(); }
    bot(DT); g.update(DT);
    if (S.phase === 'play') {
      const can = Object.values(S.upgrades).some(u => u.can); cur.gap = can ? 0 : cur.gap + DT; cur.maxGap = Math.max(cur.maxGap, cur.gap); if (S.cleared) cur.gate += DT;
      const ev = can || G.vein.on || S.erupting || G.chest?.on || Object.values(S.skills).some(k => k.unlocked && k.cd <= 0); cur.quiet = ev ? 0 : cur.quiet + DT; cur.maxQuiet = Math.max(cur.maxQuiet, cur.quiet);
      for (const [k, v] of [['alim', L.purchases > 0], ['robot', L.robotsBought > 0], ['kusursuz', L.perfects > 0], ['patlama', L.eruptions > 0], ['sandik', L.chests > 0]]) if (v && !(k in first)) first[k] = t;
    }
    if (S.layer !== cur.L) { shut(); open(); }
  }
  shut(); out[out.length - 1].bitmedi = true;
  return { kind, seed, hortum: g0.ult, anka: L.birds || 0, first, out, earned: L.earned, layer: S.layer, prog: S.progress };
}
const res = []; for (const k of who.split(',')) for (let s = 1; s <= +seeds; s++) res.push(run(k, s, +mins * 60));
if (json) console.log(JSON.stringify(res)); else for (const r of res) {
  console.log(`\n${r.kind} tohum ${r.seed}: ${mins} dk sonunda katman ${r.layer + 1} %${Math.round(r.prog * 100)}. İlk alım ${Object.entries(r.first).map(([k, v]) => `${k} ${v < 90 ? v.toFixed(0) + 'sn' : (v / 60).toFixed(1) + 'dk'}`).join(', ')}`);
  console.log(' kat    dk  kapı boşluk sakin alım/dk  yük kus% erime isabet temiz/patl sandık el% ödül%  seviyeler');
  for (const o of r.out) console.log(`${String(o.L).padStart(4)} ${o.dk.toFixed(1).padStart(5)}${o.bitmedi ? '+' : ' '}${o.kapi.toFixed(1).padStart(4)} ${o.bosluk.toFixed(0).padStart(5)}s ${o.sakin.toFixed(0).padStart(4)}s ${o.alim.toFixed(1).padStart(6)} ${String(o.yuk).padStart(5)} ${(o.kus * 100).toFixed(0).padStart(3)} ${String(o.erime).padStart(5)} ${String(o.isabet).padStart(6)} ${(o.temiz + '/' + o.patlama).padStart(9)} ${String(o.sandik).padStart(6)} ${(o.el * 100).toFixed(0).padStart(4)} ${(o.odul * 100).toFixed(0).padStart(4)}  ${o.lv}`);
}

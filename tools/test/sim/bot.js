import { POS, LAYERS, TREE } from '../../../oyun/src/config.js';
import { TUNE } from '../../../oyun/src/game.js';

// reaction s, aim error (world units), release timing error s, chance to notice things
export const BOTS = {
  careless: { react: 0.42, aim: 0.95, relSd: 0.13, relBias: 0.03, dodge: 0.35, vein: 0.2, heat: 0.45, buyEvery: 9, skill: 0.25, idle: 0.16, fix: 0.3, pause: 0.55 },
  attentive: { react: 0.28, aim: 0.42, relSd: 0.055, relBias: 0.0, dodge: 0.85, vein: 0.7, heat: 0.92, buyEvery: 3.2, skill: 0.75, idle: 0.04, fix: 0.85, pause: 0.22 },
  expert: { react: 0.19, aim: 0.2, relSd: 0.026, relBias: 0, dodge: 0.97, vein: 0.95, heat: 1, buyEvery: 1.4, skill: 1, idle: 0, fix: 1, pause: 0.08 },
};
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283 * r());

export function makeBot(game, field, rng, kind) {
  const B = typeof kind === 'string' ? BOTS[kind] : kind, S = game.state, P = game.pointer, G = game.debug;
  let mode = 'go', t = 0, tx = 0, tz = 0, relAt = 0, seen = new Map(), dodgeT = 0, ddx = 0, ddz = 0, buyT = 0, wait = 0, downT = 0, fixT = 0, useVein = false, watch = true, lf = 0, fr = 1;
  const pick = () => {
    useVein = G.vein.on && rng() < B.vein;
    const p = useVein ? G.vein : rng() < 0.6 ? field.topPoint() : field.randomPoint(0.8) || field.topPoint();
    tx = p.x + gauss(rng) * B.aim; tz = p.z + gauss(rng) * B.aim;
  };
  pick();
  function shop() {
    // value for money with a natural pull to the armour gate; saves up only for something close
    let best = null, bs = 0; const inc = Math.max(1, S.moneyPerSec);
    const rob = Math.min(0.9, G.robotRate() / inc);
    for (const [id, u] of Object.entries(S.upgrades)) {
      if (u.level >= u.max) continue;
      let g = { scoop: 0.12, crane: 0.032, armor: 0.02 + (S.layer >= 1 ? 0.015 : 0), refinery: Math.log(TUNE.refGrow), robots: G.D.robots ? rob / G.D.robots * 0.9 : 0.06, belt: rob * 0.24 }[id];
      if (id === 'armor' && S.layer < 4 && u.level < LAYERS[S.layer + 1].armor) g += 0.02 + 0.12 * S.progress + (S.cleared ? 9 : 0);
      if (B === BOTS.careless) g = 0.05 + rng() * 0.1;
      const s = g / u.cost; if (s > bs) { bs = s; best = [id, u]; }
    }
    if (!best) return;
    if (best[1].can) { game.actions.buy(best[0]); shop.n++; if (shop.n % 12) shop(); }
    else if (best[1].cost > S.money + inc * 25) { let c = null; for (const [id, u] of Object.entries(S.upgrades)) if (u.can && (!c || u.cost < c[1].cost)) c = [id, u]; if (c && c[1].cost < S.money * 0.35) game.actions.buy(c[0]); }
  }
  shop.n = 0;
  return {
    shop, update(dt) {
      t += dt;
      if (S.phase !== 'play') { P.down = false; mode = 'go'; return; }
      if ((buyT -= dt) <= 0) { buyT = B.buyEvery * (0.6 + 0.8 * rng()); shop(); }
      if (S.cleared && !S.armorNeed && S.layer < 4 && !S.erupting && rng() < dt / 4) { P.down = false; game.actions.nextLayer(); return; }
      // notice hazards after a reaction delay
      dodgeT -= dt;
      for (const h of G.hazards) if (h.on) {
        if (!seen.has(h.id)) seen.set(h.id, { t: t + B.react * (0.8 + 0.5 * rng()), ok: rng() < B.dodge });
        const s = seen.get(h.id), d = Math.hypot(G.scoop.x - h.x, G.scoop.z - h.z);
        if (s.ok && t > s.t && d < h.r + 0.7 && h.t > h.warn - 0.85) { dodgeT = 0.12; const k = d > 0.2 ? 1 / d : 1; ddx = d > 0.2 ? (G.scoop.x - h.x) * k : 1; ddz = d > 0.2 ? (G.scoop.z - h.z) * k : 0; }
      }
      if (seen.size > 60) seen.clear();
      if (dodgeT > 0) { P.down = false; P.x = G.scoop.x + ddx * 3; P.z = G.scoop.z + ddz * 3; if (mode === 'dig') mode = S.load > S.cap * 0.55 ? 'haul' : 'go'; return; }
      if (wait > 0) { wait -= dt; P.down = false; return; }
      if (S.stunned) { P.down = false; mode = 'go'; return; }
      // skills
      if (rng() < B.skill * dt * 0.8) {
        const k = S.skills;
        if (k.dynamite.unlocked && !k.dynamite.cd && field.remaining > 0.1) game.actions.skill('dynamite');
        else if (k.magnet.unlocked && !k.magnet.cd && mode === 'go') game.actions.skill('magnet');
        else if (k.frost.unlocked && !k.frost.cd && (S.erupting ? S.eruptLeft < 11 : S.heat > 0.6 && S.anger < 0.5)) game.actions.skill('frost');
      }
      // robots
      if ((fixT -= dt) <= 0) { fixT = 1.2; for (const r of G.robots) if (r.down && rng() < B.fix * 0.7) { game.actions.clickAt(r.x + gauss(rng) * 0.3, r.z + gauss(rng) * 0.3); break; } }
      if (mode === 'go') {
        if (useVein && !G.vein.on) pick();
        P.x = tx; P.z = tz; P.down = false;
        if (S.skills.magnet.active > 0.05 && S.load >= S.cap * 0.9) mode = 'haul';
        else if (Math.hypot(G.scoop.x - tx, G.scoop.z - tz) < 0.5 && S.heat < (B.heat > 0.8 ? 0.22 : 0.6)) { mode = 'dig'; downT = 0; relAt = 0; lf = S.load / S.cap; fr = 0; watch = rng() < B.heat; P.down = true; }
      } else if (mode === 'dig') {
        P.down = true; downT += dt;
        const f = S.load / S.cap;
        // a player watches the ring move and plans the release for the middle of the green zone
        if (f > lf) fr += ((f - lf) / dt - fr) * (fr ? 0.2 : 1); lf = f;
        if (!relAt && f > 0.86 && fr > 0) relAt = t + (0.965 - f) / Math.min(fr, G.D.dig * TUNE.taper) + gauss(rng) * B.relSd + B.relBias + (rng() < B.idle ? 0.3 : 0);
        if ((relAt && t >= relAt) || (watch && S.heat > 0.9 && f < 0.88) || downT > 3.5) { P.down = false; mode = f > 0.3 || field.remaining < 0.03 ? 'haul' : 'go'; if (mode === 'go') pick(); }
      } else {
        P.down = false; P.x = POS.hopper.x + gauss(rng) * 0.02; P.z = POS.hopper.z;
        if (S.load <= 0) { mode = 'go'; pick(); wait = B.pause * rng() * 2; if (rng() < B.idle) wait += 2; }
      }
    },
  };
}

const PLAN = ['might', 'chain', 'cool', 'might', 'eye', 'swift', 'might', 'crew', 'might', 'arcane', 'dream'];
export function spendEssence(game, ref = { i: 0 }) {
  let miss = 0;
  while (miss < PLAN.length) { const id = PLAN[ref.i % PLAN.length]; ref.i++; const s = game.state.tree[id], u = TREE.find(x => x.id === id); if (s.level < u.max && s.cost <= Math.max(game.state.essence * (id === 'might' ? 1 : 0.5), 2) && game.actions.buyTree(id)) miss = 0; else miss++; }
}

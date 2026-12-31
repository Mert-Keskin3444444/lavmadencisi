// Effects. Extras beyond the contract: flush(), clear(), clearBomb(id), setLavaLevel(y), setTheme(layerIndex, instant), pending(), stats().
// stream(): opts.time = flight seconds of one gem, opts.stagger = seconds between first and last arrival; returns seconds until the last arrival.
import * as THREE from 'three';
import { TIERS, lavaRamp, rampOf, U, col, rnd, clamp01 } from './fx/common.js';
import { createParticles, GLOW } from './fx/particles.js';
import { Streams } from './fx/streams.js';
import { Rings, Warnings, RING } from './fx/decals.js';
import { Bombs } from './fx/bombs.js';
import { Geysers, Dynamite, Loops, veinBeam, magnetField } from './fx/skills.js';
import { Tornado } from './fx/tornado.js';
import { Blasts, BLAST, Aura, Fountains, makeFeathers, makeShards } from './fx/blast.js';
import { createShow, makeDusk } from './fx/show.js';
import { createBirth } from './fx/birth.js';
import { createErupt } from './fx/erupt.js';
import { hsl } from './evren.js';

const EPOCH = 1024, R = Math.random, TAU = Math.PI * 2;
const COIN = ['#ffc62e', '#ffd95a', '#ffb01f'], PARTY = ['#ff3f6e', '#ffd23a', '#3fd8ff', '#8f5bff', '#4be88a', '#ff8a2e'];

export function createFX({ scene, camera, quality = 'high' }) {
  const u = U(), root = new THREE.Group();
  root.name = 'fx'; root.matrixAutoUpdate = false; scene.add(root);
  const T = TIERS.ultra, ctx = {};
  const lv = ctx.L = u.uLv.value; ctx.fire = 1; let theme = 1, themeT = 0;
  const P = ctx.P = createParticles(u, T);
  const { glow, puff, gem, blob, coin, confetti: conf, spike } = P;
  const rings = new Rings(u), warns = new Warnings(u), bombs = new Bombs(u, ctx), geysers = new Geysers(u, ctx), dyn = new Dynamite(u, ctx), loops = new Loops(u, T.ambient);
  const streams = new Streams(u, T, (x, y, z, r, g, b) => {
    glow.add(x + rnd(-0.3, 0.3), y + rnd(0, 0.4), z + rnd(-0.3, 0.3), now, 0, 0.6, 0, 0.28, r * 1.3 + 0.35, g * 1.3 + 0.35, b * 1.3 + 0.35, 0.95, rnd(0.45, 0.75), 0.2, 0, 1, R(), 0, 0, GLOW.STAR, true);
    if (R() < 0.6) glow.add(x, y, z, now, rnd(-3, 3), rnd(2, 5), rnd(-3, 3), 0.35, r * 1.5 + 0.2, g * 1.5 + 0.2, b * 1.5 + 0.2, 1, 0.1, 0.04, 12, 1, R(), 0, 0, GLOW.STREAK, true);
  });
  const beam = veinBeam(u), chestBeam = veinBeam(u, '.85', '2.4'), mag = magnetField(u), tor = new Tornado(u, ctx), blasts = new Blasts(u), feather = makeFeathers(u, 64), shard = makeShards(u, 72), aura = new Aura(u), fount = new Fountains(u, ctx);
  const pools = [glow, puff, gem, blob, coin, conf, spike, rings, bombs.pool, geysers.pool, blasts, feather, shard];
  // what no first minute needs waits in a group of its own: world.js opens the game without it, compiles it in the background and then wakes it
  const rare = new THREE.Group(), seldom = [blasts, feather, shard]; rare.matrixAutoUpdate = false; root.add(rare); rare.userData.later = () => { duskW = 3; for (const o of [...seldom, dyn, aura, fount, tor]) o.warm = 3; };
  for (const p of pools) { const g = seldom.includes(p) ? rare : root; g.add(p.mesh); for (const f of p.followers) g.add(f); }
  root.add(streams.gems.mesh, streams.trail, warns.mesh, warns.ghost, loops.mesh, beam, chestBeam, mag); rare.add(dyn.mesh, aura.mesh, fount.mesh, ...tor.meshes);
  const vU = beam.userData.uni, mU = mag.userData.uni, lU = loops.uni;
  lU.uVPos = vU.uPos; lU.uVCol = vU.uCol; lU.uMPos = mU.uPos; lU.uMTop = mU.uTop;

  let now = 1, k = 1, warm = 3, heightFn = () => 0, angerT = 0, lavaY = 0;
  const ground = (x, z) => { const h = heightFn(x, z); return h > lavaY ? h : lavaY; };
  const nrm = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const normalAt = (x, z, s) => { const e = Math.max(0.4, s); nrm.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)); nrm.x *= 0.85; nrm.z *= 0.85; return nrm.normalize(); };
  const num = v => Math.ceil(v * k);

  const vein = { on: false, x: 0, y: 0, z: 0, r: 1.4, c: col('#ffd23a'), show: 0, drawn: 0, moved: false, tgt: 1.4 };
  const chest = { on: false, x: 0, y: 0, z: 0, show: 0, r: 0.01, g: 0.8, b: 0.2 };
  const magnet = { on: false, x: 0, y: 4, z: 0, r: 3, show: 0, gy: 0 };
  const drip = { x: 0, y: 0, z: 0, rate: 0, acc: 0, smoke: 0 };

  function sparks(x, y, z, n, sp, r, g, b, life, size, grav) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, e = Math.pow(R(), 0.7) * 1.35 + 0.12, s = sp * rnd(0.45, 1);
      glow.add(x, y, z, now, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s, life * rnd(0.6, 1), r, g, b, 1, size * rnd(0.9, 1.5), size * 0.4, grav, 1.1, R(), 0, 0, GLOW.STREAK, true);
    }
  }

  const show = createShow({ glow, rings, camera, num, now: () => now }), dusk = makeDusk(); let duskT = 0, duskW = 3; rare.add(dusk);
  const erupt = createErupt({ glow, rings, blasts, show, camera, num, now: () => now, ground }); let own = null; // own: lava colours of an eruption, until the next layer sets its own
  const birth = createBirth({ glow, rings, blasts, camera, num, now: () => now, ground });

  const api = {
    root,
    // fireworks from a number: the same number is always the same show, and no two numbers look alike. o: { n shells, word (digits and x), tint 0..1, size, delay }
    show(seed, o) { duskT = Math.max(duskT, show(seed, o)); },
    // the volcano goes off: n = eruptions so far
    erupt(n, calm) { const o = erupt(n, calm); if (!o) return; own = rampOf(hsl(o.h, 1, 0.52)); themeT = 0.9; },
    // a part of the mine gets stronger: a column of light, a ring, stars that wind up around it
    power(x, y, z, color, s = 1) {
      const c = col(color || '#ffb02e'), l = Math.max(c.r, c.g, c.b, 0.3), r = c.r / l, g = c.g / l, b = c.b / l, fl = Math.max(0, Math.min(y, ground(x, z)));
      glow.add(x, y, z, now, 0, 0, 0, 0.24, 1.4 + r, 1.4 + g, 1.4 + b, 1, 2.6 * s, 4.4 * s, 0, 0, R(), 0, 0, GLOW.FLASH);
      blasts.add(now, x, fl - 0.3, z, 1.3 * s, 17 * s, 0.95, BLAST.COLUMN, r * 1.2 + 0.2, g * 1.2 + 0.2, b * 1.2 + 0.2);
      rings.add(now, x, y, z, 0, 1, 0, 1, 7 * s, 0.7, RING.BLAST, r * 1.5 + 0.3, g * 1.5 + 0.3, b * 1.5 + 0.3, 1); rings.add(now + 0.12, x, fl + 0.2, z, 0, 1, 0, 0.6, 6 * s, 0.8, RING.SOFT, r + 0.5, g + 0.5, b + 0.5, 0.8);
      for (let i = 0, m = num(30); i < m; i++) { const a = i * 0.62, q = 1.9 * s, co = Math.cos(a), si = Math.sin(a), w = i % 3 === 0; glow.add(x + co * q, fl + 0.3 + i / m * 5.5 * s, z + si * q, now + i / m * 0.5, -si * 3.2, 3.2, co * 3.2, rnd(0.5, 0.9), w ? 2 : r * 1.4 + 0.5, w ? 1.8 : g * 1.4 + 0.5, w ? 1.2 : b * 1.4 + 0.5, 1, rnd(0.4, 0.8), 0.1, 0, 0.8, R(), 0, 0, GLOW.STAR, true); }
    },
    update(dt) {
      if (!(dt > 0)) dt = 0;
      now += dt;
      if (now > EPOCH + 1) {
        const d = EPOCH; now -= d; dyn.t0 -= d;
        for (const p of pools) if (p !== bombs.pool && p !== geysers.pool) p.rebase(d);
        streams.rebase(d); warns.rebase(d); bombs.rebase(d); geysers.rebase(d);
      }
      u.uTime.value = now;
      if (themeT > 0) { const q = Math.min(1, dt / themeT); themeT = Math.max(0, themeT - dt); for (let i = 0; i < 5; i++) { const a = (own || lavaRamp(theme))[i], v = lv[i]; v.x += (a[0] - v.x) * q; v.y += (a[1] - v.y) * q; v.z += (a[2] - v.z) * q; } }
      u.uAnger.value += (angerT - u.uAnger.value) * Math.min(1, dt * 2.5);
      u.uAmb.value = (u.uAmb.value + dt * (1 + u.uAnger.value * 1.3)) % 240;
      for (const p of pools) p.now = now;
      streams.gems.now = now;
      streams.update(now);
      bombs.update(now, k); geysers.update(now, k); dyn.update(now, k);

      // vein
      if (vein.moved) { vein.drawn = 0; }
      vein.show += ((vein.on ? 1 : 0) - vein.show) * Math.min(1, dt * 7);
      vein.drawn += (vein.show - vein.drawn) * Math.min(1, dt * 6);
      const vs = vein.drawn < 0.004 ? 0 : vein.drawn;
      vU.uPos.value.set(vein.x, vein.y, vein.z, vein.r); vU.uCol.value.set(vein.c.r, vein.c.g, vein.c.b, vs * (1 - tor.k));
      warns.vein(vein.x, vein.z, vein.r, vs, vein.c, heightFn, vein.moved); vein.moved = false;
      // magnet
      magnet.show += ((magnet.on ? 1 : 0) - magnet.show) * Math.min(1, dt * 9);
      const ms = magnet.show < 0.004 ? 0 : magnet.show, gy = ground(magnet.x, magnet.z) * 0.55;
      magnet.gy += (gy - magnet.gy) * Math.min(1, dt * 10);
      mU.uPos.value.set(magnet.x, magnet.gy, magnet.z, magnet.r); mU.uTop.value.set(Math.max(magnet.y, magnet.gy + 1.6), 0, 1.15, ms);
      beam.visible = vs > 0 && tor.k < 0.98 || warm > 0; mag.visible = ms > 0 || warm > 0;
      chest.show += ((chest.on ? 1 : 0) - chest.show) * Math.min(1, dt * 6); chestBeam.visible = chest.show > 0.004 || warm > 0; chestBeam.userData.uni.uPos.value.set(chest.x, chest.y, chest.z, 1.9); chestBeam.userData.uni.uCol.value.set(chest.r, chest.g, chest.b, chest.show < 0.004 ? 0 : chest.show);
      if (warm > 0) warm--;
      { const q = dusk.material.uniforms.k; q.value += ((duskT > 0 ? 1 : 0) - q.value) * Math.min(1, dt * (duskT > 0 ? 6 : 2.2)); if (duskT > 0) duskT -= dt; else if (q.value < 0.01) q.value = 0; dusk.visible = q.value > 0 || duskW > 0; if (duskW > 0) duskW--; }
      // drip
      const rate = clamp01(drip.rate);
      if (rate > 0.02) {
        drip.acc = Math.min(6, drip.acc + dt * rate * 17 * Math.min(1, k + 0.2));
        while (drip.acc >= 1) {
          drip.acc--; const a = R() * TAU, q = rnd(0.55, 1.25);
          blob.add(drip.x + Math.cos(a) * q, drip.y, drip.z + Math.sin(a) * q, now, rnd(-0.3, 0.3), rnd(-0.6, 0.3), rnd(-0.3, 0.3), 1.1, 0.3, 0.1, 0.1, rnd(0.8, 1), rnd(0.13, 0.26), 0, 14, 0.05, R(), 0, 0, rnd(-3, 3), true);
          if (R() < 0.5) glow.add(drip.x + Math.cos(a) * q, drip.y, drip.z + Math.sin(a) * q, now, rnd(-1.4, 1.4), rnd(0.5, 2.5), rnd(-1.4, 1.4), 0.6, lv[3].x, lv[3].y, lv[3].z, 1, 0.1, 0.03, 8, 0.6, R(), 0, 0, GLOW.STREAK, true);
        }
        if (rate > 0.35) {
          drip.smoke = Math.min(4, drip.smoke + dt * (rate - 0.25) * 17 * k);
          while (drip.smoke >= 1) {
            drip.smoke--; const a = R() * TAU, q = rnd(0.4, 1.4), g = rnd(0.12, 0.2);
            puff.add(drip.x + Math.cos(a) * q, drip.y + rnd(0.9, 1.6), drip.z + Math.sin(a) * q, now, rnd(-0.4, 0.4), rnd(1.4, 2.6), rnd(-0.4, 0.4), rnd(0.8, 1.4), g * 1.35, g * 0.95, g * 1.3, rate > 0.7 ? 0.5 * R() : 0, 0.2, rnd(0.5, 0.8), -1, 1, R(), 0, 0, 0.05, true);
          }
        }
      }
      tor.update(now, dt, camera, ground, k); aura.update(now, dt, camera, P, k); fount.update(now, dt, u.uAnger.value, lavaY, k);
      for (const p of pools) p.commit(now);
      streams.gems.commit(now);
      warns.update(now, heightFn);
    },
    setQuality(q) {
      const t = TIERS[q] || TIERS.high; k = t.k;
      glow.limit = t.glow; puff.limit = t.puff; gem.limit = t.gem; blob.limit = t.blob; coin.limit = t.coin; conf.limit = t.confetti; spike.limit = t.spike;
      streams.gems.limit = t.stream; streams.cap = t.perStream; loops.setCount(t.ambient);
      tor.setQuality(t === TIERS[q] ? q : 'high'); aura.warm = 3; duskW = 3; fount.setCount(k); feather.limit = Math.round(48 * Math.min(1.3, k + 0.2)); shard.limit = Math.round(54 * Math.min(1.3, k + 0.2)); warm = 3; warns.warm = 3; dyn.warm = 3; streams.gems.warm = 3; for (const p of pools) p.warm = 3;
    },
    setHeightFn(fn) { if (typeof fn === 'function') heightFn = fn; },
    setLavaLevel(y) { lavaY = warns.floor = Math.max(0, y || 0); },
    // Lava colour of splashes, geysers, drips and embers; same 1.5 s blend as world.setTheme.
    setTheme(i, instant) { theme = i; own = null; const w = lavaRamp(i)[2]; ctx.fire = i < 3 || (i > 4 && w[0] > 0.9 && w[2] < 0.5) ? 1 : 0; themeT = 1.5; if (instant) { themeT = 0; for (let j = 0; j < 5; j++) lv[j].fromArray(lavaRamp(theme)[j]); } },
    setAnger(a) { angerT = clamp01(a || 0); },

    stream(from, to, color, count, opts) { return streams.start(now, from, to, color, count, opts); },
    // Runs every outstanding arrival callback right now (tab hidden, save, layer change).
    flush() { let g = 0; while (streams.pending() && g++ < 50) streams.fire(Infinity); },
    pending: () => streams.pending(),

    // KUSURSUZ: a golden crown bursts off the rim of the scoop
    perfect(pos) {
      const y = pos.y + 0.15;
      rings.add(now, pos.x, y, pos.z, 0, 1, 0, 1.5, 4.6, 0.6, RING.BLAST, 1.9, 1.25, 0.3, 1);
      rings.add(now, pos.x, y + 0.25, pos.z, 0, 1, 0, 1.2, 3.2, 0.8, RING.SOFT, 1.6, 1.5, 0.8, 1);
      glow.add(pos.x, y + 0.6, pos.z, now, 0, 0, 0, 0.45, 1.5, 0.95, 0.25, 0.8, 2.6, 4.2, 0, 0, R(), 0, 0, GLOW.SOFT);
      for (let i = 0, m = num(16); i < m; i++) {
        const a = i / m * TAU + rnd(-0.1, 0.1), c = Math.cos(a), s = Math.sin(a), h = rnd(2.4, 5);
        glow.add(pos.x + c * 1.7, y, pos.z + s * 1.7, now + rnd(0, 0.06), c * h, rnd(2, 5.5), s * h, rnd(0.55, 0.95), 1.9, 1.5, 0.55, 1, rnd(0.55, 1.05), 0.1, 5, 1.2, R(), 0, 0, GLOW.STAR, true);
        if (i % 2) gem.add(pos.x + c * 1.6, y + 0.3, pos.z + s * 1.6, now, c * h * 0.8, rnd(5, 8.5), s * h * 0.8, rnd(0.8, 1.2), 1.15, 0.8, 0.16, 0, rnd(0.17, 0.28), 0, 17, 0.4, R(), ground(pos.x, pos.z) + 0.1, 0.45, rnd(-11, 11), true);
      }
      sparks(pos.x, y + 0.5, pos.z, num(16), 11, 2.2, 1.6, 0.5, 0.6, 0.15, 9);
    },
    burst(pos, color, count = 14, power = 1) {
      if (color === '#fff2a8') return api.perfect(pos); // the colour the game reserves for a perfect release
      const c = col(color), n = num(Math.min(count, 70)), s = Math.sqrt(power), g = ground(pos.x, pos.z);
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, h = rnd(1.2, 4.2) * s, l = R() < 0.18 ? 0.6 : 0, v = rnd(0.75, 1.15);
        gem.add(pos.x + rnd(-0.3, 0.3), pos.y + rnd(0, 0.4), pos.z + rnd(-0.3, 0.3), now, Math.cos(a) * h, rnd(4.5, 9.5) * s, Math.sin(a) * h, rnd(0.8, 1.35), (c.r + (1 - c.r) * l) * v, (c.g + (1 - c.g) * l) * v, (c.b + (1 - c.b) * l) * v, 0, rnd(0.17, 0.32) * (0.8 + s * 0.2), 0, 17, 0.4, R(), g + 0.1, 0.45, rnd(-11, 11), true);
      }
      sparks(pos.x, pos.y + 0.2, pos.z, num(count < 8 ? count : 6 + Math.min(count, 40) * 0.5), 9 * s, c.r * 1.7 + 0.2, c.g * 1.7 + 0.2, c.b * 1.7 + 0.2, 0.6, 0.13, 9);
      for (let i = 0, m = count < 8 ? 1 : num(3 + Math.min(6, count * 0.25)); i < m; i++) glow.add(pos.x + rnd(-1, 1) * s, pos.y + rnd(0, 1.6) * s, pos.z + rnd(-1, 1) * s, now + rnd(0, 0.18), 0, 1, 0, rnd(0.35, 0.6), c.r + 0.7, c.g + 0.7, c.b + 0.7, 1, rnd(0.4, 0.85) * s, 0.1, 0, 1, R(), 0, 0, GLOW.STAR, true);
      if (count >= 8) glow.add(pos.x, pos.y + 0.3, pos.z, now, 0, 0, 0, 0.28, c.r * 1.2 + 0.1, c.g * 1.2 + 0.1, c.b * 1.2 + 0.1, 0.8, 1.2 * s, 2.3 * s, 0, 0, R(), 0, 0, GLOW.SOFT);
    },

    splash(pos, power = 1) {
      const s = Math.sqrt(Math.max(0.15, power)), n = num(9 * s + 4), y = Math.max(pos.y || 0, 0);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + rnd(-0.3, 0.3), h = rnd(0.9, 2.9) * s;
        blob.add(pos.x + Math.cos(a) * 0.4 * s, y + 0.05, pos.z + Math.sin(a) * 0.4 * s, now, Math.cos(a) * h, rnd(4, 8.2) * s, Math.sin(a) * h, rnd(0.8, 1.15), 0.3, 0.1, 0.1, rnd(0.75, 1), rnd(0.12, 0.29) * (0.7 + 0.3 * s), 0, 15, 0.1, R(), 0, 0, rnd(-6, 6), true);
      }
      sparks(pos.x, y + 0.2, pos.z, num(7 * s), 7 * s, lv[3].x * 1.1, lv[3].y * 1.1, lv[3].z * 1.1, 0.6, 0.12, 10);
      for (let i = 0; i < num(3 * s); i++) { const a = R() * TAU; puff.add(pos.x + Math.cos(a) * 0.4, y + 0.1, pos.z + Math.sin(a) * 0.4, now, Math.cos(a) * 1.4 * s, rnd(1, 2), Math.sin(a) * 1.4 * s, rnd(0.5, 0.8), 0.15, 0.07, 0.1, 0.9 * ctx.fire, 0.2 * s, 0.5 * s, -1, 2, R(), 0, 0, 0, true); }
      rings.add(now, pos.x, y + 0.12, pos.z, 0, 1, 0, 0.3 * s, 2 * s, 0.55, RING.SOFT, lv[4].x * 0.85, lv[4].y * 0.75, lv[4].z * 0.6, 0.85);
    },

    warn(id, x, z, r, seconds) { warns.add(now, id, x, z, r, Math.max(0.05, seconds), heightFn); },
    clearWarn(id) {
      warns.clear(id);
      const b = bombs.find(id); if (!b) return;
      const t = now - b.t0, left = b.dur - t; bombs.kill(b);
      if (left < 0.06) return;
      const q = t / b.dur, x = b.fx + (b.x - b.fx) * q, y = b.fy + (b.y - b.fy) * q * (0.52 + 0.48 * q), z = b.fz + (b.z - b.fz) * q;
      for (let i = 0; i < 6; i++) puff.add(x, y, z, now, rnd(-3, 3), rnd(-2, 3), rnd(-3, 3), rnd(0.5, 1), 0.42, 0.55, 0.75, 0, b.s * 0.5, b.s, 0, 3, R(), 0, 0, 0.1, true);
      sparks(x, y, z, 8, 8, 0.8, 1.5, 2, 0.6, 0.13, 8);
    },
    bomb(id, x, z, r, seconds) { bombs.add(now, id, x, ground(x, z), z, r, seconds); },
    clearBomb(id) { bombs.clear(id); },

    explode(x, y, z, r = 2) {
      const n = normalAt(x, z, r * 0.6), s = Math.sqrt(r / 2);
      glow.add(x, y + 0.6 * s, z, now, 0, 0, 0, 0.17, 2.1, 0.62, 0.08, 1, 1.35 * r, 2.05 * r, 0, 0, R(), 0, 0, GLOW.FLASH);
      glow.add(x, y + 0.5, z, now, 0, 0, 0, 0.5, 1.5, 0.45, 0.07, 0.75, 2 * r, 2.9 * r, 0, 0, R(), 0, 0, GLOW.SOFT);
      rings.add(now, x, y + 0.15, z, n.x, n.y, n.z, 0.3 * r, 1.95 * r, 0.62, RING.BLAST, 1.7, 0.42, 0.06, 1);
      rings.add(now, x, y + 0.1, z, n.x, n.y, n.z, r, 1.25 * r, 2.2, RING.SCORCH, 1.25, 0.24, 0.03, 1);
      for (let i = 0, m = num(13 + r * 2); i < m; i++) {
        const a = i / m * TAU + rnd(-0.3, 0.3), q = rnd(0.1, 0.55) * r, sp = rnd(1.2, 3.6) * s, g = rnd(0.055, 0.1);
        puff.add(x + Math.cos(a) * q * 0.6, y + rnd(0.1, 0.6) * s, z + Math.sin(a) * q * 0.6, now, Math.cos(a) * sp * 1.5, rnd(2, 7) * s, Math.sin(a) * sp * 1.5, rnd(0.6, 1.05), g * 1.7, g * 0.85, g * 1.4, rnd(0.82, 1.12), rnd(0.4, 0.62) * s, rnd(0.7, 1.15) * s, 0, 3.2, R(), 0, 0, 0);
      }
      for (let i = 0, m = num(6 + r * 1.5); i < m; i++) {
        const a = R() * TAU, g = rnd(0.05, 0.1);
        puff.add(x + rnd(-0.4, 0.4) * r, y + rnd(0.3, 1) * s, z + rnd(-0.4, 0.4) * r, now + rnd(0.05, 0.22), Math.cos(a) * 0.9, rnd(2.4, 5.2) * s, Math.sin(a) * 0.9, rnd(1.2, 2), g * 1.75, g, g * 1.6, rnd(0.2, 0.55), 0.3 * s, rnd(0.6, 1.1) * s, -0.8, 1.7, R(), 0, 0, 0.03, true);
      }
      for (let i = 0, m = num(9 + r * 2); i < m; i++) {
        const a = R() * TAU, h = rnd(2.5, 7) * s, c = rnd(0.13, 0.24), hot = i % 3 === 0 ? 1 : 0;
        blob.add(x, y + 0.3, z, now, Math.cos(a) * h, rnd(5, 12) * s, Math.sin(a) * h, rnd(1, 1.5), c * 1.25, c * 0.62, c * 0.95, hot ? 0.95 : rnd(0, 0.45), rnd(0.13, 0.4) * s, 0, 19, 0.25, R(), 0, 0, rnd(-10, 10), true);
      }
      sparks(x, y + 0.4, z, num(16 + r * 5), 15 * s, 2.3, 1.05, 0.2, 0.75, 0.17 * s, 11);
    },

    geyser(x, z, seconds = 1.2) {
      const y = ground(x, z);
      geysers.add(now, x, y, z, seconds); api.splash({ x, y, z }, 2.4);
      const n = normalAt(x, z, 1);
      rings.add(now, x, y + 0.12, z, n.x, n.y, n.z, 0.5, 3.4, 0.6, RING.BLAST, lv[3].x * 0.95, lv[3].y * 0.7, lv[3].z, 0.9);
      glow.add(x, y + 1, z, now, 0, 4, 0, 0.3, lv[3].x * 1.1, lv[3].y, lv[3].z, 0.9, 1.6, 3, 0, 2, R(), 0, 0, GLOW.FLASH);
    },

    // ---------- weather of the layer rules ----------
    bolt(x, y, z) {
      let px = x + rnd(-2, 2), py = y + 15, pz = z + rnd(-2, 2); const m = 11;
      for (let i = 1; i <= m; i++) { const q = i / m, nx = i === m ? x : px + (x - px) * .3 + rnd(-.9, .9), ny = y + 15 * (1 - q), nz = i === m ? z : pz + (z - pz) * .3 + rnd(-.6, .6); for (let j = 0; j < 4; j++) { const e = j / 4; glow.add(px + (nx - px) * e, py + (ny - py) * e, pz + (nz - pz) * e, now, 0, 0, 0, rnd(.16, .3), 1.5, 1.7, 2.6, 1, .62, .2, 0, 0, R(), 0, 0, GLOW.SOFT, true); } px = nx; py = ny; pz = nz; }
      glow.add(x, y + .7, z, now, 0, 0, 0, .22, 1.3, 1.6, 2.6, 1, 2.4, 4.2, 0, 0, R(), 0, 0, GLOW.FLASH); rings.add(now, x, y + .15, z, 0, 1, 0, .3, 3, .45, RING.BLAST, .9, 1.2, 2.2, 1); sparks(x, y + .3, z, num(22), 12, 1.2, 1.5, 2.4, .5, .15, 12);
    },
    gust(dx, dz, dt) {
      if (R() > dt * 34 * Math.max(.35, k)) return; const a = rnd(-8, 8), q = rnd(4, 9);
      glow.add(-2.2 - dx * q - dz * a, rnd(1.2, 5.5), .6 - dz * q + dx * a, now, dx * 15, rnd(-.4, .6), dz * 15, rnd(.6, .95), .5, .62, .75, .7, rnd(.16, .3), .08, 0, .1, R(), 0, 0, GLOW.STREAK, true);
    },
    cloud(x, y, z, r) {
      const a = R() * TAU, q = Math.sqrt(R()) * r; puff.add(x + Math.cos(a) * q, y + rnd(.2, .8), z + Math.sin(a) * q, now, rnd(-.3, .3), rnd(.3, .9), rnd(-.3, .3), rnd(1.1, 1.8), .3, .52, .07, .12, .35, rnd(.75, 1.2), -.3, 1, R(), 0, 0, .05, true);
      if (R() < .4) glow.add(x + Math.cos(a) * q, y + rnd(.4, 1.6), z + Math.sin(a) * q, now, 0, .8, 0, 1, .5, .95, .1, .5, .7, 1.4, 0, 1, R(), 0, 0, GLOW.MIST, true);
    },

    vein: {
      set(o) {
        const jump = Math.abs(o.x - vein.x) + Math.abs(o.z - vein.z) > 0.6;
        const on = o.on !== false, fresh = on && (jump || !vein.on);
        if (jump) vein.moved = true;
        vein.on = on; if (o.color) vein.c = col(/^#f{3,6}$/i.test(o.color) ? '#ffd45a' : o.color); // a white gem still needs a coloured beam
        if (o.x != null) { vein.x = o.x; vein.z = o.z; vein.y = o.y != null ? o.y : ground(o.x, o.z); }
        if (o.r) vein.r = o.r;
        if (fresh) {
          vein.moved = true; const c = vein.c;
          rings.add(now, vein.x, vein.y + 0.2, vein.z, 0, 1, 0, 0.2, vein.r * 2.1, 0.7, RING.SOFT, c.r * 1.4 + 0.2, c.g * 1.4 + 0.2, c.b * 1.4 + 0.2, 0.9);
          for (let i = 0, m = num(9); i < m; i++) glow.add(vein.x + rnd(-1, 1) * vein.r, vein.y + rnd(0.2, 2), vein.z + rnd(-1, 1) * vein.r, now + rnd(0, 0.3), 0, 1.4, 0, rnd(0.4, 0.7), c.r + 0.6, c.g + 0.6, c.b + 0.6, 1, rnd(0.4, 0.8), 0.1, 0, 1, R(), 0, 0, GLOW.STAR, true);
        }
      },
    },

    // { on, x, y, z, top, k, color }: y = ground under it, top = its upper end, k = 0..1 strength (0 = nothing is drawn)
    tornado: { set(o) { tor.set(o); } },

    // flames around the scoop: y = its rim, r = its radius, k = 0..1 (0 = off)
    aura: { set(o) { aura.set(o, col); } },

    // the final blast of the tornado (power 1); a guardian falls with 1.6
    nova(x, y, z, color, power = 1) {
      const c = col(color || '#ffb02e'), s = Math.sqrt(Math.max(0.3, power)), g = ground(x, z), l = Math.max(c.r, c.g, c.b, 0.3), r = c.r / l, gr = c.g / l, b = c.b / l;
      glow.add(x, y + 1, z, now, 0, 0, 0, 0.26, 2.4, 1.9, 1, 1, 6 * s, 9.5 * s, 0, 0, R(), 0, 0, GLOW.FLASH);
      glow.add(x, y + 1, z, now, 0, 0, 0, 0.75, 1.6, 0.6, 0.1, 0.9, 7 * s, 12 * s, 0, 0, R(), 0, 0, GLOW.SOFT);
      blasts.add(now, x, y - 0.4, z, 0.8 * s, 10.5 * s, 0.95, BLAST.DOME, 1.9, 0.7, 0.12);
      if (k > 0.5) blasts.add(now + 0.13, x, y - 0.4, z, 0.5 * s, 7 * s, 0.85, BLAST.DOME, r * 1.5 + 0.1, gr * 1.5 + 0.1, b * 1.5 + 0.1);
      blasts.add(now, x, Math.min(y, g) - 0.5, z, 1.5 * s, 19 * s, 0.95, BLAST.COLUMN, 1.7, 0.8, 0.2);
      const ry = Math.max(0.35, Math.min(y, g) * 0.5);
      rings.add(now, x, ry, z, 0, 1, 0, 0.8, 15 * s, 0.95, RING.BLAST, 1.9, 0.8, 0.15, 1);
      rings.add(now + 0.16, x, ry + 0.1, z, 0, 1, 0, 0.5, 12 * s, 0.95, RING.BLAST, r * 1.5 + 0.2, gr * 1.5 + 0.2, b * 1.5 + 0.2, 0.9);
      rings.add(now + 0.3, x, ry + 0.15, z, 0, 1, 0, 0.4, 17 * s, 1.1, RING.SOFT, 1.9, 1.3, 0.6, 0.7);
      const n = normalAt(x, z, 1.5); rings.add(now + 0.1, x, g + 0.12, z, n.x, n.y, n.z, 3.4 * s, 4.4 * s, 2.6, RING.SCORCH, 1.5, 0.3, 0.03, 1);
      for (let i = 0, m = num(40); i < m; i++) { // rolling fire
        const a = i / m * TAU + rnd(-0.2, 0.2), sp = rnd(5, 12) * s, q = rnd(0.055, 0.1), up = i % 3 ? rnd(1, 5) : rnd(7, 13);
        puff.add(x + Math.cos(a) * 0.8, y + rnd(0, 0.8), z + Math.sin(a) * 0.8, now + rnd(0, 0.08), Math.cos(a) * sp, up * s, Math.sin(a) * sp, rnd(0.75, 1.5), q * 1.9, q * 0.8, q * 0.9, rnd(1.2, 1.6), rnd(0.35, 0.6) * s, rnd(0.6, 1.15) * s, 0, 2.6, R(), 0, 0, 0);
      }
      for (let i = 0, m = num(64 * Math.min(1.5, power)); i < m; i++) { // everything it swallowed comes back out
        const a = R() * TAU, h = rnd(2, 9) * s, w = R() < 0.25 ? 0.6 : 0, v = rnd(0.8, 1.2);
        gem.add(x + Math.cos(a) * 0.5, y + 0.4, z + Math.sin(a) * 0.5, now + rnd(0, 0.1), Math.cos(a) * h, rnd(8, 17) * s, Math.sin(a) * h, rnd(1.2, 2), (c.r + (1 - c.r) * w) * v, (c.g + (1 - c.g) * w) * v, (c.b + (1 - c.b) * w) * v, 0, rnd(0.2, 0.42), 0, 17, 0.35, R(), 0.15, 0.4, rnd(-12, 12), true);
      }
      for (let i = 0, m = num(26); i < m; i++) { const a = R() * TAU, h = rnd(1.5, 7) * s, q = col(COIN[i % 3]); coin.add(x, y + 0.6, z, now + rnd(0, 0.12), Math.cos(a) * h, rnd(9, 17) * s, Math.sin(a) * h, rnd(1.3, 2.1), q.r, q.g, q.b, 0, rnd(0.26, 0.38), 0, 17, 0.3, R(), 0.15, 0.4, rnd(9, 16), true); }
      for (let i = 0, m = num(16); i < m; i++) { const a = R() * TAU, h = rnd(4, 9) * s, q = rnd(0.13, 0.24); blob.add(x, y + 0.4, z, now, Math.cos(a) * h, rnd(6, 14) * s, Math.sin(a) * h, rnd(1.1, 1.7), q * 1.25, q * 0.6, q * 0.9, 0.95, rnd(0.18, 0.42) * s, 0, 17, 0.2, R(), 0, 0, rnd(-9, 9), true); }
      sparks(x, y + 0.6, z, num(34), 24 * s, 2.4, 1.2, 0.3, 0.9, 0.24 * s, 9); sparks(x, y + 0.6, z, num(26), 17 * s, r * 2 + 0.3, gr * 2 + 0.3, b * 2 + 0.3, 1.1, 0.2 * s, 8);
      for (let i = 0, m = num(60); i < m; i++) { // embers and stars left hanging in the air
        const a = R() * TAU, q = Math.sqrt(R()) * 9 * s, st = i % 3 === 0;
        glow.add(x + Math.cos(a) * q, y + rnd(-1.5, 5) * s, z + Math.sin(a) * q * 0.8, now + 0.15 + q * 0.05 + rnd(0, 0.5), Math.cos(a) * 0.6, rnd(0.4, 1.6), Math.sin(a) * 0.6, rnd(1.2, 2.6), st ? r + 0.7 : 2, st ? gr + 0.7 : 0.8, st ? b + 0.7 : 0.15, 1, st ? rnd(0.6, 1.1) : rnd(0.2, 0.36), 0.08, 0, 0.6, R(), 0, 0, st ? GLOW.STAR : GLOW.SOFT, true);
      }
    },

    // the machine changes form: the old shell (colorA) flies off in pieces, the new one is born in light (colorB)
    evolve(x, y, z, colorA, colorB, seed = 0) {
      const A = col(colorA || '#a9b6d6'), B = col(colorB || '#ffb02e'), l = Math.max(B.r, B.g, B.b, 0.3), r = B.r / l, g = B.g / l, b = B.b / l, fl = ground(x, z);
      glow.add(x, y, z, now, 0, 0, 0, 0.24, 1.6 + r, 1.6 + g, 1.6 + b, 1, 3.4, 5.4, 0, 0, R(), 0, 0, GLOW.FLASH);
      glow.add(x, y, z, now, 0, 0, 0, seed ? 0.5 : 1.1, r * 1.2, g * 1.2, b * 1.2, seed ? 0.4 : 0.85, 5, 7.5, 0, 0, R(), 0, 0, GLOW.SOFT); // a picture of stars follows (seed), so the light goes sooner
      blasts.add(now, x, fl - 0.3, z, 1.9, 22, seed ? 0.7 : 1.25, BLAST.COLUMN, r * 1.2 + 0.15, g * 1.2 + 0.15, b * 1.2 + 0.15);
      if (!seed) blasts.add(now + 0.05, x, y - 0.5, z, 1.2, 5.6, 0.7, BLAST.DOME, r * 1.3 + 0.2, g * 1.3 + 0.2, b * 1.3 + 0.2);
      rings.add(now, x, y, z, 0, 1, 0, 1.4, 8.5, 0.85, RING.BLAST, r * 1.5 + 0.25, g * 1.5 + 0.25, b * 1.5 + 0.25, 1);
      camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; // the second ring stands up and faces the player
      rings.add(now + 0.14, x, y, z, e[8] + 0.35, e[9], e[10], 1.2, 7.5, 0.9, RING.BLAST, 1.9, 1.6, 0.9, 1);
      rings.add(now + 0.2, x, fl + 0.2, z, 0, 1, 0, 0.6, 7, 0.9, RING.SOFT, r + 0.5, g + 0.5, b + 0.5, 0.8);
      for (let i = 0, m = num(40); i < m; i++) { // plates of the old shell, molten along the break
        const a = R() * TAU, h = rnd(2.5, 8.5), q = rnd(0.7, 1.15), big = R() < 0.3;
        shard.add(x + Math.cos(a) * 1.4, y - rnd(0, 1.2), z + Math.sin(a) * 1.4, now, Math.cos(a) * h, rnd(2, 11), Math.sin(a) * h, rnd(1.1, 1.8), A.r * q, A.g * q, A.b * q, rnd(0.8, 1.3), big ? rnd(0.5, 0.75) : rnd(0.2, 0.42), 0, 14, 0.5, R(), 0, 0, rnd(5, 12) * (R() < 0.5 ? -1 : 1), true);
      }
      for (let i = 0, m = num(18); i < m; i++) { const a = R() * TAU, h = rnd(2, 7), q = rnd(0.7, 1.1); gem.add(x + Math.cos(a) * 1.3, y - 0.5, z + Math.sin(a) * 1.3, now, Math.cos(a) * h, rnd(4, 11), Math.sin(a) * h, rnd(0.9, 1.5), A.r * q, A.g * q, A.b * q, 0, rnd(0.2, 0.4), 0, 16, 0.4, R(), fl, 0.4, rnd(-12, 12), true); }
      for (let i = 0, m = num(40); i < m; i++) { // light winds up around the column
        const a = i * 0.62, q = 2.1, t = i / m * 0.7, c = Math.cos(a), s = Math.sin(a), w = i % 3 === 0;
        glow.add(x + c * q, fl + 0.3 + i / m * 6.5, z + s * q, now + t, -s * 3.4, 3.5, c * 3.4, rnd(0.6, 1), w ? 2 : r * 1.4 + 0.5, w ? 1.8 : g * 1.4 + 0.5, w ? 1.2 : b * 1.4 + 0.5, 1, rnd(0.45, 0.9), 0.1, 0, 0.8, R(), 0, 0, GLOW.STAR, true);
      }
      sparks(x, y, z, num(30), 17, r * 1.8 + 0.4, g * 1.8 + 0.4, b * 1.8 + 0.4, 0.8, 0.18, 7); sparks(x, y, z, num(14), 12, 2.3, 1.5, 0.5, 0.7, 0.15, 9);
      if (seed) birth.burst(x, y, z, B, seed);
    },
    // light comes from everywhere and goes into the machine, sec seconds before it changes; every seed in its own way
    gather(x, y, z, colorA, colorB, seed, sec) { birth.gather(x, y, z, col(colorA), col(colorB), seed, sec); },

    // the phoenix is hit: burning feathers and gold, in the colours of its look (L from looks.js, none at first)
    feathers(x, y, z, n = 14, L = null) {
      const m = Math.max(3, num(Math.min(n, 40)));
      glow.add(x, y, z, now, 0, 0, 0, 0.22, 2.2, 1, 0.2, 1, 2.2, 3.4, 0, 0, R(), 0, 0, GLOW.FLASH); glow.add(x, y, z, now, 0, 0, 0, 0.6, 1.5, 0.5, 0.08, 0.7, 2.6, 4, 0, 0, R(), 0, 0, GLOW.SOFT);
      for (let i = 0; i < m; i++) {
        const a = R() * TAU, h = rnd(1.5, 6), q = rnd(0.8, 1.15);
        feather.add(x + rnd(-0.6, 0.6), y + rnd(-0.4, 0.5), z + rnd(-0.4, 0.4), now + rnd(0, 0.08), Math.cos(a) * h, rnd(0.5, 6), Math.sin(a) * h, rnd(2.2, 3.8), ...(L ? (i % 3 ? L.a : L.b).map(v => v * 1.3 * q + 0.04) : [1.35 * q, 0.42 * q, 0.05]), 0, rnd(0.6, 1.05), 0, 3.4, 2.1, R(), 0, 0, rnd(-3, 3), true);
        if (i % 2) { const c = col(COIN[i % 3]), v = rnd(1, 4); coin.add(x, y, z, now, Math.cos(a) * v, rnd(3, 7), Math.sin(a) * v, rnd(1.2, 1.9), c.r, c.g, c.b, 0, rnd(0.22, 0.32), 0, 15, 0.3, R(), 0.15, 0.4, rnd(9, 15), true); }
        puff.add(x, y, z, now, Math.cos(a) * h * 0.6, rnd(-1, 3), Math.sin(a) * h * 0.6, rnd(0.35, 0.6), 0.14, 0.07, 0.07, 1.15, 0.2, rnd(0.35, 0.6), -1, 2.5, R(), 0, 0, 0.03, true);
      }
      if (L) sparks(x, y, z, num(10 + m * 0.6), 11, L.a[0] * 2 + 0.4, L.a[1] * 2 + 0.4, L.a[2] * 2 + 0.4, 0.8, 0.15, 8); else sparks(x, y, z, num(10 + m * 0.6), 11, 2.4, 1.2, 0.25, 0.8, 0.15, 8);
    },

    chest: { set(o) { chest.on = o.on; if (o.on) { chest.x = o.x; chest.y = o.y; chest.z = o.z; const c = o.look?.b; chest.r = c ? c[0] * 0.42 : 0.01; chest.g = c ? c[1] * 0.42 : 0.8; chest.b = c ? c[2] * 0.42 : 0.2; } } },

    frostWave(x, z) {
      const life = 1.5, far = 17;
      rings.add(now, x, 0.45, z, 0, 1, 0, 0.4, far, life, RING.FROST, 0.25, 0.85, 1.7, 1);
      rings.add(now + 0.1, x, 0.5, z, 0, 1, 0, 0.2, far * 0.8, life, RING.SOFT, 0.7, 1.4, 1.9, 0.55);
      const y = ground(x, z);
      if (y > 0.8) rings.add(now, x, y + 0.1, z, 0, 1, 0, 0.3, 7, 0.55, RING.SOFT, 0.8, 1.5, 2, 0.9);
      glow.add(x, y + 1, z, now, 0, 0, 0, 0.32, 0.5, 1.3, 2.1, 1, 2.6, 4.2, 0, 0, R(), 0, 0, GLOW.FLASH);
      glow.add(x, y + 1, z, now, 0, 0, 0, 0.8, 0.2, 0.7, 1.5, 0.7, 4, 7, 0, 0, R(), 0, 0, GLOW.SOFT);
      const arrive = d => life * (1 - Math.pow(Math.max(0, 1 - d / far), 1 / 1.6));
      for (let i = 0, m = num(80); i < m; i++) {
        const a = i * 2.39996, d = 1.2 + Math.sqrt((i + 0.5) / m) * 11, px = x + Math.cos(a) * d + rnd(-0.6, 0.6), pz = z + Math.sin(a) * d + rnd(-0.6, 0.6), lean = rnd(0.15, 0.55), g = ground(px, pz), h = rnd(0.9, 2.2) * (g > 0.5 ? 0.75 : 1), v = rnd(0.8, 1.15);
        if (Math.hypot((px + 0.4) / 10.3, pz / 8.4) > 1) continue; // stay on the lake
        spike.add(px, ground(px, pz) - 0.05, pz, now + arrive(d), Math.cos(a) * lean, 0, Math.sin(a) * lean, rnd(1.8, 3.4), 0.16 * v, 0.6 * v, 1.15 * v, 0, h, h * rnd(0.17, 0.25), 0, 0, R(), 0, 0, 0, true);
        if (i % 2 === 0) glow.add(px, ground(px, pz) + rnd(0.3, 1), pz, now + arrive(d) + rnd(0, 0.5), 0, 0.8, 0, rnd(0.5, 0.9), 0.9, 1.5, 1.9, 1, rnd(0.3, 0.6), 0.1, 0, 1, R(), 0, 0, GLOW.STAR, true);
      }
      for (let i = 0, m = num(34); i < m; i++) {
        const a = R() * TAU, d = rnd(1, 11), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        glow.add(px, ground(px, pz) + 0.4, pz, now + arrive(d), Math.cos(a) * 1.6, rnd(0.4, 1.1), Math.sin(a) * 1.6, rnd(1, 1.7), 0.75, 0.95, 1.15, 0.5, 0.7, rnd(1.3, 2.1), 0, 1.5, R(), 0, 0, GLOW.MIST, true);
        if (R() < 0.6) glow.add(px, ground(px, pz) + 0.2, pz, now + arrive(d), Math.cos(a) * 4, rnd(3, 6), Math.sin(a) * 4, 0.8, 0.8, 1.5, 2, 1, 0.12, 0.05, 9, 0.6, R(), 0, 0, GLOW.STREAK, true);
      }
    },

    magnet: { set(o) { const w = magnet.on; magnet.on = o.on !== false; if (o.x != null) { magnet.x = o.x; magnet.z = o.z; if (o.y != null) magnet.y = o.y; } if (o.r) magnet.r = o.r; if (magnet.on && !w) magnet.gy = ground(magnet.x, magnet.z) * 0.55; } },

    dynamiteDrop(x, y, z, seconds = 0.9) { dyn.drop(now, x, y, z, seconds); },

    coinBurst(pos, count = 12) {
      const n = num(Math.min(count, 60));
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, h = rnd(0.8, 3.4), c = col(COIN[i % 3]);
        coin.add(pos.x, pos.y + 0.2, pos.z, now + i / n * 0.14, Math.cos(a) * h, rnd(5.5, 10), Math.sin(a) * h, rnd(1.1, 1.7), c.r, c.g, c.b, 0, rnd(0.24, 0.34), 0, 18, 0.3, R(), Math.max(ground(pos.x, pos.z), pos.y - 1.1) + 0.12, 0.5, rnd(9, 16) * (R() < 0.5 ? -1 : 1), true);
      }
      sparks(pos.x, pos.y + 0.3, pos.z, num(8 + n * 0.3), 8, 2, 1.45, 0.45, 0.55, 0.12, 9);
      for (let i = 0; i < num(5); i++) glow.add(pos.x + rnd(-1.2, 1.2), pos.y + rnd(0.3, 2.2), pos.z + rnd(-1, 1), now + rnd(0, 0.25), 0, 1, 0, rnd(0.35, 0.6), 1.9, 1.5, 0.7, 1, rnd(0.45, 0.9), 0.1, 0, 1, R(), 0, 0, GLOW.STAR, true);
    },

    confetti() {
      camera.updateMatrixWorld(); const e = camera.matrixWorld.elements;
      right.set(e[0], e[1], e[2]); up.set(e[4], e[5], e[6]); fwd.set(-e[8], -e[9], -e[10]);
      const D = 17, hh = Math.tan(camera.fov * Math.PI / 360) * D, hw = hh * camera.aspect, n = num(150);
      for (let i = 0; i < n; i++) {
        const s = i & 1 ? 1 : -1, d = D + rnd(-2, 3), c = col(PARTY[i % 6]);
        const ox = s * hw * 1.02, oy = -hh * 0.95, vx = -s * rnd(0.3, 1.5) * hw * 1.7, vy = rnd(1.4, 3.3) * hh * 1.9;
        conf.add(e[12] + fwd.x * d + right.x * ox + up.x * oy, e[13] + fwd.y * d + right.y * ox + up.y * oy, e[14] + fwd.z * d + right.z * ox + up.z * oy, now + rnd(0, 0.35), right.x * vx + up.x * vy, right.y * vx + up.y * vy, right.z * vx + up.z * vy, rnd(2.6, 4), c.r, c.g, c.b, 0, rnd(0.13, 0.21), 0, 4.2, 1.7, R(), 0, 0, rnd(4, 9) * s, true);
      }
    },

    dripSet(o) { drip.x = o.x; drip.y = o.y; drip.z = o.z; drip.rate = o.rate || 0; },

    clear() { warns.clearAll(); bombs.clearAll(); vein.on = false; magnet.on = false; drip.rate = 0; dyn.on = false; tor.k = 0; tor.live = false; aura.k = 0; },
    stats() { let d = 0; root.traverse(o => { if (o.isMesh && o.visible) d++; }); return { draws: d, now, pending: streams.pending() }; },
  };

  ctx.burstLava = (p, k) => { api.splash(p, k); rings.add(now, p.x, p.y + 0.15, p.z, 0, 1, 0, 0.4, 2 + k, 0.7, RING.BLAST, lv[3].x, lv[3].y, lv[3].z, 0.9); };
  // Dynamite signature: white-gold star burst with coloured fireworks (the caller still adds explode()).
  ctx.dynamiteBoom = (x, y, z) => {
    const n = normalAt(x, z, 1.5);
    glow.add(x, y + 1, z, now, 0, 0, 0, 0.3, 2.2, 1.3, 0.25, 1, 4, 6.4, 0, 0, R(), 0, 0, GLOW.FLASH);
    blasts.add(now, x, y - 0.6, z, 0.5, 6.2, 0.7, BLAST.DOME, 1.8, 0.75, 0.15); blasts.add(now, x, y - 0.4, z, 0.8, 12, 0.6, BLAST.COLUMN, 1.7, 0.9, 0.25);
    rings.add(now, x, y + 0.3, z, n.x, n.y, n.z, 0.5, 7, 0.75, RING.BLAST, 1.9, 1.25, 0.35, 1);
    rings.add(now + 0.12, x, y + 0.35, z, n.x, n.y, n.z, 0.3, 5, 0.7, RING.SOFT, 2, 1.7, 1, 0.8);
    for (let i = 0; i < 6; i++) { const c = col(PARTY[i]); sparks(x, y + 0.6, z, num(7), 17, c.r * 1.7 + 0.15, c.g * 1.7 + 0.15, c.b * 1.7 + 0.15, 1, 0.19, 10); }
  };

  api.setQuality(quality);
  api.update(0);
  return api;
}

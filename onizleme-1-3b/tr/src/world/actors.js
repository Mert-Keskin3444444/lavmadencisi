import * as T from 'three';
import { Build, damp, rng } from './util.js';
import { propMaterial } from './lit.js';
import { DK, IR, RED, WHITE, Y } from './palette.js';
import { POS } from '../config.js';
import { BOSSES } from '../atlas.js';

// Bodies for what the layer rules bring in: guardians, spirits, falling ore, the roaming magnet, the hopper lid and rings drawn on the ground.
// They read the `view` object of events.js; anything that is not in play is invisible and costs nothing.
const RINGS = 14, SEG = 40;
export function createActors(scene) {
  const mat = propMaterial({}, {}), mesh = (g, parent = scene) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; parent.add(m); return m; };
  const b = new Build();

  // ---------- guardians: a torso with a head, and two arms that swing ----------
  const boss = new T.Group(); boss.visible = false; scene.add(boss); const torso = mesh(new T.BufferGeometry(), boss), armL = mesh(new T.BufferGeometry(), boss), armR = mesh(new T.BufferGeometry(), boss), built = new Map();
  for (const m of [torso, armL, armR]) m.visible = true;
  const HOME = { x: POS.field.cx + 0.6, z: POS.field.cz - 8.4 }, BIG = 1.42;
  boss.scale.setScalar(BIG);
  function sculpt(i) {
    let q = built.get(i); if (q) return q; const B = BOSSES[i], r = rng(77 + i * 13), R = { c: B.rock, g: B.dark, r: .82, flat: true }, K = { c: B.dark, g: '#0a0608', r: .7, flat: true }, G = { c: B.glow, e: 2.4, r: .5 }, slim = [1, .82, 1.12, .78, 1, .9, .74, 1.02, .84, 1.08][i];
    const rock = (s, x, y, z, k, m = R, d = 1) => b.geo(new T.IcosahedronGeometry(s, d), m, x, y, z, [r(-.4, .4), r(0, 6), r(-.4, .4)], k);
    rock(1.9, 0, 1.2, 0, [1.25 * slim, .8, .9]); rock(1.75, 0, 3.1, 0, [1.35 * slim, 1.05, .85]); rock(.95, -1.7 * slim, 4.15, -.1, [1.2, .9, 1]); rock(.95, 1.7 * slim, 4.15, -.1, [1.2, .9, 1]);
    b.geo(new T.OctahedronGeometry(.62, 0), G, 0, 3.15, 1.42, null, [1, 1.25, .5]); // the heart is what the loads aim at
    for (let k = 0; k < 7; k++) { const a = r(-1.2, 1.2), y = r(1.4, 4); b.geo(new T.BoxGeometry(.09, r(.5, 1.1), .09), G, Math.sin(a) * 1.75 * slim, y, Math.cos(a) * 1.38, [0, a, r(-.7, .7)]); }
    rock(1.02, 0, 5.25, .15, [1.1, .92, .95]); rock(.66, 0, 4.72, .55, [1.15, .5, .8], K);
    for (const s of [-1, 1]) { b.geo(new T.SphereGeometry(.2, 8, 6), G, s * .42, 5.36, .98, [0, 0, s * .5], [1.35, .62, .6]); b.geo(new T.BoxGeometry(.62, .2, .4), K, s * .45, 5.62, .95, [0, 0, s * -.38]); }
    for (const x of [-.36, -.12, .12, .36]) b.geo(new T.ConeGeometry(.1, .26, 4), WHITE, x, 4.86, 1.02, [Math.PI, 0, 0]);
    if (B.horns === 1) for (const s of [-1, 1]) { b.geo(new T.ConeGeometry(.3, 1.5, 6), { ...WHITE, g: B.dark }, s * 1.05, 6.1, .1, [0, 0, s * -.75]); b.geo(new T.ConeGeometry(.17, .7, 5), { ...WHITE, g: B.dark }, s * 1.72, 6.72, .1, [0, 0, s * .25]); }
    if (B.horns === 2) for (let k = 0; k < 7; k++) { const a = -1.5 + k * .5; b.geo(new T.ConeGeometry(.2, k % 2 ? 1.2 : 1.75, 5), k % 2 ? G : { ...R, c: B.glow }, Math.sin(a) * .85, 6.2 + (k % 2 ? 0 : .2), Math.cos(a) * -.25, [-.12, 0, -a * .42]); }
    if (B.horns === 3) for (let k = 0; k < 5; k++) b.geo(new T.ConeGeometry(.34, 1.5 - k * .12, 3), { ...R, c: B.glow }, 0, 6.15 - k * .72, -.5 - k * .3, [-.7 - k * .12, 0, 0], [.35, 1, 1.4]);
    if (i % 2) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.geo(new T.ConeGeometry(.24, .95, 5), G, s * (1.4 + k * .42) * slim, 4.95 - k * .2, -.15, [0, 0, s * (-.25 - k * .25)]);
    const body = b.build(), arm = (s) => { rock(.78, 0, -.5, 0, [.9, 1.25, .9]); rock(.62, s * .14, -1.75, .2, [.9, 1.2, .95]); rock(.98, s * .22, -2.95, .4, [1.05, .95, 1.1]); for (let k = -1; k < 2; k++) rock(.34, s * .22 + k * .42, -3.5, .95, [1, 1, 1.2], K, 0); b.geo(new T.BoxGeometry(.5, .1, .5), G, s * .2, -2.3, .3, [.1, .4, 0]); return b.build(); };
    q = { body, l: arm(-1), r: arm(1), slim }; built.set(i, q); return q;
  }
  let id = -1, rise = 0, blow = 0;

  // ---------- small ones ----------
  { const W = { c: '#c8fff2', g: '#38c8d8', e: .9, r: .4 }; b.sph(.62, W, 0, .2, 0, [1, 1.1, 1], 14, 10); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; b.geo(new T.ConeGeometry(.3, 1.05, 7), W, Math.cos(a) * .34, -.45, Math.sin(a) * .34, [Math.PI, 0, 0]); } for (const s of [-1, 1]) b.sph(.13, { c: '#120a28', r: .4 }, s * .22, .32, .55, [1, 1.5, .6], 8, 6); b.sph(.12, { c: '#120a28', r: .4 }, 0, .02, .6, [1.2, 1, .5], 8, 6); }
  const ghostG = b.build(), ghosts = [0, 1, 2].map(() => mesh(ghostG));
  b.geo(new T.OctahedronGeometry(.85, 0), { c: '#ffe27a', g: '#ff9a2a', e: .7, r: .25, flat: true }, 0, 0, 0, null, [1, 1.3, 1]); for (let k = 0; k < 4; k++) { const a = k * 1.6; b.geo(new T.OctahedronGeometry(.36, 0), { c: '#fff6cf', e: 1.2, r: .3, flat: true }, Math.cos(a) * .75, Math.sin(a * 2) * .5, Math.sin(a) * .75); }
  const dropG = b.build(), drops = [0, 1, 2].map(() => mesh(dropG));
  b.torus(.95, .34, RED, 0, 0, 0, null, 8, 18, Math.PI); for (const s of [-1, 1]) { b.cyl(.34, .34, .75, 10, RED, s * .95, -.36, 0); b.cyl(.35, .35, .42, 10, { c: '#e8f0ff', r: .25, m: .7 }, s * .95, -.94, 0); } b.torus(.95, .1, { c: '#ff9ae8', e: 1.6 }, 0, 0, .3, null, 6, 18, Math.PI);
  const pole = mesh(b.build());
  b.cyl(1.62, 1.62, .16, 28, IR, 0, 0, 1.62); for (let k = -2; k <= 2; k++) b.box(.42, .06, Math.sqrt(2.4 - (k * .62) ** 2) * 2, k % 2 ? DK : Y, k * .62, .1, 1.62, null, .02); b.cyl(.16, .16, 1.1, 10, DK, 0, 0, 0, [0, 0, Math.PI / 2]);
  const lid = mesh(b.build()); lid.position.set(POS.hopper.x, 2.72, POS.hopper.z - 1.66); let lidK = 0;

  // ---------- rings that follow the ground ----------
  const rp = new Float32Array(RINGS * SEG * 2 * 3), rc = new Float32Array(RINGS * SEG * 2 * 3), ix = []; for (let q = 0; q < RINGS; q++) for (let k = 0; k < SEG; k++) { const o = (q * SEG + k) * 2, n = (q * SEG + (k + 1) % SEG) * 2; ix.push(o, o + 1, n, n, o + 1, n + 1); }
  const rg = new T.BufferGeometry(), pa = new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage), ca = new T.BufferAttribute(rc, 3).setUsage(T.DynamicDrawUsage); rg.setAttribute('position', pa); rg.setAttribute('color', ca); rg.setIndex(ix);
  const rings = new T.Mesh(rg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide, toneMapped: false, fog: false })); rings.frustumCulled = false; rings.visible = false; rings.renderOrder = 7; scene.add(rings);
  const col = new T.Color(); let view = null, ground = () => 0;

  const parts = () => [boss, ...ghosts, ...drops, pole, lid, rings];
  return {
    HOME, attach(v, heightAt) { view = v; ground = heightAt; v.boss.x = HOME.x; v.boss.z = HOME.z; },
    warm(on) { if (on && id < 0) { id = 0; const q = sculpt(0); torso.geometry = q.body; armL.geometry = q.l; armR.geometry = q.r; } for (const p of parts()) p.visible = on; if (on) rg.setDrawRange(0, 6); },
    prepare(i) { sculpt(i); },
    update(dt, t) {
      if (!view) return; const B = view.boss;
      rise = damp(rise, B.on && !B.dead ? 1 : 0, B.on ? 2.2 : 3, dt); boss.visible = rise > .01;
      if (boss.visible) {
        if (B.on && B.id !== id) { id = B.id; const q = sculpt(id); torso.geometry = q.body; armL.geometry = q.l; armR.geometry = q.r; boss.userData.w = q.slim; }
        const w = boss.userData.w || 1, sh = B.hurt * .12, low = B.hp < .35 ? 1.6 : 1; blow = damp(blow, B.act > 0 ? 1 : 0, 9, dt);
        boss.position.set(HOME.x + Math.sin(t * .7) * .7 + Math.sin(t * 55) * sh, -10 + rise * 9.7 + Math.sin(t * 1.9 * low) * .12 - blow * .35, HOME.z); boss.rotation.set(blow * .16 - B.hurt * .1, Math.sin(t * .5) * .12, Math.sin(t * 1.1 * low) * .04 + Math.sin(t * 60) * sh * .4);
        armL.position.set(-2.35 * w, 4.05, .1); armR.position.set(2.35 * w, 4.05, .1); const s = Math.sin(t * 1.9 * low) * .16; armL.rotation.set(-.35 + s - blow * 1.9, 0, -.16 - blow * .25); armR.rotation.set(-.35 - s - blow * 1.9, 0, .16 + blow * .25);
      }
      ghosts.forEach((m, k) => { const g = view.ghosts[k]; m.visible = !!g; if (g) { m.position.set(g.x, g.y + Math.sin(t * 3 + k) * .22, g.z); m.rotation.set(Math.sin(t * 2.2) * .12, Math.sin(t * 1.3 + k) * .5, 0); m.scale.setScalar(.6 + g.k * .75); } });
      drops.forEach((m, k) => { const g = view.drops[k]; m.visible = !!g; if (g) { m.position.set(g.x, g.y + .6, g.z); m.rotation.set(t * 3, t * 4 + k, 0); } });
      pole.visible = view.pole.on; if (pole.visible) { pole.position.set(view.pole.x, ground(view.pole.x, view.pole.z) + 2.9 + Math.sin(t * 2) * .18, view.pole.z); pole.rotation.set(0, t * .9, 0); pole.scale.setScalar(1.15); }
      lid.visible = view.lidOn; if (lid.visible) { lidK = damp(lidK, view.lid, 10, dt); lid.rotation.x = -(1 - lidK) * 1.75; }
      let n = 0; for (const m of view.marks) {
        if (!m.on || n >= RINGS) continue; col.set(m.c); const p = m.k * (.75 + .25 * Math.sin(t * 5 + n));
        for (let k = 0; k < SEG; k++) { const a = k / SEG * 6.2832, c = Math.cos(a), s = Math.sin(a), o = (n * SEG + k) * 6, dash = k % 4 < 3 ? p : p * .15; for (let e = 0; e < 2; e++) { const r = m.r - e * .16, x = m.x + c * r, z = m.z + s * r; rp[o + e * 3] = x; rp[o + e * 3 + 1] = ground(x, z) + .12; rp[o + e * 3 + 2] = z; rc[o + e * 3] = col.r * dash; rc[o + e * 3 + 1] = col.g * dash; rc[o + e * 3 + 2] = col.b * dash; } }
        n++;
      }
      rings.visible = n > 0; if (n) { rg.setDrawRange(0, n * SEG * 6); pa.needsUpdate = ca.needsUpdate = true; }
    },
  };
}

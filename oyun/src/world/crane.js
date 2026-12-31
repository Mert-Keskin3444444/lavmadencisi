import * as T from 'three';
import { clamp, damp, ss } from './util.js';
import { U } from './lit.js';
import { POS } from '../config.js';
import { Y as Y0, YD as YD0, DK as DK0, ST, IR as IR0, RED, glow } from './palette.js';
import { Kit, S, formMaterial, formUniforms, glowMaterial } from './forms.js';
import { formOf, formJob, keyOf, formAt } from './formgen.js';
import { lookOf } from '../evrim.js';

const L1 = 8.6, L2 = 7.8, TAU = Math.PI * 2, CHARGE = .5, LAND = 1.45, TIME = 1.6;
const Y = { ...Y0, id: S.paint }, YD = { ...YD0, id: S.paint }, DK = { ...DK0, id: S.dark }, IR = { ...IR0, id: S.dark };
export function createCrane(scene, terrain) {
  // three materials, one program: the scoop, the painted machine and the dress of the mast and boom
  const uB = formUniforms(), uC = formUniforms({ uSp: uB.uSp, uGlow: { value: new T.Color() } }), uA = formUniforms({ uSp: uB.uSp, uBloom: uB.uBloom, uGlow: uC.uGlow, uGlow2: uC.uGlow2 });
  const steel = formMaterial(uB), mat = formMaterial(uC, .85), dress = formMaterial(uA), uIn = { value: 0 }, uFlash = { value: 0 }, light = glowMaterial({ uIn, uFlash, uSp: uB.uSp, uBloom: uB.uBloom, uOpen: uB.uOpen, uGlow: uB.uGlow });
  const b = new Kit(), { x: MX, z: MZ, top: TOP } = POS.mast;
  const mesh = (g, m = mat, p = scene, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  // mast
  const y0 = terrain.heightAt(MX, MZ) + .6, w = .62;
  b.at(MX, 0, MZ); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.bar([i * w, y0, j * w], [i * w, TOP - .55, j * w], .17, .17, Y);
  const n = 7, st = (TOP - .7 - y0) / n; for (let k = 0; k < n; k++) { const a = y0 + k * st, c = a + st, f = k % 2 ? 1 : -1; for (const s of [-w, w]) { b.beam([-w * f, a, s], [w * f, c, s], .06, YD, 5); b.beam([s, a, w * f], [s, c, -w * f], .06, YD, 5); b.beam([-w, c, s], [w, c, s], .055, YD, 5); b.beam([s, c, -w], [s, c, w], .055, YD, 5); } }
  for (const s of [-.16, .16]) b.beam([s, y0, w + .14], [s, TOP - .8, w + .14], .03, ST, 5); for (let y = y0 + .2; y < TOP - .9; y += .3) b.beam([-.16, y, w + .14], [.16, y, w + .14], .02, ST, 4);
  b.cyl(.95, .8, .3, 18, DK, 0, TOP - .62, 0); b.end(); mesh(b.build()).matrixAutoUpdate = false;

  // slewing head: cab, first boom section, apex with ties, counterweight
  const head = new T.Group(); head.position.set(MX, TOP, MZ); scene.add(head);
  const lattice = (x0, x1, hw, h, t, s, s2) => { for (const z of [-hw, hw]) b.beam([x0, 0, z], [x1, 0, z], t, s, 7); b.beam([x0, h, 0], [x1, h, 0], t, s, 7); const c = Math.round((x1 - x0) / .82), d = (x1 - x0) / c; for (let i = 0; i < c; i++) { const x = x0 + i * d; for (const z of [-hw, hw]) { b.beam([x, 0, z], [x + d / 2, h, 0], t * .52, s2, 5); b.beam([x + d / 2, h, 0], [x + d, 0, z], t * .52, s2, 5); } b.beam([x, 0, -hw], [x, 0, hw], t * .5, s2, 4); } };
  lattice(-3.4, L1, .5, .82, .1, Y, YD);
  b.cyl(.88, .88, .26, 20, IR, 0, -.3, 0); b.box(1.7, .3, 1.5, DK, 0, -.05, 0, null, .08);
  b.bar([-.5, .1, -.42], [0, 2.5, 0], .13, .13, Y); b.bar([-.5, .1, .42], [0, 2.5, 0], .13, .13, Y); b.bar([.55, .1, -.42], [0, 2.5, 0], .13, .13, Y); b.bar([.55, .1, .42], [0, 2.5, 0], .13, .13, Y); b.sph(.2, RED, 0, 2.55, 0, null, 10, 8);
  b.beam([0, 2.5, 0], [L1 - .5, .84, 0], .035, ST, 5); b.beam([0, 2.5, 0], [L1 * .5, .84, 0], .035, ST, 5); b.beam([0, 2.5, 0], [-3.2, .84, 0], .035, ST, 5);
  b.box(1.5, 1.5, 1.5, DK, -2.9, -.5, 0, null, .14); for (const z of [-.77, .77]) for (let k = 0; k < 4; k++) b.box(.2, 1.1, .04, k % 2 ? Y : DK, -3.4 + k * .33, -.5, z, [0, 0, .5], 0); b.box(.3, .3, 1.7, ST, -2.9, .15, 0, null, .05);
  // telescopic core inside the mast: the head climbs when the scoop hangs high
  b.cyl(.34, .34, 5.4, 10, IR, 0, -3.1, 0); for (let k = 0; k < 5; k++) b.cyl(.4, .4, .12, 10, YD, 0, -.9 - k * 1.05, 0);
  // cab hangs on the camera side of the boom
  b.at(1.05, -1.15, .95); b.box(1.55, 1.5, 1.4, Y, 0, 0, 0, null, .2, 2); b.box(1.66, .16, 1.5, DK, 0, -.72, 0, null, .05); b.box(1.7, .14, 1.55, YD, 0, .76, 0, null, .06);
  const GL = { c: '#7fe4ff', g: '#2a86c8', r: .08, m: .1, e: .55 }; b.box(.06, .78, 1.08, GL, .78, .12, 0, null, .02); b.box(1.05, .7, .06, GL, .12, .14, .71, null, .02); b.box(1.05, .7, .06, GL, .12, .14, -.71, null, .02);
  b.box(.08, .82, .07, DK, .79, .12, 0, null, .01); b.sph(.09, glow('#fff0c0', 3), .84, -.48, .4, null, 8, 6); b.sph(.09, glow('#fff0c0', 3), .84, -.48, -.4, null, 8, 6); b.cyl(.09, .11, .18, 8, glow('#ff7a1c', 2.6), -.4, .92, 0); b.end();
  mesh(b.build(), mat, head);
  const sec = [1, 2].map((i) => { const s = i === 1 ? .4 : .31, h = i === 1 ? .66 : .52; lattice(-1, L2, s, h, .085 - i * .008, Y, YD); b.box(.18, h + .16, s * 2 + .22, i === 2 ? RED : DK, L2, h / 2 - .04, 0, null, .05); if (i === 2) b.sph(.11, glow('#ff3a20', 3), L2, h + .18, 0, null, 8, 6); const o = mesh(b.build(), mat, head); o.position.y = .05 * i; return o; });

  // trolley
  b.box(1.15, .3, 1.05, DK, 0, -.32, 0, null, .07); for (const x of [-.4, .4]) for (const z of [-.5, .5]) b.cyl(.15, .15, .12, 10, ST, x, -.1, z, [Math.PI / 2, 0, 0]); b.cyl(.2, .2, .7, 12, Y, 0, -.5, 0, [Math.PI / 2, 0, 0]); b.box(.12, .1, 1.1, Y, .56, -.3, 0, null, .02); b.box(.12, .1, 1.1, Y, -.56, -.3, 0, null, .02); b.sph(.09, glow('#ffe9b0', 3.5), .3, -.52, 0, null, 8, 6); b.sph(.09, glow('#ffe9b0', 3.5), -.3, -.52, 0, null, 8, 6);
  const trolley = mesh(b.build(), mat, head);

  // ---------- what a form brings along ----------
  const bucket = new T.Group(); bucket.position.set(0, 4.7, 0); scene.add(bucket);
  // a look is known by its key (form and rank, see formgen.js). Only the one worn, the one before and the next one are kept
  const jobs = new Map(), done = (i) => jobs.get(i)?.out, start = (i) => { let j = jobs.get(i); if (!j) jobs.set(i, j = { job: formJob(i), out: null }); return j; };
  const tidy = (...keep) => { for (const [i, j] of jobs) if (!keep.includes(i)) { if (j.out) for (const g of [j.out.body, j.out.cable, j.out.mast, j.out.boom, j.out.light]) g?.dispose(); jobs.delete(i); } };
  const work = (i, ms) => { const j = start(i), t = performance.now(); while (j.job && performance.now() - t < ms) if (j.job.next()) { j.out = j.job.out; j.job = null; } return j.out; };
  const need = (i) => work(i, Infinity), none = new T.BufferGeometry(); for (const [a, s] of [['position', 3], ['normal', 3], ['color', 3], ['aMat', 4], ['aPart', 4]]) none.setAttribute(a, new T.BufferAttribute(new Float32Array(3 * s), s));
  const first = need(0), body = mesh(first.body, steel, bucket), rope = mesh(first.cable, mat, scene, false), coat = mesh(none, dress), wear = mesh(none, dress, head), shine = new T.Mesh(first.light, light); coat.position.set(MX, 0, MZ);
  for (const o of [body, rope, shine]) o.frustumCulled = false; shine.renderOrder = 6; shine.visible = coat.visible = wear.visible = false; bucket.add(shine); let coatG = null, wearG = null;
  const dressUp = (i) => { const o = need(i); coatG = o.mast || null; wearG = o.boom || null; if (coatG) coat.geometry = coatG; if (wearG) wear.geometry = wearG; rope.geometry = o.cable; };
  const cc = new T.Color(), paint = (i, a, d, k) => { const p = formOf(i).paint; if (p) { cc.set(p.a); a.value.set(cc.r, cc.g, cc.b, 1); cc.set(p.d); d.value.set(cc.r, cc.g, cc.b, 1); k.value = p.k; if (k === uC.uPk) uC.uPm.value.set(p.r, p.m); } else { a.value.w = d.value.w = 0; k.value = 0; } };
  let tall = false; const shape = (i) => { const o = need(i); tall = lookOf(formAt(i)).shape > 7; body.geometry = o.body; shine.geometry = o.light; lit = o.lit; uB.uGlow.value.set(formOf(i).glow); uB.uGlow2.value.set(formOf(i).glow2); };
  let form = 0, goal = 0, ahead = 10, idle = 0, lit = false, tt = -1, stage = 0, calm = false, dance = 0, spinT = 0, spinK = 0, yaw = 0, yv = 0, rate = 1, lift = 0;
  const wearAll = (i) => { shape(i); dressUp(i); paint(i, uC.uPa, uC.uPd, uC.uPk); paint(i, uC.uPa0, uC.uPd0, uC.uPk0); uC.uGlow.value.set(formOf(i).glow); uC.uGlow2.value.set(formOf(i).glow2); uB.uMorph.value = uA.uMorph.value = 1; uC.uWave.value = 2; uB.uWhite.value = uFlash.value = 0; uIn.value = 1; tidy(i, form, ahead); form = goal = i; tt = -1; };
  wearAll(0);

  // one transformation: light climbs the mast and runs down the boom, the old shell opens white-hot, the new one locks in piece by piece
  function morph(dt) {
    tt += dt; const e = clamp(tt / CHARGE), F = formOf(goal);
    if (stage === 0) {
      uC.uWave.value = -.12 + e * 1.3; uB.uWhite.value = e * e; uIn.value = 1 - ss(.5, 1, e) * .6; uA.uMorph.value = 1 - e * 1.6;
      if (e > .55 && coat.userData.f !== goal) { coat.userData.f = goal; dressUp(goal); uC.uGlow.value.set(F.glow); uC.uGlow2.value.set(F.glow2); uA.uMorph.value = 0; }
      if (e >= 1) { stage = 1; shape(goal); form = goal; uB.uMorph.value = 0; uFlash.value = calm ? .35 : 1; st0.kv += calm ? 1 : 4.6; if (!calm) yv += 15; }
    }
    if (coat.userData.f === goal) uA.uMorph.value = clamp((tt - CHARGE * .55) / 1.1);
    if (stage === 1) { const q = clamp((tt - CHARGE) / (LAND - CHARGE)); uB.uMorph.value = q; uB.uWhite.value = Math.max(0, 1 - q * 5); uFlash.value = Math.max(0, 1 - (tt - CHARGE) / .42) * (calm ? .35 : 1); uIn.value = ss(.45, 1, q); }
    if (tt >= TIME) { const f = goal; wearAll(f); }
    return stage === 0 ? e : 0;
  }
  // how the scoop moves while it changes, u = 0..1: every form has its own way of being born
  const go = { x: 0, y: 0, z: 0, k: 1, rx: 0, ry: 0, rz: 0 };
  function moveIn(u, load) {
    go.x = go.y = go.z = go.rx = go.ry = go.rz = 0; go.k = 1; if (!dance || u <= 0 || u >= 1) return; const h = Math.sin(Math.PI * u), late = clamp((u - CHARGE / TIME) / (1 - CHARGE / TIME));
    if (dance === 1) go.y = 1.5 * ss(0, .3, u) * (1 - ss(.42, .62, u)) - .35 * Math.sin(Math.PI * clamp((u - .6) / .3)); // jumps up, slams down
    else if (dance === 2) { go.k = 1 - .5 * load * load + .22 * Math.sin(Math.PI * late) * (1 - late); go.ry = 6 * h * h * u; } // folds itself up and springs open
    else if (dance === 3) { go.x = Math.sin(u * TAU * 2) * .95 * h; go.z = (Math.cos(u * TAU * 2) - 1) * .5 * h; go.rz = -go.x * .28; } // circles like a planet
    else if (dance === 4) { go.rz = Math.sin(u * TAU * 3) * .5 * h; go.rx = Math.cos(u * TAU * 3) * .22 * h; go.y = .5 * h; } // dances from side to side
    else if (dance === 5) { go.y = -.7 * ss(0, .28, u) * (1 - ss(.31, .4, u)) + 1.25 * Math.sin(Math.PI * late) * (1 - late * .5); go.ry = TAU * 2 * ss(.31, 1, u); } // crouches, then takes off with two turns
  }
  function setForm(n, instant, rank = 0) {
    const i = keyOf(Math.max(0, Math.round(+n || 0)), rank); if (tt >= 0) { if (i === goal && !instant) return; wearAll(goal); } if (i === form && tt < 0) return;
    if (instant) { need(i); wearAll(i); coat.userData.f = i; return; }
    start(i); goal = i; dance = calm ? 0 : lookOf(formAt(i)).dance; tt = 0; stage = 0; paint(i, uC.uPa, uC.uPd, uC.uPk); uC.uWave.value = -.12;
  }

  const st0 = { ang: 0, rad: 8, open: 0, heat: 0, stun: 0, sx: 0, sz: 0, init: false, k: 1, kv: 0, ks: 1 }, v = new T.Vector3(), q = new T.Vector3(), up = new T.Vector3(0, 1, 0), tgt = { x: 0, y: 4.7, z: 0, sx: 0, sz: 0, heat: 0, stunned: false, open: 0 };
  return {
    bucket, head, setForm, get form() { return formAt(goal); }, get changing() { return tt >= 0; },
    prepare(n, rank = 0) { ahead = keyOf(Math.max(0, n | 0), rank); return !!done(ahead); }, // built in slices while the game runs
    spin(k) { spinT = clamp(+k || 0); }, setCalm(on) { calm = !!on; },
    set(s) { tgt.x = s.x; tgt.y = s.y; tgt.z = s.z; tgt.sx = s.sway ? s.sway.x : 0; tgt.sz = s.sway ? s.sway.z : 0; tgt.heat = s.heat || 0; tgt.stunned = !!s.stunned; tgt.open = s.open || 0; },
    setScale(k) { st0.k = clamp(k, .5, 2); },
    get scale() { return st0.ks; }, pos: bucket.position,
    update(dt, t) {
      const dx = tgt.x - MX, dz = tgt.z - MZ, ra = Math.max(1.9, Math.hypot(dx, dz)), an = Math.atan2(-dz, dx);
      if (!st0.init) { st0.init = true; st0.ang = an; st0.rad = ra; st0.ks = st0.k; }
      let da = an - st0.ang; da -= Math.round(da / TAU) * TAU; st0.ang += da * (1 - Math.exp(-13 * dt)); st0.rad = damp(st0.rad, ra, 15, dt);
      if (tt >= 0 && !done(goal)) work(goal, tt < CHARGE - .05 ? 4 : Infinity); else if (!done(ahead) && (idle += dt) > 1) work(ahead, .8);
      const load = tt >= 0 ? morph(dt) : 0; moveIn(tt >= 0 ? tt / TIME : 0, load); spinK = damp(spinK, spinT, spinT > spinK ? 3.5 : 6, dt);
      // spinning: full speed under the tornado, then on to the next whole turn so the form faces the player again
      const want = calm ? spinT * 3 : spinT * 13 + load * load * 9; if (want > .05 || yv > 4) { yv = damp(yv, want, want > yv ? 3.5 : 2.6, dt); yaw += yv * dt; } else if (yaw) { yv = 0; const to = Math.ceil(yaw / TAU - .03) * TAU; yaw = damp(yaw, to, 5, dt); if (Math.abs(to - yaw) < .003) yaw = 0; } if (yaw > 60 * TAU) yaw -= 60 * TAU;
      rate = damp(rate, 1 + spinK * 5 + load * 6 + (stage === 1 && tt >= 0 ? 2 : 0), 6, dt); uB.uSp.value = (uB.uSp.value + dt * rate) % (TAU * 200);
      uB.uBloom.value = Math.max(spinK, load * (calm ? .3 : .9));
      st0.kv += ((st0.k * (1 - load * .1) - st0.ks) * 160 - st0.kv * 14) * dt; st0.ks += st0.kv * dt;
      st0.heat = damp(st0.heat, tgt.heat, 10, dt); st0.stun = damp(st0.stun, tgt.stunned ? 1 : 0, 9, dt); st0.open = damp(st0.open, tgt.open, 14, dt);
      const jx = st0.stun * Math.sin(t * 47) * .03 + (calm ? 0 : load * load * Math.sin(t * 71) * .05); bucket.position.set(tgt.x + jx + go.x, tgt.y + go.y, tgt.z + go.z); bucket.scale.setScalar(st0.ks * go.k);
      bucket.rotation.set(clamp(-tgt.sz, -.6, .6) + go.rx, yaw + go.ry, clamp(tgt.sx, -.6, .6) + jx + go.rz); uB.uOpen.value = st0.open;
      uB.uHeat.value = Math.max(st0.heat, st0.stun * .85); uB.uHot2.value = st0.stun * (.5 + .5 * Math.sin(t * 16)) * .5;
      // the head climbs out of the mast when the scoop and its gear would reach the boom
      const top = Math.max(0, tgt.y + (2.85 + (tall ? .7 : .3)) * st0.ks + .35 - (TOP - .5)); lift = damp(lift, Math.min(top, 5), 9, dt); const H = TOP + lift; head.position.y = H;
      head.rotation.y = st0.ang; trolley.position.x = st0.rad; const ext = clamp((st0.rad + 1 - L1) / (2 * (L2 - 1)), 0, 1); sec[0].position.x = L1 - L2 + ext * (L2 - 1) + .02; sec[1].position.x = sec[0].position.x + ext * (L2 - 1) + .04;
      v.set(0, 2.85, 0).multiplyScalar(st0.ks).applyEuler(bucket.rotation).add(bucket.position); q.set(MX + Math.cos(st0.ang) * st0.rad, H - .5, MZ - Math.sin(st0.ang) * st0.rad).sub(v); const l = q.length(); rope.position.copy(v); uC.uLen.value = l; rope.quaternion.setFromUnitVectors(up, q.multiplyScalar(1 / l));
      shine.visible = lit && uIn.value > .004 || uFlash.value > .004; coat.visible = !!coatG && uA.uMorph.value > 0; wear.visible = !!wearG && uA.uMorph.value > 0;
      const Sc = U.uScoop.value; Sc.x = tgt.x; Sc.y = tgt.z; Sc.z = 1.62 * st0.ks; U.uScoopY.value = tgt.y - .5;
    },
  };
}

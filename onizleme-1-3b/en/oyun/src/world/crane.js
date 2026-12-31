import * as T from 'three';
import { Build, clamp, damp } from './util.js';
import { U, propMaterial } from './lit.js';
import { POS } from '../config.js';
import { Y, YD, DK, ST, IR, RED, WHITE, glow } from './palette.js';

const L1 = 8.6, L2 = 7.8;
export function createCrane(scene, terrain) {
  const mat = propMaterial(), b = new Build(), { x: MX, z: MZ, top: TOP } = POS.mast;
  const mesh = (g, m = mat, p = scene) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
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
  // cab hangs on the camera side of the boom
  b.at(1.05, -1.15, .95); b.box(1.55, 1.5, 1.4, Y, 0, 0, 0, null, .2, 2); b.box(1.66, .16, 1.5, DK, 0, -.72, 0, null, .05); b.box(1.7, .14, 1.55, YD, 0, .76, 0, null, .06);
  const GL = { c: '#7fe4ff', g: '#2a86c8', r: .08, m: .1, e: .55 }; b.box(.06, .78, 1.08, GL, .78, .12, 0, null, .02); b.box(1.05, .7, .06, GL, .12, .14, .71, null, .02); b.box(1.05, .7, .06, GL, .12, .14, -.71, null, .02);
  b.box(.08, .82, .07, DK, .79, .12, 0, null, .01); b.sph(.09, glow('#fff0c0', 3), .84, -.48, .4, null, 8, 6); b.sph(.09, glow('#fff0c0', 3), .84, -.48, -.4, null, 8, 6); b.cyl(.09, .11, .18, 8, glow('#ff7a1c', 2.6), -.4, .92, 0); b.end();
  mesh(b.build(), mat, head);
  const sec = [1, 2].map((i) => { const s = i === 1 ? .4 : .31, h = i === 1 ? .66 : .52; lattice(-1, L2, s, h, .085 - i * .008, Y, YD); b.box(.18, h + .16, s * 2 + .22, i === 2 ? RED : DK, L2, h / 2 - .04, 0, null, .05); if (i === 2) b.sph(.11, glow('#ff3a20', 3), L2, h + .18, 0, null, 8, 6); const o = mesh(b.build(), mat, head); o.position.y = .05 * i; return o; });

  // trolley
  b.box(1.15, .3, 1.05, DK, 0, -.32, 0, null, .07); for (const x of [-.4, .4]) for (const z of [-.5, .5]) b.cyl(.15, .15, .12, 10, ST, x, -.1, z, [Math.PI / 2, 0, 0]); b.cyl(.2, .2, .7, 12, Y, 0, -.5, 0, [Math.PI / 2, 0, 0]); b.box(.12, .1, 1.1, Y, .56, -.3, 0, null, .02); b.box(.12, .1, 1.1, Y, -.56, -.3, 0, null, .02); b.sph(.09, glow('#ffe9b0', 3.5), .3, -.52, 0, null, 8, 6); b.sph(.09, glow('#ffe9b0', 3.5), -.3, -.52, 0, null, 8, 6);
  const trolley = mesh(b.build(), mat, head);
  // cables: unit length along y
  for (const z of [-.11, .11]) b.cyl(.035, .035, 1, 6, ST, 0, .5, z); const cable = mesh(b.build());

  // bucket
  const uHeat = { value: 0 }, uHot2 = { value: 0 }; const bucket = new T.Group(); bucket.position.set(0, 4.7, 0); scene.add(bucket);
  const steel = propMaterial({ key: 'bucket', gain: 1.5, uniforms: { uHeat, uHot2 }, fp: 'uniform float uHeat,uHot2;', fe: `float hh=uHeat*smoothstep(uHeat*2.3-1.3,-1.6,vLoc.y);hh*=.85+.15*sin(uTime*9.+vLoc.x*4.+vLoc.y*6.);
vec3 hc=mix(vec3(.9,.03,.0),mix(vec3(1.8,.32,.02),vec3(2.4,1.2,.35),smoothstep(.65,1.,hh)),smoothstep(.2,.7,hh));totalEmissiveRadiance+=hc*smoothstep(.04,.6,hh)*1.35+vec3(1.,.1,.02)*uHot2;diffuseColor.rgb*=1.-hh*.5;` });
  const half = (s) => {
    const P = [[1.8, -.02], [1.8, -.16], [1.77, -.45], [1.62, -.82], [1.32, -1.14], [.9, -1.38], [.45, -1.5], [0, -1.53]].map((p) => new T.Vector2(...p)), I = [[0, -1.4], [.45, -1.38], [.86, -1.26], [1.24, -1.04], [1.52, -.74], [1.66, -.4], [1.68, -.02]].map((p) => new T.Vector2(...p));
    const ph = s > 0 ? -Math.PI / 2 : Math.PI / 2; const SH = { c: '#a9b6d6', g: '#566086', r: .34, m: .55 };
    b.geo(new T.LatheGeometry(P.slice().reverse(), 16, ph, Math.PI), SH); b.geo(new T.LatheGeometry(I.slice().reverse(), 16, ph, Math.PI), { c: '#4a4866', g: '#2a2540', r: .5, m: .4 });
    for (let k = 0; k < 4; k++) { const a = ph + (k + .5) * Math.PI / 4; b.at(Math.sin(a) * 1.79, -.36, Math.cos(a) * 1.79, a); b.box(.24, .62, .12, DK, 0, 0, 0, [.12, 0, 0], .04); for (const y of [-.17, .17]) b.sph(.05, ST, 0, y, .08, null, 6, 5); b.end(); }
    b.geo(new T.TorusGeometry(1.7, .06, 5, 16, Math.PI), YD, 0, -.72, 0, [Math.PI / 2, 0, s > 0 ? 0 : Math.PI]); // band
    for (let k = -3; k <= 3; k++) b.box(.16, .3, .12, Y, k * .36, -1.5 + Math.abs(k) * Math.abs(k) * .055, s * .07, [s * .25, 0, k * .22], .03);
    return mesh(b.build(), steel, bucket);
  };
  const h1 = half(1), h2 = half(-1);
  b.torus(1.76, .13, Y, 0, 0, 0, [Math.PI / 2, 0, 0], 9, 40); for (const s of [-1, 1]) b.cyl(.2, .2, .26, 12, DK, s * 1.88, -.02, 0, [0, 0, Math.PI / 2]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); b.beam([c * 1.74, .1, s * 1.74], [c * .14, 2.32, s * .14], .042, ST, 6); b.torus(.13, .045, ST, c * 1.74, .16, s * 1.74, [0, -a, 0], 5, 10); }
  b.box(.5, .52, .5, Y, 0, 2.5, 0, null, .1); b.box(.54, .12, .54, DK, 0, 2.5, 0, null, .03); b.cyl(.19, .19, .6, 12, IR, 0, 2.78, 0, [Math.PI / 2, 0, 0]);
  mesh(b.build(), steel, bucket);

  const st0 = { ang: 0, rad: 8, open: 0, heat: 0, stun: 0, sx: 0, sz: 0, init: false, k: 1, kv: 0, ks: 1 }, v = new T.Vector3(), q = new T.Vector3(), up = new T.Vector3(0, 1, 0), tgt = { x: 0, y: 4.7, z: 0, sx: 0, sz: 0, heat: 0, stunned: false, open: 0 };
  return {
    bucket, head,
    set(s) { tgt.x = s.x; tgt.y = s.y; tgt.z = s.z; tgt.sx = s.sway ? s.sway.x : 0; tgt.sz = s.sway ? s.sway.z : 0; tgt.heat = s.heat || 0; tgt.stunned = !!s.stunned; tgt.open = s.open || 0; },
    setScale(k) { st0.k = clamp(k, .5, 2); },
    get scale() { return st0.ks; }, pos: bucket.position,
    update(dt, t) {
      const dx = tgt.x - MX, dz = tgt.z - MZ, ra = Math.max(1.9, Math.hypot(dx, dz)), an = Math.atan2(-dz, dx);
      if (!st0.init) { st0.init = true; st0.ang = an; st0.rad = ra; st0.ks = st0.k; }
      let da = an - st0.ang; da -= Math.round(da / (Math.PI * 2)) * Math.PI * 2; st0.ang += da * (1 - Math.exp(-13 * dt)); st0.rad = damp(st0.rad, ra, 15, dt);
      head.rotation.y = st0.ang; trolley.position.x = st0.rad; const ext = clamp((st0.rad + 1 - L1) / (2 * (L2 - 1)), 0, 1); sec[0].position.x = L1 - L2 + ext * (L2 - 1) + .02; sec[1].position.x = sec[0].position.x + ext * (L2 - 1) + .04;
      st0.kv += ((st0.k - st0.ks) * 160 - st0.kv * 14) * dt; st0.ks += st0.kv * dt;
      st0.heat = damp(st0.heat, tgt.heat, 10, dt); st0.stun = damp(st0.stun, tgt.stunned ? 1 : 0, 9, dt); st0.open = damp(st0.open, tgt.open, 14, dt);
      const jx = st0.stun * Math.sin(t * 47) * .03; bucket.position.set(tgt.x + jx, tgt.y, tgt.z); bucket.scale.setScalar(st0.ks);
      bucket.rotation.set(clamp(-tgt.sz, -.6, .6), 0, clamp(tgt.sx, -.6, .6) + jx); h1.rotation.x = -st0.open * .72; h2.rotation.x = st0.open * .72;
      uHeat.value = Math.max(st0.heat, st0.stun * .85); uHot2.value = st0.stun * (.5 + .5 * Math.sin(t * 16)) * .5;
      v.set(0, 2.85, 0).multiplyScalar(st0.ks).applyEuler(bucket.rotation).add(bucket.position); q.set(MX + Math.cos(st0.ang) * st0.rad, TOP - .5, MZ - Math.sin(st0.ang) * st0.rad).sub(v); const l = q.length(); cable.position.copy(v); cable.scale.y = l; cable.quaternion.setFromUnitVectors(up, q.multiplyScalar(1 / l));
      const Sc = U.uScoop.value; Sc.x = tgt.x; Sc.y = tgt.z; Sc.z = 1.62 * st0.ks; U.uScoopY.value = tgt.y - .5; 
    },
  };
}

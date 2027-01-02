import * as T from 'three';
import { Build, rng, lerp, clamp } from './util.js';
import { U, propMaterial, litMaterial } from './lit.js';
import { POS } from '../config.js';
import { COAT_E, COAT_P, coatC, coatUniforms, wear } from './coat.js';
import { lathe, tube, leaf, shard } from './forms.js';
import { Y, YD, DK, ST, IR, TEAL, WOOD, WOOD2, WOODD, BRICK, RED, WHITE, GOLD, glow } from './palette.js';

export const DECK = { x0: 5.55, x1: 11.05, z0: 5.1, z1: 7.35, y: POS.platform.y + .08 };
const HP = POS.hopper, B0 = [9.35, .95, 2.75], B1 = [POS.beltEnd.x, POS.beltEnd.y, POS.beltEnd.z];
const GW = [[5.7, 2.4], [2.95, 2.05]], GY = -Math.atan2(GW[0][1] - GW[1][1], GW[0][0] - GW[1][0]); // gangway from deck to the mound edge

export function deckHeight(x, z) {
  if (x > DECK.x0 && x < DECK.x1 && z > 1.7 && z < DECK.z1 && (z > DECK.z0 || x < 7.02 || (x > 10.45 && z > 3))) return DECK.y;
  const dx = GW[1][0] - GW[0][0], dz = GW[1][1] - GW[0][1], l = Math.hypot(dx, dz), t = ((x - GW[0][0]) * dx + (z - GW[0][1]) * dz) / (l * l), s = Math.abs((x - GW[0][0]) * dz - (z - GW[0][1]) * dx) / l;
  if (t > -.05 && t < 1 && s < .75) return lerp(DECK.y - .1, .5, clamp(t));
  return null;
}

export function createProps(scene, terrain) {
  const mat = propMaterial(), r = rng(5);
  const mesh = (g, m = mat, cast = true, p = scene) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const b = new Build();

  // deck: planks with a notch for the hopper
  const y = POS.platform.y; let i = 0;
  for (let x = 5.8; x < 11; x += .5, i++) {
    const z0 = x < 6.9 ? 1.7 : x > 10.5 ? 3.0 : DECK.z0, z1 = DECK.z1 + r(-.12, .12), s = [WOOD, WOOD2, { c: '#b87444', r: .85 }][i % 3];
    b.box(.45, .16, z1 - z0, s, x, y + r(-.015, .015), (z0 + z1) / 2, [0, r(-.012, .012), 0], .04);
    b.cyl(.035, .035, .03, 6, DK, x, y + .09, z1 - .25); b.cyl(.035, .035, .03, 6, DK, x, y + .09, z0 + .25);
  }
  for (const z of [5.35, 7]) b.box(5.5, .2, .22, WOODD, 8.3, y - .18, z, null, .04); b.box(.22, .2, 5.5, WOODD, 5.85, y - .18, 4.55, null, .04); b.box(.22, .2, 4.3, WOODD, 10.75, y - .18, 5.2, null, .04); b.box(1.4, .2, .22, WOODD, 6.3, y - .18, 1.95, null, .04);
  for (const x of [5.85, 8.3, 10.75]) for (const z of [x < 6 ? 1.95 : 3.2, 7.05]) { if (x === 8.3 && z < 4) continue; b.beam([x, -1.6, z], [x, y - .1, z], .15, WOODD, 7); b.torus(.17, .045, ST, x, .75, z, [Math.PI / 2, 0, 0], 5, 10); }
  b.bar([5.85, .1, 7.05], [8.3, 1.3, 7.05], .1, .1, WOODD); b.bar([10.75, .1, 7.05], [8.3, 1.3, 7.05], .1, .1, WOODD);
  // rails
  const post = (x, z, h = .95) => { b.cyl(.075, .09, h, 7, YD, x, y + h / 2, z); b.sph(.105, Y, x, y + h, z, null, 8, 6); };
  for (const x of [5.7, 7.4, 9.2, 10.95]) post(x, 7.2); post(10.95, 4.2); post(10.95, 5.7); post(5.7, 1.8); post(5.7, 3.2); post(5.7, 4.65); post(5.7, 6.1);
  const rope = (a, c, sag = .16) => { let p = a; for (let k = 1; k <= 5; k++) { const t = k / 5, q = [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], c[2], t)]; b.beam(p, q, .035, { c: '#e6c18a', r: .9 }, 5); p = q; } };
  for (const [a, c] of [[[5.7, 7.2], [7.4, 7.2]], [[7.4, 7.2], [9.2, 7.2]], [[9.2, 7.2], [10.95, 7.2]], [[10.95, 4.2], [10.95, 5.7]], [[10.95, 5.7], [10.95, 7.2]], [[5.7, 6.1], [5.7, 7.2]], [[5.7, 4.65], [5.7, 6.1]], [[5.7, 3.2], [5.7, 4.65]]]) for (const h of [.86, .46]) rope([a[0], y + h, a[1]], [c[0], y + h, c[1]], .1);
  // lanterns
  for (const [x, z] of [[5.7, 7.2], [10.95, 7.2], [5.7, 1.8]]) { b.cyl(.03, .03, .5, 5, DK, x, y + 1.15, z); b.cyl(.13, .13, .24, 8, glow('#ffb84a', 3.2), x, y + 1.42, z); b.cyl(.04, .19, .13, 8, DK, x, y + 1.6, z); b.cyl(.17, .17, .05, 8, DK, x, y + 1.28, z); }
  // crate of dynamite, barrel, gems, shovel
  b.at(10.3, y + .08, 6.6, .3).box(.8, .5, .6, WOOD, 0, .25, 0, null, .04); for (const s of [-.2, .2]) b.box(.84, .09, .64, WOODD, 0, .25 + s, 0, null, .02);
  for (let k = 0; k < 5; k++) { b.cyl(.06, .06, .5, 7, RED, -.25 + k * .125, .6, r(-.12, .12), [r(-.2, .2), 0, r(-.25, .25)]); } b.end();
  b.at(6.2, y + .08, 4.25).cyl(.3, .27, .7, 10, WOOD2, 0, .35, 0); for (const h of [.12, .58]) b.torus(.305, .03, IR, 0, h, 0, [Math.PI / 2, 0, 0], 4, 12); b.cyl(.25, .25, .04, 10, WOODD, 0, .7, 0); b.end();
  // gangway of floating planks
  { const n = 6; for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(GW[0][0], GW[1][0], t), z = lerp(GW[0][1], GW[1][1], t), h = lerp(DECK.y - .1, .5, t); b.box(.4, .11, 1.15 + r(-.08, .08), k % 2 ? WOOD : WOOD2, x, h - .06, z, [0, GY, 0], .03); }
    for (const s of [-.48, .48]) { const ox = Math.sin(GY) * s, oz = Math.cos(GY) * s; b.beam([GW[0][0] + ox, 1.42, GW[0][1] + oz], [GW[1][0] + ox, .36, GW[1][1] + oz], .05, WOODD, 5); } for (const z of [-.5, .5]) b.beam([4, -1.2, 2.18 + z], [4, .8, 2.18 + z], .09, WOODD, 6); }

  // hopper: readable striped funnel with a steel throat
  b.at(HP.x, 0, HP.z);
  const R = 1.72, prof = [[R, 2.5], [R, 2.2], [1.45, 1.95], [.62, 1.2], [.58, .85], [.5, .85], [.52, 1.2], [1.36, 2.0], [R - .12, 2.3], [R - .12, 2.5]].map((p) => new T.Vector2(...p));
  b.geo(new T.LatheGeometry(prof.slice(1, 5), 28), { ...IR, c: '#717ca0' }); b.geo(new T.LatheGeometry(prof.slice(5, 9), 28), { c: '#4a3a5c', g: '#120a18', r: .7, m: .2 });
  for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * Math.PI * 2, s = k % 2 ? Y : { c: '#241a30', r: .5 }; b.geo(new T.TorusGeometry(R - .04, .15, 7, 3, Math.PI / 12 + .004), s, 0, 2.44, 0, [Math.PI / 2, 0, 0], null); const g = b.parts[b.parts.length - 1]; g.applyMatrix4(new T.Matrix4().makeTranslation(-HP.x, 0, -HP.z)).applyMatrix4(new T.Matrix4().makeRotationY(a)).applyMatrix4(new T.Matrix4().makeTranslation(HP.x, 0, HP.z)); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .5; b.bar([Math.cos(a) * 1.8, -1.5, Math.sin(a) * 1.8], [Math.cos(a) * 1.68, 2.1, Math.sin(a) * 1.68], .2, .2, DK); b.beam([Math.cos(a) * 1.73, .6, Math.sin(a) * 1.73], [Math.cos(a + Math.PI / 2) * 1.73, .6, Math.sin(a + Math.PI / 2) * 1.73], .06, IR, 5); }
  b.end();

  // belt frame
  const A = new T.Vector3(...B0), Bv = new T.Vector3(...B1), len = A.distanceTo(Bv), yaw = Math.atan2(Bv.x - A.x, Bv.z - A.z), pitch = Math.asin((Bv.y - A.y) / len);
  const beltAt = (bb) => bb.at((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2, yaw, 1, -pitch);
  beltAt(b); for (const s of [-.68, .68]) { b.box(.13, .42, len + .3, Y, s, .06, 0, null, .04); for (let k = 0; k < 9; k++) b.cyl(.07, .07, .05, 8, DK, s * 1.12, .02, -len / 2 + .4 + k * (len - .8) / 8, [0, 0, Math.PI / 2]); }
  b.box(1.2, .1, len, DK, 0, -.24, 0, null, .02); for (const z of [-len / 2, len / 2]) b.cyl(.2, .2, 1.25, 12, IR, 0, -.06, z, [0, 0, Math.PI / 2]); b.end();
  for (const t of [.42, .8]) { const px = lerp(A.x, Bv.x, t), py = lerp(A.y, Bv.y, t), pz = lerp(A.z, Bv.z, t), g = terrain.heightAt(px, pz), ox = Math.cos(yaw) * .62, oz = -Math.sin(yaw) * .62; for (const s of [-1, 1]) b.beam([px + ox * s * 1.35, g - .3, pz + oz * s * 1.35], [px + ox * s, py - .15, pz + oz * s], .1, DK, 6); b.beam([px + ox * 1.2, lerp(g, py, .3), pz + oz * 1.2], [px - ox * 1.1, lerp(g, py, .75), pz - oz * 1.1], .05, IR, 5); }

  // crane base: footing, bolts, power cabinet
  const mx = POS.mast.x, mz = POS.mast.z, my = terrain.heightAt(mx, mz);
  b.at(mx, my, mz); b.box(3, .55, 3, { c: '#6b6078', g: '#3a3048', r: .9 }, 0, .1, 0, null, .12); b.box(2.1, .35, 2.1, DK, 0, .5, 0, null, .08);
  for (let k = 0; k < 8; k++) b.box(.38, .36, .05, k % 2 ? Y : { c: '#231a2e', r: .6 }, -1.33 + k * .38, .12, 1.5, null, 0);
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(.13, .13, .16, 6, ST, s * .85, .74, t * .85); b.end();
  // spare rails, tool boxes and gold stacks by the refinery
  b.at(12.9, terrain.heightAt(12.9, 1.9) + .02, 1.9, -.5); for (let a = 0; a < 3; a++) for (let c = 0; c < 3 - a; c++) b.geo(ingot(), GOLD, -.5 + c * .52 + a * .26, .13 + a * .24, 0); b.end();
  b.at(17.1, terrain.heightAt(17.1, 1.4), 1.4, .4); b.cyl(.55, .55, 1.15, 14, { ...TEAL }, 0, .4, 0); b.sph(.55, TEAL, 0, .97, 0, [1, .45, 1], 14, 8); for (const h of [.15, .75]) b.torus(.56, .05, Y, 0, h, 0, [Math.PI / 2, 0, 0], 5, 16); b.end();
  mesh(b.build());

  // moving belt surface
  const uBelt = { value: 0 }; beltAt(b); b.box(1.16, .07, len, { c: '#3a2f48', r: .8 }, 0, -.02, 0, null, 0); b.end();
  mesh(b.build(), propMaterial({ key: 'belt', uniforms: { uBelt }, fp: 'uniform float uBelt;', fc: `float bz=dot(vLoc-vec3(${((A.x + Bv.x) / 2).toFixed(3)},${((A.y + Bv.y) / 2).toFixed(3)},${((A.z + Bv.z) / 2).toFixed(3)}),vec3(${((Bv.x - A.x) / len).toFixed(4)},${((Bv.y - A.y) / len).toFixed(4)},${((Bv.z - A.z) / len).toFixed(4)}));float bs=abs(fract((bz-uBelt)*1.6)-.5);diffuseColor.rgb*=mix(1.9,.75,smoothstep(.06,.1,bs));` }), false);
  const GN = 54, gemG = new T.DodecahedronGeometry(.17), gems = new T.InstancedMesh(gemG, litMaterial(new T.MeshStandardMaterial({ roughness: .22, metalness: .45, flatShading: true }), { key: 'bgem', gain: .6, fe: 'totalEmissiveRadiance+=diffuseColor.rgb*.28;' }), GN);
  gems.castShadow = false; gems.receiveShadow = true; gems.frustumCulled = false; gems.position.set((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); gems.rotation.set(-pitch, yaw, 0, 'YXZ'); scene.add(gems);
  const gt = [], gr = [], gs = [], o = new T.Object3D(), cc = new T.Color();
  for (let k = 0; k < GN; k++) { gt.push((k + r(.7)) / GN); gr.push((k * .618034) % 1); gs.push(r(.75, 1.35)); o.position.set(r(-.4, .4), .1 + r(.14), 0); o.rotation.set(r(6), r(6), r(6)); o.scale.setScalar(gs[k]); o.updateMatrix(); gems.setMatrixAt(k, o.matrix); gems.setColorAt(k, cc.set('#fff')); }
  gems.instanceMatrix.setUsage(T.DynamicDrawUsage); const base = gems.instanceMatrix.array.slice();

  // refinery
  const rf = new T.Group(); rf.position.set(POS.refinery.x, terrain.heightAt(15, -1.7) + .05, POS.refinery.z); rf.rotation.y = -.3; scene.add(rf);
  const uCo = coatUniforms(); let coat = 0;
  const uFl = { value: 0 }, plantMat = propMaterial({ key: 'plant', uniforms: { uFl, ...uCo }, fc: coatC(1), fp: 'uniform float uFl;' + COAT_P, fe: COAT_E + `if(vMat.w>2.5&&vMat.w<3.5)em*=.4+1.5*pow(.5+.5*sin((vLoc.x+vLoc.y-vLoc.z)*5.-uTime*6.),3.);
if(vMat.w>3.5){float pf=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=vColor*(.3+.95*pf*pf)+vec3(1.)*pf*pf*pf*pf*.8;}if(uFl>.003){totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.9,1.6,1.05),uFl);diffuseColor.rgb*=1.-uFl;}` });
  const plants = [], jobs = [], make = (n, ms) => { if (plants[n]) return plants[n]; const J = jobs[n] || (jobs[n] = { b: new Build(), it: null }), t = performance.now(); J.it = J.it || plant(J.b, n); do { if (J.it.next().done) { const g = J.b.build(); jobs[n] = null; return (plants[n] = g); } } while (performance.now() - t < ms); return null; };
  const rfMesh = mesh(make(0, Infinity), plantMat, true, rf);
  // the crystal that floats over the roof of the last two levels
  { const CR = { c: '#8af4ff', g: '#3a8aff', r: .08, id: 4, flat: 1 }, GL = { ...GOLD, c: '#ffd860', e: .15 }; b.geo(shard(.62, 1.7, 6, .5), CR, 0, 0, 0); b.geo(shard(.62, 1.1, 6, .6), CR, 0, 0, 0, [Math.PI, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .4; b.geo(shard(.2, .8, 5, .5), { ...CR, c: '#e08aff', g: '#8a3aff' }, Math.cos(a) * .72, -.15, Math.sin(a) * .72, [Math.sin(a) * .3, 0, -Math.cos(a) * .3]); }
    b.torus(1.25, .07, GL, 0, .25, 0, [1.25, 0, 0], 6, 32); b.torus(1.5, .05, GL, 0, .25, 0, [1.9, .9, 0], 6, 36); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.geo(new T.OctahedronGeometry(.13), { c: '#ffffff', e: 1.6, flat: 1 }, Math.cos(a) * 1.25, .25 - Math.sin(a) * 1.25 * Math.sin(1.25), Math.sin(a) * 1.25 * Math.cos(1.25)); } }
  const core = mesh(b.build(), plantMat, true, rf); core.position.set(.15, 5.6, -.1); core.visible = false;
  // spinning gear on the facade
  const teeth = 10; b.cyl(.52, .52, .16, 20, YD, 0, 0, 0, [Math.PI / 2, 0, 0]); for (let k = 0; k < teeth; k++) { const a = k / teeth * Math.PI * 2; b.box(.2, .22, .16, Y, Math.cos(a) * .58, Math.sin(a) * .58, 0, [0, 0, a - Math.PI / 2], .03); } b.cyl(.2, .2, .22, 12, IR, 0, 0, 0, [Math.PI / 2, 0, 0]); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.cyl(.09, .09, .18, 8, DK, Math.cos(a) * .34, Math.sin(a) * .34, 0, [Math.PI / 2, 0, 0]); }
  const gear = mesh(b.build(), mat, false, rf); gear.position.set(-.85, 3.78, 1.92); gear.scale.setScalar(.8); 

  // hopper ring light
  const uReady = { value: 0 }; b.torus(R - .02, .05, glow('#6dffd2', 1), 0, 2.63, 0, [Math.PI / 2, 0, 0], 6, 40); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + .5; }
  const ring = mesh(b.build(), propMaterial({ key: 'ring', uniforms: { uReady }, fp: 'uniform float uReady;', fe: 'em*=.35+uReady*(2.4+1.4*sin(uTime*7.));' }), false); ring.position.set(HP.x, 0, HP.z);

  // chimney smoke: opaque stylised puffs that swell and shrink
  const SN = 18, smoke = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), litMaterial(new T.MeshLambertMaterial({ color: '#fff', flatShading: true }), { key: 'smoke', gain: .5, fp: 'uniform vec3 uRockC,uRockB;', fc: 'diffuseColor.rgb=mix(uRockB,uRockC,.55)*1.25+.09;', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*.18;' }), SN);
  smoke.frustumCulled = false; smoke.castShadow = false; scene.add(smoke); smoke.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const tips = [0, 1, 2, 3, 4].map((n) => stacks(n).map(([x, z, h]) => new T.Vector3(x, 3.05 + h, z).applyAxisAngle(new T.Vector3(0, 1, 0), -.3).add(rf.position))); let tip = tips[0], sp = Array.from({ length: SN }, (_, k) => [k / SN * 2 % 1, r(-1, 1), r(.8, 1.2)]);

  let level = 0, ahead = 1, idle = 0, load = .35, loadS = .35, pulse = 0, vel = 0, spd = 1, ready = 0, readyS = 0, hop = 0; const pal = [cc.clone(), cc.clone(), cc.clone(), cc.clone()];
  return {
    // setLevel(0..4): more chimneys and a copper still, a golden roof, glowing pipes, a crystal reactor
    refinery: { pulse() { pulse = 1; vel = Math.min(vel + 5.5, 7); }, group: rf, LEVELS: 5, get level() { return level; }, setCoat(n, instant) { if (n === coat) return; coat = n; wear(uCo, n); if (!instant) { uFl.value = 1; pulse = 1; vel = 9; } }, prepare(n) { ahead = clamp(n | 0, 0, 4); return !!plants[ahead]; },
      setLevel(n, instant) { n = clamp(Math.round(+n || 0), 0, 4); if (n === level) return; level = n; ahead = Math.min(4, n + 1); idle = 0; rfMesh.geometry = make(n, Infinity); tip = tips[n]; core.visible = n > 2; core.scale.setScalar(n > 3 ? 1 : .62); core.position.y = n > 3 ? 5.75 : 5.1; if (!instant) { uFl.value = 1; pulse = 1; vel = 9; } } },
    belt: { setLoad(v) { load = clamp(v); } },
    hopper: { setReady(v) { ready = clamp(v); }, pulse() { hop = 1; } },
    setColors(list) { for (let k = 0; k < 4; k++) pal[k].set(list[k % list.length]); for (let k = 0; k < GN; k++) gems.setColorAt(k, pal[k % 9 === 4 ? 3 : k % 5 === 2 ? 2 : k % 3 === 1 ? 1 : 0]); gems.instanceColor.needsUpdate = true; },
    sq: 0,
    update(dt, t) {
      loadS += (load - loadS) * Math.min(1, dt * 3); spd += ((.35 + loadS * 1.25) - spd) * Math.min(1, dt * 3); const mv = spd * dt * 2.1; uBelt.value = (uBelt.value + mv) % 100;
      const m = gems.instanceMatrix.array; for (let k = 0; k < GN; k++) { let q = gt[k] + mv / len; if (q > 1) q -= 1; gt[k] = q; const on = gr[k] < loadS * 1.02 && loadS > .01 ? Math.min(1, q * 14, (1 - q) * 18) : 0, o1 = k * 16; for (let j = 0; j < 11; j++) m[o1 + j] = base[o1 + j] * on; m[o1 + 12] = base[o1 + 12]; m[o1 + 13] = base[o1 + 13]; m[o1 + 14] = (q - .5) * len; } gems.instanceMatrix.needsUpdate = true;
      if (!plants[ahead] && (idle += dt) > 3) make(ahead, .6); if (uFl.value > 0) uFl.value = Math.max(0, uFl.value - dt * 1.6); if (core.visible) { core.rotation.y += dt * (.7 + loadS + pulse * 5); core.position.y += Math.cos(t * 1.4) * dt * .12; }
      this.sq += vel * dt; vel += (-this.sq * 260 - vel * 13) * dt; const s = clamp(this.sq, -.12, .16); rf.scale.set(1 + s * .5, 1 - s, 1 + s * .5);
      pulse = Math.max(0, pulse - dt * 1.1); gear.rotation.z -= dt * (.6 + loadS * 2 + pulse * 6);
      readyS += (ready - readyS) * Math.min(1, dt * 8); hop = Math.max(0, hop - dt * 2.5); uReady.value = readyS + hop * 1.5;
      const sm = smoke.instanceMatrix.array, rate = .11 + pulse * .2; for (let k = 0; k < SN; k++) { const q = sp[k]; q[0] += dt * rate * q[2]; if (q[0] > 1) q[0] -= 1; const u = q[0], c = tip[k % tip.length], z = (k % tip.length === 1 ? .8 : 1) * (.2 + u * 1.0) * Math.min(1, (1 - u) * 2.6) * (1 + pulse * .3), o1 = k * 16; const ca = Math.cos(q[1] * 3 + t * .15), sa = Math.sin(q[1] * 3 + t * .15); sm[o1] = z * ca; sm[o1 + 2] = -z * sa; sm[o1 + 5] = z * .88; sm[o1 + 8] = z * sa; sm[o1 + 10] = z * ca; sm[o1 + 15] = 1; sm[o1 + 12] = c.x + u * u * 2.6 + q[1] * .4 * u; sm[o1 + 13] = c.y + u * 5.4; sm[o1 + 14] = c.z - u * 1.3 + q[1] * .3 * u; } smoke.instanceMatrix.needsUpdate = true;
    },
  };
}
// chimneys of the refinery: x, z, height, width
const stacks = (n) => [[.35, -.75, 3.3, .4], [1.35, -.6, 2.4, .34], [-.75, -.95, 3.95, .46], [-1.62, -.7, 2.9, .33]].slice(0, n > 1 ? 4 : n ? 3 : 2);
// the refinery at level n, built in steps
function* plant(b, n) {
  const r = rng(5), GL = { c: '#ffd650', g: '#f0980e', r: .22, m: .6, e: .1 }, W = [BRICK, BRICK, { c: '#c8483c', g: '#7a2434', r: .7 }, { c: '#5a4ab0', g: '#2a2060', r: .55, m: .1 }, { c: '#fff4e4', g: '#d8b89a', r: .5, m: .05 }][n], BR = [['#e0684a', '#a83c34'], ['#e0684a', '#a83c34'], ['#f07a50', '#a83440'], ['#7a68d8', '#40348c'], ['#ffffff', '#e8cfae']][n];
  const RF = n > 1 ? GL : TEAL, RB = n > 1 ? { c: '#fff0a0', g: '#ffc02a', r: .2, m: .55, e: .12 } : { c: '#5ff2de', g: '#22b8a8', r: .35, m: .1 }, FI = ['#ff7a18', '#ff7a18', '#ff8a1c', '#ff4ad8', '#3ad8ff'][n], WI = ['#ffc04a', '#ffc04a', '#ffd86a', '#ff9af0', '#9af0ff'][n];
  b.box(4.5, .5, 4, { c: '#6b6078', g: '#3a3048', r: .9 }, 0, .1, 0, null, .12); b.box(3.7, 2.7, 3.1, W, 0, 1.65, 0, null, .08);
  for (let k = 0; k < 34; k++) { const f = k % 2, px = r(-1.6, 1.6), py = r(.55, 2.85); f ? b.box(.36, .15, .06, { c: k % 3 ? BR[0] : BR[1], r: .8 }, px, py, 1.56, null, .02) : b.box(.06, .15, .36, { c: k % 3 ? BR[0] : BR[1], r: .8 }, -1.86, py, px * .85, null, .02); }
  for (const x of [-1.85, 1.85]) for (const z of [-1.55, 1.55]) b.box(.26 + n * .02, 2.8, .26 + n * .02, n > 1 ? GL : IR, x, 1.65, z, null, .05);
  // gabled teal roof with ribs
  for (const s of [-1, 1]) { b.box(4.5, .16, 2.25, RF, 0, 3.52, s * .95, [s * .5, 0, 0], .05); for (let k = 0; k < 8; k++) b.box(.1, .1, 2.27, RB, -2.05 + k * .585, 3.62, s * .97, [s * .5, 0, 0], .03); }
  b.box(4.6, .2, .34, YD, 0, 4.08, 0, null, .06);
  { const f = new T.Shape(); f.moveTo(-1.55, 0); f.lineTo(1.55, 0); f.lineTo(0, 1); f.closePath(); b.geo(new T.ExtrudeGeometry(f, { depth: 3.64, bevelEnabled: false }).rotateY(Math.PI / 2), { ...W, flat: 1 }, -1.82, 2.98, 0); }
  yield; b.box(1.35, 1.25, 1.3, W, -.85, 3.7, 1.15, null, .06); for (const q of [-1, 1]) b.box(.95, .13, 1.6, RF, -.85 + q * .38, 4.5, 1.2, [0, 0, -q * .5], .04); b.box(.16, .16, 1.65, YD, -.85, 4.73, 1.2, null, .04); b.cyl(.56, .56, .06, 20, DK, -.85, 3.78, 1.82, [Math.PI / 2, 0, 0]);
  // furnace mouth, windows, door light
  b.cyl(.78, .78, .22, 20, DK, -.95, 1.55, 1.56, [Math.PI / 2, 0, 0]); b.torus(.72, .12, Y, -.95, 1.55, 1.68, [0, 0, 0], 7, 24); b.cyl(.62, .62, .05, 20, glow(FI, 3), -.95, 1.55, 1.68, [Math.PI / 2, 0, 0]); for (const s of [-.24, .02, .28]) b.box(.09, 1.2, .08, DK, -.95 + s, 1.55, 1.75, null, .02); b.box(1.2, .09, .08, DK, -.95, 1.55, 1.76, null, .02);
  for (const x of [.42, 1.2]) { b.box(.62, .8, .1, DK, x, 1.85, 1.56, null, .04); b.box(.48, .66, .08, glow(WI, 2.1), x, 1.85, 1.59, null, .02); b.box(.05, .66, .05, DK, x, 1.85, 1.65, null, 0); b.box(.48, .05, .05, DK, x, 1.85, 1.65, null, 0); b.box(.74, .1, .2, WOODD, x, 1.4, 1.62, null, .02); }
  b.box(1.5, .1, .5, RF, .81, 2.42, 1.74, [.35, 0, 0], .03);
  // side: intake for the belt
  b.box(.6, .22, 1.9, DK, -1.95, 3.05, .95, [0, 0, .2], .05); b.box(.1, 1.0, 1.35, glow('#ff8a2a', 1.8), -1.9, 2.35, .95, null, .03); for (const z of [.2, 1.7]) b.box(.35, 1.25, .16, Y, -1.98, 2.35, z, null, .04);
  // chimneys
  yield; for (const [x, z, h, w] of stacks(n)) { b.cyl(w * .84, w * 1.12, h, 14, W, x, 3 + h / 2, z); for (const t of [.35, .62]) b.cyl(w * 1.06, w * 1.1, .16, 14, n > 1 ? GL : IR, x, 3 + h * t, z); b.cyl(w * 1.16, w * .95, .3, 14, n > 1 ? GL : Y, x, 3 + h, z); b.cyl(w * .75, w * .75, .06, 12, glow(n > 2 ? FI : '#ff6a1c', 1.6), x, 3 + h + .14, z); if (n > 2) b.torus(w * 1.1, .05, { c: FI, e: 2.4 }, x, 3 + h * .82, z, [Math.PI / 2, 0, 0], 5, 16); }
  yield;
  // pipes, valve, gauge, sign
  const PIPE = { c: '#e59a62', g: '#b8623a', r: .3, m: .55 }; b.beam([2.1, .5, .9], [2.1, 2.9, .9], .13, PIPE, 9); b.sph(.17, PIPE, 2.1, 2.9, .9, null, 9, 7); b.beam([2.1, 2.9, .9], [2.1, 2.9, -.9], .13, PIPE, 9); b.sph(.17, PIPE, 2.1, 2.9, -.9, null, 9, 7); b.beam([2.1, 2.9, -.9], [2.1, .5, -.9], .13, PIPE, 9); b.torus(.24, .05, RED, 2.3, 1.7, .9, [0, Math.PI / 2, 0], 6, 14); b.beam([2.1, 1.7, .9], [2.34, 1.7, .9], .05, ST, 6);
  yield;
  // 1: a copper still with a gauge, skylights, a heavier chimney
  if (n > 0) {
    const CU = n > 1 ? GL : { c: '#ff9a5a', g: '#b8502a', r: .28, m: .5 }; b.cyl(.66, .7, 1.9, 16, CU, 2.95, 1.2, .75); b.sph(.66, CU, 2.95, 2.15, .75, [1, .7, 1], 16, 9); for (const y of [.45, 1.2, 1.95]) b.torus(.69, .055, n > 1 ? { c: '#fff2c0', r: .25, m: .5 } : YD, 2.95, y, .75, [Math.PI / 2, 0, 0], 6, 20); b.cyl(.25, .25, .08, 16, WHITE, 2.95, 1.6, 1.43, [Math.PI / 2, 0, 0]); b.torus(.26, .045, DK, 2.95, 1.6, 1.45, null, 5, 16); b.box(.04, .2, .03, RED, 2.99, 1.66, 1.49, [0, 0, -.6], 0);
    b.box(.34, .8, .06, { c: WI, e: 1.8, id: n > 2 ? 3 : 0 }, 2.95, .85, 1.42, null, .02); b.torus(.3, .11, CU, 2.65, 2.68, .75, [0, 0, 0], 8, 12, Math.PI / 2); b.beam([2.95, 2.4, .75], [2.95, 2.72, .75], .11, CU, 8); b.beam([2.65, 2.98, .75], [1.7, 3.0, .75], .11, CU, 8);
    for (const x of [.55, 1.35]) { b.box(.6, .12, .7, DK, x, 3.72, .98, [.5, 0, 0], .03); b.box(.46, .14, .54, glow(WI, 1.7), x, 3.75, .99, [.5, 0, 0], .02); }
    for (const x of [-2.15, 2.15]) { b.cyl(.04, .05, 1.0, 6, DK, x, 4.45, 0); b.sph(.1, n > 1 ? GL : Y, x, 5, 0, null, 8, 6); b.box(.52, .32, .03, n > 1 ? { c: '#b83aff', g: '#6a1ac8', r: .6 } : RED, x + .28, 4.78, 0, [0, .15, .06], .01); }
  } yield;
  // 2: gold: a crown on the ridge, a second still, jewels on the furnace
  if (n > 1) {
    b.cyl(.5, .54, 2.7, 16, GL, 2.95, 1.6, -.85); b.geo(new T.ConeGeometry(.58, .8, 16), GL, 2.95, 3.35, -.85); b.sph(.13, { c: '#ff3a5a', e: 1.2 }, 2.95, 3.85, -.85, null, 8, 6); for (const y of [.7, 1.6, 2.5]) b.torus(.53, .05, { c: '#fff2c0', r: .25, m: .5 }, 2.95, y, -.85, [Math.PI / 2, 0, 0], 5, 18);
    for (let k = 0; k < 9; k++) b.geo(leaf(.13, k % 2 ? .34 : .52, .06, 0), GL, -2 + k * .5, 4.12, 0); for (let k = 0; k < 8; k++) { const a = k * .785; b.geo(new T.OctahedronGeometry(.1), { c: ['#ff2a4a', '#2a8aff', '#2af09a'][k % 3], e: .9, flat: 1 }, -.95 + Math.cos(a) * .73, 1.55 + Math.sin(a) * .73, 1.8); }
    b.box(3.9, .18, .2, GL, 0, 2.92, 1.56, null, .04); b.box(3.9, .14, .2, GL, 0, .5, 1.56, null, .04);
  } yield;
  // 3: light runs through glass pipes, crystals grow at the feet
  if (n > 2) {
    const FL = { c: FI, e: 2.3, id: 3 }, P = (l, r = .075) => { for (let k = 1; k < l.length; k++) { b.beam(l[k - 1], l[k], r, FL, 7); b.sph(r * 1.7, GL, ...l[k], null, 8, 6); } };
    P([[-1.75, .55, 1.72], [-1.75, 2.75, 1.72], [1.68, 2.75, 1.72], [1.68, .55, 1.72]]); P([[2.95, 2.6, .75], [2.95, 3.3, .3], [2.2, 4.1, 0], [.2, 4.35, 0]]); P([[2.95, 3.7, -.85], [2.2, 4.4, -.4], [.2, 4.6, 0]]); P([[-2.1, .3, 1.2], [-2.1, 3.2, -1.2], [-1.6, 4.1, 0], [.1, 4.4, 0]]);
    const CR = { c: '#8af4ff', g: '#3a6aff', r: .08, id: 4, flat: 1 }, CP = { ...CR, c: '#f08aff', g: '#8a2aff' }; for (const [x, z, h, q, c] of [[-2.1, 2.05, 1.1, .25, CR], [-2.45, 1.8, .75, .5, CP], [-1.75, 2.15, .6, -.3, CR], [2.0, 2.1, 1.25, -.2, CP], [2.35, 1.95, .8, -.5, CR], [1.7, 2.2, .6, .25, CR], [3.75, .2, 1.2, -.35, CR], [3.7, -.5, .8, -.5, CP]]) b.geo(shard(h * .2, h, 6, .4), c, x, .2, z, [0, 0, q]);
    b.geo(lathe([[.7, 4.55], [.86, 4.42], [.7, 4.1], [.5, 3.9]], 14), GL, .15, 0, -.1); b.geo(lathe([[.68, 4.55], [.001, 4.5]], 14, 0, 6.2832, null, true), glow(FI, 2), .15, 0, -.1);
  } yield;
  // 4: pylons and arches carry the reactor
  if (n > 3) {
    for (const [x, z] of [[-1.35, 1.2], [1.65, 1.2], [-1.35, -1.4], [1.65, -1.4]]) { b.geo(tube([[x, 3.3, z], [x * 1.15 + .02, 4.6, z * 1.1], [x * .9 + .1, 6.2, z * .8], [x * .5 + .1, 7.0, z * .45]], (t) => .13 * (1 - t * .55), 14, 7), GL); b.geo(new T.OctahedronGeometry(.17), { c: '#ffffff', e: 1.8, flat: 1 }, x * .47 + .1, 7.12, z * .42, null, [.8, 1.3, .8]); }
    for (const s of [-1, 1]) { b.cyl(.16, .24, 3.3, 8, W, s * 2.3, 1.7, 1.72); b.box(.5, .16, .5, GL, s * 2.3, 3.4, 1.72, null, .04); b.geo(shard(.2, .85, 6, .4), { c: '#8af4ff', g: '#3a6aff', r: .08, id: 4, flat: 1 }, s * 2.3, 3.5, 1.72); b.torus(.3, .03, { c: FI, e: 2.4 }, s * 2.3, 3.75, 1.72, [Math.PI / 2, 0, 0], 4, 16); }
  }
}
function ingot() { const g = new T.CylinderGeometry(.19, .29, .22, 4).rotateY(Math.PI / 4).toNonIndexed(); g.scale(1, 1, 1.9); g.computeVertexNormals(); return g; }

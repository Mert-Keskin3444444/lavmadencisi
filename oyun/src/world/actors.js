import * as T from 'three';
import { Build, damp, clamp } from './util.js';
import { propMaterial } from './lit.js';
import { DK, IR, RED, Y, ST } from './palette.js';
import { createSparks } from './bosses/light.js';
import { POS } from '../config.js';

// Bodies for what the layer rules bring in: spirits, falling ore, the roaming magnet, the hopper lid and rings drawn on the ground.
// They read the `view` object of events.js; anything that is not in play is invisible and costs nothing.
const RINGS = 14, SEG = 40, ROWS = 5, TRAIL = 9, LIGHTS = 96, TAU = Math.PI * 2;
export function createActors(scene) {
  // one material for all: id 1 = spirit cloth that waves and has a glowing edge, 2 = its face, 3 = lamp of the lid, 4 = tips of the magnet
  const uLamp = { value: new T.Color('#39ff8a') }, mat = propMaterial({ key: 'actor', uniforms: { uLamp },
    vp: 'uniform float uTime;', vm: '{float gw=(aMat.w>.5&&aMat.w<1.5)?smoothstep(.35,-1.35,position.y):0.,gt=(aMat.w>.5&&aMat.w<1.5)?smoothstep(.9,1.7,position.y):0.,ph=uTime*6.+modelMatrix[3][0]*2.;transformed.x+=sin(ph+position.y*3.2)*.2*gw+sin(ph*.8)*.22*gt;transformed.z+=cos(ph*.8+position.y*2.6)*.16*gw;}',
    fp: 'uniform vec3 uLamp;', fe: 'if(vMat.w>.5&&vMat.w<1.5){float gf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);totalEmissiveRadiance+=vec3(.3,.95,1.)*gf*1.5;}else if(vMat.w>2.5&&vMat.w<3.5)totalEmissiveRadiance+=uLamp*(1.6+.5*sin(uTime*7.));else if(vMat.w>3.5)em*=.75+.35*sin(uTime*9.+vLoc.x*3.);' }, {});
  const mesh = (g) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const b = new Build();

  // ---------- spirit: a flame in a sheet, with a face ----------
  { const W = { c: '#aef4ff', g: '#0f6ad0', e: .42, r: .45, id: 1 }, D = { c: '#1a0b3a', g: '#0a0520', r: .35, id: 2 }, P = [[.72, -1.25], [.62, -.85], [.57, -.4], [.64, .08], [.72, .45], [.68, .78], [.5, 1.08], [.28, 1.3], [.13, 1.5], [0, 1.72]];
    const g = new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), lo = clamp((-.3 - y) / .95), hi = clamp((y - .8) / .92); p.setXYZ(i, x * (1 + .1 * Math.cos(a * 5) * lo) + hi * hi * .62, y - hi * hi * .12 + Math.cos(a * 5 + .6) * .2 * lo * lo, z * (1 + .1 * Math.cos(a * 5) * lo) - hi * hi * .45); } g.computeVertexNormals(); b.geo(g, W);
    for (const s of [-1, 1]) { b.sph(.2, W, s * .76, .02, .3, [1, 1.35, .9], 10, 7); b.sph(.17, W, s * .86, .26, .44, null, 8, 6);
      b.at(s * .28, .48, .57, s * .36, 1.16, -.12, s * .2).sph(.2, D, 0, 0, 0, [.95, 1.4, .5], 12, 8).sph(.085, { c: '#7dfff0', e: 3.4, id: 2 }, 0, -.02, .07, [1, 1.25, .6], 8, 6).box(.42, .09, .1, D, s * -.01, .3, .05, [0, 0, s * -.42], .03).end(); b.sph(.1, { c: '#ff7ab8', e: .8, id: 2 }, s * .5, .18, .5, [1.1, .6, .4], 8, 5); }
    b.sph(.17, D, 0, .06, .62, [1.15, 1.25, .45], 12, 8).sph(.09, { c: '#ff5a8a', e: .9, id: 2 }, 0, -.02, .68, [1.1, .7, .4], 8, 5); }
  const ghostG = b.build(), ghosts = [0, 1, 2].map(() => mesh(ghostG));
  // ---------- falling ore: a geode of gold, meant to be caught ----------
  { const C = { c: '#fff0a0', g: '#ff9a1a', e: .95, r: .18, m: .25, flat: true }, H = { c: '#fffbe0', g: '#ffd23a', e: 1.7, r: .2, flat: true }; b.geo(new T.IcosahedronGeometry(.62, 0), { c: '#a8582a', g: '#5a2418', r: .6, flat: true }, 0, 0, 0); for (let k = 0; k < 11; k++) { const y = 1 - (k + .5) / 11 * 2, r = Math.sqrt(1 - y * y), a = k * 2.4, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)), g = new T.CylinderGeometry(.17, .22, .42, 6).translate(0, .6, 0), t = new T.ConeGeometry(.17, .3 + (k % 3) * .1, 6).translate(0, .96 + (k % 3) * .05, 0); b.geo(g.applyQuaternion(q), k % 3 ? C : H).geo(t.applyQuaternion(q), H); } }
  const dropG = b.build(), drops = [0, 1, 2].map(() => mesh(dropG));
  // ---------- roaming magnet with a face of its own ----------
  { const TIP = { c: '#eef4ff', g: '#a8b8d8', r: .22, m: .7 }, N = { c: '#8ff4ff', e: 2.2, id: 4 }, S = { c: '#ff8af0', e: 2.2, id: 4 }; b.torus(.95, .36, RED, 0, 0, 0, null, 12, 26, Math.PI).torus(.95, .09, { c: '#ffd0f6', e: 1.3, id: 4 }, 0, 0, .33, null, 6, 26, Math.PI).torus(.95, .385, DK, 0, 0, 0, [0, 0, Math.PI * .44], 12, 5, Math.PI * .12);
    for (const s of [-1, 1]) { b.cyl(.36, .36, .7, 14, s < 0 ? RED : { c: '#3a7aff', g: '#1a3ab8', r: .4 }, s * .95, -.34, 0).cyl(.38, .38, .12, 14, Y, s * .95, -.68, 0).cyl(.37, .37, .42, 14, TIP, s * .95, -.95, 0).cyl(.25, .3, .1, 14, s < 0 ? N : S, s * .95, -1.2, 0);
      b.sph(.19, { c: '#ffffff', e: .35, r: .3 }, s * .28, 1.02, .3, [1, 1.15, .6], 12, 8).sph(.09, { c: '#140a28', r: .3 }, s * .25, 1, .41, [1, 1.2, .5], 8, 6).box(.36, .08, .1, DK, s * .3, 1.27, .32, [0, 0, s * .32], .03); } }
  const pole = mesh(b.build());
  // ---------- lid of the hopper: hinge at the origin, plate towards +z ----------
  { b.cyl(1.66, 1.6, .14, 32, IR, 0, 0, 1.62).torus(1.6, .1, ST, 0, .05, 1.62, [Math.PI / 2, 0, 0], 8, 36); for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; b.box(.4, .07, .46, k % 2 ? DK : Y, Math.sin(a) * 1.24, .09, 1.62 + Math.cos(a) * 1.24, [0, a, 0], .02); } b.cyl(.92, .98, .12, 8, { c: '#7a86a8', g: '#4a5272', r: .36, m: .65, flat: true }, 0, .12, 1.62); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; b.cyl(.07, .07, .08, 6, ST, Math.cos(a) * .76, .2, 1.62 + Math.sin(a) * .76); }
    b.cyl(.34, .38, .16, 16, DK, 0, .22, 1.62).sph(.27, { c: '#101018', r: .25, id: 3 }, 0, .28, 1.62, [1, .6, 1], 14, 8); b.torus(.56, .07, RED, 0, .36, 1.62, [Math.PI / 2, 0, 0], 8, 22); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; b.box(.09, .08, .56, RED, Math.sin(a) * .3, .33, 1.62 + Math.cos(a) * .3, [0, a, 0], .03); }
    b.cyl(.17, .17, 1.3, 12, ST, 0, 0, 0, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) b.cyl(.24, .24, .26, 12, Y, s * .62, 0, 0, [0, 0, Math.PI / 2]).box(.2, .12, .9, DK, s * .42, .1, .42, null, .04); }
  const lid = mesh(b.build()); lid.position.set(POS.hopper.x, 2.72, POS.hopper.z - 1.66); let lidK = 0, lidV = 0; const OPEN = new T.Color('#39ff8a'), SHUT = new T.Color('#ff3a2a');

  // ---------- light around them: one draw ----------
  const sp = createSparks(LIGHTS), D = sp.data, past = new Float32Array(6 * TRAIL * 3), seen = new Uint8Array(6); scene.add(sp.mesh); let sn = 0, beat = 0, poleK = 1, duel = 0;
  const put = (x, y, z, s, c, a, kind = 0, rot = 0) => { if (sn >= LIGHTS) return; const o = sn++ * 12; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = s; D[o + 4] = c.r; D[o + 5] = c.g; D[o + 6] = c.b; D[o + 7] = a; D[o + 8] = kind; D[o + 9] = rot; D[o + 10] = 0; D[o + 11] = .1; };
  const CY = new T.Color('#4ff0ff'), GO = new T.Color('#ffc83a'), OR = new T.Color('#ff7a1a'), WH = new T.Color('#fff3c4'), PK = new T.Color('#ff7ae8');
  // where each one has been: k 0..2 spirits, 3..5 falling ore
  function trail(k, on, x, y, z, step) { const o = k * TRAIL * 3; if (!on) { seen[k] = 0; return o; } const far = Math.abs(past[o] - x) + Math.abs(past[o + 2] - z) > 3; if (!seen[k] || far) { seen[k] = 1; for (let i = 0; i < TRAIL; i++) { past[o + i * 3] = x; past[o + i * 3 + 1] = y; past[o + i * 3 + 2] = z; } } else if (step) past.copyWithin(o + 3, o, o + TRAIL * 3 - 3); past[o] = x; past[o + 1] = y; past[o + 2] = z; return o; }

  // ---------- rings that follow the ground: soft outside, turning dashes, a tinted floor ----------
  const NV = RINGS * SEG * ROWS, rp = new Float32Array(NV * 3), rc = new Float32Array(NV * 3), ix = []; for (let q = 0; q < RINGS; q++) for (const e of [0, 1, 3]) for (let k = 0; k < SEG; k++) { const o = (q * SEG + k) * ROWS + e, n = (q * SEG + (k + 1) % SEG) * ROWS + e; ix.push(o, o + 1, n, n, o + 1, n + 1); }
  const rg = new T.BufferGeometry(), pa = new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage), ca = new T.BufferAttribute(rc, 3).setUsage(T.DynamicDrawUsage); rg.setAttribute('position', pa); rg.setAttribute('color', ca); rg.setIndex(ix);
  const rings = new T.Mesh(rg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide, toneMapped: false, fog: false })); rings.frustumCulled = false; rings.visible = false; rings.renderOrder = 7; scene.add(rings);
  const SIN = new Float32Array(SEG), COS = new Float32Array(SEG); for (let k = 0; k < SEG; k++) { SIN[k] = Math.sin(k / SEG * TAU); COS[k] = Math.cos(k / SEG * TAU); }
  const col = new T.Color(); let view = null, ground = () => 0;
  function ring(m, n, t) {
    col.set(m.c); const p = m.k * (.78 + .22 * Math.sin(t * 5 + n)), g = t * (n & 1 ? -.5 : .5), cg = Math.cos(g), sg = Math.sin(g), out = m.r + .34, inn = Math.max(m.r * .35, m.r - 1.1);
    for (let k = 0; k < SEG; k++) {
      const c = COS[k] * cg - SIN[k] * sg, s = SIN[k] * cg + COS[k] * sg, o = (n * SEG + k) * ROWS * 3, d = k % 4 < 3 ? p : p * .22, y0 = ground(m.x + c * m.r, m.z + s * m.r) + .12, y1 = ground(m.x + c * inn, m.z + s * inn) + .12;
      for (let e = 0; e < ROWS; e++) { const r = e === 0 ? out : e === 1 ? m.r + .03 : e === 4 ? inn : m.r - .15, q = o + e * 3, f = e === 0 || e === 4 ? 0 : e === 3 ? p * .2 : d; rp[q] = m.x + c * r; rp[q + 1] = e === 4 ? y1 : y0; rp[q + 2] = m.z + s * r; rc[q] = col.r * f; rc[q + 1] = col.g * f; rc[q + 2] = col.b * f; }
    }
  }

  const all = [...ghosts, ...drops, pole, lid, rings, sp.mesh];
  return {
    attach(v, heightAt) { view = v; ground = heightAt; },
    warm(on) { for (const p of all) p.visible = on; if (on) { rg.setDrawRange(0, 6); sp.quad.instanceCount = 1; D[3] = .01; } },
    update(dt, t) {
      if (!view) return; sn = 0; beat += dt; const step = beat > .055; if (step) beat = 0;
      for (let k = 0; k < 3; k++) {
        const m = ghosts[k], g = view.ghosts[k], o0 = k * TRAIL * 3; m.visible = !!g; if (!g) { seen[k] = 0; continue; }
        const y = g.y + .3 + Math.sin(t * 3 + k) * .22, z = .62 + g.k * .72, vx = seen[k] ? g.x - past[o0 + 6] : 0, vz = seen[k] ? g.z - past[o0 + 8] : 0; m.position.set(g.x, y, g.z); m.rotation.set(clamp(vz * .5, -.35, .35) + Math.sin(t * 2.2 + k) * .07, clamp(vx * .7, -.8, .8) + Math.sin(t * 1.3 + k) * .22, clamp(-vx * .45, -.35, .35)); const q = 1 + Math.sin(t * 6 + k) * .05; m.scale.set(z / q, z * q, z / q);
        const o = trail(k, true, g.x, y, g.z, step); put(g.x, y + .2, g.z, 2.1 * z, CY, .1 + .14 * g.k); for (let i = 2; i < TRAIL; i++) { const f = i / TRAIL, w = Math.sin(t * 5 + i * 1.3 + k) * .16; put(past[o + i * 3] + w, past[o + i * 3 + 1] - .75 * z - f * .3, past[o + i * 3 + 2] - .1, (.52 - .4 * f) * z, CY, (.75 - .7 * f) * (.4 + .6 * g.k), i & 1 ? 2 : 0); }
      }
      for (let k = 0; k < 3; k++) {
        const m = drops[k], g = view.drops[k]; m.visible = !!g; if (!g) continue; const y = g.y + .6; m.position.set(g.x, y, g.z); m.rotation.set(t * 3, t * 4 + k, 0); m.scale.setScalar(1.06 + Math.sin(t * 14) * .04);
        put(g.x, y, g.z, 2.3, GO, .5); put(g.x, y, g.z, 2.7, WH, .7, 1, t * 2); for (let i = 0; i < 9; i++) { const f = i / 9, s = Math.sin(t * 23 + i * 2.1 + k) * .13 * i * .4, l = 1 + clamp(1 - (13 - g.y) / 3) * -.6; put(g.x + s, y + (.5 + i * .62) * l, g.z - .1, .95 * (1 - f) + .12, i < 2 ? WH : i < 5 ? GO : OR, .85 * (1 - f), i % 3 === 2 ? 2 : 0); }
      }
      // the magnet steps out of the picture while a guardian rises or falls
      duel = view.boss?.on ? duel + dt : 0; poleK = view.pole.on ? damp(poleK, duel > 0 && (duel < 2.3 || view.boss.dead) ? 0 : 1, 7, dt) : 1; pole.visible = view.pole.on && poleK > .02;
      if (pole.visible) {
        const x = view.pole.x, z = view.pole.z, gy = ground(x, z), y = gy + 3.05 + Math.sin(t * 2) * .18, a = Math.sin(t * .8) * .55, c = Math.cos(a) * 1.09, s = Math.sin(a) * -1.09; pole.position.set(x, y, z); pole.rotation.set(Math.sin(t * 1.7) * .08, a, Math.sin(t * 2.3) * .1); pole.scale.setScalar(1.15 * poleK);
        for (const e of [-1, 1]) { const px = x + c * e, pz = z + s * e, py = y - 1.45, cc = e < 0 ? CY : PK; put(px, py, pz, .95 * poleK, cc, .75 * poleK); for (let i = 0; i < 2; i++) { const f = (t * .8 + i * .5 + (e > 0 ? .25 : 0)) % 1; put(px, py - (1 - f) * .9, pz, 1.35 * (1 - f) + .2, cc, .7 * poleK * Math.sin(f * 3.14), 4); } } // field that pulls inwards
        for (let i = 0; i < 12; i++) { const f = (t * .75 + i / 12) % 1, g = i * 2.4 + t * .6, r = 2.4 * (1 - f) * (1 - f * .3), e = i & 1 ? 1 : -1; put(x + Math.cos(g) * r + c * e * f, gy + .3 + (y - 1.6 - gy) * f * f, z + Math.sin(g) * r + s * e * f, .2 * (1 - f * .5), i % 3 ? (e < 0 ? CY : PK) : GO, Math.min(1, f * 5), 5, t * 5 + i); }
      }
      lid.visible = view.lidOn; if (lid.visible) { const goal = view.lid, h = Math.min(dt, .033); lidV += ((goal - lidK) * 190 - lidV * 17) * h; lidK += lidV * h; if (lidK > 1) { lidK = 1; if (lidV > 0) lidV *= -.28; } lid.rotation.x = -(1 - lidK) * 1.75; uLamp.value.lerpColors(OPEN, SHUT, clamp(goal)); put(lid.position.x, lid.position.y + .45 + (1 - clamp(lidK)) * 1.4, lid.position.z + 1.62 * clamp(lidK), 1.25, uLamp.value, .5 + .2 * Math.sin(t * 7)); } else lidK = lidV = 0;
      let n = 0; for (const m of view.marks) if (m.on && n < RINGS) ring(m, n++, t);
      rings.visible = n > 0; if (n) { rg.setDrawRange(0, n * SEG * 18); pa.clearUpdateRanges(); ca.clearUpdateRanges(); pa.addUpdateRange(0, n * SEG * ROWS * 3); ca.addUpdateRange(0, n * SEG * ROWS * 3); pa.needsUpdate = ca.needsUpdate = true; }
      sp.quad.instanceCount = sn; sp.mesh.visible = sn > 0; if (sn) { sp.buf.clearUpdateRanges(); sp.buf.addUpdateRange(0, sn * 12); sp.buf.needsUpdate = true; }
    },
  };
}

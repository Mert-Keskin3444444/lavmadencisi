import * as T from 'three';
import { Build, damp } from './util.js';
import { propMaterial } from './lit.js';
import { DK, IR, RED, WHITE, Y } from './palette.js';
import { POS } from '../config.js';

// Bodies for what the layer rules bring in: spirits, falling ore, the roaming magnet, the hopper lid and rings drawn on the ground.
// They read the `view` object of events.js; anything that is not in play is invisible and costs nothing.
const RINGS = 14, SEG = 40;
export function createActors(scene) {
  const mat = propMaterial({}, {}), mesh = (g, parent = scene) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; parent.add(m); return m; };
  const b = new Build();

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

  const parts = () => [...ghosts, ...drops, pole, lid, rings];
  return {
    attach(v, heightAt) { view = v; ground = heightAt; },
    warm(on) { for (const p of parts()) p.visible = on; if (on) rg.setDrawRange(0, 6); },
    update(dt, t) {
      if (!view) return;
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

import * as T from 'three';
import { Build, damp } from './util.js';
import { propMaterial } from './lit.js';
import { DK, GOLD } from './palette.js';

// Treasure chest that surfaces on the mound: it rises, rocks a little, and shakes while the scoop digs at it.
export function createChest(scene) {
  const W = { c: '#b3602f', g: '#6e3318', r: .7 }, GL = { c: '#8dffc4', e: 2.2, r: .4 }, b = new Build();
  b.box(1.5, .72, 1, W, 0, .36, 0, null, .07); b.geo(new T.CylinderGeometry(.5, .5, 1.5, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), { ...W, c: '#c8743a' }, 0, .74, 0, null, [1, .86, 1]);
  b.box(1.54, .07, 1.04, GL, 0, .75, 0, null, 0);
  for (const x of [-.6, 0, .6]) { b.box(.17, .76, 1.07, GOLD, x, .37, 0, null, .03); b.geo(new T.TorusGeometry(.5, .06, 5, 12, Math.PI).rotateY(Math.PI / 2), GOLD, x, .76, 0, null, [1.35, .87, 1]); }
  b.box(.4, .42, .12, GOLD, 0, .7, .53, null, .05); b.cyl(.07, .07, .14, 8, DK, 0, .72, .56, [Math.PI / 2, 0, 0]); b.box(.05, .16, .14, DK, 0, .62, .56, null, 0);
  for (const s of [-1, 1]) b.torus(.15, .04, DK, s * .8, .45, 0, [0, Math.PI / 2, 0], 5, 10);
  const m = new T.Mesh(b.build(), propMaterial({}, {})); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m);
  let on = false, show = 0, shake = 0, x = 0, y = 0, z = 0;
  return {
    mesh: m,
    set(o) { if (o.on && (!on || Math.abs(o.x - x) + Math.abs(o.z - z) > .5)) show = 0; on = o.on; shake = o.shake; if (on) { x = o.x; y = o.y; z = o.z; } },
    update(dt, t) {
      show = damp(show, on ? 1 : 0, on ? 5 : 16, dt); m.visible = show > .02; if (!m.visible) return;
      const j = shake > 0 ? 1 : 0; m.position.set(x + Math.sin(t * 61) * .05 * j, y - .55 + show * .75 + Math.sin(t * 2.4) * .05, z); m.scale.setScalar(1.15 * (.4 + .6 * show));
      m.rotation.set(Math.sin(t * 47) * .06 * j, .35 + Math.sin(t * .9) * .25, Math.sin(t * 2.1) * .06 + Math.sin(t * 53) * .09 * j, 'YXZ');
    },
  };
}

import * as T from 'three';
import { POS } from '../config.js';
import { ss, clamp, lerp } from './util.js';
import { U } from './lit.js';

export function createRig(camera, post, lava) {
  const pos = new T.Vector3(...POS.camera.pos), look = new T.Vector3(...POS.camera.look), dir = new T.Vector3(), P = new T.Vector3(), L = new T.Vector3(), v = new T.Vector3(), D = new T.Vector3(POS.field.cx, 1.2, POS.field.cz + 3.4), DL = new T.Vector3(POS.field.cx, -3, POS.field.cz - .5);
  let fov = POS.camera.fov, trauma = 0, px = 0, py = 0, sx = 0, sy = 0, cine = null, tail = 0, allow = 1; const pts = [[-9.5, 0, 1.5], [-9.2, 0, 4], [10, 0, 1.5], [10.9, 1.6, 6], [10, 0, -3], [-9.5, 0, -3]].map((a) => new T.Vector3(...a));
  const api = {
    lavaBoost: 0, angerBoost: 0, dist: 37,
    aspect(a) {
      camera.aspect = a; const n = 1 - ss(.55, 1.75, a); fov = lerp(POS.camera.fov, 40, n); camera.fov = fov;
      const lk = v.set(lerp(1.5, .55, n), lerp(1.2, .2, n), lerp(.1, .2, n)); look.copy(lk);
      dir.set(...POS.camera.pos).sub(P.set(...POS.camera.look)); const base = dir.length(); dir.normalize(); dir.lerp(P.set(.05, .74, .67), n).normalize();
      let lo = base * .8, hi = 140; camera.updateProjectionMatrix();
      const fits = (d) => { camera.position.copy(look).addScaledVector(dir, d); camera.lookAt(look); camera.updateMatrixWorld(); for (const p of pts) { P.copy(p).project(camera); if (Math.abs(P.x) > .965 || Math.abs(P.y) > .97) return false; } return true; };
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
      const d = Math.max(n < .001 ? base : hi, hi); pos.copy(look).addScaledVector(dir, d); api.dist = d; camera.far = d + 95; camera.near = Math.max(.5, d * .02); camera.updateProjectionMatrix(); place(0);
    },
    pointer(x, y) { px = clamp(x, -1, 1); py = clamp(y, -1, 1); },
    shake(p) { trauma = Math.min(1.2, trauma + p); }, setShake(k) { allow = k; },
    descend(cb) { cine = { k: 0, t: 0, d: 2.2, cb, f: false }; }, finale(cb) { cine = { k: 1, t: 0, d: 3, cb, f: false }; },
    get busy() { return !!cine; },
    cam: { boss() {}, play(name, at, sec, done) { done?.(); }, punch() {}, get playing() { return null; } },
    update(dt, t, rumble) {
      sx += (px - sx) * Math.min(1, dt * 3); sy += (py - sy) * Math.min(1, dt * 3); trauma = Math.max(0, trauma - dt * 1.5);
      P.copy(pos); L.copy(look); const s = api.dist / 37; P.x += Math.sin(t * .13) * .45 * s + sx * .9 * s; P.y += Math.sin(t * .17 + 1) * .28 * s - sy * .5 * s; L.x += sx * .28; let f = fov, fl = 0, z = 0; api.lavaBoost = 0; api.angerBoost = 0; lava.col.visible = false;
      if (cine) {
        cine.t += dt; const k = cine.t / cine.d, F = post.flash.value;
        if (cine.k === 0) {
          const lb = U.uLavaB.value, la = U.uLavaA.value; F.set(lerp(lb.r, la.r, .35), lerp(lb.g, la.g, .35), lerp(lb.b, la.b, .35), 0);
          if (k < .5) { const e = k * 2, q = e * e * e, back = Math.sin(Math.min(1, e / .35) * Math.PI) * .06; P.lerp(D, q - back); L.lerp(DL, Math.min(1, q * 1.3)); f += 26 * q; z = q; fl = ss(.74, 1, e); trauma = Math.max(trauma, q * .75); api.angerBoost = q; }
          else {
            if (!cine.f) { cine.f = true; cine.cb && cine.cb(); }
            const e = (k - .5) * 2, q = 1 - Math.pow(1 - clamp(e), 3); P.y += (1 - q) * 17; P.z += (1 - q) * 3; L.y += (1 - q) * 7; f += 14 * (1 - q); z = (1 - q) * .7; fl = 1 - ss(0, .5, e); trauma = Math.max(trauma, (1 - q) * .5); api.angerBoost = 1 - ss(0, .7, e);
          }
          if (k >= 1) cine = null;
        } else {
          F.set(1, .96, .86, 0); const T0 = cine.t;
          if (T0 < 3) {
            const a = ss(0, 1.1, T0), up = ss(1.05, 2.7, T0), upE = up * up; trauma = Math.max(trauma, a * .55 + up * .5); api.angerBoost = a; api.lavaBoost = a * .8;
            P.lerp(v.set(2, 9, 22), a * .5 * (1 - up)); P.y += upE * 15; P.z += up * 5; L.lerp(v.set(POS.field.cx, 1.5, 0), a); L.y += upE * 24; f += a * -5 + up * 20; z = up * .8;
            lava.col.visible = T0 > .95; const g = ss(.95, 1.7, T0); lava.col.scale.set(1.2 + g * 2.6 + up * 1.4, .1 + g * 36, 1.2 + g * 2.6 + up * 1.4); fl = Math.pow(ss(1.9, 2.95, T0), 1.6); if (T0 > 1 && T0 < 1.12) fl = .55;
          } else { if (!cine.f) { cine.f = true; cine.cb && cine.cb(); } const e = ss(3, 4.3, T0); fl = 1 - e; P.y += (1 - e) * 12; z = (1 - e) * .5; if (T0 >= 4.3) cine = null; }
        }
        F.w = clamp(fl);
      } else post.flash.value.w = 0;
      post.zoom.value = z; const q = (trauma * trauma * .9 + rumble * .012) * allow, w = t * 31;
      P.x += Math.sin(w * 1.1) * q * s; P.y += Math.sin(w * 1.37 + 2) * q * s; camera.position.copy(P); camera.lookAt(L); camera.rotateZ(Math.sin(w * .9 + 1) * q * .02); if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
    },
  };
  const place = (t) => { api.update(0, t, 0); camera.updateMatrixWorld(); };
  return api;
}

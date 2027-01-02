import * as T from 'three';
import { POS } from '../config.js';
import { ss, clamp, lerp, rng } from './util.js';
import { U } from './lit.js';

const F = POS.field, H = POS.hopper, RAD = Math.PI / 180;
// one channel of a shot: [time, value, time, value…]. Smooth through every key, at rest at both ends, never overshoots a key.
const cv = (K, t) => {
  const n = K.length; if (t <= K[0]) return K[1]; if (t >= K[n - 2]) return K[n - 1]; let i = 0; while (t > K[i + 2]) i += 2;
  const a = K[i + 1], b = K[i + 3], h = K[i + 2] - K[i], d = (b - a) / h; let p = i ? (b - K[i - 1]) / (K[i + 2] - K[i - 2]) : 0, q = i + 4 < n ? (K[i + 5] - a) / (K[i + 4] - K[i]) : 0;
  const lim = 3 * Math.abs(d); p = p * d <= 0 ? 0 : clamp(p, -lim, lim); q = q * d <= 0 ? 0 : clamp(q, -lim, lim); t = (t - K[i]) / h; const u = t * t, w = u * t;
  return a * (2 * w - 3 * u + 1) + p * h * (w - 2 * u + t) + b * (3 * u - 2 * w) + q * h * (w - u);
};
const io = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

// Shots that circle a point. go: how far from the play camera to the shot, eye: the same for the look (it leads), az/el: degrees, wide/tall: half size of what must fit, roll in degrees, thud: moments with a jolt.
const ORBIT = {
  evolve: { d: 2.8, go: [0, 0, .09, -.035, .38, 1, .67, 1.05, .9, .06, 1, 0], eye: [0, 0, .29, 1, .7, 1, .9, .05, 1, 0], az: [0, 0, .1, 3, .36, -24, .69, 27, .92, 1, 1, 0], el: 9, wide: 3.3, tall: 3.6, fov: 42, up: .1, roll: [0, 0, .1, -.6, .36, -4.5, .73, 3, 1, 0], lens: [.15, 0, .4, 1, .67, 1, .86, 0], jolt: [.57, .3], hand: 1 },
  bossIn: { d: 2.6, go: [0, 0, .08, -.03, .32, 1, .69, 1.1, .9, .07, 1, 0], eye: [0, 0, .24, 1, .71, 1, .9, .05, 1, 0], az: [0, 0, .33, -8, .7, 4, 1, 0], el: -7, high: 15, side: 23, wide: 7.6, tall: 6.2, fov: 52, up: 4.7, roll: [0, 0, .3, 3.5, .74, -2, 1, 0], lens: [.2, 0, .4, .5, .7, .5, .9, 0], jolt: [.3, .55], hand: 1.6, rumble: .42 },
  bossDown: { d: 2.4, go: [0, 0, .3, .8, .68, .92, .9, .05, 1, 0], eye: [0, 0, .24, .9, .68, .9, .9, .05, 1, 0], az: [0, 0, .3, -12, .72, 13, 1, 0], el: 9, high: 24, side: 20, wide: 9.5, tall: 7.5, fov: 34, up: 3.2, roll: [0, 0, .12, -2.5, .7, 2, 1, 0], lens: [.2, 0, .4, .35, .7, .35, .9, 0], jolt: [.03, .8], hand: 1.2, rumble: .3 },
};
// (on the right side the camera stays higher, or the hat of the miner fills the picture)
// a later evolution is filmed from another side, height and distance every time; seed 0 is the classic shot
const turned = (K, k) => K.map((v, i) => (i & 1 ? v * k : v));
function born(seed) {
  const o = ORBIT.evolve; if (!seed) return o; const f = (k) => { const v = Math.sin(seed * k) * 43758.5453; return v - Math.floor(v); }, s = seed & 1 ? 1 : -1;
  return { ...o, az: turned(o.az, s > 0 ? lerp(.7, 1.55, f(12.9898)) : -lerp(.4, .8, f(12.9898))), roll: turned(o.roll, s * lerp(.5, 1.5, f(78.233))), el: lerp(s > 0 ? 3 : 17, 26, f(37.719)), wide: o.wide * lerp(1, 1.3, f(4.1414)), tall: o.tall * lerp(1, 1.25, f(4.1414)), fov: lerp(36, 54, f(93.989)) };
}
const ULT = { d: 1, back: [0, 0, .06, -.02, .3, .1, 1, 0], fov: [0, 0, .26, 5.5, 1, 0], roll: [0, 0, .24, 2.6, .6, -.7, 1, 0] };

// The throat of the volcano: a rough shaft with glowing cracks above the mine, a rim on top, embers racing up. One draw call, only there while the camera flies through it.
const PIT = { x: 0, z: 5, lo: 27, hi: 84 };
function throat(scene) {
  const r = rng(5113), NS = 26, pos = [], ex = [], ix = [], prof = [];
  for (let j = 0; j <= 20; j++) { const k = j / 20, y = lerp(PIT.lo, PIT.hi, k); prof.push([12.4 + (j % 2 ? 2.6 : -.4) + k * k * 5, y + (j % 2 ? 1.1 : 0), k, 2.4, j % 2 ? -.98 : 0]); }
  prof.unshift([22, PIT.lo - .5, 0, 1]); prof.push([20.5, PIT.hi + 3, 1.02, 2.2], [25, PIT.hi + 2, 1.05, 2.6], [32, PIT.hi - 6, 1.2, 4], [48, PIT.hi - 24, 1.5, 6], [80, PIT.hi - 62, 2.2, 8]);
  prof.forEach(([q, y, k, w, o = 0], j) => { for (let i = 0; i < NS; i++) { const a = (i + (j & 1) * .5) / NS * 6.2832, d = q + r(-w, w) * .62, h = y + r(-1, 1) * (j && k <= 1 ? .8 : .3); pos.push(PIT.x + Math.cos(a) * d, h, PIT.z + Math.sin(a) * d); ex.push(k, o, r()); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NS; i++) { const a = j * NS + i, b = j * NS + (i + 1) % NS, c = a + NS, d = b + NS; if (j & 1) ix.push(a, c, d, a, d, b); else ix.push(a, c, b, b, c, d); }
  for (let i = 0; i < 90; i++) { const a = r(6.2832), q = r(3.5, 11.5), l = r(1.2, 4.5), w = r(.025, .06), n = pos.length / 3, x = PIT.x + Math.cos(a) * q, z = PIT.z + Math.sin(a) * q, s = r(); for (const [u, v] of [[-w, 0], [w, 0], [0, l]]) { pos.push(x + Math.sin(a) * u, v, z - Math.cos(a) * u); ex.push(r(18, 46), 1, s); } ix.push(n, n + 1, n + 2); ex[n * 3] = ex[n * 3 + 3] = ex[n * 3 + 6]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('ex', new T.Float32BufferAttribute(ex, 3)); g.setIndex(ix);
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U }, vertexShader: `attribute vec3 ex;varying vec3 p,e;uniform float uTime;void main(){p=position;e=ex;if(ex.y>.5)p.y+=${(PIT.lo - 24).toFixed(1)}+mod(ex.z*100.+uTime*ex.x,92.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p,e;uniform sampler2D uNoise;uniform vec3 uRockA,uRockB,uRockC,uLavaA,uLavaB,uLavaLight,uFogA;uniform float uTime;
void main(){vec3 c;if(e.y>.5)c=mix(uLavaB,uLavaA,e.z)*3.2;else{vec3 n=normalize(cross(dFdx(p),dFdy(p)));vec3 v=cameraPosition-p;float D=length(v);n*=sign(dot(n,v));
 float a=atan(p.z-${PIT.z.toFixed(1)},p.x),k=e.x,out1=smoothstep(1.,1.08,k);vec4 t=texture2D(uNoise,vec2(a*.6366,p.y*.021)),q=mix(texture2D(uNoise,vec2(a*.9549,p.y*.03+.3)),texture2D(uNoise,p.xz*.017),step(1.03,k));
 c=mix(uRockB,uRockA,.25+.75*t.b)*(.7+.6*q.g);c=mix(c,uRockC,smoothstep(.6,.8,t.a)*.45);
 float up=exp(-max(k,0.)*2.3),lip=exp(-abs(k-1.)*9.),key=max(dot(n,vec3(-.62,.42,.66)),0.),ao=1.+min(e.y,0.)*.82;
 vec3 L=c*(uLavaLight*(up*(2.6-1.5*n.y)+lip*1.1)*(.25+1.1*key)+vec3(.55,.62,1.)*(.12+key*2.6)*(.22+.5*smoothstep(.1,1.05,k)))*ao;
 float ck=(1.-smoothstep(.0,.05+.05*up,q.r))*smoothstep(.42,.66,t.b+up*.25+lip*.12)*(1.-out1*.8);L+=mix(uLavaB,uLavaA,ck*.6)*ck*(.3+2.6*up+.8*lip)*(.7+.3*sin(uTime*3.+p.y*.7));
 c=mix(uFogA*.3,L,exp(-D*.006));}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene?.add(m); return m;
}

export function createRig(camera, post, lava) {
  const V3 = () => new T.Vector3(), play = { p: new T.Vector3(...POS.camera.pos), l: new T.Vector3(...POS.camera.look), f: POS.camera.fov }, duel = { p: V3(), l: V3(), f: POS.camera.fov }, pit = throat(lava.col.parent); pit.userData.soon = true; // the flight into the mine may begin the moment the game opens
 
  const P = V3(), L = V3(), v = V3(), w = V3(), at = V3(), A = V3(), rP = V3(), rL = V3(), vP = V3(), vL = V3(), oP = V3(), oL = V3(), tP = V3(), tL = V3(), aim = V3(), hill = new T.Vector3(F.cx, 1, F.cz);
  const box = (x, y, z, a, b, c, o) => { for (const i of [-1, 1]) for (const j of [0, 1]) for (const k of [-1, 1]) o.push(new T.Vector3(x + i * a, y + j * b, z + k * c)); return o; };
  const seen = [[-9.5, 0, 1.5], [-9.2, 0, 4], [10, 0, 1.5], [10.9, 1.6, 6], [10, 0, -3], [-9.5, 0, -3]].map((a) => new T.Vector3(...a)), foe = box(F.cx, 0, -7.8, 6.5, 9, .8, []); for (const [x, y, z] of [[-8.4, 0, F.cz], [4, 0, F.cz], [F.cx, 0, 6.8], [H.x + 1.9, H.y, H.z], [H.x, .8, 5.6]]) foe.push(new T.Vector3(x, y, z));
  let trauma = 0, allow = 1, calm = false, px = 0, py = 0, sx = 0, sy = 0, asp = 1.78, cine = null, shot = null, bossOn = 0, duelOn = false, stormOn = false, bk = 0, bv = 0, rf = 0, vf = 0, rr = 0, vr = 0, free = 0, oF = 0, tF = 0, tR = 0, oR = 0, hitK = 0, hitT = 1, age = 0, prev = 0, side = 1;

  // moves the camera back and sideways along a fixed direction until all points just fill the given window (in -1..1)
  function fit(o, dir, f, pts, x0, x1, y0, y1) {
    camera.fov = o.f = f; camera.near = .5; camera.far = 400; camera.updateProjectionMatrix(); o.l.set(.5, 2, 0); let d = 42; const th = Math.tan(f * RAD / 2);
    for (let n = 0; n < 40; n++) {
      camera.position.copy(o.l).addScaledVector(dir, d); camera.lookAt(o.l); camera.updateMatrixWorld(); let a = 9, b = -9, c = 9, e = -9; for (const p of pts) { v.copy(p).project(camera); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); e = Math.max(e, v.y); }
      const k = Math.max((b - a) / (x1 - x0), (e - c) / (y1 - y0)), m = camera.matrixWorld.elements, ox = ((a + b) / 2 - (x0 + x1) / 2 * k) * th * asp * d, oy = ((c + e) / 2 - (y0 + y1) / 2 * k) * th * d;
      o.l.x += (m[0] * ox + m[4] * oy) * .8; o.l.y += (m[1] * ox + m[5] * oy) * .8; o.l.z += (m[2] * ox + m[6] * oy) * .8; d *= 1 + (k - 1) * .8;
    }
    o.p.copy(o.l).addScaledVector(dir, d);
  }

  // whatever cuts in, the camera never jumps: the difference to the old path, and its speed, fade out
  const handOver = () => { free = 1; };
  const endShot = () => { const s = shot; if (!s) return; shot = null; const f = s.done; s.done = null; f?.(); };
  const cam = {
    boss(on) { duelOn = !!on; bossOn = duelOn ? 1 : stormOn ? .5 : 0; },
    storm(on) { stormOn = !!on; cam.boss(duelOn); }, // half way to that framing: while the tornado runs the scoop hangs so high that the panels would cover it
    play(name, p, sec, done, seed = 0) {
      const o = name === 'evolve' ? born(seed) : ORBIT[name] || (name === 'arrive' ? { d: 3.2 } : name === 'ult' ? ULT : null); if (!o || cine) { done?.(); return; }
      const old = shot; shot = null; if (old || free) handOver();
      at.set(Number.isFinite(p?.x) ? p.x : F.cx, Number.isFinite(p?.y) ? p.y : name === 'evolve' ? 4.7 : 0, Number.isFinite(p?.z) ? p.z : name[0] === 'b' ? -7.8 : F.cz); side = U.uScoop.value.x > at.x ? -1 : 1;
      shot = { name, o, src: p, t: 0, d: sec > .2 ? sec : o.d, done, jolt: false }; old?.done?.();
    },
    punch(k = 1) { if (calm || !(k > 0)) return; const live = hitT < .12 ? hitK : 0; if (k >= live) { hitK = Math.min(1.5, k); hitT = 0; } },
    setCalm(b) { calm = !!b; post.setCalm?.(calm); }, get playing() { return shot ? shot.name : null; }, get calm() { return calm; },
  };
  const start = (k, d, cb) => { const old = shot; shot = null; if (old || free) handOver(); cine = { k, t: 0, d, cb, f: false }; old?.done?.(); };

  // pose of a shot that circles a point, starting from the pose in P, L
  function orbit(o, u, f) {
    const c = calm ? .3 : 1, tf = Math.tan(o.fov * RAD / 2), need = Math.max(o.tall / tf, o.wide / (tf * Math.min(asp, 1.9))), slim = ss(17, 34, need), go = cv(o.go, u) * c, tall = asp < .8 ? 1.12 : 1;
    v.copy(P).sub(L); const r0 = v.length(), a0 = Math.atan2(v.x, v.z), e0 = Math.asin(clamp(v.y / r0, -1, 1)), e1 = lerp(o.el, o.high ?? o.el + 9, slim) * RAD;
    L.lerp(w.set(at.x, at.y + o.up, at.z), cv(o.eye, u) * c); const r = r0 * Math.pow(need / r0, go), a = a0 + cv(o.az, u) * RAD * c + (o.side ? (side * o.side * RAD - a0) * go : 0), e = lerp(e0, e1, go);
    P.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(r).add(L); oR = cv(o.roll, u) * RAD * c; if (post.focus) post.focus(calm ? 0 : cv(o.lens, u), P.distanceTo(L)); return lerp(f, o.fov * tall, go);
  }

  const api = {
    lavaBoost: 0, angerBoost: 0, dist: 37, cam, get inPit() { return pit.visible; },
    aspect(a, h) {
      camera.aspect = asp = a; const n = 1 - ss(.55, 1.75, a), f = lerp(POS.camera.fov, 40, n), pos = play.p, look = play.l, dir = v; camera.fov = play.f = f;
      look.set(lerp(1.5, .55, n), lerp(1.2, .2, n), lerp(.1, .2, n)); dir.set(...POS.camera.pos).sub(P.set(...POS.camera.look)); const base = dir.length(); dir.normalize(); dir.lerp(P.set(.05, .74, .67), n).normalize(); w.copy(dir);
      let lo = base * .8, hi = 140; camera.updateProjectionMatrix();
      const fits = (d) => { camera.position.copy(look).addScaledVector(w, d); camera.lookAt(look); camera.updateMatrixWorld(); for (const p of seen) { P.copy(p).project(camera); if (Math.abs(P.x) > .965 || Math.abs(P.y) > .97) return false; } return true; };
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
      const d = Math.max(n < .001 ? base : hi, hi); pos.copy(look).addScaledVector(w, d); api.dist = d;
      // the guardian: head below the panels on top, mound and funnel above the cards, whatever the screen
      h = h || globalThis.innerHeight || 768; const slim = a < .8, top = slim ? clamp(192 / h, 0, .3) : h < 520 ? .22 : .18, low = slim ? clamp(262 / h, 0, .4) : h < 520 ? .18 : .172;
      w.set(Math.sin(lerp(.13, .03, n)), Math.tan(lerp(35, 38, n) * RAD), 1).normalize(); fit(duel, w, lerp(POS.camera.fov, 42, n), foe, -.955, .955, -1 + low * 2, 1 - top * 2);
      camera.far = d + 95; camera.near = Math.max(.5, d * .02); camera.updateProjectionMatrix(); api.update(0, age, 0); camera.updateMatrixWorld();
    },
    pointer(x, y) { px = clamp(x, -1, 1); py = clamp(y, -1, 1); },
    shake(p) { trauma = Math.min(1.2, trauma + p); }, setShake(k) { allow = k; },
    descend(cb) { start(0, 2.2, cb); }, finale(cb, white) { start(1, 3, cb); cine.w = white; }, get eruptK() { return cine && cine.k === 1 && cine.t < 3 ? ss(.08, .95, cine.t) : 0; }, // how far the look of the eruption lies over the lava
    get busy() { return !!cine || !!shot && shot.name !== 'ult'; },
    update(dt, t, rumble) {
      age = t; sx += (px - sx) * Math.min(1, dt * 3); sy += (py - sy) * Math.min(1, dt * 3); trauma = Math.max(0, trauma - dt * 1.5);
      bv += ((bossOn - bk) * 30 - bv * 11) * dt; bk += bv * dt; if (Math.abs(bossOn - bk) < 4e-4 && Math.abs(bv) < 4e-3) { bk = bossOn; bv = 0; }
      P.lerpVectors(play.p, duel.p, bk); L.lerpVectors(play.l, duel.l, bk); const s = api.dist / 37; let f = lerp(play.f, duel.f, bk), fl = 0, z = 0, hand = 0, rum = rumble; oR = 0;
      P.x += Math.sin(t * .13) * .45 * s + sx * .9 * s; P.y += Math.sin(t * .17 + 1) * .28 * s - sy * .5 * s; L.x += sx * .28;
      api.lavaBoost = 0; api.angerBoost = 0; if (post.melt) post.melt.value = 0; lava.col.visible = false; pit.visible = false; post.focus?.(0); const C = post.flash.value;
      if (cine) {
        cine.t += dt; const u = cine.t, c = calm ? .3 : 1;
        if (cine.k === 0) { // down through the lava, out of the ceiling of the next layer
          const lb = U.uLavaB.value, la = U.uLavaA.value; C.set(lerp(lb.r, la.r, .35), lerp(lb.g, la.g, .35), lerp(lb.b, la.b, .35), 0); if (post.melt) post.melt.value = 1;
          if (u < 1.1) {
            const e = u / 1.1, back = Math.sin(clamp(e / .36) * Math.PI) * .07, q = Math.pow(clamp((e - .2) / .8), 2.1), k = (q - back) * c;
            P.lerp(v.set(F.cx + .6, 1.4, F.cz + 3), k); L.lerp(v.set(F.cx, 1.4 - 6 * q, F.cz + .3), Math.min(1, ss(.05, .75, e) * .9 + q * .1) * c); f += (30 * q - 4 * back / .07 * .6) * c; oR = (-.05 * back / .07 + .55 * q) * c; z = q * c; fl = ss(.74, .99, e); trauma = Math.max(trauma, q * .7 * c); api.angerBoost = ss(0, .8, e); api.lavaBoost = ss(.3, 1, e) * .7;
          } else {
            if (!cine.f) { cine.f = true; const cb = cine.cb; cine.cb = null; cb && cb(); }
            const e = clamp((u - 1.1) / 1.1), g = io(.1, .94, e), y = 62 * Math.pow(1 - clamp(e / .8), 2.7) + 15; v.set(lerp(-1, 2, e), y, lerp(8, 24, e)); w.set(F.cx, .6, F.cz);
            const m = calm ? 1 - (1 - g) * .25 : g; v.lerp(P, m); P.copy(v); w.lerp(L, calm ? 1 : io(.3, .96, e)); L.copy(w); pit.visible = !calm && e < .6; f += 26 * (1 - g) * c; oR = .5 * Math.pow(1 - clamp(e / .85), 2) * c; z = Math.pow(1 - clamp(e / .6), 2) * .9 * c; fl = 1 - ss(0, .42, e); hand = (1 - g) * 1.2; api.angerBoost = 1 - ss(0, .7, e); if (e > .7 && !cine.j) { cine.j = true; trauma = Math.max(trauma, .3 * c); }
            if (e >= 1) cine = null;
          }
        } else { // the mountain goes off: it takes the camera with it, up the throat and out into the light
          if (calm) C.set(.028, .007, .004, 0); else if (cine.w) C.set(cine.w.r, cine.w.g, cine.w.b, 0); else C.set(1, .96, .86, 0); // reduced motion: a dim ember fade, no white-out
          if (u < 3) {
            const a = io(0, 1.05, u), up = clamp((u - 1.02) / 1.98), rise = up * up * (1.9 - .9 * up); trauma = Math.max(trauma, (a * .5 + ss(1, 1.1, u) * .45 * (1 - up * .5)) * c); api.angerBoost = a; api.lavaBoost = a * .85;
            P.lerp(v.set(1.5, 6.2, 18.5), a * .72 * c); L.lerp(v.set(F.cx, 2.4, F.cz - 1), a * c); f -= a * 6 * c;
            if (up > 0) { const k = io(0, .34, up) * c; P.lerp(v.set(lerp(1.5, PIT.x + 2.5, up), 6.2 + rise * 118 * c, lerp(18.5, PIT.z + 7.5, ss(0, .3, up))), k); L.lerp(v.set(PIT.x - 1, lerp(2.4, 6.2 + rise * 118 * c - 40, ss(.05, .4, up)), PIT.z - 1), k); f += (24 * ss(0, .3, up) + 14 * up) * c; oR = (-.12 * ss(0, .12, up) + 1.1 * ss(.1, 1, up)) * c; z = ss(.05, .5, up) * .85 * c; pit.visible = !calm; }
            lava.col.visible = u > 1; const g = ss(1, 1.5, u); lava.col.scale.set(1.2 + g * 2.8 + up * 1.6, .1 + g * 24 + rise * 78, 1.2 + g * 2.8 + up * 1.6); hand = a * .8; rum += a * 4;
            fl = Math.pow(ss(2.2, 2.97, u), 1.5); if (!calm && u > 1.02 && u < 1.2) fl = .6 * (1 - (u - 1.02) / .18);
          } else { if (!cine.f) { cine.f = true; const cb = cine.cb; cine.cb = null; cb && cb(); } const e = clamp((u - 3) / 1.3), g = 1 - io(0, 1, e) * 1; fl = 1 - ss(0, .7, e); P.y += g * 26 * c; P.z -= g * 10 * c; L.y += g * 5 * c; f += 10 * g * c; z = g * .4 * c; oR = -.16 * g * c; hand = g; if (e >= 1) cine = null; }
        }
        C.w = clamp(fl);
      } else {
        C.w = 0;
        if (shot) {
          const o = shot.o; shot.t += dt; const u = Math.min(1, shot.t / shot.d), c = calm ? .3 : 1;
          if (shot.name === 'arrive') {
            // over the rim, down the throat, almost into the hill, and back up into the seat of the player
            const m = io(.56, .97, u); let k = m; if (calm) { k = lerp(.86, 1, io(0, .9, u)); L.y += (1 - k) * 8; }
            v.set(cv(AX, u), cv(AY, u), cv(AZ, u)); w.set(cv(LX, u), cv(LY, u), cv(LZ, u)); if (calm) { v.set(P.x, P.y + 40, P.z - 4); w.copy(L); } v.lerp(P, k); P.copy(v); w.lerp(L, calm ? 1 : io(.5, .9, u)); L.copy(w); pit.visible = !calm && u < .6; f = lerp(calm ? f : cv(AF, u), f, m); oR = cv(AR, u) * (calm ? 0 : 1); z = cv(AB, u) * (calm ? 0 : 1); hand = 1 - m; fl = 1 - ss(0, .14, u); C.set(0, 0, 0, fl); post.focus?.(calm ? 0 : cv(AL, u), P.distanceTo(L));
            if (!shot.jolt && u > .57) { shot.jolt = true; trauma = Math.max(trauma, .34 * c); }
          } else if (o === ULT) { const k = cv(o.back, u) * c; v.copy(P).sub(L).multiplyScalar(k); P.add(v); f += cv(o.fov, u) * c; oR = cv(o.roll, u) * RAD * c; if (!shot.jolt) { shot.jolt = true; trauma = Math.max(trauma, .4 * c); } }
          else { const m = shot.src, h = Math.min(1, dt * 6); if (m && Number.isFinite(m.x + m.y + m.z)) { at.x += (m.x - at.x) * h; at.y += (m.y - at.y) * h; at.z += (m.z - at.z) * h; } f = orbit(o, u, f); const e = clamp(cv(o.eye, u)); hand = e * o.hand; if (o.rumble) trauma = Math.max(trauma, o.rumble * e * c); if (!shot.jolt && u > o.jolt[0]) { shot.jolt = true; trauma = Math.max(trauma, o.jolt[1] * c); } }
          if (u >= 1) endShot();
        }
      }
      // residue of a cut: measured once, then a critically damped spring takes it to exactly zero
      if (free === 1) { free = 2; rP.subVectors(oP, P); rL.subVectors(oL, L); rf = oF - f; rr = prev - oR; vP.copy(tP).clampLength(0, 60); vL.copy(tL).clampLength(0, 60); vf = clamp(tF, -90, 90); vr = clamp(tR, -3, 3); }
      if (free) {
        const K = 81, D = 1 / (1 + 18 * dt); vP.addScaledVector(rP, -K * dt).multiplyScalar(D); rP.addScaledVector(vP, dt); vL.addScaledVector(rL, -K * dt).multiplyScalar(D); rL.addScaledVector(vL, dt); vf = (vf - K * rf * dt) * D; rf += vf * dt; vr = (vr - K * rr * dt) * D; rr += vr * dt;
        P.add(rP); L.add(rL); f += rf; oR += rr; if (rP.lengthSq() + rL.lengthSq() + rf * rf + rr * rr < 1e-6) free = 0;
      }
      if (dt > 0) { const i = 1 / dt; tP.subVectors(P, oP).multiplyScalar(i); tL.subVectors(L, oL).multiplyScalar(i); tF = (f - oF) * i; tR = (oR - prev) * i; } oP.copy(P); oL.copy(L); oF = f; prev = oR;
      post.zoom.value = z; const q = (trauma * trauma * .9 + rum * .012) * allow, W = t * 31, near = P.distanceTo(L) / 37;
      if (hand > 0 && !calm) { const g = hand * Math.min(1, near * 1.6); P.x += (Math.sin(t * 2.3) + Math.sin(t * 3.7 + 1) * .6) * .1 * g; P.y += (Math.sin(t * 2.9 + 2) + Math.sin(t * 4.3) * .5) * .085 * g; L.x += Math.sin(t * 1.7 + 4) * .09 * g; L.y += Math.sin(t * 2.1 + 3) * .07 * g; oR += (Math.sin(t * 1.9) + Math.sin(t * 3.1 + 2) * .5) * .0045 * hand; }
      const shk = Math.min(s, Math.max(.3, near * 1.4)); P.x += Math.sin(W * 1.1) * q * shk; P.y += Math.sin(W * 1.37 + 2) * q * shk;
      if (hitT < .45) { hitT += dt; f *= 1 - .026 * hitK * Math.min(1, hitT / .045) * Math.exp(-Math.max(0, hitT - .045) * 11) * (1 - ss(.3, .45, hitT)); }
      camera.position.copy(P); camera.lookAt(L); camera.rotateZ(oR + Math.sin(W * .9 + 1) * q * .02); if (Math.abs(camera.fov - f) > 1e-4) { camera.fov = f; camera.updateProjectionMatrix(); }
      if (post.mid) post.mid.value = Math.max(9, aim.copy(hill).sub(P).length()); post.step?.(dt);
    },
  };
  return api;
}
// the flight of 'arrive': position, look, lens, roll, speed blur and focus over its whole length
const AX = [0, 9, .16, 5, .46, .5, .62, -4.5, 1, -1], AY = [0, 104, .14, 97, .47, 36, .63, 10.5, 1, 15], AZ = [0, 14, .2, 11, .46, 9, .63, 12.5, 1, 25];
const LX = [0, 0, .4, -1.5, .62, F.cx, 1, F.cx], LY = [0, 40, .3, 6, .62, 1.2, 1, 1.2], LZ = [0, 4, .4, 2.5, 1, F.cz];
const AF = [0, 42, .14, 40, .44, 74, .62, 58, 1, 40], AR = [0, -.55, .16, -.42, .47, .2, .66, -.13, .86, .02, 1, 0], AB = [.1, 0, .4, .95, .56, .35, .68, 0], AL = [.5, 0, .62, .6, .8, 0];

import * as T from 'three';
import { Build, clamp, damp, rng } from './util.js';
import { U, propMaterial, litMaterial } from './lit.js';
import { POS } from '../config.js';
import { DECK, deckHeight } from './props.js';
import { Y, YD, DK, ST, IR, TEAL, RED, WHITE, glow } from './palette.js';

const MAXR = 14;
export function createRobots(scene) {
  const b = new Build(), r = rng(31), SHELL = { c: '#26e0ca', g: '#0f9c96', r: .32, m: .1 }, DARK = { c: '#0b1722', r: .12, m: .2 };
  // ids: 1/2 feet, 3 eyes, 4 antenna bulb, 5 arms+tray, 6 head
  for (const s of [-1, 1]) { b.box(.26, .3, .62, { ...DK, id: s < 0 ? 1 : 2 }, s * .27, .16, .06, null, .11); b.box(.2, .1, .5, { ...IR, id: s < 0 ? 1 : 2 }, s * .27, .3, .04, null, .04); }
  b.box(.82, .62, .7, SHELL, 0, .72, 0, null, .2, 2); b.box(.84, .1, .72, YD, 0, .56, 0, null, .04); b.box(.36, .24, .06, WHITE, 0, .8, .35, null, .04); b.sph(.05, { ...glow('#ff5a3a', 1.6) }, -.08, .8, .39, null, 7, 5); b.sph(.05, { ...glow('#6dffb0', 1.6) }, .08, .8, .39, null, 7, 5);
  b.box(.5, .42, .22, IR, 0, .76, -.42, null, .07); for (const s of [-.13, .13]) b.cyl(.06, .08, .22, 7, DK, s, 1.04, -.46);
  const H = { id: 6 }; b.cyl(.14, .16, .14, 9, { ...IR, ...H }, 0, 1.07, 0); b.box(.86, .6, .68, { ...SHELL, ...H }, 0, 1.4, .02, null, .22, 2); b.box(.68, .38, .1, { ...DARK, ...H }, 0, 1.4, .33, null, .09, 2);
  for (const s of [-1, 1]) { b.box(.15, .2, .05, { ...glow('#ffe06a', 2.4), id: 3 }, s * .16, 1.41, .385, null, .06, 2); b.cyl(.13, .13, .1, 10, { ...YD, ...H }, s * .46, 1.4, 0, [0, 0, Math.PI / 2]); }
  b.cyl(.025, .03, .26, 5, { ...ST, ...H }, 0, 1.82, -.05); b.sph(.085, { ...glow('#ff6a2a', 2.4), id: 4 }, 0, 1.97, -.05, null, 9, 7);
  const A = { id: 5 }; for (const s of [-1, 1]) { b.sph(.12, { ...YD, ...A }, s * .46, .88, .05, null, 8, 6); b.beam([s * .47, .86, .08], [s * .42, .66, .6], .06, { ...IR, ...A }, 6); }
  b.box(.92, .09, .62, { ...Y, ...A }, 0, .56, .78, null, .03); for (const s of [-1, 1]) { b.box(.08, .3, .62, { ...Y, ...A }, s * .44, .69, .78, null, .03); b.box(.92, .3, .08, { ...Y, ...A }, 0, .69, .78 + s * .29, null, .03); }
  const aInst = new T.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4).setUsage(T.DynamicDrawUsage);
  const g = b.build(); g.setAttribute('aInst', aInst);
  const body = new T.InstancedMesh(g, propMaterial({ key: 'robot', vp: 'uniform float uTime;attribute vec4 aInst;varying vec4 vInst;', fp: 'varying vec4 vInst;',
    vm: `vInst=aInst;float id=aMat.w,ph=aInst.x*6.2832,al=1.-aInst.y;
if(id>.5&&id<2.5){float p2=ph+(id<1.5?0.:3.1416);transformed.y+=max(0.,sin(p2))*.13*al*aInst.z;transformed.z+=cos(p2)*.15*al*aInst.z;}
else{transformed.y+=(abs(sin(ph))*.07*aInst.z+sin(uTime*2.2+aInst.w*9.)*.012)*al;}
if(id>2.5&&id<4.5||id>5.5){float ha=sin(uTime*.7+aInst.w*20.)*.22*al*(1.-aInst.z*.6);float cs=cos(ha),sn=sin(ha);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;transformed.y+=max(0.,sin(ph*2.))*.03*al*aInst.z;}`,
    fe: `float rid=vMat.w;if(rid>2.5&&rid<3.5){float bl=step(.045,fract(uTime*.23+vInst.w*7.));em*=(1.-vInst.y)*mix(.06,1.,bl);diffuseColor.rgb*=1.-vInst.y*.9;}
if(rid>3.5&&rid<4.5){em*=mix(.8+.5*sin(uTime*3.+vInst.w*9.),step(.5,fract(uTime*2.4))*2.4,vInst.y);}`,
  }), MAXR);
  const gg = []; { const lb = new Build(); for (let k = 0; k < 16; k++) lb.geo(r() < .5 ? new T.DodecahedronGeometry(r(.1, .15)) : new T.OctahedronGeometry(r(.1, .16)), { c: k % 5 === 2 ? '#ffffff' : '#ffffff', id: k % 6 === 3 ? 3 : k % 3, r: .24, m: .4, flat: 1 }, r(-.34, .34), .12 + r(.2) * (1 - 0), r(-.2, .2), [r(6), r(6), r(6)]); gg.push(lb.build()); }
  const uG = [0, 1, 2, 3].map(() => new T.Color('#ffc83a')), gems = new T.InstancedMesh(gg[0], propMaterial({ key: 'rgem', uniforms: { uG: { value: uG } }, fp: 'uniform vec3 uG[4];', fc: 'diffuseColor.rgb=vMat.w<.5?uG[0]:(vMat.w<1.5?uG[1]:(vMat.w<2.5?uG[2]:uG[3]));', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*.28;' }), MAXR);
  for (const o of [body, gems]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.count = 0; scene.add(o); }
  const S = Array.from({ length: MAXR }, () => ({ down: 0, carry: 0, lw: 0, mv: 0, y: -99, x: 0 })), M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), K = new T.Vector3(), O = new T.Vector3(); let dtL = .016, tm = 0;
  return {
    setColors(l) { for (let k = 0; k < 4; k++) uG[k].set(l[k % l.length]); },
    update(dt, t) { dtL = dt; tm = t; },
    sync(list) {
      const n = Math.min(MAXR, list.length); body.count = gems.count = n; let any = false; const a = aInst.array;
      for (let i = 0; i < n; i++) {
        const s = list[i], c = S[i]; c.down = damp(c.down, s.down ? 1 : 0, 9, dtL); c.carry = damp(c.carry, s.carry || 0, 12, dtL); const w = s.walk || 0; c.mv = damp(c.mv, Math.abs(w - c.lw) > 1e-4 ? 1 : 0, 10, dtL); c.lw = w;
        E.set(0, s.ry || 0, c.down * -1.32 + Math.sin(w * Math.PI * 2) * .05 * c.mv * (1 - c.down)); Q.setFromEuler(E); // display fixes: stand on deck/gangway/lava crust, keep clear of the funnel
        let x = s.x, z = s.z; const hx = x - POS.hopper.x, hz = z - POS.hopper.z, hd = Math.hypot(hx, hz) || 1; if (hd < 2.25 && z < DECK.z0) { x = POS.hopper.x + hx / hd * 2.25; z = POS.hopper.z + hz / hd * 2.25; }
        const dk = deckHeight(x, z), gy = Math.max(s.y, dk === null ? -9 : dk, x * x + z * z < 80 ? U.uLavaY.value + .02 : -9); c.y = Math.abs(c.x - x) > 2 || c.y < -9 ? gy : damp(c.y, gy, 14, dtL); c.x = x;
        P.set(x, c.y + c.down * .42, z); K.setScalar(s.scale || 1.02); M.compose(P, Q, K); body.setMatrixAt(i, M);
        a[i * 4] = w; a[i * 4 + 1] = c.down; a[i * 4 + 2] = c.mv; a[i * 4 + 3] = (i * .377) % 1;
        const cv = Math.max(.0001, c.carry * (1 - c.down * .9)); O.set(0, .56 + Math.abs(Math.sin(w * Math.PI * 2)) * .07 * c.mv, .78).applyQuaternion(Q).multiplyScalar(K.x).add(P); K.multiplyScalar(cv); M.compose(O, Q, K); gems.setMatrixAt(i, M); if (cv > .01) any = true;
      }
      gems.visible = any; body.instanceMatrix.needsUpdate = gems.instanceMatrix.needsUpdate = true; aInst.needsUpdate = true;
    },
  };
}

export function createMiner(scene) {
  const mat = propMaterial(), b = new Build(), root = new T.Group(); root.position.set(6.55, DECK.y, 6.2); root.rotation.y = .05; root.scale.setScalar(1.42); scene.add(root);
  const mesh = (p) => { const o = new T.Mesh(b.build(), mat); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const SUIT = { c: '#ff6a22', g: '#d8450f', r: .7 }, SKIN = { c: '#ffd0a4', g: '#ffb688', r: .6 }, BOOT = { c: '#5a3422', r: .7 }, HAIR = { c: '#ffece0', g: '#e8c8b4', r: .85 }, GLOVE = { c: '#ffd23c', r: .6 }, REF = { c: '#ffe98a', e: .35, r: .4 };
  // legs + torso
  const bodyG = new T.Group(); root.add(bodyG);
  for (const s of [-1, 1]) { b.box(.27, .36, .3, { c: '#3d3a63', r: .8 }, s * .17, .32, 0, null, .09, 2); b.box(.31, .22, .46, BOOT, s * .18, .11, .06, null, .09, 2); b.box(.32, .06, .47, DK, s * .18, .03, .06, null, .02); } mesh(root);
  b.sph(.42, SUIT, 0, .78, 0, [1, .98, .86], 18, 12); b.torus(.405, .055, BOOT, 0, .58, 0, [Math.PI / 2, 0, 0], 6, 22); b.box(.16, .13, .06, ST, 0, .58, .37, null, .02); for (const s of [-1, 1]) b.geo(new T.TorusGeometry(.4, .04, 5, 16, Math.PI * .95), REF, s * .17, .74, 0, [0, Math.PI / 2, .1], [.92, 1.02, 1]);
  b.box(.42, .46, .2, { c: '#2fb4a6', r: .6 }, 0, .86, -.4, null, .08, 2); b.cyl(.07, .07, .34, 8, YD, .13, .92, -.53); mesh(bodyG);
  // head pivots at the neck
  const head = new T.Group(); head.position.y = 1.16; bodyG.add(head);
  b.sph(.43, SKIN, 0, .28, 0, [1, .94, .96], 20, 14); for (const s of [-1, 1]) { b.sph(.1, SKIN, s * .42, .24, 0, [.6, 1, 1], 8, 6); b.sph(.075, { c: '#ff8f72', r: .8 }, s * .25, .17, .325, [1.1, .8, .5], 8, 6); b.box(.19, .07, .08, HAIR, s * .165, .45, .385, [-.1, 0, s * -.2], .03); }
  b.sph(.115, { c: '#ff9d74', r: .5 }, 0, .2, .44, [1, .9, .9], 12, 9);
  for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.7; b.sph(.17 - Math.abs(k - 4) * .012, HAIR, Math.sin(a) * .34, -.03 - Math.cos(a) * .1, Math.cos(a) * .3 + .02, [1, 1.15, .9], 9, 7); } b.sph(.2, HAIR, 0, -.16, .27, [1, 1.05, .8], 10, 8);
  for (const s of [-1, 1]) b.sph(.12, HAIR, s * .115, .1, .42, [1.35, .62, .7], 9, 7);
  b.at(0, .4, -.05, 0, 1, -.3); b.geo(new T.SphereGeometry(.47, 22, 10, 0, 6.2832, 0, 1.5), Y, 0, .0, 0); b.cyl(.535, .535, .05, 26, YD, 0, .04, .02); b.geo(new T.TorusGeometry(.47, .055, 6, 14, Math.PI * .8), YD, 0, .01, 0, [0, Math.PI / 2, Math.PI * .1]); b.cyl(.15, .15, .12, 14, DK, 0, .24, .43, [1.3, 0, 0]); b.cyl(.115, .115, .06, 14, glow('#fff4cc', 3), 0, .255, .5, [1.3, 0, 0]); b.end();
  mesh(head);
  for (const s of [-1, 1]) { b.sph(.105, { c: '#ffffff', e: .25, r: .3 }, s * .16, 0, -.03, [.95, 1.2, .5], 10, 8); b.sph(.066, { c: '#1b1222', r: .15 }, s * .15, -.005, .02, [.9, 1.2, .5], 9, 7); b.sph(.024, glow('#ffffff', 1.2), s * .15 + .022, .035, .052, null, 5, 4); } const eyes = mesh(head); eyes.castShadow = false; eyes.position.set(0, .315, .385);
  b.sph(.085, { c: '#6a1420', r: .6 }, 0, 0, 0, [1, 1, .4], 10, 8); const mouth = mesh(head); mouth.castShadow = false; mouth.position.set(0, .02, .47);
  const arms = [-1, 1].map((s) => { b.sph(.13, SUIT, 0, 0, 0, null, 9, 7); b.beam([0, 0, 0], [0, -.27, 0], .1, SUIT, 9); b.beam([0, -.26, 0], [0, -.42, .07], .085, SUIT, 8); b.torus(.09, .03, REF, 0, -.36, .04, [Math.PI / 2 - .3, 0, 0], 5, 10); b.sph(.115, GLOVE, 0, -.49, .09, null, 9, 7); const g = new T.Group(); g.position.set(s * .39, .98, .02); bodyG.add(g); mesh(g); return g; });
  let mode = 0, tm = 0, blink = 2, jy = 0; const cur = { yaw: 0, pitch: 0, aL: 0, aR: 0, zL: 0, zR: 0, m: 0, e: 1, y: 0, sq: 0 }, v = new T.Vector3();
  return {
    root, cheer() { mode = 1; tm = 1.5; }, scared() { mode = 2; tm = 1.7; },
    update(dt, t, look, anger) {
      if (tm > 0) { tm -= dt; if (tm <= 0) mode = 0; }
      v.copy(look).sub(root.position); const yaw = clamp(Math.atan2(v.x, v.z) - root.rotation.y, -.95, .95), dist = Math.hypot(v.x, v.z); let hy = clamp(yaw, -.55, .55), hp = clamp(Math.atan2(v.y - 2.2, dist) * .6 + .2, -.05, .6);
      const calm = mode === 0; let aL = .35 + Math.sin(t * 1.3) * .06, aR = .35 + Math.sin(t * 1.3 + .5) * .06, zL = -.28, zR = .28, m = 0, e = 1, y = 0, tw = clamp(yaw - hy, -1.3, 1.3) * .6 + yaw * .15;
      if (calm) { const c = (t * .11) % 1; if (c > .72 && c < .9) { aR = 2.5 + Math.sin(t * 9) * .0; zR = -.35 + Math.sin(t * 8) * .28; m = .5; } if (anger > .75) { aL = 1.9; aR = 1.9; m = .55; hp = .5; } }
      else if (mode === 1) { aL = aR = 2.9; zL = -.35 + Math.sin(t * 18) * .22; zR = .35 - Math.sin(t * 18) * .22; m = 1.15; y = Math.abs(Math.sin(t * 9)) * .42; hp = .35; e = .55; }
      else { aL = aR = 2.55; zL = .55; zR = -.55; m = .8; e = 1.35; y = 0; hp = -.3; hy += Math.sin(t * 40) * .06; tw += Math.sin(t * 38) * .05; }
      const k = Math.min(1, dt * 12), f = (n, x) => { cur[n] += (x - cur[n]) * k; }; f('yaw', hy); f('pitch', hp); f('aL', aL); f('aR', aR); f('zL', zL); f('zR', zR); f('m', m); f('e', e); cur.y += (y - cur.y) * Math.min(1, dt * 24); f('sq', mode === 2 ? .16 : 0); cur.tw = (cur.tw || 0) + (tw - (cur.tw || 0)) * Math.min(1, dt * 5);
      blink -= dt; if (blink < 0) blink = 1.6 + (Math.sin(t * 91) + 1) * 1.6; const bl = blink < .12 ? .12 : 1;
      const br = Math.sin(t * 2.1) * .012; bodyG.position.y = cur.y; bodyG.scale.set(1 + cur.sq * .4 - br, 1 - cur.sq + br * 1.6, 1 + cur.sq * .4 - br); bodyG.rotation.y = cur.tw; head.rotation.set(-cur.pitch, cur.yaw, Math.sin(t * .9) * .03, 'YXZ');
      arms[0].rotation.set(-cur.aL, 0, cur.zL); arms[1].rotation.set(-cur.aR, 0, cur.zR); eyes.scale.set(1, cur.e * bl, 1); mouth.scale.setScalar(.001 + cur.m);
    },
  };
}

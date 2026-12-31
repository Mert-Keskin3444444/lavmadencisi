import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Build, damp, lerp, rng, ss } from './util.js';
import { U, propMaterial } from './lit.js';
import { DK, GOLD } from './palette.js';

// Treasure chest that surfaces on the mound: it rises, rocks, rattles its lid at the player, and shakes while the scoop digs at it.
// Dug free it leaps out from under the scoop, flies towards the player, bursts open in a fan of light and throws out coins, gems and one big jewel.
// Parts by id: 0 box, 1 glowing seam, 2 lid, 3 flying loot, 4 the jewel.
const SHOW = 2.5, HY = .74, HZ = -.47;
export function createChest(scene) {
  const b = new Build(), r = rng(77), W = { c: '#b3602f', g: '#6e3318', r: .7 }, W2 = { c: '#9c4f26', g: '#5e2a14', r: .75 }, IN = { c: '#5a1420', g: '#2c0810', r: .9 }, LW = { c: '#cf7a3e', g: '#a85628', r: .65, id: 2 }, LG = { ...GOLD, id: 2 }, GL = { c: '#8dffc4', e: 2.2, r: .4, id: 1 };
  b.box(1.5, .12, 1, W2, 0, .06, 0, null, .03); for (const s of [-1, 1]) { b.box(1.5, .24, .1, W, 0, .22, s * .45, null, .03); b.box(1.5, .24, .1, W2, 0, .46, s * .45, null, .03); b.box(1.5, .14, .1, W, 0, .65, s * .45, null, .03); b.box(.1, .64, .9, W, s * .7, .4, 0, null, .03); } b.box(1.3, .5, .8, IN, 0, .3, 0, null, 0);
  for (const s of [-1, 1]) { b.box(1.54, .06, .14, GL, 0, .735, s * .45, null, 0); b.box(.14, .06, 1.04, GL, s * .7, .735, 0, null, 0); }
  for (const x of [-.6, .6]) b.box(.17, .74, 1.07, GOLD, x, .37, 0, null, .03); b.box(.17, .3, 1.07, GOLD, 0, .15, 0, null, .03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(.2, .2, .2, GOLD, x * .7, .1, z * .46, null, .05); b.sph(.045, GOLD, x * .6, .3, z * .54, [1, 1, .6], 7, 5); b.sph(.045, GOLD, x * .6, .56, z * .54, [1, 1, .6], 7, 5); }
  for (const s of [-1, 1]) b.torus(.15, .04, DK, s * .8, .45, 0, [0, Math.PI / 2, 0], 5, 10);
  b.sph(.6, { c: '#ffcf3a', g: '#f09010', r: .28, m: .6, e: .25 }, 0, .58, 0, [1.02, .42, .6], 16, 8); // the hoard inside
  for (let k = 0; k < 22; k++) { const a = r(6.28), d = Math.sqrt(r()) * .9; b.cyl(.12, .12, .035, 9, { c: k % 3 ? '#ffd23c' : '#ffe88a', r: .22, m: .7, e: .3 }, Math.cos(a) * d * .56, .82 - d * d * .16, Math.sin(a) * d * .34, [r(-.6, .6), 0, r(-.6, .6)]); }
  for (let k = 0; k < 7; k++) b.geo(new T.OctahedronGeometry(.11), { c: ['#ff3a6a', '#4de8ff', '#7dffb0', '#c07bff'][k % 4], r: .15, m: .2, e: .6, flat: 1 }, r(-.48, .48), .86, r(-.25, .25), [r(3), r(3), 0]);
  // lid: half barrel with lining, bands and the big lock
  b.geo(new T.CylinderGeometry(.5, .5, 1.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), LW, 0, HY, 0, null, [1, .86, 1]); b.box(1.36, .03, .86, { ...IN, id: 2 }, 0, .755, 0, null, 0);
  for (const x of [-.6, 0, .6]) b.geo(new T.TorusGeometry(.5, .06, 5, 14, Math.PI).rotateY(Math.PI / 2), LG, x, HY + .01, 0, null, [1.35, .87, 1]); for (const s of [-1, 1]) b.box(1.5, .07, .07, LG, 0, .78, s * .49, null, .02);
  b.box(.42, .44, .12, LG, 0, .68, .54, null, .06); b.geo(new T.OctahedronGeometry(.11), { c: '#6dffb4', r: .1, e: 1.3, id: 2, flat: 1 }, 0, .78, .61, null, [1, 1, .6]); b.cyl(.045, .045, .14, 8, { ...DK, id: 2 }, 0, .62, .56, [Math.PI / 2, 0, 0]); b.box(.04, .12, .14, { ...DK, id: 2 }, 0, .55, .56, null, 0);
  const body = b.build(), P = [], add = (g, s) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(s, i * 4); g.setAttribute('aL', new T.BufferAttribute(a, 4)); P.push(g); };
  add(body, [0, 0, 0, 0]);
  for (let k = 0; k < 26; k++) { // each flying piece: speed x y z, seed
    if (k % 5 < 3) { b.cyl(.13, .13, .045, 10, { c: '#ffd23c', r: .2, m: .7, e: .4, id: 3 }, 0, 0, 0); b.cyl(.085, .085, .052, 8, { c: '#fff0a0', r: .25, m: .6, e: .5, id: 3 }, 0, 0, 0); } else b.geo(new T.OctahedronGeometry(.14), { c: ['#ff2f62', '#36dcff', '#57ff9c', '#b45cff'][(k * 3 >> 1) % 4], r: .12, m: .2, e: .8, id: 3, flat: 1 }, 0, 0, 0, null, [.85, 1.15, .85]);
    const a = k * 2.4, s = r(.5, 1.75); add(b.build(), [Math.cos(a) * s, r(3.6, 6.2), Math.sin(a) * s * .8 + .3, r()]);
  }
  { const J = { c: '#22e892', g: '#047040', r: .05, m: .2, e: .22, id: 4, flat: 1 }; b.geo(new T.CylinderGeometry(.2, .36, .16, 8), { ...J, c: '#b4ffdc', g: '#2ee89a', e: .4 }, 0, .15, 0); b.geo(new T.CylinderGeometry(.36, .02, .42, 8), J, 0, -.14, 0); add(b.build(), [0, 0, 0, 0]); }
  const uC = { value: new T.Vector4(0, 0, -1, 0) }, uG = { value: 1 }; // lid angle, jewel height, seconds since the leap, jewel size · seam glow
  const m = new T.Mesh(mergeGeometries(P, false), propMaterial({ key: 'chest', uniforms: { uC, uG }, vp: 'attribute vec4 aL;uniform vec4 uC;uniform float uTime;mat3 rA(vec3 a,float g){float c=cos(g),s=sin(g),t=1.-c;return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c);}', fp: 'uniform float uG;',
    vm: `mat3 cR=mat3(1.);float ci=aMat.w;
if(ci>1.5&&ci<2.5){cR=rA(vec3(1.,0.,0.),-uC.x);vec3 h=vec3(0.,${HY.toFixed(3)},${HZ.toFixed(3)});transformed=cR*(transformed-h)+h;}
else if(ci>2.5&&ci<3.5){float ct=uC.z-aL.w*.45;float k=ct<=0.?0.:smoothstep(0.,.1,ct)*smoothstep(1.55,1.15,ct);cR=rA(normalize(vec3(sin(aL.w*40.),.6,cos(aL.w*31.))),ct*(6.+aL.w*7.));transformed=cR*transformed*k+vec3(aL.x*ct,.8+aL.y*ct-4.6*ct*ct,aL.z*ct);}
else if(ci>3.5){cR=rA(vec3(0.,1.,0.),uTime*3.2);transformed=cR*transformed*uC.w+vec3(0.,uC.y,0.);}
if(ci>1.5){transformedNormal=normalize(normalMatrix*(cR*objectNormal));vNormal=transformedNormal;}`,
    fe: 'if(vMat.w>.5&&vMat.w<1.5)em*=uG;' }));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m);

  // fan of light out of the box (only its far half, so that the loot stays crisp), and a star behind the jewel (part 1)
  const cone = new T.CylinderGeometry(1.5, .62, 3.1, 20, 1, true); cone.translate(0, 1.55, 0); const star = new T.PlaneGeometry(2, 2); star.setIndex([0, 1, 2, 2, 1, 3]); const mark = (g, v) => { g.deleteAttribute('normal'); g.setAttribute('aS', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const uR = { value: new T.Vector4(0, 0, 0, 0) }, uJ = { value: new T.Vector3() }; // light, star, height · jewel in the world
  const rays = new T.Mesh(mergeGeometries([mark(cone, 0), mark(star, 1)], false), new T.ShaderMaterial({ uniforms: { uR, uJ, uTime: U.uTime }, transparent: true, depthWrite: false, side: T.BackSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
    vertexShader: 'attribute float aS;uniform vec4 uR;uniform vec3 uJ;varying vec2 q;varying float s;void main(){s=aS;q=uv;if(aS<.5){vec3 p=position;p.y*=uR.z;p.z*=.72;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}else{q=position.xy;vec4 c=viewMatrix*vec4(uJ,1.);c.xy+=position.xy*2.5*uR.y;c.z-=.7;gl_Position=projectionMatrix*c;}}',
    fragmentShader: `uniform vec4 uR;uniform float uTime;varying vec2 q;varying float s;void main(){float a;vec3 col;
if(s<.5){float x=q.x*6.2832,st=.5+.5*sin(x*7.+uTime*1.7)*sin(x*11.-uTime*2.3);a=(1.-q.y)*(1.-q.y)*(.12+.6*st)*uR.x;col=mix(vec3(1.5,1.2,.55),vec3(1.4,.62,.1),q.y);}
else{float r=length(q),g=atan(q.y,q.x),st=pow(.5+.5*sin(g*6.+uTime*.9),3.)*.7+pow(.5+.5*sin(g*10.-uTime*1.3),4.)*.5;a=clamp(1.-r,0.,1.);a=a*a*(st+.25)*uR.y+exp(-r*r*26.)*uR.y*.55;col=mix(vec3(1.3,1.15,.7),vec3(.6,1.35,.7),r);}
if(a<.004)discard;
gl_FragColor=vec4(col*min(a,1.),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.a=0.;}` }));
  rays.frustumCulled = false; rays.visible = false; rays.renderOrder = 6; scene.add(rays);

  let on = false, show = 0, shake = 0, x = 0, y = 0, z = 0, o = -1, ox = 0, oy = 0, oz = 0, tx = 0, tz = 0, rat = 0, knock = 0;
  const open = () => { if (o >= 0 && o < SHOW) return; o = 0; ox = x; oy = y; oz = z; show = 0; tx = Math.max(-7.6, Math.min(3.2, x + (x > -2.6 ? -4.4 : 4.4))); tz = Math.min(6.6, Math.max(4.6, z + 3.6)); }; // beside the scoop and in front of the hill, so the gauge stays free
  return {
    mesh: m, open, // the leap starts by itself when the chest goes while it is being dug at; open() starts it by hand
    set(s) { const was = on; on = !!s.on; if (was && !on && s.shake > 0 && show > .4) open(); if (on && (!was || Math.abs(s.x - x) + Math.abs(s.z - z) > .5)) show = 0; shake = s.shake || 0; if (on) { x = s.x; y = s.y; z = s.z; } },
    update(dt, t) {
      if (o >= 0) {
        o += dt; if (o >= SHOW) { o = -1; rays.visible = false; m.visible = false; return; }
        const f = ss(.12, .62, o), u = o - .5, lid = u < 0 ? .25 * ss(.05, .12, o) * Math.abs(Math.sin(o * 60)) : 1.78 * (1 - Math.exp(-u * 8) * Math.cos(u * 15)), end = ss(SHOW - .38, SHOW, o), sq = o < .14 ? Math.sin(o / .14 * 3.14) * .3 : Math.exp(-Math.max(0, u) * 7) * Math.sin(Math.max(0, u) * 24) * .16;
        const s = 1.45 * (1 + .28 * f) * (1 - end); m.visible = true; m.position.set(lerp(ox, tx, f), lerp(oy + .25, 1.5, f) + Math.sin(f * 3.14) * 2.2 + Math.sin(Math.max(0, u) * 3.4) * .1 + end * .8, lerp(oz, tz, f)); m.scale.set(s * (1 + sq * .5), s * (1 - sq), s * (1 + sq * .5));
        m.rotation.set(f * .16, .1 + (1 - f) * -6.03 + end * 3, Math.sin(o * 50) * .1 * (1 - f) + Math.sin(u * 2.4) * .05 * f, 'YXZ');
        const j = ss(.58, 1.15, o), jy = .8 + j * 1.15 + Math.sin(o * 4) * .05 * j; uC.value.set(lid, jy, u, ss(.55, .85, o) * 1.5); uG.value = 2.4 * (1 - ss(.5, .8, o)) + .1;
        const a = ss(.46, .6, o) * (1 - ss(SHOW - .7, SHOW - .15, o)); rays.visible = a > .003; m.updateMatrixWorld(); rays.position.set(0, .72, 0).applyMatrix4(m.matrixWorld); rays.quaternion.copy(m.quaternion); rays.scale.setScalar(s); uR.value.set(a * (.75 + .5 * Math.exp(-Math.max(0, u) * 5)), a * ss(.6, .95, o), .3 + .7 * ss(.46, .85, o), 0); uJ.value.set(0, jy, 0).applyMatrix4(m.matrixWorld); return;
      }
      show = damp(show, on ? 1 : 0, on ? 5 : 16, dt); m.visible = show > .02; if (!m.visible) return;
      const j = shake > 0 ? 1 : 0; rat += dt; const c = rat % 3.1, kn = c < .55 ? Math.abs(Math.sin(c * 17.1)) * (1 - c / .55) : 0; knock = damp(knock, j ? .2 + .16 * Math.sin(t * 57) : kn * .3, 26, dt); uC.value.set(knock, .8, -1, 0); uG.value = 1 + knock * 5 + Math.sin(t * 4) * .15;
      m.position.set(x + Math.sin(t * 61) * .05 * j, y - .65 + show * .9 + Math.sin(t * 2.4) * .05 + kn * .1, z); const s = 1.45 * (.4 + .6 * show); m.scale.set(s, s * (1 + kn * .07), s);
      m.rotation.set(Math.sin(t * 47) * .06 * j, .35 + Math.sin(t * .9) * .25, Math.sin(t * 2.1) * .06 + Math.sin(t * 53) * .09 * j + Math.sin(c * 34) * .05 * (c < .55 ? 1 : 0), 'YXZ');
    },
  };
}

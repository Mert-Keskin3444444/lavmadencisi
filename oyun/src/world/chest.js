import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Build, damp, lerp, rng, ss } from './util.js';
import { U, propMaterial } from './lit.js';
import { DK, GOLD } from './palette.js';
import { chestLook, lookUniforms, wear, orbitSet, GLSL_LOOK, GLSL_ORB, GLSL_SIGN } from '../fx/looks.js';

// Treasure chest that surfaces on the mound: it rises, rocks, rattles its lid at the player, and shakes while the scoop digs at it.
// Dug free it leaps out from under the scoop, flies towards the player, bursts open in a fan of light and throws out coins, gems and one big jewel.
// Parts by id: 0 box, 1 glowing seam, 2 lid, 3 flying loot, 4 the jewel.
// With every 25 chests opened it wears a new look (fx/looks.js): paint, metal, build, something on the lid, something at the sides, a sign of light, and more flies out. Look 0 is the chest as it was drawn.
// Every vertex knows its role for the paint (aL.x): 0 as it is, 1 wood, 2 metal, 3 lining, 4 glow, 5 gems, 6 coins, 8 wood that flaps.
const SHOW = 2.5, HY = .74, HZ = -.47, PI = Math.PI;
// ---------- what a look can put on the lid (id 2, it opens with it) and at the sides; `cut(role)` closes the parts drawn since the last cut ----------
const M = { ...GOLD }, G5 = { c: '#ff3a6a', r: .15, m: .2, e: .7, flat: 1 }, P1 = { c: '#cf7a3e', g: '#a85628', r: .55 }, WH = { c: '#fff6e6', g: '#e8d8c8', r: .4 }, L = (s) => ({ ...s, id: 2 }), FLAME = { c: '#ffffff', e: 1.9, r: .5, id: 1 };
const horn = (b, s, spec, x, y, z, k = 1) => { for (let i = 0; i < 6; i++) { const t = i / 5, a = .35 + t * 1.5; b.geo(new T.ConeGeometry(.15 * (1 - t * .8) * k, .24 * k, 8), spec, s * (x + Math.sin(a) * .42 * k), y + (1 - Math.cos(a)) * .5 * k + t * .1, z, [0, 0, -s * (PI / 2 - a * .9)]); } };
const TOP = [null,
  (b, cut) => { b.cyl(.36, .33, .16, 14, L(M), 0, 1.24, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.geo(new T.ConeGeometry(.1, .34, 5), L(M), Math.cos(a) * .32, 1.47, Math.sin(a) * .32); } cut(2); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.sph(.055, L({ ...G5, flat: 0 }), Math.cos(a) * .33, 1.67, Math.sin(a) * .33, null, 7, 5); b.geo(new T.OctahedronGeometry(.07), L(G5), Math.cos(a + .52) * .36, 1.25, Math.sin(a + .52) * .36); } cut(5); }, // crown
  (b, cut) => { for (const s of [-1, 1]) horn(b, s, L(WH), .5, 1.02, .05, 1.15); cut(0); for (const s of [-1, 1]) b.torus(.17, .05, L(M), s * .6, 1.04, .05, [0, PI / 2 - s * .5, .4], 5, 12); cut(2); }, // horns
  (b, cut) => { for (const [x, h, z, a] of [[0, .62, 0, 0], [-.3, .44, .08, .35], [.32, .48, -.04, -.3], [-.52, .3, -.1, .6], [.55, .28, .12, -.6], [.12, .34, .24, -.1]]) b.geo(new T.OctahedronGeometry(1), L({ ...G5, e: .5 }), x, 1.13 + h * .35, z, [.2 * z, x * 3, a], [.15, h * .62, .15]); cut(5); }, // crystals
  (b, cut) => { b.cyl(.05, .09, .3, 7, L(M), 0, 1.3, 0); cut(2); const S = new T.Shape(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? .19 : .42; return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r); })); b.geo(new T.ExtrudeGeometry(S, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 1 }), L({ ...G5, e: .9 }), 0, 1.78, -.05); cut(5); }, // star
  (b, cut) => { const B = L({ c: '#ff5a86', g: '#d8284e', r: .4 }); for (const s of [-1, 1]) { b.torus(.24, .085, B, s * .27, 1.36, .02, [.25, 0, s * .5], 6, 14); b.box(.13, .42, .05, B, s * .24, 1.16, .44, [-.5, 0, s * .45], .02); } b.sph(.13, B, 0, 1.27, .05, [1, .9, .9], 10, 8); b.box(.2, .06, 1.04, B, 0, 1.16, 0, null, .02); cut(2); }, // bow
  (b, cut) => { b.torus(.44, .055, L({ ...FLAME, id: 2, e: 1.5 }), 0, 1.72, 0, [PI / 2 - .25, 0, 0], 6, 26); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.geo(new T.OctahedronGeometry(.06), L({ ...FLAME, id: 2 }), Math.cos(a) * .6, 1.72 + Math.sin(a) * .15, Math.sin(a) * .58); } cut(4); }, // halo
  (b, cut) => { for (let i = 0; i < 7; i++) { const x = -.6 + i * .2; b.geo(new T.ConeGeometry(.09, .3 + .16 * Math.sin(i / 6 * PI), 6), L(M), x, 1.28 + .06 * Math.sin(i / 6 * PI), 0); } cut(2); for (const s of [-1, 1]) horn(b, s, L({ c: '#4a3a5c', g: '#2a1c34', r: .5 }), .52, .98, .1, 1.3); cut(0); }, // comb and dark horns
];
const SIDE = [null,
  (b, cut) => { for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let k = 0; k < 6 - r; k++) { const a = .05 + k * .27 + r * .12, l = (1.12 - k * .09) * (r ? .6 : 1); b.geo(new T.SphereGeometry(1, 8, 6), r ? { ...P1, c: '#e8b06a' } : P1, s * (.78 + Math.cos(a) * l * .5), .52 + Math.sin(a) * l * .5, -.08 + r * .06 - k * .02, [0, 0, s * (a - PI / 2)], [.12, l * .55, .035]); } cut(8); }, // wings
  (b, cut) => { for (const x of [-1, 1]) for (const z of [-1, 1]) { b.sph(.2, M, x * .68, .02, z * .44, [1, .9, 1.1], 10, 8); for (let k = -1; k < 2; k++) b.geo(new T.ConeGeometry(.055, .2, 6), M, x * .68 + k * .11, -.08, z * .44 + .2, [PI / 2 + .5, 0, 0]); } cut(2); }, // claw feet
  (b, cut) => { for (let k = 0; k < 7; k++) { const x = -.6 + k * .2; b.geo(new T.ConeGeometry(.08, .2, 5), L(WH), x, .72, .56, [PI, 0, 0]); if (k < 6) b.geo(new T.ConeGeometry(.07, .17, 5), WH, x + .1, .72, .54); } for (const s of [-1, 1]) { b.sph(.17, L(WH), s * .34, 1.03, .42, null, 12, 9); b.sph(.075, L({ c: '#160820', r: .15 }), s * .32, 1.05, .56, null, 9, 7); } b.box(.3, .05, .42, { c: '#ff4a72', g: '#c02050', r: .5 }, 0, .69, .72, [.5, 0, 0], .02); cut(0); }, // it is alive
  (b, cut) => { for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) b.geo(new T.ConeGeometry(.1, .38, 6), M, s * .9, .16 + k * .22, (k % 2 ? .22 : -.18), [0, 0, -s * PI / 2]); } for (let k = 0; k < 4; k++) b.geo(new T.ConeGeometry(.08, .28, 6), M, -.45 + k * .3, .2, .62, [PI / 2, 0, 0]); cut(2); }, // spikes
  (b, cut) => { for (const z of [-1, 1]) for (let k = 0; k <= 12; k++) { const t = k / 12, x = -.72 + 1.44 * t, y = .66 - .34 * (1 - Math.pow(Math.abs(((t * 2) % 1) * 2 - 1), 2)); b.sph(.062, { ...G5, flat: 0, r: .1 }, x, y, z * .59, null, 7, 5); } cut(5); }, // strings of pearls
  (b, cut) => { for (const x of [-1, 1]) for (const z of [-1, 1]) { b.torus(.24, .055, M, x * .86, .08, z * .3, [0, PI / 2, 0], 6, 16); b.sph(.08, M, x * .88, .08, z * .3, null, 8, 6); for (let k = 0; k < 3; k++) b.box(.03, .44, .045, M, x * .86, .08, z * .3, [k * PI / 3, 0, 0], 0); } cut(2); }, // wheels
  (b, cut) => { for (const x of [-1, 1]) { b.box(.2, .05, .16, M, x * .84, .56, 0, null, .02); b.cyl(.1, .06, .16, 8, M, x * .92, .64, 0); } cut(2); for (const x of [-1, 1]) { b.geo(new T.ConeGeometry(.1, .4, 7), FLAME, x * .92, .9, 0); b.sph(.1, FLAME, x * .92, .75, 0, null, 8, 6); } cut(4); }, // torches
  (b, cut) => { for (const x of [-1, 1]) { b.cyl(.15, .17, .62, 12, M, x * .92, .42, 0); b.geo(new T.ConeGeometry(.15, .26, 12), M, x * .92, .86, 0); b.cyl(.12, .16, .1, 10, DK, x * .92, .08, 0); for (let k = 0; k < 3; k++) b.box(.03, .22, .16, M, x * .92 + Math.cos(k * 2.09) * .2, .2, Math.sin(k * 2.09) * .2, [0, -k * 2.09 + PI / 2, 0], 0); } cut(2); for (const x of [-1, 1]) b.geo(new T.ConeGeometry(.11, .46, 8), FLAME, x * .92, -.18, 0, [PI, 0, 0]); cut(4); }, // rockets
];
export function createChest(scene) {
  const b = new Build(), r = rng(77), W = { c: '#b3602f', g: '#6e3318', r: .7 }, W2 = { c: '#9c4f26', g: '#5e2a14', r: .75 }, IN = { c: '#5a1420', g: '#2c0810', r: .9 }, LW = { c: '#cf7a3e', g: '#a85628', r: .65, id: 2 }, LG = { ...GOLD, id: 2 }, GL = { c: '#8dffc4', e: 2.2, r: .4, id: 1 };
  const P = [], add = (g, s) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(s, i * 4); g.setAttribute('aL', new T.BufferAttribute(a, 4)); P.push(g); }, cut = (role) => add(b.build(), [role, 0, 0, 0]);
  b.box(1.5, .12, 1, W2, 0, .06, 0, null, .03); for (const s of [-1, 1]) { b.box(1.5, .24, .1, W, 0, .22, s * .45, null, .03); b.box(1.5, .24, .1, W2, 0, .46, s * .45, null, .03); b.box(1.5, .14, .1, W, 0, .65, s * .45, null, .03); b.box(.1, .64, .9, W, s * .7, .4, 0, null, .03); } cut(1); b.box(1.3, .5, .8, IN, 0, .3, 0, null, 0); cut(3);
  for (const s of [-1, 1]) { b.box(1.54, .06, .14, GL, 0, .735, s * .45, null, 0); b.box(.14, .06, 1.04, GL, s * .7, .735, 0, null, 0); } cut(4);
  for (const x of [-.6, .6]) b.box(.17, .74, 1.07, GOLD, x, .37, 0, null, .03); b.box(.17, .3, 1.07, GOLD, 0, .15, 0, null, .03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(.2, .2, .2, GOLD, x * .7, .1, z * .46, null, .05); b.sph(.045, GOLD, x * .6, .3, z * .54, [1, 1, .6], 7, 5); b.sph(.045, GOLD, x * .6, .56, z * .54, [1, 1, .6], 7, 5); } cut(2);
  for (const s of [-1, 1]) b.torus(.15, .04, DK, s * .8, .45, 0, [0, Math.PI / 2, 0], 5, 10); cut(0);
  b.sph(.6, { c: '#ffcf3a', g: '#f09010', r: .28, m: .6, e: .25 }, 0, .58, 0, [1.02, .42, .6], 16, 8); // the hoard inside
  for (let k = 0; k < 22; k++) { const a = r(6.28), d = Math.sqrt(r()) * .9; b.cyl(.12, .12, .035, 9, { c: k % 3 ? '#ffd23c' : '#ffe88a', r: .22, m: .7, e: .3 }, Math.cos(a) * d * .56, .82 - d * d * .16, Math.sin(a) * d * .34, [r(-.6, .6), 0, r(-.6, .6)]); } cut(6);
  for (let k = 0; k < 7; k++) b.geo(new T.OctahedronGeometry(.11), { c: ['#ff3a6a', '#4de8ff', '#7dffb0', '#c07bff'][k % 4], r: .15, m: .2, e: .6, flat: 1 }, r(-.48, .48), .86, r(-.25, .25), [r(3), r(3), 0]); cut(5);
  // lid: half barrel with lining, bands and the big lock
  b.geo(new T.CylinderGeometry(.5, .5, 1.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), LW, 0, HY, 0, null, [1, .86, 1]); cut(1); b.box(1.36, .03, .86, { ...IN, id: 2 }, 0, .755, 0, null, 0); cut(3);
  for (const x of [-.6, 0, .6]) b.geo(new T.TorusGeometry(.5, .06, 5, 14, Math.PI).rotateY(Math.PI / 2), LG, x, HY + .01, 0, null, [1.35, .87, 1]); for (const s of [-1, 1]) b.box(1.5, .07, .07, LG, 0, .78, s * .49, null, .02);
  b.box(.42, .44, .12, LG, 0, .68, .54, null, .06); cut(2); b.geo(new T.OctahedronGeometry(.11), { c: '#6dffb4', r: .1, e: 1.3, id: 2, flat: 1 }, 0, .78, .61, null, [1, 1, .6]); cut(4); b.cyl(.045, .045, .14, 8, { ...DK, id: 2 }, 0, .62, .56, [Math.PI / 2, 0, 0]); b.box(.04, .12, .14, { ...DK, id: 2 }, 0, .55, .56, null, 0);
  cut(0);
  for (let k = 0; k < 26; k++) { // each flying piece: speed x y z, seed
    if (k % 5 < 3) { b.cyl(.13, .13, .045, 10, { c: '#ffd23c', r: .2, m: .7, e: .4, id: 3 }, 0, 0, 0); b.cyl(.085, .085, .052, 8, { c: '#fff0a0', r: .25, m: .6, e: .5, id: 3 }, 0, 0, 0); } else b.geo(new T.OctahedronGeometry(.14), { c: ['#ff2f62', '#36dcff', '#57ff9c', '#b45cff'][(k * 3 >> 1) % 4], r: .12, m: .2, e: .8, id: 3, flat: 1 }, 0, 0, 0, null, [.85, 1.15, .85]);
    const a = k * 2.4, s = r(.5, 1.75); add(b.build(), [Math.cos(a) * s, r(3.6, 6.2), Math.sin(a) * s * .8 + .3, r()]);
  }
  { const J = { c: '#22e892', g: '#047040', r: .05, m: .2, e: .22, id: 4, flat: 1 }; b.geo(new T.CylinderGeometry(.2, .36, .16, 8), { ...J, c: '#b4ffdc', g: '#2ee89a', e: .4 }, 0, .15, 0); b.geo(new T.CylinderGeometry(.36, .02, .42, 8), J, 0, -.14, 0); add(b.build(), [0, 0, 0, 0]); }
  const uC = { value: new T.Vector4(0, 0, -1, 0) }, uG = { value: 1 }, uk = { ...lookUniforms(), uMe: { value: new T.Vector3(1, .5, .02) }, uShp: { value: new T.Vector4(1, 1, 1, 0) }, uFl: { value: 1 } }; // lid angle, jewel height, seconds since the leap, jewel size · seam glow
  const m = new T.Mesh(mergeGeometries(P, false), propMaterial({ key: 'chest', uniforms: { uC, uG, ...uk }, vp: 'attribute vec4 aL;uniform vec4 uC,uLa,uShp;uniform float uTime,uFl;varying float vRo;mat3 rA(vec3 a,float g){float c=cos(g),s=sin(g),t=1.-c;return mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c);}', fp: 'uniform float uG;uniform vec3 uMe;uniform sampler2D uNoise;varying float vRo;vec3 ce;' + GLSL_LOOK,
    vm: `mat3 cR=mat3(1.);float ci=aMat.w;vRo=ci<2.5?aL.x:ci<3.5?(aMat.y>.5?6.:5.):7.;vec3 h=vec3(0.,${HY.toFixed(3)},${HZ.toFixed(3)});
if(uLa.w>.5&&ci<2.5){ // the build of the look
 vec3 q=transformed;if(vRo>7.5)q.y+=max(abs(q.x)-.78,0.)*sin(uTime*7.)*.34*uFl;float up=ci>1.5?1.:clamp(q.y/h.y,0.,1.),w=1.+uShp.w*(up-.4);
 q.y=ci>1.5?h.y*uShp.y+(q.y-h.y)*uShp.z:q.y*uShp.y;q.x*=uShp.x*w;q.z*=w;transformed=q;h.y*=uShp.y;h.z*=w;}
if(ci>1.5&&ci<2.5){cR=rA(vec3(1.,0.,0.),-uC.x);transformed=cR*(transformed-h)+h;}
else if(ci>2.5&&ci<3.5){float ct=uC.z-aL.w*.45;float k=ct<=0.?0.:smoothstep(0.,.1,ct)*smoothstep(1.55,1.15,ct);cR=rA(normalize(vec3(sin(aL.w*40.),.6,cos(aL.w*31.))),ct*(6.+aL.w*7.));transformed=cR*transformed*k+vec3(aL.x*ct,.8+aL.y*ct-4.6*ct*ct,aL.z*ct);}
else if(ci>3.5){cR=rA(vec3(0.,1.,0.),uTime*3.2);transformed=cR*transformed*uC.w+vec3(0.,uC.y,0.);}
if(ci>1.5){transformedNormal=normalize(normalMatrix*(cR*objectNormal));vNormal=transformedNormal;}`,
    fc: `ce=vec3(0.);if(uLa.w>.5&&vRo>.5){float R=floor(vRo+.5),l=dot(diffuseColor.rgb,vec3(.3,.55,.15));
 if(R<1.5||R>7.5){vec4 nz=texture2D(uNoise,vLoc.xy*.21+vLoc.z*.16);float hh=clamp(.3+l*1.55+(nz.b-.5)*.4,.1,1.05);vec3 s=skin(uLa.rgb*(.16+l*2.2),hh,vec2(vLoc.x*.4+vLoc.z*.25,vLoc.y*1.7+vLoc.z*.8),40.,nz.br,uTime);diffuseColor.rgb=min(s,vec3(1.))*.7;ce=s*(uLb.w>.5?.2:.06)+max(s-.9,vec3(0.))*.5;}
 else if(R<2.5)diffuseColor.rgb=uMe*(.22+l*1.3);
 else if(R<3.5)diffuseColor.rgb=uLb.rgb*(l*1.6+.02);
 else if(R<4.5)diffuseColor.rgb=uLb.rgb*.8+.1;
 else if(R<5.5)diffuseColor.rgb=mix(uLa.rgb,uLb.rgb,step(.5,fract(vColor.r*3.1+vColor.b*1.7)))*(.55+.5*l);
 else if(R<6.5)diffuseColor.rgb=mix(vec3(1.,.53,.02),uMe,.75)*(.3+l*1.1);
 else diffuseColor.rgb=uLb.rgb*(l*1.5+.12);}`,
    fe: 'if(vMat.w>.5&&vMat.w<1.5)em*=uG;if(uLa.w>.5&&vRo>.5){totalEmissiveRadiance+=ce+diffuseColor.rgb*em;em=0.;}' }));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m);

  // fan of light out of the box (only its far half, so that the loot stays crisp), and a star behind the jewel (part 1)
  const cone = new T.CylinderGeometry(1.5, .62, 3.1, 20, 1, true); cone.translate(0, 1.55, 0); const star = new T.PlaneGeometry(2, 2); star.setIndex([0, 1, 2, 2, 1, 3]); const mark = (g, v) => { g.deleteAttribute('normal'); g.setAttribute('aS', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const uR = { value: new T.Vector4(0, 0, 0, 0) }, uJ = { value: new T.Vector3() }, uA = { value: new T.Vector4(0, 0, 0, 0) }, uSg = { value: new T.Vector4(0, 6, 1, 0) }; // light, star, height, sign · jewel in the world · the sign behind the chest: place and size · which sign, how many fold, speed
  const rays = new T.Mesh(mergeGeometries([mark(cone, 0), mark(star, 1), mark(star.clone(), 2)], false), new T.ShaderMaterial({ uniforms: { uR, uJ, uA, uSg, uLa: uk.uLa, uLb: uk.uLb, uTime: U.uTime }, transparent: true, depthWrite: false, side: T.BackSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
    vertexShader: 'attribute float aS;uniform vec4 uR,uA;uniform vec3 uJ;varying vec2 q;varying float s;void main(){s=aS;q=uv;if(aS<.5){vec3 p=position;p.y*=uR.z;p.z*=.72;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}else if(aS>1.5){q=position.xy;vec4 c=viewMatrix*vec4(uA.xyz,1.);c.xy+=position.xy*uA.w;c.z-=1.2;gl_Position=projectionMatrix*c;}else{q=position.xy;vec4 c=viewMatrix*vec4(uJ,1.);c.xy+=position.xy*2.5*uR.y;c.z-=.7;gl_Position=projectionMatrix*c;}}',
    fragmentShader: `uniform vec4 uR,uSg,uLa,uLb;uniform float uTime;varying vec2 q;varying float s;${GLSL_SIGN}void main(){float a;vec3 col;bool L=uLa.w>.5;
if(s<.5){float x=q.x*6.2832,st=.5+.5*sin(x*7.+uTime*1.7)*sin(x*11.-uTime*2.3);a=(1.-q.y)*(1.-q.y)*(.12+.6*st)*uR.x;col=mix(vec3(1.5,1.2,.55),vec3(1.4,.62,.1),q.y);if(L)col=mix(uLb.rgb*1.1+.35,uLa.rgb*1.3,q.y);}
else if(s>1.5){float r=length(q);a=(sign2(q,uSg.x,uSg.y,uTime*uSg.z)*.8+.3*pow(max(1.-r,0.),2.))*uR.w;col=mix(uLb.rgb,uLa.rgb,smoothstep(.3,.95,r))*1.2+.12;}
else{float r=length(q),g=atan(q.y,q.x),st=pow(.5+.5*sin(g*6.+uTime*.9),3.)*.7+pow(.5+.5*sin(g*10.-uTime*1.3),4.)*.5;a=clamp(1.-r,0.,1.);a=a*a*(st+.25)*uR.y+exp(-r*r*26.)*uR.y*.55;col=mix(vec3(1.3,1.15,.7),vec3(.6,1.35,.7),r);if(L){col=mix(uLb.rgb*1.2+.35,uLa.rgb*1.3,r);a+=sign2(q,uSg.x,uSg.y,uTime*uSg.z)*uR.y*.55;}}
if(a<.004)discard;
gl_FragColor=vec4(col*min(a,1.),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.a=0.;}` }));
  rays.frustumCulled = false; rays.visible = false; rays.renderOrder = 6; scene.add(rays);

  // ---------- what a look adds: one piece for the lid, one for the sides (they run on the program of the chest), and solid things that circle while it waits and fly out in their own way when it opens ----------
  const piece = (f) => { P.length = 0; f(b, cut); const g = mergeGeometries(P, false); P.length = 0; return g; }, tops = TOP.map((f) => f && piece(f)), sides = SIDE.map((f) => f && piece(f)), extra = (g) => { const e = new T.Mesh(g, m.material); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.visible = false; m.add(e); return e; }, top = extra(tops[1]), side = extra(sides[1]);
  const uOb = { value: new T.Vector4(-1, 1, 1, 6) }, uBx = { value: new T.Vector4() }, uWay = { value: 0 }, orbs = orbitSet(48), orb = new T.Mesh(orbs.star, new T.ShaderMaterial({ uniforms: { uOb, uBx, uWay, uLa: uk.uLa, uLb: uk.uLb, uTime: U.uTime },
    vertexShader: /* glsl */`uniform vec4 uOb,uBx;uniform float uTime,uWay;attribute vec4 aO;varying vec3 vN,vW;varying vec2 vO;
vec3 rot(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
void main(){float s,a=aO.x,i=floor(aO.x/2.399963+.5),spin=uTime*uOb.z*(1.4+2.*aO.z)+a*5.;vec3 c=uBx.xyz;
 if(uOb.x<0.){if(i>=uOb.w){gl_Position=vec4(2.,2.,2.,1.);return;}a+=uTime*(.8+.5*aO.z)*uOb.z;float R=1.65+.4*aO.z;c+=vec3(cos(a)*R,1.+.7*sin(a*2.+aO.y*6.)+.5*aO.y,sin(a)*R);s=aO.w*.22*uBx.w;}
 else{float t=uOb.x-aO.z*.3;s=aO.w*.4*smoothstep(0.,.12,t)*smoothstep(1.95,1.3,t);t=max(t,0.);c.y+=1.;spin+=t*5.;
  vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  if(uWay<.5){float R=1.4+2.4*aO.z;c+=vec3(cos(a)*R*t,(4.8+3.6*aO.y)*t-4.3*t*t,sin(a)*R*t);} // a fountain
  else if(uWay<1.5){a+=t*3.4;float R=t*(1.9+1.5*aO.y);c+=vec3(cos(a)*R,t*(1.6+2.2*aO.z),sin(a)*R*.7);} // a spiral
  else if(uWay<2.5){float e=1.-exp(-t*2.8),q=mod(i,2.);a=i*.392699+t*(q>.5?.7:-.7);c+=(r*cos(a)+u*sin(a))*e*(q>.5?3.9:2.6)+u*.8*e;} // two wreaths
  else{float up=min(t/.42,1.),e=1.-exp(-max(t-.42,0.)*3.6),z=aO.y*2.-1.,w=sqrt(max(1.-z*z,0.));c+=vec3(0.,up*(2.-up)*2.6,0.)+vec3(cos(a)*w,z,sin(a)*w)*e*(2.9+aO.z)-vec3(0.,1.1*e*e,0.);s*=mix(.55,1.,e);} // a firework
 }
 s*=uOb.y;vec3 x=normalize(vec3(sin(aO.x*3.)*.6,1.,cos(aO.x*5.)*.6));vN=rot(normal,x,spin);vW=c+rot(position,x,spin)*s;vO=vec2(aO.y,.4+.3*sin(uTime*4.+aO.x*7.));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: GLSL_ORB + 'void main(){vec3 col=orbCol();gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  orb.frustumCulled = false; orb.visible = false; orb.renderOrder = 1; scene.add(orb);
  let q = 'high', n = 0, want = 0, calm = false, look = null;
  // which look; only between two chests
  const dress = (k) => {
    n = k; const L = look = chestLook(k); wear(uk, L); top.visible = !!(L && L.top); side.visible = !!(L && L.side); uSg.value.set(L ? L.sign : 0, L ? L.fold : 6, calm ? .15 : .5, 0); uk.uShp.value.set(...(L ? L.build : [1, 1, 1, 0])); uk.uFl.value = calm ? 0 : 1; orb.visible = false; if (!L) return;
    uk.uMe.value.set(...L.metal); if (L.top) top.geometry = tops[L.top]; if (L.side) side.geometry = sides[L.side]; uWay.value = L.way; uOb.value.set(-1, 1 + Math.min(.25, k * .012), calm ? .3 : 1, q === 'low' ? Math.min(4, L.idle) : L.idle); orb.geometry = orbs[L.shape];
  };
  const swarm = (t, x, y, z, s) => { const flying = t >= 0; orb.visible = !!look && s > .01; if (!orb.visible) return; uOb.value.x = flying ? t : -1; uBx.value.set(x, y, z, s); orb.geometry.instanceCount = flying ? Math.min(look.many, q === 'low' ? 14 : q === 'medium' ? 28 : 48) : uOb.value.w; };

  let on = false, show = 0, shake = 0, x = 0, y = 0, z = 0, o = -1, ox = 0, oy = 0, oz = 0, tx = 0, tz = 0, rat = 0, knock = 0;
  const open = () => { if (o >= 0 && o < SHOW) return; o = 0; ox = x; oy = y; oz = z; show = 0; tx = Math.max(-7.6, Math.min(3.2, x + (x > -2.6 ? -4.4 : 4.4))); tz = Math.min(6.6, Math.max(4.6, z + 3.6)); }; // beside the scoop and in front of the hill, so the gauge stays free
  return {
    get look() { return look; }, setQuality(k) { q = k; dress(n); }, warm(on) { m.visible = orb.visible = rays.visible = on; }, // for compiling
    mesh: m, open, // the leap starts by itself when the chest goes while it is being dug at; open() starts it by hand
    set(s) { const was = on; on = !!s.on; if (on && !was) { want = s.n | 0; calm = !!s.calm; } if (was && !on && s.shake > 0 && show > .4) open(); if (on && (!was || Math.abs(s.x - x) + Math.abs(s.z - z) > .5)) show = 0; shake = s.shake || 0; if (on) { x = s.x; y = s.y; z = s.z; } },
    update(dt, t) {
      if (o >= 0) {
        o += dt; if (o >= SHOW) { o = -1; rays.visible = orb.visible = false; m.visible = false; return; }
        const f = ss(.12, .62, o), u = o - .5, lid = u < 0 ? .25 * ss(.05, .12, o) * Math.abs(Math.sin(o * 60)) : 1.78 * (1 - Math.exp(-u * 8) * Math.cos(u * 15)), end = ss(SHOW - .38, SHOW, o), sq = o < .14 ? Math.sin(o / .14 * 3.14) * .3 : Math.exp(-Math.max(0, u) * 7) * Math.sin(Math.max(0, u) * 24) * .16;
        const s = 1.45 * (1 + .28 * f) * (1 - end); m.visible = true; m.position.set(lerp(ox, tx, f), lerp(oy + .25, 1.5, f) + Math.sin(f * 3.14) * 2.2 + Math.sin(Math.max(0, u) * 3.4) * .1 + end * .8, lerp(oz, tz, f)); m.scale.set(s * (1 + sq * .5), s * (1 - sq), s * (1 + sq * .5));
        m.rotation.set(f * .16, .1 + (1 - f) * -6.03 + end * 3, Math.sin(o * 50) * .1 * (1 - f) + Math.sin(u * 2.4) * .05 * f, 'YXZ');
        const j = ss(.58, 1.15, o), jy = .8 + j * 1.15 + Math.sin(o * 4) * .05 * j; uC.value.set(lid, jy, u, ss(.55, .85, o) * 1.5); uG.value = 2.4 * (1 - ss(.5, .8, o)) + .1;
        const a = ss(.46, .6, o) * (1 - ss(SHOW - .7, SHOW - .15, o)); rays.visible = a > .003; m.updateMatrixWorld(); rays.position.set(0, .72, 0).applyMatrix4(m.matrixWorld); rays.quaternion.copy(m.quaternion); rays.scale.setScalar(s); uR.value.set(a * (.75 + .5 * Math.exp(-Math.max(0, u) * 5)), a * ss(.6, .95, o), .3 + .7 * ss(.46, .85, o), 0); uJ.value.set(0, jy, 0).applyMatrix4(m.matrixWorld);
        if (look) { const g = 1 - ss(.3, .6, o); uA.value.set(m.position.x, m.position.y + .9, m.position.z, 2.5); uR.value.w = g * .6; if (g > .003) rays.visible = true; if (u > 0) swarm(u, m.position.x, m.position.y, m.position.z, 1); else orb.visible = false; } return;
      }
      if (want !== n && show < .1) dress(want);
      show = damp(show, on ? 1 : 0, on ? 5 : 16, dt); m.visible = show > .02; if (!m.visible) { if (look) rays.visible = orb.visible = false; return; }
      const j = shake > 0 ? 1 : 0; rat += dt; const c = rat % 3.1, kn = c < .55 ? Math.abs(Math.sin(c * 17.1)) * (1 - c / .55) : 0; knock = damp(knock, j ? .2 + .16 * Math.sin(t * 57) : kn * .3, 26, dt); uC.value.set(knock, .8, -1, 0); uG.value = 1 + knock * 5 + Math.sin(t * 4) * .15;
      m.position.set(x + Math.sin(t * 61) * .05 * j, y - .65 + show * .9 + Math.sin(t * 2.4) * .05 + kn * .1, z); const s = 1.45 * (.4 + .6 * show); m.scale.set(s, s * (1 + kn * .07), s);
      m.rotation.set(Math.sin(t * 47) * .06 * j, .35 + Math.sin(t * .9) * .25, Math.sin(t * 2.1) * .06 + Math.sin(t * 53) * .09 * j + Math.sin(c * 34) * .05 * (c < .55 ? 1 : 0), 'YXZ');
      if (look) { uA.value.set(m.position.x, m.position.y + .9, m.position.z, 2.5 * (.4 + .6 * show)); uR.value.set(0, 0, 1, show * (.8 + knock * .6)); rays.visible = true; swarm(-1, m.position.x, m.position.y, m.position.z, show); }
    },
  };
}

import * as T from 'three';
import { SUN } from './terrain.js';
import { clamp, damp, lerp, rng, ss } from './util.js';
import { U } from './lit.js';
import { birdLook, lookUniforms, wear, orbitSet, GLSL_LOOK, GLSL_ORB, GLSL_SIGN } from '../fx/looks.js';

// The fire bird that crosses the mine. One skinned mesh of real feathers (eleven bones, posed here, bent in the shader), flames on the wing edges,
// seven burning plumes that are dragged behind on a rope, embers, and a halo that darkens the picture behind it so that it reads over bright lava too.
// With every ten birds caught it wears a new look (looks.js): colours, build, more wings, young ones behind it, a sign of light, things that circle. Look 0 is the bird as it was drawn.
// Local space: beak +z, up +y, wings along x; so ry = atan2(vx, vz) of the flight.
const SIZE = 1.08, BODY = 0, NECK = 1, HEAD = 2, JAW = 3, FAN = 4, ARM = 5, NB = 11; // ARM + side * 3: upper arm, forearm, hand
const NODES = 26, LINK = .4, EMB = 72, LIFE = 1.9;
const J = { sh: [.3, .1, .42], el: [1.12, .1, .06], wr: [2.02, .1, .62], tip: [2.75, .08, .46], neck: [0, .16, .72], head: [0, .98, 1.5], jaw: [0, .98, 1.72], fan: [0, .04, -.95] };
const JR = [J.sh, J.el, J.wr], JL = JR.map(([x, y, z]) => [-x, y, z]);
const V3 = (a) => new T.Vector3(...a), mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// colours from hot (0, breast) to cold (1, tips); looks bring others
const HEAT = [[1.7, 1.25, .55], [1.55, .68, .06], [1.3, .2, .01], [.78, .02, .014], [.46, .008, .09], [.3, .04, .85], [.12, .5, 1.9]];
const RAMP = /* glsl */`
uniform vec3 uR[7];
vec3 ramp(float h){h=clamp(h,0.,1.);
 vec3 c=mix(uR[0],uR[1],smoothstep(0.,.17,h));
 c=mix(c,uR[2],smoothstep(.17,.38,h));
 c=mix(c,uR[3],smoothstep(.38,.6,h));
 c=mix(c,uR[4],smoothstep(.6,.8,h));
 c=mix(c,uR[5],smoothstep(.8,.92,h));
 return mix(c,uR[6],smoothstep(.92,1.,h));}
`;
const OUT = 'gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', BLEND = OUT + 'gl_FragColor=vec4(gl_FragColor.rgb*al,al*(1.-add));\n';
const BONE = /* glsl */`
uniform mat4 uB[${NB}];uniform vec4 uBend,uShp;uniform float uTime;attribute vec4 aF,aB,aC;
// uShp: span, tail, crest, sweep; the joints in set() follow the same rule
vec3 shp(vec3 p){float x=abs(p.x);p.z+=(uShp.y-1.)*min(p.z+.95,0.)-uShp.w*max(x-.4,0.);p.y+=(uShp.z-1.)*max(p.y-1.2,0.);p.x+=(uShp.x-1.)*sign(p.x)*max(x-.3,0.);return p;}
vec3 pose(vec3 p,inout vec3 n){
 p=shp(p);
 float u2=aF.x*aF.x,w=aB.w*u2,s=aF.z*40.;
 p.y+=w*(uBend.x+.05*sin(uTime*9.+s));p.z-=w*uBend.z;
 float q=aC.w*u2;p.x+=q*sin(uTime*3.1+s*.3-aF.x*2.5)*.22;p.y+=q*(sin(uTime*2.6+s-aF.x*2.)*.16+uBend.w*.4);
 p+=n*uBend.y*(w+q)*(.5+fract(s*1.7));
 mat4 m=uB[int(aB.x+.5)]*aB.z+uB[int(aB.y+.5)]*(1.-aB.z);n=mat3(m)*n;return (m*vec4(p,1.)).xyz;}
`;
const blend = { transparent: true, depthWrite: false, forceSinglePass: true, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

function birdGeometry() {
  const P = [], N = [], F = [], B = [], C = [], I = [], tips = [], r = rng(907), S = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
  let nv = 0; const put = (p, m, f, b, k) => { P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); F.push(...f); B.push(...b); C.push(...k); return nv++; };
  const US = [0, .2, .44, .67, .86, 1], US3 = [0, .34, .72, 1];
  // o: p root, d direction, n up side, L, W, bones a b w, heat h0..h1, flex, soft, camber, curl, ao, tail (flame at the tip)
  const feather = (o) => {
    const d = o.d.clone().normalize(), up = o.n.clone().addScaledVector(d, -o.n.dot(d)).normalize(), us = o.lite ? US3 : US, seed = r(), base = nv, cam = o.cam ?? .28; S.crossVectors(d, up);
    for (const u of us) {
      const w = o.W * (.42 + .58 * ss(0, .3, u)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - .32) / .68), o.sharp ?? 2.4)));
      c.copy(o.p).addScaledVector(d, o.L * u).addScaledVector(up, (o.curl || 0) * o.L * u * u);
      for (const v of [-1, 0, 1]) { n.copy(up).addScaledVector(S, v * .55).normalize(); const q = c.clone().addScaledVector(S, v * w).addScaledVector(up, -cam * w * v * v); put(q, n, [u, v, seed, 0], [o.a, o.b ?? o.a, o.w ?? 1, (o.flex ?? 0) * o.L], [lerp(o.h0, o.h1, u), o.ao ?? .62, o.L, (o.soft || 0) * o.L]); }
    }
    for (let i = 0; i < us.length - 1; i++) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    if (o.tail) tips.push({ p: o.p.clone().addScaledVector(d, o.L * .72).addScaledVector(up, (o.curl || 0) * o.L * .5), d, up, L: o.tail, W: o.W, a: o.a, b: o.b ?? o.a, w: o.w ?? 1, f: (o.flex ?? 0) * o.L, seed, h: o.h1 });
  };
  // tube through rings [x,y,z,rx,ry, boneA,boneB,w, heat]
  const tube = (R, seg, kind = 1, ao = .3) => {
    const base = nv, t = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3();
    R.forEach((q, i) => {
      const a = R[Math.max(0, i - 1)], e = R[Math.min(R.length - 1, i + 1)]; t.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize(); const side = Math.abs(t.x) > .7; X.set(side ? 0 : 1, 0, side ? 1 : 0); X.addScaledVector(t, -X.dot(t)).normalize(); Y.crossVectors(t, X);
      for (let k = 0; k <= seg; k++) { const g = k / seg * 6.28319, x = Math.cos(g), y = Math.sin(g); n.set(0, 0, 0).addScaledVector(X, x / q[3]).addScaledVector(Y, y / q[4]).normalize(); c.set(q[0], q[1], q[2]).addScaledVector(X, x * q[3]).addScaledVector(Y, y * q[4]); put(c, n, [i / (R.length - 1), k / seg, .5, kind], [q[5], q[6], q[7], 0], [q[8], ao, 1, 0]); }
    });
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  tube([[0, .05, -1.12, .07, .06, 4, 0, .6, .34], [0, .03, -.86, .2, .17, 0, 0, 1, .4], [0, .0, -.45, .33, .3, 0, 0, 1, .34], [0, -.02, 0, .41, .39, 0, 0, 1, .25], [0, .02, .38, .42, .42, 0, 0, 1, .18], [0, .13, .7, .33, .35, 0, 1, .75, .16], [0, .33, .95, .235, .26, 1, 0, .75, .2], [0, .56, 1.14, .185, .2, 1, 1, 1, .3], [0, .78, 1.28, .165, .18, 1, 2, .8, .38], [0, .93, 1.4, .185, .19, 2, 1, .7, .36]], 14);
  tube([[0, .97, 1.2, .05, .05, 2, 2, 1, .44], [0, 1.0, 1.3, .21, .2, 2, 2, 1, .4], [0, 1.03, 1.46, .275, .26, 2, 2, 1, .3], [0, 1.02, 1.62, .235, .215, 2, 2, 1, .2], [0, .99, 1.75, .14, .13, 2, 2, 1, .12], [0, .98, 1.81, .05, .05, 2, 2, 1, .1]], 14, 1, .15);
  tube([[0, 1.02, 1.66, .135, .1, 2, 2, 1, 0], [0, 1.025, 1.82, .1, .085, 2, 2, 1, .3], [0, .995, 1.98, .062, .06, 2, 2, 1, .6], [0, .92, 2.09, .028, .035, 2, 2, 1, .9], [0, .83, 2.12, .004, .004, 2, 2, 1, 1]], 8, 3); // hooked beak
  tube([[0, .93, 1.66, .1, .05, 3, 3, 1, .2], [0, .92, 1.8, .07, .04, 3, 3, 1, .4], [0, .9, 1.96, .01, .01, 3, 3, 1, .8]], 8, 3);
  for (const s of [-1, 1]) { const g = new T.SphereGeometry(1, 10, 8), p = g.attributes.position, m = g.attributes.normal, base = nv; for (let i = 0; i < p.count; i++) put(c.set(s * (.205 + p.getX(i) * .06), 1.075 + p.getY(i) * .085, 1.575 + p.getZ(i) * .105), n.set(m.getX(i), m.getY(i), m.getZ(i)), [p.getZ(i) * .5 + .5, p.getY(i), .5, 2], [2, 2, 1, 0], [0, 0, 1, 0]); for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); }

  // body plumage: rows of small feathers that lie back over neck, breast and rump
  for (let k = 0; k < 7; k++) for (let i = -3; i <= 3; i++) { // mantle over the back
    const z = .62 - k * .23, a = i * .36 + (k % 2 ? .18 : 0), R = .4 * (1 - Math.max(0, k - 3) * .13); if (Math.abs(a) > 1.2) continue;
    feather({ p: new T.Vector3(Math.sin(a) * R, .02 + Math.cos(a) * R * .96, z), d: new T.Vector3(Math.sin(a) * .16, .04, -1), n: new T.Vector3(Math.sin(a), Math.cos(a), 0), L: .5, W: .15, a: 0, h0: .16 + k * .03, h1: .42 + k * .04, lite: true, soft: .12, ao: .5 });
  }
  for (let k = 0; k < 6; k++) for (let i = -2; i <= 2; i++) { // mane down the neck
    const t = k / 5, q = mix3([0, .3, .72], [0, 1.08, 1.34], t), a = i * .52 + (k % 2 ? .26 : 0), R = lerp(.24, .17, t); if (Math.abs(a) > 1.2) continue;
    feather({ p: new T.Vector3(Math.sin(a) * R, q[1] + Math.cos(a) * R * .75, q[2] - Math.cos(a) * R * .55), d: new T.Vector3(Math.sin(a) * .6, .22, -1), n: new T.Vector3(Math.sin(a), 1, -.2), L: lerp(.62, .44, t), W: .12, a: 1, b: t > .7 ? 2 : 0, w: t > .7 ? .4 : lerp(.55, 1, t / .7), h0: .26, h1: .8, lite: true, soft: .5, ao: .5 });
  }
  for (let i = -3; i <= 3; i++) { const a = i / 3; feather({ p: new T.Vector3(a * .12, 1.2 - Math.abs(a) * .05, 1.42 - Math.abs(a) * .04), d: new T.Vector3(a * .7, 1.5 - Math.abs(a) * .5, -.62), n: new T.Vector3(0, .5, 1), L: 1.5 - Math.abs(a) * .5, W: .125, a: 2, h0: .16, h1: 1.04, soft: .6, curl: -.42, sharp: 7, cam: .2 }); } // crest
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) feather({ p: new T.Vector3(s * .19, 1.1 - i * .1, 1.5 - i * .04), d: new T.Vector3(s * (.34 + i * .1), .3 - i * .25, -1), n: new T.Vector3(s, .4, 0), L: .62 - i * .14, W: .085, a: 2, h0: .5, h1: .86, soft: .35, ao: .1 }); // streaks behind the eyes
  for (let i = -4; i <= 4; i++) { const a = i / 4; feather({ p: V3(J.fan).add(new T.Vector3(a * .13, -.02 - Math.abs(a) * .03, .12)), d: new T.Vector3(a * .72, .02, -1), n: new T.Vector3(a * .1, 1, 0), L: 1.75 - Math.abs(a) * .5, W: .2, a: 4, h0: .3, h1: .97, soft: .35, curl: .06, flex: .2, tail: .8 }); }

  const wingAt = I.length;
  // wings: marginal, lesser, median, greater coverts, then the flight feathers; every row starts brighter than the tips of the row above it
  for (const s of [-1, 1]) {
    const A = ARM + (s > 0 ? 3 : 0), m = (p) => new T.Vector3(p[0] * s, p[1], p[2]), up = new T.Vector3(0, 1, 0);
    // point on the arm line 0..3 (shoulder, elbow, wrist, tip) with its bones, blended near the joints
    const on = (t) => { const L = [J.sh, J.el, J.wr, J.tip], i = Math.min(2, Math.floor(t)), f = t - i, p = mix3(L[i], L[i + 1], f), near = f < .22 && i > 0 ? [A + i - 1, .5 - f / .44] : f > .78 && i < 2 ? [A + i + 1, (f - .78) / .44] : i === 0 && f < .4 ? [BODY, .75 - f * 1.8] : [A + i, 0]; return { p, a: A + i, b: near[0], w: 1 - near[1] }; };
    const dir = (deg) => new T.Vector3(Math.sin(deg / 57.296) * s, 0, -Math.cos(deg / 57.296));
    const row = (n, t0, t1, a0, a1, L, W, dz, y, h0, h1, x = {}) => { for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0, t = lerp(t0, t1, f), q = on(Math.min(2.999, t)); feather({ p: m([q.p[0], q.p[1] + y + i * .004, q.p[2] + dz]), d: dir(lerp(a0, a1, x.pow ? Math.pow(f, x.pow) : f)), n: new T.Vector3(s * .06, 1, .05), L: typeof L === 'function' ? L(f) : L, W, a: q.a, b: q.b, w: q.w, h0, h1, ...x }); } };
    row(5, .08, .82, -16, -6, (f) => .95 + f * .32, .22, -.04, 0, .36, .86, { flex: .22 }); // inner wing
    row(9, .98, 1.94, -5, 11, (f) => 1.42 + f * .22, .2, -.03, .012, .36, .97, { flex: .34, tail: .8 }); // secondaries
    row(10, 2.02, 2.99, 13, 82, (f) => 1.78 + Math.sin(f * 2.5) * .72 - f * .2, .185, -.02, .03, .34, 1.02, { flex: .5, tail: 1.1, curl: .05, pow: .95 }); // primaries
    row(13, .2, 2.0, -12, 13, .78, .17, .0, .05, .24, .66, { flex: .1 }); row(8, 2.06, 2.96, 18, 74, .95, .15, .02, .07, .24, .7, { flex: .16 }); // greater coverts
    row(15, .16, 2.94, -10, 62, .5, .145, .05, .095, .16, .5, { flex: .04, lite: true, pow: 1.6 });
    row(16, .1, 2.9, -8, 56, .33, .125, .1, .125, .1, .34, { lite: true, pow: 1.6 });
    row(15, .14, 2.96, -4, 60, .2, .1, .155, .13, .02, .24, { lite: true, pow: 1.6, cam: .5 });
    tube([.02, .5, .95, 1.4, 1.9, 2.2, 2.7, 2.99].map((t, i) => { const q = on(t), R = [.2, .15, .125, .11, .125, .095, .06, .02][i]; return [q.p[0] * s, q.p[1] + .03, q.p[2] + .06, R, R * .8, q.a, q.b, q.w, .12 + i * .015]; }), 7, 1, .1);
    feather({ p: m([J.wr[0], .15, J.wr[2] + .08]), d: dir(98), n: up, L: .55, W: .09, a: A + 2, h0: .02, h1: .5, flex: .1, curl: .1 }); // alula, the thumb of the wing
  }
  const g = new T.BufferGeometry(), f = (a, k) => new T.Float32BufferAttribute(a, k); g.userData.wings = wingAt; g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('aF', f(F, 4)); g.setAttribute('aB', f(B, 4)); g.setAttribute('aC', f(C, 4)); g.setIndex(I); return { g, tips };
}

// flames that lick off the tips of the flight feathers; same bones, so they never come loose
function flameGeometry(tips) {
  const P = [], D = [], F = [], B = [], C = [], I = [], S = new T.Vector3(), R = 5; let nv = 0;
  for (const o of tips) { S.crossVectors(o.d, o.up); const base = nv; for (let i = 0; i <= R; i++) for (const v of [-1, 1]) { P.push(o.p.x + S.x * v * o.W * 1.15, o.p.y, o.p.z + S.z * v * o.W * 1.15); D.push(o.d.x, o.d.y, o.d.z); F.push(i / R, v, o.seed, o.L); B.push(o.a, o.b, o.w, o.f); C.push(o.h, 0, 0, 0); nv++; } for (let i = 0; i < R; i++) { const a = base + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry(), f = (a, k) => new T.Float32BufferAttribute(a, k); g.setAttribute('position', f(P, 3)); g.setAttribute('aD', f(D, 3)); g.setAttribute('aF', f(F, 4)); g.setAttribute('aB', f(B, 4)); g.setAttribute('aC', f(C, 4)); g.setIndex(I); return g;
}

// long plumes: [length share, side offset, phase, width]; the inner ones are drawn last
const PLUMES = [[.56, -1.5, .4, .24], [.56, 1.5, 2.9, .24], [.74, -.98, 1.7, .28], [.74, .98, 4.4, .28], [.88, -.48, 3.1, .31], [.88, .48, 5.6, .31], [1, 0, 0, .36]], ROWS = 44;
function plumeGeometry() {
  const F = [], G = [], I = []; let nv = 0;
  for (const [len, off, ph, w] of PLUMES) { const base = nv; for (let i = 0; i <= ROWS; i++) for (const v of [-1, 1]) { F.push(i / ROWS, v, ph, len); G.push(off, w, 0); nv++; } for (let i = 0; i < ROWS; i++) { const a = base + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(G, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(F, 4)); g.setIndex(I); return g;
}

export function createPhoenix(scene) {
  const { g, tips } = birdGeometry(), root = new T.Matrix4(), bones = Array.from({ length: NB }, () => new T.Matrix4()), nodes = Array.from({ length: NODES }, () => new T.Vector3());
  const un = { uTime: U.uTime, uNoise: U.uNoise, uB: { value: bones }, uBend: { value: new T.Vector4() }, uK: { value: 0 }, uHurt: { value: 0 }, uDrift: { value: new T.Vector3() }, uN: { value: nodes }, uPos: { value: new T.Vector3() }, uSun: { value: SUN }, uLavaB: U.uLavaB, uLoft: { value: 1 }, uClock: { value: 0 },
    uR: { value: HEAT.map(V3) }, uShp: { value: new T.Vector4(1, 1, 1, 0) }, uGl: { value: new T.Vector3(.62, .2, .05) }, uDk: { value: new T.Vector3(.045, .008, .05) }, uSg: { value: new T.Vector4(0, 6, 1, 0) }, uOb: { value: new T.Vector4(0, 1, 1, 0) }, ...lookUniforms() };
  const mesh = (geo, mat, order) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  const mk = (vs, fs, x) => new T.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: fs, ...x });

  // ---------- feathers ----------
  const bird = mesh(g, mk(BONE + /* glsl */`
varying vec4 vF;varying vec4 vC;varying vec3 vN,vP,vQ;
void main(){vec3 n=normal,p=pose(position,n);vF=aF;vC=aC;vQ=position;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
uniform sampler2D uNoise;uniform float uTime,uK,uHurt;uniform vec3 uSun,uLavaB;varying vec4 vF;varying vec4 vC;varying vec3 vN,vP,vQ;${RAMP}${GLSL_LOOK}
// the colour of a feather with the pattern of the look over it
vec3 coat(float h,vec2 n){vec3 c=ramp(h);if(uLa.w<.5||uLb.w<.5)return c;return mix(c,skin(c,clamp(1.02-h*.8,0.,1.),vec2(vQ.x*.22+.5,vQ.z*1.5+vQ.y*1.2),30.,n,uTime),uLb.w>2.5&&uLb.w<3.5?.35:.8);}
void main(){
 float kind=floor(vF.w+.5),u=vF.x,av=abs(vF.y);
 vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;
 vec4 fl=texture2D(uNoise,vec2(vF.z*5.3+vF.y*.07,u*.22*vC.z+vC.x*.3-uTime*.42));
 float gone=0.;if(uK<.999){float q=texture2D(uNoise,vP.xy*.11+vP.z*.07).b*.75+.12+.1*fl.a;gone=smoothstep(uK-.16,uK,q);if(q>uK)discard;}
 float dif=dot(n,uSun)*.5+.5,up=max(-n.y,0.),rim=pow(1.-abs(dot(n,v)),3.);
 vec3 col;
 if(kind<.5){
  if(u>.72&&av*.32+(u-.72)*1.6+(fl.b-.5)*1.1>.62)discard;
  float h=vC.x+(fl.b-.5)*.2*smoothstep(.05,.5,vC.x);
  col=coat(h,fl.br);
  float ao=mix(1.-vC.y,1.,smoothstep(0.,.62,u));
  col*=ao*(.5+.72*dif*dif);
  col+=ramp(max(h-.3,0.))*(smoothstep(.16,.02,av)*.42*(1.-u*.55)+smoothstep(.72,.98,av)*.3)*(.4+.6*ao);
  col+=ramp(h-.12)*smoothstep(.62,.95,fl.b)*.9*smoothstep(.1,.6,u);
 }else if(kind<1.5){
  float a=vF.y*22.,b=u*15.,odd=mod(floor(b),2.)*.5;vec2 c=vec2(fract(a+odd)-.5,fract(b));float d=length(vec2(c.x*1.1,(1.-c.y)*.9-.1));
  col=coat(vC.x+(fl.b-.5)*.1,fl.br)*(.55+.6*dif*dif)*(.72+.38*smoothstep(.75,.2,d));
 }else if(kind<2.5){ // a burning eye inside a dark socket
  float e=length(vec2((u-.56)*2.1,vF.y*1.1));col=mix(uLa.w<.5?vec3(1.1,2.6,3.1):uLb.rgb*2.4+.5,vec3(.02,.01,.06),smoothstep(.72,.9,e));col=mix(col,vec3(3.2,3.4,3.),smoothstep(.45,.2,e));
 }else{col=mix(uLa.w<.5?vec3(1.25,.62,.09):uLb.rgb*.9+.12,vec3(.2,.05,.1),smoothstep(.1,.95,vC.x))*(.4+.9*dif)+vec3(1.,.8,.5)*pow(max(dot(reflect(-v,n),uSun),0.),18.);}
 col+=uLavaB*up*up*.16+(uLa.w<.5?vec3(1.1,.34,.1):uLa.rgb*.9+.2)*rim*.34;
 col=mix(col,uLa.w<.5?vec3(3.2,2.1,.85):uLa.rgb*1.4+1.7,uHurt*(.35+.65*fl.b));col+=(uLa.w<.5?vec3(3.2,1.3,.25):uLa.rgb*2.8+.4)*gone;
 ${OUT}}`, { side: T.DoubleSide }), 0);
  bird.castShadow = true; bird.customDepthMaterial = mk(BONE + 'void main(){vec3 n=normal;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(pose(position,n),1.);}', '#include <packing>\nuniform float uK;void main(){if(uK<.3)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}', { side: T.DoubleSide });

  // ---------- flames on the wing edges ----------
  const flames = mesh(flameGeometry(tips), mk(BONE + /* glsl */`
attribute vec3 aD;uniform vec3 uDrift;varying vec4 vF;varying float vH;
void main(){float u=aF.x,s=aF.z*40.;vec3 p=shp(position);p.y+=aB.w*.52*uBend.x;
 mat4 m=uB[int(aB.x+.5)]*aB.z+uB[int(aB.y+.5)]*(1.-aB.z);vec4 w=modelMatrix*(m*vec4(p,1.));vec3 d=normalize(mat3(modelMatrix)*(mat3(m)*aD)+vec3(0.,aB.w*uBend.x*1.4,0.));
 float L=aF.w*(.75+.35*sin(uTime*7.+s));w.xyz+=mix(d,normalize(d+uDrift*2.2),u*.8)*u*L;
 w.y+=(sin(uTime*8.+s-u*5.)*.13+u*.16)*u;w.x+=sin(uTime*6.3+s*2.-u*6.)*.1*u;
 vF=aF;vH=aC.x;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
uniform sampler2D uNoise;uniform float uTime,uK,uHurt;varying vec4 vF;varying float vH;${RAMP}
void main(){float u=vF.x,q=texture2D(uNoise,vec2(vF.z*7.1+vF.y*.09,u*.2-uTime*.62)).b,f=(1.-vF.y*vF.y)*(1.-u)*1.5;
 float e=f*(.55+q)-u*.35-.18,al=smoothstep(.0,.35,e)*smoothstep(0.,.16,u)*uK,add=.72;if(al<.01)discard;
 vec3 col=mix(ramp(.78-e*.5),ramp(.44),smoothstep(.25,.75,e))*1.25+vec3(1.5,1.1,.6)*uHurt;
 ${BLEND}}`, blend), 6);

  // ---------- burning plumes ----------
  const plumes = mesh(plumeGeometry(), mk(/* glsl */`
uniform vec3 uN[${NODES}];uniform float uTime,uK,uLoft;attribute vec4 aF;varying vec4 vF;varying float vL;
vec3 at(float q){q=clamp(q,0.,${(NODES - 1).toFixed(1)});int i=int(min(floor(q),${(NODES - 2).toFixed(1)}));float t=q-float(i);vec3 a=uN[max(i-1,0)],b=uN[i],c=uN[i+1],d=uN[min(i+2,${NODES - 1})];return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
void main(){float s=aF.x,len=aF.w*mix(.35,1.,uK),q=s*len*${(NODES - 1).toFixed(1)};vec3 p=at(q),t=normalize(at(q+.35)-at(q-.35)+1e-4),v=normalize(cameraPosition-p),e=normalize(cross(t,v)+1e-4);
 float o=position.x*(.1+.9*pow(s,.75))*(1.-.22*s*s)*uLoft,ph=aF.z;
 float wv=sin(s*7.5*aF.w-uTime*3.4+ph)*.34+sin(s*14.*aF.w-uTime*5.3+ph*2.)*.1;
 p+=e*(o+wv*s)+v*(cos(s*6.-uTime*2.7+ph)*.3*s);
 float dw=(cos(s*7.5*aF.w-uTime*3.4+ph)*2.5*s+position.x)*.12;e=normalize(e-t*dw);
 float x=(s-.87)/.12,eye=exp(-x*x*(x>0.?1.:.6)),w=position.y*(.42+.58*smoothstep(0.,.14,s))*(1.-.55*smoothstep(.3,.8,s))*smoothstep(1.,.955,s)+eye*position.y*1.05*sqrt(clamp((1.-s)/.09,0.,1.));
 p+=e*aF.y*w;vF=aF;vL=len*8.8;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, /* glsl */`
uniform sampler2D uNoise;uniform float uTime,uK,uHurt;uniform vec4 uLa;varying vec4 vF;varying float vL;${RAMP}
void main(){float s=vF.x,v=vF.y,av=abs(v),y=s*vL;
 float nz=texture2D(uNoise,vec2(v*.13+vF.z*.31,y*.16-uTime*.75)).b,fr=fract(y*3.6-av*1.15),x=(s-.87)/.12,eye=smoothstep(.66,.2,abs(x)*.6);
 float edge=mix(.42+.5*fr,.94,eye)+(nz-.5)*mix(.7,.12,eye),al=smoothstep(edge+.06,edge-.12,av)*smoothstep(0.,.05,s)*smoothstep(0.,.12,uK),add=mix(.36,.12,eye);if(al<.01)discard;
 float h=.13+s*.78+(nz-.5)*.24+av*.2;vec3 col=ramp(h)*(.6+.7*fr*(1.-eye));
 col+=ramp(h*.5)*smoothstep(.2,.02,av)*.9*(1.-eye);
 if(eye>.01){float yy=(s-.895)*vL*1.3;vec2 c=vec2(v*(1.-.34*yy),yy*(yy<0.?.72:1.));float d=length(c)+(nz-.5)*.1;vec3 m=mix(ramp(.56),ramp(.3),fr*.8);bool o=uLa.w<.5;m=mix(m,o?vec3(1.7,.95,.14):uR[1],smoothstep(.74,.66,d));m=mix(m,o?vec3(.62,.01,.02):uR[3]*.6,smoothstep(.57,.52,d));m=mix(m,o?vec3(.2,.05,1.15):uR[5]*1.2,smoothstep(.45,.38,d));c.y-=.1;d=length(c*vec2(1.25,1.))+(nz-.5)*.12;m=mix(m,o?vec3(.16,.95,2.):uR[6]+.35,smoothstep(.27,.14,d));col=mix(col,m*(.9+.25*nz),eye);}
 col+=vec3(1.4,1.,.6)*uHurt*.7;
 ${BLEND}}`, blend), 5);

  // ---------- embers: birth place, speed and time per spark; the flight is in the shader ----------
  const eg = new T.InstancedBufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); eg.setIndex([0, 1, 2, 0, 2, 3]);
  const ea = new Float32Array(EMB * 4).fill(-99), ev = new Float32Array(EMB * 4), aA = new T.InstancedBufferAttribute(ea, 4).setUsage(T.DynamicDrawUsage), aV = new T.InstancedBufferAttribute(ev, 4).setUsage(T.DynamicDrawUsage); eg.setAttribute('aA', aA); eg.setAttribute('aV', aV); eg.instanceCount = EMB;
  const embers = mesh(eg, mk(/* glsl */`
attribute vec4 aA,aV;uniform float uClock;varying vec2 q;varying float vA,vS;
void main(){float a=(uClock-aA.w)/${LIFE.toFixed(2)},s=aV.w;if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t=a*${LIFE.toFixed(2)},leaf=step(.62,s);vec3 p=aA.xyz+aV.xyz*(1.-exp(-t*1.5))/1.5;p.y-=t*t*mix(.42,.3,leaf);p.x+=sin(t*4.+s*50.)*.22*t*(.4+leaf);p.z+=cos(t*3.+s*70.)*.16*t;
 float g=t*(2.+s*5.)+s*40.,k=mix(.05+.07*fract(s*13.),.17,leaf)*(1.-a*a);vec2 c=position.xy*vec2(1.,mix(1.,.42*(.35+.65*abs(sin(t*5.+s*9.))),leaf));c=mat2(cos(g),sin(g),-sin(g),cos(g))*c*k;
 vec4 w=viewMatrix*vec4(p,1.);w.xy+=c;q=position.xy;vA=a;vS=leaf;gl_Position=projectionMatrix*w;}`, /* glsl */`
varying vec2 q;varying float vA,vS;${RAMP}
void main(){float d=mix(1.-length(q),(1.-abs(q.x))*1.2-q.y*q.y*(.55+.4*q.x),vS),al=smoothstep(0.,.5,d)*smoothstep(1.,.7,vA),add=.6;if(al<.01)discard;vec3 col=ramp(.08+vA*.7-d*.12)*1.7;${BLEND}}`, blend), 7);

  // ---------- halo: takes light away far out, gives light close in ----------
  const halo = mesh(new T.PlaneGeometry(2, 2), mk('uniform vec3 uPos;varying vec2 q;void main(){vec4 c=viewMatrix*vec4(uPos,1.);c.xy+=position.xy*vec2(7.4,5.8);c.z-=2.4;q=position.xy;gl_Position=projectionMatrix*c;}', /* glsl */`
uniform float uK,uTime,uHurt;uniform vec3 uGl,uDk;uniform vec4 uSg,uLa,uLb;varying vec2 q;${GLSL_SIGN}
void main(){float r=length(q);if(r>1.)discard;float f=1.-r;f*=f;float al=f*(3.-2.*f)*.72*uK,g=exp(-r*r*7.)*uK*(.85+.1*sin(uTime*5.));
 vec3 col=uDk;${OUT}gl_FragColor=vec4(gl_FragColor.rgb*al+uGl*g*(.42+uHurt*1.2),al);
 if(uSg.x>.5){vec2 s=q*vec2(7.4,5.8)/(uSg.w*(.55+.45*uK)*(1.+uHurt*.12));float l=sign2(s,uSg.x,uSg.y,uTime*uSg.z);gl_FragColor.rgb+=mix(uLa.rgb,uLb.rgb,smoothstep(.35,.95,length(s)))*l*uK*(.62+uHurt)+l*uK*.16;}}`, blend), 4);

  // ---------- what a look adds: more pairs of wings and young ones (both the same mesh drawn again), solid things that circle ----------
  const pair = new T.BufferGeometry(); for (const k in g.attributes) pair.setAttribute(k, g.attributes[k]); pair.setIndex(g.index); pair.setDrawRange(g.userData.wings, Infinity);
  const again = (geo) => { const m = mesh(geo, bird.material, 0); m.customDepthMaterial = bird.customDepthMaterial; return m; }, wings = [again(pair), again(pair)], young = Array.from({ length: 5 }, () => again(g)); wings.forEach((m) => { m.castShadow = true; });
  const orbs = orbitSet(20), orb = mesh(orbs.star, mk(/* glsl */`
uniform vec3 uN[${NODES}],uPos;uniform vec4 uOb;uniform float uTime,uK;attribute vec4 aO;varying vec3 vN,vW;varying vec2 vO;
vec3 rot(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
void main(){
 float t=uTime*uOb.z,a=aO.x+t*(.9+.5*aO.z),s=aO.w*.21*uOb.y*smoothstep(.2,.9,uK);vec3 c;
 if(uOb.x<.5){float R=3.1+.5*aO.z,b=a;c=uPos+vec3(cos(b)*R,sin(b)*R*.34+.5*sin(b*2.+aO.y*6.),sin(b)*R*.95);} // a course around the breast
 else if(uOb.x<1.5){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float R=3.5+.35*sin(t*2.+aO.x);a=aO.x/2.399963*6.28318/max(uOb.w,1.)+t*.6;c=uPos+(r*cos(a)+u*sin(a))*R;} // a wreath turned to the player
 else{float f=fract(aO.y+t*.16),q=f*${(NODES - 2).toFixed(1)};int i=int(q);vec3 n=uN[i],m=uN[i+1];vec3 d=normalize(m-n+1e-4),x=normalize(cross(d,vec3(.1,1.,.1))),y=cross(d,x);float R=.5+1.1*f;a=aO.x+f*14.;c=mix(n,m,q-float(i))+(x*cos(a)+y*sin(a))*R;s*=smoothstep(0.,.08,f)*(1.-smoothstep(.85,1.,f));} // around the tail
 vec3 ax=normalize(vec3(sin(aO.x*3.)*.6,1.,cos(aO.x*5.)*.6));float g=t*(1.4+2.*aO.z)+aO.x*5.;
 vN=rot(normal,ax,g);vW=c+rot(position,ax,g)*s;vO=vec2(aO.y,.4+.3*sin(uTime*4.+aO.x*7.));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, GLSL_ORB + `void main(){vec3 col=orbCol();${OUT}}`), 1);

  const O = { on: false, x: 0, y: 0, z: 0, ry: 0, roll: 0, hurt: 0, k: 1 }, pos = un.uPos.value, last = new T.Vector3(), vel = new T.Vector3(), tmp = new T.Vector3(), E = new T.Euler(0, 0, 0, 'YXZ'), Q = new T.Quaternion(), M = new T.Matrix4(), one = new T.Vector3(SIZE, SIZE, SIZE), r = rng(5150);
  let q = 'high', fresh = true, ph = 0, amp = 1, clock = 0, wob = 0, wobT = 9, was = 0, lean = 0, pitch = 0, ei = 0, eAcc = 0, warm = false, cry = 0, n = 0, now = null, calm = false, jl = JL, jr = JR;
  // which look, 0 is the bird as it was drawn. Called when a new bird comes, never while one is seen
  const dress = (k) => {
    n = k; const L = now = birdLook(k), low = q === 'low', still = calm ? .3 : 1; wear(un, L); (L ? L.ramp : HEAT).forEach((c, i) => un.uR.value[i].set(...c)); un.uGl.value.set(...(L ? L.glow : [.62, .2, .05])); un.uDk.value.set(...(L ? L.dark : [.045, .008, .05]));
    const [sx, tail, crest, sweep] = L ? L.build : [1, 1, 1, 0], at = ([x, y, z]) => { const a = Math.abs(x); return [x + (sx - 1) * Math.sign(x) * Math.max(a - .3, 0), y, z - sweep * Math.max(a - .4, 0)]; }; un.uShp.value.set(sx, tail, crest, sweep); jl = L ? JL.map(at) : JL; jr = L ? JR.map(at) : JR;
    un.uSg.value.set(L ? L.sign : 0, L ? L.fold : 6, still, 4.6); if (L) { un.uOb.value.set(L.path, L.big, still, low ? 6 : L.orbs); orb.geometry = orbs[L.shape]; orb.geometry.instanceCount = low ? 6 : L.orbs; }
  };
  const LEAD = [[-1.9, -1.3, -2.7, .4], [2.1, -1, -3.2, .38], [-3.7, -.3, -4.7, .34], [3.9, -.2, -5.2, .33], [.2, -2, -4.4, .36]], MW = new T.Matrix4(), PAIR = [[-.14, -.95, .84, -.1], [.12, -1.5, .62, .14]].map(([y, z, k, a], i) => new T.Matrix4().makeTranslation(0, y, z).multiply(new T.Matrix4().makeRotationX(a)).scale(new T.Vector3(k, i ? k : -k, k)));
  // turn a bone around a point of the body, on top of its parent
  const bone = (i, parent, at, rx, ry, rz) => { E.set(rx, ry, rz, 'YXZ'); M.makeRotationFromEuler(E); const e = M.elements, x = at[0], y = at[1], z = at[2]; e[12] = x - (e[0] * x + e[4] * y + e[8] * z); e[13] = y - (e[1] * x + e[5] * y + e[9] * z); e[14] = z - (e[2] * x + e[6] * y + e[10] * z); bones[i].multiplyMatrices(bones[parent], M); };
  const show = () => { const v = warm || O.on && O.k > .004; bird.visible = plumes.visible = embers.visible = halo.visible = v; flames.visible = v && (warm || q !== 'low');
    const L = now, low = q === 'low'; orb.visible = v && (warm || !!L); wings.forEach((m, i) => { m.visible = v && (warm || !!L && i < (low ? Math.min(1, L.wings) : L.wings)); }); young.forEach((m, i) => { m.visible = v && !!L && i < (low ? 0 : q === 'medium' ? Math.min(2, L.chicks) : L.chicks); }); };
  return {
    // true position of the breast, for the lead: tap target, feathers, sound
    pos, get visible() { return bird.visible; }, get look() { return now; },
    set(o) { const on = !!o?.on; if (on && !O.on) { fresh = true; if ((o.n | 0) !== n || !!o.calm !== calm) { calm = !!o.calm; dress(o.n | 0); } } O.on = on; if (!on) { show(); return; } O.x = o.x ?? O.x; O.y = o.y ?? O.y; O.z = o.z ?? O.z; O.ry = o.ry || 0; O.roll = o.roll || 0; O.hurt = clamp(o.hurt || 0); O.k = clamp(o.k ?? 1); show(); },
    warm(on) { warm = on; show(); },
    setQuality(k) { q = k; plumes.geometry.setDrawRange(k === 'low' ? ROWS * 12 : 0, Infinity); eg.instanceCount = k === 'low' ? 28 : k === 'medium' ? 48 : EMB; dress(n); show(); },
    update(dt, t) {
      if (!O.on || O.k <= .004) return;
      clock += dt; un.uClock.value = clock; const h = O.hurt; if (h > was + .25) { wobT = 0; wob = 1; } was = h; wobT += dt; wob = Math.max(0, wob - dt * .85); const W = wob * wob;
      tmp.set(O.x, O.y, O.z);
      if (fresh) { last.copy(tmp); vel.set(Math.sin(O.ry) * 3.5, 0, Math.cos(O.ry) * 3.5); ph = 1.2; clock = 10; lean = pitch = wob = 0; wobT = 9; ea.fill(-99); aA.needsUpdate = true; cry = 1.6; }
      else if (dt > 0) { const k = (1 - Math.exp(-dt * 5)) / dt, m = 1 - k * dt; vel.x = vel.x * m + (tmp.x - last.x) * k; vel.y = vel.y * m + (tmp.y - last.y) * k; vel.z = vel.z * m + (tmp.z - last.z) * k; last.copy(tmp); }
      // flap for a few beats, then glide; a hit or a climb makes it work harder
      const cyc = (clock * .19 + .1) % 1, want = clamp(Math.max(1 - ss(.5, .62, cyc) + ss(.93, 1, cyc), W * 1.2, vel.y * .5)); amp = damp(amp, want, 3, dt); ph += dt * (2.2 + 3.1 * amp + W * 7); cry = Math.max(0, cry - dt);
      const s0 = Math.sin(ph), c0 = Math.cos(ph), fold = amp * Math.max(0, Math.cos(ph - .25)), sg = Math.sin(clock * 1.7) * .03 * (1 - amp);
      const sh = .13 + .04 * (1 - amp) + amp * .62 * s0 + sg + W * .5, el = .04 + amp * .3 * Math.sin(ph - .75) - .1 * (1 - amp), ha = .06 + amp * .46 * Math.sin(ph - 1.35) + .04 * (1 - amp), tw = -c0 * amp * .2;
      un.uBend.value.set(-c0 * .26 * amp + .14 + W * .3, W * .55, fold * .1, -vel.y * .1); un.uHurt.value = h * h * h * .95; un.uK.value = O.k; un.uDrift.value.copy(vel).multiplyScalar(-.16); un.uDrift.value.y += .25;
      // the back leans towards the player, so the whole wing span shows from the side as well
      const side = Math.cos(O.ry) * .23 - Math.sin(O.ry) * .97; lean = damp(lean, -side * (.62 + .14 * Math.sin(clock * .8)), fresh ? 1e4 : 4, dt); const sp = Math.hypot(vel.x, vel.z) + .5; pitch = damp(pitch, clamp(-Math.atan2(vel.y, sp), -.6, .6) * .75, 4, dt);
      const j = W * Math.sin(wobT * 24); E.set(pitch - .06 - amp * .07 * s0 + W * -.3, O.ry + j * .1, O.roll + lean + j * .34, 'YXZ'); Q.setFromEuler(E); pos.set(O.x + j * .1, O.y + amp * -.2 * Math.sin(ph - .55) + W * Math.sin(Math.min(1, wobT * 2.4) * 3.14) * .35, O.z); one.setScalar(SIZE * (now ? now.big : 1) * (.6 + .4 * ss(0, .7, O.k)) * (1 + W * .06)); root.compose(pos, Q, one); bird.matrix.copy(root); bird.matrixWorld.copy(root); flames.matrix.copy(root); flames.matrixWorld.copy(root);
      const look = Math.sin(clock * .9) * .16, cr = ss(0, .3, cry) * ss(1.6, 1.2, cry), up = cr * .5 + W * .6; bones[0].identity(); bone(NECK, BODY, J.neck, amp * .07 * s0 - up * .5 + .04, -side * .1 + look * .5, 0); bone(HEAD, NECK, J.head, .1 - amp * .09 * s0 - up * .4, -side * .3 + look + j * .3, 0); bone(JAW, HEAD, J.jaw, Math.max(cr, W) * .55, 0, 0); bone(FAN, BODY, J.fan, .1 + amp * .12 * Math.sin(ph - 1.2), Math.sin(clock * 1.3) * .08, 0);
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, A = ARM + i * 3, P = i ? jr : jl, d = i ? 1 + j * .4 : 1 - j * .4; bone(A, BODY, P[0], tw, s * fold * -.12, s * sh * d); bone(A + 1, A, P[1], tw * .4, s * fold * .24, s * el); bone(A + 2, A + 1, P[2], tw * .6, s * fold * .42, s * ha); }
      // the plumes hang on a rope of fixed links, so they follow the path of the flight; when it hovers they sink
      if (now) {
        for (let i = 0; i < now.wings; i++) { const m = wings[i]; m.matrixWorld.multiplyMatrices(root, PAIR[i]); m.matrix.copy(m.matrixWorld); }
        for (let i = 0; i < now.chicks; i++) { const l = LEAD[i], m = young[i], a = clock * 1.3 + i * 2.1; E.set(pitch + .08 * Math.sin(a), O.ry + .12 * Math.sin(a * .7), O.roll + lean + .16 * Math.sin(a * .9), 'YXZ'); Q.setFromEuler(E); const c = Math.cos(O.ry), s = Math.sin(O.ry), x = l[0], z = l[2]; tmp.set(pos.x + x * c + z * s, pos.y + l[1] + .3 * Math.sin(a), pos.z - x * s + z * c); one.setScalar(SIZE * l[3] * ss(.2, 1, O.k)); MW.compose(tmp, Q, one); m.matrix.copy(MW); m.matrixWorld.copy(MW); }
      }
      tmp.set(0, .05, -1.25).applyMatrix4(root); if (fresh) for (let i = 0; i < NODES; i++) nodes[i].set(tmp.x - Math.sin(O.ry) * i * LINK, tmp.y, tmp.z - Math.cos(O.ry) * i * LINK); fresh = false;
      nodes[0].copy(tmp); for (let i = 1; i < NODES; i++) { const a = nodes[i - 1], b = nodes[i]; b.y += dt * (Math.sin(clock * 2.2 - i * .42) * .22 - .32); tmp.subVectors(b, a); const l = tmp.length() || 1; b.copy(a).addScaledVector(tmp, LINK / l); }
      un.uLoft.value = (now ? now.loft : 1) + W * .5 + (1 - amp) * .12;
      eAcc += dt * (q === 'low' ? 12 : q === 'medium' ? 22 : 34) * O.k * (1 + W * 3); const most = eg.instanceCount; let dirty = false;
      while (eAcc > 1) {
        eAcc--; dirty = true; const o = (ei % most) * 4; ei = (ei + 1) % most; if (r() < .5) tmp.copy(nodes[Math.floor(r() * (NODES - 1))]); else { const s = r() < .5 ? 0 : 1; tmp.set((s ? 1 : -1) * r(1, 3.9), .1, r(-.9, .3)).applyMatrix4(bones[ARM + s * 3 + 1]).applyMatrix4(root); }
        ea[o] = tmp.x + r(-.2, .2); ea[o + 1] = tmp.y + r(-.15, .15); ea[o + 2] = tmp.z + r(-.2, .2); ea[o + 3] = clock; ev[o] = vel.x * .3 + r(-.6, .6); ev[o + 1] = r(-.4, .5); ev[o + 2] = vel.z * .3 + r(-.4, .6); ev[o + 3] = r();
      }
      if (dirty) aA.needsUpdate = aV.needsUpdate = true;
    },
  };
}

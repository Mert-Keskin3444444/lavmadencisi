import * as T from 'three';
import { Build, clamp, lerp, rng } from './util.js';
import { U, propMaterial } from './lit.js';
import { Y, YD, DK, ST, IR, glow } from './palette.js';

// The ten forms of the crane. Every form is one opaque mesh and one glow mesh for the scoop, one dress for the mast, one for the boom and one cable.
// All of them share a single shader program: what a surface looks like (S) and how a part moves (A) travel with the vertices.
const PI = Math.PI, TAU = PI * 2, D = PI / 180, sin = Math.sin, cos = Math.cos;
export const S = { plain: 0, crack: 1, scale: 2, ice: 3, void: 4, sun: 5, flow: 6, paint: 7, dark: 8, gem: 9, cloud: 10, rim: 11 };
export const A = { still: 0, front: 1, back: 2, spin: 3, spinB: 4, gyroA: 5, gyroB: 6, wing: 7, claw: 8, face: 9, bob: 10, jaw: 11, cable: 12, swing: 13 };
const HEAD = -.72; // the emerald dragon looks this way

// ---------- shader ----------
const VP = /* glsl */`uniform float uTime,uMorph,uOpen,uBloom,uSp,uLen;attribute vec4 aPart;varying float vHot;
void frx(inout vec3 p,float a){float c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);}
void fry(inout vec3 p,float a){float c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);}
void frz(inout vec3 p,float a){float c=cos(a),s=sin(a);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
vec3 fax(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}`;
const VM = /* glsl */`
{float an=floor(mod(aMat.w+.2,16.));vec3 C=aPart.xyz,N=objectNormal,Q=transformed-C,Dr=vec3(C.x,0.,C.z);float dl=length(Dr);Dr=dl>.05?Dr/dl:vec3(0.,1.,0.);vHot=0.;
if(an>.5){
if(an<2.5){float a=an<1.5?-uOpen*.72:uOpen*.72;Q+=C;frx(Q,a);frx(N,a);Q-=C;}
else if(an<3.5){fry(Q,uSp*.6);fry(N,uSp*.6);}
else if(an<4.5){fry(Q,-uSp*1.7);fry(N,-uSp*1.7);}
else if(an<6.5){float w=an<5.5?1.:-1.3;vec3 x=vec3(cos(uSp*w),0.,sin(uSp*w));float g=(an<5.5?.4:.62)+(C.y>1.?.5:0.)+uBloom*.25;fry(Q,-uSp*w*.5);fry(N,-uSp*w*.5);Q=fax(Q,x,g);N=fax(N,x,g);}
else if(an<7.5){float a=sign(C.x)*(sin(uTime*2.1-length(Q)*.55)*.13+uBloom*.3+uOpen*.12);frz(Q,a);frz(N,a);}
else if(an<8.5){vec3 pv=vec3(0.,2.3,0.),x=cross(Dr,vec3(0.,1.,0.));float g=uOpen*.36+uBloom*.5+sin(uTime*1.6+C.x*2.)*.018;Q=fax(Q+C-pv,x,g)+pv-C;N=fax(N,x,g);}
else if(an<9.5){frz(Q,uSp*.45);frz(N,uSp*.45);}
else if(an<10.5)Q.y+=sin(uTime*1.7+C.x*3.+C.z*2.)*.07;
else if(an<11.5){vec3 x=vec3(${cos(HEAD).toFixed(4)},0.,${(-sin(HEAD)).toFixed(4)});float g=.13+.13*sin(uTime*1.3)+uOpen*.45+uBloom*.4;Q=fax(Q,x,g);N=fax(N,x,g);}
else if(an<12.5)Q.y=min(Q.y+C.y,uLen)-C.y;
else if(an<13.5){vec3 pv=vec3(0.,.2,0.);Q-=pv;float a=sin(uTime*2.3+C.x*2.)*.12;frz(Q,a);frz(N,a);Q+=pv;}
}
if(aPart.w>1.9){Q=fax(Q,Dr,uBloom*1.1);N=fax(N,Dr,uBloom*1.1);Q+=Dr*uBloom*.32;}
if(uMorph<1.){float d=mod(aPart.w,2.)*.6,k=clamp((uMorph-d)/.4,0.,1.),h=k-1.;Q=Q*max(0.,1.+3.1*h*h*h+2.1*h*h)+Dr*h*h*2.;vHot=(1.-smoothstep(.28,.62,uMorph-d))*(1.-smoothstep(.9,1.,uMorph));}
transformed=Q+C;vNormal=normalize(normalMatrix*N);}`;

const FP = /* glsl */`uniform float uHeat,uHot2,uWhite,uWave,uPk,uPk0;uniform vec3 uGlow,uGlow2;uniform vec4 uPa,uPd,uPa0,uPd0;uniform vec2 uPm;uniform sampler2D uNoise;varying float vHot;float fst;vec4 fpw;
float fh(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 fbump(vec3 n,float h,float k){vec3 p=-vViewPosition,dx=dFdx(p),dy=dFdy(p),a=cross(dy,n),b=cross(n,dx);float t=dot(dx,a);return normalize(abs(t)*n-k*sign(t)*(dFdx(h)*a+dFdy(h)*b));}
vec2 fscl(vec2 p){float r=floor(p.y),y=1.-(p.y-r),x=fract(p.x+.5*mod(r,2.))-.5,d=length(vec2(x*1.3,y*.92));if(d>.82){r-=1.;x=fract(p.x+.5*mod(r,2.))-.5;d=length(vec2(x*1.3,(y-1.)*.92));}return vec2(d,fract(sin(r*7.3+floor(p.x+.5*mod(r,2.))*3.1)*91.7));}
vec2 fuv(){return vec2(vLoc.x+vLoc.z*.55,vLoc.y*1.1+vLoc.z*.4);}
float fcrk(float s,out vec4 z){z=texture2D(uNoise,fuv()*s+.13);return 1.-smoothstep(.0,.17,z.r);}
vec3 fstar(){vec3 c=vec3(0.);for(int i=0;i<2;i++){vec3 g=vLoc*(i==0?5.5:9.),q=floor(g),f=fract(g)-.5;float h=fh(q);if(h>.72){float s=1.-smoothstep(.0,.3,length(f-(vec3(fh(q+3.),fh(q+7.),fh(q+9.))-.5)*.4));c+=mix(vec3(1.,.8,.55),vec3(.6,.8,1.),fh(q+5.))*s*s*(1.6+1.4*sin(uTime*3.+h*90.));}}return c;}`;
const FC = /* glsl */`fst=floor(vMat.w/16.+.02);fpw=vec4(0.);
if(fst>6.5&&fst<8.5){float s=vLitP.y<8.95?vLitP.y*.056:.5+.5*length(vLitP.xz-vec2(10.6,-3.2))/16.5;float w=1.-smoothstep(uWave-.02,uWave+.02,s),l=dot(vColor,vec3(.3,.59,.11));
vec4 a=fst<7.5?uPa0:uPd0,b=fst<7.5?uPa:uPd;float g=fst<7.5?.35+l*1.25:.5+l*11.;vec3 ca=mix(vColor,a.rgb*g,a.w),cb=mix(vColor,b.rgb*g,b.w);diffuseColor.rgb=mix(ca,cb,w);fpw=vec4(w,exp(-pow((s-uWave)*16.,2.))*step(-.1,uWave)*step(uWave,1.15),mix(uPk0,uPk,w),b.w*w);}`;
const FE = /* glsl */`vec3 fV=normalize(vViewPosition);float fr=1.-clamp(dot(normal,fV),0.,1.);
if(fst>.5){
if(fst<1.5){vec4 z;float c=fcrk(.34,z),pu=.7+.3*sin(uTime*1.7+z.g*9.+vLoc.y*3.);diffuseColor.rgb*=.7+z.b*.6;totalEmissiveRadiance+=(uGlow*c*2.1+vec3(1.,.75,.35)*c*c*c*1.3)*pu;}
else if(fst<2.5){vec2 q=fscl(vec2(atan(vLoc.x,vLoc.z)*5.73,vLoc.y*4.6));float e=smoothstep(.58,.8,q.x);normal=fbump(normal,q.x*.09,1.);diffuseColor.rgb*=mix(.55,1.35,q.x)*(.82+.36*q.y);totalEmissiveRadiance+=vColor*pow(fr,2.5)*.9+uGlow*e*.16;}
else if(fst<3.5){float z=texture2D(uNoise,fuv()*.2).b;roughnessFactor=.07;diffuseColor.rgb*=.62;totalEmissiveRadiance+=vColor*(.12+.42*z*z)+uGlow*pow(fr,1.6)*.75+vec3(1.)*pow(fr,4.)*1.1;}
else if(fst<4.5){float z=texture2D(uNoise,fuv()*.16+uTime*.006).b;diffuseColor.rgb=vec3(.004,.003,.01);roughnessFactor=.2;totalEmissiveRadiance+=fstar()+uGlow2*z*z*.22+uGlow*pow(fr,3.2)*1.9;}
else if(fst<5.5){float a=texture2D(uNoise,vLoc.xy*.3+uTime*.021).b,b=texture2D(uNoise,vLoc.xy*.52-uTime*.03).r;float k=clamp(a*.75+b*.5,0.,1.);diffuseColor.rgb=vec3(0.);k=smoothstep(.32,.78,k);totalEmissiveRadiance+=mix(vec3(1.5,.24,.01),vec3(2.5,1.35,.3),k)*(1.-.3*fr)+vec3(1.9,.6,.05)*pow(fr,2.2);}
else if(fst<6.5){float k=.5+.5*sin(vLoc.y*7.-uTime*7.+atan(vLoc.x,vLoc.z)*2.);em*=.45+1.5*k*k*k;}
else if(fst<8.5){float k=fpw.z,on=fpw.w;
if(on>.01){roughnessFactor=mix(roughnessFactor,uPm.x,on);metalnessFactor=mix(metalnessFactor,uPm.y,on);}
vec3 gl=vec3(0.);
if(k>.5&&k<1.5||k>2.5&&k<3.5){vec4 z;float c=fcrk(.42,z);gl=uGlow*c*(1.+.5*sin(uTime*2.+vLitP.y*2.))*1.7;}
else if(k>3.5&&k<4.5){vec2 q=fscl(vec2(vLoc.x+vLoc.z,vLoc.y)*4.);diffuseColor.rgb*=.6+q.x*.7;}
else if(k>4.5&&k<5.5||k>8.5){float s=sin(vLoc.y*2.6+vLoc.x*2.6-uTime*5.);gl=uGlow*pow(max(s,0.),14.)*1.5;}
else if(k>5.5&&k<6.5){vec3 wn=inverseTransformDirection(normal,viewMatrix);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.96,1.),smoothstep(.2,.7,wn.y)*.9);gl=uGlow*pow(fr,3.)*.5;}
else if(k>6.5&&k<7.5){float t=floor(uTime*9.),h=fh(vec3(t,3.,1.));gl=uGlow*step(.8,h)*exp(-pow((vLitP.y-h*9.)*.9,2.))*1.6;}
else if(k>7.5&&k<8.5)gl=fstar()*.8+uGlow*pow(fr,3.)*.9;
totalEmissiveRadiance+=gl*fpw.x+(uGlow+vec3(1.2,1.1,.9))*fpw.y*1.6;}
else if(fst<9.5){vec3 r=reflect(-fV,normal);totalEmissiveRadiance+=vColor*(.3+pow(fr,2.)*.9)+(vColor*.5+.5)*pow(max(dot(r,normalize(vec3(-.35,.75,.55))),0.),26.)*2.2;}
else if(fst>10.5){totalEmissiveRadiance+=uGlow*(pow(fr,2.6)*.95);}
else {float z=texture2D(uNoise,fuv()*.22+uTime*.01).b*.7+texture2D(uNoise,fuv()*.7).b*.3;normal=fbump(normal,z*.34,1.);diffuseColor.rgb*=.45+z;float t=floor(uTime*8.),h=fh(vec3(t,floor(vLoc.x*.9+4.),2.));vec3 wn=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=vColor*(.05+.3*max(wn.y,0.))+uGlow2*(step(.8,h)*2.4*z+.16)*max(-wn.y*.5+.55,0.);}
}
float hh=uHeat*(1.-smoothstep(-1.6,uHeat*2.3-1.3,vLoc.y));hh*=.85+.15*sin(uTime*9.+vLoc.x*4.+vLoc.y*6.);
if(uHeat>.01){vec3 hc=mix(vec3(.9,.03,.0),mix(vec3(1.8,.32,.02),vec3(2.4,1.2,.35),smoothstep(.65,1.,hh)),smoothstep(.2,.7,hh));totalEmissiveRadiance+=hc*smoothstep(.04,.6,hh)*1.35;diffuseColor.rgb*=1.-hh*.5;}
totalEmissiveRadiance+=vec3(1.,.1,.02)*uHot2;
float fw=max(uWhite,vHot);if(fw>.003){diffuseColor.rgb*=1.-fw;totalEmissiveRadiance=mix(totalEmissiveRadiance,uGlow*(.5+fr)+vec3(1.25,1.12,.92)*(.9+.9*fr),fw);em*=1.-fw;}
`;
const V4 = () => new T.Vector4(0, 0, 0, 0);
export function formUniforms(shared = {}) {
  return { uMorph: { value: 1 }, uOpen: { value: 0 }, uBloom: { value: 0 }, uSp: { value: 0 }, uLen: { value: 9 }, uHeat: { value: 0 }, uHot2: { value: 0 }, uWhite: { value: 0 }, uWave: { value: 2 }, uPk: { value: 0 }, uPk0: { value: 0 }, uGlow: { value: new T.Color('#ff9a3a') }, uGlow2: { value: new T.Color('#ff9a3a') }, uPa: { value: V4() }, uPd: { value: V4() }, uPa0: { value: V4() }, uPd0: { value: V4() }, uPm: { value: new T.Vector2(.4, .2) }, ...shared };
}
export const formMaterial = (uniforms, gain = 1.2) => propMaterial({ key: 'form', gain, uniforms, vp: VP, vm: VM, fp: FP, fc: FC, fe: FE });

// ---------- geometry kit ----------
const bx = new T.Box3(), bc = new T.Vector3();
export class Kit extends Build {
  constructor() { super(); this.q = []; this.on(); }
  // everything added from here on moves like `an`, arrives at `delay` (0..1) of a transformation, opens with the turbine when `bloom` is set and turns around `c` (default: its own middle)
  on(an = 0, delay = 0, bloom = 0, c = null) { this.an = an; this.dl = Math.min(delay, .99) + (bloom ? 2 : 0); this.c = c; return this; }
  // parts are only noted down here; merge() bakes them one by one, so the work can be spread over many frames
  geo(g, s, x, y, z, r, k) { this.q.push({ g, s, x, y, z, r, k, M: this.M[this.M.length - 1], an: this.an, dl: this.dl, c: this.c, flip: false }); return this; }
  bake({ g, s, x, y, z, r, k, M, an, dl, c: pivot, flip }) {
    if (s.flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); s = { ...s, flat: 0 }; }
    const K = g.attributes.aK?.array, keep = this.M; this.M = [M]; super.geo(g, s, x, y, z, r, k); this.M = keep;
    const q = this.parts[this.parts.length - 1], p = q.attributes.position, m = q.attributes.aMat.array, n = p.count, P = new Float32Array(n * 4); let [cx, cy, cz] = pivot || [0, 0, 0]; if (!pivot) { bx.setFromBufferAttribute(p).getCenter(bc); cx = bc.x; cy = bc.y; cz = bc.z; }
    let lo = 1e9, hi = -1e9; const e2 = s.e2 !== undefined; if (e2 && !K) for (let i = 0; i < n; i++) { const v = p.getY(i); if (v < lo) lo = v; if (v > hi) hi = v; }
    if (K && s.g) { const a = new T.Color(s.g), b = new T.Color(s.c), c = q.attributes.color.array; for (let i = 0; i < n; i++) { const t = K[i]; c[i * 3] = lerp(a.r, b.r, t); c[i * 3 + 1] = lerp(a.g, b.g, t); c[i * 3 + 2] = lerp(a.b, b.b, t); } }
    for (let i = 0; i < n; i++) { P[i * 4] = cx; P[i * 4 + 1] = cy; P[i * 4 + 2] = cz; P[i * 4 + 3] = dl; m[i * 4 + 3] = (s.id || 0) * 16 + an; if (e2) m[i * 4 + 2] = lerp(s.e || 0, s.e2, K ? K[i] : (p.getY(i) - lo) / (hi - lo + 1e-6)); }
    q.setAttribute('aPart', new T.BufferAttribute(P, 4));
    if (flip) { const ix = q.index.array, v = q.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < v.length; i++) v[i] = -v[i]; }
  }
  // rim(): local frame on a circle, z points outward, y up; tilt leans outward
  rim(a, r, y, tilt = 0, s = 1, rz = 0) { return this.at(sin(a) * r, y, cos(a) * r, a, s, tilt, rz); }
  *merge() {
    for (const it of this.q) { this.bake(it); yield; } this.q.length = 0;
    let n = 0, m = 0; for (const p of this.parts) { n += p.attributes.position.count; m += p.index.count; }
    const g = new T.BufferGeometry(), ix = new Uint32Array(m); let o = 0, i = 0;
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['aMat', 4], ['aPart', 4]]) { const a = new Float32Array(n * size); let k = 0; for (const p of this.parts) { const b = p.attributes[name].array; a.set(b, k); k += b.length; } g.setAttribute(name, new T.BufferAttribute(a, size)); yield; }
    for (const p of this.parts) { const b = p.index.array; for (let k = 0; k < b.length; k++) ix[i++] = b[k] + o; o += p.attributes.position.count; }
    g.setIndex(new T.BufferAttribute(ix, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .5, 0), 60); this.parts.length = 0; return g;
  }
  build() { const it = this.merge(); for (;;) { const r = it.next(); if (r.done) return r.value; } }
}
const geom = (pos, ix, k) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); if (k) g.setAttribute('aK', new T.BufferAttribute(new Float32Array(k), 1)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const grid = (n, s, ix, flip, wrap) => { for (let i = 0; i < n; i++) for (let j = 0; j < (wrap ? s : s - 1); j++) { const a = i * s + j, b = i * s + (j + 1) % s, c = a + s, d = b + s; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } };
// profile from the rim down, seen from outside (or from inside); mod(angle, t) shapes the radius
export function lathe(P, seg, ph = 0, len = TAU, mod, inward) {
  const pos = [], ix = [], s = seg + 1; P.forEach(([r, y], i) => { for (let j = 0; j < s; j++) { const a = ph + j / seg * len, q = r * (mod ? mod(a, i / (P.length - 1)) : 1); pos.push(sin(a) * q, y, cos(a) * q); } }); grid(P.length - 1, s, ix, inward); return geom(pos, ix);
}
// swept tube, radius rad(t); aK runs 0..1 along it
export function tube(pts, rad, n = 20, s = 7) {
  const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), F = cv.computeFrenetFrames(n, false), pos = [], k = [], ix = [], P = new T.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, r = typeof rad === 'number' ? rad : rad(t), N = F.normals[i], B = F.binormals[i]; cv.getPointAt(t, P); for (let j = 0; j < s; j++) { const a = j / s * TAU, c = cos(a) * r, d = sin(a) * r; pos.push(P.x + N.x * c + B.x * d, P.y + N.y * c + B.y * d, P.z + N.z * c + B.z * d); k.push(t); } }
  grid(n, s, ix, true, true); return geom(pos, ix, k);
}
export const horn = (pts, r, n = 9, s = 6, p = .8) => tube(pts, (t) => r * Math.pow(1 - t, p) + .004, n, s);
// blade, petal, talon, feather: grows along +y, bends toward +z; prof(t) is the width along it
export function leaf(w, h, d, bend = 0, prof = (t) => Math.pow(sin(PI * Math.min(1, t * .86 + .14)), .8), n = 7, s = 6) {
  const pos = [], k = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.max(.004, prof(t)); for (let j = 0; j < s; j++) { const a = j / s * TAU; pos.push(cos(a) * w * q, h * t, bend * h * t * t + sin(a) * d * q); k.push(t); } } grid(n, s, ix, false, true); return geom(pos, ix, k);
}
const spike = (r, h, bend = 0, n = 5, s = 5) => leaf(r, h, r, bend, (t) => 1 - t, n, s);
export const shard = (r, h, n = 6, tip = .38) => lathe([[.001, h], [r, h * (1 - tip)], [r * .72, 0], [0, 0]], n);
// skin over cross sections [z, half width, top, bottom] along +z
function loft(L, s = 9) {
  const pos = [], ix = []; for (const [z, w, t, b] of [[L[0][0], .001, 0, 0], ...L, [L[L.length - 1][0] + .02, .001, 0, 0]]) for (let j = 0; j < s; j++) { const a = j / s * TAU, c = cos(a), d = sin(a); pos.push(Math.sign(c) * Math.pow(Math.abs(c), .75) * w, d > 0 ? d * t : -d * b, z); } grid(L.length + 1, s, ix, true, true); return geom(pos, ix);
}
// flat outline with two faces, bowed by f(x, y)
function sheet(shape, f, seg = 5, th = .02) {
  const g = new T.ShapeGeometry(shape, seg), p = g.attributes.position, n = p.count, i0 = Array.from(g.index.array), pos = [], ix = []; for (const s of [1, -1]) for (let i = 0; i < n; i++) pos.push(p.getX(i), p.getY(i), f(p.getX(i), p.getY(i)) + s * th); for (let i = 0; i < i0.length; i += 3) ix.push(i0[i], i0[i + 1], i0[i + 2], i0[i] + n, i0[i + 2] + n, i0[i + 1] + n); return geom(pos, ix);
}
const poly = (l) => { const s = new T.Shape(); l.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); s.closePath(); return s; };
const plate = (l, d = .12, bv = .035, bt = bv) => new T.ExtrudeGeometry(poly(l), { depth: d, bevelEnabled: bv > 0, bevelSize: bv, bevelThickness: bt, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -d / 2);
const BOLT = [[-.13, 0], [.2, 0], [.1, .52], [.33, .5], [.02, 1.35], [.09, .78], [-.16, .8]];
export const gemG = (r) => new T.OctahedronGeometry(r, 0), torusG = (R, r, a = 6, b = 40, arc = TAU) => new T.TorusGeometry(R, r, a, b, arc).rotateX(PI / 2);
const ringG = (R, w, h, n = 48) => lathe([[R + w, h], [R + w, -h], [R - w, -h], [R - w, h], [R + w, h]], n);

// ---------- glow kit: all additive parts of a form in one mesh ----------
const G = { halo: 1, flame: 2, bolt: 3, disc: 4, feather: 5, star: 6, beam: 7, ring: 8, mist: 9, mote: 10, flash: 11, arc: 12 };
class Glow {
  constructor() { this.p = []; this.u = []; this.b = []; this.k = []; this.c = []; this.ix = []; this.n = 0; this.quad(G.flash, [0, .2, 0], 5, '#ffffff', 1); }
  v(p, u, v, b, k, c) { this.p.push(p[0], p[1], p[2]); this.u.push(u, v); this.b.push(b[0], b[1], b[2]); this.k.push(k[0], k[1], k[2], k[3]); this.c.push(c.r, c.g, c.b); return this.n++; }
  col(c, e) { return new T.Color(c).multiplyScalar(e); }
  // billboard: size, seed, w = pull toward the camera, B = extra (flame: height)
  quad(kind, p, size, c, e = 1, seed = 0, w = 0, B = [0, 0, 0]) { const C = this.col(c, e), k = [kind, seed, size, w], o = this.n; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) this.v(p, u, v, B, k, C); this.ix.push(o, o + 1, o + 2, o, o + 2, o + 3); return this; }
  // ribbon from a to b that faces the camera; jit = how wild it is
  line(kind, a, b, width, c, e = 1, seed = 0, jit = 0, seg = 9) { const C = this.col(c, e), k = [kind, seed, width, jit], o = this.n; for (let i = 0; i <= seg; i++) for (const s of [0, 1]) this.v(a, i / seg, s, b, k, C); for (let i = 0; i < seg; i++) { const q = o + i * 2; this.ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } return this; }
  // flat ring r0..r1 with polar coordinates, tilted by the matrix
  disc(kind, r0, r1, c, e, seed, m, a0 = 0, a1 = TAU, seg = 48, w = 0) { const C = this.col(c, e), k = [kind, seed, r0, w], o = this.n, P = new T.Vector3(); for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, i / seg); for (const s of [0, 1]) { P.set(sin(a) * (s ? r1 : r0), 0, cos(a) * (s ? r1 : r0)).applyMatrix4(m); this.v([P.x, P.y, P.z], i / seg, s, [a, 0, 0], k, C); } } for (let i = 0; i < seg; i++) { const q = o + i * 2; this.ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } return this; }
  // curved strip through points with a width, swings around root like a wing
  feather(pts, w, c, e, seed, root) { const C = this.col(c, e), k = [G.feather, seed, w, 0], o = this.n, n = pts.length - 1; for (let i = 0; i <= n; i++) { const p = pts[i], q = pts[Math.min(n, i + 1)], r = pts[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, t = i / n, W = w * (.35 + 1.1 * Math.pow(sin(PI * (t * .8 + .1)), .7)); for (const s of [-.5, .5]) this.v([p[0] - dy / l * W * s, p[1] + dx / l * W * s, p[2]], s + .5, t, root, k, C); } for (let i = 0; i < n; i++) { const q = o + i * 2; this.ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } return this; }
  build() { const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); F('position', this.p, 3); F('uv', this.u, 2); F('aB', this.b, 3); F('aK', this.k, 4); F('aC', this.c, 3); g.setIndex(this.ix); g.boundingSphere = new T.Sphere(new T.Vector3(), 60); return g; }
}
export function glowMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms: { ...uniforms, uTime: U.uTime, uNoise: U.uNoise }, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec3 aB,aC;attribute vec4 aK;uniform float uTime,uIn,uSp,uBloom,uFlash,uOpen;varying vec2 vU;varying vec4 vK;varying vec3 vC;varying float vA;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vU=uv;vK=aK;vC=aC*(1.+uBloom*.7);vA=1.;float K=aK.x,T=uTime,S=aK.z,sc=length(modelViewMatrix[0].xyz);vec3 p=position;vec2 q=uv*2.-1.;vec4 m;
if(K<1.5){float s=S*(1.+.06*sin(T*3.+aK.y*7.));m=modelViewMatrix*vec4(p,1.);m.xy+=q*s*sc;m.z+=aK.w*sc;}
else if(K<2.5){float w=S*(.9+.2*sin(T*7.+aK.y*9.)),h=aB.y*(.85+.25*sin(T*5.+aK.y*13.)+uBloom*.5);m=modelViewMatrix*vec4(p,1.);m.xy+=vec2(q.x*w+aB.x*uv.y+sin(T*4.+aK.y*5.+uv.y*3.)*.12*uv.y,(uv.y-.12)*h)*sc;m.z+=.15*sc;}
else if(K<3.5||K>6.5&&K<7.5){float t=uv.x,f=floor(T*13.+aK.y*3.),j=aK.w*sin(3.1416*t);vec3 d=aB-p,r=vec3(h1(floor(t*9.)+f*1.7+aK.y),h1(floor(t*9.)*3.1+f*2.3+aK.y),h1(floor(t*9.)*5.3+f*.7+aK.y))-.5;p+=d*t+r*j;
 if(K<3.5)vA=step(aK.y>50.?.62:.18,h1(f*.37+aK.y));m=modelViewMatrix*vec4(p,1.);vec2 v=(modelViewMatrix*vec4(d,0.)).xy;v=normalize(v+1e-4);m.xy+=vec2(-v.y,v.x)*q.y*S*sc*(1.-.5*t*step(K,3.5));m.z+=.05*sc;}
else if(K<4.5||K>11.5)m=modelViewMatrix*vec4(p,1.);
else if(K<5.5){vec3 d=p-aB;float a=sign(d.x)*(sin(T*2.1-length(d)*.55)*.13+uBloom*.3+uOpen*.12),c=cos(a),s=sin(a);d.xy=vec2(d.x*c-d.y*s,d.x*s+d.y*c);m=modelViewMatrix*vec4(aB+d*mix(.35,1.,uIn),1.);}
else if(K<6.5){float w=pow(max(0.,sin(T*(1.3+aK.y*.7)+aK.y*17.)),6.);vA=w;m=modelViewMatrix*vec4(p,1.);m.xy+=q*S*(.4+w)*sc;m.z+=.3*sc;}
else if(K<8.5){m=modelViewMatrix*vec4(p,1.);m.xy+=q*S*sc;m.z+=aK.w*sc;}
else if(K<9.5){float t=fract(T*.32+aK.y);p+=vec3(p.x*t*.35,-t*t*2.1,p.z*t*.35);vA=sin(3.1416*t);m=modelViewMatrix*vec4(p,1.);m.xy+=q*S*(.6+t)*sc;m.z+=.2*sc;}
else if(K<10.5){float a=uSp*(.35+.4*h1(aK.y))+aK.y*6.283,c=cos(a),s=sin(a);p=vec3(p.x*c+p.z*s,p.y+sin(T*1.7+aK.y*20.)*.22,p.z*c-p.x*s);vA=.6+.4*sin(T*5.+aK.y*30.);m=modelViewMatrix*vec4(p,1.);m.xy+=q*S*sc;}
else {m=modelViewMatrix*vec4(p,1.);m.xy+=q*S*(.35+1.15*(1.-uFlash))*sc;m.z+=2.4*sc;}
gl_Position=projectionMatrix*m;if(K<10.5||K>11.5?uIn<.004||vA<.01:uFlash<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: /* glsl */`uniform sampler2D uNoise;uniform float uTime,uIn,uFlash;uniform vec3 uGlow;varying vec2 vU;varying vec4 vK;varying vec3 vC;varying float vA;
float sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
void main(){float K=vK.x,T=uTime,a=0.,cover=0.;vec3 c=vC;vec2 q=vU*2.-1.;float r=length(q);
if(K<1.5){a=max(0.,1.-r);a=a*a*(.55+.45*a);}
else if(K<2.5){vec2 n=vec2(vU.x*.35+vK.y*.37,vU.y*.3-T*(.55+.1*fract(vK.y*7.)));float z=texture2D(uNoise,n).b*.62+texture2D(uNoise,n*2.3).a*.38,w=1.-abs(q.x),y=vU.y;float f=w*1.15*(1.-y*.55)-y*.62+(z-.5)*1.05*(.25+y);f*=sst(0.,.14,y);a=sst(.08,.34,f);c=mix(vC,vC*vec3(1.35,2.3,3.2)+.12,sst(.3,.75,f));}
else if(K<3.5){float w=abs(q.y);a=sst(1.,.0,w)*.35+sst(.34,.12,w)*1.6;c=mix(vC,vec3(2.4),sst(.4,.1,w));a*=sst(0.,.02,vU.x)*sst(1.,.98,vU.x);}
else if(K<4.5||K>11.5){float g=vU.x*(K>11.5?1.:4.),y=vU.y;vec2 n=vec2(g+T*.13*(1.4-y)+y*.55,y*.55+vK.y);float z=texture2D(uNoise,n).b,z2=texture2D(uNoise,n*vec2(2.,1.5)+vec2(T*.09,.3)).a;
 float ed=sst(0.,.07,y)*sst(1.,.35,y);a=ed*(.22+1.25*z*z2*1.5)*(1.-y*.45);c=mix(vec3(3.,2.3,1.5),vC,sst(.0,.26,y));c=mix(c,vec3(.75,.12,1.1),sst(.26,.62,y));c=mix(c,vec3(.12,.05,.5),sst(.6,1.,y));
 if(K>11.5){ed=sst(0.,.12,y)*sst(1.,.25,y)*sst(0.,.18,vU.x)*sst(1.,.82,vU.x);a=ed*(.5+.9*z);c=mix(vec3(3.,2.4,1.6),vC,sst(.0,.5,y));}
 else {a*=.72+.5*sin(vU.x*6.2832+2.2);a=a*1.25+ed*.2*(1.-y);}cover=.85;}
else if(K<5.5){float y=vU.y,x=abs(q.x),e=sst(1.,.86,x),sf=sst(.16,.04,x),ed=sst(.5,.86,x),gl=pow(.5+.5*sin(y*5.-T*3.2+vK.y*5.),8.);
 c=mix(vec3(1.75,1.7,1.5),vec3(1.7,1.2,.45),sst(.2,.8,y));c=mix(c,vC*vec3(1.1,.55,.16),max(sst(.75,1.,y),ed*.85));c*=(.93+.07*sin(y*60.-x*14.))*(.85+.8*gl);c+=vec3(1.4,1.2,.8)*sf*(1.-y)*.8;a=e*sst(1.,.86,y)*sst(0.,.05,y)*(.96-.25*y);cover=.92;}
else if(K<6.5){float x=abs(q.x),y=abs(q.y);a=max(0.,1.-r)*(.012/(x*y+.012)+pow(max(0.,1.-r),6.)*1.5);}
else if(K<7.5){float w=abs(q.y);a=(sst(1.,.0,w)*.35+sst(.45,.1,w))*(.55+.6*pow(.5+.5*sin(vU.x*14.-T*11.+vK.y*3.),3.));c=mix(vC,vC*1.6+.5,sst(.45,.05,w));}
else if(K<8.5){float d=abs(r-.8);a=exp(-d*d*900.)*1.4+exp(-d*14.)*.35*step(r,1.);a*=sst(1.,.94,r);}
else if(K<9.5){a=max(0.,1.-r);a=a*a*.55*(.5+texture2D(uNoise,vU*.4+vK.y).b);}
else if(K<10.5){a=max(0.,1.-r);a=a*a*a*2.4;}
else {float g=atan(q.y,q.x),z=texture2D(uNoise,vec2(g*.477,.2)).b;a=pow(max(0.,1.-r),2.2)*2.2+pow(max(0.,1.-r*.92),3.)*z*2.2;a*=uFlash;c=mix(uGlow*1.4,vec3(1.8,1.7,1.5),sst(.75,.1,r));}
a*=vA*(K<10.5||K>11.5?uIn:1.);if(a<.003)discard;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,min(a*cover,.7));}`,
  });
}

// ---------- shared parts ----------
const PROF = [[1.8, -.02], [1.8, -.16], [1.77, -.45], [1.62, -.82], [1.32, -1.14], [.9, -1.38], [.45, -1.5], [0, -1.53]], INN = [[1.68, -.02], [1.66, -.4], [1.52, -.74], [1.24, -1.04], [.86, -1.26], [.45, -1.38], [0, -1.4]];
function shell(k, P, sp, inn, seg = 16, mod) { for (const s of [1, -1]) { k.on(s > 0 ? A.front : A.back, 0, 0, [0, -.7, s * .8]); const ph = s > 0 ? -PI / 2 : PI / 2; k.geo(lathe(P, seg, ph, PI, mod), sp); k.geo(lathe(INN, 16, ph, PI, null, true), inn); } k.on(); }
const DIAG = [45, 135, 225, 315].map((a) => a * D);
function rods(k, s, t = .042, eye = s) { k.on(0, .34); for (const a of DIAG) { const x = sin(a), z = cos(a); k.beam([x * 1.74, .1, z * 1.74], [x * .14, 2.32, z * .14], t, s, 6); k.torus(.13, .045, eye, x * 1.74, .16, z * 1.74, [0, a, 0], 5, 10); } k.on(); }
function chain(k, a, b, r, s, s2 = s) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (r * 2.25)), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d); for (let i = 0; i <= n; i++) { const t = i / n, g = new T.TorusGeometry(r, r * .34, 4, 8).scale(.72, 1.25, 1); if (i & 1) g.rotateY(PI / 2); g.applyQuaternion(q); k.geo(g, i % 3 === 1 ? s2 : s, lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); } }
const CL = 9; // cables are built this long and cut to length in the shader
const cableOf = (f) => (k) => { k.on(A.cable); f(k); };
const helix = (R, y0, y1, turns, ph = 0, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = ph + t * turns * TAU; return [sin(a) * (typeof R === 'function' ? R(t) : R), lerp(y0, y1, t), cos(a) * (typeof R === 'function' ? R(t) : R)]; });
const mat4 = (rx, ry = 0, rz = 0, x = 0, y = 0, z = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

const GD = { c: '#ffd84a', g: '#ffb01c', r: .2, m: .8, e: .14 }, GP = { c: '#fff2a8', g: '#ffc83a', r: .16, m: .75, e: .16 };
const gem = (c, e = .5) => ({ c, e, r: .1, m: .1, id: S.gem, flat: 1 });

// ---------- the forms ----------
export const FORMS = [];
// 0: the steel scoop everybody knows
FORMS[0] = {
  glow: '#ffb05a', glow2: '#ff7a2a', paint: null,
  *body(k) {
    const SH = { c: '#a9b6d6', g: '#566086', r: .34, m: .55 }; shell(k, PROF, SH, { c: '#4a4866', g: '#2a2540', r: .5, m: .4 }); yield;
    for (const s of [1, -1]) { const ph = s > 0 ? -PI / 2 : PI / 2; for (let i = 0; i < 4; i++) { const a = ph + (i + .5) * PI / 4; k.on(s > 0 ? A.front : A.back, .2 + i * .07, 1, [sin(a) * 1.79, -.36, cos(a) * 1.79]); k.rim(a, 1.79, -.36); k.box(.24, .62, .12, DK, 0, 0, 0, [.12, 0, 0], .04); for (const y of [-.17, .17]) k.sph(.05, ST, 0, y, .08, null, 6, 5); k.end(); }
      k.on(s > 0 ? A.front : A.back, .12, 0, [0, -.72, 0]); k.geo(new T.TorusGeometry(1.7, .06, 5, 16, PI), YD, 0, -.72, 0, [PI / 2, 0, s > 0 ? 0 : PI]);
      for (let i = -3; i <= 3; i++) k.on(s > 0 ? A.front : A.back, .3).box(.16, .3, .12, Y, i * .36, -1.5 + i * i * .055, s * .07, [s * .25, 0, i * .22], .03); }
    k.on(0, .12, 0, [0, 0, 0]); k.torus(1.76, .13, Y, 0, 0, 0, [PI / 2, 0, 0], 9, 40); for (const s of [-1, 1]) k.cyl(.2, .2, .26, 12, DK, s * 1.88, -.02, 0, [0, 0, PI / 2]);
    rods(k, ST); k.on(0, .6, 0, [0, 2.6, 0]); k.box(.5, .52, .5, Y, 0, 2.5, 0, null, .1); k.box(.54, .12, .54, DK, 0, 2.5, 0, null, .03); k.cyl(.19, .19, .6, 12, IR, 0, 2.78, 0, [PI / 2, 0, 0]);
  },
  cable: cableOf((k) => { for (const z of [-.11, .11]) k.cyl(.035, .035, CL, 6, ST, 0, CL / 2, z); }),
};

// 1: a cauldron of living coal, flame horns, chains and a burning brazier
FORMS[1] = {
  glow: '#ff5a0c', glow2: '#ffb040', paint: { a: '#5a3a3c', d: '#1c0f14', r: .85, m: .1, k: 1 },
  *body(k) {
    const C1 = { c: '#4a3438', g: '#150a0e', r: .92, id: S.crack, flat: 1 }, CO = { c: '#33222a', g: '#170c12', r: .95, flat: 1, id: S.rim }, r = rng(17), HOT = { c: '#ff8426', g: '#2a1216', r: .8, e: 0, e2: 2.6, flat: 1 };
    shell(k, [[1.82, -.02], [1.9, -.3], [1.92, -.62], [1.74, -1.0], [1.32, -1.32], [.72, -1.52], [0, -1.6]], C1, { c: '#3a2028', g: '#3a1418', r: .9 }, 8, (a) => 1 + .02 * sin(a * 9)); yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.77, .1, glow('#ff7a1c', 2.4), 0, .02, 0, [PI / 2, 0, 0], 6, 36);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + r(-.05, .05); k.on(0, .1 + i * .02).rim(a, 1.84, .03).geo(new T.DodecahedronGeometry(r(.17, .25)), CO, 0, 0, 0, [r(6), r(6), r(6)], [1.15, .85, .9]).end(); } yield;
    [180, 145, 215, 112, 248, 80, 280].forEach((a, i) => { const h = [1.55, 1.45, 1.45, 1.3, 1.3, 1.1, 1.1][i], tl = [.4, .5, .5, .72, .72, .95, .95][i]; k.on(0, .25 + i * .06, 1).rim(a * D, 1.88, -.06, tl + .15).geo(leaf(.27, h, .18, -.42, (t) => (1 - t) * (.75 + t), 6, 5), HOT).end(); k.on(0, .3 + i * .06, 1).rim((a + (a > 180 ? 13 : -13)) * D, 1.9, -.06, tl + .35).geo(leaf(.17, h * .6, .12, -.32, (t) => (1 - t) * (.75 + t), 5, 5), HOT).end(); }); yield;
    for (const a of [-52, -18, 18, 52]) k.on(0, .4, 1).rim(a * D, 1.95, -.12, 1.9).geo(leaf(.15, .52, .13, .25, (t) => 1 - t, 4, 5), HOT).end();
    const LK = { c: '#40303a', r: .7, m: .5 }, L2 = { c: '#ff7a24', e: 1.5, r: .8 }; for (const a of DIAG) k.on(0, .45), chain(k, [sin(a) * 1.76, .16, cos(a) * 1.76], [sin(a) * .3, 2.2, cos(a) * .3], .1, LK, L2); yield;
    k.on(0, .7, 0, [0, 2.5, 0]); k.geo(lathe([[.5, 2.72], [.44, 2.45], [.26, 2.24], [0, 2.16]], 8), { ...LK, flat: 1 }); k.geo(lathe([[.5, 2.72], [.36, 2.6], [0, 2.58]], 8, 0, TAU, null, true), glow('#ff8a2a', 2.2)); for (let i = 0; i < 6; i++) k.rim(i * PI / 3, .47, 2.66, .5).geo(spike(.08, .42, -.3), LK).end(); for (let i = 0; i < 7; i++) k.geo(new T.DodecahedronGeometry(.13), i % 2 ? CO : glow('#ff6a14', 1.6), sin(i * 2.4) * .24, 2.68, cos(i * 2.4) * .24, [i, i, 0]);
  },
  light(g) {
    for (let i = 0; i < 9; i++) { const a = (180 + (i - 4) * 27) * D; g.quad(G.flame, [sin(a) * 1.85, 0, cos(a) * 1.85], .42, '#ff6a14', 1.5, i * .37 + .1, 0, [0, 1.15 - Math.abs(i - 4) * .09, 0]); }
    for (const [x, s] of [[-.16, 1.1], [.18, .95], [0, 1.45]]) g.quad(G.flame, [x, 2.6, .05], .42, '#ff7a1c', 1.7, x + 2, 0, [0, s, 0]);
    g.quad(G.halo, [0, -.4, 0], 3.1, '#ff4a0a', .55, 0, -2.4); g.quad(G.halo, [0, 2.9, 0], 1.1, '#ff7a1c', .8, 1); for (let i = 0; i < 10; i++) g.quad(G.mote, [2.1 + (i % 3) * .25, .2 + (i % 5) * .4, 0], .07, '#ff9a3a', 2.4, i * .137);
  },
  cable: cableOf((k) => chain(k, [0, 0, 0], [0, CL, 0], .12, { c: '#40303a', r: .7, m: .5 }, { c: '#ff6a1c', e: 1.3, r: .8 })),
  *mast(k) { const r = rng(5), CO = { c: '#3a2a30', g: '#170c12', r: .95, flat: 1 }; for (let i = 0; i < 16; i++) { const a = i * 2.4, R = 1.15 + r(.6); k.on(0, .05).geo(new T.DodecahedronGeometry(r(.22, .42)), i % 3 ? CO : glow('#ff5a14', 1.5), sin(a) * R, 1.1 + r(.3), cos(a) * R, [r(6), r(6), 0]); } for (const y of [3.2, 5.6, 8]) for (let i = 0; i < 4; i++) k.on(0, y * .08).rim(i * PI / 2 + PI / 4, .92, y, .7).geo(leaf(.14, .75, .1, -.3, (t) => (1 - t) * (.75 + t), 5, 5), { c: '#ffb04a', g: '#2a1216', r: .8, e: 0, e2: 2.4, flat: 1 }).end(); },
};

// 2: a royal cup of gold: crown arches, scroll handles, jewels
FORMS[2] = {
  glow: '#ffc23a', glow2: '#fff0b0', paint: { a: '#ffcf4a', d: '#6a2440', r: .22, m: .8, k: 2 },
  *body(k) {
    const RUBY = gem('#ff2348', .7), SAPH = gem('#2a78ff', .7), EMR = gem('#1fe08a', .55), PRL = { c: '#fff6ea', r: .25, e: .22 };
    shell(k, [[1.86, -.02], [1.9, -.18], [1.78, -.34], [1.86, -.52], [1.8, -.86], [1.48, -1.22], [1.0, -1.46], [.42, -1.6], [0, -1.64]], GD, { c: '#a8541c', g: '#5a1e2a', r: .4, m: .5 }, 40, (a, t) => 1 + (t > .3 ? .055 * Math.abs(cos(a * 7)) * sin(PI * t) : 0)); yield;
    k.on(0, .1, 0, [0, 0, 0]); k.torus(1.8, .13, GP, 0, .02, 0, [PI / 2, 0, 0], 8, 44);
    for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * TAU; k.on(0, .14 + i * .015, 1).rim(a, 1.93, -.2, PI / 2 * 0).geo(gemG(.17), [RUBY, SAPH, EMR][i % 3], 0, 0, .04, null, [1, 1.05, .6]).torus(.17, .035, GP, 0, 0, .02, null, 5, 12).end(); k.on(0, .14).rim(i / 14 * TAU, 1.95, -.2).sph(.06, PRL, 0, 0, 0, null, 7, 5).end(); } yield;
    // lily points, high at the back and low at the sides, nothing in front of the ore
    [180, 140, 220, 100, 260].forEach((a, i) => { const h = [.95, .82, .82, .62, .62][i]; k.on(0, .3 + i * .05, 1).rim(a * D, 1.82, .08, .3); k.c = [sin(a * D) * 1.9, .4, cos(a * D) * 1.9]; k.geo(leaf(.19, h, .06, .1), GP); for (const s of [-1, 1]) k.geo(tube([[s * .06, .08, 0], [s * .3, .34, .02], [s * .42, .58, .06], [s * .3, .62, .1]], (t) => .055 * (1 - t * .5), 8, 5), GD); k.geo(gemG(.1), i % 2 ? RUBY : SAPH, 0, h * .42, .1, null, [1, 1.4, .6]); k.sph(.075, PRL, 0, h + .03, h * .1, null, 7, 6).end(); }); yield;
    // trophy handles
    for (const s of [-1, 1]) { yield; k.on(0, .25, 0, [s * 2.2, -.3, 0]); k.geo(tube([[s * 1.8, -.12, 0], [s * 2.35, .3, 0], [s * 2.92, .1, 0], [s * 2.95, -.5, 0], [s * 2.45, -1.0, 0], [s * 1.75, -1.02, 0], [s * 1.5, -.86, 0]], (t) => .105 + .05 * sin(PI * t), 26, 7), GP); k.geo(tube([[s * 2.35, .3, 0], [s * 2.5, .62, 0], [s * 2.25, .72, 0], [s * 2.18, .52, 0]], (t) => .075 * (1 - t * .55), 10, 5), GD); k.geo(gemG(.15), RUBY, s * 3.05, -.2, .02, null, [.6, 1.3, 1]); }
    // crown arches with pearls
    for (const a of DIAG) { yield; k.on(0, .4); const x = sin(a), z = cos(a), P = [[1.76, .06], [2.0, .75], [1.75, 1.55], [1.0, 2.2], [.2, 2.42]].map(([R, y]) => [x * R, y, z * R]); k.geo(tube(P, (t) => .075 - t * .015, 16, 6), GP); const cv = new T.CatmullRomCurve3(P.map((p) => new T.Vector3(...p))); for (let i = 1; i < 9; i++) { const p = cv.getPointAt(i / 9.2); k.sph(.062, PRL, p.x * 1.04, p.y + .06, p.z * 1.04, null, 6, 5); } } yield;
    k.on(0, .65, 0, [0, 2.7, 0]); k.sph(.4, GD, 0, 2.66, 0, null, 16, 12); k.torus(.41, .05, GP, 0, 2.66, 0, [PI / 2, 0, 0], 6, 22); k.geo(new T.TorusGeometry(.41, .04, 5, 11, PI), GP, 0, 2.66, 0); for (let i = 0; i < 6; i++) k.rim(i * PI / 3, .43, 2.66).geo(gemG(.07), i % 2 ? RUBY : EMR).end(); k.geo(gemG(.24), gem('#fff2ff', .9), 0, 3.22, 0, null, [.8, 1.3, .8]);
    k.on(0, .5, 0, [0, -1.8, 0]); k.sph(.17, GP, 0, -1.7, 0, null, 10, 7); k.geo(gemG(.24), RUBY, 0, -2.0, 0, null, [.8, 1.35, .8]);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 26 * D; k.on(A.swing, .5, 1).rim(a, 1.94, -.5).cyl(.018, .018, .26, 4, GP, 0, .1, 0).geo(gemG(.11), i % 2 ? PRL : EMR, 0, -.12, 0, null, [.8, 1.5, .8]).end(); }
  },
  light(g) {
    const P = [[-1.7, .1, .9], [1.5, .15, 1.2], [.2, .95, -1.95], [-2.95, 0, .1], [2.95, .1, .1], [0, 3.35, .1], [-1.3, .85, -1.5], [1.25, .85, -1.5], [.6, -.7, 1.9], [-.8, -.4, 1.9]]; P.forEach((p, i) => g.quad(G.star, p, .62, '#fff2c0', 1.8, i * .73 + .2));
    g.quad(G.halo, [0, .2, 0], 3.6, '#ffb020', .3, 0, -2.4); g.quad(G.halo, [0, 3.1, 0], .9, '#ffe9a0', .7, 1); for (let i = 0; i < 8; i++) g.quad(G.mote, [2.3 + (i % 3) * .3, .1 + (i % 4) * .5, 0], .06, '#ffe48a', 2.2, i * .173);
  },
  cable: cableOf((k) => { for (const p of [0, PI]) k.geo(tube(helix(.07, 0, CL, 9, p, 70), .055, 80, 5), p ? GP : GD); for (let y = .7; y < CL; y += 1.1) { k.torus(.13, .05, GP, 0, y, 0, [PI / 2, 0, 0], 5, 10); k.geo(gemG(.11), gem('#ff2348', .8), 0, y, .14); } }),
  *mast(k) { [1.9, 3.4, 4.9, 6.4, 7.9].forEach((y, j) => { k.on(0, .1 + j * .15, 0, [0, y, 0]); k.geo(ringG(.98, .07, .11, 4).rotateY(PI / 4), GP, 0, y, 0, null, [1.02, 1, 1.02]); for (let i = 0; i < 4; i++) k.rim(i * PI / 2, .74, y).geo(gemG(.2), gem(['#ff2348', '#2a78ff', '#1fe08a'][(i + j) % 3], .8), 0, 0, .05, null, [1, 1, .55]).end(); }); },
  *boom(k) { k.on(0, .5, 0, [0, 2.9, 0]); k.torus(.42, .08, GP, 0, 2.62, 0, [PI / 2, 0, 0], 6, 20); for (let i = 0; i < 8; i++) k.rim(i * PI / 4, .42, 2.62, .25).geo(leaf(.12, i % 2 ? .42 : .62, .05, .1), GD).sph(.05, { c: '#fff6ea', e: .3 }, 0, i % 2 ? .46 : .66, .05, null, 6, 5).end(); for (let x = -2.6; x < 8.4; x += 1.1) k.on(0, .5 + x * .04).geo(gemG(.15), gem(['#ff2348', '#2a78ff', '#1fe08a'][Math.round(x * 3) % 3 & 3] || '#ff2348', .8), x, .98, 0, null, [.8, 1.2, .8]); },
};

// 3: the claw of the volcano: five armoured fingers close around a maw of fangs
FORMS[3] = {
  glow: '#ff2606', glow2: '#ff7a1a', paint: { a: '#2c2028', d: '#120a10', r: .38, m: .5, k: 3 },
  *body(k) {
    const OB = { c: '#2c2230', g: '#0a060c', r: .3, m: .35, id: S.rim }, OC = { ...OB, id: S.crack, flat: 1, r: .5 }, BONE = { c: '#fff2d8', g: '#c08a5a', r: .4 }, TAL = { c: '#ff6a1c', g: '#150d14', r: .2, m: .4, e: 0, e2: 2.2 }, PL = { c: '#453545', g: '#160e18', r: .28, m: .55, flat: 1, id: S.rim };
    shell(k, [[1.8, -.02], [1.78, -.3], [1.6, -.8], [1.22, -1.25], [.7, -1.62], [0, -1.95]], OC, { c: '#3a1018', g: '#7a1408', r: .7 }, 7); yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.77, .13, { c: '#5a2a34', g: '#1c0c14', r: .45, m: .3 }, 0, 0, 0, [PI / 2, 0, 0], 7, 36); k.torus(1.86, .035, glow('#ff3a0a', 2.4), 0, -.12, 0, [PI / 2, 0, 0], 4, 36);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, b = (1 - cos(a)) / 2; k.on(0, .15 + i * .012, 1).rim(a, 1.76, .06, .42 - b * .15).geo(leaf(.12, .3 + b * .42, .1, -.25, (t) => 1 - t, 4, 5), BONE).end(); } yield;
    // fingers: from the wrist out over the rim and back under the scoop
    [180, 118, -118, 52, -52].forEach((q, i) => {
      const a = q * D, x = sin(a), z = cos(a), F = (R, y) => [x * R, y, z * R], th = i === 0 ? 1.15 : 1; k.on(A.claw, .3 + i * .07, 0, F(2, .6));
      k.geo(tube([F(.22, 2.42), F(1.0, 2.55), F(1.8, 2.12)], (t) => (.2 + .04 * sin(PI * t)) * th, 8, 7), OB); k.geo(tube([F(1.8, 2.12), F(2.42, 1.35), F(2.5, .5)], (t) => (.2 - t * .02) * th, 8, 7), OB); k.geo(tube([F(2.5, .5), F(2.4, -.15), F(2.08, -.75)], (t) => .18 * th, 7, 7), OB); k.geo(horn([F(2.12, -.62), F(2.02, -1.2), F(1.78, -1.75), F(1.2, -2.25)], .22 * th, 10, 6, .7), TAL);
      for (const [R, y, s] of [[1.8, 2.14, .28], [2.52, .52, .27], [2.13, -.66, .23]]) { k.geo(new T.IcosahedronGeometry(s * th, 0), PL, x * R, y, z * R, [i, a, .4]); k.torus(s * .82, .035, glow('#ff3a0a', 2), x * R, y - .02, z * R, [PI / 2, 0, 0], 4, 10); }
      k.rim(a, 1.5, 2.42, .15).geo(leaf(.2, .8, .1, .5, (t) => 1 - t, 5, 5), PL).end(); k.rim(a, 2.5, 1.35, .9).geo(leaf(.19, .95, .11, .3, (t) => 1 - t, 5, 5), PL).end(); k.rim(a, 2.58, .55, 1.15).geo(leaf(.18, .85, .1, .25, (t) => 1 - t, 5, 5), PL).end();
    }); yield;
    k.on(0, .62, 0, [0, 2.6, 0]); k.geo(lathe([[.3, 3.05], [.42, 2.9], [.36, 2.6], [.46, 2.42], [.3, 2.2], [0, 2.1]], 7), { ...OC, flat: 1 }); k.torus(.4, .05, glow('#ff3a0a', 2.4), 0, 2.76, 0, [PI / 2, 0, 0], 5, 14); for (let i = 0; i < 7; i++) k.rim(i / 7 * TAU, .38, 2.88, .8).geo(spike(.09, .55, -.2), PL).end(); k.sph(.2, glow('#ff4a10', 2.8), 0, 2.1, 0, null, 10, 8);
  },
  light(g) { g.quad(G.halo, [0, -.6, 0], 3, '#ff1c04', .6, 0, -2.4); g.quad(G.halo, [0, 2.2, .3], .9, '#ff4a10', 1, 2); for (let i = 0; i < 14; i++) g.quad(G.mote, [1.9 + (i % 4) * .3, -.6 + (i % 6) * .55, 0], .07, i % 2 ? '#ff4a14' : '#ffa030', 2.6, i * .117); for (const a of [180, 118, -118, 52, -52]) g.quad(G.halo, [sin(a * D) * 1.1, -1.85, cos(a * D) * 1.1], .5, '#ff5a14', .9, a); },
  cable: cableOf((k) => { chain(k, [0, 0, 0], [0, CL, 0], .15, { c: '#3a2c3a', r: .3, m: .6 }, { c: '#241a24', r: .3, m: .6 }); for (let y = .5, i = 0; y < CL; y += .68, i++) k.rim(i * 2.1, .06, y, 1.3).geo(spike(.05, .36), { c: '#ff5a1c', g: '#241a24', r: .4, e: 0, e2: 1.6 }).end(); }),
  *mast(k) { const PL = { c: '#54404e', g: '#160e18', r: .3, m: .5, flat: 1 }; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) k.on(0, .05 + j * .1).rim(i * PI / 2 + PI / 4, .84, 1.5 + j, .75).geo(leaf(.16, .95 - (j % 2) * .3, .1, -.35, (t) => 1 - t, 5, 5), PL).end(); },
  *boom(k) { const PL = { c: '#54404e', g: '#160e18', r: .3, m: .5, flat: 1 }; for (let i = 0; i < 15; i++) { const x = -3.1 + i * .82; k.on(0, .3 + i * .035).at(x, .82, 0, 0, 1, 0, .5).geo(leaf(.2, .95 - (i % 2) * .35, .08, 0, (t) => 1 - t, 5, 5), PL).end(); } for (const s of [-1, 1]) k.on(0, .5).geo(horn([[0, 2.5, 0], [s * .5, 2.95, 0], [s * 1.0, 3.05, 0], [s * 1.35, 3.7, 0]], .17, 12, 7), { c: '#ff6a1c', g: '#1c121c', r: .3, m: .3, e: 0, e2: 1.6 }); },
};

// 4: an emerald dragon lies around the scoop, wings behind the ore, a pearl in its claws
const DRG = [[3.0, 1.35, -.35], [3.12, .8, -.1], [2.85, .2, .3], [2.35, -.3, .95], [1.5, -.62, 1.68], [.3, -.72, 2.12], [-1.0, -.58, 1.98], [-1.95, -.25, 1.25], [-2.42, .2, .35], [-2.45, .75, -.3], [-2.4, 1.3, -.3], [-2.5, 1.72, .12]];
FORMS[4] = {
  glow: '#46ff9a', glow2: '#ffe25a', paint: { a: '#1fc47c', d: '#5a3a10', r: .35, m: .35, k: 4 },
  *body(k) {
    const SC = { c: '#2ee68c', g: '#067a58', r: .3, m: .35, id: S.scale }, SK = { c: '#26d684', g: '#0a8a62', r: .35, m: .25 }, BL = { c: '#ffe9a0', g: '#d8a43a', r: .45, m: .2 }, FIN = { c: '#ffd24a', g: '#ff7a2a', r: .35, m: .3, e: .12 }, WH = { c: '#fffbe8', r: .3 };
    shell(k, PROF, { c: '#12a068', g: '#04382f', r: .32, m: .45, id: S.scale }, { c: '#245048', g: '#0c2a26', r: .5, m: .3 }, 18); yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.77, .125, GD, 0, 0, 0, [PI / 2, 0, 0], 8, 40); for (let i = 0; i < 12; i++) k.on(0, .15, 1).rim((i + .5) / 12 * TAU, 1.88, -.02).geo(gemG(.1), gem('#7affc0', .8), 0, 0, .02, null, [1.2, .9, .6]).end();
    // body, belly line and back fins
    const cv = new T.CatmullRomCurve3(DRG.map((p) => new T.Vector3(...p))), R = (t) => .04 + .29 * Math.pow(sin(PI * Math.min(.62, t * .78)), .9) - Math.max(0, t - .75) * .28; k.on(0, .22, 0, [0, -.3, 1]);
    k.geo(tube(DRG, R, 64, 10), { ...SC, g: undefined, c: '#22d07e' }); yield; k.geo(tube(DRG.map(([x, y, z]) => [x * .985, y - .045, z * .985]), (t) => R(t) * .93, 48, 7), BL); yield;
    const P = new T.Vector3(); for (let i = 1; i < 26; i++) { const t = i / 26; cv.getPointAt(t, P); const a = Math.atan2(P.x, P.z), q = R(t), up = clamp((t - .74) / .14), dn = clamp((.2 - t) / .15); k.on(0, .2 + t * .3).at(P.x + sin(a) * q * .55, P.y + q * .75, P.z + cos(a) * q * .55 - up * q * .7, a, 1, .45 - up * 1.3 + dn * .2).geo(leaf(.075 + q * .2, .16 + q * .95, .03, .1, (u) => (1 - u) * (.7 + u), 4, 4), { ...FIN, flat: 1 }).end(); } yield;
    k.on(0, .24, 0, [3, 1.3, -.3]); for (const [q, h] of [[0, .62], [.7, .46], [-.7, .46]]) k.at(3.0, 1.3, -.35, .2, 1, 0, q).geo(leaf(.13, h, .04, 0), { ...FIN, flat: 1 }).end();
    // front paws over the rim
    for (const [q, s] of [[-38, 1], [30, 1]]) { k.on(0, .34, 0, [sin(q * D) * 1.9, 0, cos(q * D) * 1.9]).rim(q * D, 1.86, 0, 0, s); k.geo(tube([[0, -.55, .3], [0, -.18, .36], [0, .1, .1]], (t) => .15 - t * .03, 6, 7), SK); for (const x of [-.13, 0, .13]) k.geo(horn([[x, .12, .14], [x * 1.4, .24, -.02], [x * 1.5, .1, -.2]], .065, 6, 5), GP); k.end(); }
    // head
    k.on(0, .5, 0, [-2.5, 1.85, .3]).at(-2.52, 1.84, .28, HEAD, 1.3, .16);
    k.geo(loft([[-.42, .19, .15, -.17], [-.18, .29, .27, -.16], [.08, .29, .26, -.09], [.28, .21, .17, -.06], [.56, .185, .13, -.06], [.8, .19, .15, -.07], [.93, .12, .08, -.05]], 10), SK); k.geo(loft([[.1, .19, .02, -.045], [.5, .15, .0, -.035], [.86, .11, .0, -.03]], 8), { c: '#7a1430', r: .5 }, 0, -.06, 0);
    for (const s of [-1, 1]) {
      k.geo(new T.SphereGeometry(.09, 9, 7), { c: '#ffe23a', e: 3, r: .3 }, s * .235, .15, .16, null, [.6, .85, 1]); k.geo(new T.SphereGeometry(.05, 6, 5), { c: '#1a0a04', r: .2 }, s * .285, .15, .175, null, [.4, 1.5, .5]); k.at(s * .23, .24, .14, 0, 1, 1.25, s * -.5).geo(leaf(.075, .42, .05, -.1), GD).end();
      k.geo(horn([[s * .15, .22, -.18], [s * .3, .5, -.45], [s * .42, .62, -.85], [s * .4, .9, -1.2]], .1, 11, 7), { c: '#fff2c0', g: '#e09018', r: .3, m: .4 }); k.geo(horn([[s * .24, .06, -.25], [s * .45, .14, -.5], [s * .52, .3, -.78]], .065, 7, 6), { c: '#fff2c0', g: '#e09018', r: .3, m: .4 });
      for (let i = 0; i < 3; i++) k.at(s * .25, -.02 - i * .07, -.22 + i * .06, s * (1.9 - i * .15), 1, 1.35 + i * .25).geo(leaf(.08, .42 - i * .07, .03, .1), { ...FIN, flat: 1 }).end();
      k.sph(.035, { c: '#04281e', r: .5 }, s * .09, .13, .86, null, 6, 5); k.geo(tube([[s * .15, .02, .82], [s * .5, -.02, .95], [s * .8, -.22, .7], [s * .95, -.1, .35]], (t) => .03 * (1 - t) + .008, 12, 4), GP); k.geo(spike(.045, .19), WH, s * .13, -.05, .84, [PI, 0, 0]); for (let i = 0; i < 4; i++) k.geo(spike(.03, .11), WH, s * (.165 - (i === 3 ? -.02 : 0)), -.05, .66 - i * .13, [PI, 0, 0]);
    }
    k.on(A.jaw, .5, 0, [-2.52 + sin(HEAD) * .02, 1.74, .3]); k.geo(loft([[-.12, .2, -.08, -.2], [.12, .19, -.1, -.23], [.45, .14, -.1, -.2], [.74, .1, -.09, -.17]], 9), { ...BL, c: '#2ed88a', g: '#e8c85a' }); k.geo(loft([[.15, .1, -.06, -.1], [.5, .08, -.05, -.09], [.7, .04, -.03, -.06]], 7), { c: '#ff3a5a', r: .4, e: .3 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.geo(spike(.028, .12), WH, s * (.12 - (3 - i) * .008), -.1, .2 + i * .15); for (const s of [-1, 0, 1]) k.geo(horn([[s * .06, -.18, .5], [s * .1, -.36, .5], [s * .12, -.5, .4]], .04, 5, 4), FIN); k.end(); yield;
    // wings
    const w = new T.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(.15, .85, .72, 1.3); w.quadraticCurveTo(1.45, 1.75, 2.15, 1.9); w.quadraticCurveTo(1.85, 1.35, 2.2, .92); w.quadraticCurveTo(1.65, .82, 1.72, .22); w.quadraticCurveTo(1.2, .4, 1.0, -.16); w.quadraticCurveTo(.55, .12, 0, 0);
    yield; for (const s of [-1, 1]) { yield; const root = [s * 1.35, .2, -1.2]; k.on(A.wing, .42, 0, root).at(...root, s * .3, 1.02, -.12); const bow = (x, y) => -.1 * x * x + .16 * sin(x * 4) * .4, g = sheet(w, bow, 6); if (s < 0) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); } k.geo(g, { c: '#5affb0', g: '#0c8a6a', r: .5, e: .16 });
      const B = (l, q) => k.geo(tube(l.map(([x, y]) => [s * x, y, bow(x, y)]), (t) => q * (1 - t * .75), 8, 5), GD); B([[0, 0], [.3, .8], [.74, 1.32]], .09); B([[.74, 1.32], [1.45, 1.76], [2.2, 1.94]], .065); B([[.74, 1.32], [1.5, 1.25], [2.24, .92]], .05); B([[.74, 1.32], [1.3, .85], [1.74, .2]], .05); B([[.74, 1.32], [.95, .6], [1.0, -.18]], .045); k.geo(horn([[s * .72, 1.28, 0], [s * .72, 1.52, .05], [s * .9, 1.66, .1]], .06, 6, 5), GP); k.end(); } yield;
    // a claw holds the pearl
    rods(k, GD, .05, GP); k.on(0, .6, 0, [0, 2.75, 0]); k.sph(.4, { c: '#b8ffd8', g: '#2ae88a', e: .9, r: .12, id: S.gem }, 0, 2.78, 0, null, 18, 14); k.geo(lathe([[.16, 2.46], [.3, 2.38], [.26, 2.24], [0, 2.18]], 10), GD); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4, x = sin(a), z = cos(a); k.geo(horn([[x * .22, 2.38, z * .22], [x * .5, 2.62, z * .5], [x * .47, 2.95, z * .47], [x * .22, 3.18, z * .22]], .085, 9, 5, .6), GP); }
  },
  light(g) {
    const hx = -2.52 + sin(HEAD) * 1.2, hz = .28 + cos(HEAD) * 1.2; g.quad(G.halo, [-2.52, 2.05, .62], .55, '#ffe23a', .9, 1, .3); g.quad(G.halo, [0, 2.78, 0], 1.5, '#3aff9a', .95, 2, .2); g.quad(G.halo, [0, 0, 0], 3.4, '#18d87a', .26, 0, -2.4);
    for (let i = 0; i < 3; i++) g.quad(G.flame, [hx + sin(HEAD) * i * .1, 1.5 - i * .05, hz + cos(HEAD) * i * .1], .26, '#2aff8a', 1.1, i * .7 + .3, 0, [-.35, .55 + i * .12, 0]); for (let i = 0; i < 12; i++) g.quad(G.mote, [2.2 + (i % 3) * .35, .1 + (i % 5) * .5, 0], .07, i % 3 ? '#6affb0' : '#ffe25a', 2.4, i * .131);
  },
  cable: cableOf((k) => { for (const p of [0, PI]) k.geo(tube(helix(.085, 0, CL, 7, p, 60), .06, 72, 5), { c: p ? '#1fb874' : '#ffc83a', r: .4, m: .3 }); for (let y = .4, i = 0; y < CL; y += .55, i++) k.rim(i * 2.2, .1, y, 1).geo(leaf(.1, .34, .03, .2), { c: '#6affb0', g: '#0c9a66', r: .5, flat: 1 }).end(); }),
  *mast(k) { const H = helix((t) => 1.1 - .12 * sin(PI * t), 1.3, 8.7, 3.2, .6, 40), R = (t) => .06 + .19 * Math.pow(sin(PI * clamp(t * .92 + .03)), .6); k.on(0, .3, 0, [0, 4.6, 0]).geo(tube(H, R, 110, 8), { c: '#2ee68c', g: '#0a8a62', r: .32, m: .3, id: S.scale }); const cv = new T.CatmullRomCurve3(H.map((p) => new T.Vector3(...p))), P = new T.Vector3(); for (let i = 1; i < 34; i++) { cv.getPointAt(i / 34, P); k.on(0, .1 + i * .02).rim(Math.atan2(P.x, P.z), Math.hypot(P.x, P.z) + R(i / 34) * .7, P.y + .06, .9).geo(leaf(.12, .34, .03, .1, (u) => (1 - u) * (.7 + u), 4, 4), { c: '#ffd24a', g: '#ff7a2a', r: .35, flat: 1 }).end(); } },
  *boom(k) { for (let i = 0; i < 13; i++) k.on(0, .4 + i * .03).at(-2.9 + i * .92, .84, 0, 0, 1, 0, .4).geo(leaf(.24, .62, .04, 0, (u) => (1 - u) * (.8 + u), 5, 4), { c: '#ffd24a', g: '#1fc47c', r: .4, flat: 1 }).end(); for (const s of [-1, 1]) k.on(0, .5).geo(horn([[0, 2.5, s * .1], [-.3, 2.9, s * .3], [-.9, 3.1, s * .45], [-1.3, 3.6, s * .4]], .15, 12, 6), GP); },
};

// 5: the core engine: white armour, wobbling rings, thrusters and a plasma heart
FORMS[5] = {
  glow: '#18c8ff', glow2: '#b04aff', paint: { a: '#dfe9f6', d: '#26304e', r: .32, m: .35, k: 5 },
  *body(k) {
    const W = { c: '#f2f7ff', g: '#a8b8d4', r: .28, m: .25 }, GR = { c: '#39425f', g: '#1c2238', r: .4, m: .6 }, PZ = { c: '#4ae0ff', e: 2.6, r: .5 }, FL = { c: '#3ad8ff', e: 2.4, r: .5, id: S.flow }, VI = { c: '#c46aff', e: 2.2, r: .5 };
    shell(k, [[1.84, -.02], [1.88, -.1], [1.88, -.34], [1.74, -.38], [1.74, -.46], [1.86, -.5], [1.78, -.8], [1.6, -.84], [1.58, -.92], [1.62, -.96], [1.3, -1.24], [.95, -1.34], [0, -1.36]], W, { c: '#414a68', g: '#232a44', r: .4, m: .5 }, 20); yield;
    k.on(0, .1, 0, [0, 0, 0]); k.geo(ringG(1.78, .15, .09, 48), GR); k.torus(1.8, .05, PZ, 0, .1, 0, [PI / 2, 0, 0], 5, 44); k.torus(1.77, .045, FL, 0, -.42, 0, [PI / 2, 0, 0], 5, 44); k.torus(1.61, .045, FL, 0, -.88, 0, [PI / 2, 0, 0], 5, 40);
    for (let i = 0; i < 10; i++) k.on(i > 2 && i < 8 ? A.back : A.front, .16 + i * .02, 1).rim(i / 10 * TAU, 1.86, -.64).box(.34, .22, .1, i % 2 ? GR : { c: '#ffb23a', r: .4, m: .2 }, 0, 0, 0, null, .03).end(); yield;
    // plasma heart with a turbine
    k.on(0, .5, 0, [0, -1.6, 0]); k.sph(.5, { c: '#9af2ff', g: '#a85aff', e: 2.4, r: .4 }, 0, -1.58, 0, null, 16, 12); k.geo(ringG(1.02, .06, .1, 36), GR, 0, -1.5, 0); k.on(A.spinB, .5, 0, [0, -1.5, 0]); for (let i = 0; i < 9; i++) k.rim(i / 9 * TAU, .72, -1.5, 0, 1, .6).box(.24, .04, .52, W, 0, 0, 0, null, .015).end(); yield;
    // wobbling rings with nodes
    for (const [R, an, a, n] of [[2.36, A.gyroA, W, 4], [2.78, A.gyroB, GR, 6]]) { yield; k.on(an, an === A.gyroA ? .3 : .4, 0, [0, 0, 0]); k.geo(ringG(R, .055, .1, 60), a); k.torus(R - .062, .032, an === A.gyroA ? PZ : VI, 0, 0, 0, [PI / 2, 0, 0], 4, 56); for (let i = 0; i < n; i++) { const q = i / n * TAU; k.rim(q, R, 0).box(.4, .3, .22, an === A.gyroA ? GR : W, 0, 0, 0, null, .06).box(.2, .12, .26, an === A.gyroA ? PZ : VI, 0, 0, 0, null, .02).end(); } } yield;
    for (const a of DIAG) { k.on(0, .55, 1, [sin(a) * 2.02, -.5, cos(a) * 2.02]).rim(a, 2.03, -.46); k.cyl(.17, .2, .62, 12, W, 0, 0, 0); k.sph(.17, { c: '#ffb23a', r: .35, m: .2 }, 0, .31, 0, null, 12, 6); k.cyl(.14, .23, .2, 12, GR, 0, -.38, 0); k.cyl(.15, .15, .04, 12, PZ, 0, -.48, 0); k.box(.1, .3, .2, GR, 0, 0, -.18, null, .02).end(); }
    k.on(0, .4); for (const a of DIAG) { const x = sin(a), z = cos(a); k.beam([x * 1.78, .1, z * 1.78], [x * 1.3, .72, z * 1.3], .06, GR, 6); k.sph(.09, PZ, x * 1.3, .74, z * 1.3, null, 8, 6); } yield;
    k.on(0, .65, 0, [0, 2.6, 0]); k.cyl(.42, .5, .3, 6, W, 0, 2.62, 0); k.cyl(.3, .42, .22, 6, GR, 0, 2.86, 0); k.cyl(.5, .3, .2, 6, GR, 0, 2.38, 0); k.sph(.2, PZ, 0, 2.28, 0, null, 10, 8); k.on(A.spin, .7, 0, [0, 2.62, 0]); k.geo(ringG(.78, .035, .07, 32), W, 0, 2.62, 0); k.torus(.73, .025, PZ, 0, 2.62, 0, [PI / 2, 0, 0], 4, 28); for (let i = 0; i < 3; i++) k.rim(i / 3 * TAU, .78, 2.62).box(.2, .2, .14, { c: '#ffb23a', r: .4 }, 0, 0, 0, null, .04).end();
  },
  light(g) {
    for (const a of DIAG) { const x = sin(a), z = cos(a); g.line(G.beam, [x * 1.3, .74, z * 1.3], [x * .1, 2.3, z * .1], .1, '#2ad0ff', 1.5, a, .05); g.line(G.bolt, [x * 1.3, .74, z * 1.3], [0, 2.3, 0], .05, '#9ae8ff', 1.6, a + 3, .28); for (const s of [0, 1]) g.quad(G.flame, [x * 2.03, -.95 - s * .02, z * 2.03], .2 - s * .05, '#2ab0ff', 1.7, a + s, 0, [0, -1.0 + s * .3, 0]); }
    g.quad(G.halo, [0, -1.6, 0], 1.7, '#5a9aff', .95, 0); g.quad(G.halo, [0, 0, 0], 3.5, '#1a7aff', .24, 1, -2.4); g.quad(G.halo, [0, 2.45, 0], 1.0, '#3ad8ff', .8, 2); for (let i = 0; i < 8; i++) g.quad(G.mote, [2.36 + (i % 2) * .4, .1 * i - .3, 0], .08, i % 2 ? '#6ae8ff' : '#c87aff', 2.6, i * .125);
  },
  cable: cableOf((k) => { k.cyl(.075, .075, CL, 8, { c: '#39425f', r: .4, m: .6 }, 0, CL / 2, 0); k.geo(tube(helix(.1, 0, CL, 8, 0, 60), .03, 90, 4), { c: '#3ad8ff', e: 2.4, id: S.flow }); for (let y = .3; y < CL; y += .62) k.cyl(.13, .13, .14, 8, { c: '#f2f7ff', r: .3 }, 0, y, 0); }),
  *mast(k) { [2.6, 4.6, 6.6].forEach((y, j) => { k.on(j & 1 ? A.spinB : A.spin, .2 + j * .2, 0, [0, y, 0]); k.geo(ringG(1.32, .06, .12, 40), { c: '#f2f7ff', g: '#a8b8d4', r: .3, m: .2 }, 0, y, 0); k.torus(1.25, .035, { c: j & 1 ? '#c46aff' : '#4ae0ff', e: 2.4 }, 0, y, 0, [PI / 2, 0, 0], 4, 36); for (let i = 0; i < 4; i++) k.rim(i * PI / 2, 1.34, y).box(.36, .34, .2, { c: '#39425f', r: .4, m: .5 }, 0, 0, 0, null, .05).box(.18, .12, .24, { c: '#4ae0ff', e: 2.4 }, 0, 0, 0, null, .02).end(); }); for (const s of [-1, 1]) for (const t of [-1, 1]) k.on(0, .1).cyl(.045, .045, 7.6, 6, { c: '#3ad8ff', e: 1.7, id: S.flow }, s * .74, 5, t * .74); },
  *boom(k) { k.on(0, .5, 0, [2, .9, 0]); k.beam([-3.4, .97, 0], [8.6, .97, 0], .05, { c: '#3ad8ff', e: 1.8, id: S.flow }, 6); k.on(A.spin, .5, 0, [0, 2.9, 0]); k.geo(ringG(.7, .05, .09, 32), { c: '#f2f7ff', r: .3 }, 0, 2.95, 0); k.torus(.64, .03, { c: '#4ae0ff', e: 2.4 }, 0, 2.95, 0, [PI / 2, 0, 0], 4, 28); k.sph(.26, { c: '#9af2ff', e: 2.2 }, 0, 2.95, 0, null, 12, 9); },
};

// 6: the ice queen: a cut-crystal bowl with a tall tiara, icicles and a turning snowflake
FORMS[6] = {
  glow: '#5ac8ff', glow2: '#e8f8ff', paint: { a: '#7ec4f0', d: '#2a4a86', r: .25, m: .2, k: 6 },
  *body(k) {
    const ICE = { c: '#a8e4ff', g: '#3a8ae8', r: .1, id: S.ice, flat: 1 }, IC2 = { ...ICE, c: '#e4f8ff', g: '#5aa8f4' }, SN = { c: '#c8f0ff', g: '#8ad8ff', e: .75, r: .2, id: S.gem, flat: 1 }, SV = { c: '#eef6ff', g: '#9ab4dc', r: .18, m: .8 }, r = rng(9);
    shell(k, [[1.84, -.02], [1.92, -.3], [1.74, -.72], [1.36, -1.12], [.78, -1.46], [0, -1.72]], ICE, { c: '#3a6aa8', g: '#1c3a78', r: .35, m: .1 }, 7); yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.79, .11, SV, 0, .01, 0, [PI / 2, 0, 0], 7, 42);
    // tiara
    const Q = [[180, 2.5, .3], [156, 1.95, .25], [204, 1.95, .25], [132, 1.6, .22], [228, 1.6, .22], [109, 1.45, .2], [251, 1.45, .2], [86, 1.2, .18], [274, 1.2, .18]]; Q.forEach(([a, h, w], i) => { const t = .24 + .5 * (i / 8) * (i / 8); k.on(0, .25 + i * .05, 1).rim(a * D, 1.84, -.1, t); k.c = [sin(a * D) * 2, h * .4, cos(a * D) * 2]; k.geo(shard(w, h, 6, .4), IC2); for (const s of [-1, 1]) k.at(s * w * .85, 0, .06, 0, 1, .12, -s * .24).geo(shard(w * .55, h * .58, 5, .45), ICE).end(); k.end(); if (i < 7) k.on(0, .3 + i * .05).rim(a * D, 1.95, .1, t).geo(gemG(.12), gem('#ff9ae0', .9), 0, 0, w * .9, null, [1, 1.3, .6]).end(); }); yield;
    // icicles and filigree in front
    for (let i = 0; i < 13; i++) { const a = (i - 6) * 14.5 * D, h = r(.4, .62) + (i % 2 ? .38 : 0); k.on(0, .3 + i * .02, 1).rim(a, 1.93, -.16, 0).geo(shard(.1, h, 5, .8), IC2, 0, 0, 0, [PI + .06, 0, 0]).end(); if (i < 12) k.on(0, .3).rim(a + 7.25 * D, 1.95, -.1).geo(new T.TorusGeometry(.2, .03, 4, 8, PI), SV, 0, 0, 0, [0, 0, PI]).end(); } yield;
    // crystals under the bowl
    k.on(0, .4); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, q = i ? .5 : 0; k.rim(a, q, -1.45, 0).geo(shard(i ? .14 : .22, i ? .7 : 1.05, 6, .6), IC2, 0, 0, 0, [PI - (i ? .35 : 0), 0, 0]).end(); }
    // strings of crystal
    for (const a of DIAG) { const x = sin(a), z = cos(a); k.on(0, .45); k.beam([x * 1.76, .08, z * 1.76], [x * .14, 2.32, z * .14], .03, SV, 5); for (let i = 1; i < 7; i++) { const t = i / 7; k.geo(gemG(.085 + (i === 3 ? .06 : 0)), i === 3 ? gem('#ff9ae0', .9) : { ...IC2 }, lerp(1.76, .14, t) * x, lerp(.08, 2.32, t), lerp(1.76, .14, t) * z, null, [.8, 1.4, .8]); } } yield;
    // the great snowflake
    k.on(A.face, .6, 0, [0, 2.75, 0]); const P = [0, 2.75, 0]; k.at(...P); for (let i = 0; i < 6; i++) { k.at(0, 0, 0, 0, 1, 0, i * PI / 3); k.geo(leaf(.11, 1.15, .08, 0, (t) => 1 - t * .45, 3, 5), SN); k.geo(gemG(.13), SN, 0, 1.18, 0, null, [.8, 1.5, .6]); for (const [y, l] of [[.42, .36], [.74, .27]]) for (const s of [-1, 1]) k.at(0, y, 0, 0, 1, 0, s * -.95).geo(leaf(.075, l, .06, 0, (t) => 1 - t * .5, 2, 5), SN).end(); k.end(); } k.geo(gemG(.27), gem('#ff9ae0', 1.1), 0, 0, .06, null, [1, 1, .7]); k.torus(.36, .045, SV, 0, 0, 0, null, 5, 18); k.end();
  },
  light(g) {
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; g.quad(G.mist, [sin(a) * 1.75, -.1, cos(a) * 1.75], .75, '#8ad4ff', .62, i * .37); } for (let i = 0; i < 9; i++) { const a = (180 + (i - 4) * 24) * D; g.quad(G.star, [sin(a) * 2.35, 1.0 + (4 - Math.abs(i - 4)) * .34, cos(a) * 2.35], .55, '#f0fbff', 1.7, i * .61 + .3); } g.quad(G.star, [.8, -.5, 1.9], .5, '#ffffff', 1.6, 3.3); g.quad(G.star, [-.9, -.7, 1.8], .5, '#ffffff', 1.6, 2.1);
    g.quad(G.halo, [0, .9, -1.4], 3.3, '#3aa0ff', .5, 0, -1.6); g.quad(G.halo, [0, 2.75, 0], 1.7, '#8ad8ff', .75, 1); for (let i = 0; i < 12; i++) g.quad(G.mote, [2.1 + (i % 4) * .3, -.4 + (i % 6) * .5, 0], .055, '#e0f6ff', 2.4, i * .119);
  },
  cable: cableOf((k) => { k.cyl(.05, .05, CL, 6, { c: '#eef6ff', r: .2, m: .6 }, 0, CL / 2, 0); for (let y = .35, i = 0; y < CL; y += .42, i++) k.geo(gemG(i % 3 ? .11 : .18), { c: '#d4f2ff', g: '#5aa8f4', id: S.ice, flat: 1 }, 0, y, 0, [0, i, 0], [.8, 1.35, .8]); }),
  *mast(k) { const r = rng(21), I = { c: '#d4f2ff', g: '#4a9af0', id: S.ice, flat: 1 }; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.on(0, .05 + r(.2)).rim(a, r(1.0, 1.5), 1.05, r(.2, .6)).geo(shard(r(.13, .24), r(.8, 1.9), 6, .4), I).end(); } for (const [y, q] of [[3.3, .8], [4.6, 2.4], [5.9, 4.1], [7.2, 5.5], [8.2, .6]]) for (let i = 0; i < 4; i++) k.on(0, y * .09).rim(q + (i - 1.5) * .42, .82, y + r(-.2, .2), r(.6, 1.1)).geo(shard(r(.09, .15), r(.5, .95), 5, .45), I).end(); },
  *boom(k) { const r = rng(4), I = { c: '#e4f8ff', g: '#5aa8f4', id: S.ice, flat: 1 }; for (let i = 0; i < 26; i++) k.on(0, .3 + i * .02).geo(shard(r(.05, .09), r(.35, 1.0), 5, .85), I, r(-3.2, 8.4), -.05, i % 2 ? .5 : -.5, [PI, 0, 0]); for (const [x, h, q] of [[0, 1.25, 0], [.22, .8, -.35], [-.22, .85, .35]]) k.on(0, .6).geo(shard(.17, h, 6, .4), I, x, 2.45, 0, [0, 0, q]); },
};

// 7: the storm crown: a thunder cloud on top, coils on the rim, blades shaped like lightning
FORMS[7] = {
  glow: '#ffe23a', glow2: '#8ab8ff', paint: { a: '#3a4a8e', d: '#141a36', r: .35, m: .5, k: 7 },
  *body(k) {
    const NV = { c: '#4a5cae', g: '#141a3c', r: .3, m: .55 }, CU = { c: '#ff9a4a', g: '#b04a1c', r: .28, m: .7 }, LT = { c: '#ffe84a', e: 2.3, r: .4 }, BL = { c: '#fff23a', g: '#ffb81c', r: .3, m: .1, e: .95, flat: 1 }, r = rng(23);
    shell(k, [[1.84, -.02], [1.86, -.2], [1.72, -.32], [1.78, -.5], [1.62, -.86], [1.24, -1.2], [.66, -1.44], [0, -1.56]], NV, { c: '#343e6c', g: '#181d3c', r: .4, m: .4 }, 18); yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.79, .12, { c: '#cdd8ff', g: '#6a78b8', r: .25, m: .7 }, 0, 0, 0, [PI / 2, 0, 0], 7, 42);
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 19.5 * D, s = i % 2 ? .8 : 1; k.on(Math.abs(a) < PI / 2 ? A.front : A.back, .2 + i * .02, 1).rim(a, 1.72, -1.02, .3).geo(plate(BOLT, .05, 0), LT, -.06, .1, .14, [0, 0, PI * 0], [.62 * s, .56 * s, 1]).end(); } yield;
    // crown of bolts
    const EDGE = { c: '#1c2250', g: '#0c1030', r: .4, m: .5 }; [[180, 1.8], [140, 1.6], [220, 1.6], [102, 1.4], [258, 1.4]].forEach(([a, s], i) => { k.on(0, .3 + i * .06, 1).rim(a * D, 1.88, -.12, [.3, .42, .42, .72, .72][i]); k.c = [sin(a * D) * 2.1, .7, cos(a * D) * 2.1]; for (const [sp, z, d, bv, bt] of [[BL, 0, .16, .03, .04], [EDGE, 0, .08, .13, .02]]) { k.geo(plate(BOLT, d, bv, bt), sp, 0, 0, z, null, [s * 1.15 * (a > 180 ? -1 : 1), s, 1]); if (a > 180) flip(k); } k.end(); }); yield;
    // coils
    for (const q of [38, -38, 72, -72]) { const a = q * D, x = sin(a), z = cos(a); k.on(0, .45, 1, [x * 2.1, .2, z * 2.1]).rim(a, 2.12, -.22); k.cyl(.12, .16, .72, 10, { c: '#2a3160', r: .4, m: .5 }, 0, .16, 0); for (let i = 0; i < 5; i++) k.torus(.17 - i * .008, .04, CU, 0, -.08 + i * .125, 0, [PI / 2, 0, 0], 5, 14); k.sph(.17, { c: '#f4f8ff', g: '#8ea2e0', r: .12, m: .8 }, 0, .64, 0, null, 12, 9); k.torus(.19, .03, LT, 0, .64, 0, [PI / 2, 0, 0], 4, 14); k.box(.12, .14, .34, NV, 0, -.06, -.2, null, .03).end(); } yield;
    k.on(0, .35); for (const a of DIAG) { const x = sin(a), z = cos(a); k.beam([x * 1.76, .1, z * 1.76], [x * .3, 2.3, z * .3], .035, { c: '#6a78b8', r: .3, m: .7 }, 5); }
    // cloud
    const PF = [[0, 2.95, 0, .66], [.66, 2.78, .1, .52], [-.68, 2.76, .08, .54], [.34, 2.66, .56, .48], [-.38, 2.66, .52, .46], [.2, 2.7, -.55, .5], [-.3, 2.72, -.5, .46], [1.2, 2.66, .05, .38], [-1.24, 2.64, 0, .4], [.3, 3.36, .05, .46], [-.34, 3.26, 0, .42], [1.6, 2.6, 0, .22], [-1.66, 2.6, .1, .24]]; for (const [x, y, z, s] of PF) k.on(A.spin, .6 + r(.15), 0, [0, 2.7, 0]).geo(new T.IcosahedronGeometry(s, 3), { c: '#aab6f4', g: '#1e2458', r: .95, id: S.cloud }, x, y, z, [r(6), r(6), 0], [1, .84, 1]); k.on(0, .6).cyl(.12, .3, .3, 8, NV, 0, 2.28, 0); k.sph(.14, LT, 0, 2.12, 0, null, 9, 7);
  },
  light(g) {
    const C = [38, 72, 140, 180, 220, 288, 322].map((q) => [sin(q * D) * 2.15, q > 100 && q < 260 ? 1.35 : .45, cos(q * D) * 2.15]); C.forEach((c, i) => { const n = C[(i + 1) % C.length]; g.line(G.bolt, c, n, .085, '#9ac0ff', 1.8, i * 1.7, .5, 10); g.line(G.bolt, [c[0] * .3, 2.35, c[2] * .3], c, .11, i % 2 ? '#ffe86a' : '#b0ccff', 1.9, i * 2.3 + 60, .6, 10); });
    for (const [i, a] of [[0, 20], [1, 150], [2, 265]]) g.line(G.bolt, [sin(a * D) * 1.2, -1.3, cos(a * D) * 1.2], [sin(a * D) * 1.9, -3.4, cos(a * D) * 1.9], .1, '#ffe86a', 1.9, 70 + i * 5, .7, 10); for (const [q] of [[38], [-38], [72], [-72]]) g.quad(G.halo, [sin(q * D) * 2.12, .42, cos(q * D) * 2.12], .55, '#ffe86a', .9, q);
    g.quad(G.halo, [0, 2.7, 0], 2.3, '#5a86ff', .55, 0, -.6); g.quad(G.halo, [0, 0, 0], 3.5, '#3a5aff', .28, 1, -2.4); for (let i = 0; i < 8; i++) g.quad(G.mote, [2.2 + (i % 3) * .3, (i % 5) * .5 - .3, 0], .07, '#ffee8a', 2.6, i * .131);
  },
  cable: cableOf((k) => { k.cyl(.06, .06, CL, 7, { c: '#2a3160', r: .4, m: .5 }, 0, CL / 2, 0); k.geo(tube(helix(.1, 0, CL, 16, 0, 110), .03, 130, 4), { c: '#ff9a4a', r: .3, m: .7 }); for (let y = .5; y < CL; y += .9) k.sph(.12, { c: '#ffe84a', e: 1.8, id: S.flow }, 0, y, 0, null, 8, 6); }),
  *mast(k) { const CU = { c: '#ff9a4a', g: '#b04a1c', r: .28, m: .7 }; for (let i = 0; i < 11; i++) k.on(0, .3 + i * .03, 0, [0, 6, 0]).geo(ringG(1.0, .05, .06, 4).rotateY(PI / 4), CU, 0, 5.4 + i * .3, 0); for (const [y, s, q] of [[2.6, 1.15, 0], [4.2, 1.15, PI / 2], [2.6, 1.15, PI / 2], [4.2, 1.15, 0]]) k.on(0, y * .1).rim(q, .78, y - .7).geo(plate(BOLT, .08, .03), { c: '#fff06a', g: '#ffa81c', r: .3, m: .3, e: .9, flat: 1 }, -.05, 0, 0, null, [s, s, 1]).end(); },
  *boom(k) { const CU = { c: '#ff9a4a', g: '#b04a1c', r: .28, m: .7 }; k.on(0, .5, 0, [0, 3.2, 0]); k.cyl(.12, .2, .9, 9, { c: '#2a3160', r: .4, m: .5 }, 0, 2.95, 0); for (let i = 0; i < 6; i++) k.torus(.24 - i * .012, .05, CU, 0, 2.62 + i * .14, 0, [PI / 2, 0, 0], 5, 16); k.torus(.34, .13, { c: '#f4f8ff', g: '#8ea2e0', r: .15, m: .8 }, 0, 3.55, 0, [PI / 2, 0, 0], 8, 22); k.sph(.17, { c: '#ffe84a', e: 2.2 }, 0, 3.62, 0, null, 10, 8); for (let i = 0; i < 10; i++) k.on(0, .5 + i * .03).at(-2.8 + i * 1.18, .8, 0, 0, .62).geo(plate(BOLT, .08, .03), { c: '#fff06a', g: '#ffa81c', r: .3, m: .3, e: .7, flat: 1 }).end(); },
};
function flip(k) { k.q[k.q.length - 1].flip = true; }

// 8: a hole in space: a sphere full of stars, a burning disc bent over the top, small worlds in orbit
const TILT = mat4(-.13, 0, .1, 0, -.12, 0);
FORMS[8] = {
  glow: '#ff9a3a', glow2: '#7a3aff', paint: { a: '#1a1430', d: '#07050f', r: .25, m: .4, k: 8 },
  *body(k) {
    const VO = { c: '#0a0616', r: .2, id: S.void }, RK = { c: '#5a4a86', g: '#1c1436', r: .8, flat: 1 }, r = rng(41);
    const P = [[1.84, -.02]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; P.push([cos(a) * 1.86, -.02 - sin(a) * 1.78]); } shell(k, P, VO, { c: '#1c1440', g: '#0a0620', r: .4, m: .2 }, 22); yield;
    k.on(0, .1, 0, [0, 0, 0]); k.torus(1.78, .1, { c: '#140c28', r: .15, m: .6 }, 0, 0, 0, [PI / 2, 0, 0], 8, 48); k.torus(1.84, .04, glow('#ffd8a0', 3), 0, .06, 0, [PI / 2, 0, 0], 5, 56); yield;
    // spiral arms rise to the singularity
    for (let i = 0; i < 5; i++) { const a0 = i / 5 * TAU + .4; k.on(0, .35 + i * .04); k.geo(tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8, R = lerp(1.76, .3, Math.pow(t, .8)), a = a0 + t * 1.7; return [sin(a) * R, .08 + 2.45 * Math.pow(t, 1.25), cos(a) * R]; }), (t) => .06 * (1 - t * .45), 26, 5), { c: '#ffd8a0', g: '#7a3aff', e: .7, e2: 2.2, r: .5 }); } yield;
    k.on(0, .65, 0, [0, 2.75, 0]); k.sph(.44, VO, 0, 2.78, 0, null, 20, 16); k.on(A.gyroA, .7, 0, [0, 2.78, 0]); k.torus(.68, .03, glow('#ffc88a', 2.8), 0, 2.78, 0, [PI / 2, 0, 0], 4, 36); k.on(A.gyroB, .7, 0, [0, 2.78, 0]); k.torus(.86, .02, glow('#a86aff', 2.6), 0, 2.78, 0, [PI / 2, 0, 0], 4, 36); yield;
    // worlds and rocks in orbit
    for (let i = 0; i < 12; i++) { const a = r(TAU), R = r(2.5, 3.5); k.on(i % 2 ? A.spin : A.spinB, .4 + r(.3), 0, [0, r(-.7, .9), 0]); const c = k.c; k.geo(new T.DodecahedronGeometry(r(.08, .19)), RK, sin(a) * R, c[1], cos(a) * R, [r(6), r(6), 0], [1, r(.7, 1.2), 1]); }
    k.on(A.spin, .6, 0, [0, .55, 0]); k.sph(.27, { c: '#ffb86a', g: '#c8501c', r: .6, e: .25 }, 3.0, .55, 0, null, 14, 10); k.geo(torusG(.45, .035, 4, 26).scale(1, .5, 1).rotateZ(.4), { c: '#ffe8c0', e: .9 }, 3.0, .55, 0); k.sph(.17, { c: '#6ae0ff', g: '#2a5ae0', r: .4, e: .4 }, -2.2, .75, 1.9, null, 12, 9); k.sph(.12, { c: '#ff8ad8', g: '#8a2ab0', r: .5, e: .4 }, -1.3, .2, -2.8, null, 10, 8);
  },
  light(g) {
    g.disc(G.disc, 2.0, 3.6, '#ff8420', 1.25, .1, TILT); g.disc(G.arc, 1.98, 2.62, '#ff8a2a', 1.15, .4, mat4(PI / 2 - .42, 0, 0, 0, -.05, -.25), 92 * D, 268 * D, 40); g.quad(G.ring, [0, 2.78, 0], .68, '#ffc88a', 1.7, 0, .5); g.quad(G.halo, [0, 2.78, 0], 1.5, '#8a4aff', .85, 1, -.3); g.quad(G.halo, [0, -.2, 0], 3.7, '#5a1aff', .5, 0, -2.4);
    for (let i = 0; i < 16; i++) g.quad(G.mote, [2.1 + (i % 6) * .28, -.2 + (i % 5) * .12, 0], .07, i % 3 ? '#ffd8a0' : '#b08aff', 2.6, i * .0631); for (let i = 0; i < 6; i++) g.quad(G.star, [sin(i * 2.4) * 2.7, .4 + (i % 4) * .8, cos(i * 2.4) * 2.4], .45, '#e8dcff', 1.6, i * .8);
  },
  cable: cableOf((k) => { k.cyl(.06, .06, CL, 8, { c: '#0a0616', r: .2, id: S.void }, 0, CL / 2, 0); for (const p of [0, PI]) k.geo(tube(helix(.13, 0, CL, 6, p, 60), .025, 90, 4), { c: p ? '#ffc88a' : '#a86aff', e: 2.2, id: S.flow }); }),
  *mast(k) { const r = rng(77), RK = { c: '#5a4a86', g: '#1c1436', r: .8, flat: 1 }; for (let i = 0; i < 16; i++) { const a = r(TAU), y = r(1.6, 8.4), R = r(1.3, 1.9); k.on(i % 3 ? A.spin : A.spinB, .1 + y * .08, 0, [0, y, 0]).geo(new T.DodecahedronGeometry(r(.1, .26)), RK, sin(a) * R, y, cos(a) * R, [r(6), r(6), 0]); } for (const [y, c, R] of [[3.2, '#ffb05a', 1.45], [6.6, '#a86aff', 1.6]]) { k.on(A.gyroA, .3, 0, [0, y, 0]).geo(torusG(R, .05, 4, 40), glow(c, 2.4), 0, y, 0); k.geo(torusG(R + .16, .02, 4, 40), glow(c, 1.8), 0, y, 0); } },
  *boom(k) { k.on(0, .5, 0, [0, 3, 0]).sph(.42, { c: '#0a0616', r: .2, id: S.void }, 0, 2.95, 0, null, 18, 14); k.on(A.gyroA, .6, 0, [0, 2.95, 0]).geo(torusG(.75, .045, 5, 36), glow('#ffb05a', 2.6), 0, 2.95, 0); k.on(A.gyroB, .6, 0, [0, 2.95, 0]).geo(torusG(.98, .025, 4, 36), glow('#a86aff', 2.4), 0, 2.95, 0); },
};

// 9: the heart of the sun in a golden cage, rays around the rim, wings of light
const feathers = []; for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) feathers.push([s, 55 - i * 9, 3.6 - i * .1, .5, i, 0]); for (let i = 0; i < 6; i++) feathers.push([s, -13 - i * 10, 2.6 - i * .22, .42, i + 9, 1]); }
FORMS[9] = {
  glow: '#ffb020', glow2: '#fff0b0', paint: { a: '#fff4d8', d: '#c8871c', r: .22, m: .45, k: 9 },
  *body(k) {
    const IV = { c: '#fffaf0', g: '#ffd488', r: .25, m: .25, e: .06 }, G2 = { ...GP, e: .12 }, SUN = { c: '#ffffff', id: S.sun };
    shell(k, [[1.82, -.02], [1.8, -.3], [1.66, -.72], [1.34, -1.08], [.8, -1.36], [0, -1.46]], { c: '#ffa82a', g: '#ff5a0c', e: 1.1, r: .5 }, { c: '#8a5a2a', g: '#5a2a14', r: .35, m: .5 }, 18); yield;
    // lotus of golden petals, light leaks through the gaps
    for (const [n, w, h, y, R, q, d] of [[12, .4, 1.12, -1.36, 1.06, .72, .15], [12, .42, .98, -.98, 1.62, .2, .28]]) for (let i = 0; i < n; i++) { if (!(i % 4)) yield; const a = (i + (R > 1.2 ? .5 : 0)) / n * TAU; k.on(cos(a) > 0 ? A.front : A.back, d + i * .012, 1).rim(a, R, y, q).geo(leaf(w, h, .055, .1, (t) => Math.pow(sin(PI * (t * .8 + .2)), .7), 7, 8), R > 1.2 ? IV : GD).geo(leaf(w * .16, h * .9, .075, .1), G2).end(); } yield;
    k.on(0, .1, 0, [0, 0, 0]).torus(1.79, .13, G2, 0, .01, 0, [PI / 2, 0, 0], 8, 44);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, l = i % 2, b = (1 - cos(a)) / 2; k.on(0, .3 + i * .012, 1).rim(a, 1.9, -.02, 1.75 - b * .75).geo(leaf(l ? .13 : .17, (l ? .55 : .98) + b * .25, .05, -.08, (t) => (1 - t) * (.8 + t * .8), 5, 5), { c: '#fff2b0', g: '#ffb020', r: .22, m: .6, e: .15, e2: 1.1, flat: 1 }).end(); } yield;
    // the sun and its cage
    k.on(0, .6, 0, [0, 2.6, 0]); k.sph(.7, SUN, 0, 2.62, 0, null, 24, 18); for (const [R, an] of [[1.0, A.gyroA], [1.16, A.gyroB]]) { k.on(an, .68, 0, [0, 2.62, 0]); k.geo(ringG(R, .035, .07, 40), G2, 0, 2.62, 0); for (let i = 0; i < 4; i++) k.rim(i * PI / 2, R, 2.62).geo(gemG(.1), gem('#fff2ff', 1)).end(); }
    k.on(0, .4); for (const a of DIAG) { const x = sin(a), z = cos(a); k.geo(tube([[x * 1.76, .06, z * 1.76], [x * 1.95, .8, z * 1.95], [x * 1.45, 1.5, z * 1.45], [x * .72, 1.85, z * .72]], (t) => .07 - t * .02, 14, 6), G2); k.geo(gemG(.12), gem('#ff7a2a', 1), x * 1.95, .82, z * 1.95, null, [.9, 1.4, .9]); } k.geo(lathe([[.76, 1.92], [.8, 1.84], [.7, 1.78], [.5, 1.8]], 24), G2); k.cyl(.1, .24, .36, 10, G2, 0, 3.42, 0); yield;
    // golden shoulders of the wings
    for (const s of [-1, 1]) { yield; const root = [s * .55, 2.2, -.4]; k.on(A.wing, .7, 0, root); k.geo(tube([[s * .5, 2.1, -.4], [s * 1.12, 2.75, -.5], [s * 1.95, 3.25, -.65], [s * 2.6, 3.35, -.8]], (t) => .12 * (1 - t * .75), 14, 7), G2); for (let i = 0; i < 9; i++) { const t = i / 8, x = lerp(.66, 2.45, t), y = lerp(2.3, 3.33, Math.pow(t, .7)); k.at(s * x, y, -.44 - t * .32, 0, 1, -.12, -s * (1.95 - t * .75)).geo(leaf(.12, .92 - t * .22, .035, 0, undefined, 6, 5), { c: '#fff8e0', g: '#ffc23a', r: .25, m: .4, e: .35 }).end(); } }
  },
  light(g) {
    for (const [s, a, l, w, i, tier] of feathers) { const P = []; for (let j = 0; j <= 7; j++) { const t = j / 7, q = (a - t * t * (tier ? 16 : 30)) * D, R = .25 + l * t; P.push([s * (.55 + cos(q) * R), 2.2 + sin(q) * R, -.55 - t * .7 - i * .012]); } g.feather(P, w * .92, tier ? '#ffa030' : '#ffc860', tier ? .95 : 1.15, i * .37 + (s > 0 ? .1 : 0), [s * .55, 2.2, -.4]); }
    g.quad(G.halo, [0, 2.62, 0], 2.3, '#ff9a20', .7, 0, -.3); g.quad(G.star, [0, 2.62, .5], 2.0, '#ffe0a0', .9, .01); g.quad(G.halo, [0, -.5, 0], 3.6, '#ff8a10', .42, 1, -2.4); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.quad(G.flame, [sin(a) * .55, 2.62 + cos(a) * .5, .1], .26, '#ffa030', 1.8, i * .4, 0, [sin(a) * .55, cos(a) > -.2 ? .7 : -.6, 0]); }
    for (let i = 0; i < 14; i++) g.quad(G.mote, [2.0 + (i % 5) * .35, -.4 + (i % 7) * .5, 0], .075, '#fff0b0', 2.6, i * .0737);
  },
  cable: cableOf((k) => { k.cyl(.07, .07, CL, 8, { c: '#ffd86a', e: 2, id: S.flow }, 0, CL / 2, 0); for (let y = .4; y < CL; y += .7) k.torus(.17, .04, GP, 0, y, 0, [PI / 2, 0, 0], 5, 14); }),
  *mast(k) { for (const p of [0, PI]) k.on(0, .3, 0, [0, 5, 0]).geo(tube(helix(1.08, 1.2, 8.8, 2.5, p, 40), .075, 96, 5), { ...GP, e: .15 }); for (const y of [2.4, 4.9, 7.4]) for (let i = 0; i < 4; i++) k.on(0, y * .09).rim(i * PI / 2, .76, y).geo(new T.CylinderGeometry(.3, .3, .08, 16).rotateX(PI / 2), { c: '#ffc23a', e: 1.4 }).torus(.32, .05, GP, 0, 0, .02, null, 5, 18).end(); },
  *boom(k) { k.on(A.face, .5, 0, [0, 2.9, 0]); for (const z of [-.1, .1]) { k.cyl(.5, .5, .08, 24, { c: '#ffc23a', e: 1.6 }, 0, 2.9, z, [PI / 2, 0, 0]); k.torus(.55, .07, GP, 0, 2.9, z, null, 6, 26); } for (let i = 0; i < 14; i++) k.at(0, 2.9, 0, 0, 1, 0, i / 14 * TAU).geo(leaf(.13, i % 2 ? .5 : .85, .05, 0, (t) => (1 - t) * (.8 + t), 5, 5), { c: '#fff2b0', g: '#ffb020', r: .25, m: .5, e: .2, e2: 1 }, 0, .55, 0).end(); for (let i = 0; i < 9; i++) k.on(0, .5 + i * .03).geo(gemG(.13), gem('#ff8a2a', 1), -2.6 + i * 1.3, .99, 0); },
};

// Builds a form in small steps, so a phone never drops a frame for it: next() does one step and says whether it is finished.
export function formJob(i) {
  const F = FORMS[i], out = {}, steps = function* () {
    const k = new Kit(); yield* F.body(k); yield; out.body = yield* k.merge(); k.on(); F.cable(k); yield; out.cable = yield* k.merge();
    if (F.mast) { k.on(); yield* F.mast(k); yield; out.mast = yield* k.merge(); } if (F.boom) { k.on(); yield* F.boom(k); yield; out.boom = yield* k.merge(); } yield; const g = new Glow(); F.light?.(g); out.light = g.build(); out.lit = !!F.light;
  }();
  return { out, next: () => steps.next().done };
}

// Endless looks of the big shows: the Lava Tornado (n = stars of the card Hortum Gücü), the phoenix (n = phoenixes caught / 10) and the treasure chest (n = chests opened / 25).
// Everything is reckoned from the number alone. The lists below have lengths without a common divisor and the hue never comes back to the same place, so there is always another one.
// 0 is the show as it was drawn. No program depends on a look: a look only fills uniforms, swaps one small geometry and switches meshes on.
import * as THREE from 'three';
import { hsl } from '../evren.js';

export const GOLDEN = 0.381966;
const c0 = new THREE.Color(), at = (a, i) => a[((i % a.length) + a.length) % a.length];
// colour of a hue in linear light, at least so bright that a blue fire glows like a red one
function light(h, s = 1, l = 0.55) { c0.set(hsl(h, s, l)); const m = Math.max(c0.r, c0.g, c0.b), y = (c0.r * 0.25 + c0.g * 0.6 + c0.b * 0.15) / m, w = Math.max(0, 0.3 - y) * 0.75; return [0, 1, 2].map(i => [c0.r, c0.g, c0.b][i] / m * (1 - w) + w); }

// skins: 0 flame, 1 ice, 2 night sky, 3 rainbow, 4 liquid metal, 5 plasma, 6 stripes
export const SHAPES = ['shard', 'star', 'coin', 'bolt', 'ring', 'moon', 'cube', 'heart', 'flake', 'ball'];
const first = { storm: [[0.54, 0.5], [0.73, 0.9], [0.115, 0.14], [0.84, 0.5], [0.36, 0.18], [0.6, 0.92], [0.985, 0.13]], bird: [[0.55, 0.5], [0.38, 0.16], [0.125, 0.09], [0.72, 0.88], [0.9, 0.55], [0.93, 0.78], [0.47, 0.8]], chest: [[0.54, 0.5], [0.97, 0.13], [0.115, 0.96], [0.78, 0.36], [0.67, 0.9], [0.015, 0.11], [0.55, 0.9], [0.4, 0.12]] };
const hues = (kind, n) => first[kind][n - 1] || [0.17 + n * GOLDEN, 0.17 + n * GOLDEN + 0.34 + 0.16 * Math.sin(n * 2.3)];
const cache = new Map(), keep = (k, f) => { let o = cache.get(k); if (!o) { if (cache.size > 40) cache.clear(); cache.set(k, o = f()); } return o; };

export const stormLook = n => (n = Math.floor(n) || 0) < 1 ? null : keep('s' + n, () => {
  const [h, h2] = hues('storm', n), i = n - 1, skin = at([1, 2, 4, 5, 0, 3, 6], i);
  return {
    n, skin, a: light(h, skin === 4 ? 0.95 : 1), b: light(h2), arms: at([3, 4, 3, 5, 2], i), waist: at([0, 0.34, 0, -0.22], i), beads: at([0, 0, 1, 0, 0.6, 0], i),
    bolts: skin === 5 ? 0.62 : at([0, 0.12, 0, 0.4, 0.2], i), twins: n < 3 ? 0 : (n * 2 + 1) % 3, belts: Math.min(3, at([1, 1, 2, 0], i) + (n > 8 ? 1 : 0)), belt: (i + Math.floor(i / 4)) % 4,
    shape: at(SHAPES, i), orbs: Math.min(26, 9 + 2 * n), path: i % 3, big: 1 + Math.min(0.18, n * 0.012), sign: at([4, 2, 1, 3, 2, 4, 0, 3, 2], i), fold: at([6, 5, 16, 3, 7, 8, 4, 9, 12, 10, 11], i),
  };
});
// span, tail, crest and sweep of the wings: eagle, falcon, peacock, crane, condor, dove
const BUILD = [[1.1, 1.08, 1.05, 0.12], [1.24, 0.86, 0.7, 0.5], [1, 1.36, 1.5, 0], [1.12, 1.2, 1.25, -0.2], [1.36, 1, 0.8, 0.22], [0.98, 1.12, 1.35, 0.28]];
const wheel = (h, l = 0.55) => light(h, 1, l);
export const birdLook = n => (n = Math.floor(n) || 0) < 1 ? null : keep('b' + n, () => {
  const [h, h2] = hues('bird', n), i = n - 1, skin = at([1, 5, 4, 2, 3, 0, 6], i), a = light(h), b = light(h2), m = (x, k, w = 0) => x.map(v => v * k + w), mix = a.map((v, j) => (v + b[j]) / 2), late = n > 7 ? n - 8 : 0;
  // from the breast (0) to the tips of the feathers (6); a rainbow bird goes round the whole wheel
  const ramp = skin === 3 ? [m(wheel(h), 0.7, 0.75), ...[0.08, 0.2, 0.36, 0.52, 0.68, 0.84].map((q, j) => m(wheel(h + q), j > 4 ? 1.7 : 1.05))] : [m(a, 0.75, 0.8), m(a, 1.45, 0.12), m(a, 1.05), m(a, 0.55), m(mix, 0.36), m(b, 0.8), m(b, 1.7, 0.12)];
  return {
    n, skin, a, b, ramp, build: at(BUILD, i), loft: at([1.1, 0.8, 2.3, 1.4, 1.9, 1.2, 2.6, 0.9], i), glow: m(a, 0.55), dark: m(b, 0.035, 0.006),
    wings: n < 9 ? [0, 0, 0, 1, 0, 2, 0, 1][i] : at([0, 2, 1, 0, 1], late), chicks: n < 9 ? [0, 2, 0, 0, 3, 0, 4, 2][i] : at([3, 0, 0, 5, 0, 2, 0], late),
    sign: n < 9 ? [4, 3, 1, 2, 4, 1, 3, 2][i] : 1 + (late * 3) % 4, fold: n < 9 ? [6, 4, 12, 5, 7, 9, 8, 6][i] : 3 + (late * 5) % 11,
    shape: at(SHAPES, n < 9 ? [8, 0, 2, 1, 7, 9, 5, 4][i] : n * 3), orbs: Math.min(20, 6 + n), path: at([0, 2, 2, 1, 0, 2, 1], i), big: 1 + Math.min(0.14, n * 0.012), tint: hsl(h, 1, 0.62),
  };
});

// width, height of the box, height of the lid, flare to the top; what sits on the lid and at the sides is built in world/chest.js
const TRUNK = [[1, 1, 1, 0], [0.86, 1.22, 0.8, 0], [1.16, 0.92, 1.3, 0.16], [1, 1.12, 1.25, -0.2], [1.22, 0.86, 0.95, 0.1]];
const METAL = [[1, 0.53, 0.02], [0.72, 0.8, 0.95], [1, 0.31, 0.1], [0.11, 0.09, 0.17], null, [1, 0.88, 0.8]]; // gold, silver, copper, black iron, the second colour, pearl
export const chestLook = n => (n = Math.floor(n) || 0) < 1 ? null : keep('c' + n, () => {
  const [h, h2] = hues('chest', n), i = n - 1, early = n < 9, pick = (a, b) => (early ? a[i] : b), b = light(h2);
  return {
    n, skin: pick([1, 6, 4, 0, 2, 5, 3, 4], at([0, 2, 5, 1, 6, 3, 4], i)), a: light(h), b, build: at(TRUNK, i), metal: at(METAL, pick([1, 0, 5, 3, 1, 3, 0, 0], i * 5)) || b.map(v => v * 0.8 + 0.04),
    top: pick([3, 5, 1, 2, 4, 7, 6, 1], (i * 3) % 8), side: pick([4, 0, 2, 3, 1, 8, 5, 6], (i * 2) % 9), shape: at(SHAPES, pick([8, 7, 2, 5, 1, 3, 4, 0], i * 7)), sign: pick([4, 1, 1, 2, 3, 2, 4, 1], 1 + (i * 3) % 4), fold: pick([6, 8, 12, 5, 6, 7, 9, 10], 3 + (i * 5) % 11),
    way: pick([0, 3, 1, 2, 3, 0, 1, 2], (i * 3) % 4), many: Math.min(48, 14 + 3 * n), idle: Math.min(12, 4 + n), tint: hsl(h2, 1, 0.62), glint: hsl(h, 1, 0.62),
  };
});

// ---------- the paint, shared by all ----------
// uLa: first colour, on; uLb: second colour, skin. h: heat 0..1, p: pattern place (p.x closes after `turns`), n: two noise values
export const GLSL_LOOK = /* glsl */`
uniform vec4 uLa,uLb;
float lkH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 dye(vec3 c){if(uLa.w<.5)return c;return mix(uLa.rgb,uLb.rgb,smoothstep(.24,.66,c.g/max(c.r,.001)))*c.r+min(c.g,c.b)*1.15;}
vec3 skin(vec3 c,float h,vec2 p,float turns,vec2 n,float t){
 float k=uLb.w;if(uLa.w<.5||k<.5)return c;h=clamp(h,0.,1.2);
 if(k<1.5){float b=fract(h*3.6+n.x*.9),l=smoothstep(.16,.03,b);return mix(uLa.rgb*(.16+.85*h*h)+.1*h,uLa.rgb*.5+1.35,l*.85*smoothstep(.08,.3,h));}
 if(k<2.5){vec2 g=vec2(p.x*turns,p.y),i=floor(g),f=fract(g)-.5;i.x=mod(i.x,turns);float r=lkH(i),s=step(.55,r)*smoothstep(.34*r,.02,length(f+vec2(fract(r*7.)-.5,fract(r*13.)-.5)*.5));
  return uLa.rgb*(.05+.42*h*h)+uLb.rgb*smoothstep(.5,.85,n.x)*(.25+.5*h)+(uLb.rgb*.4+2.1)*s*(.55+.45*sin(t*5.+r*60.));}
 if(k<3.5)return (.52+.5*cos(6.28318*(p.x+p.y*.11+h*.22+vec3(0.,.33,.67))))*(.1+1.75*h*h)+smoothstep(.85,1.15,h)*.8;
 if(k<4.5){float b=.5+.5*sin(6.28318*(p.y*.62+p.x*2.+n.x*1.3)),e=h*(.35+.75*b);return mix(uLa.rgb*vec3(.2,.13,.1),uLa.rgb*1.55,smoothstep(.08,.7,e))+(uLa.rgb*.5+.9)*pow(b,18.)*smoothstep(.2,.6,h);}
 if(k<5.5){float l=smoothstep(.1,.015,abs(n.x-.5)+abs(n.y-.5)*.35);return uLa.rgb*(.05+.5*h*h)+(uLb.rgb*1.9+.5)*l*smoothstep(.05,.3,h);}
 float s=smoothstep(.42,.5,abs(fract(p.x*2.+p.y*.5)-.5)*2.);return mix(uLa.rgb,uLb.rgb,s)*(.12+1.6*h*h)+smoothstep(.85,1.1,h)*.55;}
`;
// a sign of light, drawn in a circle: 1 rays of a sun, 2 a star with runes around it, 3 courses with little worlds, 4 a flower. q: -1..1, m: how many fold
export const GLSL_SIGN = /* glsl */`
float sgLine(float d,float w){return smoothstep(w,w*.25,abs(d));}
float sign2(vec2 q,float kind,float m,float t){
 float r=length(q);if(r>1.)return 0.;float a=atan(q.y,q.x),P=6.28318,l=0.,out1=smoothstep(1.,.94,r);
 if(kind<1.5){float x=pow(.5+.5*cos(a*m+t*.6),7.),y=pow(.5+.5*cos(a*m*2.-t*.9),12.);l=(x*smoothstep(1.,.25,r)+y*.7*smoothstep(.72,.2,r))*smoothstep(.12,.3,r)+sgLine(r-.3,.03)*.5;}
 else if(kind<2.5){
  float c=P/m;l=sgLine(r-.95,.022)+sgLine(r-.76,.018);
  float b=mod(a+t*.25,c)-c*.5,e=mod(a+t*.25+c*.5,c)-c*.5,R=.76*cos(c*.5);l+=(sgLine(r*cos(b)-R,.02)+sgLine(r*cos(e)-R,.02))*step(r,.77);
  float k=cos(min(c,1.4)),f=mod(a-t*.4,c)-c*.5;l+=sgLine(r*cos(f)-.4*max(k,.45),.022)*step(r,.5)*.8;
  float n=m*4.,g=fract((a/P+.5)*n-t*.35),i=mod(floor((a/P+.5)*n-t*.35),n),y=(r-.79)/.13;if(y>0.&&y<1.&&g<.7){vec2 o=floor(vec2(g/.7*3.,y*4.));l+=step(.45,fract(sin(dot(o+i*3.7,vec2(12.9,78.2)))*43758.5));}
 }else if(kind<3.5){for(float i=0.;i<3.;i++){float R=.42+.25*i,s=i==1.?-1.:1.,w=t*(.7-.15*i)*s,n=m+i*2.;l+=sgLine(r-R,.014)*.55+sgLine(r-R,.028)*step(.5,fract(a*n/P+w));
   for(float j=0.;j<3.;j++){float g=w*1.4+j*2.0944+i;l+=smoothstep(.055,.03,length(q-R*vec2(cos(g),sin(g))))*1.4;}}}
 else{float x=.62+.24*cos(a*m+t*.5),y=.44+.2*cos(a*m-t*.8+3.14159),z=.8+.12*cos(a*m*2.-t*.4);l=sgLine(r-x,.03)+sgLine(r-y,.026)*.8+sgLine(r-z,.016)*.6+.22*smoothstep(x,x-.3,r)*smoothstep(.1,.5,r)+sgLine(r-.95,.014)*.6;}
 return l*out1;}
`;
export const lookUniforms = () => ({ uLa: { value: new THREE.Vector4(1, 0.2, 0.02, 0) }, uLb: { value: new THREE.Vector4(1, 0.5, 0.05, 0) } });
export function wear(u, L, swap) { if (!L) { u.uLa.value.w = 0; return; } const a = swap ? L.b : L.a, b = swap ? L.a : L.b; u.uLa.value.set(a[0], a[1], a[2], 1); u.uLb.value.set(b[0], b[1], b[2], L.skin); }

// ---------- what circles around them: ten small solid things, flat shaded, all on the same attributes ----------
function plate(pts, d) { // an outline that is a star shape around the origin, thick in the middle
  const v = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; v.push(0, 0, d, p[0], p[1], 0, q[0], q[1], 0, 0, 0, -d, q[0], q[1], 0, p[0], p[1], 0); }); return v;
}
function slab(pts, d) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: d * 2, bevelEnabled: false }).translate(0, 0, -d); return [...(g.index ? g.toNonIndexed() : g).attributes.position.array]; }
const flat = g => [...(g.index ? g.toNonIndexed() : g).attributes.position.array], polar = (n, r) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / 2, q = r(i, a); return [Math.cos(a) * q, Math.sin(a) * q]; });
const MAKE = {
  shard: () => flat(new THREE.OctahedronGeometry(1).scale(0.42, 1.25, 0.42)), star: () => plate(polar(10, i => (i % 2 ? 0.46 : 1.1)), 0.36), coin: () => flat(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 14).rotateX(Math.PI / 2)),
  bolt: () => slab([[0.1, 1.15], [-0.62, -0.12], [-0.08, -0.12], [-0.3, -1.15], [0.62, 0.28], [0.08, 0.28], [0.5, 1.15]], 0.17), ring: () => flat(new THREE.TorusGeometry(0.8, 0.2, 5, 14)),
  moon: () => slab([...Array.from({ length: 11 }, (_, i) => { const a = 0.75 + i / 10 * 4.78; return [Math.cos(a), Math.sin(a)]; }), ...Array.from({ length: 8 }, (_, i) => { const a = 5.2 - (i + 0.5) / 8 * 4.12; return [0.36 + Math.cos(a) * 0.72, Math.sin(a) * 0.72]; })], 0.2),
  cube: () => flat(new THREE.BoxGeometry(1.15, 1.15, 1.15)), heart: () => plate(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return [-Math.pow(Math.sin(a), 3) * 1.05, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.5]; }), 0.42),
  flake: () => [0, 1, 2].flatMap(i => [...flat(new THREE.BoxGeometry(0.17, 2.3, 0.17).rotateZ(i * Math.PI / 3)), ...[-1, 1].flatMap(s => flat(new THREE.BoxGeometry(0.62, 0.13, 0.13).rotateZ(Math.PI / 4).translate(0, s * 0.74, 0).rotateZ(i * Math.PI / 3)))]),
  ball: () => flat(new THREE.IcosahedronGeometry(0.92, 1)),
};
// one instanced geometry per shape; seeds: angle, height, distance, size
export function orbitSet(max) {
  const seed = new Float32Array(max * 4); for (let i = 0; i < max; i++) { seed[i * 4] = i * 2.399963; seed[i * 4 + 1] = (i * 0.618034) % 1; seed[i * 4 + 2] = (i * 0.754878) % 1; seed[i * 4 + 3] = 0.72 + 0.5 * ((i * 0.569840) % 1); }
  const s = new THREE.InstancedBufferAttribute(seed, 4), out = {};
  for (const k of SHAPES) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(MAKE[k](), 3)); b.computeVertexNormals(); const g = out[k] = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setAttribute('aO', s); g.instanceCount = max; }
  return out;
}
// paint of the solid things, needs vN, vW and vO (seed, glow)
export const GLSL_ORB = /* glsl */`
varying vec3 vN,vW;varying vec2 vO;uniform vec4 uLa,uLb;
vec3 orbCol(){
 vec3 n=normalize(vN),v=normalize(cameraPosition-vW),c=mix(uLa.rgb,uLb.rgb,step(.5,fract(vO.x*3.7)));
 float d=dot(n,normalize(vec3(-.35,.8,.45)))*.5+.5,r=pow(1.-abs(dot(n,v)),2.5),s=pow(max(dot(reflect(-v,n),normalize(vec3(-.42,.78,.46))),0.),16.);
 return c*(.3+.95*d*d)+(c*.6+.4)*(r*.55+s*1.6)+c*vO.y;}
`;

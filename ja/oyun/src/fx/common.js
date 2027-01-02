import * as THREE from 'three';
import { lavaOf } from '../world/themes.js';

export const TIERS = {
  low:    { k: 0.45, puff: 150,  glow: 200,  gem: 120, blob: 90,  coin: 40,  confetti: 80,  spike: 28, stream: 160, perStream: 22, ambient: 60,  trail: true },
  medium: { k: 0.75, puff: 280, glow: 400,  gem: 220, blob: 160, coin: 80,  confetti: 160, spike: 48, stream: 320, perStream: 38, ambient: 140, trail: true },
  high:   { k: 1,    puff: 420, glow: 640,  gem: 360, blob: 240, coin: 120, confetti: 240, spike: 72, stream: 520, perStream: 60, ambient: 240, trail: true },
  ultra:  { k: 1.35, puff: 600, glow: 1000, gem: 520, blob: 360, coin: 160, confetti: 320, spike: 96, stream: 800, perStream: 90, ambient: 380, trail: true },
};

// Lava glow ramp (dark to white-hot, linear HDR) per layer.
const HOT = [[0.1, 0.012, 0.02], [0.75, 0.05, 0.012], [1.45, 0.26, 0.02], [1.9, 0.78, 0.07], [2.3, 1.75, 0.72]];
export const LAVA = [HOT, HOT, HOT,
  [[0.01, 0.05, 0.02], [0.03, 0.34, 0.02], [0.12, 1.1, 0.04], [0.8, 1.7, 0.12], [1.9, 2.25, 0.8]],
  [[0.11, 0.0, 0.07], [0.62, 0.01, 0.2], [1.5, 0.05, 0.42], [1.9, 0.66, 0.24], [2.3, 1.6, 0.85]],
];

// deeper layers: the same ramp built from the lava colour of the theme
export function lavaRamp(i) {
  if (LAVA[i]) return LAVA[i];
  return (LAVA[i] = rampOf(lavaOf(i)));
}
export function rampOf(color) { const c = new THREE.Color(color), m = (k, w) => [c.r * k + w, c.g * k + w, c.b * k + w]; return [m(.06, .004), m(.5, 0), m(1.35, .02), m(1.5, .3), m(1.1, 1.15)]; }

// Uniform objects shared by reference between every fx material.
export const U = () => ({
  uLv: { value: LAVA[1].map(c => new THREE.Vector3(...c)) },
  uTime: { value: 0 }, uAmb: { value: 0 }, uAnger: { value: 0 },
});

export const rnd = (a, b) => a + (b - a) * Math.random();
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

const colorCache = new Map();
const WHITE = new THREE.Color(1, 1, 1);
export function col(c) {
  if (c == null) return WHITE;
  if (c.isColor) return c;
  let v = colorCache.get(c);
  if (!v) { v = new THREE.Color(c); if (colorCache.size < 512) colorCache.set(c, v); }
  return v;
}

export const GLSL_NOISE = /* glsl */`
float h11(float n){return fract(sin(n*12.9898)*43758.5453);}
float h31(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

export const GLSL_LIB = /* glsl */`
uniform float uTime;
const vec4 DEAD=vec4(2.,2.,2.,1.);
vec4 biased(vec4 vp,float b){vec4 c=projectionMatrix*vp;vec4 d=projectionMatrix*vec4(vp.xy,min(vp.z+b,-.2),1.);c.z=d.z/d.w*c.w;return c;}
vec3 rotAx(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
vec3 seedAxis(float s){float z=fract(s*7.31)*2.-1.,a=fract(s*3.17)*6.2832,r=sqrt(max(0.,1.-z*z));return vec3(cos(a)*r,z,sin(a)*r);}
`;

export const GLSL_LAVA = /* glsl */`
uniform vec3 uLv[5];
vec3 lavaRamp(float h){
  vec3 c=mix(uLv[0],uLv[1],smoothstep(0.,.3,h));
  c=mix(c,uLv[2],smoothstep(.25,.52,h));
  c=mix(c,uLv[3],smoothstep(.5,.75,h));
  return mix(c,uLv[4],smoothstep(.75,1.05,h));}
`;
export const GLSL_RAMP = /* glsl */`
vec3 fireRamp(float h){
  vec3 c=mix(vec3(.10,.012,.02),vec3(.75,.05,.012),smoothstep(0.,.3,h));
  c=mix(c,vec3(1.45,.26,.02),smoothstep(.25,.52,h));
  c=mix(c,vec3(1.9,.78,.07),smoothstep(.5,.75,h));
  return mix(c,vec3(2.3,1.75,.72),smoothstep(.75,1.05,h));}
`;

// Stylised flat light close to the approved scene: warm key, violet sky, lava from below.
export const GLSL_SHADE = /* glsl */`
vec3 fxLight(vec3 n,float y){
  float d=max(dot(n,normalize(vec3(-12.,24.,14.))),0.);
  vec3 l=vec3(1.,.86,.72)*d*.95+mix(vec3(.34,.13,.09),vec3(.33,.28,.52),n.y*.5+.5);
  float up=exp(-max(y,0.)*.32);
  return l+vec3(1.25,.3,.05)*up*(.18+.82*max(-n.y*.7+.3,0.));}
vec3 gemShade(vec3 base,vec3 n,vec3 v,float y,float tw){
  vec3 r=reflect(-v,n);float s=pow(max(dot(r,normalize(vec3(-.42,.78,.46))),0.),22.);
  float e=smoothstep(.1,.95,r.y)*.34;
  vec3 c=base*fxLight(n,y)*1.12+base*.12;
  c+=(base*.75+.25)*(e+s*1.6)+vec3(1.,.35,.1)*smoothstep(.2,-.9,r.y)*.16*base;
  return c+(base*.4+.6)*tw;}
`;

export const FRAG_OUT = /* glsl */`
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
export const FRAG_BLEND = FRAG_OUT + /* glsl */`
  gl_FragColor=vec4(gl_FragColor.rgb*alpha,alpha*(1.-add));
`;

// Reversed-edge smoothstep is undefined in GLSL, so every shader here uses this exact version.
const PRE = `float fxss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
#define smoothstep fxss
`;
export function solidMat(uniforms, vertexShader, fragmentShader, extra) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: PRE + vertexShader, fragmentShader: PRE + fragmentShader, ...extra });
}
// Premultiplied output: one state covers both additive glow and alpha smoke.
export function blendMat(uniforms, vertexShader, fragmentShader, extra) {
  return new THREE.ShaderMaterial({
    uniforms, vertexShader: PRE + vertexShader, fragmentShader: PRE + fragmentShader, transparent: true, depthWrite: false, forceSinglePass: true, // three would draw double-sided ones twice and rebuild their program key every frame
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    ...extra,
  });
}

// One interleaved instanced buffer; uploads only the touched span.
export class InstPool {
  constructor(geo, mat, max, names, order = 0) {
    this.stride = names.length * 4;
    this.max = max; this.limit = max;
    this.data = new Float32Array(max * this.stride);
    this.death = new Float64Array(max);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, this.stride, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index;
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    names.forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.instanceCount = 0;
    this.geo = g;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.matrixAutoUpdate = false;
    this.followers = [];
    this.cur = 0; this.high = 0; this.until = 0; this.now = 0;
    this.lo = Infinity; this.hi = -1; this.warm = 3;
    this.range = { start: 0, count: 0 };
    this.buf.onUpload(() => { this.lo = Infinity; this.hi = -1; });
  }
  follow(mat, order, geo) {
    let g = this.geo;
    if (geo) {
      g = new THREE.InstancedBufferGeometry(); g.index = geo.index;
      for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      for (const k in this.geo.attributes) if (this.geo.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, this.geo.attributes[k]);
      g.instanceCount = 0;
    }
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false;
    this.followers.push(m);
    return m;
  }
  // Free slot if one is near the cursor, otherwise the oldest neighbour is recycled.
  slot(dies, soft) {
    if (this.cur >= this.limit) this.cur = 0;
    let i = this.cur;
    if (this.death[i] > this.now) {
      let ok = false;
      for (let k = 1; k < 10; k++) { const j = (i + k) % this.limit; if (this.death[j] <= this.now) { i = j; ok = true; break; } }
      if (!ok && soft) return -1;
    }
    this.cur = i + 1;
    this.death[i] = dies;
    if (dies > this.until) this.until = dies;
    if (i + 1 > this.high) this.high = i + 1;
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
    return i * this.stride;
  }
  touch(i) { if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; }
  commit(now) {
    this.now = now;
    const live = this.until > now;
    if (!live) { this.cur = 0; this.high = 0; }
    const vis = live || this.warm > 0;
    if (this.warm > 0) this.warm--;
    const n = Math.max(this.high, 1);
    this.mesh.visible = vis; this.geo.instanceCount = n;
    for (let i = 0; i < this.followers.length; i++) { const f = this.followers[i]; f.visible = vis && !f.userData.off; f.geometry.instanceCount = n; }
    if (vis && this.hi >= 0) {
      this.range.start = this.lo * this.stride;
      this.range.count = (this.hi - this.lo + 1) * this.stride;
      this.buf.updateRanges.length = 0;
      this.buf.updateRanges.push(this.range);
      this.buf.needsUpdate = true;
    }
  }
  // Shift the stored spawn times (offset `o` in each instance) when the clock is rebased.
  rebase(d, o = 3) {
    for (let i = o; i < this.data.length; i += this.stride) this.data[i] -= d;
    for (let i = 0; i < this.max; i++) this.death[i] -= d;
    this.until -= d; this.lo = 0; this.hi = this.max - 1;
  }
}

export function flat(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals(); g.deleteAttribute('uv');
  return g;
}
export function lumpy(radius, detail, amount, seed = 1) {
  const g = new THREE.IcosahedronGeometry(radius, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 3.1 / radius + seed) * Math.sin(y * 2.7 / radius + seed * 2.1) * Math.sin(z * 3.3 / radius + seed * 0.7)
      + 0.5 * Math.sin((x * 5.3 + y * 4.1 - z * 4.7) / radius + seed * 3.3);
    const k = 1 + n * amount;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return flat(g);
}

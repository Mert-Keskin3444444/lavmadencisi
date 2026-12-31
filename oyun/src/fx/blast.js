// The big moments of 2.0: shock domes and light columns (nova, evolution), flames around the scoop, burning feathers, lava fountains of an eruption.
import * as THREE from 'three';
import { U as W } from '../world/lit.js';
import { InstPool, GLSL_LIB, GLSL_RAMP, GLSL_LAVA, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, lumpy, rnd } from './common.js';
import { MOTION, Pool } from './particles.js';

const grid = (R, H) => {
  const p = [], ix = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= R; i++) p.push(i / R, j / H, 0);
  for (let j = 0; j < H; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + R + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
};
const one = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; return m; };

/* One pool, two shapes. a0 pos,t0 | a1 size0,size1,life,kind | a2 rgb,seed. Dome: radius grows size0..size1. Column: radius size0, height size1. */
export const BLAST = { DOME: 0, COLUMN: 1 };
export class Blasts extends InstPool {
  constructor(u) {
    const vs = GLSL_LIB + /* glsl */`
    attribute vec4 a0,a1,a2;varying vec4 vQ;varying vec3 vC;varying float vE;
    void main(){
      float t=uTime-a0.w;if(t<0.||t>=a1.z){gl_Position=DEAD;return;}
      float u=t/a1.z,an=position.x*6.28318,v=position.y;vec3 w,n;
      if(a1.w<.5){
        float R=mix(a1.x,a1.y,1.-pow(1.-u,3.)),e=(v*1.12-.12)*1.5708;
        n=vec3(cos(an)*cos(e),sin(e),sin(an)*cos(e));R*=1.+.05*sin(an*5.+a2.w*9.+t*6.)*(1.-u);
        w=a0.xyz+n*R*vec3(1.,.92,1.);vE=abs(dot(n,normalize(cameraPosition-w)));
      }else{
        float up=1.-pow(1.-min(1.,u*5.),3.),th=smoothstep(0.,.06,u)*mix(1.,.06,smoothstep(.35,1.,u))*(1.+.12*sin(t*34.));
        n=vec3(cos(an),0.,sin(an));float r=a1.x*th*(.8+.35*v+1.1*exp(-v*14.));
        w=a0.xyz+vec3(n.x*r,v*a1.y*up,n.z*r);vec3 e=cameraPosition-w;e.y=0.;vE=abs(dot(n,normalize(e)));
      }
      vQ=vec4(position.xy,u,a1.w+a2.w*.5);vC=a2.rgb;
      gl_Position=biased(viewMatrix*vec4(w,1.),a1.w<.5?0.:.8);
    }`;
    const fs = GLSL_RAMP + /* glsl */`
    uniform sampler2D uN;varying vec4 vQ;varying vec3 vC;varying float vE;
    void main(){
      float u=vQ.z,sd=fract(vQ.w)*2.,alpha,add;vec3 col;
      if(vQ.w<.99){
        vec4 n=texture2D(uN,vec2(vQ.x*3.+sd,vQ.y*.8-u*.7)),m=texture2D(uN,vec2(vQ.x*5.,vQ.y*1.4-u*1.3+sd));
        float rim=pow(1.-vE,1.7),d=n.b*.6+m.a*.4+rim*.55+.35*(1.-vQ.y)*(1.-u),cut=.25+u*.95;
        float fire=smoothstep(cut,cut+.08,d);
        col=mix(vC*1.1,fireRamp(.42+(d-cut)*.9),.45);col=mix(col,vec3(2.2,2.,1.6),smoothstep(.75,1.,rim)*(1.-u));
        float veil=(rim*.75+.06)*(1.-u)*(1.-u);
        alpha=max(fire*(.35+.6*rim)*(1.-u*u),veil);add=.72;
      }else{
        float v=vQ.y;vec4 n=texture2D(uN,vec2(vQ.x*4.+sd,v*.22-u*1.5)),m=texture2D(uN,vec2(vQ.x*3.-u*.5,v*.7-u*2.8+sd));
        float core=pow(vE,9.),ray=smoothstep(.35,.75,n.b*.7+m.a*.4),fade=(1.-smoothstep(.4,1.,v))*(1.-smoothstep(.55,1.,u));
        alpha=(pow(vE,1.2)*(.12+.5*ray)+core*.42)*fade;
        col=mix(vC*(.75+.5*ray),vec3(2.1,2.,1.8),clamp(core*.75+ray*ray*.25*vE,0.,1.));add=.9;
      }
      if(alpha<.004)discard;
      ${FRAG_BLEND}
    }`;
    super(grid(36, 9), blendMat({ uTime: u.uTime, uN: W.uNoise }, vs, fs, { side: THREE.DoubleSide }), 8, ['a0', 'a1', 'a2'], 28);
  }
  add(t0, x, y, z, s0, s1, life, kind, r, g, b) {
    const o = this.slot(t0 + life), d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t0; d[o + 4] = s0; d[o + 5] = s1; d[o + 6] = life; d[o + 7] = kind; d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = Math.random() * 0.98;
  }
}

/* Feathers: bent vanes that tumble down and burn away from the tip. Same slots as the other particles. */
function featherGeometry() {
  const S = 7, v = [], P = (k, s) => { const y = k / S, w = s * 0.34 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + y * 0.94)), 0.62) * (1 - y * 0.25); return [w + 0.16 * y * y, y * 2 - 1, -Math.abs(s) * 0.1 + 0.32 * (y - 0.5) * (y - 0.5)]; };
  for (let k = 0; k < S; k++) for (const s of [-1, 1]) { const a = P(k, 0), b = P(k + 1, 0), c = P(k, s), d = P(k + 1, s); v.push(...a, ...b, ...c, ...b, ...d, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
export function makeFeathers(u, max) {
  const vs = MOTION + /* glsl */`
  varying vec3 vN,vW,vC;varying vec4 vP;
  void main(){
    float t=uTime-a0.w,life=a1.w;if(t<0.||t>=life){gl_Position=DEAD;return;}
    float u=t/life,sw=t*(2.1+a4.x)+a4.x*40.,amp=min(t*1.4,1.);
    vec3 p=fxPos(t);p.x+=sin(sw)*.75*amp;p.z+=cos(sw*.8)*.35*amp;p.y+=abs(cos(sw))*.3*amp;
    vec3 ax=vec3(0.,1.,0.);float s=a3.x*smoothstep(0.,.05,u);
    vec3 q=position,n=normal;float cr=1.15+.35*sin(sw)+a4.w*(1.-amp),yw=a4.x*30.+t*1.2;
    q=rotAx(q,vec3(0.,0.,1.),cos(sw)*.8+.4);n=rotAx(n,vec3(0.,0.,1.),cos(sw)*.8+.4);
    q=rotAx(q,vec3(1.,0.,0.),cr);n=rotAx(n,vec3(1.,0.,0.),cr);q=rotAx(q,ax,yw);n=rotAx(n,ax,yw);
    vN=n;vW=p+q*s;vC=a2.rgb;vP=vec4(position.xy,u,a4.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
  }`;
  const fs = GLSL_RAMP + GLSL_SHADE + /* glsl */`
  uniform sampler2D uN;varying vec3 vN,vW,vC;varying vec4 vP;
  void main(){
    vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
    float y=vP.y*.5+.5,e=texture2D(uN,vP.xy*.22+vP.w).b,burn=1.18-vP.z*1.45-(y-.5)*.5-e*.42;if(burn<0.)discard;
    float barb=.8+.2*sin((vP.y*1.2-abs(vP.x-.16*y*y)*2.2)*26.),rib=smoothstep(.05,.02,abs(vP.x-.16*y*y));
    vec3 c=mix(vec3(1.6,.95,.18),vC,smoothstep(.1,.6,y));c=mix(c,vec3(1.3,.09,.03),smoothstep(.62,1.,y));
    vec3 col=c*barb*(fxLight(n,vW.y)*.7+.55)+rib*vec3(.9,.7,.3);
    col=mix(fireRamp(1.02-burn*2.2),col,smoothstep(.0,.2,burn));
    ${FRAG_OUT}
  }`;
  return new Pool(featherGeometry(), solidMat({ uTime: u.uTime, uN: W.uNoise }, vs, fs, { side: THREE.DoubleSide }), max, 2);
}

/* Shards of the old shell: bent plates, molten along the break. The colour w is the heat of the edge. */
function shardGeometry() {
  const A = [[-0.9, -0.55], [0.25, -0.95], [0.95, -0.1], [0.5, 0.85], [-0.7, 0.6]], v = [], h = [], P = ([x, y], s) => [x * (s ? 1 : 0.9), y * (s ? 1 : 0.9), (s ? -0.13 : 0.1) - 0.34 * x * x];
  const tri = (a, b, c, k) => { v.push(...a, ...b, ...c); h.push(k, k, k); }, n = A.length;
  for (let i = 0; i < n; i++) { const a = A[i], b = A[(i + 1) % n]; tri(P([0.05, 0], 0), P(a, 0), P(b, 0), 0); tri(P([0.05, 0], 1), P(b, 1), P(a, 1), 0.25); tri(P(a, 0), P(a, 1), P(b, 1), 1); tri(P(a, 0), P(b, 1), P(b, 0), 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('heat', new THREE.Float32BufferAttribute(h, 1)); g.computeVertexNormals(); return g;
}
export function makeShards(u, max) {
  const vs = MOTION + /* glsl */`
  attribute float heat;varying vec3 vN,vW,vC;varying vec2 vH;
  void main(){
    float t=uTime-a0.w,life=a1.w;if(t<0.||t>=life){gl_Position=DEAD;return;}
    float u=t/life,an=a4.x*50.+a4.w*(1.-exp(-t*1.2))/1.2,s=a3.x*(1.-smoothstep(.78,1.,u))*min(1.,t*20.+.3);vec3 ax=seedAxis(a4.x);
    vN=rotAx(normal,ax,an);vW=fxPos(t)+rotAx(position*vec3(1.,.7+.5*fract(a4.x*5.),1.),ax,an)*s;vC=a2.rgb;vH=vec2(heat,a2.w*(1.-u*1.1));
    gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
  }`;
  const fs = GLSL_RAMP + GLSL_SHADE + /* glsl */`
  varying vec3 vN,vW,vC;varying vec2 vH;
  void main(){
    vec3 n=normalize(vN),v=normalize(cameraPosition-vW),col=gemShade(vC,n,v,vW.y,0.);
    float h=vH.y*(.35+.75*vH.x);col=mix(col,fireRamp(h),smoothstep(.2,.55,h));
    ${FRAG_OUT}
  }`;
  return new Pool(shardGeometry(), solidMat({ uTime: u.uTime }, vs, fs, { side: THREE.DoubleSide }), max, 2);
}

/* Aura: two half pipes of flame tongues that hug the bowl of the scoop: high behind it, low in front, so load and gauge stay visible. */
export class Aura {
  constructor(u) {
    const g = grid(24, 7), p = g.attributes.position, n = p.count, P = new Float32Array(n * 6), ix = [];
    for (let h = 0; h < 2; h++) { for (let i = 0; i < n; i++) { const o = (h * n + i) * 3; P[o] = p.getX(i); P[o + 1] = p.getY(i); P[o + 2] = h; } for (const i of g.index.array) ix.push(i + h * n); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(ix);
    this.uni = { uTime: u.uTime, uN: W.uNoise, uP: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4(1, 0.4, 0.05, 0) }, uFace: { value: 0 }, uT: { value: 0 }, uV: { value: new THREE.Vector3() } };
    const vs = GLSL_LIB + /* glsl */`
    uniform vec4 uP,uC;uniform vec3 uV;uniform float uFace,uT;varying vec4 vQ;
    void main(){
      float f=position.z,v=position.y,k=uC.w,a=uFace+(position.x-.5)*3.14159+(1.-f)*3.14159,s=1.-abs(position.x*2.-1.);
      float side=1.25+.75*k,tall=f<.5?side+(.2+1.05*k)*s:mix(side,.74+.16*k,smoothstep(0.,.6,s)),wob=sin(a*4.-uT*7.)*.5+sin(a*7.+uT*9.)*.5;
      float y=-.88+v*tall*(1.+.2*wob*v),b=min(y,0.)/.92;
      float r=uP.w*(1.14*sqrt(max(.02,1.-b*b))+.1+.08*wob*v+(f<.5?-.06*max(0.,y):.2*v*v*s));y*=uP.w;
      vec3 w=uP.xyz+vec3(cos(a)*r,y,sin(a)*r)-uV*v*v*.055;
      vQ=vec4(a/6.28318,v,f,s);gl_Position=biased(viewMatrix*vec4(w,1.),f>.5?.55:-.1);
    }`;
    const fs = GLSL_RAMP + /* glsl */`
    uniform sampler2D uN;uniform vec4 uC;uniform float uT;varying vec4 vQ;
    void main(){
      float v=vQ.y,k=uC.w,a=vQ.x;
      vec4 n=texture2D(uN,vec2(a*3.+uT*.05,v*.32-uT*.55)),m=texture2D(uN,vec2(a*4.-uT*.09+.3,v*.6-uT*.95));
      float d=n.b*.62+m.a*.48,cut=.2+(1.-k)*.24+v*v*.44+.2*smoothstep(.1,.0,v);
      float fire=smoothstep(cut,cut+.05,d);if(fire<.01)discard;
      float h=.26+(d-cut)*1.05+k*.1-v*.12;
      vec3 col=fireRamp(h);
      col=mix(col,uC.rgb*(.5+h*1.7),smoothstep(.3,.95,v)*.7);
      col=mix(col,vec3(1.,1.5,2.8),smoothstep(.8,1.,k)*smoothstep(.55,.85,h)*.75);
      float alpha=fire*.94*smoothstep(1.,.86,v),add=.22;
      ${FRAG_BLEND}
    }`;
    this.mesh = one(geo, blendMat(this.uni, vs, fs, { side: THREE.DoubleSide }), 23);
    this.warm = 3; this.k = 0; this.show = 0; this.x = this.y = this.z = 0; this.r = 1.8; this.c = null; this.acc = 0; this.px = this.pz = 0; this.py = 0; this.fresh = true;
  }
  set(o, col) {
    this.k = Math.max(0, Math.min(1, o.k || 0));
    if (o.x != null) { this.x = o.x; this.y = o.y; this.z = o.z; } if (o.r) this.r = o.r;
    if (o.color && o.color !== this.c) { this.c = o.color; const c = col(o.color), l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11, f = v => Math.max(0.01, l + (v - l) * 1.6); this.uni.uC.value.set(f(c.r), f(c.g), f(c.b), 0); }
  }
  update(now, dt, camera, P, q) {
    this.show += (this.k - this.show) * Math.min(1, dt * 7); const s = this.show < 0.012 ? 0 : this.show;
    this.mesh.visible = s > 0 || this.warm > 0; if (this.warm > 0) this.warm--;
    if (!s) { this.fresh = true; if (!this.mesh.visible) return; }
    const u = this.uni, e = camera.matrixWorld.elements, V = u.uV.value;
    if (this.fresh) { this.px = this.x; this.py = this.y; this.pz = this.z; V.set(0, 0, 0); this.fresh = false; }
    if (dt > 0) { const w = Math.min(1, dt * 12); V.x += ((this.x - this.px) / dt - V.x) * w; V.y += ((this.y - this.py) / dt - V.y) * w * 0.6; V.z += ((this.z - this.pz) / dt - V.z) * w; if (V.length() > 14) V.setLength(14); }
    this.px = this.x; this.py = this.y; this.pz = this.z;
    u.uP.value.set(this.x, this.y, this.z, this.r); u.uC.value.w = s; u.uFace.value = Math.atan2(e[14] - this.z, e[12] - this.x); u.uT.value = now % 512;
    const c = u.uC.value; this.acc = Math.min(4, this.acc + dt * 34 * s * s * q);
    while (this.acc >= 1) {
      this.acc--; const a = rnd(0, 6.283), r = this.r * rnd(1, 1.2), ca = Math.cos(a), sa = Math.sin(a), t = rnd(2, 4.5), hot = Math.random() < 0.5;
      P.glow.add(this.x + ca * r, this.y - this.r * rnd(0.1, 0.6), this.z + sa * r, now, -sa * t + ca + V.x * 0.3, rnd(1.5, 4.5), ca * t + sa + V.z * 0.3, rnd(0.35, 0.7), hot ? 2.4 : c.x * 2 + 0.2, hot ? 1.3 : c.y * 2 + 0.2, hot ? 0.35 : c.z * 2 + 0.2, 1, rnd(0.05, 0.1), 0.03, 2, 0.8, Math.random(), 0, 0, 1, true);
    }
  }
}

/* Lava fountains on the lake around the mound: tall behind it, low in front. Endless ballistic loops, one draw call. */
const SITES = [[-4.6, -6, 1], [-0.4, -6.9, 1.2], [3.8, -5.9, 0.95], [6.9, -3.2, 0.62], [-8.5, -1, 0.62], [-6.7, 4.7, 0.26], [-1.2, 7.3, 0.2], [3.7, 6.5, 0.2]], PER = 60;
export class Fountains {
  constructor(u, fx) {
    this.fx = fx; const n = SITES.length * PER, A = new Float32Array(n * 4), B = new Float32Array(n * 4), b = lumpy(1, 0, 0.14, 9), g = new THREE.InstancedBufferGeometry();
    for (let i = 0; i < n; i++) { const o = i * 4, s = SITES[i % SITES.length], a = rnd(0, 6.283), q = Math.sqrt(Math.random()); A[o] = s[0]; A[o + 1] = s[1]; A[o + 2] = s[2]; A[o + 3] = Math.random(); B[o] = Math.cos(a) * q; B[o + 1] = Math.sin(a) * q; B[o + 2] = 0.35 + 0.65 * Math.sqrt(Math.random()); B[o + 3] = Math.random(); }
    g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setAttribute('f0', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('f1', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    this.uni = { uTime: u.uTime, uLv: u.uLv, uE: { value: 0 }, uF: { value: 0 }, uY: { value: 0 } };
    const vs = GLSL_LIB + /* glsl */`
    attribute vec4 f0,f1;uniform float uE,uF,uY;varying vec3 vN;varying float vH;
    float env(float t){float s=f0.x*3.7+f0.y;float w=.5+.5*sin(t*1.31+s)*sin(t*.83+s*2.1);return uE*(.42+.58*w)*(.88+.12*sin(t*9.+s));}
    vec3 at(float f,float L){
      float p=env(uF-f*L)*f0.z*f1.z,q=sqrt(max(p,.001)),vy=26.*q,t=f*L*q;
      return vec3(f0.x+f1.x*(.12+t*(.35+1.1*t)*f0.z),uY-.3+vy*t-11.*t*t,f0.y+f1.y*(.12+t*(.35+.9*t)*f0.z));}
    void main(){
      float L=2.4,f=fract(f0.w+uF/L);
      if(uE<.01){gl_Position=DEAD;return;}
      vec3 p=at(f,L),d=at(f+.012,L)-p;float l=length(d);d/=max(l,1e-4);
      float s=mix(.4,.13,smoothstep(0.,.45,f))*sqrt(f0.z)*(.6+.7*f1.w)*smoothstep(0.,.03,f)*smoothstep(.0,.25,uE);
      vec3 ax=seedAxis(f1.w),q=rotAx(position,ax,f1.w*40.+uF*4.),n=rotAx(normal,ax,f1.w*40.+uF*4.);
      float e=dot(q,d);q+=d*e*min(l*11.,2.6);
      vN=n;vH=.7-f*.4+.14*f1.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+q*s,1.);
    }`;
    const fs = GLSL_LAVA + /* glsl */`
    varying vec3 vN;varying float vH;
    void main(){vec3 n=normalize(vN);vec3 col=lavaRamp(vH+n.y*.1-.05);${FRAG_OUT}}`;
    this.mesh = one(g, solidMat(this.uni, vs, fs), 0); this.warm = 3; this.k = 0; this.acc = 0; this.n = n; this.i = 0; this.up = false; this.at = { x: 0, y: 0, z: 0 };
  }
  setCount(k) { this.mesh.geometry.instanceCount = Math.max(SITES.length * 14, Math.round(this.n * Math.min(1, k) / SITES.length) * SITES.length); this.warm = 3; }
  update(now, dt, anger, y, q) {
    const t = Math.max(0, Math.min(1, (anger - 0.8) / 0.18)) * (1 - W.uFrost.value); this.k += (t - this.k) * Math.min(1, dt * 1.8); const k = this.k < 0.02 ? 0 : this.k, P = this.fx.P, L = this.fx.L;
    this.mesh.visible = k > 0 || this.warm > 0; if (this.warm > 0) this.warm--;
    if (!k) { this.up = false; return; }
    if (!this.up && t > 0.5) { this.up = true; for (const s of SITES) { this.at.x = s[0]; this.at.y = y; this.at.z = s[1]; this.fx.burstLava(this.at, 1 + s[2] * 2.4); } }
    this.uni.uE.value = k; this.uni.uF.value = (this.uni.uF.value + dt) % 804.2477; this.uni.uY.value = y;
    this.acc = Math.min(3, this.acc + dt * 11 * k * q);
    while (this.acc >= 1) {
      this.acc--; const s = SITES[this.i++ % SITES.length], z = s[2], g = rnd(0.05, 0.09);
      P.glow.add(s[0], y + z * 1.6, s[1], now, 0, 1.5, 0, 0.7, L[2].x * 0.9, L[2].y * 0.9, L[2].z * 0.9, 0.5 * k, 2.6 * z + 0.5, 4 * z + 0.6, 0, 0, Math.random(), 0, 0, 0, true);
      if (z > 0.5) P.puff.add(s[0] + rnd(-0.8, 0.8), y + rnd(1, 4) * z, s[1] - 0.6, now, rnd(-0.6, 0.6), rnd(2.4, 4.6) * z, rnd(-0.8, 0.1), rnd(1.1, 1.9), g * 1.8, g, g * 1.3, rnd(0.2, 0.6) * this.fx.fire, 0.35, rnd(0.8, 1.3), -0.6, 0.8, Math.random(), 0, 0, 0.03, true);
      else P.blob.add(s[0], y, s[1], now, rnd(-2.4, 2.4), rnd(4, 7), rnd(-1.5, 1.5), 1.1, 0.3, 0.1, 0.1, 0.95, rnd(0.1, 0.2), 0, 15, 0.1, Math.random(), 0, 0, rnd(-6, 6), true);
    }
  }
}

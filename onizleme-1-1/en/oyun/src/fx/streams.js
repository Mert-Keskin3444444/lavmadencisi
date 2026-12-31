import * as THREE from 'three';
import { InstPool, GLSL_LIB, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, col, rnd } from './common.js';
import { gemGeometry } from './particles.js';

const SLOTS = 20, SEG = 7;
/* b0 from,t0 | b1 to (or slot),dur | b2 rgb,size | b3 swirl radius,angle,turns,arc | b4 slot,seed,-,- */
const CURVE = GLSL_LIB + /* glsl */`
attribute vec4 b0,b1,b2,b3,b4;
uniform vec4 uTo[${SLOTS}];
vec3 sPos(float t,vec3 to){
  float u=clamp(t/b1.w,0.,1.);
  float e=mix(u*u*(3.-2.*u),u*u*u,.45);
  vec3 d=to-b0.xyz;vec3 p=b0.xyz+d*e;
  p.y+=b3.w*4.*u*(1.-u)*(1.15-.3*u);
  vec3 ax=normalize(d+vec3(1e-3,0.,0.));
  vec3 s1=normalize(cross(ax,abs(ax.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),s2=cross(s1,ax);
  float en=sin(3.14159*pow(u,.72));en*=en*.35+.65;
  float g=b3.y+b3.z*6.2832*u;
  return p+(s1*cos(g)+s2*sin(g))*b3.x*en;}
vec3 target(){return b4.x<-.5?b1.xyz:uTo[int(b4.x+.5)].xyz+b1.xyz;}
`;

export class Streams {
  constructor(u, tier, onArrive) {
    this.onArrive = onArrive;
    this.to = Array.from({ length: SLOTS }, () => new THREE.Vector4());
    this.slotUser = new Int32Array(SLOTS);
    this.fns = new Array(SLOTS).fill(null);
    this.live = []; this.free = [];
    this.last = { x: 0, y: 0, z: 0 };
    const uni = { uTime: u.uTime, uTo: { value: this.to } };
    const vs = CURVE + /* glsl */`
    varying vec3 vN,vW,vC;varying float vT;
    void main(){
      float t=uTime-b0.w;
      if(t<0.||t>=b1.w){gl_Position=DEAD;return;}
      float u=t/b1.w;vec3 p=sPos(t,target());
      float s=b2.w*(smoothstep(0.,.09,u)+.35*sin(3.14159*min(u/.22,1.)))*(1.-.45*smoothstep(.86,1.,u));
      vec3 ax=seedAxis(b4.y);float an=b4.y*50.+t*(5.+fract(b4.y*7.)*5.);
      vN=rotAx(normal,ax,an);vW=p+rotAx(position,ax,an)*s;vC=b2.rgb;
      vT=pow(max(0.,sin(t*9.+b4.y*90.+dot(normal,vec3(4.,7.,3.)))),20.);
      gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
    }`;
    const fs = GLSL_SHADE + /* glsl */`
    varying vec3 vN,vW,vC;varying float vT;
    void main(){vec3 v=normalize(cameraPosition-vW);vec3 col=gemShade(vC,normalize(vN),v,vW.y,vT*1.3)+vC*.14;
    ${FRAG_OUT}
    }`;
    this.gems = new InstPool(gemGeometry(), solidMat(uni, vs, fs), tier.stream, ['b0', 'b1', 'b2', 'b3', 'b4'], 0);
    const rib = new THREE.BufferGeometry(), p = [], ix = [];
    for (let i = 0; i <= SEG; i++) { p.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i < SEG) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    rib.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rib.setIndex(ix);
    const tvs = CURVE + /* glsl */`
    varying vec4 vC;varying vec2 vQ;
    void main(){
      float t=uTime-b0.w,L=.17,k=position.y;
      if(t<0.||t>=b1.w+L){gl_Position=DEAD;return;}
      vec3 to=target();
      float tt=clamp(t-k*L,0.,b1.w);
      vec3 a=(viewMatrix*vec4(sPos(tt,to),1.)).xyz,b=(viewMatrix*vec4(sPos(min(tt+.012,b1.w+.012),to),1.)).xyz;
      if(tt>=b1.w-.012)b=a+a-(viewMatrix*vec4(sPos(tt-.012,to),1.)).xyz;
      vec2 d=b.xy-a.xy;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);
      a.xy+=vec2(-d.y,d.x)*position.x*b2.w*.78*(1.-k*.85);
      float u=t/b1.w;vC=vec4(b2.rgb,smoothstep(0.,.2,u)*(1.-smoothstep(1.,1.+L/b1.w,u)));vQ=vec2(position.x,k);
      gl_Position=projectionMatrix*vec4(a.xy,a.z-.12,1.);
    }`;
    const tfs = /* glsl */`
    varying vec4 vC;varying vec2 vQ;
    void main(){
      float w=1.-abs(vQ.x),k=1.-vQ.y;
      float alpha=vC.a*k*k*smoothstep(0.,.55,w)*.66,add=.86;
      vec3 col=mix(vC.rgb*1.5,vC.rgb*.6+vec3(1.1,1.,.8),smoothstep(.5,1.,w)*k*k*.45);
      ${FRAG_BLEND}
    }`;
    this.trail = this.gems.follow(blendMat(uni, tvs, tfs, { side: THREE.DoubleSide }), 31, rib);
    this.cap = tier.perStream;
  }

  start(now, from, to, color, count, o) {
    count = Math.max(0, Math.floor(count || 0));
    if (!count) return 0;
    const T = Math.max(0.12, (o && o.time) || 0.95);
    const stagger = o && o.stagger != null ? o.stagger : Math.min(1.15, 0.05 * (count - 1));
    let slot = -1, tx, ty, tz;
    if (typeof to === 'function') {
      const p = to() || this.last;
      for (let i = 0; i < SLOTS; i++) if (!this.fns[i]) { slot = i; break; }
      if (slot >= 0) { this.fns[slot] = to; this.to[slot].set(p.x, p.y, p.z, 0); tx = ty = tz = 0; }
      else { tx = p.x; ty = p.y; tz = p.z; }
      this.last.x = p.x; this.last.y = p.y; this.last.z = p.z;
    } else { tx = to.x; ty = to.y; tz = to.z; }

    const r = this.free.pop() || { t0: 0, T: 0, stagger: 0, count: 0, fired: 0, onEach: null, slot: -1, tx: 0, ty: 0, tz: 0, r: 1, g: 1, b: 1 };
    const c = col(color);
    r.t0 = now; r.T = T; r.stagger = stagger; r.count = count; r.fired = 0; r.onEach = (o && o.onEach) || null; r.slot = slot;
    r.tx = tx; r.ty = ty; r.tz = tz; r.r = c.r; r.g = c.g; r.b = c.b;
    this.live.push(r);

    const dx = (slot < 0 ? tx : this.to[slot].x) - from.x, dy = (slot < 0 ? ty : this.to[slot].y) - from.y, dz = (slot < 0 ? tz : this.to[slot].z) - from.z;
    const dist = Math.hypot(dx, dy, dz);
    const spread = o && o.spread != null ? o.spread : 0.8, arc = o && o.arc != null ? o.arc : 1 + dist * 0.16;
    const n = Math.min(count, this.cap), d = this.gems.data, a0 = rnd(0, 6.28), dir = Math.random() < 0.5 ? -1 : 1;
    const turns = dir * (0.75 + Math.min(1.1, dist * 0.06));
    for (let j = 0; j < n; j++) {
      const i = n === count ? j : Math.floor((j + 0.5) * count / n);
      const dur = T * rnd(0.86, 1), end = now + T + this.offset(i, count) * stagger;
      const k = this.gems.slot(end + 0.18, true);
      if (k < 0) break;
      const sp = Math.sqrt(Math.random()) * spread * 0.62, sa = rnd(0, 6.28);
      d[k] = from.x + Math.cos(sa) * sp; d[k + 1] = from.y + rnd(-0.12, 0.25) * spread; d[k + 2] = from.z + Math.sin(sa) * sp; d[k + 3] = end - dur;
      d[k + 4] = tx + rnd(-0.16, 0.16); d[k + 5] = ty + rnd(-0.1, 0.1); d[k + 6] = tz + rnd(-0.16, 0.16); d[k + 7] = dur;
      const m = Math.random(), l = m < 0.12 ? 0.55 : 0, v = rnd(0.72, 1.18);
      d[k + 8] = (c.r + (1 - c.r) * l) * v; d[k + 9] = (c.g + (1 - c.g) * l) * v; d[k + 10] = (c.b + (1 - c.b) * l) * v;
      d[k + 11] = rnd(0.17, 0.3);
      d[k + 12] = spread * rnd(0.8, 1.35); d[k + 13] = a0 + (j % 3) * 2.0944 + rnd(-0.3, 0.3); d[k + 14] = turns; d[k + 15] = arc * rnd(0.86, 1.14);
      d[k + 16] = slot; d[k + 17] = Math.random(); d[k + 18] = 0; d[k + 19] = 0;
    }
    return T + stagger;
  }

  offset(i, count) { return count > 1 ? i / (count - 1) : 0; }

  update(now) {
    for (let i = 0; i < SLOTS; i++) {
      const f = this.fns[i];
      if (f) { const p = f(); if (p) this.to[i].set(p.x, p.y, p.z, 0); }
    }
    this.fire(now);
  }

  // Fires every arrival that is due, however large the step was. Safe if onEach starts new streams.
  fire(now) {
    const L = this.live;
    let fancy = 7;
    for (let i = 0, n = L.length; i < n; i++) {
      const r = L[i];
      while (r.fired < r.count && r.t0 + r.T + this.offset(r.fired, r.count) * r.stagger <= now + 1e-6) {
        r.fired++;
        if (fancy > 0) { fancy--; this.arrive(r); }
        if (r.onEach) { try { r.onEach(r.fired - 1, r.count); } catch (e) { console.error('fx.stream onEach', e); } }
      }
    }
    let w = 0;
    for (let i = 0; i < L.length; i++) {
      const r = L[i];
      if (r.fired < r.count) { L[w++] = r; continue; }
      if (r.t0 + r.T + r.stagger + 0.18 > now) { L[w++] = r; continue; }
      if (r.slot >= 0) this.fns[r.slot] = null;
      r.onEach = null; this.free.push(r);
    }
    L.length = w;
  }
  arrive(r) {
    const s = r.slot >= 0 ? this.to[r.slot] : null;
    this.onArrive(s ? s.x : r.tx, s ? s.y : r.ty, s ? s.z : r.tz, r.r, r.g, r.b);
  }
  pending() { let n = 0; for (let i = 0; i < this.live.length; i++) n += this.live[i].count - this.live[i].fired; return n; }
  rebase(d) { this.gems.rebase(d); for (const r of this.live) r.t0 -= d; }
}

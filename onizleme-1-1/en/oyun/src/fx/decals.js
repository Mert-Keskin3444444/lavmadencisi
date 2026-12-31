import * as THREE from 'three';
import { InstPool, GLSL_LIB, GLSL_NOISE, FRAG_BLEND, blendMat } from './common.js';

/* Expanding ground rings. a0 pos,t0 | a1 r0,r1,life,kind | a2 rgb,alpha | a3 normal,seed */
export const RING = { BLAST: 0, FROST: 1, SCORCH: 2, SOFT: 3 };
export class Rings extends InstPool {
  constructor(u) {
    const vs = GLSL_LIB + /* glsl */`
    attribute vec4 a0,a1,a2,a3;varying vec2 vQ;varying vec4 vC;varying vec4 vK;
    void main(){
      float t=uTime-a0.w;if(t<0.||t>=a1.z){gl_Position=DEAD;return;}
      float u=t/a1.z;float e=a1.w>.5&&a1.w<1.5?1.-pow(1.-u,1.6):1.-pow(1.-u,3.2);
      float R=mix(a1.x,a1.y,e);
      vec3 n=normalize(a3.xyz),tx=normalize(cross(n,vec3(0.,0.,1.))),tz=cross(tx,n);
      float S=a1.w>1.5&&a1.w<2.5?a1.y:R*1.08+.05;
      vec3 w=a0.xyz+(tx*position.x+tz*position.y)*S;
      vQ=position.xy*S;vC=a2;vK=vec4(u,R,a1.w,a3.w);
      gl_Position=biased(viewMatrix*vec4(w,1.),a1.w>.5&&a1.w<1.5?.7:1.8);
    }`;
    const fs = GLSL_NOISE + /* glsl */`
    varying vec2 vQ;varying vec4 vC;varying vec4 vK;
    void main(){
      float r=length(vQ),u=vK.x,R=vK.y,alpha,add;vec3 col=vC.rgb;
      vec2 d=vQ/max(r,.001);
      if(vK.z<.5){
        float W=mix(.42,.16,u)*sqrt(max(R,.3))*1.15;
        float n=vn3(vec3(d*5.,vK.w*20.))*.7+vn3(vec3(d*13.,vK.w*9.))*.3;
        float x=(R-r)/W;
        float edge=smoothstep(-.02,.05,x)*smoothstep(1.,.75,x+n*.55);
        float tail=smoothstep(0.,.1,x)*exp(-x*.75)*smoothstep(.42,.8,n)*.7;
        alpha=max(edge,tail)*(1.-u*u);
        col=mix(vec3(2.1,1.75,1.05),vC.rgb,smoothstep(0.,.5,x+u*.7));add=.35;
      }else if(vK.z<1.5){
        float n=vn3(vec3(d*9.,3.))*.6+vn3(vec3(d*24.,1.))*.4;
        float x=R-r;
        float edge=smoothstep(0.,.07,x)*smoothstep(.5+n*.5,.3,x);
        float ice=smoothstep(0.,.1,x)*exp(-x*.5);
        float cr=abs(vn3(vec3(vQ*1.1,7.))-.5)*2.;cr=smoothstep(.13,.0,cr)+smoothstep(.1,.0,abs(vn3(vec3(vQ*2.3,2.))-.5)*2.)*.6;
        alpha=max(edge,ice*(.3+cr*.6))*(1.-u*u*u);
        col=mix(vC.rgb,vec3(1.5,1.8,2.),max(edge*.85,cr*.45));add=.25;
      }else if(vK.z<2.5){
        float q=r/max(R,.01);float n=vn3(vec3(vQ*1.7,vK.w*9.));
        alpha=smoothstep(1.,.25,q+n*.35)*(1.-u)*.85;col*=.55+n*.9;add=.55;alpha*=.9;
      }else{
        float x=(R-r)/(.12+.1*R);alpha=smoothstep(0.,.25,x)*smoothstep(1.,.3,x)*(1.-u);add=.6;
      }
      alpha*=vK.z>1.5&&vK.z<2.5?1.:vC.a;if(alpha<.004)discard;
      ${FRAG_BLEND}
    }`;
    const quad = new THREE.PlaneGeometry(2, 2); quad.deleteAttribute('uv'); quad.deleteAttribute('normal');
    super(quad, blendMat({ uTime: u.uTime }, vs, fs, { side: THREE.DoubleSide }), 48, ['a0', 'a1', 'a2', 'a3'], 20);
  }
  add(t0, x, y, z, nx, ny, nz, r0, r1, life, kind, r, g, b, a) {
    const o = this.slot(t0 + life), d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t0;
    d[o + 4] = r0; d[o + 5] = r1; d[o + 6] = life; d[o + 7] = kind;
    d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = a;
    d[o + 12] = nx; d[o + 13] = ny; d[o + 14] = nz; d[o + 15] = Math.random();
  }
}

/* Terrain-draped circles: danger warnings plus one looping marker for the bonus vein. */
const SL = 26, SEG = 44, ROWS = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1.0, 1.13], NR = ROWS.length, VR = NR + 2, VPS = VR * (SEG + 1);
const VEIN = 0;
export class Warnings {
  constructor(u) {
    this.n = SL; this.pos = new Float32Array(SL * VPS * 3); this.inf = new Float32Array(SL * VPS * 4); const uv = new Float32Array(SL * VPS * 3);
    this.t0 = new Float64Array(SL); this.end = new Float64Array(SL).fill(-1); this.x = new Float32Array(SL); this.z = new Float32Array(SL); this.r = new Float32Array(SL);
    this.ids = new Map(); this.idOf = new Array(SL).fill(null); this.rr = 0; this.warm = 3; this.floor = 0; this.maxSlot = 0;
    const ix = [];
    for (let s = 0; s < SL; s++) for (let k = 0; k < VR; k++) for (let i = 0; i <= SEG; i++) {
      const v = s * VPS + k * (SEG + 1) + i, wall = k >= NR, a = i / SEG * Math.PI * 2, q = wall ? 1 : ROWS[k];
      uv[v * 3] = Math.cos(a) * q; uv[v * 3 + 1] = Math.sin(a) * q; uv[v * 3 + 2] = wall ? k - NR + 1 : 0;
      if (k < VR - 1 && k !== NR - 1 && i < SEG) { const b = v + SEG + 1; ix.push(v, b, v + 1, v + 1, b, b + 1); }
    }
    this.uv = uv;
    this.ips = (VR - 2) * SEG * 6;
    const g = this.geo = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.ia = new THREE.BufferAttribute(this.inf, 4).setUsage(THREE.DynamicDrawUsage);
    this.pd = [Infinity, -1]; this.id = [Infinity, -1];
    this.pa.onUpload(() => { this.pd[0] = Infinity; this.pd[1] = -1; }); this.ia.onUpload(() => { this.id[0] = Infinity; this.id[1] = -1; });
    this.pr = { start: 0, count: 0 }; this.ir = { start: 0, count: 0 };
    g.setAttribute('position', this.pa); g.setAttribute('q', new THREE.BufferAttribute(uv, 3)); g.setAttribute('inf', this.ia); g.setIndex(ix);
    for (let i = 0; i < this.inf.length; i += 4) { this.inf[i] = -99; this.inf[i + 1] = 1; }
    const uni = this.uni = { uTime: u.uTime, uVein: { value: new THREE.Vector4(1, 0.5, 0.2, 0) } };
    const vs = GLSL_LIB + /* glsl */`
    attribute vec3 q;attribute vec4 inf;varying vec3 vQ;varying vec4 vI;
    void main(){
      float t=uTime-inf.x;bool vein=inf.w>.5;
      if(!vein&&(t<0.||t>=inf.y)||inf.z<=0.){gl_Position=DEAD;return;}
      vec3 p=position;
      float pop=vein?1.:1.+.35*exp(-t*11.)*cos(t*24.);
      float wall=max(0.,q.z-1.);
      p.y+=.1+wall*(vein?.5:.75*min(t*6.,1.));
      p.xz+=q.xy*inf.z*(pop-1.);
      vQ=q;vI=vec4(t,t/inf.y,inf.z,inf.w);
      gl_Position=biased(viewMatrix*vec4(p,1.),1.);
    }`;
    const frag = ghost => /* glsl */`
    uniform float uTime;uniform vec4 uVein;varying vec3 vQ;varying vec4 vI;
    float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
    void main(){
      float r=length(vQ.xy),R=r*vI.z,d=(r-1.)*vI.z,alpha=0.,add=0.;vec3 col=vec3(0.);
      float an=atan(vQ.y,vQ.x);
      if(vI.w>.5){
        if(vQ.z>.5){alpha=(2.-vQ.z)*.4;add=.8;col=uVein.rgb*1.1;}
        else{
          float n=floor(vI.z*3.2+.5)*2.,f=abs(fract(an/6.2832*n+uTime*.12)-.5);
          float dash=smoothstep(.36,.30,f);
          float line=smoothstep(.115,.075,abs(d+.02))*dash,dk=smoothstep(.2,.13,abs(d+.02))*smoothstep(.42,.36,f);
          float w=fract(uTime*.65-(1.-r)*.9),pulse=smoothstep(.16,.0,abs(r-(1.-fract(uTime*.65))))*r*.5;
          float glow=smoothstep(.45,1.,r)*step(r,1.)*.34+pulse*1.3*step(r,.98);
          alpha=max(max(line,dk*.7),glow);col=mix(uVein.rgb*1.35,vec3(1.9,1.8,1.5),smoothstep(.07,.02,abs(d+.02))*.6);col=mix(col*.12,col,max(line,step(dk,.01)));add=mix(.7,.0,max(line,dk));
        }
        alpha*=uVein.w;
      }else{
        float p=vI.y,late=smoothstep(.68,.8,p);
        float bl=late*step(.5,fract(vI.x*(8.+p*3.)));
        if(vQ.z>.5){alpha=(2.-vQ.z);alpha=alpha*alpha*.62;add=.55;col=mix(vec3(1.7,.12,.1),vec3(2.,1.7,1.3),bl);}
        else{
          float inside=smoothstep(.02,-.03,d);
          float fr=p*vI.z;float e=fr-R;
          vec3 dark=vec3(.035,.004,.022),red=vec3(1.05,.018,.035);
          col=dark;alpha=inside*.8;
          float fill=smoothstep(-.02,.03,e)*inside;
          col=mix(col,mix(red*.72,red*1.25,smoothstep(1.1,0.,e)),fill);alpha=mix(alpha,.9,fill);
          float lead=smoothstep(.12,.05,abs(e-.06))*inside;
          col=mix(col,vec3(1.8,1.25,.35),lead);alpha=max(alpha,lead);
          float ol=smoothstep(.27,.2,abs(d+.03));
          col=mix(col,vec3(.03,.0,.015),ol);alpha=max(alpha,ol*.92);
          float n=floor(vI.z*2.6+.5)*2.;
          float st=smoothstep(-.09,.09,abs(fract(an/6.2832*n+vI.x*.55+d*.45)-.5)-.25);
          float ln=smoothstep(.155,.115,abs(d+.03));
          col=mix(col,mix(vec3(1.35,1.3,1.2),vec3(1.2,.03,.03),st),ln);alpha=max(alpha,ln);
          vec2 q=vQ.xy*vI.z/clamp(vI.z*.46,.42,1.05);q.y=-q.y;q/=1.+.16*abs(sin(vI.x*9.));
          float sh=min(box(q-vec2(0.,.24),vec2(.17+q.y*.09,.48),.1),box(q-vec2(0.,-.62),vec2(.18,.18),.1));
          float sd=smoothstep(.17,.11,sh),si=smoothstep(.03,-.03,sh);
          col=mix(col,vec3(.03,.0,.015),sd);alpha=max(alpha,sd*.92);
          col=mix(col,mix(vec3(1.5,1.35,1.),vec3(.75,.0,.03),bl),si);
          float body=max(fill,inside);
          col=mix(col,vec3(1.75,1.45,1.),bl*body*.5*(1.-si)*(1.-sd)*(1.-ol));
        }
      }
      ${ghost ? 'alpha*=vI.w>.5?.16:.3;' : ''}
      if(alpha<.004)discard;
      ${FRAG_BLEND}
    }`;
    const mk = (m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o; x.matrixAutoUpdate = false; return x; };
    this.mesh = mk(blendMat(uni, vs, frag(false), { side: THREE.DoubleSide }), 40);
    this.ghost = mk(blendMat(uni, vs, frag(true), { side: THREE.DoubleSide, depthFunc: THREE.GreaterDepth }), 39);
  }
  drape(s, hf) {
    const x = this.x[s], z = this.z[s], r = this.r[s], P = this.pos, Q = this.uv, b = s * VPS;
    for (let i = b, e = b + VPS; i < e; i++) {
      const px = x + Q[i * 3] * r, pz = z + Q[i * 3 + 1] * r;
      P[i * 3] = px; P[i * 3 + 2] = pz; P[i * 3 + 1] = Math.max(hf(px, pz), this.floor);
    }
    if (b < this.pd[0]) this.pd[0] = b; if (b + VPS > this.pd[1]) this.pd[1] = b + VPS;
  }
  write(s, t0, dur, r, kind) {
    const D = this.inf, b = s * VPS;
    for (let i = b, e = b + VPS; i < e; i++) { D[i * 4] = t0; D[i * 4 + 1] = dur; D[i * 4 + 2] = r; D[i * 4 + 3] = kind; }
    if (b < this.id[0]) this.id[0] = b; if (b + VPS > this.id[1]) this.id[1] = b + VPS;
  }
  add(now, id, x, z, r, dur, hf) {
    let s = this.ids.has(id) ? this.ids.get(id) : -1;
    if (s < 0) for (let i = 1; i < SL; i++) if (this.end[i] <= now) { s = i; break; }
    if (s < 0) { let b = Infinity; for (let i = 1; i < SL; i++) if (this.end[i] < b) { b = this.end[i]; s = i; } }
    if (this.idOf[s] != null) this.ids.delete(this.idOf[s]);
    this.ids.set(id, s); this.idOf[s] = id;
    this.t0[s] = now; this.end[s] = now + dur; this.x[s] = x; this.z[s] = z; this.r[s] = r;
    this.write(s, now, dur, r, 0); this.drape(s, hf);
  }
  clear(id) {
    const s = this.ids.get(id); if (s === undefined) return;
    this.ids.delete(id); this.idOf[s] = null; this.end[s] = -1; this.write(s, -99, 0.001, 0, 0);
  }
  clearAll() { for (let s = 1; s < SL; s++) if (this.idOf[s] != null) this.clear(this.idOf[s]); }
  vein(x, z, r, on, c, hf, moved) {
    this.uni.uVein.value.set(c.r, c.g, c.b, on);
    if (on > 0.001) {
      if (this.end[VEIN] < 0 || moved || Math.abs(this.r[VEIN] - r) > 0.01) { this.end[VEIN] = Infinity; this.x[VEIN] = x; this.z[VEIN] = z; this.r[VEIN] = r; this.write(VEIN, 0, 1, r, 1); this.drape(VEIN, hf); }
    } else if (this.end[VEIN] > 0) { this.end[VEIN] = -1; this.write(VEIN, -99, 0.001, 0, 1); }
  }
  update(now, hf) {
    let top = -1;
    for (let s = 0; s < SL; s++) {
      if (this.end[s] > now) top = s;
      else if (s && this.idOf[s] != null) { this.ids.delete(this.idOf[s]); this.idOf[s] = null; }
    }
    for (let k = 0; k < SL && top >= 0; k++) { this.rr = (this.rr + 1) % SL; if (this.end[this.rr] > now) { this.drape(this.rr, hf); break; } }
    const vis = top >= 0 || this.warm > 0; if (this.warm > 0) this.warm--;
    this.mesh.visible = this.ghost.visible = vis;
    this.geo.setDrawRange(0, Math.max(1, top + 1) * this.ips);
    if (!vis) return;
    this.push(this.pa, this.pr, this.pd, 3); this.push(this.ia, this.ir, this.id, 4);
  }
  push(a, r, d, k) { if (d[1] < 0) return; r.start = d[0] * k; r.count = (d[1] - d[0]) * k; a.updateRanges.length = 0; a.updateRanges.push(r); a.needsUpdate = true; }
  rebase(d) { for (let s = 1; s < SL; s++) if (this.end[s] > 0) { this.t0[s] -= d; this.end[s] -= d; this.write(s, this.t0[s], this.end[s] - this.t0[s], this.r[s], 0); } }
}

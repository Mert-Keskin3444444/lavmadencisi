import * as THREE from 'three';
import { InstPool, GLSL_LIB, GLSL_NOISE, GLSL_RAMP, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, lumpy, rnd } from './common.js';

const N = 28;
/* m0 from,t0 | m1 to,dur | m2 size,seed,shell,- */
const PATH = GLSL_LIB + /* glsl */`
attribute vec4 m0,m1,m2;
vec3 mPos(float t){float u=t/m1.w;vec3 p=mix(m0.xyz,m1.xyz,u);p.y=mix(m0.y,m1.y,u*(.52+.48*u));return p;}
`;
export class Bombs {
  constructor(u, fx) {
    this.fx = fx;
    const vs = PATH + /* glsl */`
    varying vec3 vN,vP,vD;varying float vY,vU;
    void main(){
      float t=uTime-m0.w;if(t<0.||t>=m1.w||m2.z>.5){gl_Position=DEAD;return;}
      vec3 ax=seedAxis(m2.y);float an=m2.y*40.+t*4.6;
      vec3 c=mPos(t);vD=normalize(mPos(t+.02)-c);
      float s=m2.x*smoothstep(0.,.12,t/m1.w);
      vN=rotAx(normal,ax,an);vP=position*2.1+m2.y*30.;vec3 w=c+rotAx(position,ax,an)*s;vY=w.y;vU=t/m1.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`;
    const fs = GLSL_NOISE + GLSL_RAMP + GLSL_SHADE + /* glsl */`
    uniform float uTime;varying vec3 vN,vP,vD;varying float vY,vU;
    void main(){
      vec3 n=normalize(vN);
      float c=abs(vn3(vP)-.5)*2.;c=min(c,abs(vn3(vP*1.9+7.)-.5)*2.6);
      float crack=smoothstep(.2,.03,c),front=max(dot(n,vD),0.);
      vec3 col=vec3(.16,.075,.1)*fxLight(n,vY)*1.3;
      float h=crack*(.62+.14*sin(uTime*17.+vP.x*3.))+front*front*.62+smoothstep(.45,.0,c)*.2;
      col=mix(col,fireRamp(h),smoothstep(.12,.42,h));
      ${FRAG_OUT}
    }`;
    this.pool = new InstPool(lumpy(1, 1, 0.17, 4), solidMat({ uTime: u.uTime }, vs, fs), N * 2, ['m0', 'm1', 'm2'], 0);
    const R = 12, H = 12, p = [], ix = [];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= R; i++) p.push(i / R, j / H, 0);
    for (let j = 0; j < H; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + R + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const fv = PATH + GLSL_NOISE + /* glsl */`
    varying vec2 vQ;varying float vS,vG,vF;
    void main(){
      float t=uTime-m0.w;if(t<0.||t>=m1.w){gl_Position=DEAD;return;}
      vec3 c=mPos(t),d=normalize(mPos(t+.02)-c),a=normalize(cross(d,vec3(0.,.2,1.))),b=cross(d,a);
      float v=position.y,an=position.x*6.28318,s=m2.x*smoothstep(0.,.12,t/m1.w),sh=mix(1.,.6,m2.z);
      float L=(4.2+m2.x*1.4)*min(1.,t*3.2)*mix(1.,.72,m2.z);
      float r=v<.2?sqrt(max(0.,1.-pow(1.-v/.2,2.))):pow(max(0.,1.-(v-.2)/.8),.8);
      vec3 q=vec3(cos(an),sin(an),0.);
      float n=vn3(vec3(q.xy*1.6,v*5.+m2.y*20.-t*13.))-.5;
      r*=1.36*sh*(1.+n*(.25+v*1.5));
      float z=v<.2?1.35*sh-v/.2*1.35*sh:-(v-.2)/.8*L;
      vec3 w=c+(a*q.x+b*q.y)*r*s+d*z*s+(a*n+b*n)*v*v*s*1.1;
      vQ=vec2(position.x,v);vS=m2.z;vG=m2.y;vF=t;
      gl_Position=biased(viewMatrix*vec4(w,1.),-.3*s);
    }`;
    const ff = GLSL_NOISE + GLSL_RAMP + /* glsl */`
    varying vec2 vQ;varying float vS,vG,vF;
    void main(){
      float a=vQ.x*6.28318,v=vQ.y;
      float n=vn3(vec3(cos(a)*2.4,sin(a)*2.4,v*6.-vF*11.+vG*30.))*.65+vn3(vec3(cos(a)*5.,sin(a)*5.,v*12.-vF*19.))*.35;
      float k=1.-v;float cut=smoothstep(.0,.14,k*1.25+.02-n*(.35+v*.75));
      float alpha=cut*(vS>.5?.95:.86),add=vS>.5?.35:.3;if(alpha<.01)discard;
      vec3 col=fireRamp(vS>.5?.62+k*.32-n*.24:.34+k*.36-n*.24);
      ${FRAG_BLEND}
    }`;
    this.flame = this.pool.follow(blendMat({ uTime: u.uTime }, fv, ff, { side: THREE.BackSide }), 42, g);
    this.b = Array.from({ length: N }, () => ({ id: null, on: false, t0: 0, dur: 1, fx: 0, fy: 0, fz: 0, x: 0, y: 0, z: 0, s: 1, slot: 0, slot2: 0, em: 0 }));
  }
  add(now, id, x, y, z, r, dur) {
    let b = null;
    for (const c of this.b) if (c.on && c.id === id) b = c;
    if (b) this.kill(b);
    for (const c of this.b) if (!c.on) { b = c; break; }
    if (!b) { b = this.b[0]; for (const c of this.b) if (c.t0 < b.t0) b = c; this.kill(b); }
    const s = Math.min(1.3, Math.max(0.5, r * 0.44)), h = Math.min(24, Math.max(9.5, 7 + dur * 4.2)), side = rnd(-1, 1);
    b.id = id; b.on = true; b.t0 = now; b.dur = Math.max(0.05, dur); b.x = x; b.y = y + s * 0.25; b.z = z; b.s = s; b.em = 0;
    b.fx = x + side * (5 + dur * 3); b.fy = y + h; b.fz = z - rnd(3, 6) - dur * 1.5;
    const D = this.pool.data, seed = Math.random();
    for (let k = 0; k < 2; k++) {
      const o = this.pool.slot(now + b.dur);
      D[o] = b.fx; D[o + 1] = b.fy; D[o + 2] = b.fz; D[o + 3] = now; D[o + 4] = b.x; D[o + 5] = b.y; D[o + 6] = b.z; D[o + 7] = b.dur; D[o + 8] = s; D[o + 9] = seed; D[o + 10] = k; D[o + 11] = 0;
      if (k) b.slot2 = o; else b.slot = o;
    }
  }
  kill(b) {
    b.on = false; b.id = null;
    for (let k = 0; k < 2; k++) { const o = k ? b.slot2 : b.slot, i = o / this.pool.stride; if (this.pool.data[o + 3] === Math.fround(b.t0)) { this.pool.data[o + 7] = 0.001; this.pool.data[o + 3] = -99; this.pool.death[i] = -1; this.pool.touch(i); } }
  }
  find(id) { for (const b of this.b) if (b.on && b.id === id) return b; return null; }
  clear(id) { for (const b of this.b) if (b.on && b.id === id) this.kill(b); }
  clearAll() { for (const b of this.b) if (b.on) this.kill(b); }
  update(now, k) {
    let live = 0;
    for (let i = 0; i < N; i++) if (this.b[i].on) live++;
    const P = this.fx.P, gap = 0.017 / Math.max(k, 0.6) * Math.max(1, live / 5);
    for (let i = 0; i < N; i++) {
      const b = this.b[i]; if (!b.on) continue;
      const t = Math.min(now - b.t0, b.dur);
      if (t - b.em > gap * 24) b.em = t - gap * 24;
      while (b.em + gap <= t) {
        b.em += gap;
        const u = b.em / b.dur, x = b.fx + (b.x - b.fx) * u, z = b.fz + (b.z - b.fz) * u, y = b.fy + (b.y - b.fy) * u * (0.52 + 0.48 * u);
        const t0 = b.t0 + b.em, j = b.s * 0.5, g = rnd(0.05, 0.1);
        P.puff.add(x + rnd(-j, j), y + rnd(-j, j) + b.s * 0.6, z + rnd(-j, j), t0, rnd(-0.5, 0.5), rnd(0.2, 1.1), rnd(-0.5, 0.5), rnd(0.45, 0.9), g * 1.5, g * 0.8, g * 1.35, rnd(0.72, 1), b.s * rnd(0.36, 0.58), b.s * rnd(0.45, 0.8), -0.6, 1.5, Math.random(), 0, 0, 0, true);
        if (Math.random() < 0.7 * k) P.glow.add(x, y, z, t0, rnd(-2.2, 2.2), rnd(-1, 2.5), rnd(-2.2, 2.2), rnd(0.4, 0.8), 2.1, 0.75, 0.12, 1, rnd(0.1, 0.17), 0.05, 7, 0.8, Math.random(), 0, 0, 1, true);
      }
      if (now >= b.t0 + b.dur) { b.on = false; b.id = null; }
    }
  }
  rebase(d) { this.pool.rebase(d); for (const b of this.b) b.t0 -= d; }
}

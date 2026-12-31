import * as THREE from 'three';
import { InstPool, GLSL_LIB, GLSL_NOISE, GLSL_RAMP, GLSL_LAVA, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, flat, lumpy } from './common.js';

export const NAMES = ['a0', 'a1', 'a2', 'a3', 'a4'];
/* a0 pos,t0 | a1 vel,life | a2 rgb,w | a3 size,sizeEnd,gravity,drag | a4 seed,floor,bounce,kind */
export const MOTION = GLSL_LIB + /* glsl */`
attribute vec4 a0,a1,a2,a3,a4;
vec3 fxPos(float t){
  float k=max(a3.w,.05),f=(1.-exp(-k*t))/k;
  vec3 p=a0.xyz+a1.xyz*f;
  if(a4.z>0.){
    float g=max(a3.z,.1),y=a0.y,v=a1.y,s=t;
    for(int i=0;i<4;i++){
      float th=(v+sqrt(max(v*v+2.*g*max(y-a4.y,0.),0.)))/g;
      if(s<th||v<.25&&i>0)break;
      v=(g*th-v)*a4.z;y=a4.y;s-=th;
    }
    p.y=max(a4.y,y+v*s-.5*g*s*s);
  }else p.y-=a3.z*(t-f)/k;
  return p;}
`;

export class Pool extends InstPool {
  constructor(geo, mat, max, order) { super(geo, mat, max, NAMES, order); }
  add(x, y, z, t0, vx, vy, vz, life, r, g, b, w, size, size1, grav, drag, seed, floor, bounce, kind, soft) {
    const o = this.slot(t0 + life, soft);
    if (o < 0) return;
    const d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t0;
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life;
    d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = w;
    d[o + 12] = size; d[o + 13] = size1; d[o + 14] = grav; d[o + 15] = drag;
    d[o + 16] = seed; d[o + 17] = floor; d[o + 18] = bounce; d[o + 19] = kind;
  }
}

export const GLOW = { SOFT: 0, STREAK: 1, STAR: 2, FLASH: 3, MIST: 4 };

function makeGlows(u, max) {
  const vs = MOTION + /* glsl */`
  varying vec2 vUv;varying vec4 vC;varying vec3 vK;
  void main(){
    float t=uTime-a0.w,life=a1.w;
    if(t<0.||t>=life){gl_Position=DEAD;return;}
    float u=t/life,kd=a4.w;
    vec3 p=fxPos(t);vec4 vp=viewMatrix*vec4(p,1.);
    float s=mix(a3.x,a3.y,1.-(1.-u)*(1.-u));
    vec2 q=position.xy;vUv=q;vK=vec3(kd,u,a4.x);
    float al=a2.w;
    if(kd<.5){al*=smoothstep(0.,.08,u)*(1.-u)*(1.-u);}
    else if(kd<1.5){
      vec3 vv=(vp.xyz-(viewMatrix*vec4(fxPos(t-.03),1.)).xyz)/.03;
      float sp=length(vv.xy);vec2 ax=sp>.01?vv.xy/sp:vec2(0.,1.);
      s*=1.-u*u*.8;
      q=ax*q.y*(s+sp*.03)+vec2(ax.y,-ax.x)*q.x*s*.85;s=1.;al*=1.-u*u*u;
    }else if(kd<2.5){
      float g=a4.x*6.28+t*1.4,c=cos(g),n=sin(g);q=mat2(c,n,-n,c)*q;
      al*=smoothstep(0.,.12,u)*(1.-u*u)*(.65+.35*sin(t*23.+a4.x*40.));
      s*=smoothstep(0.,.15,u);
    }else if(kd<3.5){al*=1.-u*u;}
    else{al*=smoothstep(0.,.18,u)*(1.-u);}
    vp.xy+=q*s;vC=vec4(a2.rgb,al);
    gl_Position=biased(vp,kd<1.5&&kd>.5?.25:max(.35,s*.55));
  }`;
  const fs = GLSL_NOISE + /* glsl */`
  varying vec2 vUv;varying vec4 vC;varying vec3 vK;
  void main(){
    float r=length(vUv),alpha=0.,add=1.;vec3 col=vC.rgb;
    if(vK.x<.5){float g=max(0.,1.-r);alpha=g*g;col+=vC.rgb*smoothstep(.32,.05,r)*.8;}
    else if(vK.x<1.5){float w=abs(vUv.x)/max(.05,.5+.5*vUv.y);
      float g=smoothstep(1.,.35,w)*smoothstep(1.,.8,vUv.y)*smoothstep(-1.,-.2,vUv.y);alpha=g;add=.72;col=mix(col,vec3(1.9,1.7,1.25),smoothstep(.45,.0,w)*.6);}
    else if(vK.x<2.5){vec2 q=abs(vUv);float d=pow(q.x,.52)+pow(q.y,.52);alpha=smoothstep(1.,.62,d)+.35*max(0.,1.-r*2.4);alpha=min(alpha,1.);col=mix(col,vec3(1.7),smoothstep(.75,.35,d)*.8);add=.85;}
    else if(vK.x<3.5){
      float a=atan(vUv.y,vUv.x),n=11.,c=floor(a/6.2832*n+vK.z*n),f=fract(a/6.2832*n+vK.z*n);
      float len=.5+.5*h11(c+floor(vK.z*90.));float e=mix(.42,len,pow(1.-abs(f*2.-1.),1.6));
      float x=vK.y;e*=1.-x*.25;float in0=x*x*.95;
      alpha=smoothstep(e,e-.08,r)*smoothstep(in0-.1,in0+.12,r+.08);
      col=mix(vec3(2.4,2.2,1.7),col,smoothstep(.12,e,r+x*.35));add=.45;
      float halo=max(0.,1.-r);col=mix(vC.rgb,col,alpha);float h=halo*halo*.5*(1.-x);add=mix(1.,add,alpha);alpha=max(alpha,h);
    }else{float n=vn3(vec3(vUv*2.3+vK.z*9.,vK.y*1.5));alpha=smoothstep(1.,.2,r+n*.5-.12)*.8;add=.1;}
    alpha*=vC.a;if(alpha<.004)discard;
    ${FRAG_BLEND}
  }`;
  return new Pool(new THREE.PlaneGeometry(2, 2).deleteAttribute('normal').deleteAttribute('uv'), blendMat({ uTime: u.uTime }, vs, fs), max, 32);
}

/* puffs: chunky low-poly fire/smoke balls. a2.rgb = smoke colour, a2.w = heat, a4.w = self light */
function makePuffs(u, max) {
  const vs = MOTION + /* glsl */`
  varying vec3 vN;varying vec4 vS;varying float vH,vY,vL;
  void main(){
    float t=uTime-a0.w,life=a1.w;
    if(t<0.||t>=life){gl_Position=DEAD;return;}
    float u=t/life;
    vec3 ax=seedAxis(a4.x);float an=a4.x*40.+t*(fract(a4.x*9.7)-.5)*2.6;
    float pop=1.-exp(-t*13.);
    float s=mix(a3.x,a3.y,1.-(1.-u)*(1.-u))*pop*(1.-smoothstep(.5,1.,u)*.995);
    vec3 n=rotAx(normal,ax,an),q=rotAx(position,ax,an);
    q*=1.+.13*sin(dot(position,vec3(5.,4.,6.))+t*3.+a4.x*50.);
    vec3 w=fxPos(t)+q*s;
    float fl=sin(dot(normal,vec3(9.1,7.7,8.3))+a4.x*77.);
    vH=a2.w*(1.-u*1.55)+(fl*.045-n.y*.13)*step(.01,a2.w);
    vS=vec4(a2.rgb,u);vN=n;vY=w.y;vL=a4.w+fl*.05;
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
  const fs = GLSL_RAMP + GLSL_SHADE + /* glsl */`
  varying vec3 vN;varying vec4 vS;varying float vH,vY,vL;
  void main(){
    vec3 n=normalize(vN);
    vec3 col=vS.rgb*(fxLight(n,vY)+vL);
    float k=smoothstep(.04,.34,vH);
    vec3 f=fireRamp(vH+dot(n,vec3(-.25,.1,.5))*.12);
    col=mix(col,f,k);
    ${FRAG_OUT}
  }`;
  return new Pool(lumpy(1, 1, 0.09, 2), solidMat({ uTime: u.uTime }, vs, fs), max, 0);
}

export function gemGeometry() {
  const v = [], ring = (r, y, o) => Array.from({ length: 6 }, (_, i) => { const a = (i + o) / 6 * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const t = ring(0.56, 0.55, 0), g = ring(1, 0.12, 0), b = [0, -0.95, 0];
  const tri = (a, c, d) => v.push(...a, ...c, ...d);
  for (let i = 1; i < 5; i++) tri(t[0], t[i + 1], t[i]);
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(t[i], t[j], g[i]); tri(t[j], g[j], g[i]); tri(g[i], g[j], b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals(); return geo;
}

/* solids: gem, blob (rock / lava drop), coin, confetti, spike */
function makeSolid(u, kind, geo, max) {
  const vs = `#define ${kind}\n` + MOTION + /* glsl */`
  varying vec3 vN,vW,vC;varying vec3 vX;
  void main(){
    float t=uTime-a0.w,life=a1.w;
    if(t<0.||t>=life){gl_Position=DEAD;return;}
    float u=t/life;vec3 w,n;vX=vec3(0.);
    #ifdef SPIKE
      float g=t<.16?t/.16:1.+.22*exp(-(t-.16)*9.)*cos((t-.16)*22.);
      g*=1.-smoothstep(.78,1.,u);
      vec3 q=position*vec3(a3.y,a3.x*g,a3.y);
      vec3 ax=normalize(vec3(a1.z,0.,-a1.x)+1e-4);float an=length(a1.xz);
      float y0=a4.x*6.28,c=cos(y0),s=sin(y0);mat2 m=mat2(c,s,-s,c);
      q.xz=m*q.xz;n=normal;n.xz=m*n.xz;
      q=rotAx(q,ax,an);n=rotAx(n,ax,an);w=a0.xyz+q;vX=vec3(position.y,0.,0.);
    #else
      vec3 ax=seedAxis(a4.x);
      float an=a4.x*50.+a4.w*t;
      if(a4.z>0.)an=a4.x*50.+a4.w*(1.-exp(-t*1.6))/1.6;
      vec3 q=position,p=fxPos(t);float s=a3.x*(1.-smoothstep(.8,1.,u));
      #ifdef BLOB
        n=rotAx(normal,ax,an);q=rotAx(q,ax,an)*s;
        if(a2.w>.5){vec3 v=(p-fxPos(t-.03))/.03;float l=length(v);if(l>.1){v/=l;float d=dot(q,v);q+=v*d*min(l*.09,1.1)-(q-v*d)*min(l*.02,.3);}}
        vX=vec3(a2.w*(1.-u*.55)+.22*sin(dot(normal,vec3(7.,9.,5.))+a4.x*60.),step(.5,a2.w),a2.w);
      #elif defined(CONFETTI)
        q.y*=.62;q=rotAx(q*s,ax,an);n=rotAx(normal,ax,an);
        p+=vec3(sin(t*2.3+a4.x*30.),0.,cos(t*1.9+a4.x*50.))*.5*min(t,1.);
      #else
        q=rotAx(q,ax,an)*s*min(1.,t*18.+.35);n=rotAx(normal,ax,an);
        vX.x=pow(max(0.,sin(t*(5.+fract(a4.x*13.)*6.)+a4.x*90.+dot(normal,vec3(4.,7.,3.)))),24.);
      #endif
      w=p+q;
    #endif
    vN=n;vW=w;vC=a2.rgb;
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`;
  const fs = `#define ${kind}\n` + GLSL_LAVA + GLSL_SHADE + /* glsl */`
  varying vec3 vN,vW,vC;varying vec3 vX;
  void main(){
    vec3 n=normalize(vN),v=normalize(cameraPosition-vW),col;
    #ifdef CONFETTI
      if(!gl_FrontFacing)n=-n;
      float s=pow(max(dot(reflect(-v,n),normalize(vec3(-.4,.8,.45))),0.),12.);
      col=vC*(.62+.5*max(dot(n,normalize(vec3(-.4,.8,.45))),0.))+s*.7;
    #elif defined(BLOB)
      vec3 rock=vC*fxLight(n,vW.y);
      if(vX.y>.5)col=lavaRamp(vX.x*.8+max(n.y,0.)*.12);
      else col=rock+lavaRamp(.55)*smoothstep(.62,1.1,vX.x+.55)*vX.z;
    #elif defined(SPIKE)
      float f=pow(1.-abs(dot(n,v)),2.);
      col=mix(vC*.5,vC,vX.x)*fxLight(n,3.+vW.y)*1.1+vC*(.22+.35*vX.x)+f*vec3(.12,.5,.8);
      col+=pow(max(dot(reflect(-v,n),normalize(vec3(-.42,.78,.46))),0.),18.)*.8;
    #elif defined(COIN)
      col=gemShade(vC,n,v,vW.y,vX.x*.9)+vC*.12;
    #else
      col=gemShade(vC,n,v,vW.y,vX.x*1.1);
    #endif
    ${FRAG_OUT}
  }`;
  return new Pool(geo, solidMat({ uTime: u.uTime, uLv: u.uLv }, vs, fs, kind === 'CONFETTI' ? { side: THREE.DoubleSide } : {}), max, 0);
}

function coinGeometry() {
  const n = 10, v = [], P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, h = 0.17, hi = 0.09;
    for (const s of [1, -1]) {
      const A = P(a, 1, h * s), B = P(b, 1, h * s), C = P(a, 0.74, h * s), D = P(b, 0.74, h * s), E = P(a, 0.68, hi * s), F = P(b, 0.68, hi * s), O = [0, hi * s, 0];
      const q = (x, y, z) => (s > 0 ? tri(x, z, y) : tri(x, y, z));
      q(C, A, B); q(C, B, D); q(E, C, D); q(E, D, F); q(O, E, F);
    }
    const A = P(a, 1, h), B = P(b, 1, h), C = P(a, 1, -h), D = P(b, 1, -h);
    tri(A, B, C); tri(B, D, C);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
function spikeGeometry() {
  const v = [], n = 5, tri = (a, b, c) => v.push(...a, ...b, ...c);
  const ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const a = ring(0.72, -0.15), b = ring(1, 0.62), t = [0.12, 1, 0.05];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(a[i], b[i], b[j]); tri(a[i], b[j], a[j]); tri(b[i], t, b[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

export function createParticles(u, tier) {
  const quad = new THREE.PlaneGeometry(1.6, 1.6); quad.deleteAttribute('uv');
  return {
    glow: makeGlows(u, tier.glow),
    puff: makePuffs(u, tier.puff),
    gem: makeSolid(u, 'GEM', gemGeometry(), tier.gem),
    blob: makeSolid(u, 'BLOB', lumpy(1, 0, 0.16, 5), tier.blob),
    coin: makeSolid(u, 'COIN', coinGeometry(), tier.coin),
    confetti: makeSolid(u, 'CONFETTI', flat(quad), tier.confetti),
    spike: makeSolid(u, 'SPIKE', spikeGeometry(), tier.spike),
  };
}

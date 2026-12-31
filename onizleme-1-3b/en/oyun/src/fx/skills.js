import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { InstPool, GLSL_LIB, GLSL_NOISE, GLSL_LAVA, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, clamp01, flat, rnd } from './common.js';

const tube = (R, H) => {
  const p = [], ix = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= R; i++) p.push(i / R, j / H, 0);
  for (let j = 0; j < H; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + R + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
};

/* Geyser column: g0 pos,t0 | g1 dur,height,radius,seed */
export class Geysers {
  constructor(u, fx) {
    this.fx = fx;
    const vs = GLSL_LIB + GLSL_NOISE + /* glsl */`
    attribute vec4 g0,g1;varying vec3 vP;varying vec3 vW;varying float vK;
    void main(){
      float t=uTime-g0.w;if(t<0.||t>=g1.x){gl_Position=DEAD;return;}
      float v=position.y,an=position.x*6.28318,out0=g1.x-t;
      float up=1.-exp(-t*9.)*cos(t*13.);float dn=smoothstep(0.,.38,out0);
      float H=g1.y*up*mix(.25,1.,dn)*(1.+.07*sin(t*15.+g1.w*9.));
      float th=g1.z*mix(.12,1.,smoothstep(0.,.3,out0))*min(1.,t*9.);
      float prof=.62+1.15*pow(1.-v,5.)+.5*smoothstep(.62,.88,v);
      prof*=sqrt(max(0.,1.-pow(max(0.,(v-.86)/.14),2.)));
      float n=vn3(vec3(cos(an)*1.5,sin(an)*1.5,v*5.-t*8.+g1.w*9.))-.5;
      float r=th*prof*(1.+n*.75);
      vP=vec3(cos(an),v*g1.y*.5-t*5.4,sin(an));vK=v;
      vec3 w=g0.xyz+vec3(cos(an)*r+sin(v*4.+t*7.)*.12*v,v*H,sin(an)*r+cos(v*3.+t*6.)*.12*v);
      vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`;
    const fs = GLSL_NOISE + GLSL_LAVA + /* glsl */`
    varying vec3 vP;varying vec3 vW;varying float vK;
    void main(){
      vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));
      float a=vn3(vec3(vP.xz*2.1,vP.y*.9)),b=vn3(vec3(vP.xz*4.3,vP.y*1.9+4.));
      float x=a*.65+b*.35;
      float facing=abs(dot(n,normalize(cameraPosition-vW)));
      float h=.3+smoothstep(.36,.66,x)*.44+facing*facing*.1+max(n.y,0.)*.1-smoothstep(.43,.3,x)*.2;
      vec3 col=lavaRamp(h);
      ${FRAG_OUT}
    }`;
    this.pool = new InstPool(tube(12, 18), solidMat({ uTime: u.uTime, uLv: u.uLv }, vs, fs, { side: THREE.DoubleSide }), 8, ['g0', 'g1'], 0);
    this.list = Array.from({ length: 8 }, () => ({ on: false, t0: 0, dur: 1, x: 0, y: 0, z: 0, h: 7, em: 0 }));
  }
  add(now, x, y, z, dur) {
    let g = this.list[0]; for (const c of this.list) { if (!c.on) { g = c; break; } if (c.t0 < g.t0) g = c; }
    g.on = true; g.t0 = now; g.dur = Math.max(0.5, dur); g.x = x; g.y = y; g.z = z; g.h = rnd(6.4, 7.6); g.em = 0;
    const o = this.pool.slot(now + g.dur), d = this.pool.data;
    d[o] = x; d[o + 1] = y - 0.35; d[o + 2] = z; d[o + 3] = now; d[o + 4] = g.dur; d[o + 5] = g.h; d[o + 6] = 0.95; d[o + 7] = Math.random();
  }
  update(now, k) {
    const P = this.fx.P, L = this.fx.L, gap = 0.03 / k;
    for (let i = 0; i < 8; i++) {
      const g = this.list[i]; if (!g.on) continue;
      const t = Math.min(now - g.t0, g.dur - 0.25);
      if (t - g.em > gap * 20) g.em = t - gap * 20;
      while (g.em + gap <= t) {
        g.em += gap; const t0 = g.t0 + g.em;
        const a = rnd(0, 6.283), s = rnd(1.2, 4.2), y = g.y + g.h * Math.min(1, g.em * 6) * rnd(0.82, 0.98);
        P.blob.add(g.x + Math.cos(a) * 0.5, y, g.z + Math.sin(a) * 0.5, t0, Math.cos(a) * s, rnd(1.5, 5.5), Math.sin(a) * s, rnd(0.9, 1.5), 0.3, 0.1, 0.1, rnd(0.7, 0.98), rnd(0.13, 0.3), 0, 15, 0.1, Math.random(), 0, 0, rnd(-7, 7), true);
        if (Math.random() < 0.5) { const q = rnd(0, 6.283), r = rnd(0.6, 1.3); P.puff.add(g.x + Math.cos(q) * r, g.y + 0.1, g.z + Math.sin(q) * r, t0, Math.cos(q) * 1.6, rnd(0.6, 2), Math.sin(q) * 1.6, rnd(0.5, 0.9), 0.17, 0.085, 0.12, rnd(0.55, 0.95) * this.fx.fire, rnd(0.25, 0.4), rnd(0.5, 0.8), -1, 1.6, Math.random(), 0, 0, 0, true); }
        if (Math.random() < 0.6) P.glow.add(g.x, y, g.z, t0, rnd(-4, 4), rnd(2, 7), rnd(-4, 4), rnd(0.5, 1), L[3].x * 1.1, L[3].y * 1.1, L[3].z * 1.1, 1, rnd(0.1, 0.17), 0.05, 9, 0.5, Math.random(), 0, 0, 1, true);
      }
      if (now >= g.t0 + g.dur) g.on = false;
    }
  }
  rebase(d) { this.pool.rebase(d); for (const g of this.list) g.t0 -= d; }
}

const one = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; return m; };

/* Vein beam and magnet funnel: single meshes driven by uniforms. */
export function veinBeam(u, add = '.7', gain = '1.') {
  const uni = { uTime: u.uTime, uPos: { value: new THREE.Vector4() }, uCol: { value: new THREE.Vector4() } };
  const vs = GLSL_LIB + /* glsl */`
  uniform vec4 uPos,uCol;varying vec2 vQ;varying float vE;
  void main(){
    float v=position.y,an=position.x*6.28318,H=9.5*(.25+.75*uCol.w);
    float r=uPos.w*(.46+.5*v)*(.9+.1*sin(uTime*3.))*uCol.w;
    vec3 n=vec3(cos(an),0.,sin(an)),w=uPos.xyz+vec3(n.x*r,v*H,n.z*r);
    vec3 e=normalize(cameraPosition-w);e.y=0.;vE=abs(dot(n,normalize(e)));
    vQ=vec2(position.x,v);gl_Position=biased(viewMatrix*vec4(w,1.),.6);
  }`;
  const fs = /* glsl */`
  uniform float uTime;uniform vec4 uCol;varying vec2 vQ;varying float vE;
  void main(){
    float v=vQ.y,a=vQ.x*6.28318;
    float ray=.55+.45*sin(a*5.+uTime*.9)*sin(a*3.-uTime*.6);
    float band=smoothstep(.7,1.,sin((v*3.2-uTime*.9)*6.2832)*.5+.5);
    float alpha=pow(vE,1.7)*pow(1.-v,1.3)*(.42+.42*ray+.3*band*(1.-v))*uCol.w;
    alpha*=.72+.28*sin(uTime*4.2);alpha*=.55+.45*smoothstep(0.,.16,v);
    float add=${add};alpha=min(.9,alpha*${gain});vec3 col=mix(uCol.rgb*1.3,vec3(1.5),.35*band*(1.-v)*pow(vE,4.));if(alpha<.004)discard;
    ${FRAG_BLEND}
  }`;
  const m = one(tube(28, 5), blendMat(uni, vs, fs, { side: THREE.DoubleSide }), 26);
  m.userData.uni = uni; return m;
}
export function magnetField(u) {
  const uni = { uTime: u.uTime, uPos: { value: new THREE.Vector4() }, uTop: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const vs = GLSL_LIB + /* glsl */`
  uniform vec4 uPos,uTop;varying vec2 vQ;varying float vE;varying vec3 vW;
  void main(){
    float v=position.y,an=position.x*6.28318,o=uTop.w;
    float H=max(uTop.x-uPos.y,1.);
    float r=mix(uPos.w,uTop.z,pow(v,.55))*(.6+.4*o)+.12*sin(an*3.+uTime*5.+v*9.)*(1.-v);
    vec3 n=vec3(cos(an),0.,sin(an)),w=vec3(uPos.x+n.x*r,uPos.y+v*H,uPos.z+n.z*r);
    vec3 e=cameraPosition-w;e.y=0.;vE=abs(dot(n,normalize(e)));vW=vec3(r,v*H,0.);
    vQ=vec2(position.x,v);gl_Position=biased(viewMatrix*vec4(w,1.),.9);
  }`;
  const fs = GLSL_NOISE + /* glsl */`
  uniform float uTime;uniform vec4 uTop;varying vec2 vQ;varying float vE;varying vec3 vW;
  void main(){
    float v=vQ.y,a=vQ.x*6.28318,s=pow(v,.7)*4.2-uTime*2.1,f=fract(s);
    float id=mod(floor(s),2.);
    float ring=smoothstep(.0,.05,f)*smoothstep(.34,.24,f);
    vec3 A=vec3(.12,.85,1.75),B=vec3(1.35,.18,1.6);
    float z=vn3(vec3(v*7.,floor(uTime*18.),1.))-.5;z+=.5*(vn3(vec3(v*17.,floor(uTime*18.),5.))-.5);
    float c=floor(uTime*9.);float ln=0.;
    for(int i=0;i<3;i++){float g=h11(c+float(i)*17.3)*6.28318;float d=abs(mod(a-g-z*1.5+3.14159,6.28318)-3.14159)*vW.x;ln=max(ln,smoothstep(.13,.02,d));}
    float fade=smoothstep(0.,.1,v)*smoothstep(1.,.86,v)*.65+.35;
    vec3 col=mix(A,B,id);col=mix(col,vec3(1.7,1.9,2.1),max(ln,smoothstep(.12,.17,f)*smoothstep(.22,.17,f)*.75));
    float alpha=max(ring*(.5+.3*vE),max(ln*.95,.09+.1*(1.-vE)))*fade*uTop.w;
    float add=ln>.3?.6:mix(.75,.3,ring);if(alpha<.004)discard;
    ${FRAG_BLEND}
  }`;
  const m = one(tube(40, 14), blendMat(uni, vs, fs, { side: THREE.DoubleSide }), 27);
  m.userData.uni = uni; return m;
}

export class Dynamite {
  constructor(u, fx) {
    this.fx = fx;
    const parts = [], paint = (g, c, m) => {
      g = flat(g); if (m) g.applyMatrix4(m);
      const k = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
      g.setAttribute('tint', new THREE.BufferAttribute(a, 3)); parts.push(g);
    };
    const M = (x, y, z, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2, r = i < 6 ? 0.46 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r;
      paint(new THREE.CylinderGeometry(0.235, 0.235, 1.5, 9), '#ff2a2a', M(x, 0, z));
      for (const s of [-1, 1]) paint(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 9), '#ffdca8', M(x, s * 0.78, z));
    }
    for (const y of [-0.4, 0.4]) paint(new THREE.CylinderGeometry(0.735, 0.735, 0.22, 12, 1), '#2a1830', M(0, y, 0));
    paint(new THREE.BoxGeometry(0.62, 0.5, 0.2), '#ffd23a', M(0, 0, 0.72));
    paint(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 5), '#fff0c8', M(0, 0.98, 0));
    paint(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 5), '#fff0c8', M(0.1, 1.27, 0, 0, -0.7));
    const vs = GLSL_LIB + `attribute vec3 tint;varying vec3 vN,vC,vW;void main(){vN=mat3(modelMatrix)*normal;vC=tint;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=biased(viewMatrix*w,.6);}`;
    const fs = GLSL_SHADE + `uniform float uFlash;varying vec3 vN,vC,vW;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);vec3 col=gemShade(vC,n,v,vW.y+1.,0.);col=mix(col,vec3(2.,1.1,.4),uFlash*.62);${FRAG_OUT}}`;
    this.uni = { uTime: u.uTime, uFlash: { value: 0 } };
    this.mesh = one(mergeGeometries(parts), solidMat(this.uni, vs, fs), 0);
    this.on = false; this.t0 = 0; this.dur = 1; this.x = this.y = this.z = 0; this.em = 0; this.warm = 3; this.a = 0;
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.tip = new THREE.Vector3();
  }
  drop(now, x, y, z, dur) { this.on = true; this.t0 = now; this.dur = Math.max(0.1, dur); this.x = x; this.y = y; this.z = z; this.em = 0; this.a = rnd(-0.5, 0.5); }
  update(now, k) {
    if (this.warm > 0) this.warm--;
    if (!this.on) { this.mesh.visible = this.warm > 0; return; }
    const t = now - this.t0, D = this.dur, fall = Math.min(0.42, D * 0.45), P = this.fx.P;
    if (t >= D) { this.on = false; this.mesh.visible = false; this.fx.dynamiteBoom(this.x, this.y, this.z); return; }
    this.mesh.visible = true;
    const u = clamp01(t / fall), b = clamp01((t - fall) / Math.max(0.05, Math.min(0.32, D - fall))), left = clamp01(1 - t / D);
    const h = u < 1 ? 8 * (1 - u * u) : Math.sin(b * Math.PI) * 0.75;
    const rest = 1.12, spin = (1 - u) * 5.5 + (u >= 1 ? (1 - b) * 0.5 : 0.5);
    this.e.set(0.35 + spin, this.a, rest + spin * 0.4); this.q.setFromEuler(this.e);
    const beat = Math.pow(Math.max(0, Math.sin((1 - left) * (1 - left) * 34)), 2), sc = 1.12 * (1 + beat * 0.13 + (left < 0.14 ? (0.14 - left) * 2.4 : 0)) * Math.min(1, t * 14 + 0.3);
    this.uni.uFlash.value = t > fall ? beat * (0.5 + 0.5 * (1 - left)) : 0;
    this.v.set(this.x, this.y + 0.75 + h, this.z); this.s.set(sc, sc * (u >= 1 && b < 0.3 ? 0.86 : 1), sc);
    this.mesh.matrix.compose(this.v, this.q, this.s); this.mesh.matrixWorld.copy(this.mesh.matrix);
    this.tip.set(0.22, 1.4 - 0.35 * (1 - left), 0).applyMatrix4(this.mesh.matrix);
    const gap = 0.012 / k; if (t - this.em > gap * 12) this.em = t - gap * 12;
    while (this.em + gap <= t) {
      this.em += gap; const T = this.tip;
      P.glow.add(T.x, T.y, T.z, now, rnd(-3.5, 3.5), rnd(0.5, 6), rnd(-3.5, 3.5), rnd(0.2, 0.45), 2.2, 1.35, 0.4, 1, rnd(0.09, 0.15), 0.03, 9, 1, Math.random(), 0, 0, 1);
      if (Math.random() < 0.16) P.puff.add(T.x, T.y, T.z, now, rnd(-0.3, 0.3), rnd(0.8, 1.6), rnd(-0.3, 0.3), 0.6, 0.45, 0.4, 0.5, 0, 0.12, 0.34, -1, 1, Math.random(), 0, 0, 0.05, true);
      if (Math.random() < 0.3) P.glow.add(T.x, T.y, T.z, now, 0, 0, 0, 0.09, 2.4, 1.7, 0.7, 1, rnd(0.5, 0.8), 0.3, 0, 0, Math.random(), 0, 0, 2);
    }
  }
}

/* Endless GPU loops: embers, ash, heat motes, vein sparks, magnet sparks. One draw call. */
const VS = 40, MS = 44;
export class Loops {
  constructor(u, maxAmbient) {
    this.max = maxAmbient;
    const n = VS + MS + maxAmbient, A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      A[o] = Math.random(); A[o + 1] = Math.random(); A[o + 2] = Math.random(); A[o + 3] = Math.random();
      let kind = i < VS ? 3 : i < VS + MS ? 4 : 0;
      if (!kind) { const q = (i - VS - MS) % 10; kind = q === 3 || q === 7 ? 1 : q === 9 ? 2 : 0; }
      B[o] = kind; B[o + 1] = kind === 2 ? rnd(0.9, 2) : kind === 1 ? rnd(0.06, 0.12) : rnd(0.055, 0.13); B[o + 2] = Math.round(kind === 1 ? rnd(11, 20) : kind === 2 ? rnd(26, 44) : rnd(18, 48)); B[o + 3] = Math.random();
    }
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
    g.index = q.index; g.setAttribute('position', q.attributes.position);
    g.setAttribute('l0', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('l1', new THREE.InstancedBufferAttribute(B, 4));
    g.instanceCount = n; this.geo = g;
    this.uni = { uTime: u.uTime, uAmb: u.uAmb, uAnger: u.uAnger, uLv: u.uLv, uVPos: { value: null }, uVCol: { value: null }, uMPos: { value: null }, uMTop: { value: null } };
    const vs = GLSL_LIB + /* glsl */`
    uniform float uAmb,uAnger;uniform vec3 uLv[5];uniform vec4 uVPos,uVCol,uMPos,uMTop;attribute vec4 l0,l1;varying vec2 vQ;varying vec4 vC;varying float vK;
    void main(){
      float k=l1.x,s=l1.y,al=1.,rot=0.;vec3 p,c;vec2 q=position.xy;
      if(k<2.5){
        float f=fract(l0.w+uAmb*l1.z/240.);
        if(k<.5){
          if(l1.w>.42+uAnger*.6){gl_Position=DEAD;return;}
          p=vec3(-15.+31.*l0.x,.1+f*(6.+9.*l0.y),-13.+23.*l0.z);
          float w=6.28318/240.;
          p.x+=sin(uAmb*w*(floor(l1.w*30.)+14.)+l0.y*20.)*(.4+f)+f*1.4;p.z+=cos(uAmb*w*(floor(l0.x*28.)+12.)+l0.y*30.)*.7*f;
          al=smoothstep(0.,.05,f)*(1.-f*f)*(.65+.35*sin(uAmb*w*(floor(l0.z*160.)+180.)+l0.x*50.));
          c=mix(uLv[3]*1.05+.06,uLv[2]*1.1,smoothstep(.1,.8,f));s*=1.-.5*f;s*=1.+uAnger*.5;
        }else if(k<1.5){
          p=vec3(-16.+32.*l0.x,13.-f*13.5,-12.+24.*l0.z);
          float w=6.28318/240.;p.x+=sin(uAmb*w*(floor(l1.w*20.)+16.)+l0.y*20.)*1.1;
          rot=uAmb*w*(floor(l1.w*50.)+20.);q.y*=.45+.4*sin(uAmb*w*(floor(l0.y*60.)+40.));
          al=smoothstep(0.,.1,f)*smoothstep(1.,.9,f)*(.45+.4*uAnger);c=vec3(.34,.24,.32)+uLv[2]*.35*smoothstep(.6,1.,f);
        }else{
          float a=l0.x*6.28318,r=6.+3.4*l0.y;
          p=vec3(-.6+cos(a)*r*1.05,.35+f*2.8,.5+sin(a)*r*.82);
          al=sin(f*3.14159);al*=al*(.075+.1*uAnger);c=mix(uLv[2],uLv[3],.3);s*=.7+f*.9;
        }
      }else if(k<3.5){
        al=uVCol.w;if(al<.01){gl_Position=DEAD;return;}
        float f=fract(l0.w+uTime*(.32+.3*floor(l1.w*4.)*.25)),str=floor(l0.x*3.);
        float a=str*2.0944+f*7.5+uTime*1.1+l0.y*.55,r=uVPos.w*(1.02-.62*f)*(.92+.16*l0.z);
        p=uVPos.xyz+vec3(cos(a)*r,.2+f*(4.2+l0.z*2.2),sin(a)*r);
        al*=smoothstep(0.,.1,f)*(1.-f*f);c=mix(uVCol.rgb*1.6,vec3(1.9,1.75,1.3),step(.6,l1.w)*.7);s*=3.1*(1.-.55*f);rot=uTime*2.+l0.x*9.;
      }else{
        al=uMTop.w;if(al<.01){gl_Position=DEAD;return;}
        float f=fract(l0.w+uTime*(.75+.5*floor(l1.w*4.)*.25)),e=f*f;
        float a=l0.x*6.28318+f*4.,r=mix(uMPos.w*(.5+.6*sqrt(l0.y)),uMTop.z*.6,pow(f,.6));
        p=vec3(uMPos.x+cos(a)*r,mix(uMPos.y+.2,uMTop.x,mix(f,e,.5)),uMPos.z+sin(a)*r);
        al*=smoothstep(0.,.12,f)*smoothstep(1.,.9,f);c=l1.w>.5?vec3(.35,1.35,2.):vec3(1.8,.45,1.9);s*=1.9;rot=uTime*4.+l0.y*9.;
      }
      float cs=cos(rot),sn=sin(rot);q=mat2(cs,sn,-sn,cs)*q;
      vec4 vp=viewMatrix*vec4(p,1.);vp.xy+=q*s;vQ=position.xy;vC=vec4(c,al);vK=k;
      gl_Position=biased(vp,k>2.5?.8:.05);
    }`;
    const fs = /* glsl */`
    varying vec2 vQ;varying vec4 vC;varying float vK;
    void main(){
      float r=length(vQ),alpha,add=1.;vec3 col=vC.rgb;
      if(vK<.5){float g=max(0.,1.-r);alpha=g*g*.55+smoothstep(.42,.3,r)*.75;add=.8;}
      else if(vK<1.5){alpha=smoothstep(1.,.86,abs(vQ.x)+abs(vQ.y));add=0.;}
      else if(vK<2.5){float g=max(0.,1.-r);alpha=g*g;}
      else{vec2 q=abs(vQ);float d=pow(q.x,.55)+pow(q.y,.55);alpha=smoothstep(1.,.6,d)+.3*max(0.,1.-r*2.);col=mix(col,vec3(1.8),smoothstep(.7,.3,d)*.6);add=.8;}
      alpha=min(alpha,1.)*vC.a;if(alpha<.004)discard;
      ${FRAG_BLEND}
    }`;
    this.mesh = one(g, blendMat(this.uni, vs, fs), 30);
  }
  setCount(n) { this.geo.instanceCount = VS + MS + Math.min(n, this.max); }
}

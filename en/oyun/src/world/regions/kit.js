import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Build, rng, lerp, fb, ss, clamp } from '../util.js';
import { propMaterial, U } from '../lit.js';
import { ST, ALL, rim } from './stage.js';

// ---------- scenery: one merged mesh per place; everything that moves is moved in the vertex shader ----------
// A spec's id: tint slot 0..3 (uTA uTB uTC) + 4 * mode; modes: 0 plain, 1 slow pulse, 2 fire flicker, 3 beats with the heart, 4 gem, 5 blinking lamp
export const id = (tint = 0, mode = 0) => tint + mode * 4;
export const PULSE = 1, FIRE = 2, BEAT = 3, GEM = 4, LAMP = 5;
// kinds of movement: see the vertex shader below
export const SPIN = 1, SWAY = 2, FLOAT = 3, GO = 4, SLIDE = 5, JELLY = 6, FLY = 7, SWIM = 8, SHOT = 9, WALK = 10, BLINK = 11, THROB = 12, FLAG = 13;
const V = new T.Vector3(), Q = new T.Quaternion(), P0 = new T.Vector3(), S0 = new T.Vector3();

export function sceneryMaterial() {
  return propMaterial({
    key: 'place', gain: .9, fog: .85, uniforms: ST,
    vp: 'attribute vec4 aPiv,aAni;uniform float uTime,uGrow,uBeat;uniform vec3 uHero;varying float vTw;vec3 turn(vec3 p,vec3 a,float g){float c=cos(g),s=sin(g);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}',
    vm: `float kd=floor(aPiv.w),ph=fract(aPiv.w),hero=step(19.5,kd);kd-=hero*20.;vec3 q=transformed-aPiv.xyz,mv=vec3(0.);vTw=ph;float T=uTime,gone=1.;
if(kd<.5){}
else if(kd<1.5){float sp=length(aAni.xyz);float g=aAni.w>0.?aAni.w*sin(T*sp+ph*6.2832):T*sp+ph*6.2832;q=turn(q,aAni.xyz/sp,g);}
else if(kd<2.5){float h=max(q.y,0.)*aAni.z;float g=sin(T*aAni.y+ph*6.2832+q.y*.35)*aAni.x*h*h;q.x+=g;q.z+=g*.4*sin(ph*40.);}
else if(kd<3.5){float g=T*aAni.z+ph*6.2832,c=cos(g),s=sin(g);q.xz=mat2(c,-s,s,c)*q.xz;q=turn(q,vec3(1.,0.,0.),sin(T*aAni.y*.7+ph*9.)*aAni.w);mv.y=sin(T*aAni.y+ph*6.2832)*aAni.x;}
else if(kd<4.5){float f=fract(T*aAni.w+ph);mv=aAni.xyz*(f-.5);gone=smoothstep(0.,.05,f)*smoothstep(1.,.95,f);mv.y+=sin(T*.9+ph*30.)*.12;}
else if(kd<5.5){float f=.5+.5*sin(T*aAni.w+ph*6.2832);mv=aAni.xyz*f*f*(3.-2.*f);}
else if(kd<6.5){float f=T*aAni.y+ph*6.2832,k=sin(f);q.xz*=1.+k*aAni.z*smoothstep(-1.6,.6,q.y);float d=max(-q.y,0.);q.x+=sin(f*.7+d*1.3)*d*.13;q.z+=cos(f*.6+d*1.1)*d*.13;mv=vec3(sin(T*.13+ph*20.)*aAni.w,cos(f-.6)*.35+sin(T*.21+ph*9.)*aAni.x,0.);}
else if(kd<7.5){float g=T*aAni.y+ph*6.2832,w=abs(q.x);q.y+=w*sin(T*aAni.z+ph*50.-w*.5)*.75;q.x*=.86+.14*cos(T*aAni.z+ph*50.);float c=cos(g),s=sin(g);vec3 r=q;q.x=r.x*c*sign(aAni.y)-r.z*s*sign(aAni.y);q.z=r.x*s*sign(aAni.y)+r.z*c*sign(aAni.y);q.y+=r.x*.35;mv=vec3(cos(g)*aAni.x,sin(g*2.+ph*9.)*aAni.w,sin(g)*aAni.x*.55);}
else if(kd<8.5){float f=fract(T*aAni.w+ph);vec3 d=normalize(aAni.xyz);float l=dot(q,d);q.y+=sin(T*1.1+ph*9.+l*.35)*.06*max(0.,1.5-l)*max(0.,1.5-l)*.35;mv=aAni.xyz*(f-.5);mv.y+=sin(f*18.)*.7;gone=smoothstep(0.,.04,f)*smoothstep(1.,.96,f);}
else if(kd<9.5){float f=fract(T*aAni.w+ph)*2.6;gone=step(f,1.);f=min(f,1.);mv=aAni.xyz*f;mv.y+=length(aAni.xyz)*1.3*f*(1.-f);q=turn(q,vec3(0.,0.,1.),f*9.);}
else if(kd<10.5){float f=fract(T*aAni.w+ph);vec3 d=normalize(aAni.xyz);float leg=max(-q.y,0.),l=dot(q,d);q+=d*sin(T*2.1+ph*40.+step(0.,l)*2.6+step(0.,q.z)*3.1)*leg*.3;mv=aAni.xyz*(f-.5);mv.y+=abs(sin(T*2.1+ph*40.))*.05;gone=smoothstep(0.,.03,f)*smoothstep(1.,.97,f);}
else if(kd<11.5){float f=fract(T/aAni.x+ph);q.y*=1.-smoothstep(.0,.02,f)*smoothstep(.06,.04,f);q*=1.-smoothstep(.62,.64,f)*smoothstep(.98,.96,f)*aAni.y;}
else if(kd<12.5)q*=1.+uBeat*aAni.x*(1.+.3*sin(q.y*2.));
else if(kd<13.5){float d=length(q.xz);float g=sin(T*aAni.y+ph*6.28-d*1.7);q.z+=g*aAni.x*d*.35;q.y+=cos(T*aAni.y*.8+ph*6.28-d*1.4)*aAni.x*d*.14-d*d*.02;vTw=g;}
float gr=clamp(uGrow*1.8-fract(aPiv.x*.37+aPiv.z*.61)*.8,0.,1.)-1.;gr=1.+2.7*gr*gr*gr+1.7*gr*gr;
transformed=aPiv.xyz+q*gr*gone+mv+uHero*hero;`,
    fp: 'uniform vec3 uTA,uTB,uTC,uShaft,uS1;uniform float uBeat,uFlash;varying float vTw;',
    fc: 'float md=floor(vMat.w*.25+.01),tn=floor(vMat.w-md*4.+.5);vec3 tc=tn<.5?vec3(1.):tn<1.5?uTA:tn<2.5?uTB:uTC;diffuseColor.rgb*=tc;',
    fe: `vec3 cv=normalize(cameraPosition-vLitP),vc=vColor*tc;float nv=abs(dot(litN,cv));
totalEmissiveRadiance+=(diffuseColor.rgb+.03)*(uLavaLight*pow(max(dot(litN,vec3(.55,-.2,.8)),0.),3.)*.7+uS1*pow(1.-nv,3.)*.45);
if(md>.5&&md<1.5)em*=.6+.4*sin(uTime*1.5+vTw*40.+vLoc.y*.8);
else if(md>1.5&&md<2.5)em*=.72+.28*sin(uTime*9.+vTw*60.)*sin(uTime*5.3+vTw*20.+vLoc.y*2.);
else if(md>2.5&&md<3.5)em*=.45+uBeat*2.2;
else if(md>3.5&&md<4.5){float fc2=.5+.5*sin(dot(litN,vec3(9.,13.,7.))+vTw*9.);diffuseColor.rgb*=.35;totalEmissiveRadiance+=mix(vc*vc,vc,fc2*.6)*(.12+fc2*fc2*.85+pow(1.-nv,2.)*.6)+vec3(.9)*smoothstep(.84,1.,fc2)*smoothstep(.3,.8,nv)*.8;}
else if(md>4.5)em*=step(.45,fract(uTime*.6+vTw*7.))*1.2+.1;
totalEmissiveRadiance+=vc*em-vColor*em+diffuseColor.rgb*(uTC*uBeat*.5+vec3(.75,.85,1.)*uFlash*1.4);`,
  }, { flatShading: true, side: T.FrontSide });
}

const CAM = new T.Vector3(7.5, 19, 31.5);
export class Kit {
  constructor(h, layer) { this.T = T; this.b = new Build(); this.b.oct = this.oct.bind(this); this.h = (x, z) => rim(x, z, h(x, z)); this.layer = layer; this.v = layer % 10; this.r = rng(4801 + layer * 37); this.now = null; this.done = 0; this.anim = []; this.small = []; this.big = []; this.falls = []; this.essential = -1; }
  // every part made inside fn moves like this: o = { k: kind, p: pivot, a: [4 numbers], ph: phase, hero: shifts into view on narrow screens }
  mv(o, fn) { this.flush(); const old = this.now, M = this.b.M[this.b.M.length - 1]; M.decompose(P0, Q, S0); V.set(...(o.p || [0, 0, 0])).applyMatrix4(M); const a = (o.a || [0, 0, 0, 0]).slice(), k = o.k || 0; const piv = [V.x, V.y, V.z]; if (k === SPIN) { V.set(a[0], a[1], a[2]).applyQuaternion(Q); a[0] = V.x; a[1] = V.y; a[2] = V.z; } this.now = { piv, w: k + (o.hero || old?.hero ? 20 : 0) + Math.min(.995, (((o.ph ?? this.r()) % 1) + 1) % 1), a, hero: o.hero || old?.hero }; fn(); this.flush(); this.now = old; return this; }
  // parts without a movement still need a foot, from which they grow when the place appears
  flush() { const ps = this.b.parts; for (let i = this.done; i < ps.length; i++) { const g = ps[i], n = g.attributes.position.count, p = new Float32Array(n * 4), a = new Float32Array(n * 4); let piv, w, an; if (this.now) { piv = this.now.piv; w = this.now.w; an = this.now.a; } else { g.computeBoundingBox(); const B = g.boundingBox; piv = [(B.min.x + B.max.x) / 2, B.min.y, (B.min.z + B.max.z) / 2]; w = (i * .618) % 1 * .99; an = [0, 0, 0, 0]; } for (let k = 0; k < n; k++) { p.set(piv, k * 4); p[k * 4 + 3] = w; a.set(an, k * 4); } g.setAttribute('aPiv', new T.BufferAttribute(p, 4)); g.setAttribute('aAni', new T.BufferAttribute(a, 4)); } this.done = ps.length; }
  // everything built before this call is also drawn on weak phones
  core() { this.flush(); this.essential = this.b.parts.reduce((s, g) => s + g.index.count, 0); }
  mesh() { this.flush(); if (!this.b.parts.length) return null; const g = mergeGeometries(this.b.parts, false); g.deleteAttribute('normal'); this.b.parts.length = 0; this.done = 0; g.userData.core = this.essential < 0 ? g.index.count : this.essential; return g; }

  // ---------- shapes ----------
  rock(x, y, z, s, m, k = [1, 1, 1], d = 1) { const r = this.r, g = new T.IcosahedronGeometry(1, d), p = g.attributes.position, o = r(50); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = .62 + .7 * fb(a * 1.3 + o, b * 1.3 + c * 1.7 + o); p.setXYZ(i, a * q, b * q, c * q); } this.b.geo(g, m, x, y, z, [r(6), r(6), r(6)], [s * k[0], s * k[1], s * k[2]]); return this; }
  spike(x, y, z, r0, h, m, rot, n = 5) { const r = this.r, prof = [[r0 * .7, 0], [r0, h * .22], [r0 * .72, h * .7], [0, h]], g = new T.LatheGeometry(prof.map((p) => new T.Vector2(...p)), n); const p = g.attributes.position, q = r(-.3, .3) * r0; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * .9) p.setXYZ(i, q, h, q * .6); this.b.geo(g, m, x, y, z, rot || [r(-.12, .12), r(6), r(-.12, .12)]); return this; }
  tube(pts, r, m, seg = 14, rs = 6, f = null) { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, rs); if (f) { const p = g.attributes.position, c = new T.Vector3(), v = new T.Vector3(); for (let i = 0; i <= seg; i++) { c.set(0, 0, 0); for (let j = 0; j < rs; j++) c.add(v.fromBufferAttribute(p, i * (rs + 1) + j)); c.divideScalar(rs); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(f(i / seg)).add(c); p.setXYZ(k, v.x, v.y, v.z); } } } this.b.geo(g, m); return this; }
  lathe(prof, n, m, x = 0, y = 0, z = 0, rot = null, k = null) { this.b.geo(new T.LatheGeometry(prof.map((p) => new T.Vector2(...p)), n), m, x, y, z, rot, k); return this; }
  dome(r, x, y, z, m, k = null, w = 12, h = 6, arc = 1.6, rot = null) { this.b.geo(new T.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, arc), m, x, y, z, rot, k); return this; }
  oct(r, x, y, z, m, k = null, rot = null) { this.b.geo(new T.OctahedronGeometry(r), m, x, y, z, rot, k); return this; }
  // toothed wheel in the xy plane around the origin
  cog(R, w, n, m, m2, sp = 5) { const b = this.b; b.geo(new T.TorusGeometry(R * .84, R * .15, 4, n * 2), m, 0, 0, 0, null, [1, 1, w / (R * .2)]); b.cyl(R * .24, R * .24, w * 1.5, 8, m2, 0, 0, 0, [Math.PI / 2, 0, 0]); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; b.box(R * .22, R * .3, w * 1.05, m, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 0, [0, 0, a - Math.PI / 2], 0); } for (let k = 0; k < sp; k++) { const a = k / sp * Math.PI * 2; b.bar([Math.cos(a) * R * .18, Math.sin(a) * R * .18, 0], [Math.cos(a) * R * .8, Math.sin(a) * R * .8, 0], R * .13, w * .7, m2); } return this; }
  // low-poly ground behind the broken wall: f(x, z) = height, c(x, z, y, up) = colour spec name of [a, b, c]
  land(x0, x1, z0, z1, nx, nz, f, cols, o = {}) {
    const r = this.r, P = [], pos = [], col = [], mat = [], C = cols.map((c) => new T.Color(c)), t = new T.Color(), A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx) + (i % nx ? r(-.35, .35) * (x1 - x0) / nx : 0), z = lerp(z0, z1, j / nz) + (j % nz ? r(-.35, .35) * (z1 - z0) / nz : 0); P.push([x, f(x, z), z]); }
    const tri = (a, b, c) => { if (o.cut && o.cut((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3)) return; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); N.crossVectors(A, B).normalize(); const up = ss(.55, .95, N.y); t.copy(C[1]).lerp(C[0], up); if (C[2]) t.lerp(C[2], clamp(o.mix ? o.mix((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3) : 0)); t.multiplyScalar(r(.9, 1.1)); for (const q of [a, b, c]) { pos.push(...q); col.push(t.r, t.g, t.b); mat.push(o.r ?? .85, 0, o.e ?? 0, o.id ?? 0); } };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i], d = P[(j + 1) * (nx + 1) + i + 1]; if ((i + j) & 1) { tri(a, c, b); tri(b, c, d); } else { tri(a, c, d); tri(a, d, b); } }
    const g = new T.BufferGeometry(), n = pos.length / 3, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i;
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aMat', new T.Float32BufferAttribute(mat, 4)); g.setIndex(new T.BufferAttribute(ix, 1));
    this.flush(); this.b.parts.push(g); const old = this.now; this.now = { piv: [(x0 + x1) / 2, o.base ?? -6, (z0 + z1) / 2], w: .001, a: [0, 0, 0, 0] }; this.flush(); this.now = old; return this;
  }

  // ---------- light and air: soft cards, all in one more mesh ----------
  // kinds: 0 glow, 1 beam, 2 curtain, 3 smoke, 4 lightning, 5 flame, 6 rune circle, 7 whirlwind; tint 0..3 as above, 4 = lava light, 5 = accent of the sky
  card(list, kind, x, y, z, w, h, c, k, o = {}) { list.push({ kind, x, y, z, w, h, c: new T.Color(c), k, tint: o.tint ?? 0, ph: o.ph ?? this.r(), a: o.a ?? 0, sp: o.sp ?? 1, off: o.off ?? .6, m: o.mode ?? 0 }); return this; }
  glow(x, y, z, s, c, k = .5, o = {}) { return this.card(o.big ? this.big : this.small, 0, x, y, z, s, s * (o.sy ?? 1), c, k, o); }
  flame(x, y, z, w, h, c = '#ffffff', k = 1, o = {}) { return this.card(this.small, 5, x, y + h * .45, z, w, h, c, k, { tint: 4, off: .2, ...o }); }
  smoke(x, y, z, size, rise, n, c, k = .5, o = {}) { for (let i = 0; i < n; i++) this.card(this.big, 3, x, y, z, size, rise, c, k, { a: o.a ?? .8, sp: o.sp ?? .12, ph: (i + (o.ph ?? .3)) / n % 1, tint: o.tint, mode: o.drift ?? 1.5 }); return this; }
  whirl(x, y, z, w, h, c, k = .7, o = {}) { return this.card(this.big, 7, x, y + h / 2, z, w, h, c, k, { a: .8, off: 0, ...o }); }
  rune(x, y, z, r, c, k = .8, o = {}) { this.big.push({ kind: 6, quad: o.quad, x, y, z, w: r, h: r, c: new T.Color(c), k, tint: o.tint ?? 0, ph: this.r(), a: 0, sp: o.sp ?? .1, off: 0, m: 0, n: o.n || [0, 1, 0] }); return this; }
  beam(a, b, w0, w1, c, k = .4, o = {}) { const A = new T.Vector3(...a), B = new T.Vector3(...b), D = B.clone().sub(A), S = D.clone().cross(CAM.clone().sub(A)).normalize(); (o.small ? this.small : this.big).push({ kind: 1, pts: [[A.clone().addScaledVector(S, -w0), 0, 0], [A.clone().addScaledVector(S, w0), 1, 0], [B.clone().addScaledVector(S, w1), 1, 1], [B.clone().addScaledVector(S, -w1), 0, 1]], c: new T.Color(c), k, tint: o.tint ?? 0, ph: this.r(), a: 0, sp: o.sp ?? 0, m: o.mode ?? 0 }); return this; }
  curtain(pts, h, c, k = .6, o = {}) { this.big.push({ kind: 2, line: pts, h, c: new T.Color(c), k, tint: o.tint ?? 0, ph: this.r(), a: 0, sp: o.sp ?? 1, m: o.amp ?? 1 }); return this; }
  bolt(a, b, w, c, o = {}) { this.big.push({ kind: 4, a, b, w, c: new T.Color(c), k: o.k ?? 1, tint: o.tint ?? 0, ph: o.ph ?? this.r(), a2: 0, sp: o.sp ?? 1, m: o.jag ?? 1, seg: o.seg ?? 14, always: o.always }); return this; }
  // a stream of the place's lava (or ice) along a line of points from its lip down to the lake
  fall(pts, w) { this.falls.push([pts, w]); return this; }
  fallMesh() { if (!this.falls.length) return null; const pos = [], uv = [], ix = [], m = 8; for (const [pts, w] of this.falls) { const L = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))).getSpacedPoints(26), o = pos.length / 3, D = new T.Vector3(), S = new T.Vector3(); let len = 0; for (let j = 0; j < L.length; j++) { D.copy(L[Math.min(j + 1, 26)]).sub(L[Math.max(0, j - 1)]); S.set(-D.z * .0 + 1, 0, 0); if (Math.abs(D.x) > Math.abs(D.y) + Math.abs(D.z)) S.set(0, 0, 1); if (j) len += L[j].distanceTo(L[j - 1]); const ww = w * (1 + .1 * Math.sin(len * .9) + .35 * Math.max(0, j - 21) / 5); for (let i = 0; i <= m; i++) { const s = i / m * 2 - 1; pos.push(L[j].x + S.x * s * ww, L[j].y, L[j].z + S.z * s * ww + (1 - s * s) * .45 * w); uv.push(s, 40 - len); } } for (let j = 0; j < 26; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; ix.push(a, c, b, b, c, d); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
  veil() {
    const pos = [], A = [], B = [], C = [], ix = []; let small = 0; const v = (p, u, w, e, x, y, z, t) => { pos.push(p[0], p[1], p[2]); A.push(e.kind + (e.always ? .5 : 0), e.ph, u, w); B.push(x, y, z, t); C.push(e.c.r * e.k, e.c.g * e.k, e.c.b * e.k, e.tint); };
    const add = (e) => { const o = pos.length / 3; let n = 0;
      if (e.pts) { for (const [p, u, w] of e.pts) v([p.x, p.y, p.z], u, w, e, e.sp, 0, e.a, e.m); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      else if (e.line) { const L = new T.CatmullRomCurve3(e.line.map((p) => new T.Vector3(...p))).getSpacedPoints(e.line.length * 7); let q = 0; for (let i = 0; i < L.length; i++) { if (i) q += L[i].distanceTo(L[i - 1]); for (const w of [0, 1]) v([L[i].x, L[i].y + w * e.h, L[i].z], q, w, e, e.sp, i / (L.length - 1), 0, e.m); if (i) { n = o + i * 2; ix.push(n - 2, n, n - 1, n - 1, n, n + 1); } } }
      else if (e.kind === 4) { const S = new T.Vector3(...e.b).sub(new T.Vector3(...e.a)), D = S.clone().cross(CAM).normalize(); for (let i = 0; i <= e.seg; i++) { const f = i / e.seg; for (const s of [-1, 1]) v([e.a[0] + S.x * f, e.a[1] + S.y * f, e.a[2] + S.z * f], s, f, e, e.w * (1.1 - f * .6), e.sp, D.x, e.m); if (i) { n = o + i * 2; ix.push(n - 2, n, n - 1, n - 1, n, n + 1); } } }
      else if (e.kind === 6) { const N = new T.Vector3(...e.n).normalize(), X = new T.Vector3(1, 0, 0).cross(N).lengthSq() < .01 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), Y = N.clone().cross(X).normalize(); X.copy(Y).cross(N).normalize(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v([e.x + (X.x * a + Y.x * b) * e.w, e.y + (X.y * a + Y.y * b) * e.w, e.z + (X.z * a + Y.z * b) * e.w], a, b, e, e.sp, 0, 0, 0); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      else { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v([e.x, e.y, e.z], a, b, e, e.w, e.h, e.a, e.kind === 3 ? e.sp + Math.floor(e.m * 10) : e.kind === 0 ? e.off + e.m * 100 : e.off); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    this.small.forEach(add); small = ix.length; this.big.forEach(add); if (!ix.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 4)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 4)); g.setIndex(ix); g.userData.small = small; return g;
  }
}

export const uVeil = { value: 1 };
export function veilMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...ALL, uVeil },
    vertexShader: `attribute vec4 aA,aB,aC;varying vec4 vA,vC;varying vec3 vB;uniform float uTime,uVeil,uBeat,uFlash,uSeed;uniform vec3 uTA,uTB,uTC,uLavaLight,uHero,uS4;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){float k=floor(aA.x),al=1.,T=uTime;vec3 p=position,c=aC.rgb*(aC.w<.5?vec3(1.):aC.w<1.5?uTA:aC.w<2.5?uTB:aC.w<3.5?uTC:aC.w<4.5?uLavaLight*1.1:uS4);vA=vec4(k,aA.yzw);vB=aB.xyz;vec4 v;float occ=0.;
if(k<.5){float md=floor(aB.w*.01),off=aB.w-md*100.;v=viewMatrix*vec4(p,1.);v.xyz+=normalize(-v.xyz)*off;v.xy+=aA.zw*aB.xy;al=md<.5?.9+.1*sin(T*1.4+aA.y*40.):md<1.5?.7+.3*sin(T*8.+aA.y*50.)*sin(T*5.1+aA.y*20.):md<2.5?.35+uBeat*1.2:.12+uFlash*2.;}
else if(k<1.5){v=viewMatrix*vec4(p,1.);al=aB.w>.5?.35+uBeat:.8+.2*sin(T*(.5+aB.x)+aA.y*20.);vB.x=aA.y;}
else if(k<2.5){float q=aA.z;p.z+=sin(q*.33+T*.31*aB.x+aA.y*9.)*1.5*aB.w+sin(q*.9-T*.5*aB.x)*.5*aB.w;p.x+=cos(q*.27-T*.23*aB.x+aA.y*7.)*1.1*aB.w;p.y+=sin(q*.21+T*.4*aB.x)*.7*aB.w;v=viewMatrix*vec4(p,1.);}
else if(k<3.5){float sp=fract(aB.w),dr=floor(aB.w)*.1;float f=fract(T*sp+aA.y);p.y+=f*aB.y;p.x+=dr*f*f+sin(T*.4+aA.y*30.)*.3*f;v=viewMatrix*vec4(p,1.);float s=aB.x*(.35+.9*f),a=aA.y*20.+T*.12;v.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*aA.zw*s;al=smoothstep(0.,.12,f)*(1.-f)*(1.-f)*1.4;occ=aB.z;}
else if(k<4.5){float on=aA.x-k>.25?1.:0.,tb=on>.5?floor(T*9.+aA.y*17.):uSeed*3.+aA.y*17.,f=aA.w;float j=(h1(floor(f*13.)*3.1+tb)-.5)*aB.w*sin(f*3.1416);p.x+=j*2.2;p.z+=(h1(floor(f*13.)*7.7+tb)-.5)*aB.w*sin(f*3.1416);p.x+=aA.z*aB.x;v=viewMatrix*vec4(p,1.);al=on>.5?step(.25,h1(tb+aA.y))*.9:uFlash*step(h1(uSeed+aA.y*31.),.62)*2.2;}
else if(k<5.5){float f=1.+.12*sin(T*7.+aA.y*40.);v=viewMatrix*vec4(p+vec3(0.,aA.w*aB.y*.5*f,0.),1.);v.x+=aA.z*aB.x*.5;v.z+=aB.w;}
else if(k<6.5){float g=T*aB.x,cc=cos(g),s=sin(g);v=viewMatrix*vec4(p,1.);vA.zw=mat2(cc,-s,s,cc)*aA.zw;al=.75+.25*sin(T*1.2);}
else{p.x+=sin(T*.21+aA.y*9.)*2.2;p.z+=sin(T*.16+aA.y*5.)*1.1;v=viewMatrix*vec4(p+vec3(sin(T*1.3+aA.w*2.+aA.y*9.)*.25*aB.x*(aA.w+1.)*.5,aA.w*aB.y*.5,0.),1.);v.x+=aA.z*aB.x*.5;occ=aB.z;}
vC=vec4(c*al*uVeil,occ*al*uVeil);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec4 vA,vC;varying vec3 vB;uniform sampler2D uNoise;uniform float uTime;
void main(){float k=vA.x,u=vA.z,w=vA.w,a=0.;vec3 c=vC.rgb;float o=0.;
if(k<.5){float d=length(vA.zw);a=max(0.,1.-d);a=a*a*(.6+.8*a)*.62;}
else if(k<1.5){float e=sin(clamp(u,0.,1.)*3.1416);float n=texture2D(uNoise,vec2(u*.11+vB.x*3.,w*.08-uTime*.01)).b;a=e*e*smoothstep(0.,.16,w)*(1.-w)*(.35+.9*smoothstep(.2,.85,n));}
else if(k<2.5){float n=texture2D(uNoise,vec2(u*.035+uTime*.004,.3)).b,r=texture2D(uNoise,vec2(u*.11-uTime*.009,w*.02+.6)).a;a=pow(1.-w,1.6)*smoothstep(0.,.07,w)*(.35+.65*smoothstep(.25,.75,r))*(.35+.9*n)*smoothstep(0.,.12,vB.y)*smoothstep(1.,.88,vB.y);c=mix(c,c.brg*1.1+c*.2,smoothstep(.25,.95,w));}
else if(k<3.5){float d=length(vA.zw);float n=texture2D(uNoise,vA.zw*.16+vA.y*7.).b*.7+texture2D(uNoise,vA.zw*.4+vA.y*3.).a*.3;a=smoothstep(1.,.25,d+(n-.5)*.9);o=a*vC.a*.7;c*=(.55+.7*n+.25*w);a*=.7;}
else if(k<4.5){float e=1.-abs(u);a=e*e*e*1.4+smoothstep(.72,.95,e)*3.;}
else if(k<5.5){float y=w*.5+.5;float n=texture2D(uNoise,vec2(u*.18+vA.y*5.,y*.22-uTime*.42)).b,n2=texture2D(uNoise,vec2(u*.4+vA.y,y*.3-uTime*.75)).a;float s=(1.-y)*(.55+.45*smoothstep(0.,.18,y));float d=abs(u+(n-.5)*1.1*y);float f=smoothstep(s,s*.25,d+(n2-.5)*.5*y);a=f*(1.-y*.55)*1.25;c=mix(c,c+vec3(.9,.65,.25)*max(c.r,c.g),smoothstep(.35,1.,f*(1.1-y)));}
else if(k<6.5){float r=length(vA.zw),g=atan(w,u);float x=abs(r-.94),y=abs(r-.72),z=abs(r-.34);a=smoothstep(.022,.0,x)+smoothstep(.014,.0,y)+smoothstep(.014,.0,z)*.8;float s=g*24./6.28318,i=floor(s);vec2 q=vec2(fract(s)-.5,(r-.83)*8.);float h=fract(sin(i*12.99)*4375.5);float gl=step(abs(q.x+(h>.5?.12:-.12)),.07)+step(abs(q.y-(h-.5)*1.1),.13)*step(abs(q.x),.3)+step(abs(abs(q.x)-q.y*.4*(h*2.-.6)-.1),.06);a+=min(gl,1.)*step(abs(q.y),.62)*.9;float t=abs(abs(sin(g*3.))*r-.34*sin(1.0472));a+=smoothstep(.02,.0,t)*step(r,.72)*step(.34,r)*.7;a*=smoothstep(1.,.96,r);a+=smoothstep(1.,.2,r)*.05;}
else{float y=w*.5+.5,W=mix(.16,1.,pow(y,1.5));float d=abs(u)/W;float g=asin(clamp(u/W,-1.,1.))*.2;float n=texture2D(uNoise,vec2(g-uTime*.34+y*.6,y*.35-uTime*.09)).b;a=smoothstep(1.,.45,d+(n-.5)*.5)*smoothstep(.0,.08,y)*smoothstep(1.,.6,y)*smoothstep(.25,.75,n+.15);o=a*vC.a*.75;}
gl_FragColor=vec4(c*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.a=o;}`,
  });
}

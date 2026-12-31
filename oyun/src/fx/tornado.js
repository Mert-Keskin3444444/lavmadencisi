// LAV HORTUMU: a funnel of fire between the ground and the raised scoop. Everything moves on the GPU along one bent axis:
// foot (uB) lags behind the scoop, belly (uM) half as much, mouth (uT) hangs under the scoop. At most 6 draw calls, none while it is off.
// From the first star of the card on it wears a look of looks.js: other colours and skins, more arms, small funnels beside it, rings and things that circle around it (5 more draw calls at most).
import * as THREE from 'three';
import { U as W } from '../world/lit.js';
import { GLSL_LIB, GLSL_NOISE, GLSL_RAMP, GLSL_SHADE, FRAG_OUT, FRAG_BLEND, solidMat, blendMat, clamp01, col, rnd } from './common.js';
import { gemGeometry, GLOW } from './particles.js';
import { stormLook, lookUniforms, wear, orbitSet, GLSL_LOOK, GLSL_ORB, GLSL_SIGN } from './looks.js';

const TAU = Math.PI * 2;
const COUNT = { low: [80, 12, 16], medium: [160, 24, 30], high: [210, 36, 44], ultra: [320, 50, 56] }; // ore grains, coins, streaks + bolts

const AXIS = GLSL_LIB + /* glsl */`
uniform vec4 uB,uM,uT,uLc;uniform float uS,uFace;
const float TAU=6.28318;
// uLc: arms, waist (above 0 an hourglass, below 0 a belly), beads, share of ribbons that are lightning
float tRad(float v){float w=clamp(v,0.,1.);return uM.z*(.54+.8*w+1.25*w*w*w+2.3*max(v-1.,0.)-uLc.y*sin(3.14159*w)*(1.+w)+uLc.z*.17*sin(w*19.-uS*6.)*smoothstep(0.,.25,w));}
vec3 tAxis(float v){
  float w=clamp(v,0.,1.),q=sin(3.14159*w);
  vec2 c=mix(mix(uB.xz,uM.xy,w),mix(uM.xy,uT.xz,w),w);
  c+=vec2(sin(uS*2.6+v*4.2),cos(uS*2.1+v*5.1))*q*.32*uM.z;
  return vec3(c.x,mix(uB.y,uT.y,w)+max(v-1.,0.)*uT.w,c.y);}
float tTurn(float v){return 1.6*pow(max(v,0.)+.05,.7);}
`;

/* Shells: half pipes that always face the camera, stored back to front, so blending needs no sorting.
   position = across 0..1, along 0..1, layer*2+front. Layers: 0 smoke, 1 outer fire, 2 skirt, 3 inner fire, 4 core */
function shellGeometry(order, na, nv) {
  const p = [], ix = [];
  for (const [layer, front] of order) {
    const b = p.length / 3, rows = layer === 2 ? 5 : nv;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= na; i++) p.push(i / na, j / rows, layer * 2 + front);
    for (let j = 0; j < rows; j++) for (let i = 0; i < na; i++) { const a = b + j * (na + 1) + i, c = a + na + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const SHELLS = {
  low: () => shellGeometry([[1, 0], [2, 0], [4, 1], [2, 1], [1, 1]], 10, 14),
  medium: () => shellGeometry([[1, 0], [2, 0], [3, 0], [4, 1], [3, 1], [2, 1], [1, 1]], 12, 18),
  high: () => shellGeometry([[0, 0], [1, 0], [2, 0], [3, 0], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1]], 16, 26),
};
const SHELL_VS = AXIS + /* glsl */`
varying vec3 vQ;varying float vL,vF;
void main(){
  float L=floor(position.z*.5+.01),front=position.z-L*2.,v=position.y;
  float a=uFace+(position.x-.5)*3.14159+(1.-front)*3.14159;
  float r,k=uB.w;vec3 c;
  if(L>1.5&&L<2.5){
    float h=v*(1.5+.5*sin(a*3.-uS*6.)+.3*sin(a*7.-uS*11.));
    c=tAxis(0.);c.y+=-.25+h*uM.z*1.15;r=uM.z*(1.45+.7*v+1.1*v*v)*(1.+.1*sin(a*5.-uS*9.));
  }else{
    v*=L<.5?1.62:L<1.5?1.52:L<3.5?1.14:1.02;v-=.04;
    c=tAxis(v);r=tRad(v);
    r+=uM.z*.8*exp(-max(v+.04,0.)*15.);
    float x=fract((a/TAU-tTurn(v))*uLc.x-uS*.5);
    r*=1.+(L<3.5?.26:.05)*((1.-x)*smoothstep(0.,.18,x)-.4)+.07*sin(v*11.-uS*9.);
    r*=L<.5?1.2:L<1.5?1.:L<3.5?.72:.4;
    if(L<1.5)c.y+=max(0.,v-1.)*(.9*sin(a*2.-uS*4.)+.7*sin(a*5.-uS*7.)+.5)*uM.z;
  }
  r*=mix(mix(.2,.86,L>1.5&&L<2.5?0.:smoothstep(.7,.98,v)),1.,smoothstep(0.,.8,k));
  vec3 w=c+vec3(cos(a)*r,0.,sin(a)*r);
  vQ=vec3(a/TAU,v,position.x);vL=L;vF=front;
  gl_Position=biased(viewMatrix*vec4(w,1.),L>1.5&&L<2.5?1.3:.0);
}`;
const SHELL_FS = GLSL_RAMP + GLSL_LOOK + /* glsl */`
uniform sampler2D uN;uniform vec4 uB,uLc;uniform float uS;uniform vec3 uCol,uT0;varying vec3 vQ;varying float vL,vF;
float turn(float v){return 1.6*pow(max(v,0.)+.05,.7);}
void main(){
  float v=vQ.y,a=vQ.x,k=uB.w,alpha,add,h;vec3 col;
  float edge=1.-abs(vQ.z*2.-1.);
  if(vL>1.5&&vL<2.5){
    vec4 n=texture2D(uN,vec2(a*3.-uS*.55,v*.3-uS*.9)),m=texture2D(uN,vec2(a*2.-uS*.8-v*.35,v*.2-uS*.35+.4));
    float d=m.b*.8+n.a*.45,cut=.06+v*.86-.12*sin(v*3.14)+(1.-k)*.6;
    alpha=smoothstep(cut,cut+.05,d);h=.24+(d-cut)*1.05;col=skin(dye(fireRamp(h)),h,vec2(a*3.-uS*.5,v*3.-uS*2.),18.,vec2(n.b,m.a),uS);add=.05;
  }else{
    float S=a-turn(v),D=v*.9-uS*1.05;
    vec4 n=texture2D(uN,vec2(S*2.+vL*.37,D*.42)),m=texture2D(uN,vec2(S*3.+.5-uS*.13,D*.8+vL*.21));
    float w=(n.b-.5)*.34,ends=smoothstep(1.-k*1.8,1.12-k*1.7,v);
    if(vL<.5){ // dark smoke, lit from inside at its torn edges
      float x=fract(S*2.-uS*.38+w),d=(1.-x)*smoothstep(0.,.1,x)+(n.b-.5)*.8+(m.a-.5)*.5;
      float cut=.42+.6*smoothstep(1.05,1.62,v)+.3*smoothstep(.25,.0,v);
      alpha=smoothstep(cut,cut+.07,d);float q=smoothstep(cut,cut+.24,d);
      col=mix(dye(vec3(1.1,.2,.03)),vec3(.055,.016,.04),q)+dye(vec3(.35,.06,.01))*(1.-smoothstep(.1,.8,v));alpha*=.9;add=.0;
    }else if(vL<1.5){ // three burning arms: sharp bright front, ragged dark tail
      float x=fract(S*uLc.x-uS*.5+w),id=mod(floor(S*uLc.x-uS*.5+w),uLc.x);
      float d=(1.-x)*smoothstep(0.,.05,x)+(n.b-.5)*.75+(m.a-.5)*.5;
      float cut=.08+(vF>.5?.95:.7)*smoothstep(1.02,vF>.5?1.45:1.62,v);
      alpha=smoothstep(cut,cut+.05,d);
      h=.0+(d-.08)*.72+.1*smoothstep(.85,.05,v)+.22*smoothstep(.13,.02,x)-(.42-.2*v)*smoothstep(.36,.0,edge);
      col=skin(dye(fireRamp(h)),h,vec2(S,D*7.),24.,vec2(n.b,m.a),uS);
      float o=(id<.5?1.:0.)*smoothstep(.12,.34,h)*(1.-.55*uLa.w);
      col=mix(col,uT0*(.2+h*h*3.6)+dye(vec3(.9,.7,.4))*smoothstep(.72,1.05,h),o);
      add=.06;
    }else if(vL<3.5){
      float x=fract(S*4.-uS*.7+w*1.3),d=(1.-x)*smoothstep(0.,.08,x)*.8+n.b*.45+(m.a-.5)*.5;
      float cut=.3+.75*smoothstep(.75,1.14,v);
      alpha=smoothstep(cut,cut+.06,d);h=.38+(d-cut)*.62+.1*smoothstep(.8,.1,v);col=skin(dye(fireRamp(h)),h,vec2(S,D*6.+3.),20.,vec2(n.b,m.a),uS);add=.05;
    }else{
      float d=n.b*.7+m.a*.5,cut=.12+.85*smoothstep(.5,1.02,v);
      alpha=smoothstep(cut,cut+.12,d)*smoothstep(0.,.3,edge);col=dye(mix(vec3(1.9,.7,.08),vec3(2.3,1.6,.6),smoothstep(cut+.1,cut+.6,d)*edge));add=.15;
    }
    alpha*=ends;
  }
  if(alpha<.01)discard;
  ${FRAG_BLEND}
}`;

/* Path of everything that is torn loose: swept in along the ground, then up the funnel and out of the mouth. */
const PATH = AXIS + /* glsl */`
vec3 tPath(float a0,float turns,float wide,float f,out float v){
  float g=smoothstep(0.,.26,f);
  v=max(0.,(f-.13)/.87);v=pow(v,.86)*1.32;
  float r=mix(uM.z*(2.1+1.6*wide),tRad(v)*(1.12+.5*wide)+.12+.55*uM.z*wide*(1.-min(v,1.)),g);
  float a=a0+TAU*(tTurn(v)*turns+f*1.1);
  vec3 c=tAxis(v);c.y+=(1.-g)*(-.5+1.1*sin(3.14159*min(f/.26,1.))*(1.-wide*.5));
  return c+vec3(cos(a)*r,0.,sin(a)*r);}
`;

function grains(n, coin) {
  const base = coin ? coinLite() : gemGeometry(), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i += 4) {
    const wide = Math.random() ** 1.3, big = Math.random();
    A[i] = Math.random() * TAU; A[i + 1] = Math.random(); A[i + 2] = wide; A[i + 3] = rnd(0.55, 0.95) * (wide > 0.6 ? 0.8 : 1);
    B[i] = coin ? rnd(0.15, 0.24) : big < 0.05 ? rnd(0.36, 0.5) : rnd(0.12, 0.3); B[i + 1] = rnd(0.85, 1.12); B[i + 2] = coin ? 9 : big < 0.05 || big > 0.92 ? 3 : i / 4 % 3; B[i + 3] = Math.random();
  }
  g.setAttribute('g0', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('g1', new THREE.InstancedBufferAttribute(B, 4)); return g;
}
function coinLite() {
  const g = new THREE.CylinderGeometry(1, 1, 0.3, 9).toNonIndexed(); g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
const GRAIN_VS = PATH + /* glsl */`
attribute vec4 g0,g1;uniform vec3 uCol,uT0;varying vec3 vN,vW,vC;varying vec3 vX;
void main(){
  float f=fract(g0.y+uS*g0.w*.62),v;
  if(f>uB.w*1.3){gl_Position=DEAD;return;}
  vec3 p=tPath(g0.x,g1.y,g0.z,f,v);
  float s=g1.x*smoothstep(0.,.07,f)*(1.-smoothstep(.86,1.,f))*mix(.5,1.,uB.w);
  vec3 ax=seedAxis(g1.w);float an=g1.w*50.+uS*(6.+fract(g1.w*7.)*8.);
  vN=rotAx(normal,ax,an);vW=p+rotAx(position,ax,an)*s;
  float kd=g1.z;
  vC=kd<.5?uT0*.95:kd<1.5?uT0*.5:kd<2.5?mix(uT0,uCol,.5)+.04:vec3(.2,.085,.11);
  if(kd>8.)vC=vec3(1.,.55,.05);
  vec3 c=tAxis(v)-p;vX=vec3(pow(max(0.,sin(uS*7.+g1.w*90.+dot(normal,vec3(4.,7.,3.)))),20.),smoothstep(-.3,1.,dot(vN,normalize(c+1e-4))),kd);
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const GRAIN_FS = GLSL_SHADE + GLSL_LOOK + /* glsl */`
varying vec3 vN,vW,vC;varying vec3 vX;
void main(){
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);
  vec3 col=gemShade(vC,n,v,vW.y,vX.x)+vC*.16;
  col=mix(col,uLa.w<.5?(vC*.8+vec3(.55,.2,.05))*vec3(2.2,.8,.2):(vC*.55+uLa.rgb*.5)*(uLa.rgb*1.5+.35),vX.y*.75);
  if(vX.z>2.5&&vX.z<4.)col+=dye(vec3(1.9,.5,.05))*smoothstep(.35,.0,abs(n.y))*.8;
  ${FRAG_OUT}
}`;

/* Ribbons along the same path: speed lines, embers thrown off sideways and lightning crawling up the funnel. */
const RS = 12;
function ribbons(n, bolts) {
  const g = new THREE.InstancedBufferGeometry(), p = [], ix = [];
  for (let i = 0; i <= RS; i++) { p.push(-1, i / RS, 0, 1, i / RS, 0); if (i < RS) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const o = i * 4, kd = i < bolts ? 2 : i % 3 === 0 ? 1 : 0;
    A[o] = Math.random() * TAU; A[o + 1] = Math.random(); A[o + 2] = kd === 2 ? 0 : 0.25 + 0.75 * Math.random(); A[o + 3] = rnd(0.6, 1);
    B[o] = kd; B[o + 1] = kd === 1 ? rnd(0.03, 0.05) : rnd(0.04, 0.085); B[o + 2] = Math.random(); B[o + 3] = rnd(0.9, 1.1);
  }
  g.setAttribute('g0', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('g1', new THREE.InstancedBufferAttribute(B, 4)); return g;
}
const RIB_VS = PATH + GLSL_NOISE + GLSL_LOOK + /* glsl */`
attribute vec4 g0,g1;uniform vec3 uT0;varying vec4 vC;varying vec2 vQ;varying float vK;
vec3 arc(float q){
  float c=floor(uS*13.+g1.z*5.),e=h11(c*1.7+g1.z*31.),v0=h11(c+g1.z*17.)*.55,len=.35+.4*e;
  float v=v0+q*len,a=h11(c*3.1+g1.z*7.)*TAU+(q-.5)*(e>.5?4.:-3.);
  vec3 j=vec3(h11(q*91.+c),h11(q*57.+c*2.),h11(q*33.+c*3.))-.5;
  float r=tRad(v)*1.18+.12;vec3 p=tAxis(v);return p+vec3(cos(a)*r,0.,sin(a)*r)+j*.62*uM.z*sin(3.14159*clamp(q,.08,.92));}
float kd(){return g1.x<1.5&&g1.z<uLc.w?2.:g1.x;} // a look can turn more of them into lightning
vec3 at(float q,float f,out float v){
  if(kd()>1.5){v=.5;return arc(q);}
  float ff=max(f-q*(g1.x>.5?.07:.17)*g0.w,0.);vec3 p=tPath(g0.x,g1.w,g0.z,ff,v);
  if(g1.x>.5){float t=max(0.,ff-.3)*g0.w;vec3 c=tAxis(v);vec2 d=p.xz-c.xz;p.xz+=normalize(d+1e-3)*t*(2.+6.*g1.z)*uM.z;p.y+=t*(3.*g1.z-1.);}
  return p;}
void main(){
  float f=fract(g0.y+uS*g0.w*.62),k=position.y,v,al;
  vec3 A=at(k,f,v);float v2;vec3 B=at(k+(k>.95?-.05:.05),f,v2);
  vec3 a=(viewMatrix*vec4(A,1.)).xyz,b=(viewMatrix*vec4(B,1.)).xyz;
  vec2 d=k>.95?a.xy-b.xy:b.xy-a.xy;float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);
  float wd=g1.y;vec3 c;
  float K=kd();if(K>1.5){float n=floor(uS*13.+g1.z*5.);al=step(.45,h11(n*2.3+g1.z*13.))*(1.-.6*fract(uS*13.+g1.z*5.));wd*=1.5*(1.-.75*k);c=uLa.w<.5?vec3(1.5,1.35,3.2):uLb.rgb*2.6+.5;}
  else{al=smoothstep(.0,.1,f)*(1.-smoothstep(.8,1.,f))*(1.-k);wd*=g1.x>.5?1.-k:sin(3.14159*pow(k+.02,.6));c=g1.x>.5?dye(vec3(2.6,1.15,.25)):g1.z<.35?uT0*2.4+.2:dye(vec3(2.1,.85,.12));}
  al*=smoothstep(.15,.8,uB.w)*(K>1.5?1.:.08+.92*smoothstep(.2,.75,v));
  a.xy+=vec2(-d.y,d.x)*position.x*wd;vC=vec4(c,al);vQ=vec2(position.x,k);vK=K;
  gl_Position=biased(vec4(a,1.),K>1.5?.5:.12);
}`;
const RIB_FS = /* glsl */`
uniform vec4 uLa;varying vec4 vC;varying vec2 vQ;varying float vK;
void main(){
  float w=1.-abs(vQ.x),alpha=vC.a*smoothstep(0.,.5,w),add=.75;
  vec3 col=mix(vC.rgb,vK>1.5?vec3(3.):uLa.w<.5?vec3(2.6,2.3,1.6):uLa.rgb*.8+1.6,smoothstep(.45,1.,w)*(vK>1.5?.85:.28));if(alpha<.004)discard;
  ${FRAG_BLEND}
}`;

/* Ground: scorched whirl with burning arms and a pool of light around it, draped over the hill. */
const GR = [0, 0.05, 0.11, 0.18, 0.26, 0.36, 0.5, 0.7, 1], GA = 30;
function groundGeometry() {
  const n = GR.length * (GA + 1), q = new Float32Array(n * 2), ix = [];
  GR.forEach((r, j) => { for (let i = 0; i <= GA; i++) { const o = (j * (GA + 1) + i), a = i / GA * TAU; q[o * 2] = Math.cos(a) * r; q[o * 2 + 1] = Math.sin(a) * r; if (j < GR.length - 1 && i < GA) { const b = o + GA + 1; ix.push(o, b, o + 1, o + 1, b, b + 1); } } });
  const g = new THREE.BufferGeometry(), y = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2)); g.setAttribute('gy', y); g.setIndex(ix); return g;
}
const GROUND_VS = GLSL_LIB + /* glsl */`
attribute vec2 q;attribute float gy;uniform vec4 uB;uniform float uGR;varying vec2 vQ;varying float vY;
void main(){vec2 p=q*uGR;vQ=p;vY=gy;gl_Position=biased(viewMatrix*vec4(uB.x+p.x,gy+.1,uB.z+p.y,1.),.9);}`;
const GROUND_FS = GLSL_RAMP + GLSL_LOOK + GLSL_SIGN + /* glsl */`
uniform sampler2D uN;uniform vec4 uB,uM,uSg;uniform float uS,uGR;uniform vec3 uCol;varying vec2 vQ;varying float vY;
void main(){
  float r=length(vQ)/uM.z,a=atan(vQ.y,vQ.x)/6.28318,k=uB.w,R=uGR/uM.z;
  float S=a+.6*log(r+.25)-uS*.75;
  vec4 n=texture2D(uN,vec2(S*2.,r*.16+uS*.42)),m=texture2D(uN,vec2(S*4.+.3,r*.3+uS*.7));
  float arm=sin((S*4.+(n.b-.5)*.6)*6.28318)*.5+.5;
  float d=arm*.5+n.b*.42+m.a*.3,cut=.34+.62*smoothstep(1.6,4.2,r)+(1.-k)*.6;
  float fire=smoothstep(cut,cut+.06,d);
  float h=.3+(d-cut)*1.25+.35*smoothstep(1.4,.2,r);vec3 f=skin(dye(fireRamp(h)),h,vec2(S,r*2.6-uS*1.2),16.,vec2(n.b,m.a),uS);
  float dark=smoothstep(1.,.25,length(vQ)/uGR)*k*.66;
  float glow=pow(max(0.,1.-length(vQ)/uGR),2.)*k*(.9+.1*sin(uS*17.)*sin(uS*11.3));
  vec3 lit=dye(vec3(1.3,.3,.03))+uCol*.08;
  float alpha=max(fire*.96,dark);
  vec3 col=mix(vec3(.06,.012,.015),f,fire)*alpha+lit*glow*(1.-fire*.8)*.5;
  if(uSg.x>.5){float l=min(1.6,sign2(vQ/(uGR*(.55+.41*k)),uSg.x,uSg.y,uS*uSg.z))*k*(1.-fire*.75)*smoothstep(4.2,2.,vY);col+=(uLb.rgb*1.5+.35)*l;alpha=min(1.,alpha+l*.45);} // a sign of light on the ground
  if(alpha+glow<.004)discard;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=alpha;
}`;

/* Glow cards: a tall halo behind the funnel and a hot one low at the foot. */
const HALO_VS = GLSL_LIB + /* glsl */`
uniform vec4 uB,uM,uT;varying vec2 vQ;varying float vI;
void main(){
  float i=position.z;vec3 c=i<.5?vec3((uB.xz+uT.xz)*.5,0.).xzy:vec3(0.);vec4 vp;
  float H=uT.y-uB.y;vec2 s;
  if(i<.5){vp=viewMatrix*vec4((uB.x+uT.x)*.5,uB.y+H*.7,(uB.z+uT.z)*.5,1.);s=vec2(6.4,H*.5+4.6)*uM.z;}
  else{vp=viewMatrix*vec4(uB.x,uB.y+.6,uB.z,1.);s=vec2(4.4,2.7)*uM.z;}
  s*=.4+.6*uB.w;vp.xy+=position.xy*s;vQ=position.xy;vI=i;gl_Position=biased(vp,i<.5?-1.2:1.4);
}`;
const HALO_FS = GLSL_LOOK + /* glsl */`
uniform vec4 uB;uniform float uS;uniform vec3 uCol;varying vec2 vQ;varying float vI;
void main(){
  float r=length(vQ),g=max(0.,1.-r),fl=.92+.08*sin(uS*19.)*sin(uS*13.1),alpha,add;vec3 col;
  if(vI<.5){float dk=smoothstep(1.,.3,r)*.74*uB.w,gl=g*g*uB.w*fl;col=vec3(.045,.01,.03)*dk+(dye(vec3(.95,.2,.02))+uCol*.05)*gl*.42;alpha=dk;}
  else{float gl=g*g*uB.w*fl;col=dye(vec3(1.3,.32,.03))*gl*.05;alpha=0.;}
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=alpha;
}`;

/* Rings around the funnel, cut into a half behind it and a half before it. position = across 0..1, inner to outer edge 0..1, ring * 2 + front */
const RINGS = 3, BA = 26;
function beltGeometry(front) {
  const p = [], ix = [];
  for (let k = 0; k < RINGS; k++) { const b = p.length / 3; for (let i = 0; i <= BA; i++) for (let j = 0; j < 2; j++) p.push(i / BA, j, k * 2 + front); for (let i = 0; i < BA; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const BELT_VS = AXIS + /* glsl */`
uniform vec4 uLd;varying vec3 vQ;
void main(){
  float i=floor(position.z*.5+.01),front=position.z-i*2.;if(i>=uLd.x){gl_Position=DEAD;return;}
  float v=uLd.x<1.5?.5:uLd.x<2.5?.34+.52*i:.24+.34*i,a=uFace+(position.x-.5)*3.14159+(1.-front)*3.14159,e=smoothstep(.3+.15*i,.8+.1*i,uB.w);
  float R=(tRad(v)*1.42+(uLd.x<1.5?1.05:.55)*uM.z)*mix(2.2,1.,e),W=uM.z*(uLd.x<1.5?.85:.62+.16*i),r=R+position.y*W*.7,ph=uS*(.8+.3*i)*uLd.z+i*2.1;
  vec3 c=tAxis(v),o=vec3(cos(a)*r,0.,sin(a)*r);o.y=dot(o.xz,vec2(cos(ph),sin(ph)))*(.24+.1*i)*(i>.5&&i<1.5?-1.:1.)+position.y*W;
  vQ=vec3(a/TAU+uS*(.22-.07*i)*(i>.5&&i<1.5?-1.:1.),position.y,i);
  gl_Position=biased(viewMatrix*vec4(c+o,1.),front*.6);
}`;
const BELT_FS = GLSL_RAMP + GLSL_LOOK + /* glsl */`
uniform sampler2D uN;uniform vec4 uB,uLd;uniform float uS;varying vec3 vQ;
void main(){
  float y=vQ.y,e=1.-abs(y*2.-1.),k=uLd.y,alpha,add=.45,on=smoothstep(.35,.9,uB.w);vec3 a=vQ.z>.5&&vQ.z<1.5?uLb.rgb:uLa.rgb,b=vQ.z>.5&&vQ.z<1.5?uLa.rgb:uLb.rgb,col;
  float n=texture2D(uN,vec2(vQ.x*3.,y*.22+vQ.z*.37)).b,m=texture2D(uN,vec2(vQ.x*5.+.3,y*.3-uS*.12)).a;
  if(k<.5){float l=smoothstep(.12,.02,abs(n-.5)+(1.-e)*.06);col=a*(.16+.5*m)+(b*2.+.5)*l;alpha=smoothstep(.1,.3,e+(m-.5)*.5);add=.1;} // crust with glowing cracks
  else if(k<1.5){float q=fract(vQ.x*18.),s=smoothstep(.0,.12,q)*smoothstep(.72,.6,q);alpha=s*smoothstep(.1,.35,e);col=mix(a*1.5,b*.6+1.6,smoothstep(.3,.95,e))*(1.+.5*sin(uS*8.+vQ.x*40.));add=.7;} // running light
  else if(k<2.5){float g=.5+.5*sin(y*44.+n*5.),t=step(.86,lkH(vec2(mod(floor(vQ.x*90.),90.),floor(y*7.))));alpha=smoothstep(.0,.2,e)*(.55+.4*g);col=mix(a,b,y)*(.3+1.*g)+t*1.8;add=.25;} // dust with sparks
  else{vec2 g=vec2(vQ.x*22.,y*1.4-.2),i=vec2(mod(floor(g.x),22.),0.),f=vec2(fract(g.x),g.y);vec2 c=floor(f*vec2(4.,5.));float t=step(.42,lkH(i*7.+c+.5))*step(f.x,.75)*step(0.,f.y)*step(f.y,1.),w=smoothstep(.88,.97,abs(y*2.-1.));
    alpha=max(t*.95,max(w,.22)*smoothstep(1.,.985,abs(y*2.-1.)));col=mix(a*.22,b*1.7+.35,max(t,w)*(.75+.25*sin(uS*3.+i.x)));add=.4;} // signs
  alpha*=on;if(alpha<.01)discard;
  ${FRAG_BLEND}
}`;

/* Solid things that circle: up the funnel in a spiral, on flat courses, or as a wide swarm */
const ORBS = 26;
const ORB_VS = AXIS + /* glsl */`
attribute vec4 aO;uniform vec4 uLa,uLb,uLe;varying vec3 vN,vW;varying vec2 vO;
void main(){
  float f=fract(aO.y+uS*.11*uLe.z),v,r,a=aO.x+uS*(1.9+aO.z*.8)*uLe.z,s=aO.w*.3*uLe.y*smoothstep(.35,.95,uB.w);
  if(uLe.x<.5){v=f*1.12;r=tRad(v)*1.3+.35*uM.z;a+=tTurn(v)*TAU;s*=smoothstep(0.,.1,f)*(1.-smoothstep(.88,1.,f));}
  else if(uLe.x<1.5){float t=floor(aO.y*3.);v=.2+.36*t;r=tRad(v)*1.4+(.5+.12*t)*uM.z;a=aO.x+uS*(1.7-.3*t)*(t>.5&&t<1.5?-1.:1.)*uLe.z;v+=.03*sin(a*2.);}
  else{v=.08+aO.y*1.05+.07*sin(uS*1.3+aO.x*3.);r=tRad(v)*(1.25+.5*aO.z)+uM.z*(.4+.9*aO.z);}
  float sp=uS*(1.6+2.*aO.z)*uLe.z+aO.x*5.;vec3 ax=normalize(vec3(sin(aO.x*3.)*.6,1.,cos(aO.x*5.)*.6)),p=tAxis(v)+vec3(cos(a)*r,0.,sin(a)*r);
  vN=rotAx(normal,ax,sp);vW=p+rotAx(position,ax,sp)*s;vO=vec2(aO.y,.35+.25*sin(uS*4.+aO.x*7.));
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const ORB_FS = GLSL_ORB + /* glsl */`
void main(){vec3 col=orbCol();${FRAG_OUT}}`;

const pull = (p, v, t, w, c, dt) => v + ((t - p) * w - v * c) * dt; // damped spring, returns the new speed
export class Tornado {
  constructor(u, fx) {
    this.fx = fx;
    const uni = this.uni = {
      uTime: u.uTime, uN: W.uNoise, uB: { value: new THREE.Vector4(0, 0, 0, 0) }, uM: { value: new THREE.Vector4(0, 0, 1, 0) }, uT: { value: new THREE.Vector4(0, 6, 0, 0) },
      uS: { value: 0 }, uFace: { value: 0 }, uCol: { value: new THREE.Vector3(1, 0.5, 0.1) }, uT0: { value: new THREE.Vector3(1, 0.4, 0.05) }, uGR: { value: 7 },
      uLc: { value: new THREE.Vector4(3, 0, 0, 0) }, uLd: { value: new THREE.Vector4(0, 0, 1, 0) }, uLe: { value: new THREE.Vector4(0, 1, 1, 0) }, uSg: { value: new THREE.Vector4(0, 6, 1, 0) }, ...lookUniforms(),
    };
    const mesh = (g, m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = o; return x; }, two = { side: THREE.DoubleSide };
    this.shells = { low: SHELLS.low(), medium: SHELLS.medium(), high: SHELLS.high() }; this.shells.ultra = this.shells.high;
    const M = COUNT.ultra, halo = new THREE.BufferGeometry(); halo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1].flatMap(i => [-1, -1, i, 1, -1, i, -1, 1, i, 1, 1, i]), 3)); halo.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
    this.shell = mesh(this.shells.high, blendMat(uni, SHELL_VS, SHELL_FS, two), 24);
    this.gems = mesh(grains(M[0], false), solidMat(uni, GRAIN_VS, GRAIN_FS), 1);
    this.coins = mesh(grains(M[1], true), this.gems.material, 1);
    this.rib = mesh(ribbons(M[2], 5), blendMat(uni, RIB_VS, RIB_FS, two), 25);
    this.ground = mesh(groundGeometry(), blendMat(uni, GROUND_VS, GROUND_FS, two), 21);
    this.halo = mesh(halo, blendMat(uni, HALO_VS, HALO_FS), 22);
    // what a look adds. The small funnels run on the program of the big one, with an axis of their own
    this.twins = [0, 1].map(() => { const v = { ...uni, uB: { value: new THREE.Vector4() }, uM: { value: new THREE.Vector4(0, 0, 0.4, 0) }, uT: { value: new THREE.Vector4(0, 6, 0, 3) }, uS: { value: 0 }, uFace: { value: 0 }, uLc: { value: new THREE.Vector4(3, 0, 0, 0) }, ...lookUniforms() }; const m = mesh(this.shells.low, blendMat(v, SHELL_VS, SHELL_FS, two), 23); m.userData.v = v; return m; });
    const bm = blendMat(uni, BELT_VS, BELT_FS, two); this.belts = [mesh(beltGeometry(0), bm, 23), mesh(beltGeometry(1), bm, 26)];
    this.orbs = orbitSet(ORBS); this.orb = mesh(this.orbs.star, solidMat(uni, ORB_VS, ORB_FS), 1);
    this.extra = [...this.twins, ...this.belts, this.orb]; this.star = 0; this.look = null; this.calm = false; this.q = 'high';
    this.meshes = [this.shell, this.gems, this.coins, this.rib, this.ground, this.halo, ...this.extra];
    this.warm = 3; this.k = 0; this.live = false; this.x = this.z = 0; this.y = 0; this.top = 7; this.mx = this.mz = this.bx = this.bz = 0; this.vx = this.vz = this.wx = this.wz = 0; this.by = 0; this.acc = 0; this.pv = 0; this.c = null; this.big = true;
  }
  setQuality(q) {
    const n = COUNT[q] || COUNT.high; this.shell.geometry = this.shells[q] || this.shells.high;
    this.gems.geometry.instanceCount = n[0]; this.coins.geometry.instanceCount = n[1]; this.rib.geometry.instanceCount = n[2]; this.big = q !== 'low'; this.warm = 3; this.q = q; this.dress();
  }
  // star: which look, 0 is the storm as it was drawn. It changes only between two storms
  wear(star, calm) { this.star = star; this.calm = !!calm; const L = this.look = stormLook(star); wear(this.uni, L); for (const m of this.twins) wear(m.userData.v, L, true); this.dress(); }
  dress() {
    const L = this.look, u = this.uni, low = this.q === 'low', still = this.calm ? 0.35 : 1;
    if (!L) u.uLc.value.set(3, 0, 0, 0); else { u.uLc.value.set(L.arms, L.waist, L.beads, this.calm ? 0 : L.bolts); u.uLd.value.set(low ? Math.min(1, L.belts) : L.belts, L.belt, still, 0); u.uLe.value.set(L.path, L.big, still, 0); this.orb.geometry = this.orbs[L.shape]; this.orb.geometry.instanceCount = low ? Math.min(8, L.orbs) : L.orbs; }
    this.nt = !L || low ? 0 : this.q === 'medium' ? Math.min(1, L.twins) : L.twins; this.nb = !!L && L.belts > 0; u.uSg.value.set(L ? L.sign : 0, L ? L.fold : 6, still * 0.5, 0);
  }
  set(o) {
    const k = o.k != null ? clamp01(o.k) : o.on ? 1 : 0;
    if (o.x != null && Number.isFinite(o.x + o.z)) { this.x = o.x; this.z = o.z; if (o.y != null) this.y = o.y; if (o.top != null) this.top = o.top; }
    if (o.color && o.color !== this.c) { this.c = o.color; const c = col(o.color); this.tint(c); }
    if (k > 0 && !this.live) { if ((o.star | 0) !== this.star || !!o.calm !== this.calm) this.wear(o.star | 0, o.calm); this.live = true; this.bx = this.mx = this.x; this.bz = this.mz = this.z; this.vx = this.vz = this.wx = this.wz = 0; this.by = this.y; this.acc = 0; this.uni.uS.value = rnd(0, 40); }
    this.k = k; if (k <= 0) this.live = false;
  }
  // uT0: the ore colour with its saturation pushed, so that pale ores do not wash the fire out
  tint(c) {
    const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11, m = Math.max(c.r, c.g, c.b, 0.05), f = v => Math.max(0.01, l + (v - l) * 1.9), g = Math.max(0.55, m) / m * 0.8;
    this.uni.uCol.value.set(c.r, c.g, c.b); this.uni.uT0.value.set(f(c.r) * g, f(c.g) * g, f(c.b) * g);
  }
  update(now, dt, camera, ground, k) {
    const on = this.k > 0.002, vis = on || this.warm > 0, u = this.uni;
    for (const m of this.meshes) m.visible = vis;
    if (this.halo.visible && !this.big && this.warm <= 0) this.halo.visible = false;
    if (this.warm <= 0) { this.twins[0].visible = on && this.nt > 0; this.twins[1].visible = on && this.nt > 1; this.belts[0].visible = this.belts[1].visible = on && this.nb; this.orb.visible = on && !!this.look; }
    if (this.warm > 0) this.warm--;
    if (!vis) return;
    dt = Math.min(dt, 0.05);
    // foot and belly hang on springs, so the funnel leans back when it is dragged and whips when it stops
    this.wx = pull(this.mx, this.wx, this.x, 130, 15, dt); this.wz = pull(this.mz, this.wz, this.z, 130, 15, dt); this.mx += this.wx * dt; this.mz += this.wz * dt;
    this.vx = pull(this.bx, this.vx, this.x, 28, 6.4, dt); this.vz = pull(this.bz, this.vz, this.z, 28, 6.4, dt); this.bx += this.vx * dt; this.bz += this.vz * dt;
    const dx = this.bx - this.x, dz = this.bz - this.z, d = Math.hypot(dx, dz); if (d > 3) { this.bx = this.x + dx / d * 3; this.bz = this.z + dz / d * 3; }
    const e = camera.matrixWorld.elements, ax = e[12] - this.bx, az = e[14] - this.bz, al = 1.9 / Math.hypot(ax, az, 0.01), g0 = ground(this.bx, this.bz), gy = this.y + Math.max(g0, g0 + (ground(this.bx + ax * al, this.bz + az * al) - g0) * 0.75) - ground(this.x, this.z); this.by += (gy - this.by) * Math.min(1, dt * 9);
    const H = Math.max(2.2, this.top - this.by), w = (1.04 + 0.24 * clamp01((H - 3) / 4.5)) * (this.look ? this.look.big : 1);
    u.uS.value = (u.uS.value + dt * (0.55 + 0.45 * this.k)) % 600;
    u.uB.value.set(this.bx, this.by, this.bz, this.k); u.uM.value.set(this.mx, this.mz, w, 0); u.uT.value.set(this.x, this.by + H, this.z, Math.min(H, 4.6));
    u.uFace.value = Math.atan2(az, ax); u.uGR.value = 6.6 * w;
    const g = this.ground.geometry, q = g.attributes.q.array, y = g.attributes.gy, R = u.uGR.value; for (let i = 0; i < y.count; i++) y.array[i] = ground(this.bx + q[i * 2] * R, this.bz + q[i * 2 + 1] * R); y.needsUpdate = true;
    if (on) for (let i = 0; i < this.nt; i++) this.twin(i, ax, az, w, H, ground);
    if (on && dt > 0) this.tear(now, dt, ground, k, w);
  }
  // a small funnel runs around the big one, far enough to be seen on its own
  twin(i, ax, az, w, H, ground) {
    const m = this.twins[i], v = m.userData.v, s = this.uni.uS.value, a = s * (this.calm ? 0.35 : 1.15) + i * 3.4 + 0.6, R = w * (3.7 + 0.5 * Math.sin(s * 0.9 + i * 2)), ca = Math.cos(a), sa = Math.sin(a), x = this.bx + ca * R, z = this.bz + sa * R, y = ground(x, z) + 0.05, h = Math.max(1.6, (this.by + H * 0.9 - y) * (0.8 - 0.13 * i)), q = w * (0.5 - 0.07 * i);
    v.uB.value.set(x, y, z, this.k); v.uM.value.set(this.mx + ca * R * 0.95 + sa * w * 0.5, this.mz + sa * R * 0.95 - ca * w * 0.5, q, 0); v.uT.value.set(this.x + ca * w * 4, y + h, this.z + sa * w * 4, h * 0.5);
    v.uS.value = (s * 1.25 + i * 7.3 + 3) % 600; v.uFace.value = Math.atan2(az, ax); m.renderOrder = (ca * ax + sa * az) > 0 ? 27 : 23;
  }
  // loose ore, molten rock and dust kicked out around the foot
  tear(now, dt, ground, k, w) {
    const P = this.fx.P, c = this.uni.uCol.value, R = Math.random, L = this.look;
    this.acc = Math.min(8, this.acc + dt * 64 * k * this.k);
    while (this.acc >= 1) {
      this.acc--; const a = R() * TAU, q = rnd(0.7, 1.9) * w, ca = Math.cos(a), sa = Math.sin(a), x = this.bx + ca * q, z = this.bz + sa * q, y = ground(x, z) + 0.15, t = rnd(4, 8), out = rnd(0.5, 3.5), kind = R();
      const vx = -sa * t + ca * out, vz = ca * t + sa * out;
      if (kind < 0.34) { const v = rnd(0.8, 1.25), l = R() < 0.25 ? 0.6 : 0; P.gem.add(x, y, z, now, vx * 0.7, rnd(4, 9), vz * 0.7, rnd(0.7, 1.2), (c.x + (1 - c.x) * l) * v, (c.y + (1 - c.y) * l) * v, (c.z + (1 - c.z) * l) * v, 0, rnd(0.16, 0.32), 0, 17, 0.5, R(), ground(this.bx, this.bz) - 0.4, 0.3, rnd(-12, 12), true); }
      else if (kind < 0.5) { const g = rnd(0.13, 0.22); P.blob.add(x, y, z, now, vx * 0.8, rnd(4, 8), vz * 0.8, rnd(0.7, 1.1), g * 1.3, g * 0.62, g * 0.9, R() < 0.5 ? 0.95 : 0.4, rnd(0.14, 0.34), 0, 17, 0.4, R(), 0, 0, rnd(-9, 9), true); }
      else if (kind < 0.86) { const g = rnd(0.07, 0.13); P.puff.add(x, y, z, now, vx * 0.6, rnd(0.8, 2.6), vz * 0.6, rnd(0.5, 0.95), L ? g * (0.5 + L.a[0] * 1.3) : g * 1.9, L ? g * (0.5 + L.a[1] * 1.3) : g * 0.8, L ? g * (0.5 + L.a[2] * 1.3) : g * 0.8, rnd(0.7, 1.25), rnd(0.2, 0.36) * w, rnd(0.36, 0.62) * w, -1, 1.8, R(), 0, 0, 0.03, true); }
      else P.glow.add(x, y, z, now, vx * 1.3, rnd(4, 10), vz * 1.3, rnd(0.4, 0.8), L ? L.b[0] * 1.9 + 0.35 : 2.3, L ? L.b[1] * 1.9 + 0.35 : 1.05, L ? L.b[2] * 1.9 + 0.35 : 0.2, 1, rnd(0.12, 0.2), 0.04, 9, 0.8, R(), 0, 0, GLOW.STREAK, true);
    }
  }
}

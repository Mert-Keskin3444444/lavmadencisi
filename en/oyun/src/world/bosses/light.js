import * as T from 'three';
import { U, propMaterial } from '../lit.js';
import { GLSL_LIB, FRAG_BLEND, blendMat } from '../../fx/common.js';

// Everything that shines around a guardian: the body shader (cracks, eyes, heart, melting coat, breaking apart) and four see-through meshes.
export function bodyMaterial(u) {
  const vary = 'varying vec4 vFx;', un = 'uniform float uBreak,uCrack,uDmg,uBlaze,uMelt,uHurt,uRimK,uVs,uFade;uniform float uK[12];uniform vec3 uGlow,uRim;';
  // pieces fly away from the middle, turn, fall and sink; every one starts at its own moment
  const BREAK = `if(uBreak>0.){vec3 c=aCh.xyz*16.;float s=aCh.w,tt=max(0.,uBreak-s*.32);if(tt>0.){
vec3 d=normalize(c-vec3(0.,3.4,-.6)+vec3(s-.5,.35,fract(s*7.)-.5)*1.6),ax=normalize(vec3(fract(s*13.)-.5,fract(s*29.)-.5,fract(s*41.)-.5)+.001);float g=tt*(3.+6.*fract(s*17.)),q=cos(g),e=sin(g),v=5.+7.*fract(s*23.);
vec3 p=(transformed-c)*(1.-smoothstep(.7,1.7,tt));p=p*q+cross(ax,p)*e+ax*dot(ax,p)*(1.-q);transformed=c+p+d*v*tt*(1.-tt*.18)+vec3(0.,(3.+5.*fract(s*31.))*tt-8.5*tt*tt,0.);}}`;
  const m = propMaterial({
    key: 'boss', gain: .8, uniforms: u, vp: 'attribute vec4 aCol,aCh;uniform float uTime;' + vary + un,
    vm: `vColor=aCol.rgb*aCol.rgb;vMat=vec4(aMat.xy,aMat.z*6.,aMat.w*17.);vFx=vec4(aCh.w,aCol.a,0.,0.);
if(vMat.w>6.5&&vMat.w<7.5){float fl=smoothstep(0.,1.6,vMat.z);transformed+=vec3(sin(uTime*7.+position.y*2.3+position.x*3.),sin(uTime*9.+position.x*2.)*.7,cos(uTime*6.+position.y*2.+position.z))*.11*fl;}` + BREAK,
    fp: vary + un,
    fe: `int id=int(vMat.w+.5);em*=uK[id];if(id==1)em*=.62;if(id==2){vec2 hu=vLoc.xy*.15+vLoc.z*.06;float hn=textureLod(uNoise,hu+vec2(uTime*.021,-uTime*.034),1.).r,hm=textureLod(uNoise,hu*1.6+vec2(-uTime*.03,uTime*.017),1.).b;em*=.2+.8*(1.-smoothstep(.02,.34,hn))+.45*hm*hm;}vec3 vw0=normalize(vViewPosition);float fr=1.-clamp(dot(normal,vw0),0.,1.);
vec3 cr=abs(cross(dFdx(vLoc),dFdy(vLoc)));vec2 cu=cr.x>cr.y&&cr.x>cr.z?vLoc.zy:cr.y>cr.z?vLoc.xz:vLoc.xy;vec4 nz=textureLod(uNoise,cu*uVs,1.);
if(id==7)em*=.55+.9*textureLod(uNoise,vec2(vLoc.x*.13+vLoc.z*.09,vLoc.y*.1-uTime*.35),1.).b;
if(id==9){float fc=nz.g;em=em*(.35+.5*fc*fc+1.5*fr*fr);diffuseColor.rgb*=.8+.5*fc;}
if(id==8){vec3 q=vLoc*3.4,i=floor(q);float h=fract(sin(dot(i,vec3(12.98,78.23,37.71)))*43758.5);vec2 o=vec2(fract(h*31.),fract(h*57.))-.5;float st=(1.-smoothstep(.0,.26,length(fract(q)-.5-vec3(o,o.x)*.5)))*step(.72,h);
totalEmissiveRadiance+=mix(vec3(.75,.85,1.),uGlow,fract(h*9.))*st*(1.4+1.2*sin(uTime*(1.+3.*fract(h*77.))+h*40.))+uGlow*pow(nz.b,3.)*.5;}
float cw=(vFx.y+uDmg*step(em,.6))*uCrack+uBlaze;if(cw>.004){float ln=(1.-smoothstep(cw*.35,cw,nz.r))*step(.0015,cw);float hot=1.-smoothstep(0.,cw*.5,nz.r);
totalEmissiveRadiance+=mix(uGlow*uGlow,uGlow*.55+vec3(.45,.4,.32),hot)*ln*(1.9+.8*sin(uTime*2.6+nz.a*9.+vLoc.y*1.3))*(.8+uBlaze*9.);}
{float ml=1.-smoothstep(uMelt-.9,uMelt+.9,vLitP.y+(nz.b-.5)*2.6);if(ml>0.){diffuseColor.rgb*=1.-ml*.8;float lm=.45+.75*clamp(litN.y*.6+litN.z*.35+.35,0.,1.);vec3 la=uLavaA/max(1.,dot(uLavaA,vec3(.5)));totalEmissiveRadiance+=mix(uLavaB*.55,mix(uLavaB,la,.6)*1.25,smoothstep(.45,1.,nz.a*ml+.12*ml))*ml*lm*(1.+fr*.8);}}
totalEmissiveRadiance+=uRim*(fr*fr*fr)*(.3+.7*clamp(litN.y*.7+.5,0.,1.))*uRimK*(1.-uBlaze*3.);
totalEmissiveRadiance+=(uGlow*.7+.5)*uHurt*(.22+.9*fr*fr);`,
  }, {});
  const pars = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { pars.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('uniform vec3 uLavaLight,uFogA,uFogB;', 'uniform vec3 uLavaLight,uFogA,uFogB,uLavaA,uLavaB;uniform sampler2D uNoise;'); };
  // own depth material: skinned, and it breaks apart with the body
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (s) => { s.uniforms.uBreak = u.uBreak; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCh;uniform float uBreak;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BREAK); }; depth.customProgramCacheKey = () => 'bossdepth';
  return { mat: m, depth };
}

// wings, discs, flames, shields and beams; moves with the same bones as the body
export const veilMaterial = (u) => blendMat({ ...u, uTime: U.uTime, uNoise: U.uNoise }, /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aCol;attribute vec3 aV;varying vec4 vC;varying vec3 vV,vN,vW,vP;uniform float uTime;
void main(){vC=vec4(aCol.rgb*aCol.rgb,aCol.a);vV=aV;vP=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
 float kd=floor(aV.z+.01);if(kd==2.)transformed+=vec3(sin(uTime*6.+position.y*2.),sin(uTime*8.+position.x*3.)*.6,cos(uTime*5.+position.y*2.+position.z))*.2*smoothstep(0.,1.,aV.y);
#include <skinning_vertex>
 vN=normalize(normalMatrix*objectNormal);vec4 mv=modelViewMatrix*vec4(transformed,1.);vW=-mv.xyz;gl_Position=projectionMatrix*mv;}`, /* glsl */`
varying vec4 vC;varying vec3 vV,vN,vW,vP;uniform float uTime,uVeil,uHurt;uniform float uK[12];uniform sampler2D uNoise;
void main(){int kd=int(vV.z+.01);float ch=fract(vV.z+.01)*10.;float g=uK[int(ch+.3)];vec3 col=vC.rgb;float alpha=vC.a,add=0.;float fr=1.-abs(dot(normalize(vN),normalize(vW)));
 if(kd==0){float vn=textureLod(uNoise,vec2(vV.x*.55+.1,vV.y*.4),1.).r;float ln=1.-smoothstep(.03,.12,vn);col=col*(.55+.7*vV.y+.7*fr)+col*ln*1.5*g;alpha*=.72+.5*ln+fr*.3;add=.35;}
 else if(kd==1){float r=vV.y;vec4 n=textureLod(uNoise,vec2(vV.x*2.-uTime*.11/(.35+r),r*.55+.2),0.);vec4 m=textureLod(uNoise,vec2(vV.x*3.-uTime*.2/(.35+r),r*1.4),1.);float b=smoothstep(.25,.85,n.b*.6+m.a*.55);float ed=smoothstep(0.,.1,r)*(1.-smoothstep(.55,1.,r));col=mix(col,vec3(1.,.93,.82),(1.-smoothstep(0.,.32,r))*.75)*(.35+1.9*b)*g;alpha*=ed*(.25+.75*b);add=.8;}
 else if(kd==2){float n=textureLod(uNoise,vec2(vV.x*1.+ch*.13,vV.y*.42-uTime*.62),1.).b*.65+textureLod(uNoise,vec2(vV.x*2.+.3,vV.y*.8-uTime*1.1),1.).a*.35;float f=smoothstep(vV.y*.6+.02,vV.y*.6+.26,n+.14*(1.-vV.y));col=mix(col,vec3(1.,.9,.55),smoothstep(.55,.0,vV.y)*.8*f)*1.7*g;alpha*=f*smoothstep(1.,.82,vV.y);add=.85;}
 else if(kd==3){float n=textureLod(uNoise,vV.xy*.8,1.).r;float ln=1.-smoothstep(.02,.1,n);float sc=pow(.5+.5*sin(vP.y*3.-uTime*3.),6.);col=col*(.3+1.2*fr*fr+ln*.9+sc*.5)*g;alpha*=.3+.7*fr+ln*.4+uHurt*.6;add=.7;}
 else{float e=1.-abs(vV.x*2.-1.);col=col*(.6+1.2*e)*g;alpha*=e*e*(1.-vV.y)*clamp(g,0.,1.);add=.95;}
 col+=uHurt*.4;alpha=clamp(alpha*uVeil,0.,1.);if(alpha<.003)discard;
${FRAG_BLEND}}`, { side: T.DoubleSide });

// camera-facing glows, embers, smoke and shock rings, all in one instanced draw
export function createSparks(max) {
  const quad = new T.InstancedBufferGeometry(); quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new Float32Array(max * 12), buf = new T.InstancedInterleavedBuffer(data, 12, 1).setUsage(T.DynamicDrawUsage); ['iP', 'iC', 'iK'].forEach((n, i) => quad.setAttribute(n, new T.InterleavedBufferAttribute(buf, 4, i * 4))); quad.instanceCount = 0;
  const mat = blendMat({ uTime: U.uTime, uNoise: U.uNoise }, /* glsl */`${GLSL_LIB}
attribute vec4 iP,iC,iK;varying vec2 q;varying vec4 vC;varying vec3 vK;
void main(){q=position.xy;vC=iC;vK=iK.xyw;float c=cos(iK.y),s=sin(iK.y);vec2 p=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*iP.w;vec4 mv=viewMatrix*vec4(iP.xyz,1.);
 mv.xy+=p;gl_Position=biased(mv,iK.w);}`, /* glsl */`
varying vec2 q;varying vec4 vC;varying vec3 vK;uniform float uTime;uniform sampler2D uNoise;
void main(){float d=length(q);if(d>1.)discard;vec3 col=vC.rgb;float alpha=vC.a,add=1.;int k=int(vK.x+.5);
 if(k==0){float g=1.-d;g*=g*g;col=mix(col,vec3(1.),g*.35);alpha*=g;}
 else if(k==1){float g=1.-d;float st=max(0.,1.-abs(q.x*q.y)*70.)*g*g;g=g*g*g*g;col=mix(col,vec3(1.),smoothstep(.1,.6,g));alpha*=clamp(g*1.3+st*.55,0.,1.);}
 else if(k==2){float g=1.-smoothstep(.25,1.,d);col=mix(col,vec3(1.,.95,.8),(1.-smoothstep(0.,.45,d))*.8)*1.5;alpha*=g;}
 else if(k==3){float n=textureLod(uNoise,q*.16+vK.y*.37+.5,1.).b;float g=smoothstep(1.,.35,d+.55*(n-.5));col*=.55+.8*n+.25*q.y;alpha*=g;add=.12;}
 else if(k==4){float g=exp(-pow((d-.82)*11.,2.));col=col*(.6+g);alpha*=g;}
 else{float g=step(abs(q.x)*1.9+abs(q.y),1.);col*=.8+.9*step(0.,q.x+q.y*.4);alpha*=g;add=.35;}
 if(alpha<.004)discard;
${FRAG_BLEND}}`);
  const mesh = new T.Mesh(quad, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; return { mesh, data, buf, quad };
}

// shafts of light out of the cracks
export function createRays(n, u) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const d = new Float32Array(n * 4); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const a = (i + r() * .7) / n * 6.283 * 3, y = -.35 + 1.3 * i / n; d.set([Math.cos(a) * Math.sqrt(1 - Math.min(.9, y * y)), y, Math.sin(a) * Math.sqrt(1 - Math.min(.9, y * y)) * .8 + .2, r()], i * 4); } g.setAttribute('iD', new T.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, blendMat({ ...u, uTime: U.uTime }, /* glsl */`
attribute vec4 iD;uniform vec3 uHeart;uniform float uRay,uTime;varying vec2 q;varying float vA;
void main(){vec3 d=normalize(iD.xyz);float a=uTime*.35*(iD.w-.5);d.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xz;float k=clamp(uRay*1.6-iD.w*.6,0.,1.2);
 vec3 o=(viewMatrix*vec4(uHeart,1.)).xyz,v=mat3(viewMatrix)*d;vec3 s=normalize(cross(v,normalize(o)));float L=(9.+10.*fract(iD.w*7.3))*k,w=(.4+.9*fract(iD.w*3.1))*(.25+position.y*2.1)*min(k*2.,1.);
 vec3 p=o+v*L*position.y+s*position.x*w;q=position.xy;vA=min(k*1.5,1.)*(.55+.45*sin(uTime*(9.+iD.w*14.)+iD.w*40.));p.z+=1.6;gl_Position=projectionMatrix*vec4(p,1.);}`, /* glsl */`
varying vec2 q;varying float vA;uniform vec3 uGlow;void main(){float e=1.-abs(q.x);float alpha=e*(1.-q.y)*(1.-q.y*.6)*vA*.9,add=1.;vec3 col=mix(uGlow,vec3(1.,.97,.9),(1.-q.y)*.7*e)*1.6;if(alpha<.003)discard;
${FRAG_BLEND}}`, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; return m;
}

// the lava around the body: it bulges, bursts into a crown and keeps rippling
export function createPool(u) {
  const S = 56, R = 12, P = [], I = []; for (let j = 0; j <= R; j++) for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2 + (j & 1) * .08, r = 7.6 * Math.pow(j / R, 1.1); P.push(Math.cos(a) * r, 0, Math.sin(a) * r * .82); } for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; I.push(a, a + S, b, b, a + S, b + S); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new T.Mesh(g, blendMat({ ...u, uTime: U.uTime, uNoise: U.uNoise, uLavaA: U.uLavaA, uLavaB: U.uLavaB, uLavaY: U.uLavaY }, /* glsl */`
uniform float uTime,uBulge,uWave,uWaveK,uLavaY;varying vec3 vP;varying float vH;
void main(){vec3 p=position;float r=length(p.xz),a=atan(p.z,p.x);float j=.5+.3*sin(a*11.+sin(a*4.)*2.)+.2*sin(a*23.+1.);
 float h=uBulge*2.9*exp(-r*r*.11)*(1.+.12*sin(uTime*11.+a*5.+r*3.));float w=uWave*7.+(1.-uWaveK)*1.6;h+=uWaveK*exp(-pow((r-1.6-w)*1.15,2.))*exp(-uWave*2.6)*step(.0001,uWave)*(1.2+3.2*j);
 p.xz*=1.+exp(-pow((r-1.6-w)*1.15,2.))*exp(-uWave*2.)*.22*j;vH=h;vP=vec3(p.x,r,p.z);vec4 mp=modelMatrix*vec4(p,1.);mp.y=uLavaY+.07+h;gl_Position=projectionMatrix*viewMatrix*mp;}`, /* glsl */`
varying vec3 vP;varying float vH;uniform float uTime,uPool;uniform vec3 uLavaA,uLavaB,uGlow;uniform sampler2D uNoise;
void main(){float r=vP.y;vec4 n=textureLod(uNoise,vP.xz*.11+vec2(uTime*.02,-uTime*.015),1.);float rp=.5+.5*sin(r*3.4-uTime*3.2+n.b*5.);rp*=rp;rp*=rp;float hot=smoothstep(.1,1.6,vH);
 float f=(1.-smoothstep(3.2,7.2,r+(n.a-.5)*2.4));float alpha=clamp(f*(.22+.6*rp)+hot,0.,1.)*uPool,add=.45*(1.-hot);vec3 col=mix(uLavaB*1.25,mix(uLavaA,uGlow,.3)*1.5,clamp(rp*.8+hot*.6*n.a+.25*n.b,0.,1.));if(alpha<.004)discard;
${FRAG_BLEND}}`, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; return m;
}

// soft dark halo behind the body: lifts the figure off the busy rock wall and carries its colour
export function createHalo(u) {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), blendMat({ ...u, uTime: U.uTime }, `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
varying vec2 q;uniform vec3 uGlow;uniform float uHalo,uTime,uRageK;void main(){float d=length(q);if(d>1.)discard;float a=atan(q.y+.35,q.x);float r=.5+.5*sin(a*9.+uTime*.35)*sin(a*5.-uTime*.23);float g=1.-d;g*=g;float alpha=smoothstep(1.,.3,d)*.78*uHalo;
 vec3 c=uGlow*uGlow*(g*(.3+.3*r)*(1.+uRageK*.6+.15*uRageK*sin(uTime*6.)));gl_FragColor=vec4(c*uHalo/max(alpha,.02),1.);vec3 col=c*uHalo/max(alpha,.02);float add=0.;
${FRAG_BLEND}}`)); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; return m;
}

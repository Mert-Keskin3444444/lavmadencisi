import * as T from 'three';
import { U, MAP, LIT_PARS } from './lit.js';
import { FALLS, fallGeo, fallX } from './terrain.js';
import { POS } from '../config.js';
import { ST } from './regions/stage.js';
import { SKIN } from './eruption.js';

const PARS = LIT_PARS + /* glsl */`
uniform sampler2D uNoise,uMound;uniform float uFlow,uMoundOn;uniform vec3 uLavaA,uLavaB,uLavaC;uniform vec4 uFallP[3];
vec3 lavaRamp(float t){
 vec3 c=mix(uLavaC*1.1,uLavaB*uLavaB*.5+uLavaC*.8,smoothstep(.1,.4,t));
 c=mix(c,uLavaB*1.25,smoothstep(.34,.6,t));
 c=mix(c,mix(uLavaB,uLavaA,.55)*1.7,smoothstep(.56,.8,t));
 c=mix(c,uLavaA*2.0,smoothstep(.8,1.12,t));
 return c+uLavaA*vec3(1.,.9,.7)*smoothstep(1.15,1.6,t)*1.1;}
vec3 iceRamp(float crack,float n,float id){
 vec3 c=mix(vec3(.015,.11,.34),vec3(.08,.36,.72),smoothstep(.15,.8,n)*.75+id*.3);
 c=mix(c,vec3(.75,.93,1.),smoothstep(.66,.9,n)*.45);
 return c+vec3(.12,.9,1.7)*crack*1.5;}
`;

export const LAVA = 0, GOLD = 1, FLOES = 2, SLIME = 3, WATER = 4, GALAXY = 5, PRISM = 6, VEINS = 7, SOLAR = 8, HEX = 9, WHIRL = 10, RAINY = 11;
const DIM = { [GOLD]: '.4', [PRISM]: '.42', [GALAXY]: '.45', [SOLAR]: '.5', [WATER]: '.35', [RAINY]: '.35' };
// What else can fill the crater. Same samples as the lava, another reading of them: n large cells (r edge, g id, b soft), s fine cells, hot the lava heat
const LAKES = /* glsl */`uniform float uFallG,uBeat,uVar,uFlash;uniform vec3 uTA,uRockA,uRockB,uRockC,uRockD;
vec2 hsh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
#define MID (p-vec2(-2.2,.6))
#if LAKE==1
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 float h=n.b*1.5+s.b*.5+big*.8,w=sin(h*13.+uFlow*.55)*.5+.5,w2=sin(h*21.-uFlow*.4+s.a*2.)*.5+.5;
 vec3 c=mix(uLavaC*1.15,uLavaB*.72,smoothstep(.0,.5,w));c=mix(c,uLavaB*1.18,smoothstep(.45,.75,w));c=mix(c,uLavaA*1.55,smoothstep(.8,.99,w)*(.45+.55*w2));
 c+=uLavaA*1.3*smoothstep(.93,1.,w2)*smoothstep(.6,.9,w);vec2 g=p*3.2,gi=floor(g),gh=hsh(gi);float tw=pow(.5+.5*sin(uTime*1.8+gh.x*60.),14.);c+=uLavaA*2.4*step(.8,gh.y)*tw*smoothstep(.3,.0,length(g-gi-.5-(gh-.5)*.5));
 return c+uLavaA*(rim*.5*(.4+s.a)+shore*.35*s.a+fallH*.5*s.a);}
#elif LAKE==2
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec2 q=MID;float a=uFlow*.012,ca=cos(a),sa=sin(a);q=mat2(ca,-sa,sa,ca)*q;vec4 f=texture2D(uNoise,q*.058+.31),f2=texture2D(uNoise,q*.058+.31+vec2(-.007,.006)),fine=texture2D(uNoise,q*.21);
 float w=.10+.10*smoothstep(.35,.8,big)+rim*.34+shore*.16+fallH*.2,cr=1.-smoothstep(w,w+.05,f.r);
 vec3 l=lavaRamp(hot+.16+.2*smoothstep(w,0.,f.r));
 vec3 ice=mix(vec3(.16,.42,.72),vec3(.72,.9,1.),smoothstep(w,w+.34,f.r)*.75+fine.b*.25);ice*=.78+.3*f.g;ice+=vec3(.5,.7,.85)*clamp((f.r-f2.r)*5.,-.3,.6);ice=mix(ice,vec3(.95,.98,1.),smoothstep(.5,.75,fine.b+f.g*.25)*.6);
 ice+=uLavaLight*(.75*smoothstep(w+.2,w,f.r)+.06);ice*=.92-.16*smoothstep(.06,.0,fine.r);return mix(ice,l,cr);}
#elif LAKE==3
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 float h=n.b*.9+s.b*.35+big*.5,b=abs(fract(h*3.2+uFlow*.02)-.5)*2.;vec3 c=mix(uLavaC*1.6,uLavaB*.5,smoothstep(.15,.7,b));c=mix(c,uLavaB*1.05,smoothstep(.6,.92,b));c+=uLavaA*.55*smoothstep(.93,1.,b);
 for(int i=0;i<2;i++){float f=float(i),sc=.42+f*.38;vec2 q=p*sc+f*7.3+vec2(uFlow*.006,0.),ci=floor(q),k=hsh(ci+f*31.);float t=fract(uFlow*(.07+k.x*.09)+k.y);vec2 d=q-ci-.5-(k-.5)*.42;float l=length(d),r=(.1+.24*k.x)*smoothstep(0.,.5,t)*step(t,.86);float on=step(.45,k.y);
  float in1=smoothstep(r,r-.03,l)*on*step(.02,r);vec3 bc=mix(uLavaB*.75,uLavaA*1.05,smoothstep(.2,1.,l/max(r,.01)));bc+=uLavaA*1.6*smoothstep(.09,.02,length(d-vec2(-.3,-.35)*r));c=mix(c,bc,in1*.85);float pr=.1+.24*k.x+(t-.86)*1.6;c+=uLavaA*1.2*on*step(.86,t)*smoothstep(.05,.0,abs(l-pr))*(1.-(t-.86)*7.);}
 return c+uLavaA*(rim*.45*(.3+s.a)+shore*.3*s.a+fallH*.35*s.a);}
#elif LAKE==4
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec2 w=(n.ba-.5)*.05;float c1=texture2D(uNoise,p*.078+w+vec2(uFlow*.009,uFlow*.004)).r,c2=texture2D(uNoise,p*.078-w+vec2(.37-uFlow*.007,.2+uFlow*.006)).r,c3=texture2D(uNoise,p*.17+w*2.+vec2(-uFlow*.012,uFlow*.009)).r;
 float ca=1.-smoothstep(0.,.36,min(c1,c2)),cb=1.-smoothstep(0.,.3,min(c1,c3));vec3 c=mix(uLavaC*1.2,uLavaB*.62,.25+.6*smoothstep(.25,.8,big));c+=uLavaB*ca*.5+uLavaA*(ca*ca*ca*.5+cb*cb*ca*.45);
 float r=length(MID*vec2(1.,1.08));float fo=smoothstep(.4,.74,s.a+(1.-smoothstep(0.,.35,s.r))*.5-.55+max(rim*.8,shore*1.1)+.12*sin(r*2.4-uTime*1.4+n.b*6.));c=mix(c,uLavaA*.95,fo*.62);
 #ifdef RAIN
 for(int i=0;i<2;i++){float f=float(i);vec2 q=p*(1.1+f*.5)+f*3.7,ci=floor(q),k=hsh(ci+f*19.+floor(uTime*1.3+hsh(ci).x));float t=fract(uTime*1.3+hsh(ci).x);float l=length(q-ci-.5-(k-.5)*.5);c+=uLavaA*smoothstep(.06,.0,abs(l-t*.42))*(1.-t)*.6*step(.35,k.y);}c+=uLavaA*uFlash*(.25+ca*.8);
 #endif
 return c+uLavaA*fallH*.5*s.a;}
#elif LAKE==5
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec2 q=MID*vec2(1.,1.1);float r=length(q),a=atan(q.y,q.x)+log(r+.6)*2.1-uFlow*.055;vec4 g=texture2D(uNoise,vec2(a*.318,log(r+1.)*.42-uFlow*.004)),g2=texture2D(uNoise,vec2(a*.955,log(r+1.)*1.1));
 float arm=.5+.5*sin(a*2.);arm=smoothstep(.15,1.,arm*.75+g.b*.6-.12);float d=arm*(.4+.9*g2.a);vec3 c=uLavaC*1.4+uLavaB*d*d*1.15+uTA*arm*g.b*.22;c+=uLavaA*pow(d,4.)*1.25;c*=1.-.55*smoothstep(.55,.75,g2.b)*(1.-d);
 for(int i=0;i<2;i++){float f=float(i);vec2 k=q*(1.7+f*1.9),ci=floor(k);float h=h1(ci+f*9.);vec2 o=(vec2(h1(ci+3.),h1(ci+5.))-.5)*.7;c+=mix(uLavaA,vec3(1.),.5)*step(.72-.1*f,h)*smoothstep(.13,.0,length(k-ci-.5-o))*(.7+.6*sin(uTime*(1.+h*3.)+h*70.))*(1.7-f*.5);}
 return c+uLavaA*(rim*.55*(.4+s.a)+shore*.28*s.a)+uLavaB*exp(-max(r-6.,0.)*.7)*.35;}
#elif LAKE==6
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec4 f=texture2D(uNoise,p*.062+.17),f2=texture2D(uNoise,p*.062+.17+vec2(-.006,.005)),k=texture2D(uNoise,p*.15+.4);vec3 V=normalize(cameraPosition-vLitP);float ph=f.g*6.+k.g*1.5+V.x*4.+p.x*.09+p.y*.06+uFlow*.05;
 vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+ph*.55));vec3 c=mix(uLavaC*1.3,uLavaB*.6,f.g*.7+k.g*.3);c=mix(c,ir*mix(uLavaB,uLavaA,.5),.42);float gl=pow(.5+.5*sin(ph*4.+uFlow*.35),6.);c+=uLavaA*gl*.55+vec3(.6)*clamp((f.r-f2.r)*4.,-.12,.4);
 float e=1.-smoothstep(.02,.085,f.r),e2=1.-smoothstep(.0,.05,k.r);c=mix(c,uLavaA*(1.15+.5*sin(uFlow*.6+f.g*20.+big*8.)),e);c+=uLavaA*e2*.22;return c+uLavaA*(rim*.4*(.4+s.a)+shore*.25*s.a);}
#elif LAKE==7
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 float r=length(MID),pu=pow(.5+.5*sin(r*1.1-uFlow*1.9),8.);vec4 v=texture2D(uNoise,p*.05+(n.ba-.5)*.05),v2=texture2D(uNoise,p*.12+(n.ba-.5)*.04+.3);float e=1.-smoothstep(.015,.1,v.r),e2=1.-smoothstep(.01,.075,v2.r);
 vec3 c=mix(uLavaC*1.4,uLavaB*.36,smoothstep(.1,.7,v.r)*.6+n.b*.4);c+=uLavaB*.22*smoothstep(.3,.0,abs(v.r-.32));c=mix(c,uLavaB*(.85+uBeat*.7),e2*.75);c=mix(c,mix(uLavaB*1.1,uLavaA*1.5,.35+.65*pu)*(1.+uBeat*.5),e);c+=uLavaB*pu*.22;
 return c+uLavaA*(rim*.4*(.4+s.a)+shore*.3*s.a+fallH*.35*s.a);}
#elif LAKE==8
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec4 g=texture2D(uNoise,p*.13+(n.ba-.5)*.09+vec2(uFlow*.004,0.)),g2=texture2D(uNoise,p*.13+(n.ba-.5)*.09+.43-vec2(0.,uFlow*.005));float m=.5+.5*sin(uFlow*.4+big*9.);float e=mix(g.r,g2.r,smoothstep(.2,.8,m));
 float sp=smoothstep(.72,.86,big+.12*n.b);vec3 c=mix(uLavaB*.62,uLavaB*1.2,smoothstep(.03,.22,e));c=mix(c,uLavaA*1.1,smoothstep(.34,.78,e+s.a*.12)*.8);c=mix(c,uLavaC*1.3,sp*.8*(1.-.5*smoothstep(.0,.2,e)));float fil=1.-smoothstep(0.,.05,abs(fract(n.b*2.4+uFlow*.02)-.5));c+=uLavaA*fil*.55*(1.-sp);
 return c*.82+uLavaA*(rim*.2+shore*.3*s.a+fallH*.3);}
#elif LAKE==9
vec4 hex(vec2 p){vec2 s=vec2(1.,1.7320508);vec4 hc=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-hc.xy*s,p-(hc.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,hc.xy):vec4(h.zw,hc.zw+.5);}
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec4 h=hex(MID*.62);vec2 q=abs(h.xy);float d=.5-max(dot(q,vec2(.5,.8660254)),q.x);vec2 k=hsh(h.zw);float r=length(h.zw*vec2(1.,1.7320508));float wv=pow(.5+.5*sin(r*1.05-uFlow*.55),10.),up=smoothstep(.2,1.,k.x*.75+wv*.6);
 float gap=.035+.05*(1.-up)+rim*.2+shore*.08;float on=smoothstep(gap,gap+.03,d);vec3 l=lavaRamp(hot+.2);vec3 pl=mix(uRockB,uRockC,k.y*.35)*(.55+.5*k.x);pl*=.8+.35*smoothstep(.1,.5,texture2D(uNoise,p*.3).b);pl+=vec3(.22)*smoothstep(gap+.07,gap+.03,d)*step(0.,h.x*-.6-h.y);pl-=.04*smoothstep(gap+.07,gap+.03,d)*step(0.,h.x*.6+h.y);
 float dot1=smoothstep(.07,.05,length(h.xy))*step(.4,k.y);pl=mix(pl,uLavaB*1.4*(.35+wv*1.6),dot1);float ri=smoothstep(.02,.0,abs(d-.17))*step(.62,k.x);pl=mix(pl,uLavaB*(.25+wv*2.),ri*.8);pl+=uLavaLight*(.32*smoothstep(gap+.13,gap,d)+wv*.14);pl*=1.-step(k.y,.12)*.5;
 return mix(l,pl,on*step(.13,k.y+.25*step(r,4.)));}
#else
vec3 lakeOf(vec2 p,vec4 n,vec4 s,float edge,float s2,float big,float hot,float shore,float rim,float fallH){
 vec2 q=MID*vec2(1.,1.08);float r=length(q),a=atan(q.y,q.x);float ph=r*3.1+a*2.+uFlow*.42+(n.b-.5)*3.2,w=sin(ph),dw=cos(ph);vec3 sd=mix(uRockD,uRockA,.5+.32*w+.18*s.b)*(1.02+.26*dw);sd*=.9+.2*s.a;sd+=uRockA*.25*smoothstep(.85,1.,w);
 float g=smoothstep(-.45,-.97,w)*smoothstep(12.,7.5,r)*(.55+.6*big)+rim*1.1+shore*.35;vec3 l=lavaRamp(.42+hot*.6+rim*.3);return mix(sd,l,clamp(g*1.25,0.,1.))+uLavaLight*.16*smoothstep(.2,-1.,w);}
#endif
`;
const VERT = `varying vec2 vUv2;uniform float uFlow;varying vec3 vLitP;varying vec3 vN2;
void main(){vUv2=uv;vec3 p=position;WAVE vec4 w=modelMatrix*vec4(p,1.);vLitP=w.xyz;vN2=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const END = `gl_FragColor=vec4(worldFog(c,vLitP),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export function createLava(scene) {
  const uFallP = { value: FALLS.map((f) => new T.Vector4(fallX(f, f.z1) , f.z1 + .7, f.w, 1)) };
  const uniforms = { ...U, ...ST, uFallP };
  // one shader per kind of lake (see LAKES); regions.js picks, the plain lava one is always ready
  const lakes = {}, lakeMat = (k) => (lakes[k] ||= new T.ShaderMaterial({
    uniforms, defines: { LAKE: k === RAINY ? WATER : k, DIM: DIM[k] ?? '.25', ...(k === RAINY && { RAIN: 1 }) }, vertexShader: VERT.replace('WAVE', ''),
    fragmentShader: PARS + LAKES + `varying vec2 vUv2;varying vec3 vN2;
void main(){
 vec2 p=vLitP.xz;vec4 lm=texture2D(uLavaMap,p/${MAP.toFixed(1)}+.5);
 float r=length(p*vec2(1.,1.12));
 vec2 sw=vec2(-p.y,p.x)/(r+2.)*.8+vec2(sin(p.y*.4),cos(p.x*.35))*.5;
 float fallH=0.;vec2 fd=vec2(0.);
 if(uFallG>.01)
 for(int i=0;i<3;i++){vec2 d=p-uFallP[i].xy;float l=length(d*vec2(1.,.85))/uFallP[i].z;fallH+=exp(-l*l*.55);fd+=d/(l+.6)*exp(-l*.55)*.9*uFallG;}fallH*=uFallG;
 sw+=fd;
 float a=fract(uFlow*.085),b=fract(a+.5),m=abs(a-.5)*2.;
 vec2 uvp=p*.066;vec2 wp=(texture2D(uNoise,p*.021+uFlow*.0035).ba-.5)*.09;
 vec4 A=texture2D(uNoise,uvp+wp-sw*(a-.5)*.11),B=texture2D(uNoise,uvp+wp+.37-sw*(b-.5)*.11);
 vec4 n=mix(A,B,m);
 vec4 s=texture2D(uNoise,p*.19-wp*2.-sw*.0+vec2(uFlow*.006,-uFlow*.004));
 float big=texture2D(uNoise,p*.028+vec2(-uFlow*.0042,uFlow*.003)).b;
 float edge=n.r;
 float depth=(uLavaY+1.5)/3.-lm.a; 
 float shore=smoothstep(.2,.0,depth);
 float md=0.;if(uMoundOn>.5){vec2 mu=(p-vec2(${POS.field.cx.toFixed(2)},${POS.field.cz.toFixed(2)}))/${POS.field.size.toFixed(1)}+.5;md=texture2D(uMound,mu).r;}
 float rim=smoothstep(.02,.3,md)*(1.-smoothstep(.55,.95,md));
 float crack=1.-smoothstep(.02,.30,edge);
 float hot=crack*.72+smoothstep(.36,.82,big)*.46+(1.-smoothstep(0.,.22,s.r))*.16+(n.b-.5)*.32+s.a*.1;
 hot+=fallH*(.2+.3*s.a)+shore*.2*(.4+1.*s.a)+rim*.3*(.3+1.2*s.a)+uAnger*.05+sin(uTime*.9+big*8.)*.03;
 float plate=smoothstep(.3,.62,edge)*(1.-smoothstep(.42,.72,big))*(.45+.55*n.g);
 hot-=plate*.26*(1.-uAnger*.2);
 vec2 c0=p*.62,ci=floor(c0),h=hsh(ci);float bt=fract(uFlow*(.1+h.x*.1)+h.y);vec2 bc=(c0-ci-.5-(h-.5)*.5);float bl=length(bc);
 float br=bt*.3;float bub=step(.72,h.y)*(smoothstep(br,br-.05,bl)*smoothstep(.0,.2,bt)*(1.-smoothstep(.8,.9,bt))*.35+smoothstep(.09,.0,abs(bl-br*.8-.02))*smoothstep(.75,.85,bt)*(1.-smoothstep(.85,1.,bt))*.4);
 hot+=bub*(1.-uFrost);
 #if LAKE==0
 vec3 c=lavaRamp(hot);
 float s2=texture2D(uNoise,uvp+wp-sw*(a-.5)*.11+vec2(-.006,.005)).r;
 c+=(uLavaC*1.6+uLavaB*.10)*clamp((edge-s2)*7.*(1.-m)+.0,-.0,1.)*smoothstep(.55,.25,hot);
 #else
 float s2=texture2D(uNoise,uvp+wp-sw*(a-.5)*.11+vec2(-.006,.005)).r;
 vec3 c=lakeOf(p,n,s,edge,s2,big,hot,shore,rim,fallH);
 c*=1.-DIM*exp(-max(length(MID*vec2(1.,1.1))-5.4,0.)*.5); // the lake is darker around the mound, so that its outline stays clear
 #endif
 c*=mix(vec3(.92),vec3(1.25,.86,.7),uAnger);
 if(uFrost>.001){float f=smoothstep(0.,.22,uFrost*1.25-n.b*.75-s.a*.25);float ic=1.-smoothstep(.0,.09,edge);vec3 ice=iceRamp(ic*.9+(1.-smoothstep(0.,.05,s.r))*.35,n.b*.6+s.a*.4,n.g);ice+=vec3(.5,.8,1.)*clamp((edge-s2)*5.,0.,.5);
  ice+=vec3(.35,.75,1.)*smoothstep(.12,.0,depth)*.6;float front=f*(1.-f)*4.;c=mix(c,ice,f)+vec3(.4,.9,1.4)*front*.7;}
 float sd=length(p-uScoop.xy)/uScoop.z;c+=(uLavaA*.16+c*.3)*exp(-pow((sd-1.)*9.,2.))*uScoop.w;
 c*=1.-uScoop.w*.18*(1.-smoothstep(.5,1.,sd));
 ` + END,
  })), lake = new T.Mesh(new T.CircleGeometry(12.8, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), lakeMat(LAVA)); lake.matrixAutoUpdate = true; lake.renderOrder = 2; // opaque order front to back: grains and machines, mound base, lake, rocks, land
  scene.add(lake);

  const FALLF = (col) => PARS + `varying vec2 vUv2;varying vec3 vN2;uniform float uSpd,uFallIce;
void main(){float x=vUv2.x,y=vUv2.y;
 vec4 w=texture2D(uNoise,vec2(x*.16,y*.03+uFlow*.028*uSpd));
 vec4 n=texture2D(uNoise,vec2(x*${col ? '.55' : '.3'}+(w.b-.5)*.16,y*.052+uFlow*.085*uSpd));
 vec4 s=texture2D(uNoise,vec2(x*.75+.3+(w.b-.5)*.2,y*.075+uFlow*.14*uSpd));
 float e=abs(x);
 float hot=.34+(1.-smoothstep(.02,.32,n.r))*.42+(s.b-.5)*.75+(1.-smoothstep(0.,.2,s.r))*.14;
 hot+=(1.-e*e)*.16-smoothstep(.6,1.,e+(s.a-.5)*.45)*.62-smoothstep(.84,1.,e)*.45+uAnger*.06;
 hot+=smoothstep(2.2,.0,vLitP.y-uLavaY)*.2;
 hot+=smoothstep(.55,.95,vN2.y)*.12;
 vec3 c=lavaRamp(hot)*mix(vec3(1.),vec3(1.25,.88,.75),uAnger);
 float fz=max(uFrost,uFallIce);if(fz>.001){float f=smoothstep(0.,.22,fz*1.3-n.b*.6-clamp(vLitP.y*.04,0.,.4));vec3 ice=iceRamp((1.-smoothstep(0.,.12,s.r))*.8,n.b*.5+s.a*.5,s.g);ice+=vec3(.6,.85,1.)*smoothstep(.6,.95,s.b)*.5;c=mix(c,ice,f);}
 ` + END;
  const list = FALLS.map(fallGeo); const uSpd = { value: 1 };
  const falls = list.map((g) => { const o = new T.Mesh(g, null); o.matrixAutoUpdate = false; return o; });
  const fm = new T.ShaderMaterial({ uniforms: { ...uniforms, uSpd }, vertexShader: VERT.replace('WAVE', ''), fragmentShader: FALLF(false) });
  falls.forEach((o) => { o.material = fm; scene.add(o); });

  const colG = new T.CylinderGeometry(1, 1.5, 1, 48, 44, true); { const p = colG.attributes.position, u = colG.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, a = u.getX(i); u.setXY(i, a * 7.2, y * 26); const f = 1 + Math.pow(1 - y, 5) * 1.1 + Math.pow(y, 6) * .9; p.setXYZ(i, p.getX(i) * f, y, p.getZ(i) * f); } }
  const col = new T.Mesh(colG, new T.ShaderMaterial({
    uniforms: { ...uniforms, uSpd: { value: 5 }, uE: { value: new T.Vector4() }, uE2: { value: new T.Color() } }, side: T.DoubleSide, // uE: skin, how much, arms, turn (world/eruption.js)
    vertexShader: VERT.replace('WAVE', 'p.xz*=1.+.14*sin(p.y*17.+uFlow*2.4+atan(p.x,p.z)*3.)+.07*sin(uFlow*5.+p.y*40.);'),
    fragmentShader: FALLF(true).replace('float e=abs(x);', 'float e=0.;').replace('uniform float uSpd', 'uniform vec4 uE;uniform vec3 uE2;uniform float uSpd').replace(' float fz=', SKIN + '\n float fz='),
  })); col.position.set(POS.field.cx, -.5, POS.field.cz); col.visible = false; col.frustumCulled = false; scene.add(col);
  return { lake, falls, col, uFallP, lakeMat, fallMat: fm };
}

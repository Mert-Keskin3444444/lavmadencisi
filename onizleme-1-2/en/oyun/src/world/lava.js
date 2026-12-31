import * as T from 'three';
import { U, MAP, LIT_PARS } from './lit.js';
import { FALLS, fallGeo, fallX } from './terrain.js';
import { POS } from '../config.js';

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
const VERT = `varying vec2 vUv2;uniform float uFlow;varying vec3 vLitP;varying vec3 vN2;
void main(){vUv2=uv;vec3 p=position;WAVE vec4 w=modelMatrix*vec4(p,1.);vLitP=w.xyz;vN2=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const END = `gl_FragColor=vec4(worldFog(c,vLitP),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export function createLava(scene) {
  const uFallP = { value: FALLS.map((f) => new T.Vector4(fallX(f, f.z1) , f.z1 + .7, f.w, 1)) };
  const uniforms = { ...U, uFallP };
  const lake = new T.Mesh(new T.CircleGeometry(12.8, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms, vertexShader: VERT.replace('WAVE', ''),
    fragmentShader: PARS + `varying vec2 vUv2;varying vec3 vN2;
vec2 hsh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
void main(){
 vec2 p=vLitP.xz;vec4 lm=texture2D(uLavaMap,p/${MAP.toFixed(1)}+.5);
 float r=length(p*vec2(1.,1.12));
 vec2 sw=vec2(-p.y,p.x)/(r+2.)*.8+vec2(sin(p.y*.4),cos(p.x*.35))*.5;
 float fallH=0.;vec2 fd=vec2(0.);
 for(int i=0;i<3;i++){vec2 d=p-uFallP[i].xy;float l=length(d*vec2(1.,.85))/uFallP[i].z;fallH+=exp(-l*l*.55);fd+=d/(l+.6)*exp(-l*.55)*.9;}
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
 vec3 c=lavaRamp(hot);
 float s2=texture2D(uNoise,uvp+wp-sw*(a-.5)*.11+vec2(-.006,.005)).r;
 c+=(uLavaC*1.6+uLavaB*.10)*clamp((edge-s2)*7.*(1.-m)+.0,-.0,1.)*smoothstep(.55,.25,hot);
 c*=mix(vec3(.92),vec3(1.25,.86,.7),uAnger);
 if(uFrost>.001){float f=smoothstep(0.,.22,uFrost*1.25-n.b*.75-s.a*.25);float ic=1.-smoothstep(.0,.09,edge);vec3 ice=iceRamp(ic*.9+(1.-smoothstep(0.,.05,s.r))*.35,n.b*.6+s.a*.4,n.g);ice+=vec3(.5,.8,1.)*clamp((edge-s2)*5.,0.,.5);
  ice+=vec3(.35,.75,1.)*smoothstep(.12,.0,depth)*.6;float front=f*(1.-f)*4.;c=mix(c,ice,f)+vec3(.4,.9,1.4)*front*.7;}
 float sd=length(p-uScoop.xy)/uScoop.z;c+=(uLavaA*.16+c*.3)*exp(-pow((sd-1.)*9.,2.))*uScoop.w;
 c*=1.-uScoop.w*.18*(1.-smoothstep(.5,1.,sd));
 ` + END,
  })); lake.matrixAutoUpdate = true; lake.renderOrder = 2; // opaque order front to back: grains and machines, mound base, lake, rocks, land
  scene.add(lake);

  const FALLF = (col) => PARS + `varying vec2 vUv2;varying vec3 vN2;uniform float uSpd;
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
 if(uFrost>.001){float f=smoothstep(0.,.22,uFrost*1.3-n.b*.6-clamp(vLitP.y*.04,0.,.4));vec3 ice=iceRamp((1.-smoothstep(0.,.12,s.r))*.8,n.b*.5+s.a*.5,s.g);ice+=vec3(.6,.85,1.)*smoothstep(.6,.95,s.b)*.5;c=mix(c,ice,f);}
 ` + END;
  const list = FALLS.map(fallGeo); const uSpd = { value: 1 };
  const falls = list.map((g) => { const o = new T.Mesh(g, null); o.matrixAutoUpdate = false; return o; });
  const fm = new T.ShaderMaterial({ uniforms: { ...uniforms, uSpd }, vertexShader: VERT.replace('WAVE', ''), fragmentShader: FALLF(false) });
  falls.forEach((o) => { o.material = fm; scene.add(o); });

  const colG = new T.CylinderGeometry(1, 1.5, 1, 48, 44, true); { const p = colG.attributes.position, u = colG.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, a = u.getX(i); u.setXY(i, a * 7.2, y * 26); const f = 1 + Math.pow(1 - y, 5) * 1.1 + Math.pow(y, 6) * .9; p.setXYZ(i, p.getX(i) * f, y, p.getZ(i) * f); } }
  const col = new T.Mesh(colG, new T.ShaderMaterial({
    uniforms: { ...uniforms, uSpd: { value: 5 } }, side: T.DoubleSide,
    vertexShader: VERT.replace('WAVE', 'p.xz*=1.+.14*sin(p.y*17.+uFlow*2.4+atan(p.x,p.z)*3.)+.07*sin(uFlow*5.+p.y*40.);'),
    fragmentShader: FALLF(true).replace('float e=abs(x);', 'float e=0.;'),
  })); col.position.set(POS.field.cx, -.5, POS.field.cz); col.visible = false; col.frustumCulled = false; scene.add(col);
  return { lake, falls, col, uFallP };
}

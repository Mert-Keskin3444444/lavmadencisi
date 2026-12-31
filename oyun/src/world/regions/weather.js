import * as T from 'three';
import { ALL } from './stage.js';

// Two kinds of falling, rising or drifting things per place in one instanced draw call. All motion happens in the vertex shader.
// shapes: 0 soft dot, 1 streak along its path, 2 flake, 3 petal or leaf, 4 bubble, 5 glint, 6 ash (dark), 7 ember that blinks
export const DOT = 0, STREAK = 1, FLAKE = 2, PETAL = 3, BUBBLE = 4, GLINT = 5, ASH = 6, EMBER = 7;
const COUNT = { low: 90, medium: 260, high: 620, ultra: 1000 }, NONE = { n: 0 };
export function createWeather(scene) {
  const N = COUNT.ultra, a = new Float32Array(N * 4), b = new Float32Array(N * 4), g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); let s = 9157; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  for (let i = 0; i < N * 4; i++) { a[i] = r(); b[i] = r(); } for (let i = 0; i < N; i++) b[i * 4] = i / N * 0 + r(); // b.x picks the emitter
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('s0', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('s1', new T.InstancedBufferAttribute(b, 4)); g.instanceCount = COUNT.high;
  const arr = () => ({ value: [new T.Vector4(), new T.Vector4()] }), u = { uSplit: { value: 1 }, uVel: arr(), uWay: arr(), uShp: arr(), uWA: arr(), uWB: arr(), uMin: arr(), uBox: arr(), uWK: { value: 0 }, uAsp: { value: 1.6 }, uPart: { value: 1 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...ALL, ...u },
    vertexShader: `attribute vec4 s0,s1;uniform vec4 uVel[2],uWay[2],uShp[2],uWA[2],uWB[2],uMin[2],uBox[2];uniform float uSplit,uWK,uTime,uAsp,uPart,uFlash,uBeat;uniform vec3 uTA,uTB,uTC,uLavaLight;varying vec2 u;varying vec4 vC;varying vec3 vS;
vec3 tn(vec3 c,float k){return c*(k<.5?vec3(1.):k<1.5?uTA:k<2.5?uTB:k<3.5?uTC:uLavaLight);}
void main(){int e=s1.x<uSplit?0:1;vec4 V=uVel[e],W=uWay[e],S=uShp[e],B=uBox[e],M=uMin[e];float T=uTime,sh=S.w;u=position.xy;
if(s1.w>uPart*M.w){gl_Position=vec4(2.,2.,2.,1.);return;}
float sp=.65+.7*s1.y;vec3 f=fract(s0.xyz+V.xyz*sp*T/B.xyz),p=M.xyz+f*B.xyz;float ph=s0.w*6.2832;
p.x+=sin(T*W.y*(.7+.6*s1.z)+ph)*W.x;p.z+=cos(T*W.y*.83*(.7+.6*s0.w)+ph*2.)*W.x*.7;p.y+=sin(T*W.y*.6+ph*3.)*W.x*W.z;
vec3 d=min(f,1.-f);float al=smoothstep(0.,.07,min(d.y,min(d.x,d.z)));
vec4 v=viewMatrix*vec4(p,1.);float sz=mix(S.x,S.y,s1.y*s1.y);
al*=W.w>.01?mix(1.,pow(.5+.5*sin(T*(1.5+3.*s1.z)+ph*5.),4.),W.w):1.;
// thin out in front of the mound, the hopper and the scoop
vec4 mc=projectionMatrix*viewMatrix*vec4(.6,1.6,1.2,1.),pc=projectionMatrix*v;vec2 dd=(pc.xy/pc.w-mc.xy/mc.w)*vec2(uAsp,1.);float near=step(-v.z,mc.w+2.);al*=1.-near*.8*smoothstep(1.05,.55,length(dd*vec2(.8,1.15)));al*=1.-.75*smoothstep(30.,16.,-v.z);
vec2 o=position.xy*sz;
if(sh>.5&&sh<1.5){vec3 dv=(viewMatrix*vec4(V.xyz+vec3(cos(T*W.y+ph)*W.x*W.y*.6,0.,0.),0.)).xyz;vec2 n=normalize(dv.xy+1e-4);o=n*position.y*sz*S.z+vec2(-n.y,n.x)*position.x*sz;}
else if(sh>2.5&&sh<3.5){float a1=T*(1.+2.*s1.z)+ph,a2=T*(.6+s0.w)+ph*3.;o=position.xy*sz*vec2(.55,1.);o.x*=.25+.75*abs(cos(a1));o=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*o;}
else if(sh>5.5&&sh<6.5){float a2=T*(.5+s0.w)*2.+ph;o.y*=.35+.65*abs(cos(a2*1.3));o=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*o;}
else if(sh>4.5&&sh<5.5)o*=.4+.6*al;
v.xy+=o;v.xyz+=normalize(-v.xyz)*.3;
vec3 c=mix(tn(uWA[e].rgb,uWA[e].w),tn(uWB[e].rgb,uWB[e].w),step(.5,s1.z));vC=vec4(c,al*uWK*V.w);vS=vec3(sh,B.w,s1.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 u;varying vec4 vC;varying vec3 vS;uniform float uTime;
void main(){float d=length(u),a,k=vS.x;vec3 c=vC.rgb;
if(k<.5){a=max(0.,1.-d);a*=a;}
else if(k<1.5){a=max(0.,1.-abs(u.x));a*=a*smoothstep(-1.,.7,u.y)*smoothstep(1.,.8,u.y);c+=c*smoothstep(.2,.9,u.y);}
else if(k<2.5){float g=abs(sin(atan(u.y,u.x)*3.));a=smoothstep(1.,.45,d*(1.+.45*g));}
else if(k<3.5){float w=1.-u.y*u.y;a=smoothstep(.0,.16,w*w*.9-abs(u.x));c*=.7+.3*u.y+.25*smoothstep(.12,.0,abs(u.x));}
else if(k<4.5){a=smoothstep(1.,.92,d)*(smoothstep(.6,.95,d)*.8+.1)+smoothstep(.26,.1,length(u-vec2(-.35,.4)))*.9;}
else if(k<5.5){vec2 q=abs(u);a=max(0.,1.-(q.x*q.y*26.+d));a=a*a*1.6+smoothstep(.2,.0,d);}
else if(k<6.5)a=smoothstep(1.,.7,d+.25*sin(u.x*5.)*sin(u.y*4.));
else{a=max(0.,1.-d);a=a*a*a*1.8+smoothstep(.3,.12,d)*.8;}
a*=vC.a;gl_FragColor=vec4(c*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.a=a*vS.y;}`,
  }));
  m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m);
  // spec: { n share of all particles, v velocity, sway [radius, speed, vertical part], size [min, max], len streak length, shape, a, b colours, ta, tb tints, k strength, solid 0 light .. 1 paint, blink 0..1, min, box }
  const one = (e, w) => { const V = w.v || [0, 0, 0], S = w.sway || [0, 1, 0]; u.uVel.value[e].set(V[0], V[1], V[2], w.k ?? 1); u.uWay.value[e].set(S[0], S[1], S[2] ?? 0, w.blink ?? 0); u.uShp.value[e].set(w.size?.[0] ?? .05, w.size?.[1] ?? .12, w.len ?? 6, w.shape ?? 0); c.set(w.a ?? '#fff'); u.uWA.value[e].set(c.r * (w.hot ?? 1), c.g * (w.hot ?? 1), c.b * (w.hot ?? 1), w.ta ?? 0); c.set(w.b ?? w.a ?? '#fff'); u.uWB.value[e].set(c.r * (w.hot ?? 1), c.g * (w.hot ?? 1), c.b * (w.hot ?? 1), w.tb ?? w.ta ?? 0); const m0 = w.min || [-24, -.5, -21], b0 = w.box || [46, 15, 33]; u.uMin.value[e].set(m0[0], m0[1], m0[2], w.n ?? 1); u.uBox.value[e].set(b0[0], b0[1], b0[2], w.solid ?? 0); }, c = new T.Color();
  let want = null, k = 0, fade = 1, calm = 1;
  const apply = () => { const [A, B] = want || []; one(0, A || NONE); one(1, B || A || NONE); u.uSplit.value = B ? (A.share ?? .6) : 1; m.visible = !!A; };
  return {
    mesh: m, set(list, now) { want = list; fade = 0; if (now || k < .02) { apply(); k = now ? 1 : 0; fade = 1; } },
    setQuality(q) { g.instanceCount = COUNT[q] ?? COUNT.high; }, aspect(a) { u.uAsp.value = a; }, setCalm(on) { calm = on ? .5 : 1; u.uPart.value = calm; },
    update(dt) { if (!fade) { k -= dt * 4; if (k <= 0) { k = 0; apply(); fade = 1; } } else if (k < 1) k = Math.min(1, k + dt / 1.1); u.uWK.value = k; },
  };
}

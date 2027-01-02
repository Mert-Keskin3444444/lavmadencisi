import * as T from 'three';
import { hsl } from '../evren.js';

// New paint for the crew and the refinery at every star of their card, reckoned from its number, so there is always another one.
// 0 is no coat: the models of crew.js and props.js as they were drawn. From the second star on (level 50) a coat lies over the best model.
export const coatOf = (n) => { const h = 0.5 + n * 0.381966, h2 = h + 0.36 + 0.14 * Math.sin(n * 2.3); return { kind: (n - 1) % 7, a: hsl(h, 0.92, 0.55), b: hsl(h2, 1, 0.6) }; };
export const coatUniforms = () => ({ uK: { value: new T.Vector4(0, 0, 0, 0) }, uK2: { value: new T.Vector4(0, 0, 0, 0) } });
const c = new T.Color();
export function wear(u, n) { if (!(n > 0)) { u.uK.value.w = 0; return; } const o = coatOf(n); c.set(o.a); u.uK.value.set(c.r, c.g, c.b, 1); c.set(o.b); u.uK2.value.set(c.r, c.g, c.b, o.kind); }

// hooks for propMaterial; `size` = how many pattern units go on one unit of the model. Painted parts take the coat fully, plain steel only a little, so the drawing stays readable
export const COAT_P = 'uniform vec4 uK,uK2;uniform sampler2D uNoise;vec3 coatE;';
export const coatC = (size, lift = .22) => /* glsl */`coatE=vec3(0.);
if(uK.w>0.&&(vMat.w<2.5||vMat.w>3.5)){
 float cx=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),cs=(cx-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))/max(cx,1e-3),cl=dot(diffuseColor.rgb,vec3(.3,.55,.15)),kw=mix(.4,1.,smoothstep(.12,.45,cs));
 vec3 q=vLoc*${size.toFixed(2)},kc=uK.rgb;float k=uK2.w,n1=texture2D(uNoise,q.xy*.19+q.z*.13).r;
 if(k<.5){kc=mix(uK.rgb,uK2.rgb,smoothstep(.2,.8,fract(q.y*.33+n1*.25)));}
 else if(k<1.5){float v=smoothstep(.075,.0,abs(n1-.5));kc=uK.rgb*.45;coatE=uK2.rgb*v*(1.1+.6*sin(uTime*2.+q.y*3.));}
 else if(k<2.5){float s=fract(q.y*.55+q.x*.25-uTime*.22),w=smoothstep(.0,.06,s)*smoothstep(.46,.4,s);kc=mix(uK.rgb,uK2.rgb,w);coatE=uK2.rgb*smoothstep(.07,.0,abs(s-.03))*1.5;}
 else if(k<3.5){float f=1.-abs(normalize(vNormal).z);kc=.5+.5*cos(6.2832*(f*.9+n1*.6+uTime*.06+vec3(0.,.33,.67)));kc=mix(kc,uK.rgb,.25);coatE=kc*f*f*.55;}
 else if(k<4.5){vec3 g=q*3.2,ig=floor(g),fg=g-ig-.5;float h=fract(sin(dot(ig,vec3(12.98,78.23,37.71)))*43758.5);kc=uK.rgb*(.16+.35*n1);coatE=mix(vec3(1.),uK2.rgb,.45)*step(.62,h)*smoothstep(.3,.0,length(fg))*(.9+.9*sin(uTime*(1.+3.*h)+h*40.))+uK.rgb*smoothstep(.5,.8,n1)*.35;}
 else if(k<5.5){vec3 g=abs(fract(q*1.1)-.5);float l=smoothstep(.055,.02,min(min(g.x+step(.49,g.x)*9.,g.y),g.z)),z=fract(q.x*.4+q.y*.6+q.z*.3-uTime*.35);kc=uK.rgb*.32;coatE=uK2.rgb*l*(.35+2.2*smoothstep(.75,1.,z));}
 else{float m=texture2D(uNoise,q.xy*.12+vec2(q.z*.1,-uTime*.05)).r*.6+n1*.4,h=smoothstep(.45,.62,m);kc=mix(uK.rgb*.3,uK2.rgb,h);coatE=mix(uK.rgb,uK2.rgb,h)*h*1.15;}
 coatE*=kw*(.35+.65*smoothstep(.0,.3,cl));diffuseColor.rgb=mix(diffuseColor.rgb,kc*(${lift.toFixed(2)}+1.05*cl),kw);
}`;
export const COAT_E = 'if(uK.w>0.){totalEmissiveRadiance+=coatE;if(vMat.w<2.5||vMat.w>3.5){totalEmissiveRadiance+=mix(uK.rgb,uK2.rgb,.6)*em*.8;em*=.16;}}';

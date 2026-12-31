import * as T from 'three';
import { hsl } from '../evren.js';

// The volcano goes off differently every time: how many eruptions there were is the whole script. 0 is the first one, red lava as it was drawn.
// The lists have lengths without a common divisor and the hue never comes back to the same place, so there is always another one.
// k (0..1, from the shot in rig.js) lays the look over the lava of the layer; behind the white it is 0 again and nothing has to be put back.
const at = (a, i) => a[i % a.length], FIRST = [[0.54, 0.62], [0.76, 0.92], [0.12, 0.05], [0.4, 0.16], [0.9, 0.55], [0.6, 0.12]];
// skins of the column: 0 lava, 1 crystal, 2 night sky, 3 rainbow, 4 spiral, 5 lightning, 6 molten metal
export function eruptLook(n) {
  n = Math.floor(+n || 0); if (n < 1) return null; const i = n - 1, [h, h2] = FIRST[i] || [0.54 + i * 0.381966, 0.54 + i * 0.381966 + 0.33 + 0.17 * Math.sin(i * 2.3)];
  return { n, h, h2, skin: at([1, 2, 6, 5, 3, 4, 0], i), arms: at([3, 5, 2, 4, 7], i), rings: at([5, 8, 6, 10], i), pairs: at([0, 1, 0], i), shells: Math.min(8, 3 + (n >> 2)), towers: at([3, 6, 4, 8, 5], i), turn: i & 1 ? -1 : 1 };
}
export function createEruption(U, col) {
  const A = new T.Color(), B = new T.Color(), C = new T.Color(), L = new T.Color(), W = new T.Color(), u = col.material.uniforms; let o = null;
  return {
    white: W,
    set(n) {
      o = eruptLook(n); if (!o) { u.uE.value.set(0, 0, 0, 0); return W.setRGB(1, .96, .86); }
      A.set(hsl(o.h2, 1, .68)); B.set(hsl(o.h, 1, .52)); C.set(hsl(o.h, .7, .1)); L.set(hsl(o.h, 1, .56)); u.uE.value.set(o.skin, 0, o.arms, o.turn); u.uE2.value.set(hsl(o.h2 + .08, 1, .62));
      return W.set(hsl(o.h, 1, .9));
    },
    // after themes.update, which writes the colours of the layer anew in every frame
    paint(k) { if (!o) return; u.uE.value.y = k; if (k <= 0) return; U.uLavaA.value.lerp(A, k); U.uLavaB.value.lerp(B, k); U.uLavaC.value.lerp(C, k); U.uLavaLight.value.lerp(L, k); },
  };
}
// in the shader of the column, after its colour c: x runs around (0..7.2), y up (0..26)
export const SKIN = /* glsl */`
if(uE.y>.001){
 float a=x/7.2,v=y-uFlow*9.*uE.w*uE.w,k=uE.x,glow=smoothstep(.25,1.1,hot);vec3 q=c;
 if(k<.5)q=c;
 else if(k<1.5){vec2 g=vec2(a*16.,v*.8)+(w.rb-.5)*2.2;g.x+=step(1.,mod(floor(g.y),2.))*.5;vec2 i=vec2(mod(floor(g.x),16.),floor(g.y)),f=fract(g)-.5;float h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),d=max(abs(f.x)*1.15+abs(f.y)*.6,abs(f.y));
  q=mix(uLavaB*.55,uLavaA*1.5,h*.8+.2*(f.x+.5))*(.7+.5*glow)*(1.-.45*step(0.,f.x*1.7+f.y))+vec3(1.1)*smoothstep(.44,.5,d)*(.15+.5*h)+vec3(2.2)*step(.86,h)*smoothstep(.3,.0,length(f));}
 else if(k<2.5){vec2 g=vec2(a*44.,v*2.5),i=vec2(mod(floor(g.x),44.),floor(g.y));float h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5);
  q=uLavaB*.1+uLavaB*glow*glow*1.1+uE2*smoothstep(.5,.85,w.b)*.7+vec3(3.2)*step(.72,h)*smoothstep(.32,.0,length(fract(g)-.5))*(.4+.6*sin(uFlow*9.+h*50.));}
 else if(k<3.5){vec3 r=.5+.5*cos(6.2832*(a*uE.z*uE.w+v*.055+vec3(0.,.33,.67)));q=r*r*(.75+1.5*glow)+vec3(1.)*smoothstep(1.,1.5,hot);}
 else if(k<4.5){float s=fract(a*uE.z+v*.075*uE.w),b=smoothstep(.0,.05,s)*smoothstep(.52,.46,s);q=mix(uLavaB*(.35+.9*glow),uLavaA*(1.1+.9*glow),b)+uE2*2.2*smoothstep(.06,.0,abs(s-.02));}
 else if(k<5.5){float n1=abs(texture2D(uNoise,vec2(a*2.,v*.035)).r-.5),n2=abs(texture2D(uNoise,vec2(a*3.+.3,v*.05+uFlow*.1)).b-.5);q=uLavaB*(.16+.5*glow*glow)+uLavaA*1.1*smoothstep(.12,.0,n1)+vec3(2.6)*smoothstep(.03,.0,n1)+uE2*1.8*smoothstep(.035,.0,n2);}
 else{float s=sin(v*.9+w.b*9.+sin(a*12.566)*1.4),m=pow(.5+.5*s,5.);q=mix(uLavaB*.3,uLavaA*.95,.5+.5*sin(v*.45+w.r*6.))+uLavaA*m*1.2+vec3(1.7)*pow(.5+.5*s,26.);}
 c=mix(c,q,uE.y);
}`;

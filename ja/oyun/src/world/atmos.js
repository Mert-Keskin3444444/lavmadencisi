import * as T from 'three';
import { U } from './lit.js';
import { CRYSTALS, FALLS, fallX } from './terrain.js';
import { ST, OPEN } from './regions/stage.js';

// Glow cards (crystals, falls, lamps), fog banks and light shafts: three draw calls
export function createAtmos(scene, terrain) {
  const quad = new T.PlaneGeometry(1, 1), inst = (rows, sizes) => { const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); rows.forEach((a, i) => g.setAttribute('i' + i, new T.InstancedBufferAttribute(new Float32Array(a), sizes[i]))); g.instanceCount = rows[0].length / sizes[0]; return g; };
  const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const A = [], B = []; const card = (x, y, z, w, h, kind, k, off = 1.6) => { A.push(x, y, z, off); B.push(w, h, kind, k); };
  for (const c of CRYSTALS) card(c[0], terrain.gridH(c[0], c[1]) + 1.2 * c[3], c[1], 5.4 * c[3], 5.6 * c[3], c[2], .34);
  for (const f of FALLS) { const x = fallX(f, f.z1); card(x, .7, f.z1 + .6, f.w * 5.2, f.w * 3.4, 3, .5, 1.2); for (let k = 1; k < 4; k++) { const z = f.z1 - k * 4.4; card(fallX(f, z), terrain.gridH(fallX(f, z), z) + .8, z, f.w * 3.8, 6, 3, .2, 1); } }
  card(14.4, 3.3, .3, 5, 4.6, 4, .3, 1); card(5.7, 3, 7.2, 2, 2, 4, .5, .4); card(10.95, 3, 7.2, 2, 2, 4, .5, .4); card(5.7, 3, 1.8, 1.8, 1.8, 4, .45, .4);
  const uCard = { value: 1 }, cards = new T.Mesh(inst([A, B], [4, 4]), new T.ShaderMaterial({ ...add, uniforms: { ...U, ...ST, uCard },
    vertexShader: OPEN + `attribute vec4 i0,i1;varying vec2 u;varying vec3 vC;uniform vec3 uCryS;uniform float uFallG,uCard;uniform vec3 uCryA,uCryB,uCryC,uLavaLight,uLavaA;uniform float uTime;
void main(){u=uv*2.-1.;float k=i1.z;vC=(k<.5?uCryA:k<1.5?uCryB:k<2.5?uCryC:k<3.5?uLavaLight:vec3(1.,.62,.22))*i1.w*(k<3.5?uCard:1.)*(.9+.1*sin(uTime*1.4+i0.x*3.));
if(k<3.5)vC*=(k<.5?uCryS.x:k<1.5?uCryS.y:k<2.5?uCryS.z:uFallG)*(k<2.5?1.-openAt(i0.xz,.5):1.);
vec4 v=viewMatrix*vec4(i0.xyz,1.);v.xyz+=normalize(-v.xyz)*i0.w;v.xy+=position.xy*i1.xy;gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'varying vec2 u;varying vec3 vC;void main(){float d=length(u);float a=max(0.,1.-d);a=a*a*(.6+.8*a);gl_FragColor=vec4(vC*a*.62,1.);' + END })); cards.frustumCulled = false; cards.renderOrder = 5; scene.add(cards);

  const uBank = { value: 1 }, uRay = { value: 1 };
  const F = [], G = []; const bank = (x, y, z, w, h, k, s) => { F.push(x, y, z, s); G.push(w, h, k, 0); };
  bank(-10, 3.6, -14, 24, 9, .5, .1); bank(8, 3.4, -13.5, 24, 8, .5, .4); bank(-2, 7.5, -21, 40, 11, .6, .7); bank(12, 9, -20, 26, 10, .5, .25); bank(-18, 4, -5, 15, 8, .4, .55); bank(20, 5, -6, 15, 9, .4, .85); bank(0, 13, -27, 60, 14, .7, .33);
  const fog = new T.Mesh(inst([F, G], [4, 4]), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uBank },
    vertexShader: `attribute vec4 i0,i1;uniform float uBank;varying vec2 u;varying float vK,vS,vY;void main(){u=uv;vK=i1.z*uBank;vS=i0.w;vec4 v=viewMatrix*vec4(i0.xyz,1.);v.xy+=position.xy*i1.xy;vY=i0.y+position.y*i1.y;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 u;varying float vK,vS,vY;uniform sampler2D uNoise;uniform vec3 uFogA,uFogB;uniform float uTime;
void main(){vec2 q=u*2.-1.;float n=texture2D(uNoise,u*vec2(.55,.3)+vec2(uTime*.006+vS,vS*3.)).b*.65+texture2D(uNoise,u*vec2(1.1,.7)+vec2(-uTime*.009,vS+uTime*.004)).b*.5;
float a=smoothstep(1.,.15,abs(q.x))*smoothstep(1.,.1,abs(q.y))*smoothstep(.35,.95,n)*vK*.62;gl_FragColor=vec4(mix(uFogB*.75,uFogA*1.7,smoothstep(1.,9.,vY)),a);` + END })); fog.frustumCulled = false; fog.renderOrder = 3; scene.add(fog);

  // shafts fall from the crater mouth, up-left
  const g = new T.BufferGeometry(), p = [], uv = []; const D = new T.Vector3(.42, -1, .16).normalize(), R = new T.Vector3(1, .3, -.55).normalize();
  [[-15, 25, -13, 2.2, 5], [-10, 26, -11, 1.3, 3.4], [-6.5, 27, -10, 2.8, 5.6], [.5, 27, -13, 1.6, 4], [5, 28, -14, 2.6, 5.4]].forEach(([x, y, z, a, b], i) => { const L = 29, q = (s, t) => { const w = (t ? b : a) * s; p.push(x + D.x * L * t + R.x * w, y + D.y * L * t + R.y * w, z + D.z * L * t + R.z * w); uv.push(s * .5 + .5 + i * 2, t); }; q(-1, 0); q(1, 0); q(1, 1); q(-1, 0); q(1, 1); q(-1, 1); });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const shafts = new T.Mesh(g, new T.ShaderMaterial({ ...add, side: T.DoubleSide, forceSinglePass: true, uniforms: { ...U, uRay }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D uNoise;uniform vec3 uShaft;uniform float uTime,uAnger,uRay;void main(){float i=floor(u.x*.5);float x=fract(u.x*.5)*2.;x=clamp(x,0.,1.);float e=sin(x*3.1416);e*=e;
float n=texture2D(uNoise,vec2(x*.12+i*.23+uTime*.003,u.y*.05-uTime*.004)).b;n=smoothstep(.25,.85,n);float f=smoothstep(0.,.25,u.y)*smoothstep(1.,.35,u.y);
gl_FragColor=vec4(uRay*uShaft*e*f*(.35+.9*n)*(.5*(1.-uAnger*.5))*(.8+.2*sin(uTime*.5+i*2.)),1.);` + END })); shafts.renderOrder = 6; scene.add(shafts);
  let low = false, toBank = 1, toRay = 1; const show = () => { shafts.visible = !low && uRay.value > .01; fog.visible = uBank.value > .01; };
  return {
    setQuality(q) { low = q === 'low'; uCard.value = low ? .45 : 1; fog.geometry.instanceCount = low ? 3 : 7; show(); },
    // how thick the mist banks are and how strong the light from the crater mouth is; both glide to the new value
    set(b, r, now) { toBank = b; toRay = r; if (now) { uBank.value = b; uRay.value = r; show(); } },
    update(dt) { if (uBank.value === toBank && uRay.value === toRay) return; const k = Math.min(1, dt * 3), g = (u, v) => { u.value += (v - u.value) * k; if (Math.abs(u.value - v) < .004) u.value = v; }; g(uBank, toBank); g(uRay, toRay); show(); },
  };
}

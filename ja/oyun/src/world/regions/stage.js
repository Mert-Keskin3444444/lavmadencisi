import * as T from 'three';
import { U } from '../lit.js';

// What the cave itself does for a place: where its wall breaks open, which rocks and crystals stay, how the ground is dressed.
// Shared by reference between terrain.js, atmos.js and lava.js; regions.js moves the values.
export const ST = {
  uOpen: { value: new T.Vector4(0, 2, 60, 60) }, uOpenK: { value: 0 }, uRockS: { value: new T.Vector3(1, 1, 1) }, uCryS: { value: new T.Vector3(1, 1, 1) },
  uSurf: { value: new T.Vector4(0, 0, 0, 1) }, uFallG: { value: 1 }, uFallIce: { value: 0 }, uBeat: { value: 0 }, uFlash: { value: 0 }, uGrow: { value: 1 },
  uS0: { value: new T.Color() }, uS1: { value: new T.Color() }, uS2: { value: new T.Color() }, uS3: { value: new T.Color() }, uS4: { value: new T.Color() },
  uTA: { value: new T.Color(1, 1, 1) }, uTB: { value: new T.Color(1, 1, 1) }, uTC: { value: new T.Color(1, 1, 1) }, uHor: { value: -6 }, uVar: { value: 0 }, uSeed: { value: 0 }, uHero: { value: new T.Vector3() },
};
export const ALL = { ...U, ...ST };
// openAt: 0 = stays, 1 = gone. c = foot of the rock or centre of the triangle, r = random number of its own
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const rim = (x, z, y) => { const e = Math.min(Math.hypot(x / 18, Math.min(z - 2, 0) / 13.5), Math.hypot(x + 9.9, z + 10.4) * .217, Math.hypot(x - 14.6, z + 2.4) * .182), f = sm(.56, .86, e) * sm(4, -3, z), c = 1 + (1 - f) * 6; return f > 0 && y > c ? c + (y - c) * .1 : y; };
export const OPEN = /* glsl */`
uniform vec4 uOpen;uniform float uOpenK;
float openAt(vec2 c,float r){float e=length(vec2((c.x-uOpen.x)/uOpen.z,min(c.y-uOpen.y,0.)/uOpen.w));
 e=min(e,length(c-vec2(-9.9,-10.4))*.217);e=min(e,length(c-vec2(14.6,-2.4))*.182);
 return step(1.,e+(r-.5)*.13)*clamp(uOpenK*1.7-r*.7,0.,1.);}
// the rim behind the lake stays low, so that the view over it is free: 0 = as built .. 1 = cut down
float rimAt(vec2 c){float e=length(vec2((c.x-uOpen.x)/uOpen.z,min(c.y-uOpen.y,0.)/uOpen.w));e=min(e,length(c-vec2(-9.9,-10.4))*.217);e=min(e,length(c-vec2(14.6,-2.4))*.182);return smoothstep(.56,.86,e)*smoothstep(4.,-3.,c.y)*clamp(uOpenK*1.5,0.,1.);}
float rim(vec3 p){float f=rimAt(p.xz),c=1.+(1.-f)*6.;return f>0.&&p.y>c?c+(p.y-c)*.1:p.y;}
float rnd2(vec2 p){return fract(sin(dot(p,vec2(91.7,47.3)))*4375.545);}
`;

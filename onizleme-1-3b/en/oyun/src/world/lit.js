import * as T from 'three';

const C = (h) => new T.Color(h);
// Shared uniforms: one object, referenced by every world material
export const U = {
  uTime: { value: 0 }, uFlow: { value: 0 }, uAnger: { value: 0 }, uFrost: { value: 0 }, uLavaY: { value: 0 },
  uLavaMap: { value: null }, uNoise: { value: null }, uMound: { value: null }, uMoundOn: { value: 0 },
  uLavaLight: { value: C('#ff5a1c') }, uLavaA: { value: C('#ffd25a') }, uLavaB: { value: C('#ff5a12') }, uLavaC: { value: C('#3a0a08') },
  uRockA: { value: C('#6e3f6a') }, uRockB: { value: C('#37204a') }, uRockC: { value: C('#a0567a') }, uRockD: { value: C('#170c1c') },
  uCryA: { value: C('#28d8ff') }, uCryB: { value: C('#d24bff') }, uCryC: { value: C('#ff2f6a') },
  uFogA: { value: C('#4a1d3c') }, uFogB: { value: C('#7a2a12') },
  uScoop: { value: new T.Vector4(0, 0, 1.6, 0) }, uScoopY: { value: 5 }, uShaft: { value: C('#ffd9b0') }, uOre: { value: C('#ffb81e') }, uSheen: { value: C('#000000') },
};
export const MAP = 44; // world size covered by uLavaMap

export const LIT_PARS = /* glsl */`
uniform sampler2D uLavaMap;uniform vec3 uLavaLight,uFogA,uFogB;uniform float uLavaY,uTime,uAnger,uFrost,uScoopY;uniform vec4 uScoop;varying vec3 vLitP;
vec3 worldFog(vec3 c,vec3 p){
 float r=length(p.xz*vec2(.9,1.)+vec2(0.,-1.));
 float f=smoothstep(12.,37.,r)*.8*smoothstep(9.,-6.,p.z);
 float low=exp(-max(p.y-uLavaY,0.)*.22);
 vec3 fc=mix(uFogA,uFogB,low*.55*smoothstep(26.,10.,r));
 c=mix(c,fc,f);
 c*=mix(1.,.5,smoothstep(9.,20.,p.z));
 c+=uFogB*low*.05*smoothstep(22.,7.,r);
 return c;}
`;
const LIT_EMIT = /* glsl */`
vec3 litN=inverseTransformDirection(normal,viewMatrix);
vec4 litF=texture2D(uLavaMap,vLitP.xz/${MAP.toFixed(1)}+.5);
{float hg=max(vLitP.y-uLavaY,0.);vec2 ld=(litF.gb-.5)*2.;
 vec3 L=normalize(vec3(ld.x*1.6,-.45-hg*.12,ld.y*1.6));
 float w=dot(litN,L)*.5+.5;
 float fl=1.+.09*sin(uTime*2.3+vLitP.x*.5)+.07*sin(uTime*3.7+vLitP.z*.6);
 totalEmissiveRadiance+=diffuseColor.rgb*uLavaLight*(litF.r*w*w*exp(-hg*.3)*fl*LIT_GAIN);
 if(vLitP.y<uScoopY){float sd=length(vLitP.xz-uScoop.xy)/uScoop.z;
  float pool=(1.-smoothstep(.55,1.12,sd))*.55+exp(-pow((sd-1.)*9.,2.))*.9;
  totalEmissiveRadiance+=(diffuseColor.rgb*vec3(1.,.93,.78)+.035)*pool*uScoop.w*(.45+.55*max(litN.y,0.));}
}
`;

// Applies lava up-light, scoop light pool and world fog to any built-in material. `x` = internal shader hooks.
export function litMaterial(material, x = {}) {
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey?.bind(material);
  const own = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey') ? prevKey() : '';
  const hadPrev = Object.prototype.hasOwnProperty.call(material, 'onBeforeCompile');
  material.onBeforeCompile = (s, r) => {
    if (hadPrev) prev.call(material, s, r);
    Object.assign(s.uniforms, U, x.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLitP;' + (x.vp || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (x.vm || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 litW=vec4(transformed,1.);
#ifdef USE_INSTANCING
litW=instanceMatrix*litW;
#endif
vLitP=(modelMatrix*litW).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define LIT_GAIN ${(x.gain ?? 1.5).toFixed(3)}\n` + LIT_PARS + (x.fp || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (x.fc || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (x.fr || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + LIT_EMIT + (x.fe || ''))
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (x.fog === undefined ? 'gl_FragColor.rgb=worldFog(gl_FragColor.rgb,vLitP);' : `gl_FragColor.rgb=mix(gl_FragColor.rgb,worldFog(gl_FragColor.rgb,vLitP),${x.fog.toFixed(2)});`))
      .replace('#include <fog_fragment>', '');
  };
  material.customProgramCacheKey = () => 'lit' + (x.key || '') + (x.gain ?? '') + own;
  return material;
}

// One material for all Build geometry: colour, roughness, metalness and emission come from vertex data
export function propMaterial(x = {}, o = {}) {
  return litMaterial(new T.MeshStandardMaterial({ vertexColors: true, ...o }), {
    ...x, key: 'prop' + (x.key || ''), gain: x.gain ?? .85,
    vp: 'attribute vec4 aMat;varying vec4 vMat;varying vec3 vLoc;' + (x.vp || ''),
    vm: 'vMat=aMat;vLoc=position;' + (x.vm || ''),
    fp: 'varying vec4 vMat;varying vec3 vLoc;' + (x.fp || ''),
    fr: 'roughnessFactor=vMat.x;metalnessFactor=vMat.y;',
    fe: 'float em=vMat.z;' + (x.fe || '') + 'totalEmissiveRadiance+=vColor*em;',
  });
}

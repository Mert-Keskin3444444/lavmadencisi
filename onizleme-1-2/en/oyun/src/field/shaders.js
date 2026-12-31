// Vertex/fragment patches for the grain, base and load materials.
// They redefine `position` and `normal` at the top of main(), so every later chunk
// (three's own or one injected by litMaterial) sees the displaced field-space values.
export const VERT_PARS = /* glsl */`
#ifndef FIELD_PARS
#define FIELD_PARS
uniform highp sampler2D tA;
uniform highp sampler2D tB;
uniform vec4 uMap; // origin.xz, size, n
uniform float uT, uGrow, uLava;
uniform vec3 uCol[4];
uniform vec4 uStyle; // metal, rough, emissive, sparkle
uniform vec4 uPatina;
varying vec3 vfCol; varying vec4 vfMat; varying vec3 vfN; varying vec2 vfAO;
float fh(float n){ return fract(sin(n)*43758.5453); }
vec4 fieldA(vec2 p){ return textureLod(tA,(p-uMap.xy)/uMap.z,0.); }
#ifdef FIELD_BASE
#else
attribute vec4 aG; // x, z, size, random
attribute vec4 aQ;
vec3 qrot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
#endif
#ifdef FIELD_LOAD
uniform float uFill, uJig;
#endif
#endif
`;

const LOOK = /* glsl */`
  float hs=fh(id*3.17+1.3), hv=fh(id*7.31+4.1), hk=fh(id*5.77+2.2);
  vec3 col; float metal=uStyle.x, rough=uStyle.y, emi=uStyle.z;
#if FIELD_KIND == 0
  col = hk<.66 ? uCol[0] : (hk<.9 ? uCol[1] : uCol[2]);
  rough += (hv-.5)*.16;
#elif FIELD_KIND == 1
  col = hk<.52 ? uCol[2] : (hk<.94 ? uCol[0] : uCol[3]);
  float isg=step(.94,hk); metal=mix(metal,.1,isg); rough=mix(rough*.8,.1,isg); emi=mix(emi,.42,isg);
#else
  col = uCol[3]; metal=.05; rough=.06; emi=.42;
#endif
  // old copper wears teal patina: whole grains turn, others only in the hollows
#if FIELD_KIND == 0
  float pat=uPatina.a*(step(.92,hs)+.4*step(.78,hs)*step(hs,.92)); col=mix(col,uPatina.rgb*(.7+.5*hv),pat); metal*=1.-pat*.7;
#endif
  col *= .8+.42*hv;
  col = mix(col, col.brg, .05*(hs-.5));
#ifndef FIELD_LOAD
  col*=mix(col*.8+.1,vec3(1.),clamp(fA.z*1.15-.1,0.,1.));
#endif
  vfCol=col;
  float tw=pow(max(0.,sin(uT*(.7+hs*1.3)+hv*40.)),36.);
`;

export const GRAIN_MAIN = /* glsl */`
  vec2 fuv=(aG.xy-uMap.xy)/uMap.z;
  vec4 fB=texelFetch(tB, ivec2(clamp(fuv,0.,.9999)*uMap.w), 0);
  float fph=fB.x*2.+aG.w, fit=floor(fph), ff=fph-fit;
  float cth=cos(fB.y), sth=sin(fB.y);
  // grains ride downhill in short legs: they shrink out at the end of a leg and re-emerge upstream
  vec2 fp=aG.xy+vec2(cth,sth)*(ff-.5)*.5;
  vec4 fA=fieldA(fp);
  float id=aG.w*91.7+fit*.731+1.;
  float h1=fh(id), h2=fh(id*1.93+.7);
  float fade=smoothstep(0.,.09,ff)*smoothstep(1.,.91,ff);
  fade=mix(1.,fade,smoothstep(0.,.08,fB.x));
  float thr=.008+.13*h2*h2;
  fade*=smoothstep(thr*.7,thr*1.5+.004,fA.y);
#if FIELD_KIND == 2
  fade*=step(h1,.36);
#endif
  float fsz=aG.z*uGrow*fade;
  vec3 fN=normalize(vec3(fB.z,1.,fB.w));
  vec3 lp=position*(1.+vec3(.5,.34,.42)*(vec3(h1,h2,fh(id*2.7))-.5));
  lp=qrot(aQ,lp);
  float ta=fB.x*7.*(h1<.5?-1.:1.), ct=cos(ta), st=sin(ta); vec3 ax=vec3(-sth,0.,cth);
  lp=lp*ct+cross(ax,lp)*st+ax*dot(ax,lp)*(1.-ct);
  float dep=h1*.95-.55; // how deep this grain sits in the crust
#if FIELD_KIND == 2
  dep=.2+.22*h2; // big gems lie on top, so that no neighbour pokes through the table facet
#endif
  float fy=fA.x+dep*fsz-(1.-fade)*aG.z*uGrow*.9;
  float flo=smoothstep(.2,.06,fA.y);
  fy=mix(fy,max(fy,uLava+.05+.035*sin(uT*1.5+aG.w*50.)),flo);
  vec3 fPos=vec3(fp.x,fy,fp.y)+lp*fsz;
  fPos.xz+=fN.xz*dep*fsz;
${LOOK}
  float up=dot(lp,fN);
  float crev=smoothstep(-.95,.75,up+dep*1.1);
  vfAO=vec2(mix(.12,1.,crev)*mix(fA.z,1.,flo), fA.z);
  vfMat=vec4(metal,clamp(rough,.05,1.),emi,(tw+fA.w*.5*step(.6,hv))*uStyle.w);
  vfN=normalMatrix*fN;
#define position fPos
#define normal fN
`;

export const LOAD_MAIN = /* glsl */`
  float lf=clamp(uFill,0.,1.25);
  float lev=mix(-1.22,.0,pow(clamp(lf*1.12,0.,1.),.62));
  float dome=.16+.74*smoothstep(.3,1.05,lf)+max(0.,lf-1.)*1.5;
  float rr=length(aG.xy), rb=1.56*sqrt(max(.05,1.-lev*lev/2.0));
  float over=max(0.,lf-.96)*1.1;
  vec2 fp=aG.xy*(rb+over*.35);
  float id=aG.w*91.7+3.;
  float h1=fh(id), h2=fh(id*1.93+.7);
  float fsz=aG.z*uGrow*smoothstep(0.,.05,lf)*mix(.75,1.,smoothstep(0.,.4,lf));
#ifdef FIELD_BASE_LOAD
  vec3 fPos=vec3(fp.x,lev+dome*(1.-rr*rr)-.14-(1.-smoothstep(0.,.03,lf))*.6,fp.y);
  vec3 fN=vec3(0.,1.,0.);
  float hv=.5; vfCol=mix(uCol[1],uCol[0],.3)*.4; vfAO=vec2(.5); vfMat=vec4(uStyle.x*.5,.7,uStyle.z*.5,0.);
#else
  float dep=h1*.95-.5;
  vec3 fN=normalize(vec3(aG.x*dome*1.3,1.,aG.y*dome*1.3));
  float ta=lf*9.*(h1-.5)*3.+uJig*sin(uT*21.+id*7.)*1.2, ct=cos(ta), st=sin(ta); vec3 ax=normalize(vec3(h1-.5,.2,h2-.5));
  vec3 lp=qrot(aQ,position*(1.+vec3(.5,.34,.42)*(vec3(h1,h2,fh(id*2.7))-.5)));
  lp=lp*ct+cross(ax,lp)*st+ax*dot(ax,lp)*(1.-ct);
  float hop=uJig*abs(sin(uT*(17.+h1*9.)+id*5.))*(.12+.5*h2*h2);
  vec3 fPos=vec3(fp.x,lev+dome*(1.-rr*rr)+dep*fsz+hop,fp.y)+lp*fsz;
${LOOK}
  float crev=smoothstep(-.95,.75,dot(lp,fN)+dep*1.1);
  vfAO=vec2(mix(.3,1.,crev)*mix(1.,.75,rr*rr*step(lf,.95)),1.);
  vfMat=vec4(metal,clamp(rough,.05,1.),emi,(tw+uJig*.6*step(.6,hv))*uStyle.w);
#endif
  vfN=normalMatrix*fN;
#define position fPos
#define normal fN
`;

export const BASE_MAIN = /* glsl */`
  vec2 fp=position.xz; vec4 fA=fieldA(fp); float fe=uMap.z/uMap.w*2.;
  vec3 fN=normalize(vec3(fieldA(fp-vec2(fe,0.)).x-fieldA(fp+vec2(fe,0.)).x,2.*fe,fieldA(fp-vec2(0.,fe)).x-fieldA(fp+vec2(0.,fe)).x));
  vec3 fPos=vec3(fp.x,fA.x-.13*uGrow-.5*smoothstep(.16,.02,fA.y),fp.y);
  vfCol=mix(uCol[1],uCol[0],.35)*.42; vfAO=vec2(.55*fA.z,fA.z); vfMat=vec4(uStyle.x*.5,.7,uStyle.z*.4,0.);
  vfN=normalMatrix*fN;
#define position fPos
#define normal fN
`;

export const FRAG_PARS = /* glsl */`
#ifndef FIELD_PARS
#define FIELD_PARS
varying vec3 vfCol; varying vec4 vfMat; varying vec3 vfN; varying vec2 vfAO;
#endif
`;

export const FRAG = {
  '#include <color_fragment>': 'diffuseColor.rgb*=vfCol*(.4+.6*vfAO.x);',
  '#include <roughnessmap_fragment>': 'roughnessFactor=vfMat.y;',
  '#include <metalnessmap_fragment>': 'metalnessFactor=vfMat.x;',
  // lean each facet towards the hill's own normal so light and shade model the big form too
  '#include <normal_fragment_maps>': /* glsl */`
    vec3 fFacet=normal; float fGem=0., fCut=1.;
    #ifndef FIELD_BASE
    normal=normalize(mix(normal,normalize(vfN),.4));
    // cut stones: facets alternate between deep and bright like internal reflections
    fGem=smoothstep(.2,.1,vfMat.x);
    fCut=.5+.5*sin(dot(fFacet,vec3(9.,13.,7.))+vfMat.y*9.);
    diffuseColor.rgb*=mix(1.,mix(.4,1.2,fCut*fCut),fGem);
    #endif`,
  '#include <emissivemap_fragment>': /* glsl */`
    { vec3 fV=normalize(vViewPosition);
      float rim=pow(1.-clamp(dot(fFacet,fV),0.,1.),2.5);
      float fl=smoothstep(.8,.99,dot(fFacet,normalize(vec3(-.25,.45,.86))));
      totalEmissiveRadiance+=vfCol*vfCol*vfMat.z*(mix(.75,2.2*fCut*fCut,fGem)+rim*1.1)*vfAO.x;
      totalEmissiveRadiance+=mix(vfCol,vec3(1.),.45)*vfMat.w*fl*2.2*vfAO.y; }`,
  '#include <aomap_fragment>': /* glsl */`
    reflectedLight.indirectDiffuse*=.35+.65*vfAO.x; reflectedLight.indirectSpecular*=vfAO.x;
    reflectedLight.directSpecular=min(reflectedLight.directSpecular*(.15+.85*vfAO.x),vec3(2.6));`,
};

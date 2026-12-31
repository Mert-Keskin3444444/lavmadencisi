import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const TONE = /* glsl */`
vec3 wTone(vec3 c,float ex){
 c*=ex;float l=dot(c,vec3(.2126,.7152,.0722));
 mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 vec3 v=A*c;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);v=clamp(B*v,0.,1.);
 // keep hue in the highlights: blend with a luminance-preserving curve
 vec3 h=c/(1.+l*.62);h=clamp(h,0.,1.);return mix(v,h*(.45+.55*v/max(max(v.r,max(v.g,v.b)),1e-3)),.18);}
`;
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs, un, o) => new T.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, ...o });

export function createPost(renderer, scene, camera) {
  const ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), full = renderer.extensions.has('EXT_color_buffer_float');
  const api = { shadow: new T.Color(), high: new T.Color(), sat: { value: 1 }, expo: { value: 1 }, flash: { value: new T.Vector4(1, 1, 1, 0) }, zoom: { value: 0 }, frost: { value: 0 }, anger: { value: 0 }, supported: ok };
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + 'vec3 CustomToneMapping(vec3 color){vec3 c=wTone(color,toneMappingExposure*1.22);float l=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(l),c,1.12),0.,1.);}');
  renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = T.SRGBColorSpace;

  const hdrOpt = { type: T.HalfFloatType, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const small = (o) => { if (full) { o.texture.format = T.RGBFormat; o.texture.internalFormat = 'R11F_G11F_B10F'; } o.texture.generateMipmaps = false; return o; };
  let hdr = null, samples = -1, W = 2, H = 2; const N = 5, mips = Array.from({ length: N }, () => small(new T.WebGLRenderTarget(2, 2, { ...hdrOpt, depthBuffer: false })));
  const tex = { value: null }, px = { value: new T.Vector2() };
  const first = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(14.));float b=max(c.r,max(c.g,c.b));float k=max(b-1.02,0.);k=k*k/(k+.55);return c*(k/max(b,1e-4))/(1.+b*.18);}
void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`, { t: tex, p: px });
  const down = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+p*vec2(-1.,-1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,1.)).rgb;gl_FragColor=vec4(c*.125,1.);}`, { t: tex, p: px });
  const upM = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u+p*vec2(-2.,0.)).rgb+texture2D(t,u+p*vec2(2.,0.)).rgb+texture2D(t,u+p*vec2(0.,2.)).rgb+texture2D(t,u+p*vec2(0.,-2.)).rgb;c+=2.*(texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,-1.)).rgb);gl_FragColor=vec4(c/12.*.92,1.);}`, { t: tex, p: px }, { blending: T.AdditiveBlending, transparent: true });
  const asp = { value: 1.7 }, tm = { value: 0 }, hd = { value: null }, bl = { value: null };
  const final = mk(`varying vec2 u;uniform sampler2D t,b;uniform vec3 sh,hi;uniform vec4 fl;uniform float sat,ex,zoom,fr,an,asp,tm;${TONE}
void main(){vec2 q=u-.5;vec3 c;
 if(zoom>.001){float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(t,.5+q*(1.-zoom*(float(i)+jt)*.03)).rgb;c*=.125;}else c=texture2D(t,u).rgb;
 vec3 bm=texture2D(b,u).rgb;c+=bm*(.30+an*.10);
 c=wTone(c,ex*1.22);
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,sat*1.05);
 c=mix(c,c*c*(3.-2.*c),.24);
 c+=sh*.5*(1.-smoothstep(0.,.42,l))*(1.-an*.6);c=mix(c,c*c*(3.-2.*c),an*.35);
 c*=mix(vec3(1.),hi,smoothstep(.35,1.,l)*.6);
 float vg=length(q*vec2(mix(1.,asp/1.6,.5),1.05));float v=smoothstep(.42,.95,vg);
 c*=1.-v*.5;c+=vec3(.42,.03,.0)*v*an*.24;
 float ic=smoothstep(.42,.85,vg);c=mix(c,c*vec3(.7,.95,1.15)+vec3(.03,.14,.26)*ic,fr*.7);
 c=mix(c,fl.rgb,fl.a*fl.a);c+=fl.rgb*fl.a*(1.-fl.a)*.9;
 c=mix(12.92*c,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(tm)*5.,vec2(.06711056,.00583715))));c+=(n-.5)/200.;
 gl_FragColor=vec4(c,1.);}`, { t: hd, b: bl, sh: { value: api.shadow }, hi: { value: api.high }, fl: api.flash, sat: api.sat, ex: api.expo, zoom: api.zoom, fr: api.frost, an: api.anger, asp, tm });
  const quad = new FullScreenQuad(first);
  // flash overlay for the low path
  const ov = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { fl: api.flash }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec4 fl;void main(){gl_FragColor=vec4(pow(fl.rgb,vec3(.4545)),fl.a);}' }));
  ov.frustumCulled = false; ov.renderOrder = 9999; ov.visible = false; scene.add(ov);
  const pass = (m, src, dst, clear) => { quad.material = m; tex.value = src; renderer.setRenderTarget(dst); renderer.autoClear = clear; quad.render(renderer); };
  let low = false;
  const alloc = (s) => { if (hdr && samples === s) return; hdr?.dispose(); samples = s; hdr = small(new T.WebGLRenderTarget(W, H, { ...hdrOpt, samples: s })); hd.value = hdr.texture; };
  return Object.assign(api, {
    target: () => (low ? null : hdr), anyTarget: () => mips[0], passes: [[first], [down], [upM], [final, true]], // the last one draws to the screen
    setQuality(q) { low = q === 'low' || !ok; if (!low) alloc(q === 'medium' ? 2 : 4); },
    resize(w, h, pr) { W = Math.max(2, Math.floor(w * pr)); H = Math.max(2, Math.floor(h * pr)); asp.value = w / h; if (hdr) hdr.setSize(W, H); let a = W, c = H; for (const m of mips) { a = Math.max(2, a >> 1); c = Math.max(2, c >> 1); m.setSize(a, c); } },
    render(t) {
      renderer.info.reset(); const auto = renderer.autoClear;
      if (low) { ov.visible = api.flash.value.w > .002; renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = auto; return; }
      ov.visible = false; renderer.setRenderTarget(hdr); renderer.autoClear = true; renderer.render(scene, camera); const sa = renderer.shadowMap.needsUpdate; 
      px.value.set(1 / W, 1 / H); pass(first, hdr.texture, mips[0], true);
      for (let i = 1; i < N; i++) { px.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height); pass(down, mips[i - 1].texture, mips[i], true); }
      for (let i = N - 1; i > 0; i--) { px.value.set(.5 / mips[i].width, .5 / mips[i].height); pass(upM, mips[i].texture, mips[i - 1], false); }
      bl.value = mips[0].texture; tm.value = t; quad.material = final; renderer.setRenderTarget(null); renderer.autoClear = true; quad.render(renderer); renderer.autoClear = auto;
    },
    warm() { if (low) return; tex.value = mips[1].texture; bl.value = mips[1].texture; for (const m of [first, down, upM]) { quad.material = m; renderer.setRenderTarget(mips[0]); quad.render(renderer); } quad.material = final; renderer.setRenderTarget(null); quad.render(renderer); },
  });
}

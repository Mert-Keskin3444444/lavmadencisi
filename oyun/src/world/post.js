import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './lit.js';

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
const DEPTH = 'uniform sampler2D dp;uniform vec2 nf;float lz(vec2 q){float d=texture2D(dp,q).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}'; // distance along the view axis

// medium: scene + bloom + grade in one pass, as cheap as it gets. high and ultra (HQ) add what the resolved depth buffer gives for free: contact shadows, a real lens, heat above the lava, streaks and sharpening.
const FINAL = /* glsl */`varying vec2 u;uniform sampler2D t,b,nz;uniform vec3 sh,hi,fc;uniform vec4 fl;uniform float sat,ex,zoom,fr,an,asp,tm,fv,cr,ml;uniform vec2 dof;uniform vec2 px;
#ifdef HQ
uniform sampler2D ao,ry,ln;uniform float mid,shp;uniform vec2 heat;${DEPTH}
#endif
${TONE}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 q=u-.5,w=u;vec3 c,bm=texture2D(b,u).rgb;float vg=length(q*vec2(mix(1.,asp/1.6,.5),1.05));
#ifdef HQ
 // hot air: the picture trembles where the glow of the lava stands
 float ht=dot(texture2D(b,u-vec2(0.,.035)).rgb,vec3(.3,.45,.25));ht=smoothstep(.35,1.6,ht)*(1.-fr);
 w+=heat*ht*vec2(sin(u.y*210.-tm*7.3+sin(u.x*61.+tm*2.1)*1.7)+sin(u.y*97.-tm*4.1+u.x*40.),sin(u.y*160.-tm*6.1+u.x*130.)*.6);
#endif
 if(zoom>.001){float jt=ign(gl_FragCoord.xy+floor(fract(tm*7.)*64.)*5.588238);c=vec3(0.);for(int i=0;i<ZT;i++)c+=texture2D(t,.5+q*(1.-zoom*(float(i)+jt)*(.24/float(ZT)))).rgb;c/=float(ZT);}
#ifdef HQ
 else if(dof.x>.002){float z=lz(w);vec2 e=px*vec2(1.6,-1.6);vec3 s=(texture2D(ln,w+px*1.6).rgb+texture2D(ln,w-px*1.6).rgb+texture2D(ln,w+e).rgb+texture2D(ln,w-e).rgb)*.25;c=mix(texture2D(t,w).rgb,s,smoothstep(.1,.5,dof.x*clamp(abs(z-dof.y)/z*2.-.16,0.,1.)));}
#endif
 else{c=texture2D(t,w).rgb;
#ifdef HQ
  if(shp>0.){vec3 n=texture2D(t,w+vec2(px.x,0.)).rgb+texture2D(t,w-vec2(px.x,0.)).rgb+texture2D(t,w+vec2(0.,px.y)).rgb+texture2D(t,w-vec2(0.,px.y)).rgb;n=c-n*.25;c+=clamp(n*shp,-c*.3,c*.3);}
#endif
 }
 if(fv>.002&&cr>0.){vec2 o=q*vg*fv*cr;c.r=mix(c.r,texture2D(t,w+o).r,.85);c.b=mix(c.b,texture2D(t,w-o).b,.85);}
#ifdef HQ
 vec2 oz=texture2D(ao,w).rg;float hl=smoothstep(.35,1.7,dot(c,vec3(.3,.5,.2)));c*=mix(sh*.5+vec3(.1),vec3(1.),mix(oz.x,1.,hl));
 // light in the air: thin in front of the hill, thick before the far wall, and never on top of what glows itself
 c+=(bm*(.42+an*.1+fv*.2)+texture2D(ry,u).rgb*(.85+.85*min(mid*.027,1.)+fv)*(.12+smoothstep(mid*.97,mid*1.3,oz.y*96.)))*(1.-hl*.6);
#else
 c+=bm*(.30+an*.10+fv*.16);
#endif
 if(fv>.002){ // the fire of the moment licks around the frame
  float n=texture2D(nz,vec2(u.x*asp*.9,u.y*.55-tm*.22)).b*.6+texture2D(nz,vec2(u.x*asp*1.7+.4,u.y*1.1-tm*.47)).a*.55;
  float e=smoothstep(.44,1.,vg+(n-.5)*.26),h=e*e*(.35+n);c=c*mix(vec3(1.),vec3(1.08,.98,.86),fv*(.35+e))+(fc*(e*.16+h*.5)+vec3(1.,.62,.2)*h*h*.5)*fv;
 }
 // a flash burns the picture out like film, it does not lay a grey sheet over it
 float lb=max(fl.r,max(fl.g,fl.b));c=c*(1.+fl.a*fl.a*lb*9.)+fl.rgb*fl.a*fl.a*fl.a*.5;
 c=wTone(c,ex*1.22);
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,sat*1.05);
 c=mix(c,c*c*(3.-2.*c),.24);
 c+=sh*.5*(1.-smoothstep(0.,.42,l))*(1.-an*.6);c=mix(c,c*c*(3.-2.*c),an*.35);
 c*=mix(vec3(1.),hi,smoothstep(.35,1.,l)*.6);
 float v=smoothstep(.42,.95,vg);
 c*=1.-v*.5;c+=vec3(.42,.03,.0)*v*an*.24;
 float ic=smoothstep(.42,.85,vg);c=mix(c,c*vec3(.7,.95,1.15)+vec3(.03,.14,.26)*ic,fr*.7);
 if(fl.a>.002){vec3 F=fl.rgb;if(ml>0.){float r=length(q*vec2(asp,1.)),a=atan(q.y,q.x*asp)*.3183;vec4 n=texture2D(nz,vec2(a*2.,.22/(r+.12)+tm*.9)),m=texture2D(nz,vec2(a*3.+.3,.1/(r+.1)+tm*1.6));float h=(1.-smoothstep(.0,.3,n.r))*.9+m.b*.8+smoothstep(.55,.0,r)*.55;F=mix(F*F*.45,mix(F*1.15,vec3(1.,.95,.78),smoothstep(1.05,1.7,h)),smoothstep(.25,1.,h));}
  c=mix(c,F,lb>.05?smoothstep(.42,1.,fl.a):fl.a);}
 c=mix(12.92*c,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 float n=ign(gl_FragCoord.xy+fract(tm)*5.);c+=(n-.5)/200.;
 gl_FragColor=vec4(c,1.);}`;

export function createPost(renderer, scene, camera) {
  const ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), full = renderer.extensions.has('EXT_color_buffer_float');
  const api = { shadow: new T.Color(), high: new T.Color(), sat: { value: 1 }, expo: { value: 1 }, flash: { value: new T.Vector4(1, 1, 1, 0) }, melt: { value: 0 }, zoom: { value: 0 }, frost: { value: 0 }, anger: { value: 0 }, dof: { value: new T.Vector2() }, mid: { value: 37 }, supported: ok };
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + 'vec3 CustomToneMapping(vec3 color){vec3 c=wTone(color,toneMappingExposure*1.22);float l=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(l),c,1.12),0.,1.);}');
  renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = T.SRGBColorSpace;

  const hdrOpt = { type: T.HalfFloatType, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const small = (o) => { if (full) { o.texture.format = T.RGBFormat; o.texture.internalFormat = 'R11F_G11F_B10F'; } o.texture.generateMipmaps = false; return o; }, rt = (o) => new T.WebGLRenderTarget(2, 2, { ...hdrOpt, depthBuffer: false, ...o });
  let hdr = null, samples = -1, deep = false, W = 2, H = 2, low = false, HQ = false; const N = 5, mips = Array.from({ length: N }, () => small(rt())), air = [0, 1, 2, 3].map(() => small(rt())), blur = small(rt()), occ = [0, 1].map(() => rt({ type: T.UnsignedByteType, format: T.RGFormat }));
  const O = new T.Vector3(), tex = { value: null }, px = { value: new T.Vector2() }, dp = { value: null }, nf = { value: new T.Vector2() }, asp = { value: 1.7 };
  const first = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(14.));float b=max(c.r,max(c.g,c.b));float k=max(b-1.02,0.);k=k*k/(k+.55);return c*(k/max(b,1e-4))/(1.+b*.18);}
void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`, { t: tex, p: px });
  const down = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+p*vec2(-1.,-1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,1.)).rgb;gl_FragColor=vec4(c*.125,1.);}`, { t: tex, p: px });
  // four bilinear taps between the texels weigh like the nine of a tent filter
  const upM = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){gl_FragColor=vec4((texture2D(t,u+p*vec2(-1.,-1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p*vec2(1.,1.)).rgb)*.25*k,1.);}`, { t: tex, p: px, k: { value: 1 } }, { blending: T.AdditiveBlending, transparent: true });
  // light smeared sideways as by a cinema lens; only what is far brighter than white
  const smear = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);float W=0.;for(int i=-3;i<4;i++){float w=exp(-abs(float(i))*.42);float x=u.x+float(i)*p.x;vec3 s=min(texture2D(t,vec2(x,u.y)).rgb,vec3(4.))*step(abs(x-.5),.5);if(k>0.){float b=max(s.r,max(s.g,s.b));s*=smoothstep(k,k*3.,b);}c+=s*w;W+=w;}gl_FragColor=vec4(c/W,1.);}`, { t: tex, p: px, k: { value: 1 } });
  // beams through the steam: what glows is dragged away from a point under the lake, so rock, crane and scoop cut dark lanes into the light
  const beam = mk(`varying vec2 u;uniform sampler2D t;uniform vec3 o;uniform float k;void main(){vec2 d=(o.xy-u)*o.z;vec3 c=vec3(0.);float W=0.;for(int i=0;i<8;i++){float w=1.-float(i)*k;c+=texture2D(t,u+d*float(i)).rgb*w;W+=w;}gl_FragColor=vec4(c/W,1.);}`, { t: tex, o: { value: new T.Vector3() }, k: { value: .09 } }), glue = mk('varying vec2 u;uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}', { t: tex, k: { value: 4 } }, { blending: T.AdditiveBlending, transparent: true });
  // depth of field, only while a shot asks for it: worked out at half size, the full picture keeps its sharp edges
  const lens = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 dof;uniform float asp;${DEPTH}
void main(){float z=lz(u),R=dof.x*clamp(abs(z-dof.y)/z*2.-.16,0.,1.)*.0078,a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,W=1.;vec3 c=min(texture2D(t,u).rgb,vec3(9.));
 if(R>.0004)for(int i=1;i<15;i++){a+=2.39996;vec2 o=vec2(cos(a),sin(a)*asp)*R*sqrt(float(i)/15.);vec3 s=min(texture2D(t,u+o).rgb,vec3(9.));float q=lz(u+o),m=q<z-.6&&abs(q-dof.y)<dof.y*.09?.03:1.;m*=1.+dot(s,vec3(.12));c+=s*m;W+=m;}
 gl_FragColor=vec4(c/W,1.);}`, { t: tex, dof: api.dof, asp, dp, nf });
  // contact shadows from depth alone: opposite pairs of samples tell a hollow from a slope, so no normals are needed and flat ground stays clean
  const shade = mk(`varying vec2 u;uniform float asp,fo;${DEPTH}
void main(){float z=lz(u);if(z>95.){gl_FragColor=vec4(1.);return;}
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*3.1416,s=0.;
 for(int i=0;i<PAIRS;i++){float R=.28+1.25*float(i)/float(PAIRS);a+=2.39996;vec2 o=vec2(cos(a)/asp,sin(a))*(R*fo/z);
  float A=z-lz(u+o),B=z-lz(u-o);float g=smoothstep(R*3.,R*1.2,max(abs(A),abs(B)));
  s+=clamp((A+B)*.5/R*1.7-.06,0.,1.)*g;}
 gl_FragColor=vec4(1.-clamp(s/float(PAIRS)*1.3,0.,.9),z/96.,0.,1.);}`, { dp, nf, asp, fo: { value: 1 } }, { defines: { PAIRS: 3 } });
  const soft = mk(`varying vec2 u;uniform vec2 p;uniform sampler2D t;
void main(){vec2 c=texture2D(t,u).rg;float W=1.,s=c.x;for(int i=0;i<4;i++){vec2 o=(i==0?vec2(1.5,.5):i==1?vec2(-.5,1.5):i==2?vec2(-1.5,-.5):vec2(.5,-1.5))*p,d=texture2D(t,u+o).rg;float w=step(abs(d.y-c.y),.012)+.001;s+=d.x*w;W+=w;}gl_FragColor=vec4(s/W,c.y,0.,1.);}`, { t: tex, p: px });
  const fv = { value: 0 }, fc = { value: new T.Color('#ff7a1c') }, un = { t: { value: null }, b: { value: null }, ao: { value: null }, ry: { value: null }, ln: { value: blur.texture }, mid: api.mid, nz: U.uNoise, dp, nf, px: { value: new T.Vector2() }, heat: { value: new T.Vector2() }, sh: { value: api.shadow }, hi: { value: api.high }, fc, fl: api.flash, ml: api.melt, sat: api.sat, ex: api.expo, zoom: api.zoom, fr: api.frost, an: api.anger, dof: api.dof, asp, tm: { value: 0 }, fv, cr: { value: .007 }, shp: { value: 0 } };
  const plain = mk(FINAL, un, { defines: { ZT: 8 } }), rich = mk(FINAL, un, { defines: { HQ: 1, ZT: 10 } });
  const quad = new FullScreenQuad(first);
  // low draws straight to the screen: the flash is one plain quad, the fever a frame that leaves the middle of the picture untouched
  const flat = (g, un, vs, fs) => { const o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: un, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs, fragmentShader: fs })); o.frustumCulled = false; o.renderOrder = 9999; o.visible = false; scene.add(o); return o; };
  const ov = flat(new T.PlaneGeometry(2, 2), { fl: api.flash }, 'void main(){gl_Position=vec4(position.xy,0.,1.);}', 'uniform vec4 fl;void main(){gl_FragColor=vec4(pow(fl.rgb,vec3(.4545)),fl.a);}');
  const rg = new T.BufferGeometry(), rp = [], ri = [], RN = 48; for (let i = 0; i <= RN; i++) { const a = i / RN * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), m = 1.02 / Math.max(Math.abs(x), Math.abs(y)); rp.push(x * .8, y * .74, 0, x * m, y * m, 1); if (i) ri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setIndex(ri);
  const rim = flat(rg, { fv, fc, tm: un.tm }, 'varying vec2 q;uniform float tm;void main(){float a=atan(position.y,position.x);q=vec2(position.z,a);gl_Position=vec4(position.xy*(1.+(1.-position.z)*.05*(sin(a*5.+tm*3.1)+sin(a*9.-tm*4.3))),0.,1.);}', 'varying vec2 q;uniform float fv,tm;uniform vec3 fc;void main(){gl_FragColor=vec4(pow(min(fc,vec3(1.)),vec3(.4545)),q.x*q.x*fv*(.62+.1*sin(q.y*7.+tm*5.)));}');
  const pass = (m, src, dst, clear) => { quad.material = m; tex.value = src; renderer.setRenderTarget(dst); renderer.autoClear = clear; quad.render(renderer); };
  const alloc = (s, d) => {
    if (hdr && samples === s && deep === d) return; hdr?.depthTexture?.dispose(); hdr?.dispose(); samples = s; deep = d; const o = { ...hdrOpt, samples: s, resolveDepthBuffer: d }; // without a reader the depth is thrown away inside the chip: a gift for phones
    if (d) { o.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); o.depthTexture.minFilter = o.depthTexture.magFilter = T.NearestFilter; }
    hdr = small(new T.WebGLRenderTarget(W, H, o)); un.t.value = hdr.texture; dp.value = d ? hdr.depthTexture : null;
  };
  let fever = 0, hitK = 0, hitT = 0, calm = false; const hitC = new T.Color(), warmC = new T.Color('#ff7a1c');
  function picture(t) {
    renderer.info.reset(); const auto = renderer.autoClear;
    if (low) { un.tm.value = t; rim.visible = fv.value > .01; ov.visible = api.flash.value.w > .002; renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = auto; return; }
    ov.visible = rim.visible = false; renderer.setRenderTarget(hdr); renderer.autoClear = true; renderer.render(scene, camera);
    px.value.set(1 / W, 1 / H); pass(first, hdr.texture, mips[0], true);
    for (let i = 1; i < N; i++) { px.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height); pass(down, mips[i - 1].texture, mips[i], true); }
    if (HQ) {
      nf.value.set(camera.near, camera.far); const S = smear.uniforms; shade.uniforms.fo.value = camera.projectionMatrix.elements[5] * .5;
      S.k.value = .4; px.value.set(1.6 / mips[2].width, 0); pass(smear, mips[2].texture, air[0], true);
      S.k.value = 0; px.value.set(5 / air[0].width, 0); pass(smear, air[0].texture, air[1], true); px.value.set(13 / air[0].width, 0); pass(smear, air[1].texture, air[0], true);
      const o = beam.uniforms.o.value; O.set(-2.2, -7, -3).project(camera); const front = O.z < 1; o.set(O.x * .5 + .5, O.y * .5 + .5, front ? .0125 : 0); pass(beam, mips[2].texture, air[2], true); o.z = front ? .1 : 0; pass(beam, air[2].texture, air[3], true);
      pass(shade, null, occ[0], true); px.value.set(1 / occ[0].width, 1 / occ[0].height); pass(soft, occ[0].texture, occ[1], true); un.ao.value = occ[1].texture; un.ry.value = air[3].texture; if (api.dof.value.x > .002 && api.zoom.value <= .001) pass(lens, hdr.texture, blur, true);
    }
    for (let i = N - 1; i > 1; i--) { px.value.set(.75 / mips[i].width, .75 / mips[i].height); pass(upM, mips[i].texture, mips[i - 1], false); }
    if (HQ) pass(glue, air[0].texture, mips[1], false);
    un.b.value = mips[1].texture; un.tm.value = t; un.px.value.set(1 / W, 1 / H); un.heat.value.set(1.1 / H / asp.value, 1.1 / H); quad.material = HQ ? rich : plain; renderer.setRenderTarget(null); renderer.autoClear = true; quad.render(renderer); renderer.autoClear = auto;
  }
  return Object.assign(api, {
    focus(k, d) { const o = api.dof.value; o.x = k; if (k > 0) o.y = d; }, // a real lens for the cinematic shots of high and ultra: sharp at distance d
    fever(k) { fever = Math.min(1, Math.max(0, +k || 0)); }, setCalm(b) { calm = !!b; un.cr.value = b ? 0 : .007; },
    // one bright frame, gone in a third of a second; many in a row melt into one, so it never flickers
    hit(color, k = 1) { k = Math.min(.85, Math.max(0, k)) * (calm ? .3 : 1); if (!(k > hitK)) return; if (color !== undefined) hitC.set(color); hitK = k; hitT = 0; },
    // called once per step after the camera has written its own fade into flash
    step(dt) {
      const f = api.flash.value; fv.value += (fever - fv.value) * Math.min(1, dt * 9); if (!fever && fv.value < .003) fv.value = 0; if (fv.value) fc.value.copy(U.uLavaB.value).lerp(warmC, .55).multiplyScalar(1.5);
      if (hitK > 0) { hitT += dt; const a = hitK * Math.pow(Math.max(0, 1 - hitT / .38), 2.2); if (a > f.w) f.set(hitC.r, hitC.g, hitC.b, a); if (hitT > .38) hitK = 0; }
    },
    target: () => (low ? null : hdr), anyTarget: () => mips[0], passes: [[first], [down], [upM], [smear, false, 'high'], [beam, false, 'high'], [glue, false, 'high'], [lens, false, 'high'], [shade, false, 'high'], [soft, false, 'high'], [plain, true, 'medium'], [rich, true, 'high']], // material, drawn to the screen, only used in this quality (high stands for ultra too)
    setQuality(q) { low = q === 'low' || !ok; HQ = q === 'high' || q === 'ultra'; if (!low) alloc(HQ ? 4 : 2, HQ); },
    resize(w, h, pr) {
      W = Math.max(2, Math.floor(w * pr)); H = Math.max(2, Math.floor(h * pr)); asp.value = w / h; un.shp.value = pr < Math.min(1.5, globalThis.devicePixelRatio || 1) - .01 ? .35 : 0; if (hdr) hdr.setSize(W, H); let a = W, c = H; const half = (n) => Math.max(2, n >> 1);
      mips.forEach((m, i) => { a = half(a); c = half(c); m.setSize(a, c); if (!i) { blur.setSize(a, c); for (const o of occ) o.setSize(a, c); } if (i === 2) air.forEach((o, j) => o.setSize(j < 2 ? half(a) : a, c)); });
    },
    over: null, // the Süpernova paints over the finished picture; while it covers everything the mine rests
    render(t) { const o = api.over, k = o?.cover || 0; if (k < 1) picture(t); else renderer.info.reset(); if (k > 0) o.draw(); },
    warm(few) { if (low) return; tex.value = mips[1].texture; un.b.value = un.ao.value = un.ry.value = mips[1].texture; for (const m of [first, down, upM, ...(HQ || !few ? [smear, beam, glue, shade, soft, lens] : [])]) { quad.material = m; renderer.setRenderTarget(mips[0]); quad.render(renderer); } renderer.setRenderTarget(null); for (const m of few ? [HQ ? rich : plain] : [plain, rich]) { quad.material = m; quad.render(renderer); } }, // few: only those of this quality. A pass drawn to the screen by mistake would be compiled a second time
  });
}

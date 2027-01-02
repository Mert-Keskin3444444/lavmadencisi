import * as T from 'three';
import { U } from './lit.js';
import { clamp, ss } from './util.js';
import { skyOf } from '../evren.js';

// The Süpernova, painted by one full-screen shader after everything else. While it covers the picture the mine is not drawn at all, so it costs less than play.
//   play(boom, done)  the white of the eruption shrinks to the old world, which cracks, falls into itself and bursts; boom() at the darkest moment, done() when the new nebula stands
//   hold(n)           the nebula alone, waiting for a choice (also after a reload)
//   tint(n)           the nebula leans towards universe n
//   enter(n, there)   through the tunnel into universe n; there() in full light, then the picture opens on the mine
const FS = /* glsl */`varying vec2 u;uniform sampler2D nz;uniform vec3 A,B,C;uniform float T,asp,W,P,K,I,R,H,G,V,Z,F,O,S;
#define N(p) texture2D(nz,p)
float hh(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float stars(vec2 p,float dens){vec2 i=floor(p),f=p-i-.5;float h=h2(i);vec2 o=(vec2(h2(i+3.1),h2(i+7.7))-.5)*.7;float d=length(f-o);return step(1.-dens,h)*(smoothstep(.09,.0,d)+.14*smoothstep(.42,.0,d))*(.6+.4*sin(T*(1.+h*3.)+h*90.));}
// needles of light that run along the rays, outward for the tunnel, inward for the fall
vec3 needles(float r,float a,float n,float s,float len){float i=floor(a*n),h=hh(i+s),x=fract(a*n)-.5;float z=fract(h*9.7+Z*(.35+.65*hh(i+s+5.)));float e=z*z*2.6,w=smoothstep(.5,.1,abs(x)*(1.+1.6*h));float b=smoothstep(e*(1.-len)-.02,e,r)*step(r,e+.004)*w*smoothstep(0.,.25,z);return mix(mix(A,B,step(.55,hh(i+s+2.))),vec3(1.),.35+.5*h)*b;}
void main(){
 vec2 p=(u-.5)*vec2(asp,1.)*2.;p/=min(1.,asp*.95+.12);float r=length(p);vec2 d=p/max(r,1e-4);float a=atan(p.y,p.x)*.15915+.5;
 vec2 q=p*(1.+I*1.9/(r+.12)-.22*smoothstep(0.,1.,H));
 vec4 n1=N(q*.09+vec2(S*.37,T*.0012)),n2=N(q*.21+vec2(.3-T*.0016,S*.21));
 vec3 c=vec3(.013,.008,.03)+A*.10*smoothstep(.45,.9,n1.b*.7+n2.a*.35)*(1.-I)+B*.07*smoothstep(.5,.95,n1.a*.6+n2.b*.45);
 float calm=1.-smoothstep(.0,.5,V);
 c+=(vec3(1.,.96,.9)*stars(q*6.,.09)*1.1+mix(A,vec3(1.),.6)*stars(q*13.+9.,.10)*.55+vec3(.8,.85,1.)*stars(q*25.+4.,.18)*.32)*calm*(1.-.75*I);
 if(V>.001){c+=(needles(r,a,46.,1.,.25+.5*V)+needles(r,a,83.,7.,.2+.5*V)*.8+needles(r,a,131.,3.,.15+.5*V)*.6)*V*(.35+r);float t1=N(d*.17+vec2(S,Z*.22-.09/(r+.12))).b,t2=N(d*.33+vec2(.4,Z*.31-.13/(r+.12))).a;c+=(A*smoothstep(.42,.85,t1)*1.1+B*smoothstep(.45,.85,t2)*.8)*V*smoothstep(.0,.9,r);c+=mix(C,vec3(1.),.4)*V*V*.16/(r*r*3.+.05);}
 // the new nebula: threads that all point to the middle, two shells of light, a young star
 if(H>.001){float s=N(d*.13+vec2(S*.61,.2)).b,f=N(d*.30+vec2(S*.3+r*.04-R*.03,.1)).b,g=N(p*.10+vec2(S*.7,T*.002)).b;vec2 w=p+(N(p*.12+S).ba-.5)*.62;
  float v1=1.-abs(N(w*.13+vec2(S*.3,T*.0015)).b*2.-1.),v2=1.-abs(N(w*.29+vec2(.2-T*.002,S)).b*2.-1.),v3=1.-abs(N(w*.17+vec2(S,.6)).a*2.-1.);v1*=v1*v1;v2*=v2*v2;v3*=v3;
  float R1=R*(.66+.62*s),e=(r-R1)/(.10+.26*R),l=(r-R1*.62)/(.12+.22*R),sh=exp(-e*e),in1=exp(-l*l),th=v1*v1*1.5+v2*v2*.9+smoothstep(.45,.85,f)*.5;
  vec3 o=A*sh*(.16+1.15*th+.5*smoothstep(.4,.8,g))+B*in1*(.20+.75*smoothstep(.35,.75,g)+.8*v3*v1)+mix(A,B,.5)*exp(-r*r/(R*R*.9+.01))*.10+mix(C,vec3(1.),.35)*sh*v1*v1*v2*1.6;
  o*=1.-.6*smoothstep(.62,.30,N(w*.21+vec2(.5,S)).b)*smoothstep(.1,.5,r);
  o+=C*.26*exp(-r*r/(.02+R*R*.09));float q1=exp(-r*34.)*2.4+.012/(r*r*9.+.011);o+=mix(C,vec3(1.),.7)*q1*.55;vec2 x=abs(p);o+=mix(C,vec3(1.),.6)*(exp(-x.y*150.)*exp(-x.x*5.)+exp(-x.x*150.)*exp(-x.y*5.))*.55;
  c=c*(1.-.35*H*sh)+o*H;}
 if(G>0.&&G<1.){float y=(r-G*2.7)/(.02+.05*G);c+=mix(C,vec3(1.),.5)*(exp(-y*y)*1.5+exp(-max(-y,0.)*.35)*step(y,0.)*.25)*(1.-G)*(1.-G);}
 // the old world: dark rock, magma in the cracks, light that finds its way out
 if(P>.0008){float l=r/P,k2=K*K;float ray=N(d*.21+vec2(.7,T*.006)).b*.65+N(d*.47+vec2(T*.01,.2)).a*.45;c+=vec3(1.,.55,.2)*exp(-max(l-1.,0.)*2.6)*(.16+K*.7)+vec3(1.,.82,.55)*smoothstep(.52,.95,ray)*k2*smoothstep(5.5,1.,l)*1.5;
  for(int i=0;i<9;i++){float f=float(i),v=T*(.25+.3*hh(f+2.))*(1.+K*2.)+f*2.4,z=sin(v);vec2 o=vec2(cos(v),z*.32+.12*sin(f*5.))*P*(1.45+.75*hh(f))*(1.-.35*K);float w=P*(.035+.05*hh(f+9.)),b=length((p-o)*mat2(.8,.6,-.6,.8)*vec2(1.,1.35));if(z<0.||l>1.)c=mix(c,mix(vec3(.16,.10,.15),vec3(1.,.5,.2),.25+.4*K+.3*o.y/P),smoothstep(w,w*.82,b));}
  if(l<1.){float z=sqrt(1.-l*l);vec3 m=vec3(p/P,z);vec2 g=vec2(atan(m.x,m.z)*.16+T*.011,asin(clamp(m.y,-1.,1.))*.17);vec4 e=N(g*1.7+.13),f=N(g*4.3+.4),h=N(g*.8+.6);
   float rk=e.b*.55+f.a*.45,lt=max(dot(m,normalize(vec3(-.55,.6,.58))),0.);vec3 s=mix(vec3(.10,.05,.10),vec3(.50,.30,.32),smoothstep(.3,.75,rk))*(lt*1.35+.07);
   float ck=abs(h.b*.62+e.a*.38-.5),wd=.012+.075*K;float cr=smoothstep(wd,wd*.25,ck),gl=smoothstep(wd*4.,0.,ck);s=mix(s,mix(vec3(1.,.38,.06),vec3(1.,.93,.7),smoothstep(.2,1.,cr)*(.25+K*.75))*(1.+K),cr)+vec3(1.,.30,.05)*gl*(.22+K*.6);
   s+=vec3(1.,.55,.25)*pow(1.-z,3.)*(.35+K);c=mix(c,s,smoothstep(1.,.985,l));}}
 if(I>.001)c+=mix(vec3(1.,.8,.55),vec3(1.),.4)*(.0011+.006*I*I)/(r*r+.0006)*I;
 if(W>.001){float y=r-W;c=mix(c,vec3(3.6,3.3,2.9),smoothstep(.03+W*.12,0.,y));c+=vec3(1.,.72,.38)*exp(-max(y,0.)*(5./(W+.35)))*step(0.,y)*min(1.,W*3.);}
 c=1.-exp(-c*1.55);c=pow(c,vec3(.86));c*=1.-.28*smoothstep(.6,2.,r)*(1.-V*.5);c=mix(c,mix(vec3(1.),C,.35),F);c+=(h2(u*917.+fract(T))-.5)/170.;
 gl_FragColor=vec4(c,O);}`;

export function createNova(renderer) {
  let quiet = false; const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), calm = () => quiet || !!still?.matches;
  const V = (h) => new T.Color(h).convertLinearToSRGB(), sky = skyOf(0), f = (value = 0) => ({ value }), un = { nz: U.uNoise, A: { value: V(sky.a) }, B: { value: V(sky.b) }, C: { value: V(sky.c) }, T: f(), asp: f(1.6), W: f(), P: f(), K: f(), I: f(), R: f(1), H: f(), G: f(), V: f(), Z: f(), F: f(), O: f(), S: f() };
  const mat = new T.ShaderMaterial({ uniforms: un, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad);
  const to = { A: V(sky.a), B: V(sky.b), C: V(sky.c) }, io = (a, b, x) => ss(a, b, x), set = (o) => { for (const k in o) un[k].value = o[k]; };
  let mode = '', t = 0, cb1 = null, cb2 = null, lean = 3;
  const blank = () => set({ W: 0, P: 0, K: 0, I: 0, R: 1, H: 0, G: 0, V: 0, F: 0, O: 1 }), once = (n) => { const c = n === 1 ? cb1 : cb2; if (n === 1) cb1 = null; else cb2 = null; c?.(); };
  const aim = (n, now) => { const s = skyOf(n); to.A.copy(V(s.a)); to.B.copy(V(s.b)); to.C.copy(V(s.c)); un.S.value = now ? (n * 0.618) % 1 : un.S.value; if (now) for (const k of 'ABC') un[k].value.copy(to[k]); };
  const api = {
    get on() { return mode !== ''; }, get mode() { return mode; }, get cover() { return mode === '' ? 0 : un.O.value; },
    play(boom, done, n = 0) { blank(); mode = 'play'; t = 0; cb1 = boom; cb2 = done; aim(n, true); set({ W: 3.4 }); },
    hold(n = 0) { if (mode === 'hold') return; blank(); mode = 'hold'; t = 0; aim(n, true); set({ H: 1, R: 1.05 }); },
    tint(n) { lean = 3; aim(n); },
    enter(n, there) { if (mode !== 'hold') api.hold(n); mode = 'enter'; t = 0; cb1 = there; lean = 6; aim(n); },
    stop() { mode = ''; un.O.value = 0; cb1 = cb2 = null; },
    aspect(a) { un.asp.value = a; }, setCalm(b) { quiet = !!b; },
    update(dt) {
      if (!mode) return; t += dt; un.T.value = (un.T.value + dt) % 3600; const soft = calm(), e = 1 - Math.exp(-dt * lean); for (const k of 'ABC') un[k].value.lerp(to[k], e);
      if (mode === 'play') {
        const x = t; // 0 white, 1.2 the old world, 3.2 it falls, 3.95 dark, 4.05 the burst, 6.6 the nebula stands
        const fall = io(3.15, 3.85, x), b = x - 4.05;
        set({ W: x < 1.25 ? 3.4 * Math.pow(1 - clamp(x / 1.25), 2.6) : 0, P: b < 0 ? (.62 - .10 * io(0, 2.4, x)) * (1 - fall * fall) * (1 + (soft ? 0 : .012 * Math.sin(x * 71) * io(1.6, 3.1, x))) : 0, K: io(1, 3.2, x), I: b < 0 ? fall * (1 - .92 * io(3.86, 4.02, x)) : 0 });
        if (b >= 0) { once(1); const g = clamp(b / 1.7); set({ F: (soft ? .35 : 1) * Math.pow(1 - clamp(b / .75), 2.2), G: g, H: io(0, .5, b), R: .12 + .93 * (1 - Math.pow(1 - clamp(b / 2.9), 3.2)), I: 0, V: soft ? 0 : .8 * Math.pow(1 - clamp(b / 1.1), 2) }); un.Z.value += dt * 1.6 * (1 - clamp(b / 1.1)); }
        if (b > 2.1) { mode = 'hold'; t = 0; once(2); }
      } else if (mode === 'hold') { const k = Math.min(1, dt * 1.5); un.R.value += (1.05 + .05 * Math.sin(un.T.value * .4) - un.R.value) * k; un.V.value *= 1 - k; un.G.value = 0; un.F.value = 0; un.H.value = 1; }
      else if (mode === 'enter') {
        const x = t, go = soft ? 0 : io(.05, 1.5, x); un.Z.value += dt * (.3 + 2.6 * go * go);
        if (x < 1.85) set({ V: go, H: 1 - io(.15, 1, x), R: 1.05 + 3.2 * Math.pow(io(0, 1.3, x), 2), F: Math.pow(io(1.15, 1.8, x), 2) * (soft ? .8 : 1) });
        else { once(1); const o = clamp((x - 1.95) / .8); set({ F: 1 * (soft ? .8 : 1), O: 1 - io(0, 1, o) }); if (o >= 1) api.stop(); }
      }
    },
    draw() { const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, cam); renderer.autoClear = a; },
    // compiled in the background as soon as a Süpernova comes near
    warm() { if (api.ready) return; api.ready = true; const o = un.O.value; renderer.compile(scene, cam); un.O.value = o; },
  };
  return api;
}

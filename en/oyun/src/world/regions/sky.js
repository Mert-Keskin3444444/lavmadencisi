import * as T from 'three';
import { ALL } from './stage.js';

// What is seen where the wall of the cave breaks open: a wide curved screen far behind, painted by a shader of its own for every kind of place.
// p.x = metres along the screen (0 = middle of the back wall, the left edge of the picture is about -36), p.y = metres above the horizon.
// Colours come from the theme: uS0 top, uS1 horizon, uS2 far shapes, uS3 near shapes, uS4 accent.
export const COSMOS = 1, AURORA = 2, CITY = 3, FOREST = 4, DESERT = 5, OCEAN = 6, CRYSTAL = 7, WAR = 8, TEMPLE = 9, STORM = 10, CORE = 11, CAVERN = 12;
const HEAD = /* glsl */`
uniform sampler2D uNoise;uniform float uSeed,uTime,uVar,uFlash,uBeat,uAnger,uHx,uShow;uniform vec3 uS0,uS1,uS2,uS3,uS4,uFogA,uLavaLight,uHero;varying vec2 vP;
#define T uTime
vec4 N(vec2 p){return texture2D(uNoise,p);}
float hh(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cx(float q){return (cameraPosition.x-7.5)*q;}
float stars(vec2 p,float dens){vec2 i=floor(p),f=p-i-.5;float h=h2(i);vec2 o=(vec2(h2(i+3.1),h2(i+7.7))-.5)*.7;float d=length(f-o);return step(1.-dens,h)*(smoothstep(.1,.0,d)+.12*smoothstep(.42,.0,d))*(.55+.45*sin(T*(1.+h*3.)+h*90.));}
// a row of pointed low-poly hills: height, lit side, own number
vec3 peaks(float x,float s,float w){float i=floor(x);vec3 r=vec3(-9.);for(int k=-1;k<2;k++){float c=i+float(k),h=hh(c+s),o=x-c-.15-.7*hh(c+s+7.);float y=(.35+.65*h)-abs(o)*(w+w*.7*h);if(y>r.x)r=vec3(y,o,h);}return r;}
vec3 lay(vec3 c,vec3 l,float d){return mix(c,l,clamp(d*7.,0.,1.));}
// sea of mist below the horizon
vec3 mist(vec3 c,vec2 p,vec3 m,float y0){float n=N(vec2(p.x*.013+T*.0016,p.y*.045)).b*.6+N(vec2(p.x*.027-T*.0022,p.y*.08+.4)).b*.4;return mix(c,m*(.62+.75*n),smoothstep(y0,y0-3.6,p.y+(n-.5)*3.2));}
`;
const BODY = {
  [COSMOS]: `
vec3 sky(vec2 p){
 vec2 q=p*.017;vec4 w=N(q*.7+vec2(T*.0005,.21)),n=N(q*1.3+(w.ba-.5)*.28+vec2(T*.0008,0.));
 float d1=smoothstep(.4,.95,n.b*.6+w.b*.55),d2=smoothstep(.5,1.,n.a*.45+w.b*.6);
 vec3 c=uS0*.7+uS1*(d1*.95+.05)+uS2*d2*d2*1.5;c*=1.-.65*smoothstep(.55,.8,N(q*1.9+.4).b)*(1.-d2);
 c+=vec3(1.,.95,.9)*stars(p*.55,.22)*2.6+mix(uS4,vec3(1.),.4)*stars(p*1.3+9.,.16)*1.5+uS1*d1*stars(p*2.6,.3)*3.;
 float kind=mod(uVar,3.);vec2 P=vec2(-24.+uHx,1.6);float R=6.4;
 if(kind>.5&&kind<1.5){ // a black hole that bends its own burning disc
  vec2 d=(p-P-vec2(.5,.8))/4.6;d=mat2(.95,-.31,.31,.95)*d;float l=length(d),a=atan(d.y,d.x);
  vec2 e=vec2(d.x,d.y*4.2);float r=length(e),t=N(vec2(atan(e.y,e.x)*.318+T*.02/(r*.3+.2),r*.35-T*.03)).b;
  float disc=smoothstep(.95,1.15,r)*smoothstep(2.9,1.3,r)*(.35+1.3*t)*(1.+.6*d.x);float halo=smoothstep(.09,.0,abs(l-1.02))*1.6+smoothstep(.5,.0,abs(l-1.05))*.5*(.4+t);
  c*=smoothstep(.7,1.25,l);c+=(uS3*2.2+vec3(.5,.35,.2))*halo;float front=step(d.y,0.);c=mix(c,vec3(0.),step(l,.93)*(1.-front*step(.02,disc)));c+=mix(uS3,vec3(1.,.95,.85),smoothstep(1.9,1.,r))*disc*2.4*max(front,step(.93,l));
 }else{ // a ringed giant
  vec2 d=(p-P)/R;float l=length(d);vec2 rd=mat2(.93,.36,-.36,.93)*d;vec2 e=vec2(rd.x,rd.y*3.7);float r=length(e);
  float ring=smoothstep(1.32,1.38,r)*smoothstep(2.15,2.08,r)*(.35+.65*step(.3,fract(r*5.3+.2*sin(r*31.))))*(1.-smoothstep(1.72,1.74,r)*smoothstep(1.82,1.8,r)*.85);
  c+=uS3*.5*exp(-max(l-1.,0.)*7.)*step(1.,l);
  if(l<1.){float z=sqrt(1.-l*l);vec3 nn=vec3(d,z);float df=max(dot(nn,normalize(vec3(.75,.55,.42))),0.);float b=N(vec2(rd.x*.16/(.35+z)+T*.0016,rd.y*.75)).b*.6+N(vec2(rd.x*.04,rd.y*1.7)).a*.5;
   vec3 s=mix(uS3,mix(uS2,vec3(1.),.25),smoothstep(.3,.8,b));s=mix(s,uS3*.45,smoothstep(.62,.8,N(vec2(rd.x*.1,rd.y*2.3)+.3).b)*.6);c=s*(df*1.35+.05)+uS4*pow(1.-z,3.)*df*1.3;c*=1.-.6*smoothstep(1.3,1.4,length(vec2(rd.x+.2,(rd.y-.16)*3.7)))*smoothstep(2.1,2.,length(vec2(rd.x+.2,(rd.y-.16)*3.7)))*step(rd.y,.2);}
  float hid=step(l,1.)*step(0.,rd.y);c=mix(c,mix(uS3,vec3(1.),.35)*(.55+.6*smoothstep(-1.5,1.5,d.x)),ring*.8*(1.-hid));
  vec2 m=p-P-vec2(9.8,-4.2);float ml=length(m)/1.35;if(ml<1.){float z=sqrt(1.-ml*ml);c=mix(uS4*.5,uS1,N(m*.09).b)*(max(dot(vec3(m/1.35,z),normalize(vec3(.75,.55,.42))),0.)*1.4+.06)*(.7+.5*N(m*.2).a);}
 }
 vec2 s=p-vec2(20.+hh(floor(T*.13))*14.,9.);float tt=fract(T*.13)*7.;vec2 sd=normalize(vec2(-1.,-.42));float al=dot(s,sd),ac=abs(dot(s,vec2(sd.y,-sd.x)));float hd=tt*26.;c+=vec3(1.,.95,.85)*smoothstep(.16,.0,ac)*smoothstep(hd-9.,hd,al)*step(al,hd)*step(tt,1.4)*2.5;
 return c;}`,
  [AURORA]: `
vec3 sky(vec2 p){
 vec3 c=mix(uS1*.55,uS0,smoothstep(-1.,11.,p.y));c+=uS1*.5*exp(-abs(p.y)*.35);c+=vec3(.9,.95,1.)*(stars(p*.9,.18)*1.6+stars(p*1.9+5.,.14))*smoothstep(1.,6.,p.y);
 vec2 M=p-vec2(19.,9.);float ml=length(M);c+=mix(uS4,vec3(1.),.75)*(smoothstep(1.75,1.65,ml)*1.5*(.75+.35*N(M*.12).b)+exp(-ml*.42)*.3);
 for(int i=0;i<3;i++){float f=float(i),x=p.x*.03+f*1.7;float n=N(vec2(x*.35+T*.0035*(1.+f*.4),.13+f*.27)).b,m=N(vec2(x*.9-T*.005,.6+f*.2)).b;
  float y0=1.6+f*2.1+(n-.5)*9.+(m-.5)*2.5,y=p.y-y0;float ray=N(vec2(p.x*.055+n*1.2+T*.004*(f-1.),.02*p.y+f*.3)).a;float hgt=3.+4.5*ray;
  float a=smoothstep(-.5,.25,y)*exp(-max(y,0.)/hgt*1.4)*(.3+1.25*ray*ray)*(.35+.9*smoothstep(.25,.7,m));vec3 k=mix(uS4,uS4.brg*.8+uS1*.4,smoothstep(0.,9.,y));c+=k*a*(1.05-.22*f);}
 vec3 a=peaks((p.x-cx(.35))*.085,3.,1.25);float y=a.x*7.5-1.2;vec3 r1=mix(uS2*.62,uS2*1.05,step(0.,a.y));r1=mix(r1,uS3*(a.y>0.?.95:.62),smoothstep(-.3,.1,p.y-y+2.2+1.1*N(vec2(p.x*.09,.3)).a));c=lay(c,mix(r1,uS1*.7,.42),y-p.y);
 a=peaks((p.x-cx(.18))*.13+.4,11.,1.45);y=a.x*5.4-2.;r1=mix(uS2*.42,uS2*.95,step(0.,a.y));r1=mix(r1,uS3*(a.y>0.?1.05:.6),smoothstep(-.3,.1,p.y-y+1.6+.9*N(vec2(p.x*.13,.7)).a));c=lay(c,r1,y-p.y);
 return mist(c,p,mix(uS2,uS3,.35)*.8+uS4*.1,-.6);}`,
  [CITY]: `
float tower(vec2 p,float w,float s,out float id,out vec2 l){float i=floor(p.x/w);id=hh(i+s);l=vec2(p.x-(i+.5)*w,p.y);float ww=w*(.3+.2*hh(i+s+3.));float h=2.2+id*id*8.5;float top=h+step(.55,hh(i+s+5.))*step(abs(l.x),ww*.45)*1.5+step(.7,hh(i+s+8.))*step(abs(l.x+ww*.4),.13)*2.8;return min(top-p.y,(ww-abs(l.x))*2.5);}
float gear(vec2 d,float r,float n,float a){float l=length(d),g=atan(d.y,d.x)+a;float t=r*(1.+.09*smoothstep(-.35,.35,sin(g*n)));float b=min(t-l,l-r*.66);b=max(b,min(r*.8-l,.1*r-abs(sin(g*2.5))*l*.42));b=max(b,min(r*.26-l,l-r*.1));return b;}
vec3 sky(vec2 p){
 float sm=N(vec2(p.x*.012-T*.0022,p.y*.03+T*.0012)).b,s2=N(vec2(p.x*.026-T*.004,p.y*.05)).b;vec3 c=mix(uS1*1.15,uS0,smoothstep(-1.,12.,p.y+(sm-.5)*8.));c+=uS1*.4*smoothstep(.55,.9,s2)*smoothstep(12.,0.,p.y);
 vec2 S=p-vec2(-17.+uHx,7.);c+=mix(uS1,uS4,.5)*(smoothstep(2.6,2.45,length(S))*.9+exp(-length(S)*.22)*.55);
 float g=gear(p-vec2(-27.+uHx*.9-cx(.3),3.),7.5,18.,T*.07);c=lay(c,mix(uS2,uS1,.42),g);g=gear(p-vec2(-13.6+uHx*.9-cx(.3),1.),5.,12.,-T*.105+.13);c=lay(c,mix(uS2,uS1,.32),g);g=gear(p-vec2(17.-cx(.3),5.),8.,20.,T*.06);c=lay(c,mix(uS2,uS1,.42),g);
 for(int i=0;i<2;i++){float f=float(i);vec2 o=vec2(-20.+f*34.,-1.);float a=1.57+sin(T*.27+f*2.)*.55;vec2 d=p-o;float al=dot(d,vec2(cos(a),sin(a))),ac=abs(dot(d,vec2(-sin(a),cos(a))));c+=uS4*smoothstep(1.,.0,ac/(.25+al*.09))*step(0.,al)*exp(-al*.07)*.4;}
 float id;vec2 l;float d=tower(p-vec2(cx(.3),-1.),3.1,1.,id,l);c=lay(c,mix(uS2,uS1,.18)*(.8+.3*step(0.,l.x)),d);
 d=tower(p-vec2(cx(.16)+1.3,-2.6),4.3,21.,id,l);vec3 b=mix(uS3,uS2,.38)*(.75+.45*step(.2,l.x));vec2 w=vec2(l.x*2.1,p.y*1.6),wi=floor(w),wf=w-wi;b+=uS4*step(.42,h2(wi+id*31.))*step(.24,wf.x)*step(wf.x,.76)*step(.3,wf.y)*step(wf.y,.72)*(.8+.5*sin(T*.7+h2(wi)*40.))*1.15*step(.25,d);c=lay(c,b,d);
 float bx=mod(p.x+T*1.1+40.,90.)-45.;vec2 a=vec2(bx,p.y-8.6-.35*sin(T*.5));float sh=max(1.-length(a*vec2(.34,.95)),max(min(.42-abs(a.y+1.15),.8-abs(a.x)),min(.62-abs(a.y-.1),.55-abs(a.x+2.8))));c=lay(c,uS3*1.35+uS1*.22*step(.1,a.y),sh);c+=uS4*smoothstep(.22,.05,length(a-vec2(.35,-1.15)))*2.;
 return mist(c,p,mix(uS1,uS2,.55)*.8,-.4+2.*s2);}`,
  [FOREST]: `
float trunks(vec2 p,float w,float s,out float id){float i=floor(p.x/w);id=hh(i+s);float x=p.x-(i+.3+.4*id)*w;x+=sin(p.y*.35+id*20.)*.35;float ww=w*(.07+.08*hh(i+s+2.));ww*=1.+.9*exp(-(p.y+2.)*.55)+.5*smoothstep(4.,12.,p.y);return ww-abs(x);}
float shroom(vec2 p,float w,float s,out float up,out float id){float i=floor(p.x/w);id=hh(i+s);float h=1.2+5.*id*id,x=p.x-(i+.35+.3*hh(i+s+4.))*w+sin(p.y*.5+id*9.)*.15,r=.8+1.7*id;up=p.y-h;float cap=up>0.?1.-length(vec2(x/r,up/(r*.72))):-1.;return max(cap*r,step(up,.05)*(.13+.1*id-abs(x)));}
vec3 sky(vec2 p){
 vec3 c=mix(uS1*1.05,uS0,smoothstep(-2.,12.,p.y+(N(p*.02+vec2(T*.002,0.)).b-.5)*6.));float bright=dot(uS1,vec3(.33));
 vec2 S=p-vec2(-21.+uHx,7.5);c+=uS1*exp(-length(S)*.16)*.9;for(int i=0;i<4;i++){float a=-1.05+float(i)*.17+.03*sin(T*.3+float(i));float ac=abs(dot(S,vec2(-sin(a),cos(a))));c+=uS1*smoothstep(1.1,.0,ac/(.3+length(S)*.05))*exp(-length(S)*.1)*.22*step(S.y,0.);}
 float id,up;float d=trunks(p-vec2(cx(.35),0.),4.2,3.,id);c=lay(c,mix(uS2,uS1,.45),d);float cn=N(vec2(p.x*.035,.1)).b*5.+N(vec2(p.x*.12,.4)).a*2.2;c=lay(c,mix(uS2,uS1,.35),p.y-10.5+cn);
 d=shroom(p-vec2(cx(.25),-1.2),5.2,31.,up,id);vec3 m=up>0.?mix(uS4,uS1,.35)*(.45+.35*smoothstep(0.,2.,up)+.6*smoothstep(.55,.8,N(vec2(p.x*.22,up*.3)).b)):uS2*1.1;c=lay(c,m*(.8+.2*sin(T*.8+id*30.)),d);c+=uS4*exp(-abs(up+.2)*1.1)*.13*step(-.6,d);
 d=trunks(p-vec2(cx(.18)+2.,0.),6.7,17.,id);c=lay(c,mix(uS3,uS2,.5),d);cn=N(vec2(p.x*.05,.7)).b*4.5+N(vec2(p.x*.17,.2)).a*2.;c=lay(c,mix(uS3,uS2,.42),p.y-12.+cn);
 vec2 g=p*vec2(.5,.5)+vec2(sin(T*.3+p.y)*.2,-T*.05);c+=mix(uS4,uS1,.3)*stars(g*1.3,.2)*1.3*(.5+bright);
 return mist(c,p,mix(uS2,uS1,.45),-.2);}`,
  [DESERT]: `
float dune(float x,float s){return N(vec2(x*.011+s,s*.7)).b*6.+sin(x*.16+s*9.)*.7;}
vec3 sky(vec2 p){
 float nt=1.-smoothstep(.02,.12,dot(uS0,vec3(.33)));vec3 c=mix(uS1,uS0,smoothstep(-.5,10.5,p.y));c+=stars(p*1.1,.2)*2.*nt+stars(p*2.1+3.,.16)*nt;
 vec2 S=p-vec2(-20.+uHx,7.);float sl=length(S);c+=uS4*(smoothstep(2.5,2.4,sl)*2.2+exp(-sl*.3)*.75*(1.-nt*.5)+exp(-sl*.09)*.22);
 float cl=smoothstep(.56,.8,N(vec2(p.x*.01+T*.0008,p.y*.055+.2)).b)*smoothstep(1.,5.,p.y);c=mix(c,mix(uS1,vec3(1.),.35),cl*.45);
 float x=p.x-cx(.3)-uHx*.8;for(int i=0;i<3;i++){float f=float(i);vec2 o=vec2(f<.5?-14.:f<1.5?-29.:13.,-1.);float h=f<.5?5.2:f<1.5?8.:6.2;vec2 d=vec2(x,p.y)-o;float y=h-abs(d.x)*.78;vec3 k=mix(d.x*.9+(h-d.y)*.12>0.?uS3*.95:mix(uS2,uS4,.35),uS1,.24);k*=.93+.07*step(.5,fract(d.y*1.5));c=lay(c,k,min(y-d.y,1.)*step(-3.,d.y));}
 for(int i=0;i<3;i++){float f=float(i),xx=p.x-cx(.26-.1*f);float y=dune(xx,f*.37+.1)-2.6-f*1.25,sl2=dune(xx+.5,f*.37+.1)-dune(xx-.5,f*.37+.1);float rp=.5+.5*sin(p.y*9.+xx*.8+3.*N(vec2(xx,p.y)*.05).b);vec3 k=mix(uS2,uS3,smoothstep(-.1,.45,sl2))*(.94+.09*rp);k=mix(k,uS1,.4-.2*f);k+=uS4*.18*smoothstep(.5,.0,y-p.y);c=lay(c,k,y-p.y);}
 return mix(c,mix(uS3,uS2,.6),smoothstep(-3.,-9.,p.y));}`,
  [OCEAN]: `
vec3 sky(vec2 p){
 float dp=smoothstep(-9.,12.,p.y);vec3 c=mix(uS3,uS1,smoothstep(0.,.55,dp));c=mix(c,uS0,smoothstep(.5,1.,dp));
 for(int i=0;i<3;i++){float f=float(i);float a=.22+f*.1;vec2 q=vec2(p.x+p.y*a+f*9.,.2);float n=N(vec2(q.x*.021+T*.0028*(f-1.2),.31*f)).b*.6+N(vec2(q.x*.06-T*.004,.5+f*.2)).b*.4;c+=uS0*smoothstep(.5,.85,n)*smoothstep(-6.,11.,p.y)*(.5-.1*f);}
 float ca=min(N(vec2(p.x*.05+T*.006,p.y*.11)).r,N(vec2(p.x*.05-T*.007+.3,p.y*.11+.2)).r);c+=uS0*(1.-smoothstep(0.,.25,ca))*smoothstep(7.,12.,p.y)*.9;
 vec3 a=peaks((p.x-cx(.3))*.07,5.,.9);float y=a.x*6.-2.6+N(vec2(p.x*.06,.2)).a*1.6;c=lay(c,mix(uS2,uS1,.55),y-p.y);
 float sw=sin(T*.7+p.x*.2)*max(p.y+3.,0.)*.09;for(int i=0;i<2;i++){float f=float(i),w=1.9+f*1.2,xx=p.x-cx(.25-.1*f)+f*.7+sw*(1.+f*.4)+sin(p.y*.9+f)*.2,id=floor(xx/w),h=hh(id+f*40.);float lx=xx-(id+.5)*w-(h-.5)*.6,hg=2.5+h*7.;float wd=(.17+.12*f)*(1.+.55*sin(p.y*3.4+h*20.+sign(lx)))*smoothstep(hg,hg-3.,p.y);c=lay(c,mix(uS2,uS1,.38-.26*f),(wd-abs(lx))*step(.4,h)*step(p.y,hg)*2.);}
 a=peaks((p.x-cx(.16))*.12+.3,15.,1.);y=a.x*4.-2.8+N(vec2(p.x*.12,.6)).a*1.5;c=lay(c,mix(uS3,uS2,.55),y-p.y);
 c+=uS4*stars(p*.7+vec2(0.,-T*.12),.12)*.8;
 return mix(c,uS3*1.15,smoothstep(-1.,-8.,p.y));}`,
  [CRYSTAL]: `
vec3 rain(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec4 spire(vec2 p,float w,float s){float i=floor(p.x/w),h=hh(i+s),x=p.x-(i+.35+.3*hh(i+s+4.))*w;float hg=2.+9.*h*h,ww=w*(.2+.16*hh(i+s+2.));float t=hg-p.y;float wd=ww*min(1.,t/(1.2+hg*.28));return vec4((wd-abs(x)),x/max(wd,.01),h,t);}
vec3 sky(vec2 p){
 vec3 c=mix(uS1,uS0,smoothstep(-1.,12.,p.y+(N(p*.013+vec2(T*.001,0.)).b-.5)*5.));c+=vec3(1.)*stars(p*1.1,.12)*1.4*smoothstep(3.,8.,p.y);
 vec2 A=p-vec2(-9.+uHx*.6,-15.);float r=length(A);float rb=(r-23.)/3.6;c+=rain(clamp(rb,0.,1.)*.82)*smoothstep(0.,.18,rb)*smoothstep(1.,.82,rb)*.5;
 vec4 q=spire(p-vec2(cx(.36),-1.2),3.6,3.);vec3 k=mix(uS2,uS1,.55)*(.72+.5*step(-.25,q.y)*step(q.y,.4)+.18*step(.4,q.y));c=lay(c,k+vec3(1.)*.35*smoothstep(1.2,0.,q.w),q.x*2.);
 q=spire(p-vec2(cx(.2)+1.1,-2.2),5.3,41.);float f=q.y<-.3?.62:q.y<.32?1.12:.82;k=mix(uS3,uS2,.55)*f+rain(fract(q.y*.35+p.y*.05+T*.02+q.z))*.2*smoothstep(-.3,.6,q.y);k+=uS4*smoothstep(.09,.0,abs(q.y+.3))*.5+uS4*smoothstep(1.4,0.,q.w)*.7;c=lay(c,k,q.x*2.);
 vec2 g=p*.42,gi=floor(g);float h=h2(gi);vec2 d=g-gi-.5-(vec2(h2(gi+4.),h2(gi+9.))-.5)*.6;float tw=pow(.5+.5*sin(T*1.1+h*60.),12.);d=abs(d);c+=vec3(1.)*step(.72,h)*tw*max(0.,1.-(d.x*d.y*420.+length(d)*3.2))*1.8;
 return mist(c,p,mix(uS1,uS2,.35),-.4);}`,
  [WAR]: `
float wall(vec2 p,float s){float i=floor(p.x/5.5),h=hh(i+s),x=p.x-(i+.5)*5.5;float a=1.2+1.6*h+.35*step(.5,fract(p.x*.8));float tw=(3.4+5.*h*h)*step(abs(x),1.05+.5*h);tw+=tw>0.?.45*step(.5,fract(p.x*1.4))+step(.6,hh(i+s+3.))*max(0.,2.4-abs(x)*2.4):0.;float br=N(vec2(p.x*.09,s)).a*2.2*step(.45,hh(i+s+9.));return max(a,tw-br)-p.y;}
vec3 sky(vec2 p){
 float n=N(vec2(p.x*.012+T*.002,p.y*.028-T*.0035)).b,m=N(vec2(p.x*.03-T*.003,p.y*.05-T*.006)).b;vec3 c=mix(uS1*1.1,uS0,smoothstep(-1.5,9.,p.y+(n-.5)*7.));
 vec2 S=p-vec2(-21.+uHx,6.8);float sl=length(S);c+=uS1*(smoothstep(3.3,3.05,sl)*smoothstep(2.55,2.8,length(S-vec2(.55,.35)))*2.6+exp(-abs(sl-3.1)*.7)*.6);c*=1.-.75*smoothstep(2.9,2.8,sl)*smoothstep(3.,2.6,length(S-vec2(.55,.35)));
 c=mix(c,uS0*.8,smoothstep(.45,.8,n*.6+m*.45)*smoothstep(-1.,5.,p.y)*.85);c+=uS1*smoothstep(.6,.9,m)*exp(-abs(p.y-2.)*.3)*.5;
 for(int i=0;i<3;i++){float f=float(i),t=T*.21+f*.37,x0=-30.+60.*hh(floor(t)+f*7.)+uHx*.5;float e=fract(t);vec2 d=p-vec2(x0,.6);c+=mix(uS1,uS4,.6)*exp(-dot(d,d)*(.1+e*.8))*exp(-e*7.)*2.2;}
 float d=wall(p-vec2(cx(.3),-.8),3.);c=lay(c,mix(uS2,uS1,.3)*(.8+.3*smoothstep(3.,-1.,p.y)),d);
 for(int i=0;i<4;i++){float f=float(i);float x=p.x-(-31.+f*17.+uHx*.4),y=max(p.y+1.,0.);x-=y*y*.035+sin(y*.7-T*.5+f*3.)*.35;float w=.7+y*.3;float k=N(vec2(x*.09+f*.3,y*.06-T*.028)).b;float s=smoothstep(1.,.3,abs(x)/w+(k-.5)*.8)*smoothstep(16.,4.,y);c=mix(c,mix(uS0*.7+.01,uS1*.55,exp(-y*.45)),s*.85);}
 d=wall(p*1.25-vec2(cx(.15)+3.,-2.1),29.);vec3 k=uS3*.9+uS1*.25*smoothstep(1.5,-2.,p.y);c=lay(c,k,d);vec2 w=p*vec2(1.6,1.1),wi=floor(w);c+=uS4*step(.93,h2(wi))*step(.25,fract(w.x))*step(fract(w.x),.7)*step(.2,fract(w.y))*step(fract(w.y),.75)*smoothstep(.4,.9,d)*(.7+.4*sin(T*6.+h2(wi)*50.))*1.6;
 return mist(c,p,mix(uS1,uS3,.55)*.8,-.9);}`,
  [TEMPLE]: `
float col(vec2 p,float w,float s,out float u){float i=floor(p.x/w),x=p.x-(i+.5)*w,r=w*.17;float ww=r*(1.+.28*exp(-(p.y+3.)*.9)+.4*smoothstep(8.5,9.6,p.y));ww+=r*.22*(smoothstep(.25,.2,abs(p.y-.4))+smoothstep(.2,.15,abs(p.y-7.6)));u=x/ww;return max(ww-abs(x),min(p.y-10.2,.6)+.35*step(.5,fract(p.x*.9)));}
vec3 sky(vec2 p){
 vec3 c=mix(uS1*1.1,uS0,smoothstep(-2.,13.,p.y));vec2 S=p-vec2(-20.5+uHx,4.2);float l=length(S),a=atan(S.y,S.x);
 c+=uS1*exp(-l*.13)*.9;float ry=pow(.5+.5*sin(a*9.+T*.12),6.)+.6*pow(.5+.5*sin(a*14.-T*.17),8.);c+=uS4*ry*exp(-l*.12)*.42*smoothstep(3.,6.,l);
 float g=a+T*.05,rr=l/5.4;float w=smoothstep(.03,.0,abs(rr-1.))+smoothstep(.02,.0,abs(rr-.8))+smoothstep(.02,.0,abs(rr-.46));float s=g*20./6.28318,si=floor(s),sf=s-si-.5,h=hh(si);w+=step(abs(rr-.9),.055)*(step(abs(sf+(h-.5)*.3),.09)+step(abs(rr-.9-(h-.5)*.05),.012)*step(abs(sf),.3));w+=smoothstep(.06,.02,abs(abs(sin(g*4.))*rr-.33))*step(.46,rr)*step(rr,.8)*.8;
 c=mix(c,uS1*1.5+uS4*.8,clamp(w,0.,1.)*.9);c+=uS4*(smoothstep(.36,.34,rr)*1.5+exp(-rr*3.)*.8);
 float u;float d=col(p-vec2(cx(.34),-1.),5.2,1.,u);vec3 k=mix(uS2,uS1,.35)*(.55+.65*smoothstep(1.,-.6,u*sign(p.x+20.5-uHx))+.12*step(.5,fract(u*3.)));c=lay(c,k,d);
 d=col(p*.72-vec2(cx(.2)+1.7,-1.4),6.1,7.,u);k=mix(uS3,uS2,.45)*(.5+.8*smoothstep(.9,-.8,u*sign(p.x+20.5-uHx))+.14*step(.5,fract(u*3.5)));k+=uS1*.5*smoothstep(-.75,-1.,u*sign(p.x+20.5-uHx));c=lay(c,k,d);
 c+=uS4*stars(p*.8+vec2(0.,-T*.25),.14)*1.6;
 return mist(c,p,mix(uS1,uS2,.45),-.6);}`,
  [STORM]: `
vec3 sky(vec2 p){
 vec2 S=p-vec2(-18.+uHx,8.5);float l=length(S*vec2(.55,1.5)),a=atan(S.y*1.5,S.x*.55);float sw=N(vec2(a*.159+l*.045-T*.006,l*.06+T*.004)).b;float n=N(vec2(p.x*.014+T*.005,p.y*.04)+vec2(sw*.15)).b,m=N(vec2(p.x*.034+T*.009,p.y*.08+sw*.2)).a;
 float cl=n*.55+sw*.35+m*.25;vec3 c=mix(uS1*.75,uS0,smoothstep(-1.,8.,p.y+(cl-.5)*5.));c=mix(c,uS2,smoothstep(.45,.9,cl)*.8);c+=uS1*smoothstep(.62,.95,cl)*.35;c*=.55+.45*smoothstep(0.,3.2,l);c+=uS4*exp(-l*1.1)*(.3+uFlash);
 float fl=uFlash;c+=mix(uS1,uS4,.6)*fl*(.25+1.6*smoothstep(.45,.85,cl))*exp(-abs(p.x-(-22.+30.*hh(uSeed)))*.05);
 float t=uSeed,bx=-30.+44.*hh(t*1.7),y=p.y;float x=p.x-bx-(N(vec2(y*.045+t*.37,.2)).a-.5)*7.-(N(vec2(y*.16+t*.71,.6)).a-.5)*2.;float b=smoothstep(.28,.0,abs(x))*2.4+exp(-abs(x)*1.3)*.5;float x2=x-(8.-y)*.42;b+=smoothstep(.16,.0,abs(x2+(N(vec2(y*.2,t*.3)).a-.5)*1.4))*step(y,8.)*1.1;c+=uS4*b*fl*step(-1.5,y);
 vec3 k=peaks((p.x-cx(.3))*.1,3.,1.7);float h=k.x*7.-2.5;c=lay(c,mix(uS2,uS1,.3)*(k.y>0.?.75:.5)*(1.+fl*1.3),h-p.y);k=peaks((p.x-cx(.17))*.15,13.,2.1);h=k.x*6.4-3.4;c=lay(c,mix(uS3,uS2,.5)*(k.y>0.?.95:.6)*(1.+fl*1.6),h-p.y);
 float r=N(vec2(p.x*.32+p.y*.05,p.y*.02+T*.55)).a;c+=uS1*smoothstep(.72,.95,r)*.12;
 return mist(c,p,mix(uS1,uS2,.5)*.65*(1.+fl),-.5);}`,
  [CORE]: `
vec3 sky(vec2 p){
 vec2 P=vec2(-23.+uHx,.5);float R=9.5;vec2 d=(p-P)/R;float l=length(d);
 vec4 w=N(p*.012+vec2(T*.0006,0.));vec3 c=uS0+uS2*.35*smoothstep(.45,.9,w.b);float v=N(p*.03+w.ba*.12).r;c+=uS1*(1.-smoothstep(0.,.07,v))*smoothstep(.4,.75,w.b)*.7*(.7+.3*sin(T+p.x*.2));
 float a=atan(d.y,d.x);float fl=N(vec2(a*.32+T*.004,l*.35-T*.014)).b*.6+N(vec2(a*.95-T*.006,l*.7-T*.03)).a*.5;c+=mix(uS1,uS4,.25)*exp(-max(l-1.,0.)*(6.5-5.*fl))*(.7+fl)*(1.+uBeat*.5);
 if(l<1.){float z=sqrt(1.-l*l);vec2 q=d/(.45+z)*.32;vec4 n=N(q*1.1+vec2(T*.0022,T*.001)),m=N(q*2.6+(n.ba-.5)*.18-vec2(T*.003,0.));float h=(1.-smoothstep(0.,.3,m.r))*.55+n.b*.6+(m.b-.5)*.5;vec3 s=mix(uS2*.55,uS1,smoothstep(.25,.6,h));s=mix(s,uS4*1.25,smoothstep(.62,1.05,h));s*=.55+.75*z;s+=uS1*pow(1.-z,2.5)*1.6;c=s*(1.+uBeat*.35);}
 for(int i=0;i<2;i++){float f=float(i),an=.32-f*.75;vec2 r=mat2(cos(an),sin(an),-sin(an),cos(an))*d;float e=length(vec2(r.x,r.y*(4.2-f*.8)));float ra=1.38+f*.3,b=smoothstep(.085,.05,abs(e-ra));float g=atan(r.y*(4.2-f*.8),r.x);float ch=N(vec2(g*.75+T*(.02-.05*f),f*.4)).r;float ok=1.-step(l,1.)*step(0.,r.y);vec3 k=mix(uS4,uS2*.5,smoothstep(.05,.16,ch));c=mix(c,k*(1.1+.4*sin(g*3.+T)),b*ok);c+=uS1*exp(-abs(e-ra)*9.)*.35*ok;}
 return c;}`,
  [CAVERN]: `
float cave(vec2 p,float s,float f){float x=p.x*f;float a=N(vec2(x*.02+s,s*.3)).b*6.+abs(fract(x*.31+s)-.5)*3.2*hh(floor(x*.31+s))+N(vec2(x*.09,s)).a*1.4;return a;}
vec3 sky(vec2 p){
 float n=N(vec2(p.x*.012+T*.0016,p.y*.03)).b;vec3 c=mix(uS1,uS0,smoothstep(-3.,10.,p.y+(n-.5)*5.));vec2 S=p-vec2(-20.+uHx,1.);c+=uS1*exp(-length(S*vec2(.8,1.2))*.17)*.9;
 for(int i=0;i<3;i++){float f=float(i),q=.32-f*.1,xx=p.x-cx(q)+f*13.;vec3 k=mix(uS2,uS1,.5-.24*f);k=mix(k,uS3,f*.34);float up=cave(vec2(xx,0.),.13+f*.31,1.),dn=cave(vec2(xx,0.),.57+f*.23,1.1);float fc=step(.5,fract(xx*.31*1.1+.57+f*.23));
  float a=11.8-f*.9-up;c=lay(c,k*(.86+.2*fc),p.y-a);float b=-3.6-f*.6+dn;c=lay(c,k*(.8+.3*fc)+uS1*.12*smoothstep(1.4,0.,b-p.y),b-p.y);
  vec2 g=vec2(xx,p.y)*.9,gi=floor(g);float h=h2(gi+f*17.);vec2 e=g-gi-.5;float gm=smoothstep(.2,.05,abs(e.x)+abs(e.y)*.6)*step(.93,h)*step(.35,max(p.y-a,b-p.y));c+=uS4*gm*(.7+.5*sin(T*1.3+h*70.))*(1.2-.2*f);}
 float lf=abs(p.x-(-24.+uHx*.8)+sin(p.y*.5)*.3);float fw=.7+.4*exp(-(p.y+3.)*.5);float t=N(vec2(p.x*.12,p.y*.03+T*.03)).b;c=mix(c,mix(uLavaLight*1.5,uS4*1.2,smoothstep(.45,.75,t)),smoothstep(fw,fw*.7,lf)*step(p.y,8.5));c+=uLavaLight*exp(-lf*.8)*.22;
 return mist(c,p,mix(uS1,uS2,.5)*.8,-.7);}`,
};
export const uSky = { uHx: { value: 0 }, uShow: { value: 1 } };
export function createSky(scene) {
  const R = 33, C = 2, g = new T.CylinderGeometry(R, R, 110, 44, 1, true, Math.PI - 1.4, 3.45), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); uv[i * 2] = Math.atan2(x, -z) * R; uv[i * 2 + 1] = p.getY(i) - 8; p.setXYZ(i, x, p.getY(i) - 8, z + C); }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.deleteAttribute('normal');
  const mat = {}, un = { ...ALL, ...uSky };
  const of = (k) => (mat[k] ||= new T.ShaderMaterial({ uniforms: un, side: T.DoubleSide, fog: false, vertexShader: 'varying vec2 vP;uniform float uHor;void main(){vP=vec2(uv.x,uv.y-uHor);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: HEAD + BODY[k] + '\nvoid main(){vec3 c=sky(vP);gl_FragColor=vec4(max(c,vec3(0.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  for (const k in BODY) of(k);
  const m = new T.Mesh(g, mat[CAVERN]); m.frustumCulled = false; m.renderOrder = 4.5; m.matrixAutoUpdate = false; m.visible = false; scene.add(m);
  return { mesh: m, of };
}

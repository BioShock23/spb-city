import { humanColorGlsl } from '../shaders/human.ts';
import { SkinMeshBuilder, bodyColorSlot, bodyMaterial, makeSuperellipseRing, smoothStep } from './mesh-builder.ts';
import { headBone } from './head.ts';
import { getTorsoBones } from './body.ts';
import { accessoryOptionIds, addAccessories } from './accessories.ts';
import { clampUnit } from '../../shared/math/scalar.ts';

/** подробный фрагментный код кожи, лица и ткани людей */
export const humanShaderChunk = `
#ifdef PHL
${humanColorGlsl}
#else
vec3 bmp(vec3 P,vec3 N,float h){vec3 a=dFdx(P),b=dFdy(P),r=cross(b,N),q=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*q);float l=length(g),m=abs(d);g*=min(1.,.7*m/max(l,1e-12));return normalize(m*N-g+N*1e-12);}
float bx(vec2 p,vec2 b,float w){vec2 d=abs(p)-b;return 1.-smoothstep(-w,w,max(d.x,d.y));}
vec3 hum(vec3 c,float k,vec3 R,vec3 P,vec3 N,float ao,vec2 s){
 vec3 V=uCam-P;float d=length(V),r=s.x;V/=d;float w=clamp(d*.0007,.0004,.02),nr=smoothstep(16.,7.,d),h=0.,fz=.5,gl=0.,sk=0.;bool fr=R.z>0.;int e_=0;/* 1 \u2014 \u0441\u0432\u0435\u0442\u043B\u0430\u044F \u0432\u0435\u0449\u044C, 2 \u2014 \u043F\u0440\u043E\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0435\u0442, 3 \u2014 \u0441\u0442\u0435\u043A\u043B\u043E: \u0441\u0432\u0435\u0442 \u0438 \u043D\u0435\u0431\u043E \u0432\u0441\u0435\u043C \u0441\u0447\u0438\u0442\u0430\u0435\u043C \u0432 \u043A\u043E\u043D\u0446\u0435, \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u043D\u0430 \u0432\u0435\u0441\u044C \u0448\u0435\u0439\u0434\u0435\u0440 */
 if(k<1.5||abs(k-22.5)<1.){sk=1.;fz=.10;c*=vec3(.70,.68,.77);float q0=n2(R.xy*70.+R.z*45.);c*=.95+.10*q0;
  if(k>.5&&R.z>.02&&d<30.){float X=abs(R.x),fm=k>22.5?1.:s.y,old=step(21.5,k)*step(k,22.5),kid=step(22.5,k),es=1.+.12*fm+.10*kid;vec2 e=vec2(X-.0315,R.y-1.6985)/es;w/=es;
   /* \u0440\u0443\u043C\u044F\u043D\u0435\u0446, \u043D\u043E\u0441, \u0449\u0435\u0442\u0438\u043D\u0430 */
   vec2 q1=(vec2(X-.043,R.y-1.664))/vec2(.017,.013),q2=vec2(R.x,R.y-1.661)/.012,q3=e/vec2(.021,.012);
   c*=mix(vec3(1.),vec3(1.06,.74,.70),exp(-dot(q1,q1))*(.50+.25*kid+.35*uWinter)+exp(-dot(q2,q2))*(.28+.5*uWinter));
   c*=mix(vec3(1.),vec3(.66,.56,.56)*(1.-min(.35,w*90.)),exp(-dot(q3,q3))); // \u0438\u0437\u0434\u0430\u043B\u0438 \u0433\u043B\u0430\u0437\u043D\u0438\u0446\u0430 \u0442\u0435\u043C\u043D\u0435\u0435: \u0433\u043B\u0430\u0437 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044C \u0438\u043D\u0430\u0447\u0435 \u043F\u0440\u043E\u043F\u0430\u0434\u0430\u0435\u0442
   if(fm<.5&&r>.2)c*=mix(vec3(1.),vec3(.66,.68,.74),smoothstep(1.664,1.640,R.y)*smoothstep(.0,.007,abs(R.y-1.6255)+max(0.,X-.024))*(.2+.65*fract(r*7.7))*(.75+.5*q0));
   /* \u0440\u043E\u0442 */
   float my=1.6254+(1.1+2.2*fract(r*5.3))*X*X,dy=R.y-my,lw=.0235-.0015*fm-.004*kid,q=max(0.,1.-X*X/(lw*lw)),up=.0056*sqrt(q)*(1.-.28*exp(-X*X/2e-5)),lo=.0072*sqrt(q);
   float lp=smoothstep(w+.0008,-w-.0008,dy-up)*smoothstep(w+.0008,-w-.0008,-dy-lo)*step(X,lw);vec3 lc=c*mix(vec3(.88,.62,.60),fm>.5&&kid+old<.5?mix(vec3(.80,.34,.36),vec3(.88,.52,.50),fract(r*3.1)):vec3(.84,.54,.52),fm);c=mix(c,lc,lp*.85);c*=1.-.68*smoothstep(.0010+w,.0,abs(dy))*smoothstep(lw+.003,lw-.003,X);
   c*=1.-.62*smoothstep(.0034+w,.001,length((vec2(X-.0072,R.y-1.6508))*vec2(.8,1.2)));c*=1.-(.12+.30*old)*smoothstep(.0045,.0,abs(X-.0165-(1.657-R.y)*.42))*smoothstep(1.628,1.645,R.y)*smoothstep(1.668,1.655,R.y);
   if(old>.5){float a=abs(fract((R.y-1.7285+X*X*3.)/.0085)-.5)*.0085;c*=1.-.22*smoothstep(.0014+w,.0,a)*step(1.7285,R.y)*step(R.y,1.7535)*smoothstep(.055,.03,X);a=abs(fract(atan(e.y+.001,X-.044)*2.6)-.5);c*=1.-.25*smoothstep(.12,.0,a)*smoothstep(.049,.052,X)*smoothstep(.066,.058,X)*smoothstep(.016,.008,abs(e.y));c*=1.-.2*smoothstep(.0016+w,.0,abs(e.y+.0105-e.x*e.x*14.))*step(abs(e.x),.016);}
   /* \u0433\u043B\u0430\u0437: \u043C\u0438\u043D\u0434\u0430\u043B\u0438\u043D\u0430, \u0431\u0435\u043B\u043E\u043A, \u0440\u0430\u0434\u0443\u0436\u043A\u0430, \u0437\u0440\u0430\u0447\u043E\u043A, \u0431\u043B\u0438\u043A; \u043C\u043E\u0440\u0433\u0430\u0435\u0442 */
   float bk=smoothstep(.0,.07,abs(fract(uTime*(.17+.1*r)+r*9.)-.5)*3.),x=e.x/.0150,al=max(0.,1.-x*x),ut=.0068*pow(al,.62)*bk+x*.0006,lt=.0048*pow(al,.75)-x*.0006;
   float ey=smoothstep(w,-w,e.y-ut)*smoothstep(w,-w,-e.y-lt)*step(abs(x),1.);float gz=sin(floor(uTime*.6+r*40.)*7.3)*.0026;vec2 i=vec2((R.x-sign(R.x)*.0315-gz)/es,e.y-.0007);float ir=length(i);
   vec3 ic=r<.3?vec3(.09,.15,.20):r<.55?vec3(.10,.11,.07):r<.7?vec3(.12,.13,.14):vec3(.075,.036,.016),ec=mix(vec3(.60,.565,.53),ic*(.6+.9*smoothstep(.0,.0062,ir)),smoothstep(.0063+w,.0063-w,ir));ec*=1.-.55*smoothstep(.0011+w,.0,abs(ir-.0062));ec*=1.-.92*smoothstep(.0027+w*.5,.0027-w*.5,ir);ec*=.42+.58*smoothstep(ut,ut-.0045,e.y);c=mix(c,ec,ey);c+=vec3(.6)*smoothstep(.0013+w*.4,.0007,length(i-vec2(.0019,.0024)))*ey*nr;
   float ln=smoothstep((fm-kid*.6>.5?.0021:.0013)+w,.0,abs(e.y-ut))*step(abs(x),1.03+.14*fm);c=mix(c,vec3(.035,.024,.02),ln*(fm>.5?.9:.62));c*=1.-.22*smoothstep(.0011+w,.0,abs(e.y+lt))*step(abs(x),1.);c*=1.-.30*smoothstep(.0011+w,.0,abs(e.y-ut-.0036))*step(abs(x),.95);
   /* \u0431\u0440\u043E\u0432\u044C */
   float bx_=X-.032,by=1.7168+fm*.0022+(fract(r*23.)-.5)*.003-bx_*bx_*(9.+6.*fract(r*31.))-bx_*.05,bt=(mix(.0031,.0019,fm)+.0012*(fract(r*13.)-.5))*smoothstep(-.021,-.010,bx_)*smoothstep(.026,.004,bx_);c=mix(c,mix(vec3(.055,.036,.025)*(.6+1.6*fract(r*11.)*step(.6,r)),vec3(.32,.31,.29),old*.8),smoothstep(w+.0010,-w-.0004,abs(R.y-by)-bt)*step(.0001,bt)*(.70+.25*sin(R.x*2600.+R.y*1500.)*nr)*(1.-.35*kid));w*=es;}
 }else if(k<2.5){c=mix(vec3(dot(c,vec3(.4,.4,.2))),c,.74);float a=atan(R.x,R.z),f=n2(vec2(a*20.,R.y*7.+r*9.)),f2=n2(vec2(a*85.+f*3.,R.y*11.));c*=(.55+.55*f+.45*(f2-.5)*nr)*(.35+.65*ao);h=(.0014*f+.0012*f2)*nr;fz=.18;
  /* \u0431\u043B\u0435\u0441\u043A \u043F\u043E\u043F\u0435\u0440\u0451\u043A \u043F\u0440\u044F\u0434\u0435\u0439 */
  vec3 t=normalize(vec3(0,-1,0)+N*N.y+vec3(.25*(f2-.5),0,0)),H=normalize(V+uSun);float th=dot(t,H);gl=-.38*pow(max(0.,1.-th*th),50.)*max(0.,dot(N,uSun)+.2);}
 else{
  /* \u0441\u043A\u043B\u0430\u0434\u043A\u0438: \u0443 \u043B\u043E\u043A\u0442\u0435\u0439, \u043A\u043E\u043B\u0435\u043D, \u043F\u043E\u044F\u0441\u0430, \u0432 \u043F\u0430\u0445\u0443 \u0438 \u0443 \u0449\u0438\u043A\u043E\u043B\u043E\u0442\u043E\u043A. n \u2014 \u043C\u044F\u0433\u043A\u0438\u0435 \u0434\u043B\u0438\u043D\u043D\u044B\u0435, nf \u2014 \u043E\u0441\u0442\u0440\u044B\u0435 \u0437\u0430\u043B\u043E\u043C\u044B */
  float y=R.y,X=abs(R.x),leg=smoothstep(.92,.86,y)*step(X,.24),el_=exp(-pow((y-1.15)/.07,2.))*step(.185,X),kn=exp(-pow((y-.50)/.07,2.)),an=smoothstep(.24,.06,y),cr=exp(-pow((y-.84)/.055,2.)),wa=exp(-pow((y-.95)/.08,2.))*step(X,.2);
  float n=n2(vec2(y*4.5+r*50.+X*3.,R.x*15.+R.z*11.)),nf=n2(vec2((R.x+R.z*sign(R.x))*13.+r*31.,y*23.+(X*16.-abs(R.z)*9.)*(1.-1.6*step(y,.92))+n*2.5)),z=1.-abs(2.*nf-1.),lm=max(max(el_,wa*.35),max(max(kn*.8,an),cr*.8)*leg);z*=z;
  float fk=k<3.5?.45:k<4.5?1.:k<5.5?.3:k<6.5?.3:k>9.5&&k<10.5?1.:k>16.5&&k<18.5?.8:k>18.5&&k<19.5?(y>1.7?.10:.7)/* \u0448\u043B\u044F\u043F\u044B \u0433\u043B\u0430\u0434\u043A\u0438\u0435 */:k>19.5&&k<20.5?.6:k>13.5&&k<14.5?.8:0.;
  h=fk*(.0078*z*(.18+lm)+.016*(n-.5));c*=1.-fk*(.34*(1.-z)*lm+.22*(.5-n));c*=.94+.10*n;
  if(k<3.5||k>15.5&&k<18.5){ /* \u043F\u0435\u0440\u0451\u0434: \u043C\u043E\u043B\u043D\u0438\u044F \u0438\u043B\u0438 \u0431\u043E\u0440\u0442 \u0441 \u043F\u0443\u0433\u043E\u0432\u0438\u0446\u0430\u043C\u0438, \u0432\u044B\u0440\u0435\u0437, \u043A\u0430\u0440\u043C\u0430\u043D\u044B, \u0448\u043E\u0432 */
   if(fr&&y>.4&&y<1.53&&X<.2){bool su=k>17.5,zi=k>16.5&&k<17.5;float x=R.x;
    if(su||k<3.5){float v=min((y-(su?1.13:1.24))*(su?.25:.28),.052-.25*max(0.,y-1.42))-.014*smoothstep(18.,50.,d)/* \u0432\u0434\u0430\u043B\u0438 \u043D\u0435\u0442 \u043B\u0430\u0446\u043A\u0430\u043D\u043E\u0432, \u0447\u0442\u043E \u043F\u0440\u0438\u043A\u0440\u044B\u0432\u0430\u044E\u0442 \u0432\u044B\u0440\u0435\u0437 */,in_=smoothstep(w,-w,X-v)*step(0.,v);vec3 sh_=su?vec3(.62,.63,.65):mix(vec3(.05,.05,.06),vec3(.40,.37,.33),fract(r*6.1));if(su){float tw=.013+.010*smoothstep(1.42,1.15,y);sh_=mix(sh_,mix(vec3(.16,.02,.03),vec3(.03,.045,.11),step(.5,fract(r*9.)))*(.85+.3*step(.5,fract((y+R.x)*70.))),smoothstep(w,-w,X-tw)*step(y,1.505));}
     c=mix(c,sh_*(.55+.45*smoothstep(.0,.03,v-X)),in_);
     if(v<0.){c*=1.-.6*smoothstep(.0018+w,.0,abs(x-.012));float by=(y-.62)/.125,b=length(vec2(x+.012,(fract(by)-.5)*.125));if(y>.68||k<3.5)c=mix(c,vec3(.02)+c*.25,smoothstep(.0085+w,.0085-w,b)*.85);}}
    if(zi){float z_=smoothstep(.0045+w,.0045-w,X);c=mix(c,vec3(.12)*(1.+step(.5,fract(y*160.))*nr),z_*.9);h-=.003*z_;c*=1.-.25*smoothstep(.0014+w,.0,abs(X-.013));
     float pk=abs(X-.105-(y-1.02)*-.28);c*=1.-.55*smoothstep(.0022+w,.0,pk)*step(.95,y)*step(y,1.09);}}
   c*=1.-.30*smoothstep(.0015+w,.0,abs(R.z))*step(.12,X)*step(y,1.3)*step(X,.2);
   if(k<3.5)c*=.88+.24*n2(R.xy*230.+R.z*190.)*nr;fz=k<3.5?.9:.6;}
  else if(k<4.5){c*=mix(vec3(1.),vec3(1.30,1.29,1.26),(exp(-pow((y-.53)/.09,2.))+exp(-pow((y-.75)/.11,2.)))*smoothstep(.02,.07,R.z)*.4*step(.16,fract(r*8.)));c*=1.-.35*smoothstep(.0020+w,.0,abs(R.z))*step(.1,X);c*=.90+.20*nr*n2(vec2(R.x+R.z,y)*vec2(420.,140.));fz=.3;
   if(y>.74){if(fr)c*=1.-.5*smoothstep(.002+w,.0,abs(y-.955+(X-.07)*.75))*step(.06,X)-.4*smoothstep(.0014+w,.0,abs(R.x-.02+max(0.,.90-y)*.35))*step(.845,y);else{vec2 q=vec2(X-.078,y-.862);float a=max(abs(q.x)-.040,max(q.y-.040,-q.y-.052+abs(q.x)*.45));c*=1.-.40*smoothstep(.0016+w,.0,abs(a));}}}
  else if(k<5.5){float q=abs(sin(y*3.14159/.085+.04*sin(R.x*30.+r*9.)));h+=.007*sqrt(q)*nr+.0035*(nf-.5)*(1.4-q);c*=.60+.40*smoothstep(0.,.30,q);if(fr&&X<.0055+w)c=mix(c,vec3(.03),smoothstep(.0055+w,.0055-w,X));fz=.35;gl=.08;}
  else if(k<6.5){float q=sin(atan(R.x,R.z)*62.);float kn_=smoothstep(7.,3.,d);h+=(.0011*q+.0005*sin(y*420.))*kn_;c*=.88+.12*q*kn_;fz=1.2;}
  else if(k<7.5){gl=.14;fz=.1;c*=.8+.4*nf;}
  else if(k<8.5){gl=.35;fz=0.;}
  else if(k<9.5){fz=.1;}
  else if(k<10.5){fz=.6;if(y<.125){ /* \u043A\u0440\u043E\u0441\u0441\u043E\u0432\u043E\u043A: \u044F\u0437\u044B\u0447\u043E\u043A, \u043C\u044B\u0441\u043E\u043A, \u043F\u043E\u043B\u043E\u0441\u043A\u0438 \u0441\u0431\u043E\u043A\u0443, \u0437\u0430\u0434\u043D\u0438\u043A */
    float x=abs(X-.099),z_=R.z,t=smoothstep(.021+w,.021-w,x)*smoothstep(.034-w,.034+w,z_)*step(z_,.105);vec3 o_=mix(c*.35,vec3(.62),step(dot(c,vec3(.33)),.16));c*=1.-.45*t;c*=1.-.38*smoothstep(.0022+w,.0,abs(z_-.112+x*x*9.));
    float q=fract((z_-y*.55)/.017+.2);c=mix(c,o_,step(.026,x)*step(-.030,z_-y*.55)*step(z_-y*.55,.021)*smoothstep(.62+w*20.,.62-w*20.,q)*smoothstep(.086,.080,y)*smoothstep(1.,.3,w*60.));c=mix(c,o_,smoothstep(-.064+w,-.064-w,z_)*.8);}}
  else if(k<11.5){return c*vec3(.55,.75,1.)*mix(1.1,2.6,uNight);}
  else if(k<12.5){float a=atan(R.y-.815,R.x+.206);c*=.82+.18*smoothstep(.0,.12,abs(fract(a*2.546+.5)-.5));e_=2;}
  else if(k<13.5){e_=3;}
  else if(k<14.5){vec2 q=vec2(X>.19?R.z:R.x,y)*vec2(17.,15.),f=abs(fract(q)-.5);float a_=step(.28,f.x),b_=step(.28,f.y);c=mix(c,vec3(.03,.035,.05),.5*a_+.4*b_);c=mix(c,vec3(.6,.58,.5),.30*smoothstep(.05,.02,min(f.x,f.y)));if(fr&&X<.03&&y<1.5){c*=1.-.45*smoothstep(.0016+w,.0,abs(R.x-.017));c=mix(c,vec3(.55),smoothstep(.0055+w,.0055-w,length(vec2(R.x,(fract((y-.90)/.095)-.5)*.095)))*.8);}}
  else if(k<15.5){float q=n2(R.xy*vec2(150.,60.)+R.z*110.);c*=.6+.8*q;h=.004*q*nr;fz=1.6;}
  else if(k<19.5){}
  else if(k<20.5){ /* \u0442\u043A\u0430\u043D\u044C \u0441 \u0440\u0438\u0441\u0443\u043D\u043A\u043E\u043C: \u0433\u043E\u0440\u043E\u0445, \u0446\u0432\u0435\u0442\u044B, \u043F\u043E\u043B\u043E\u0441\u043A\u0430 \u0438\u043B\u0438 \u0433\u043B\u0430\u0434\u043A\u0430\u044F */
   float t=fract(r*17.3);vec2 u=vec2(X>.2?R.z:atan(R.x,R.z)*.17,y);if(t<.62){float m=t<.2?40.:t<.42?22.:15.;vec2 g=u*m;g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5,j=vec2(h2(floor(g)),h2(floor(g)+7.))-.5;float a=atan(f.y,f.x),q=length(t<.2?f:f-j*.35),b=t<.2?.14:.17+.06*sin(a*5.+j.x*9.);float ms=mix(smoothstep(b+w*m,b-w*m,q),b*b*3.1,smoothstep(.12,.42,w*m));c=mix(c,t<.2?vec3(.62,.60,.55):mix(vec3(.60,.55,.46),c.brg*1.2+.06,step(0.,j.y)),ms*.75);if(t>.2)c=mix(c,vec3(.5,.36,.08),smoothstep(.06+w*m,.06-w*m,q)*smoothstep(.42,.12,w*m));}else if(t<.75)c=mix(c,vec3(.55,.54,.49),.7*mix(smoothstep(-w*30.,w*30.,sin(y*170.)-.55),.31,smoothstep(.15,.5,w*30.)));}
  else if(k<21.5){float a=X>.19?atan(X-.231,R.z)*17.:atan(R.x,R.z)*70.,q=sin(a);c*=.80+.20*smoothstep(-.7,.3,q);h=.0012*q*nr;fz=.8;}
  else{c=mix(c,vec3(dot(c,vec3(.33))),.35)*1.75+.02;c*=.85+.3*n2(vec2(R.x+R.z,y)*vec2(420.,140.))*nr;}
  if(k>15.5&&k<16.5){c=mix(c,vec3(.75),.5);e_=1;}
  if(e_==0&&uWinter>.5&&N.y>.55&&y>1.4)c=mix(c,vec3(.72,.77,.85),.42*smoothstep(.45,.75,nf)*smoothstep(.55,.95,N.y));
 }
 if(nr>0.&&h!=0.)N=normalize(mix(N,bmp(P,N,h),nr));
 float nv=max(dot(N,V),0.),nl=dot(N,uSun);vec3 rv=reflect(-V,N),L=lamps(P,N),ev=gl>0.||e_>1?env(rv):vec3(0);if(e_==3)return mix(vec3(.012),ev,.12+.8*pow(1.-abs(dot(N,V)),4.));
 if(e_==0)sp_*=gl>0.?1.:sk>0.?.6:.1;/* \u0442\u043A\u0430\u043D\u044C \u0441\u043E\u043B\u043D\u0446\u0435\u043C \u043D\u0435 \u0431\u043B\u0435\u0441\u0442\u0438\u0442 */vec3 q=litS(c,N,ao,nl>0.?shadow(P,N):0.,L);
 if(e_==1)return q+c*uNight*.35;if(e_==2)return q+c*uSunC*max(dot(-V,uSun),0.)*.10+ev*.05;
 /* \u043A\u043E\u0436\u0430 \u043F\u0440\u043E\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0435\u0442 \u0443 \u0433\u0440\u0430\u043D\u0438\u0446\u044B \u0441\u0432\u0435\u0442\u0430, \u0432\u043E\u0440\u0441 \u0442\u043A\u0430\u043D\u0438 \u043B\u043E\u0432\u0438\u0442 \u0441\u0432\u0435\u0442 \u043F\u043E \u043A\u0440\u0430\u044E */
 q+=sk*c*vec3(1.,.36,.22)*uSunC*.12*exp(-nl*nl*9.)+c*(uAmbT*1.3+uSunC*.12*max(nl*.5+.5,0.))*fz*pow(1.-nv,3.)*ao;
 if(gl>0.)q+=ev*(gl*.25+gl*pow(1.-nv,4.));else if(gl<0.)q-=gl*(c*1.6+.012)*uSunC*ao;
 if(sk>0.&&nr>0.)q+=uSunC*.018*pow(max(dot(rv,uSun),0.),14.)*step(0.,nl);
 return q;}
#endif
`;

/** грубая сетка человека для дальних расстояний со всеми вещами */
export function buildFarPersonMesh() {
  const builder = new SkinMeshBuilder();
  const slots = bodyColorSlot;
  const plainMaterial = bodyMaterial.plain;
  const torsoBones = [1, 1, 0];
  const rootBones = [0, 0, 0];
  builder.optionId = 0;
  builder.skin(
    [
      makeSuperellipseRing(0.8, 0, 0, 0.172, 0.125, 6),
      makeSuperellipseRing(1.06, 0, 0.004, 0.158, 0.118, 6),
      makeSuperellipseRing(1.34, 0, 0.002, 0.188, 0.132, 6),
      makeSuperellipseRing(1.475, 0, -0.012, 0.125, 0.078, 6),
    ],
    slots.top,
    plainMaterial,
    getTorsoBones,
    {
      capEnd: 1,
    },
  );
  builder.tube(
    [
      [0, 1.46, -0.012, 0.056],
      [0, 1.6, 0.002, 0.05],
    ],
    slots.skin,
    bodyMaterial.skin,
    torsoBones,
    4,
    0.7,
  );
  builder.blob(0, 1.697, 0.006, 0.081, 0.118, 0.095, slots.skin, bodyMaterial.skin, headBone, 6, 4);
  builder.blob(0, 1.755, -0.024, 0.094, 0.098, 0.108, slots.hair, bodyMaterial.hair, headBone, 6, 3);
  for (const side of [1, -1]) {
    const upperArmBone = side > 0 ? 3 : 5;
    const thighBone = side > 0 ? 7 : 9;
    const getArmBones = (point: number[]) =>
      point[1] > 1.23
        ? [1, upperArmBone, clampUnit(1 - (point[1] - 1.4) / 0.085)]
        : [upperArmBone, upperArmBone + 1, smoothStep(1.21, 1.09, point[1])];
    builder.tube(
      [
        [side * 0.14, 1.4, -0.006, 0.03],
        [side * 0.181, 1.38, -0.004, 0.048],
        [side * 0.216, 1.15, -0.002, 0.05],
        [side * 0.231, 0.92, 0.004, 0.04],
      ],
      slots.top,
      plainMaterial,
      getArmBones,
      4,
    );
    builder.tube(
      [
        [side * 0.232, 0.89, 0, 0.03],
        [side * 0.234, 0.74, 0.01, 0.03],
      ],
      slots.skin,
      bodyMaterial.skin,
      [upperArmBone + 1, upperArmBone + 1, 0],
      3,
    );
    builder.skin(
      [
        makeSuperellipseRing(0.94, side * 0.076, 0, 0.082, 0.1, 5),
        makeSuperellipseRing(0.5, side * 0.095, 0, 0.066, 0.074, 5),
        makeSuperellipseRing(0.07, side * 0.097, -0.01, 0.05, 0.06, 5),
      ],
      slots.pants,
      plainMaterial,
      (point: number[]) =>
        point[1] > 0.64
          ? [0, thighBone, clampUnit((0.965 - point[1]) / 0.14)]
          : point[1] > 0.12
            ? [thighBone, thighBone + 1, smoothStep(0.575, 0.43, point[1])]
            : [thighBone + 1, side > 0 ? 11 : 12, smoothStep(0.12, 0.05, point[1])],
    );
    builder.box(side * 0.098, 0, 0.04, 0.075, 0.075, 0.25, slots.shoes, plainMaterial, [side > 0 ? 11 : 12, side > 0 ? 11 : 12, 0]);
  }
  builder.optionId = accessoryOptionIds.coat;
  builder.skin(
    [makeSuperellipseRing(0.6, 0, 0, 0.215, 0.18, 6), makeSuperellipseRing(0.98, 0, 0, 0.18, 0.135, 6)],
    slots.top,
    plainMaterial,
    getTorsoBones,
  );
  builder.optionId = accessoryOptionIds.longh;
  builder.skin(
    [makeSuperellipseRing(1.4, 0, -0.065, 0.1, 0.045, 5), makeSuperellipseRing(1.72, 0, -0.03, 0.085, 0.075, 5)],
    slots.hair,
    bodyMaterial.hair,
    headBone,
    {
      capStart: 1,
    },
  );
  builder.optionId = accessoryOptionIds.hat;
  builder.blob(0, 1.772, 0, 0.095, 0.082, 0.112, slots.hat, plainMaterial, headBone, 5, 2);
  builder.optionId = accessoryOptionIds.pack;
  builder.box(0, 1.02, -0.2, 0.28, 0.4, 0.15, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.box;
  builder.box(0, 1.02, -0.36, 0.42, 0.45, 0.38, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.scarf;
  builder.tube(
    [
      [0, 1.475, 0.004, 0.108],
      [0, 1.56, 0.008, 0.082],
    ],
    slots.accessory,
    plainMaterial,
    torsoBones,
    5,
    0.9,
  );
  builder.box(0.03, 1.08, 0.135, 0.1, 0.38, 0.03, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.bag;
  builder.box(-0.26, 0.8, 0, 0.09, 0.24, 0.25, slots.accessory, plainMaterial, [0, 1, 0]);
  builder.optionId = accessoryOptionIds.pram;
  builder.box(0, 0.44, 0.93, 0.38, 0.32, 0.7, slots.accessory, plainMaterial, [13, 13, 0]);
  builder.box(0, 0.72, 0.78, 0.38, 0.26, 0.34, slots.accessory, plainMaterial, [13, 13, 0]);
  builder.optionId = accessoryOptionIds.cart;
  builder.box(0.22, 0.14, -0.44, 0.3, 0.46, 0.21, slots.accessory, bodyMaterial.plaid, [13, 13, 0]);
  builder.optionId = accessoryOptionIds.dog;
  builder.box(-0.62, 0.31, 0.42, 0.16, 0.17, 0.56, slots.hat, bodyMaterial.fur, [14, 14, 0]);
  builder.box(-0.62, 0.48, 0.76, 0.11, 0.12, 0.22, slots.hat, bodyMaterial.fur, [15, 15, 0]);
  for (const dogLegZ of [0.23, -0.23]) {
    builder.box(-0.62, 0, 0.42 + dogLegZ, 0.1, 0.32, 0.045, slots.hat, bodyMaterial.fur, [14, 14, 0]);
  }
  builder.optionId = 0;
  builder.dry = builder.indices.length;
  addAccessories(
    builder,
    {
      opts: 1,
      umbrella: 1,
    },
    1 as unknown as boolean,
  );
  return builder;
}

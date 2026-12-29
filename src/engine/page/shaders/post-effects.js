import { commonLibGlsl, commonUniformsGlsl } from './common.js';
import { colorGradeGlsl } from './color-grade.js';

export const postPrecisionPrefix = `precision highp float;precision highp sampler2D;
`;

const depthReadGlsl = `uniform sampler2D tD;uniform vec2 uNF,uPr;float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}float z(vec2 u){return lz(textureLod(tD,u,0.).r);}vec3 ps(vec2 u,float d){return vec3((u*2.-1.)*uPr*d,-d);}float pgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

const normalFromDepthGlsl = `vec3 pnr(vec2 u,vec3 P,vec2 e){vec3 a=ps(u+vec2(e.x,0),z(u+vec2(e.x,0)))-P,b=P-ps(u-vec2(e.x,0),z(u-vec2(e.x,0))),c=ps(u+vec2(0,e.y),z(u+vec2(0,e.y)))-P,f=P-ps(u-vec2(0,e.y),z(u-vec2(0,e.y)));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));}
`;

export const halfResOcclusionFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform vec2 uPx;uniform float uFr;' +
  depthReadGlsl +
  normalFromDepthGlsl +
  `
void main(){float d=z(vU);if(d>700.){O=vec4(1,d,0,1);return;}vec3 P=ps(vU,d),N=pnr(vU,P,uPx),V=normalize(-P);float R=mix(1.5,7.,smoothstep(4.,120.,d)),s=0.;
#ifdef G4
 ivec2 g4=ivec2(gl_FragCoord.xy)&3;float r1=float((g4.x*4+g4.y)*7%16)/16.,r2=(float((g4.x+g4.y*2)*5%8)+.5)/8.;/* \u0443\u0437\u043E\u0440 4\xD74: \u0435\u0433\u043E \u0441\u043D\u0438\u043C\u0430\u044E\u0442 \u0447\u0435\u0442\u044B\u0440\u0435 \u0432\u044B\u0431\u043E\u0440\u043A\u0438 \u0432 comp() */
#else
 float r1=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),r2=fract(r1*7.13+gl_FragCoord.x*.5+gl_FragCoord.y*.25);
#endif
 for(int i=0;i<2;i++){float f=(float(i)+r1)*1.5707963;vec2 w=vec2(cos(f),sin(f));vec3 D=vec3(w,0),Q=D-dot(D,V)*V,A=normalize(cross(D,V)),pn=N-A*dot(N,A);float L=length(pn)+1e-4,cn=clamp(dot(pn,V)/L,0.,1.),n=sign(dot(Q,pn))*acos(cn);vec2 h=vec2(cos(n-1.5707963),cos(n+1.5707963)),o=w*min(vec2(R/d)/uPr*.5,vec2(.16));
  for(int k=0;k<2;k++){float lo=h[k],c=lo;for(int j=0;j<5;j++){float t=(float(j)+r2)/5.;t=t*t+.012;vec2 u=vU+o*t*(k==0?-1.:1.);vec3 v=ps(u,z(u))-P;float l=length(v)+1e-4;c=max(c,mix(lo,dot(v,V)/l,clamp(1.6-1.6*l*l/(R*R),0.,1.)));}h[k]=c;}
  float a=n+max(-acos(h.x)-n,-1.5707963),b=n+min(acos(h.y)-n,1.5707963),sn=sin(n);s+=L*.25*((cn+2.*a*sn-cos(2.*a-n))+(cn+2.*b*sn-cos(2.*b-n)));}
 #ifdef G4
 O=vec4(mix(1.,pow(clamp(s*.5,0.,1.),2.),smoothstep(.5,1.8,d)),d,0,1);/* \u0432\u043F\u043B\u043E\u0442\u043D\u0443\u044E \u043A \u0441\u0442\u0435\u043D\u0435 \u0443\u0433\u043E\u043B \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u043F\u043E\u043B\u044D\u043A\u0440\u0430\u043D\u0430 \u2014 \u0442\u0430\u043C \u043D\u0435 \u0437\u0430\u0442\u0435\u043D\u044F\u0435\u043C */
 #else
 O=vec4(pow(clamp(s*.5,0.,1.),1.2),d,0,1);
 #endif
 }`;

export const lightShaftsFragment =
  commonUniformsGlsl +
  commonLibGlsl +
  'in vec2 vU;out vec4 O;uniform mat4 uIV;uniform vec3 uFd;uniform vec4 uLm[NLM];uniform int uLn_;' +
  depthReadGlsl +
  `
float vis(vec3 P){vec3 q=(uM1*vec4(P,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.49&&q.z<1.)return texture(uS1,q);q=(uM2*vec4(P,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.49&&q.z<1.)return texture(uS2,q);return 1.;}
void main(){float d=z(vU);vec4 a=uIV*vec4(vU*2.-1.,1,1);vec3 v=normalize(a.xyz/a.w-uCam);float D0=d/max(dot(v,uFd),.05),D=min(D0,STL),r=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),s=0.,l=0.,pt=0.,fu=0.;
 if(uNight<.9||uSun.y>0.)for(int i=0;i<STN;i++){float t=(float(i)+r)/float(STN);t=D*t*t;float dt=t-pt;pt=t;vec3 p=uCam+v*t;
  float w=dt*exp(-max(p.y,0.)*.012-t*.0035);fu+=w;s+=vis(p)*w;}
 for(int i=0;i<uLn_;i++){vec3 L=uLm[i].xyz-uCam;float b=dot(L,v);if(b<-4.5)continue;float h2_=dot(L,L)-b*b;if(h2_>20.)continue;float h=sqrt(h2_+.02),k=1.-h2_/20.;l+=(atan((D0-b)/h)+atan(b/h))/h*k*k*k*uLm[i].w;}
 O=vec4(s,l,min(d,3e4),fu);}`;

export const shaftsBlurFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 c=texture(tA,vU);vec3 s=c.rga;float w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture(tA,vU+uD*float(i));float k=exp(-abs(q.b-c.b)/(c.b*.06+.1)-float(i*i)*.09);s+=q.rga*k;w+=k;}s/=w;O=vec4(s.xy,c.b,s.z);}';

export const downsampleColorDepthFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tC;uniform vec2 uPx;' +
  depthReadGlsl +
  `
void main(){vec4 c[4];float d[4],m=1e9;for(int i=0;i<4;i++){vec2 u=vU+(vec2(i&1,i>>1)-.5)*2.*uPx;d[i]=z(u);m=min(m,d[i]);c[i]=textureLod(tC,u,0.);}
 vec3 s=vec3(0);float w=1e-4;for(int i=0;i<4;i++)if(d[i]<m*1.1+.2){vec3 q=max(c[i].rgb,vec3(0));q*=min(1.,GMX/(max(q.r,max(q.g,q.b))+1e-4));s+=q;w+=1.;}O=vec4(m>uNF.y*.6?vec3(0):s/w,min(m,3e4));}`;

export const indirectLightFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uPx;uniform float uFr;' +
  depthReadGlsl +
  normalFromDepthGlsl +
  `
float bc(uint v){v=v-((v>>1u)&0x55555555u);v=(v&0x33333333u)+((v>>2u)&0x33333333u);return float((((v+(v>>4u))&0xF0F0F0Fu)*0x1010101u)>>24u);}
float ac(float x){float a=abs(x),r=(1.5707963-.156583*a)*sqrt(1.-min(a,1.));return x<0.?3.14159265-r:r;}
void main(){float d=z(vU);if(d>140.){O=vec4(0,0,0,min(d,3e4));return;}vec3 P=ps(vU,d),N=pnr(vU,P,uPx),V=normalize(-P),G=vec3(0);P+=N*d*.002;float R=mix(6.,30.,smoothstep(3.,50.,d)),th=mix(.5,2.5,smoothstep(5.,80.,d)),r1=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),r2=fract(r1*7.13+gl_FragCoord.x*.5+gl_FragCoord.y*.25);
 vec2 sc=min(vec2(R/d)/uPr*.5,vec2(.4,.45));
 for(int i=0;i<2;i++){float f=(float(i)+r1)*1.5707963;vec2 w=vec2(cos(f),sin(f));vec3 D=vec3(w,0),Q=D-dot(D,V)*V,A=normalize(cross(D,V)),pn=N-A*dot(N,A);float L=length(pn)+1e-4,n=sign(dot(Q,pn))*ac(clamp(dot(pn,V)/L,0.,1.));uint mk=0u;
  for(int k=0;k<2;k++){float sg=k==0?-1.:1.;for(int j=0;j<7;j++){float t=(float(j)+r2)/7.;t=t*t+.006;vec2 u=vU+w*sc*t*sg;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec4 q=textureLod(tA,u,0.);if(q.a>2.9e4)continue;vec3 v=ps(u,q.a)-P;float l=length(v)+1e-4;vec3 h=v/l;
   float a=ac(dot(h,V)),b=ac(dot(normalize(v-V*th),V));vec2 x=clamp((vec2(a,b)*sg-n)/3.14159265+.5,0.,1.);if(x.x>x.y)x=x.yx;uint i0=uint(x.x*32.),c=uint(ceil((x.y-x.x)*32.));if(c==0u||i0>31u)continue;uint bt=(c>31u?0xFFFFFFFFu:(1u<<c)-1u)<<i0,nw=bt&~mk;mk|=bt;if(nw==0u)continue;
   vec2 e=smoothstep(vec2(0),vec2(.06),u)*smoothstep(vec2(0),vec2(.06),1.-u);G+=q.rgb*bc(nw)*max(dot(N,h),0.)*sqrt(max(1.-dot(h,V)*dot(h,V),0.))*e.x*e.y*clamp(2.-2.*l/R,0.,1.);}}}
 O=vec4(G*(3.14159265/64.),min(d,3e4));if(!(O.r+O.g+O.b<1e4))O.rgb=vec3(0);}`;

export const indirectBlurFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 c=textureLod(tA,vU,0.);vec3 s=c.rgb;float w=1.;for(int i=-2;i<=2;i++){if(i==0)continue;vec4 q=textureLod(tA,vU+uD*float(i),0.);float k=exp(-abs(q.a-c.a)/(c.a*.03+.05)-float(i*i)*.15);s+=q.rgb*k;w+=k;}O=vec4(s/w,c.a);}';

export const screenReflectionFragment =
  commonUniformsGlsl +
  commonLibGlsl +
  'in vec2 vU;out vec4 O;uniform sampler2D tC;uniform mat4 uVM,uIM;uniform vec2 uPx;' +
  depthReadGlsl +
  normalFromDepthGlsl +
  `
vec2 pj(vec3 p){return p.xy/(-p.z*uPr)*.5+.5;}
void main(){ivec2 q0=ivec2(vU/uPx-.5);float al=min(min(texelFetch(tC,q0,0).a,texelFetch(tC,q0+ivec2(1,0),0).a),min(texelFetch(tC,q0+ivec2(0,1),0).a,texelFetch(tC,q0+1,0).a)),k=al<0.?-al:1.-al;/* \u043C\u0435\u043D\u044C\u0448\u0435 \u043D\u0443\u043B\u044F \u2014 \u0441\u0442\u0435\u043A\u043B\u043E \u0434\u043E\u043C\u0430: \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u043F\u0440\u0438\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043A \u043D\u0435\u0431\u0443, \u0430 \u043B\u043E\u0436\u0438\u0442\u0441\u044F \u043F\u043E\u0432\u0435\u0440\u0445 */if(k<.03){O=vec4(0);return;}float d=z(vU);if(d>900.){O=vec4(0);return;}vec3 P=ps(vU,d),V=normalize(P),N=mat3(uIM)*pnr(vU,P,uPx);
 vec3 W=(uIM*vec4(P,1)).xyz;if(N.y>.93){N=vec3(0,1,0);vec2 q=W.xz;float a=.004+.02*uWet;N.xz+=(vec2(n2(q*5.+uTime*uWet*1.5),n2(q.yx*5.3-uTime*uWet*1.7))-.5)*a*2.+(n2(q*.7)-.5)*a;N=normalize(N);}else if(abs(N.y)<.12){N=normalize(vec3(N.x,0.,N.z));if(al<0.){vec3 q=W*vec3(1.3,.9,1.3);N=normalize(N+(vec3(n2(q.xy+q.z),n2(q.zy+7.),n2(q.yx+q.z+3.))-.5)*.011);}}
 vec3 r=reflect(mat3(uIM)*V,N),R=mat3(uVM)*r;float g=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),t=.06+d*.004,pt=0.,hit=0.;vec2 u=vU;
 for(int i=0;i<SSN;i++){float st=t*(1.+g*.34);vec3 p=P+R*st;if(p.z>-.1)break;u=pj(p);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=z(u),df=-p.z-zz;
  if(df>0.){if(df<(st-pt)*1.6+.15+d*.004){float a=pt,b=st;for(int j=0;j<5;j++){float m=(a+b)*.5;p=P+R*m;u=pj(p);if(-p.z>z(u))b=m;else a=m;}hit=1.;break;}}pt=st;t*=1.34;}
 vec3 e=env(r);vec2 b=smoothstep(vec2(0),vec2(.07),u)*smoothstep(vec2(0),vec2(.07),1.-u);
 if(hit>.5){float f=b.x*b.y*smoothstep(-.02,.06,dot(R,V)+.6);O=vec4((min(texture(tC,u).rgb,vec3(24))-(al<0.?vec3(0):e))*f,f);}
 else if(al<0.)O=vec4(0);else{vec3 L=uSun-r;float h=length(L.xz-r.xz*dot(L.xz,r.xz)),v=L.y;O=vec4(uNight<.5?uSunC*exp(-h*h*700.-v*v*40.)*(.5+uWet)*step(0.,r.y):vec3(0),1);}}`;

/** функция comp: складывает эффекты с кадром */
const compositeGlsl = `
#ifdef AO
uniform sampler2D tAO;
#endif
#ifdef GIC
uniform sampler2D tGI;uniform vec4 uGz;
#endif
#ifdef RF
uniform sampler2D tRF;
#endif
#ifdef SHF
uniform sampler2D tSH;uniform vec3 uSS,uSN;uniform vec4 uSz;uniform vec3 uFd3,uFdx,uFdy,uSu;
#endif
vec3 comp(vec2 u,vec4 q){vec3 c=q.rgb;
#ifdef AO

#ifdef AO4
 /* \u043B\u0451\u0433\u043A\u0430\u044F: \u0443\u0437\u043E\u0440 \u0443\u0433\u043B\u043E\u0432 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 4 \u0442\u043E\u0447\u043A\u0438, \u0447\u0435\u0442\u044B\u0440\u0435 \u0432\u044B\u0431\u043E\u0440\u043A\u0438 \u0435\u0433\u043E \u0441\u043D\u0438\u043C\u0430\u044E\u0442 \u2014 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0445 \u043F\u0440\u043E\u0445\u043E\u0434\u043E\u0432 \u0440\u0430\u0437\u043C\u044B\u0442\u0438\u044F \u043D\u0435\u0442 */
 vec4 a0=texture(tAO,u);float a=a0.r*.1,aw=.1;/* \u043D\u0430 \u043A\u0440\u0430\u044E \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0430 \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0441\u043C\u0435\u0448\u0430\u043D\u0430 \u0438 \u043D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u043D\u0438\u043A\u0442\u043E \u2014 \u0431\u0435\u0440\u0451\u043C \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0443 */for(int i=0;i<4;i++){vec4 t=texture(tAO,(floor(u/uAoP+.5)+vec2(i&1,i>>1)*2.-1.)*uAoP);/* \u0432 \u0443\u0433\u043B\u0430\u0445 \u0442\u043E\u0447\u0435\u043A: \u0447\u0435\u0442\u044B\u0440\u0435 \u0432\u044B\u0431\u043E\u0440\u043A\u0438 \u2014 \u0440\u043E\u0432\u043D\u043E 4\xD74, \u0443\u0437\u043E\u0440 \u0443\u0445\u043E\u0434\u0438\u0442 \u0446\u0435\u043B\u0438\u043A\u043E\u043C */float k=exp(-abs(t.g-a0.g)/(a0.g*.03+.05));a+=t.r*k;aw+=k;}a/=aw;
#else
 float a=texture(tAO,u).r;
#endif
#ifdef GIC
 a*=sqrt(a);/* \u0441\u0432\u0435\u0442 \u0432 \u0443\u0433\u043B\u044B \u0442\u0435\u043F\u0435\u0440\u044C \u043F\u0440\u0438\u043D\u043E\u0441\u0438\u0442 \u043E\u0442\u0441\u043A\u043E\u043A, \u0430 \u043D\u0435 \u0440\u043E\u0432\u043D\u0430\u044F \u0437\u0430\u043B\u0438\u0432\u043A\u0430: \u0442\u0435\u043D\u044C \u0432 \u0443\u0433\u043B\u0443 \u0433\u0443\u0449\u0435, \u0437\u0430\u0442\u043E \u0446\u0432\u0435\u0442\u043D\u0430\u044F */
#endif
 c*=mix(vec3(a),vec3(1),.1+.35*clamp(max(c.r,c.g)-1.,0.,1.));
#endif
#ifdef GIC
 {float d=z(u);if(d<140.){vec2 p=u*uGz.xy-.5,i=floor(p),f=p-i;vec3 s=vec3(0);float w=1e-5;for(int j=0;j<4;j++){vec2 o=vec2(j&1,j>>1);vec4 t=texelFetch(tGI,ivec2(clamp(i+o,vec2(0),uGz.xy-1.)),0);vec2 b=mix(1.-f,f,o);float h=(b.x*b.y+.002)/(.01+abs(t.a-d)/(d+1.));s+=t.rgb*h;w+=h;}s/=w;
  float m=max(c.r,max(c.g,c.b))+1e-4;/* \u0447\u0435\u043C \u0442\u043E\u0447\u043A\u0430 \u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u043D\u0430 \u0441\u0432\u0435\u0442, \u0437\u043D\u0430\u0435\u043C \u043F\u043E \u043D\u0435\u0439 \u0441\u0430\u043C\u043E\u0439: \u0446\u0432\u0435\u0442 \u0438 \u043D\u0430\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043E\u043D\u0430 \u0442\u0435\u043C\u043D\u0430 \u043F\u0440\u0438 \u044D\u0442\u043E\u043C \u0441\u0432\u0435\u0442\u0435 */vec3 al=mix(vec3(1),c/m,.65)*clamp(m*uGz.w,.1,.5);s*=al*uGz.z;/* \u0442\u0451\u043C\u043D\u043E\u0435 \u043D\u0435 \u0431\u0435\u043B\u0435\u0435\u0442: \u0434\u043E\u0431\u0430\u0432\u043A\u0430 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u0441\u0430\u043C\u043E\u0439 \u0442\u043E\u0447\u043A\u0438 */s/=1.+max(s.r,max(s.g,s.b))/m;c+=s*smoothstep(140.,70.,d)*(1.-clamp(abs(1.-min(q.a,1.)),0.,1.)*step(0.,q.a)-clamp(-q.a,0.,1.)*step(q.a,0.));}}
#endif
#ifdef RF
 if(q.a<0.){vec4 r=texture(tRF,u);c=max(c-q.a*(r.rgb-c*r.a),vec3(0));}else{float k=1.-q.a;if(k>.03)c=max(c+min(k,.95)*texture(tRF,u).rgb,vec3(0));}
#endif
#ifdef SHF
 {float d=z(u);vec2 p=u*uSz.xy-.5,i=floor(p),f=p-i;vec3 s=vec3(0);float w=1e-4;for(int j=0;j<4;j++){vec2 o=vec2(j&1,j>>1);vec4 t=texelFetch(tSH,ivec2(clamp(i+o,vec2(0),uSz.xy-1.)),0);vec2 b=mix(1.-f,f,o);float h=(b.x*b.y+.002)/(.02+abs(t.b-min(d,3e4))/(d+1.));s+=t.rga*h;w+=h;}s/=w;
  vec3 v=normalize(uFd3+uFdx*(u.x*2.-1.)+uFdy*(u.y*2.-1.));float m=max(dot(v,uSu),0.),h=.19*pow(1.5-1.2*m,-2.)-.035;/* \u0434\u0430\u043B\u044C\u043D\u0438\u0439 \u0434\u043E\u043C \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0441\u0442\u043E\u043B\u044C\u043A\u043E \u0436\u0435 \u0441\u0432\u0435\u0442\u0430, \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u0431\u043E \u0437\u0430 \u043D\u0438\u043C, \u0438\u043D\u0430\u0447\u0435 \u0441\u0438\u043B\u0443\u044D\u0442 \u043F\u0440\u043E\u0442\u0438\u0432 \u0441\u043E\u043B\u043D\u0446\u0430 \u0442\u043E\u043D\u0435\u0442 */float sk=mix(1.,.3,smoothstep(120.,700.,d));h*=mix(.4,1.,smoothstep(30.,350.,d));c=c*exp(-s.z*uSz.z*sk)+uSS*s.x*h*sk+uSN*s.y;}
#endif
 return c;}
`;

/** строит сборку кадра с дымкой и эффектами */
export const makeAtmosphereCompositeFragment = (defines) =>
  postPrecisionPrefix +
  `in vec2 vU;out vec4 O;uniform sampler2D tC;uniform float uNight;uniform vec3 uHr2,uHor,uGlow,uSuC;uniform vec4 uHz;
` +
  defines +
  `
#ifndef SHF
uniform vec3 uFd3,uFdx,uFdy,uSu;
#endif
` +
  depthReadGlsl +
  compositeGlsl +
  `/* \u043A \u043D\u0438\u0437\u043A\u043E\u043C\u0443 \u0441\u043E\u043B\u043D\u0446\u0443 \u0441\u0430\u043C\u0430 \u0434\u044B\u043C\u043A\u0430 \u044F\u0440\u0447\u0435 \u043F\u0440\u0435\u0434\u0435\u043B\u0430 \u0434\u043B\u044F \u043E\u0433\u043D\u0435\u0439: \u043F\u0440\u0435\u0434\u0435\u043B \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0435\u043C \u0434\u043E \u0446\u0432\u0435\u0442\u0430 \u043D\u0435\u0431\u0430 \u0443 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430, \u0438\u043D\u0430\u0447\u0435 \u0434\u0430\u043B\u044C \u0442\u0435\u043C\u043D\u0435\u0435 \u043D\u0435\u0431\u0430 \u0438 \u0448\u043E\u0432 */
float hzL(){vec3 v=normalize(uFd3+uFdx*(vU.x*2.-1.)+uFdy*(vU.y*2.-1.));float a=dot(normalize(v.xz),normalize(uSu.xz+1e-4)),s=max(dot(normalize(vec3(v.x,max(v.y,.015),v.z)),uSu),0.),w=smoothstep(0.,1.,.5+.5*a);vec3 h=mix(uHr2,uHor,w*w)+uGlow*.42*pow(s,6.)+uSuC*uHz.z*pow(s,8.);return max(h.r,max(h.g,h.b))*1.15*smoothstep(.45,.2,uSu.y)*smoothstep(-.5,.3,a)*(1.-uNight);}
void main(){vec4 q=texelFetch(tC,ivec2(gl_FragCoord.xy),0);vec3 c=comp(vU,q);/* \u0434\u0430\u043B\u0451\u043A\u0438\u0435 \u043E\u0433\u043D\u0438 \u043C\u0435\u043B\u044C\u0447\u0435 \u0442\u043E\u0447\u043A\u0438 \u043A\u0430\u0434\u0440\u0430: \u0431\u0435\u0437 \u043F\u0440\u0435\u0434\u0435\u043B\u0430 \u0440\u044F\u0431\u044F\u0442 \u0431\u0435\u043B\u044B\u043C */{float d=z(vU);if(d>700.&&d<uNF.y*.97){float l=max(c.r,max(c.g,c.b));c/=1.+max(l-max(mix(.5,.1,uNight),hzL()),0.)*smoothstep(900.,4500.,d)*mix(1.6,6.,uNight)*(1.-smoothstep(1.004,1.02,q.a)/* \u043E\u0431\u043B\u0430\u043A\u0430 \u043F\u043E\u0434 \u043A\u0430\u043C\u0435\u0440\u043E\u0439, weather.js */);}}if(!(c.r+c.g+c.b<1e5))c=vec3(0);O=vec4(min(c,vec3(400)),q.a>1.9?q.a/* \u043D\u043E\u043C\u0435\u0440 \u0438\u0434\u0443\u0449\u0435\u0433\u043E \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 */:clamp(q.a*4.-4.,0.,1.));}`;

/** временное сглаживание по прошлому кадру */
export const temporalAntialiasFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tC,tH;uniform vec4 uRs,uOs;uniform vec2 uJ;uniform mat4 uPM,uPB,uIV,uPV;uniform vec4 uBx,uMa[10],uMb[10],uMc[10],uWk[64];uniform int uMn;uniform float uRe;' +
  depthReadGlsl +
  `
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0025);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 cy(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec4 hs(vec2 u){vec2 p=u*uOs.xy,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*uOs.zw,b=(c+o)*uOs.zw,d=(c+2.)*uOs.zw;
 vec4 m=textureLod(tH,b,0.);vec3 s=tm(m.rgb)*w.x*w.y;float k=w.x*w.y,q;q=w.x*w0.y;s+=tm(textureLod(tH,vec2(b.x,a.y),0.).rgb)*q;k+=q;q=w0.x*w.y;s+=tm(textureLod(tH,vec2(a.x,b.y),0.).rgb)*q;k+=q;q=w3.x*w.y;s+=tm(textureLod(tH,vec2(d.x,b.y),0.).rgb)*q;k+=q;q=w.x*w3.y;s+=tm(textureLod(tH,vec2(b.x,d.y),0.).rgb)*q;k+=q;return vec4(max(s/k,vec3(0)),m.a);}
void main(){vec2 pr=vU*uRs.xy;ivec2 ic=ivec2(floor(pr+uJ)),mx=ivec2(uRs.xy)-1;vec2 cc=vec2(ic)+.5-uJ-pr;float up=uOs.x*uRs.z,kn=2.3*mix(1.,up*up,.6);
 vec3 s=vec3(0),m1=vec3(0),m2=vec3(0),mi=vec3(9),ma=vec3(-9),sw_=vec3(0);float ww=0.,w=0.,re=0.,dn=2.,df=0.,dc=0.;ivec2 dp=ic;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(ic+ivec2(x,y),ivec2(0),mx);vec4 c=texelFetch(tC,q,0);vec3 v=yc(tm(c.rgb));vec2 o=cc+vec2(x,y);float k=exp(-kn*dot(o,o));s+=v*k;w+=k;k=exp(-.8*dot(o,o));sw_+=v*k;ww+=k;re=max(re,c.a>1.9?0.:c.a);m1+=v;m2+=v*v;mi=min(mi,v);ma=max(ma,v);float d=texelFetch(tD,q,0).r;if(d<dn){dn=d;dp=q;}df=max(df,d);if(x==0&&y==0)dc=d;}
 s/=w;m1/=9.;m2=sqrt(max(m2/9.-m1*m1,vec3(0)));
 vec2 su=(vec2(dp)+.5)*uRs.zw;vec4 nd=vec4(su*2.-1.,dn*2.-1.,1),pv=uPM*nd;
 // \u0435\u0434\u0443\u0449\u0438\u0435 \u0440\u044F\u0434\u043E\u043C \u043C\u0430\u0448\u0438\u043D\u044B: \u0442\u043E\u0447\u043A\u0430 \u0432\u043D\u0443\u0442\u0440\u0438 \u043A\u043E\u0440\u043E\u0431\u0430 \u043C\u0430\u0448\u0438\u043D\u044B \u0431\u0435\u0440\u0451\u0442\u0441\u044F \u043E\u0442\u0442\u0443\u0434\u0430, \u0433\u0434\u0435 \u044D\u0442\u0430 \u043C\u0430\u0448\u0438\u043D\u0430 \u0431\u044B\u043B\u0430 \u043A\u0430\u0434\u0440 \u043D\u0430\u0437\u0430\u0434
 if(uMn>0&&lz(dn)<90.){vec4 q=uIV*nd;vec3 p=q.xyz/q.w;for(int i=0;i<uMn;i++){vec4 A=uMa[i],B=uMb[i],C=uMc[i];vec2 r=p.xz-A.xy;float f=r.x*B.x-r.y*B.y,g=r.x*B.y+r.y*B.x;if(abs(f)<B.w&&abs(g)<B.z&&p.y>A.z+.06&&p.y<A.z+A.w){pv=uPV*vec4(C.x+f*sin(C.w)+g*cos(C.w),p.y+C.z,C.y-f*cos(C.w)+g*sin(C.w),1);break;}}}
 if(uBx.w>0.){vec4 wp=uIV*nd;if(distance(wp.xyz/wp.w,uBx.xyz)<uBx.w)pv=uPB*nd;}
 // \u043B\u044E\u0434\u0438: \u0432 \u0430\u043B\u044C\u0444\u0435 \u0433\u043E\u0440\u043E\u0434\u0430 \u043D\u043E\u043C\u0435\u0440 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 (2+\u043D\u043E\u043C\u0435\u0440), \u043F\u043E \u043D\u043E\u043C\u0435\u0440\u0443 \u2014 \u0435\u0433\u043E \u0441\u0434\u0432\u0438\u0433 \u0437\u0430 \u043A\u0430\u0434\u0440; \u0434\u0440\u043E\u0431\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u2014 \u043F\u043E\u0432\u0435\u0440\u0445 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u043B\u0435\u0433\u043B\u043E \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0435
 {float a=texelFetch(tC,dp,0).a-2.;int i=int(a+.5);if(a>.5&&i<64&&abs(a-float(i))<.02){vec4 q=uIV*nd;pv=uPV*vec4(q.xyz/q.w-uWk[i].xyz,1);}}
 vec2 vl=pv.xy/pv.w*.5+.5-(su-uJ*uRs.zw),hu=vU+vl;float zn=lz(dn)*pv.w,zf=lz(df)*pv.w,al=1.,sp=length(vl*uOs.xy);
 if(uRe<.5&&hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.&&pv.w>0.){vec4 h=hs(hu);
  float bad=smoothstep(0.,1.,max((zn*.93-.04-h.a)/(zn*.05+.02),(h.a-zf*1.07-.04)/(zf*.07+.04)));
  vec3 hy=yc(h.rgb),e=m2*mix(1.6,1.05,min(sp*.25,1.))+.0015,lo=max(m1-e,mi-.01),hi=min(m1+e,ma+.01),c=(lo+hi)*.5,x=(hi-lo)*.5,d=hy-c,q=abs(d/x);float n=max(q.x,max(q.y,q.z));if(n>1.&&uRe>-.5)hy=c+d/n;
  float cf=exp(-kn*dot(cc,cc));al=mix(.055,.13,min(sp*.12,1.))*mix(1.,cf*1.6,step(1.02,up));al=max(al,max(bad*.85,re*.75));al=max(al,smoothstep(2.,7.,n)*.5);/* \u0438\u0441\u0442\u043E\u0440\u0438\u044F \u0447\u0443\u0436\u0430\u044F (\u043C\u0438\u043C\u043E \u0435\u0434\u0435\u0442 \u043C\u0430\u0448\u0438\u043D\u0430): \u0432\u0435\u0440\u0438\u043C \u043D\u043E\u0432\u043E\u043C\u0443 \u043A\u0430\u0434\u0440\u0443 */al=clamp(al,.02,1.);if(uRe<-.5)al=1./(1.-uRe);/* \u0441\u043D\u0438\u043C\u043E\u043A: \u043C\u0438\u0440 \u0441\u0442\u043E\u0438\u0442, \u043A\u043E\u043F\u0438\u043C \u0447\u0435\u0441\u0442\u043D\u043E\u0435 \u0441\u0440\u0435\u0434\u043D\u0435\u0435 *//* \u0438\u0441\u0442\u043E\u0440\u0438\u0438 \u043D\u0435\u0442: \u043A\u0440\u0430\u0439 \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u044E\u0442 \u0441\u043E\u0441\u0435\u0434\u0438 */s=mix(s,sw_/ww,uRe<-.5?0.:smoothstep(.25,.6,al));
  float a1=al/(1.+s.x*1.5),a0=(1.-al)/(1.+hy.x*1.5);s=(s*a1+hy*a0)/(a1+a0);}
 O=vec4(max(it(cy(s)),vec3(0)),min(lz(dc),6e4));}`;

/** глубина резкости и смаз движения */
export const makeLensBlurFragment = (defines) =>
  postPrecisionPrefix +
  defines +
  'in vec2 vU;out vec4 O;uniform sampler2D tC;uniform vec4 uOs,uFo,uBx;uniform mat4 uPM,uPB,uIV;uniform float uMb;' +
  depthReadGlsl +
  `
float coc(float d){return clamp((d-uFo.x)/d,-1.,1.)*uFo.y;}
void main(){vec3 c=textureLod(tC,vU,0.).rgb;float r=pgn(gl_FragCoord.xy);
#ifdef MB
 {float d=textureLod(tD,vU,0.).r;vec4 e=vec4(vU*2.-1.,d*2.-1.,1),p=uPM*e;if(uBx.w>0.){vec4 w=uIV*e;if(distance(w.xyz/w.w,uBx.xyz)<uBx.w)p=uPB*e;/* \u0441\u0432\u043E\u0439 \u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442 \u0435\u0434\u0435\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043A\u0430\u043C\u0435\u0440\u043E\u0439 */}vec2 v=(p.xy/p.w*.5+.5-vU)*uMb;float l=length(v*uOs.xy);if(l>.8){v*=min(1.,uOs.y*.05/l);vec3 s=vec3(0);for(int i=0;i<12;i++)s+=textureLod(tC,clamp(vU+v*((float(i)+r)/12.-.5),0.,1.),0.).rgb;c=s/12.;}}
#endif
#ifdef DOF
 {float d=z(vU),cc=coc(d),w=1.;vec3 s=c;float a=r*.7;mat2 m=mat2(cos(2.3999632),sin(2.3999632),-sin(2.3999632),cos(2.3999632));vec2 v=vec2(cos(a),sin(a));for(int i=1;i<DOF;i++){v=m*v;float R=sqrt(float(i)/float(DOF))*uFo.z;vec2 u=vU+v*R*uOs.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;float zs=z(u),k=coc(zs),e=k<0.?-k:min(k,max(abs(cc),k*step(zs,d*1.02)));float g=smoothstep(R-1.5,R+1.,e);s+=min(textureLod(tC,u,0.).rgb,vec3(40))*g;w+=g;}c=s/w;}
#endif
 O=vec4(c,1);}`;

export const bloomDownsampleFragment =
  postPrecisionPrefix +
  `in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;uniform float uT;
vec3 g(vec2 o){vec3 q=min(textureLod(tA,vU+o*uD,0.).rgb,vec3(60));
#ifdef FIRST
 float l=max(q.r,max(q.g,q.b)),k=clamp(l-uT*.6,0.,uT*.8);k=max(k*k/(uT*1.6),l-uT);q*=max(k,0.)/(l+.001);q/=1.+l*.06;
#endif
 return q;}
void main(){
#ifdef CHEAP
 vec3 c=(g(vec2(-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1)))*.25;
#else
 vec3 a=g(vec2(-1)),b=g(vec2(1,-1)),c_=g(vec2(-1,1)),d=g(vec2(1)),e=g(vec2(0));
#ifdef FIRST
 vec4 w=1./(1.+vec4(max(a.r,a.g),max(b.r,b.g),max(c_.r,c_.g),max(d.r,d.g)));float we=1./(1.+max(e.r,e.g));vec3 c=(a*w.x+b*w.y+c_*w.z+d*w.w+e*we)/(w.x+w.y+w.z+w.w+we);
#else
 vec3 c=(a+b+c_+d)*.125+e*.125+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.0625+(g(vec2(-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2)))*.03125;
#endif
#endif
 O=vec4(c,1);}`;

export const bloomUpsampleFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;uniform float uT;void main(){vec3 c=(textureLod(tA,vU+uD*vec2(-1,-1),0.)+textureLod(tA,vU+uD*vec2(1,-1),0.)+textureLod(tA,vU+uD*vec2(-1,1),0.)+textureLod(tA,vU+uD,0.)).rgb*.0625+(textureLod(tA,vU+uD*vec2(-1,0),0.)+textureLod(tA,vU+uD*vec2(1,0),0.)+textureLod(tA,vU+uD*vec2(0,-1),0.)+textureLod(tA,vU+uD*vec2(0,1),0.)).rgb*.125+textureLod(tA,vU,0.).rgb*.25;O=vec4(c*uT,1);}';

export const average16Fragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec3 c=vec3(0);for(int i=0;i<16;i++)c+=texture(tA,vU+(vec2(i&3,i>>2)*2.-3.)*uD).rgb;O=vec4(c/16.,1);}';

export const wideBloomFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec3 c=vec3(0);for(int i=0;i<9;i++){vec2 o=vec2(i%3,i/3)-1.;c+=texture(tA,vU+o*uD*1.7).rgb*(2.-abs(o.x))*(2.-abs(o.y));}O=vec4(texture(tA,vU).rgb*1.9+c*(1.045/16.),1);}';

export const starburstFragment =
  postPrecisionPrefix +
  'in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec3 s=vec3(0);for(int a=0;a<3;a++){float f=float(a)*1.0471976+.35;vec2 w=vec2(cos(f),sin(f))*uD*1.4;for(int i=1;i<14;i++){float t=float(i),k=exp(-t*.3);vec3 q=textureLod(tA,vU+w*t,0.).rgb,p=textureLod(tA,vU-w*t,0.).rgb;s+=(q*smoothstep(1.2,4.,max(q.r,q.g))+p*smoothstep(1.2,4.,max(p.r,p.g)))*k;}}O=vec4(s*.12,1);}';

export const compositeVertex = `in vec3 position;out vec2 vU;
#ifdef SUNF
uniform sampler2D tD,uClA,uClB;uniform vec3 uSp,uSu,uCa,uCb;uniform vec2 uCx;flat out float vS;
float cA(sampler2D s,vec3 d){return textureLod(s,d.xz/(1.+d.y)*.49+.5,0.).a;}
#endif
void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);
#ifdef SUNF
 vS=0.;if(uSp.z>0.)for(int i=0;i<16;i++){float a=float(i)*2.4;vec2 u=uSp.xy+vec2(cos(a),sin(a))*sqrt(float(i)/16.)*.008;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)vS+=step(.9999,textureLod(tD,u,0.).r)/16.;}
 vS*=1.-.96*smoothstep(.15,.9,mix(cA(uClA,normalize(uSu+uCa*uSu.y)),cA(uClB,normalize(uSu+uCb*uSu.y)),uCx.x)*uCx.y); // \u043E\u0431\u043B\u0430\u043A\u043E \u0437\u0430\u043A\u0440\u044B\u043B\u043E \u0441\u043E\u043B\u043D\u0446\u0435 \u2014 \u043B\u0443\u0447\u0435\u0439 \u043D\u0435\u0442
#endif
}`;

/** фрагментный шейдер финальной сборки кадра */
export const compositeFragment = (defines) =>
  postPrecisionPrefix +
  defines +
  'in vec2 vU;out vec4 O;uniform sampler2D tC,tB,tEv;uniform float uExp,uBl,uT2,uSh;uniform vec3 uTint,uLn,uFg,uFl;uniform vec4 uFk;uniform vec2 uPx;' +
  depthReadGlsl +
  compositeGlsl +
  colorGradeGlsl +
  `
#ifdef STARS
uniform sampler2D tST;
#endif
#ifdef BL2
uniform sampler2D tB2;uniform vec4 uB2;
#endif
#ifdef SUNF
uniform vec3 uSp,uSuC;flat in float vS;
#endif
#ifdef DROP
uniform sampler2D tDrop;uniform float uDrop;
#endif
vec2 w_;vec3 g(vec2 o){vec3 q=texture(tC,w_+o*uPx).rgb;return q/(1.+max(q.r,max(q.g,q.b)));}
void main(){w_=vU;
#ifdef DROP
 vec2 dr_=(texture(tDrop,vU).xy-.5)*uDrop;w_+=dr_*.035;
#endif
 vec4 q=texture(tC,w_);vec2 v=vU-.5;float r2=dot(v,v);
#ifdef CHR
 {vec2 e=v*smoothstep(.2,.5,r2)*uLn.x*.0013;q.r=texture(tC,w_+e).r;q.b=texture(tC,w_-e).b;}
#endif
 vec3 c=q.rgb;
#ifdef SHP
 {vec3 m=c/(1.+max(c.r,max(c.g,c.b))),a=g(vec2(0,1)),b=g(vec2(0,-1)),d=g(vec2(1,0)),e=g(vec2(-1,0)),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e))),x=(hi-lo)*.12;m=clamp(m+(m*4.-a-b-d-e)*uSh,max(lo-x,vec3(0)),min(hi+x,vec3(.997)));c=m/(1.-max(m.r,max(m.g,m.b)));}
#endif
#ifdef COMPO
 c=comp(w_,vec4(c,q.a));
#endif

#ifdef BL2
 /* \u0448\u0438\u0440\u043E\u043A\u043E\u0435 \u0441\u0432\u0435\u0447\u0435\u043D\u0438\u0435 \u2014 \u0438\u0437 1/16 \u043A\u0430\u0434\u0440\u0430, \u043A\u0443\u0431\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0441\u043F\u043B\u0430\u0439\u043D \u0447\u0435\u0442\u044B\u0440\u044C\u043C\u044F \u0432\u044B\u0431\u043E\u0440\u043A\u0430\u043C\u0438 */
 {vec2 p=w_*uB2.xy-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f,a=(1.-3.*f+3.*f2-f3)/6.,b=(4.-6.*f2+3.*f3)/6.,d=(1.+3.*f+3.*f2-3.*f3)/6.,e=f3/6.,g=a+b,h=d+e,u=(i-.5+b/g)*uB2.zw,v=(i+1.5+e/h)*uB2.zw;c+=((texture(tB2,u).rgb*g.x+texture(tB2,vec2(v.x,u.y)).rgb*h.x)*g.y+(texture(tB2,vec2(u.x,v.y)).rgb*g.x+texture(tB2,v).rgb*h.x)*h.y)*uBl;}
#endif
 c+=texture(tB,w_).rgb*uBl;
#ifdef DROP
 {float k=smoothstep(.015,.07,length(dr_));if(k>0.){vec3 a=vec3(0);for(int i=0;i<8;i++){float t=float(i)*2.4+vU.x*900.;a+=min(texture(tC,w_+vec2(cos(t),sin(t))*sqrt(float(i)+.5)*uPx*4.5).rgb,vec3(4));}a*=.125;c=mix(c,a*(1.+clamp(dr_.y*.6,-.12,.4)),k*.85);}}
#endif
#ifdef STARS
 c+=texture(tST,vU).rgb*uLn.y;
#endif
#ifdef SUNF
 if(vS>0.){vec2 a=(vU-uSp.xy)*vec2(uPx.y/uPx.x,1);float d=length(a)+.001,t=atan(a.y,a.x);vec3 f=vec3(.012/(d*d*8.+.012))*.35+pow(abs(cos(t*3.+.35)),90.)*.05/(d*3.+.06)*smoothstep(.6,0.,d);
  for(int i=0;i<4;i++){float k=float(i),s=1.-(.55+k*.42)*(k==2.?-.6:1.)-0.;vec2 p=(vU-.5-(uSp.xy-.5)*(s-.35*k))*vec2(uPx.y/uPx.x,1);float R=.018+.022*k;f+=smoothstep(R,R*.75,length(p))*.018*(k==1.?vec3(.4,.9,1.):k==3.?vec3(1.,.5,.35):vec3(.7,1.,.6));}
  c+=uSuC*f*vS*uLn.y;}
#endif
 c*=uExp*texture(tEv,vec2(.5)).r*uTint;c*=1.-r2*(.3+uLn.x*.55+uFk.w);c=grade(c);
#ifdef FILM
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uFk.x);c=(c-.5)*uFk.y+.5;c=c*uFg+uFl*(1.-c);
#endif
 float n=fract(sin(dot(gl_FragCoord.xy+uT2,vec2(12.9898,78.233)))*43758.5)-.5;c+=n*(1./170.+(uLn.z+uFk.z*.06)*(1.-.6*dot(c,vec3(.33))));O=vec4(c,1);}`;

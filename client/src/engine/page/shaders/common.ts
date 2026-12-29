import { skyFogGlsl, skyUniformsGlsl } from './sky-fog.ts';
import { cloudSampleGlsl, cloudShadowGlsl } from './clouds.ts';

export const commonUniformsGlsl = `
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uSun,uSunC,uAmbT,uAmbB,uZen,uHor,uGlow,uCam;uniform float uNight,uWinter,uAut,uTime,uFog,uClip,uLit,uWet,uWl,uFast,uFr;uniform vec4 uCab;
float cab(vec2 p){vec2 r=p-uCab.xy;return step(6.6,abs(dot(r,uCab.zw)))+step(1.3,abs(dot(r,vec2(-uCab.w,uCab.z))))+step(length(uCab.zw),.5);}

uniform sampler2DShadow uS0,uS1,uS2;uniform mat4 uM0,uM1,uM2;uniform vec3 uTx;
uniform vec4 uCar,uSir;
uniform sampler2D uLamp,uLampF;uniform vec3 uFwC,uFwP;uniform vec3 uLampO,uLampG;
uniform highp sampler2DArray uMt;uniform float uMq; // \u0437\u0430\u043F\u0435\u0447\u0451\u043D\u043D\u044B\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B (src/mat.js) \u0438 gs.mat 0\u20132
${skyUniformsGlsl}`;

/** общие функции: шум, небо, свет, туман */
export const commonLibGlsl = `${cloudShadowGlsl}
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 x=fract((i.x+vec4(0,1,0,1))*.1031),y=fract((i.y+vec4(0,0,1,1))*.1031),d=x*(y+33.33)+y*(x+33.33)+x*(x+33.33);x+=d;y+=d;x=fract((x+y)*x);return mix(mix(x.x,x.y,f.x),mix(x.z,x.w,f.x),f.y);} // \u0447\u0435\u0442\u044B\u0440\u0435 h2() \u0440\u0430\u0437\u043E\u043C
float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(n2(p.xy+i*37.1),n2(p.xy+i*37.1+37.1),f);}
float f3(vec3 p){return n3(p)*.62+n3(p*2.3+9.)*.38;}
#ifdef PHL
float fbm(vec2 p){return texture(uMt,vec3(p*.0625,13.)).r;} // \u0442\u043E\u0442 \u0436\u0435 \u0448\u0443\u043C, \u0437\u0430\u043F\u0435\u0447\u0451\u043D\u043D\u044B\u0439 \u0432 \u0441\u043B\u043E\u0439 13
#else
float fbm(vec2 p){float a=.5,s=0.;int n_=uTime<-1.?1:4;for(int i=0;i<n_;i++){s+=a*n2(p);p=p*2.03+17.3;a*=.5;}return s;}
#endif
vec3 lin(vec3 c){return c*c*(c*.3+.7);}
${skyFogGlsl}
// \u0442\u0440\u0435\u0442\u044C \u043E\u043A\u043E\u043D \u0436\u0438\u0432\u0451\u0442: \u0443 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0441\u0432\u043E\u0439 \u043C\u0438\u0433, \u0440\u0430\u0437 \u0432 \u043F\u043E\u043B\u0442\u043E\u0440\u044B \u043C\u0438\u043D\u0443\u0442\u044B \u0441\u0432\u0435\u0442 \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u0436\u0435\u0447\u044C\u0441\u044F \u0438\u043B\u0438 \u043F\u043E\u0433\u0430\u0441\u043D\u0443\u0442\u044C
float liv(float r){return fract(r*7.13+step(fract(r*37.7),.33)*.618*floor(uTime*.011+r*91.));}
// \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u0441\u043D\u0438\u0437\u0443; \u0432\u044B\u0441\u043E\u043A\u0438\u0435 \u0448\u043F\u0438\u043B\u0438 \u0438 \u043A\u0443\u043F\u043E\u043B\u0430 \u0434\u0435\u0440\u0436\u0430\u0442 \u0441\u0432\u043E\u0439 \u043B\u0443\u0447
vec3 flood(float h,vec3 N){return vec3(1.,.73,.42)*uNight*uNight*(.85*exp(-h*.045)+.14+.5*smoothstep(24.,55.,h))*(1.-.9*max(N.y,0.));}
// uLamp \u2014 \u0442\u043E\u0447\u043D\u044B\u0435 \u043F\u044F\u0442\u043D\u0430 \u0444\u043E\u043D\u0430\u0440\u0435\u0439 \u0440\u044F\u0434\u043E\u043C (\u0446\u0432\u0435\u0442), uLampF \u2014 \u0443\u043B\u0438\u0446\u044B \u043D\u0430 4 \u043A\u043C \u0432\u043E\u043A\u0440\u0443\u0433 (r \u0442\u0451\u043F\u043B\u044B\u0439, g \u0431\u0435\u043B\u044B\u0439), \u0434\u0430\u043B\u044C\u0448\u0435 \u2014 \u0440\u043E\u0432\u043D\u043E\u0435 \u0437\u0430\u0440\u0435\u0432\u043E
vec3 lamps0(vec3 P,vec3 N){if(uNight<.01)return vec3(0);float wk=1.-.42*uWinter;vec2 u=(P.xz-uLampO.xy)/uLampO.z,w=(P.xz-uLampG.xy)/uLampG.z;float e=max(abs(u.x-.5),abs(u.y-.5)),g=max(abs(w.x-.5),abs(w.y-.5)),k=N.y*.45+.55,h=max(P.y-3.,0.);vec3 f=vec3(1.,.55,.24)*.1;
 if(e>.3){if(g<.5){vec2 q=texture(uLampF,w).rg;f=mix((vec3(1.,.52,.2)*q.r+vec3(1.,.8,.55)*q.g)*3.4*exp(-h*.07)*k+vec3(1.,.55,.24)*.035,f,smoothstep(.4,.5,g));}if(e>.5)return f*uNight*wk;}
 vec3 q=texture(uLamp,u).rgb;float m=max(q.r,max(q.g,q.b));/* \u043C\u0435\u0436\u0434\u0443 \u0444\u043E\u043D\u0430\u0440\u044F\u043C\u0438 \u0442\u0435\u043C\u043D\u043E: \u0441\u043B\u0430\u0431\u044B\u0439 \u0441\u0432\u0435\u0442 \u0433\u0430\u0441\u0438\u043C \u0441\u0438\u043B\u044C\u043D\u0435\u0435, \u043F\u043E\u0434 \u0444\u043E\u043D\u0430\u0440\u0451\u043C \u043D\u0435 \u0432\u044B\u0436\u0438\u0433\u0430\u0435\u043C */q*=vec3(1.08,.95,.78)*(m*m*3./((m*m+.1)*(1.+m*1.5))*(1.-.5*uWinter));return mix(q*3.*exp(-h*.19)*k,f,smoothstep(.3,.5,e))*uNight*wk;}
// \u043C\u0438\u0433\u0430\u043B\u043A\u0438 \u043A\u043E\u0440\u0442\u0435\u0436\u0430: \u043F\u044F\u0442\u043D\u043E \u0441\u0432\u0435\u0442\u0430 \u0432\u043E\u043A\u0440\u0443\u0433 \u043F\u0435\u0440\u0432\u043E\u0439 \u0438 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0439 \u043C\u0430\u0448\u0438\u043D\u044B
vec3 siren(vec3 P,vec3 N){float t=fract(uTime*1.7);bool b=t>=.5;if(fract(t*4.)>.6)return vec3(0);vec2 a=P.xz-uSir.xy,c=P.xz-uSir.zw;float d=min(dot(a,a),dot(c,c));if(d>1600.)return vec3(0);vec2 q=dot(a,a)<dot(c,c)?a:c;vec3 L=normalize(vec3(-q.x,1.7-P.y,-q.y));return(b?vec3(.1,.25,1.):vec3(1.,.08,.05))*uNight*7.*(.25*smoothstep(7.,1.,P.y)+.75*max(dot(N,L),0.))/(1.+d*.035)*smoothstep(1600.,500.,d);}
vec3 lamps(vec3 P,vec3 N){amb_(P,N);vec3 l=lamps0(P,N);if(uSir.y<9e5&&uNight>.05)l+=siren(P,N);{float w=length(uCar.zw);if(w>.05){vec2 q=P.xz-uCar.xy;float d=length(q)+.01,k=dot(q/d,uCar.zw/w);if(k>.8&&d<70.){vec3 L=normalize(vec3(-q.x,.7-P.y,-q.y));l+=vec3(1.,.93,.78)*w*9.*smoothstep(.86,.985,k)*smoothstep(0.,3.,d)*smoothstep(70.,20.,d)/(1.+d*d*.006)*smoothstep(4.+d*.05,.5,P.y)*(.35+.65*max(dot(N,L),0.));}}}
#ifdef LM
 if(distance(P.xz,vec2(7060.,-12395.))<160.||P.x<9700.&&P.z>-10400.&&!(P.z>12000.&&P.x>2500.))l+=flood(max(P.y,0.),N)*(.5+.5*smoothstep(0.,2.,P.y)); // \u0432 \u043D\u043E\u0432\u043E\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u0440\u043E\u0436\u0435\u043A\u0442\u043E\u0440\u043E\u0432 \u043D\u0435\u0442
#endif
 return l;}
// S \u2014 \u0442\u0435\u043D\u044C, L \u2014 \u0444\u043E\u043D\u0430\u0440\u0438: \u0432 \u0431\u043E\u043B\u044C\u0448\u0438\u0445 \u0448\u0435\u0439\u0434\u0435\u0440\u0430\u0445 \u0441\u0447\u0438\u0442\u0430\u044E\u0442\u0441\u044F \u043E\u0434\u0438\u043D \u0440\u0430\u0437, \u0438\u043D\u0430\u0447\u0435 \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0430 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 \u0438\u0445 \u043F\u043E 20 \u0441\u0435\u043A\u0443\u043D\u0434
vec3 litS(vec3 alb,vec3 N,float ao,float S,vec3 L){return alb*(uSunC*max(dot(N,uSun),0.)*S+((mix(uAmbB,uAmbT,N.y*.5+.5)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*sk_+gi_+L)*ao)+uSunC*(S*sp_*ao);}
vec3 lit(vec3 alb,vec3 N,vec3 P,float ao,float sh){if(dot(N,uSun)>0.&&sh>0.)sh*=shadow(P,N);return litS(alb,N,ao,sh,lamps(P,N));}
vec3 env(vec3 r){vec3 s=sky(vec3(r.x,abs(r.y),r.z))+uSunC*(pow(max(dot(r,uSun),0.),140.)*1.3*smoothstep(.5,.95,sk_));return mix((mix(uAmbB,uHr2,.3)*sk_+gi_)*.6,s,smoothstep(.02,.3,r.y));}
vec3 metalE(vec3 c,vec3 N,vec3 r,vec3 e,float S,vec3 L){float s=max(dot(r,uSun),0.);e=mix(e,vec3(dot(e,vec3(.3,.55,.15))),.8*(1.-c.b/max(c.r,.01)));/* \u0437\u043E\u043B\u043E\u0442\u043E \u0441\u0438\u043D\u0435\u0433\u043E \u043D\u0435\u0431\u0430 \u043D\u0435 \u043E\u0442\u0440\u0430\u0436\u0430\u0435\u0442, \u0438\u043D\u0430\u0447\u0435 \u0437\u0435\u043B\u0435\u043D\u0438\u0442 */return c*(e*1.15+uSunC*S*(pow(s,40.)*2.2+pow(s,5.)*.7+pow(max(dot(N,uSun),0.),2.)*.4)+L*.5);}
vec3 metalS(vec3 c,vec3 N,vec3 V,float ro,float S,vec3 L){vec3 r=reflect(-V,N);return metalE(c,N,r,env(normalize(r+N*ro)),S,L);}
vec3 metal(vec3 c,vec3 N,vec3 P,vec3 V,float ro){return metalS(c,N,V,ro,dot(N,uSun)>0.?shadow(P,N):0.,lamps(P,N));}
${cloudSampleGlsl}

// \u0437\u0430\u043F\u0435\u0447\u0451\u043D\u043D\u044B\u0439 \u0441\u043B\u043E\u0439: xy \u2014 \u043D\u0430\u043A\u043B\u043E\u043D (\u22121..1), z \u2014 \u0432\u043F\u0430\u0434\u0438\u043D\u044B (0 \u0433\u043B\u0443\u0431\u043E\u043A\u043E, 1 \u0432\u0435\u0440\u0445), w \u2014 \u043F\u044F\u0442\u043D\u0430 \u043E\u043A\u043E\u043B\u043E .5. \u041C\u0435\u0442\u0440\u043E\u0432 \u0432 \u043F\u043B\u0438\u0442\u043A\u0435: 0 \u0448\u0442\u0443\u043A\u0430\u0442\u0443\u0440\u043A\u0430 3, 1 \u043E\u0431\u043B\u0443\u043F\u043B\u0435\u043D\u043D\u0430\u044F 4 (w<.4 \u043A\u0440\u0430\u0441\u043A\u0438 \u043D\u0435\u0442, <.15 \u043A\u0438\u0440\u043F\u0438\u0447), 2 \u0433\u0440\u0430\u043D\u0438\u0442 1.5, 3 \u0430\u0441\u0444\u0430\u043B\u044C\u0442 2, 4 \u0431\u0440\u0443\u0441\u0447\u0430\u0442\u043A\u0430 2.4, 5 \u043F\u043B\u0438\u0442\u043A\u0430 3, 6 \u043A\u0438\u0440\u043F\u0438\u0447 3 (\u0441\u0435\u0442\u043A\u0430 p*vec2(4.,13.333)),
// 7 \u043A\u0440\u043E\u0432\u0435\u043B\u044C\u043D\u043E\u0435 \u0436\u0435\u043B\u0435\u0437\u043E 2.4 (w>.7 \u0440\u0436\u0430\u0432\u0447\u0438\u043D\u0430), 8 \u0431\u0435\u0442\u043E\u043D 3, 9 \u043F\u043E\u0434\u0442\u0451\u043A\u0438 4 (w \u2014 \u0432\u043D\u0438\u0437 \u043F\u043E \u0441\u0442\u0435\u043D\u0435, z \u2014 \u043F\u044B\u043B\u044C), 10 \u0442\u0440\u0430\u0432\u0430 2 (w<.25 \u0437\u0435\u043C\u043B\u044F), 11 \u0441\u043D\u0435\u0433 2, 12 \u0432\u043E\u0434\u0430 4, 14 \u043A\u043E\u0440\u0430 1, 15 \u043C\u0440\u0430\u043C\u043E\u0440 2. uv = \u043C\u0435\u0442\u0440\u044B/\u043F\u043B\u0438\u0442\u043A\u0430. \u0412\u043D\u0443\u0442\u0440\u0438 if \u0438 \u0446\u0438\u043A\u043B\u043E\u0432 \u0431\u0440\u0430\u0442\u044C mtg() \u0441 dFdx/dFdy, \u043F\u043E\u0441\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u043C\u0438 \u0441\u043D\u0430\u0440\u0443\u0436\u0438
vec4 mt(float l,vec2 u){vec4 t=texture(uMt,vec3(u,l));t.xy=(t.xy*255.-128.)/127.;return t;}
vec4 mtg(float l,vec2 u,vec2 dx,vec2 dy){vec4 t=textureGrad(uMt,vec3(u,l),dx,dy);t.xy=(t.xy*255.-128.)/127.;return t;}
// \u0434\u0432\u0430 \u043C\u0430\u0441\u0448\u0442\u0430\u0431\u0430 \u0441 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u043E\u043C: \u043F\u043E\u0432\u0442\u043E\u0440\u0430 \u043D\u0435 \u0432\u0438\u0434\u043D\u043E. \u0414\u043B\u044F \u0441\u043B\u043E\u0451\u0432 \u0431\u0435\u0437 \u0440\u0438\u0441\u0443\u043D\u043A\u0430 \u043A\u043B\u0430\u0434\u043A\u0438 (0\u20133, 8, 10, 11, 15)
vec4 mt2(float l,vec2 u){vec4 a=mt(l,u),b=mt(l,mat2(.292,.225,-.225,.292)*u+.37);b.xy=mat2(.792,-.610,.610,.792)*b.xy;return vec4(a.xy+b.xy*.7,a.z*mix(1.,b.z,.6),clamp(a.w+(b.w-.5)*.8,0.,1.));}
vec3 mtN(vec4 m,vec3 N,vec3 T,vec3 B,float k){return normalize(N+(T*m.x+B*m.y)*k);}
// \u0434\u043B\u044F \u0447\u0435\u0433\u043E \u0443\u0433\u043E\u0434\u043D\u043E \u0431\u0435\u0437 \u0440\u0430\u0437\u0432\u0451\u0440\u0442\u043A\u0438: \u043F\u043B\u043E\u0441\u043A\u043E\u0441\u0442\u044C \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u043F\u043E \u043D\u043E\u0440\u043C\u0430\u043B\u0438, s \u2014 \u043C\u0435\u0442\u0440\u043E\u0432 \u0432 \u043F\u043B\u0438\u0442\u043A\u0435; N \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F \u043D\u0430 \u043C\u0435\u0441\u0442\u0435
vec4 mtP(float l,vec3 P,inout vec3 N,float s,float k){vec3 a=abs(N),T,B,dx=dFdx(P)/s,dy=dFdy(P)/s;P/=s;vec4 m;if(a.y>.7){T=vec3(1,0,0);B=vec3(0,0,1);m=mtg(l,P.xz,dx.xz,dy.xz);}else if(a.x>a.z){T=vec3(0,0,1);B=vec3(0,1,0);m=mtg(l,P.zy,dx.zy,dy.zy);}else{T=vec3(1,0,0);B=vec3(0,1,0);m=mtg(l,P.xy,dx.xy,dy.xy);}N=normalize(N+(T*m.x+B*m.y)*k);return m;}
// \u0448\u0443\u043C\u044B \u0441\u043B\u043E\u044F 13 \u043E\u0434\u043D\u043E\u0439 \u0432\u044B\u0431\u043E\u0440\u043A\u043E\u0439: nz(p) \u2014 r \u043A\u0430\u043A fbm(p), g \u0434\u0440\u0443\u0433\u043E\u0439 fbm, b \u043A\u0430\u043A n2(p), a \u043C\u0435\u043B\u043A\u0438\u0439; \u043F\u043E\u0432\u0442\u043E\u0440 \u0447\u0435\u0440\u0435\u0437 16 \u043A\u043B\u0435\u0442\u043E\u043A
vec4 nz(vec2 p){return texture(uMt,vec3(p*.0625,13.));}
// \u0431\u043B\u0438\u043A \u0441\u043E\u043B\u043D\u0446\u0430 GGX: ro \u2014 \u0448\u0435\u0440\u043E\u0445\u043E\u0432\u0430\u0442\u043E\u0441\u0442\u044C (.08 \u043F\u043E\u043B\u0438\u0440\u043E\u0432\u043A\u0430, .3 \u043C\u043E\u043A\u0440\u043E\u0435, .5 \u043A\u0440\u0430\u0441\u043A\u0430, .8 \u043A\u0430\u043C\u0435\u043D\u044C), f0 \u2014 .04 \u043A\u0430\u043C\u0435\u043D\u044C \u0438 \u043A\u0440\u0430\u0441\u043A\u0430, .6\u2013.9 \u043C\u0435\u0442\u0430\u043B\u043B. \u0423\u043C\u043D\u043E\u0436\u0430\u0442\u044C \u043D\u0430 \u0442\u0435\u043D\u044C S
float spec1(vec3 N,vec3 V,float ro,float f0){float nl=dot(N,uSun);if(nl<=0.)return 0.;vec3 H=normalize(V+uSun);float a=max(ro*ro,.004),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;return min(a*a/(d*d)*.5/(mix(2.*nl*nv,nl+nv,a)+1e-4)*(f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.))*nl,40.);}
vec3 spec(vec3 N,vec3 V,float ro,float f0){return uSunC*spec1(N,V,ro,f0);}
// \u0431\u043B\u0438\u043A \u0438 \u043E\u0442\u0440\u0430\u0436\u0451\u043D\u043D\u043E\u0435 \u043D\u0435\u0431\u043E \u0432\u043C\u0435\u0441\u0442\u0435; ao \u0433\u0430\u0441\u0438\u0442 \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432\u043E \u0432\u043F\u0430\u0434\u0438\u043D\u0430\u0445
float Rk=0.; // \u0434\u043E\u043B\u044F \u0437\u0435\u0440\u043A\u0430\u043B\u0430 \u0434\u043B\u044F \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0439 \u043F\u043E \u043A\u0430\u0434\u0440\u0443: O.a=1.-Rk
float glR(vec3 N,vec3 V,float ro,float f0,float ao){float e=exp2(-9.28*max(dot(N,V),0.)),k=1.-ro,R=(f0+(max(k,f0)-f0)*e*k)*ao;Rk=max(Rk,R*smoothstep(.55,.2,ro));return R;}
float glS(vec3 N,vec3 V,float ro,float f0){float g=spec1(N,V,ro,f0);return g/(1.+g*ro*7.);/* \u0448\u0435\u0440\u0448\u0430\u0432\u043E\u0435 \u043D\u0435 \u044F\u0440\u0447\u0435 \u043E\u0441\u0432\u0435\u0449\u0451\u043D\u043D\u043E\u0439 \u0441\u0442\u0435\u043D\u044B: \u0438\u043D\u0430\u0447\u0435 \u0441\u043A\u0430\u0442 \u043F\u0440\u043E\u0442\u0438\u0432 \u0441\u043E\u043B\u043D\u0446\u0430 \u2014 \u0431\u0435\u043B\u0430\u044F \u0434\u044B\u0440\u0430 */}
vec3 gloss(vec3 N,vec3 V,float ro,float f0,float S,float ao){float R=glR(N,V,ro,f0,ao);return uSunC*(glS(N,V,ro,f0)*S)+env(normalize(reflect(-V,N)+N*ro*ro))*R;}
`;

export const clipDiscardGlsl = 'if(uClip>.5&&vP.y<uClip-9.)discard;';

export const buildingPaletteGlsl = `vec3 bpal(float h){return h<.3?vec3(.5,.49,.46):h<.45?vec3(.2,.3,.38):h<.58?vec3(.24,.33,.24):h<.7?vec3(.5,.42,.26):h<.8?vec3(.38,.2,.14):h<.9?vec3(.6,.6,.58):vec3(.3,.31,.32);}
`;

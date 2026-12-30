// общие функции: шум, небо, свет, туман
#include "../clouds/cloud-shadow.glsl"

float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 x=fract((i.x+vec4(0,1,0,1))*.1031),y=fract((i.y+vec4(0,0,1,1))*.1031),d=x*(y+33.33)+y*(x+33.33)+x*(x+33.33);x+=d;y+=d;x=fract((x+y)*x);return mix(mix(x.x,x.y,f.x),mix(x.z,x.w,f.x),f.y);} // четыре h2() разом
float n3(vec3 p){float i=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(n2(p.xy+i*37.1),n2(p.xy+i*37.1+37.1),f);}
float f3(vec3 p){return n3(p)*.62+n3(p*2.3+9.)*.38;}
#ifdef PHL
float fbm(vec2 p){return texture(uMt,vec3(p*.0625,13.)).r;} // тот же шум, запечённый в слой 13
#else
float fbm(vec2 p){float a=.5,s=0.;int n_=uTime<-1.?1:4;for(int i=0;i<n_;i++){s+=a*n2(p);p=p*2.03+17.3;a*=.5;}return s;}
#endif
vec3 lin(vec3 c){return c*c*(c*.3+.7);}
#include "../sky-fog.glsl"

// треть окон живёт: у каждого свой миг, раз в полторы минуты свет может зажечься или погаснуть
float liv(float r){return fract(r*7.13+step(fract(r*37.7),.33)*.618*floor(uTime*.011+r*91.));}
// подсветка снизу; высокие шпили и купола держат свой луч
vec3 flood(float h,vec3 N){return vec3(1.,.73,.42)*uNight*uNight*(.85*exp(-h*.045)+.14+.5*smoothstep(24.,55.,h))*(1.-.9*max(N.y,0.));}
// uLamp — точные пятна фонарей рядом (цвет), uLampF — улицы на 4 км вокруг (r тёплый, g белый), дальше — ровное зарево
vec3 lamps0(vec3 P,vec3 N){if(uNight<.01)return vec3(0);float wk=1.-.42*uWinter;vec2 u=(P.xz-uLampO.xy)/uLampO.z,w=(P.xz-uLampG.xy)/uLampG.z;float e=max(abs(u.x-.5),abs(u.y-.5)),g=max(abs(w.x-.5),abs(w.y-.5)),k=N.y*.45+.55,h=max(P.y-3.,0.);vec3 f=vec3(1.,.55,.24)*.1;
 if(e>.3){if(g<.5){vec2 q=texture(uLampF,w).rg;f=mix((vec3(1.,.52,.2)*q.r+vec3(1.,.8,.55)*q.g)*3.4*exp(-h*.07)*k+vec3(1.,.55,.24)*.035,f,smoothstep(.4,.5,g));}if(e>.5)return f*uNight*wk;}
 vec3 q=texture(uLamp,u).rgb;float m=max(q.r,max(q.g,q.b));/* между фонарями темно: слабый свет гасим сильнее, под фонарём не выжигаем */q*=vec3(1.08,.95,.78)*(m*m*3./((m*m+.1)*(1.+m*1.5))*(1.-.5*uWinter));return mix(q*3.*exp(-h*.19)*k,f,smoothstep(.3,.5,e))*uNight*wk;}
// мигалки кортежа: пятно света вокруг первой и последней машины
vec3 siren(vec3 P,vec3 N){float t=fract(uTime*1.7);bool b=t>=.5;if(fract(t*4.)>.6)return vec3(0);vec2 a=P.xz-uSir.xy,c=P.xz-uSir.zw;float d=min(dot(a,a),dot(c,c));if(d>1600.)return vec3(0);vec2 q=dot(a,a)<dot(c,c)?a:c;vec3 L=normalize(vec3(-q.x,1.7-P.y,-q.y));return(b?vec3(.1,.25,1.):vec3(1.,.08,.05))*uNight*7.*(.25*smoothstep(7.,1.,P.y)+.75*max(dot(N,L),0.))/(1.+d*.035)*smoothstep(1600.,500.,d);}
vec3 lamps(vec3 P,vec3 N){amb_(P,N);vec3 l=lamps0(P,N);if(uSir.y<9e5&&uNight>.05)l+=siren(P,N);{float w=length(uCar.zw);if(w>.05){vec2 q=P.xz-uCar.xy;float d=length(q)+.01,k=dot(q/d,uCar.zw/w);if(k>.8&&d<70.){vec3 L=normalize(vec3(-q.x,.7-P.y,-q.y));l+=vec3(1.,.93,.78)*w*9.*smoothstep(.86,.985,k)*smoothstep(0.,3.,d)*smoothstep(70.,20.,d)/(1.+d*d*.006)*smoothstep(4.+d*.05,.5,P.y)*(.35+.65*max(dot(N,L),0.));}}}
#ifdef LM
 if(distance(P.xz,vec2(7060.,-12395.))<160.||P.x<9700.&&P.z>-10400.&&!(P.z>12000.&&P.x>2500.))l+=flood(max(P.y,0.),N)*(.5+.5*smoothstep(0.,2.,P.y)); // в новостройках прожекторов нет
#endif
 return l;}
// S — тень, L — фонари: в больших шейдерах считаются один раз, иначе видеокарта собирает их по 20 секунд
vec3 litS(vec3 alb,vec3 N,float ao,float S,vec3 L){return alb*(uSunC*max(dot(N,uSun),0.)*S+((mix(uAmbB,uAmbT,N.y*.5+.5)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*sk_+gi_+L)*ao)+uSunC*(S*sp_*ao);}
vec3 lit(vec3 alb,vec3 N,vec3 P,float ao,float sh){if(dot(N,uSun)>0.&&sh>0.)sh*=shadow(P,N);return litS(alb,N,ao,sh,lamps(P,N));}
vec3 env(vec3 r){vec3 s=sky(vec3(r.x,abs(r.y),r.z))+uSunC*(pow(max(dot(r,uSun),0.),140.)*1.3*smoothstep(.5,.95,sk_));return mix((mix(uAmbB,uHr2,.3)*sk_+gi_)*.6,s,smoothstep(.02,.3,r.y));}
vec3 metalE(vec3 c,vec3 N,vec3 r,vec3 e,float S,vec3 L){float s=max(dot(r,uSun),0.);e=mix(e,vec3(dot(e,vec3(.3,.55,.15))),.8*(1.-c.b/max(c.r,.01)));/* золото синего неба не отражает, иначе зеленит */return c*(e*1.15+uSunC*S*(pow(s,40.)*2.2+pow(s,5.)*.7+pow(max(dot(N,uSun),0.),2.)*.4)+L*.5);}
vec3 metalS(vec3 c,vec3 N,vec3 V,float ro,float S,vec3 L){vec3 r=reflect(-V,N);return metalE(c,N,r,env(normalize(r+N*ro)),S,L);}
vec3 metal(vec3 c,vec3 N,vec3 P,vec3 V,float ro){return metalS(c,N,V,ro,dot(N,uSun)>0.?shadow(P,N):0.,lamps(P,N));}
#include "../clouds/cloud-sample.glsl"


// запечённый слой: xy — наклон (−1..1), z — впадины (0 глубоко, 1 верх), w — пятна около .5. Метров в плитке: 0 штукатурка 3, 1 облупленная 4 (w<.4 краски нет, <.15 кирпич), 2 гранит 1.5, 3 асфальт 2, 4 брусчатка 2.4, 5 плитка 3, 6 кирпич 3 (сетка p*vec2(4.,13.333)),
// 7 кровельное железо 2.4 (w>.7 ржавчина), 8 бетон 3, 9 подтёки 4 (w — вниз по стене, z — пыль), 10 трава 2 (w<.25 земля), 11 снег 2, 12 вода 4, 14 кора 1, 15 мрамор 2. uv = метры/плитка. Внутри if и циклов брать mtg() с dFdx/dFdy, посчитанными снаружи
vec4 mt(float l,vec2 u){vec4 t=texture(uMt,vec3(u,l));t.xy=(t.xy*255.-128.)/127.;return t;}
vec4 mtg(float l,vec2 u,vec2 dx,vec2 dy){vec4 t=textureGrad(uMt,vec3(u,l),dx,dy);t.xy=(t.xy*255.-128.)/127.;return t;}
// два масштаба с поворотом: повтора не видно. Для слоёв без рисунка кладки (0–3, 8, 10, 11, 15)
vec4 mt2(float l,vec2 u){vec4 a=mt(l,u),b=mt(l,mat2(.292,.225,-.225,.292)*u+.37);b.xy=mat2(.792,-.610,.610,.792)*b.xy;return vec4(a.xy+b.xy*.7,a.z*mix(1.,b.z,.6),clamp(a.w+(b.w-.5)*.8,0.,1.));}
vec3 mtN(vec4 m,vec3 N,vec3 T,vec3 B,float k){return normalize(N+(T*m.x+B*m.y)*k);}
// для чего угодно без развёртки: плоскость выбирается по нормали, s — метров в плитке; N меняется на месте
vec4 mtP(float l,vec3 P,inout vec3 N,float s,float k){vec3 a=abs(N),T,B,dx=dFdx(P)/s,dy=dFdy(P)/s;P/=s;vec4 m;if(a.y>.7){T=vec3(1,0,0);B=vec3(0,0,1);m=mtg(l,P.xz,dx.xz,dy.xz);}else if(a.x>a.z){T=vec3(0,0,1);B=vec3(0,1,0);m=mtg(l,P.zy,dx.zy,dy.zy);}else{T=vec3(1,0,0);B=vec3(0,1,0);m=mtg(l,P.xy,dx.xy,dy.xy);}N=normalize(N+(T*m.x+B*m.y)*k);return m;}
// шумы слоя 13 одной выборкой: nz(p) — r как fbm(p), g другой fbm, b как n2(p), a мелкий; повтор через 16 клеток
vec4 nz(vec2 p){return texture(uMt,vec3(p*.0625,13.));}
// блик солнца GGX: ro — шероховатость (.08 полировка, .3 мокрое, .5 краска, .8 камень), f0 — .04 камень и краска, .6–.9 металл. Умножать на тень S
float spec1(vec3 N,vec3 V,float ro,float f0){float nl=dot(N,uSun);if(nl<=0.)return 0.;vec3 H=normalize(V+uSun);float a=max(ro*ro,.004),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;return min(a*a/(d*d)*.5/(mix(2.*nl*nv,nl+nv,a)+1e-4)*(f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.))*nl,40.);}
vec3 spec(vec3 N,vec3 V,float ro,float f0){return uSunC*spec1(N,V,ro,f0);}
// блик и отражённое небо вместе; ao гасит отражение во впадинах
float Rk=0.; // доля зеркала для отражений по кадру: O.a=1.-Rk
float glR(vec3 N,vec3 V,float ro,float f0,float ao){float e=exp2(-9.28*max(dot(N,V),0.)),k=1.-ro,R=(f0+(max(k,f0)-f0)*e*k)*ao;Rk=max(Rk,R*smoothstep(.55,.2,ro));return R;}
float glS(vec3 N,vec3 V,float ro,float f0){float g=spec1(N,V,ro,f0);return g/(1.+g*ro*7.);/* шершавое не ярче освещённой стены: иначе скат против солнца — белая дыра */}
vec3 gloss(vec3 N,vec3 V,float ro,float f0,float S,float ao){float R=glR(N,V,ro,f0,ao);return uSunC*(glS(N,V,ro,f0)*S)+env(normalize(reflect(-V,N)+N*ro*ro))*R;}

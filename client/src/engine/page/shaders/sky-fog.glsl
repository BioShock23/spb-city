// цвет неба и дымка с туманом
vec3 sky(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSun),0.),w=smoothstep(.0,1.,.5+.5*dot(d.xz,uSun.xz)/(length(uSun.xz)+.001));vec3 c=mix(mix(uHr2,uHor,w*w),uZen,1.-exp(-y*4.2));return c+uGlow*(pow(s,6.)*.42*exp(-y*2.6)+pow(s,56.)*.6);}
// дымка: общая по расстоянию и туман у земли, который редеет с высотой; к солнцу светится
vec3 fog(vec3 c,vec3 P){vec3 v=P-uCam;float d=length(v);v/=d;float o=d*uFog*exp(-max(uCam.y,0.)/1300.),a=max(uCam.y,-3.)*uHz.y,b=max(P.y,-3.)*uHz.y,q=b-a;o+=o*o*.3+d*uHz.x*smoothstep(0.,90.,d)*(abs(q)<.02?exp(-a):(exp(-a)-exp(-b))/q);
 return mix(c,sky(normalize(vec3(v.x,max(v.y,.015),v.z)))+uSunC*uHz.z*pow(max(dot(v,uSun),0.),8.),1.-exp(-o));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// k — сколько картинки приходится на метр. Мягкие тени: по трём отступам в глубину узнаём, далеко ли то, что заслоняет, и во столько же раз шире край
// Почти везде точка целиком на солнце или целиком в тени: это видно по первым пробам, остальные нужны только на краю
float zk_=1.;// у ближней карты отрезок вдоль луча короче (desk_sh.js)
float sm(sampler2DShadow s,vec3 q,float r,float k){
#ifdef PHL
 return(textureLod(s,vec3(q.xy+vec2(.6,.25)*r,q.z),0.)+textureLod(s,vec3(q.xy-vec2(.6,.25)*r,q.z),0.))*.5;}
#elif defined(S1)
 return textureLod(s,q,0.);}
#else
 if(uShm<1.5)return textureLod(s,q,0.);// лёгкая: одна проба, карта сама смешивает четыре соседние клетки. Вторая стоила шестую часть всей отрисовки города
 if(uShm<2.5||k<=0.){/* средняя и высокая, а дальняя карта всегда: четыре пробы, между клетками смешивает сама карта — та же ширина края, что у сетки 3×3, и без зерна. Дальняя зовёт с k=0, и мягкий путь из её копии выпадает: функция вписывается трижды, каждая строка здесь удорожает сборку земли и стен до входа (tools/prog_time.py) */vec2 e=vec2(zk_>1.?1.02:.6,0)/float(textureSize(s,0).x);e.y=-e.x;
  return(textureLod(s,vec3(q.xy+e.xx,q.z),0.)+textureLod(s,vec3(q.xy+e.xy,q.z),0.)+textureLod(s,vec3(q.xy+e.yx,q.z),0.)+textureLod(s,vec3(q.xy+e.yy,q.z),0.))*.25;}
 float rot=ign(gl_FragCoord.xy+uFr*5.37)*6.283,a=0.;
 {vec2 e=vec2(cos(rot),sin(rot)),o=vec2(-e.y,e.x),e_=e*k*.35;e*=k*.9;o*=k*.35;vec2 A=q.xy+e,B=q.xy+vec2(-e.y,e.x),C=q.xy-e_,D=q.xy-o;
  vec4 x=vec4(textureLod(s,vec3(A,q.z),0.),textureLod(s,vec3(B,q.z),0.),textureLod(s,vec3(C,q.z),0.),textureLod(s,vec3(D,q.z),0.));float z=4.-dot(x,vec4(1));if(z<.01)return 1.;
  float y=4.-textureLod(s,vec3(A,q.z-.0025*zk_),0.)-textureLod(s,vec3(B,q.z-.0025*zk_),0.)-textureLod(s,vec3(C,q.z-.0025*zk_),0.)-textureLod(s,vec3(D,q.z-.0025*zk_),0.),w=y<.01?0.:4.-textureLod(s,vec3(A,q.z-.011*zk_),0.)-textureLod(s,vec3(B,q.z-.011*zk_),0.)-textureLod(s,vec3(C,q.z-.011*zk_),0.)-textureLod(s,vec3(D,q.z-.011*zk_),0.);
  r=max(r,k*min((.06*z+.3*y+.85*w)/z,1.3));}
 // сперва четыре пробы у края круга: сошлись — ответ готов
 for(int i=0;i<4;i++){float t=rot+float(i)*1.571;a+=textureLod(s,vec3(q.xy+vec2(cos(t),sin(t))*r*(i<2?.92:.6),q.z),0.);}
 if(a<.01||a>3.99)return a*.25;
 const int n=8;for(int i=0;i<n;i++){float t=rot+.7+float(i)*2.4;a+=textureLod(s,vec3(q.xy+vec2(cos(t),sin(t))*r*sqrt((float(i)+.5)/float(n)),q.z),0.);}return a/float(n+4);}
#endif
float pm(mat4 m){return length(vec3(m[0].x,m[1].x,m[2].x));}
// отступ не меньше клетки карты теней, иначе с высоты по земле идёт рябь
#ifdef PHL
#define TXK 1.15 // карта 1024 и 16 бит
#else
#define TXK .7
#endif
float tx_(float k,sampler2DShadow s){return TXK/(k*float(textureSize(s,0).x));}
float shadow(vec3 P,vec3 N){if(uShm<.5)return cSh(P);
 float R=1.,k=pm(uM0);vec3 q=(uM0*vec4(P+N*max(uTx.x,tx_(k,uS0)*(uShm>1.5?3.:1.)),1)).xyz;
 if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.){zk_=2.46;R=sm(uS0,q,.0007,k);zk_=1.;}
 else{k=pm(uM1);q=(uM1*vec4(P+N*max(uTx.y,tx_(k,uS1)),1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.)R=sm(uS1,q,.0006,k);
 else{k=pm(uM2);q=(uM2*vec4(P+N*max(uTx.z,tx_(k,uS2)),1)).xyz;float m=max(abs(q.x-.5),abs(q.y-.5));if(m<.49&&q.z<1.)R=mix(sm(uS2,q,.0005,0.),1.,smoothstep(.4,.49,m));}}return mix(1.,R,1.-.5*uNight*uNight)*cSh(P);}
// карта города uCt: r — высота домов рядом, g — вокруг, b — доля солнца на земле, a — на высоте третьего этажа. Считает её CityMap
float sk_=1.,sp_=0.;vec3 gi_=vec3(0);
void amb_(vec3 P,vec3 N){vec2 u=(P.xz-uCtO.xy)/uCtO.z;float e=max(abs(u.x-.5),abs(u.y-.5));vec4 f=vec4(.1,.1,.4,.55),m=f;if(e<.5)m=mix(texture(uCt,u),f,smoothstep(.4,.49,e));
 float x=max((m.r*.5+m.g*.9)*64.-P.y,0.)*.1;
#if !defined(PHL)&&!defined(S1)
 if(uHz.w>1.5&&e<.4){ // точнее: смотрим, что стоит с четырёх сторон от нормали
  float a=0.;vec2 g=vec2(0);vec2 n=normalize(N.xz+vec2(.001,0)),t=vec2(-n.y,n.x);float s=1.-.8*abs(N.y);for(int i=0;i<4;i++){float w=float(i)-1.5;vec2 d=normalize(n*s+t*w*mix(1.6,.9,s))*(i==0||i==3?11.:17.);if(N.y>.7)d=(i<2?n:t)*(float(i&1)*2.-1.)*13.;vec4 z=texture(uCt,u+d/uCtO.z);a+=max(z.r*64.*1.35-P.y,0.);g+=z.ba;}x=mix(x,a*.25*.12,.65);m.ba=mix(m.ba,g*.25,.7);}
#endif
 sk_=mix(1./(1.+x*(.5+.3*x)),1.,.3*uNight); // ночью двор не чёрный
 float up=N.y*.5+.5,cl=1.-sk_;vec2 L=uSun.xz;gi_=uHz.w<.5?vec3(0):uSunC*(mix(vec3(.2,.185,.16),vec3(.6,.62,.68),uWinter)*uSun.y*m.b*(1.-up)*1.1+vec3(.3,.235,.165)*(m.a*cl*(.16+.55*max(dot(N.xz,-L),0.)+.12*up)));
 vec3 V=normalize(uCam-P);float nv=1.-max(dot(N,V),0.),bk=max(-dot(V,uSun),0.);nv*=nv;gi_+=uGlow*(bk*bk*bk*nv*sk_*1.3); // контровой: края против солнца светятся заревом
 sp_=pow(max(dot(reflect(-V,N),uSun),0.),48.)*(.02+.06*nv*nv);}

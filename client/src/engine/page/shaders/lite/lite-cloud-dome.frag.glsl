// облака для лёгкой графики
in vec2 vU;out vec4 O;uniform vec4 uK0,uK1;uniform vec3 uO;
// s — клетка шума в метрах, fp — сколько метров в точке купола: дальше берём уменьшенную копию, иначе край облака идёт гребёнкой
float fp=1.;vec4 nq(vec2 p,float s,float o){return textureLod(uMt,vec3((p/s+o)*.0625,13.),max(0.,log2(fp*16./s)));}
float dc(vec2 p,float h){float a=nq(p,1350.,0.).b,w=nq(p,7000.,3.3).b,e=nq(p+vec2(h*900.,-h*1300.),430.,0.).r,n=nq(p,2600.,7.).r;return mix(a*.5+n*.3,n*.8,uK1.x)+e*.2+(w-.5)*.22*(1.-uK1.x)+uK0.z*mix(.62,.95,uK1.x)-.8-h*h*mix(.2,.05,uK1.x);}
void main(){vec2 q=(vU-.5)/.49;float r2=dot(q,q);if(r2>1.06){O=vec4(0);return;}vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);d.y=max(d.y,.012);d=normalize(d);
 float cs=dot(d,uSun),lo=smoothstep(.42,.08,uSun.y)*(1.-uNight),Tr=1.,tm=0.;vec3 L=vec3(0),S=normalize(vec3(uSun.x,max(uSun.y,.13),uSun.z));
 vec3 sc=uSunC*mix(vec3(1),vec3(1.12,.86,.66),lo)*mix(vec3(1),vec3(.27,.34,.5),uNight)*(1.-uK1.w*.75),aT=(mix(uAmbT,uZen,.35)*.95+uHor*.15)*(1.-.45*uNight),aB=(uAmbB*.55+uHor*.34)*(1.-uK1.w*.35)*(1.-.35*uNight)+vec3(1.,.62,.42)*uNight*uNight*.012;
 float ph=.5+.55*pow(max(cs,0.),6.),H=(uK0.y-uK0.x)*.6*clamp(d.y*4.,.12,1.);/* у горизонта слои сходятся, иначе видны ступеньки */
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));/* сдвиг слоёв от точки к точке: край облака пушистый, а не гребёнкой */
 for(int i=0;i<14;i++){float h=(float(i)+.3+.4*j)*.0714,t=(uK0.x+H*h-uO.y)/d.y;vec2 p=uO.xz+d.xz*t;fp=t*.0022/d.y;float a=smoothstep(0.,.13+.1*uK1.x+min(fp*.0002,.12),dc(p,h))*smoothstep(38000.,16000.,t);if(a<.004)continue;
  float o=max(dc(p+S.xz/max(S.y,.35)*420.,h+.22),0.),l=exp(-o*19.);vec3 c=mix(aB,aT,h*.9+.1)*(.55+.5*h)+sc*(l*ph*mix(.6,1.3,h)+.07)*.9;a*=mix(.39,.53,uK1.w);L+=Tr*a*c;tm+=Tr*a*t;Tr*=1.-a;}
 if(Tr<.999){float k=1.-exp(-tm/(1.-Tr)*(3.1e-5+uFog*.12));L=mix(L,sky(d)*(1.-Tr),k);}
 if(uK1.z>.01){float t=(8200.-uO.y)/d.y;vec2 p=uO.xz*.6+d.xz*t,a=vec2(p.x*.85+p.y*.53,p.y*.85-p.x*.53);fp=t*.002;/* z — к зениту: там тот же мазок виден снизу во всю длину, полосы сходились веером. Мазок короче, прямее и бледнее */float z=smoothstep(.3,.75,d.y);a.y+=(nq(p,9000.,0.).b-.5)*mix(6000.,2200.,z);float f=mix(nq(a*vec2(.173,1.),2600.,0.).r*.6+nq(a*vec2(.154,1.),800.,.4).r*.4,nq(a*vec2(.42,1.),2600.,0.).r*.6+nq(a*vec2(.4,1.),800.,.4).r*.4,z),k=smoothstep(.45,.85,f+(nq(p,16000.,.7).b-.5)*.7)*uK1.z*mix(.75,.42,z)*smoothstep(80000.,30000.,t);
  vec3 c=mix(uSunC*.23+uAmbT*.35+uHor*.12,sky(d),1.-exp(-t*1.4e-5));L+=Tr*k*c;Tr*=1.-k;}
 /* байт на цвет: без дрожи в полступени на ровном видны кольца */O=vec4(sqrt(clamp(L*.125,0.,1.))+(j-.5)/255.,1.-Tr);}

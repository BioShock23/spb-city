// трассировка облаков на куполе неба
in vec2 vU;out vec4 O;uniform vec4 uK2;uniform float uJ;uniform int uNs;uniform vec4 uAc;uniform sampler2D uPv;
#include "./cloud-density.glsl"

float hg(float c,float g){return(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){vec2 q=(vU-.5)/.49;float r2=dot(q,q);if(r2>1.06){O=vec4(0);return;}vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);d.y=max(d.y,.004);d=normalize(d);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJ*5.588,vec2(.06711056,.00583715)))),cs=dot(d,uSun);
 vec3 L=vec3(0);float Tr=1.;
 // свет солнца внутри облака: три порядка рассеяния из одной толщины
 float p0=mix(hg(cs,.78),hg(cs,-.15),.45),p1=mix(hg(cs,.42),1.,.5),p2=1.;
 vec3 S=vec3(uSun.x,max(uSun.y,.13),uSun.z);S=normalize(S);
 float t0=(uK0.x-uO.y)/d.y,t1=min((uK0.y-uO.y)/d.y,t0+16000.);float far=46000.;
 vec3 amT=mix(uAmbT,uZen,.35)*.95+uHor*.15,amB=(uAmbB*.55+uHor*.34)*(1.-uK1.w*.35);vec3 city=vec3(1.,.62,.42)*uNight*uNight*.017;
 float lo=smoothstep(.42,.08,uSun.y)*(1.-uNight);vec3 sc=uSunC*mix(vec3(1),vec3(1.12,.86,.66),lo)*mix(vec3(1),vec3(.27,.34,.5),uNight);amT*=1.-.45*uNight;amB*=1.-.35*uNight;amB*=mix(vec3(1),vec3(.52,.5,.66),lo);amT*=mix(vec3(1),vec3(.62,.6,.78),lo);
 float tm=0.,tw=0.;
 if(t0<far){float ds=(t1-t0)/float(uNs),t=t0+ds*j;int miss=0;
  for(int i=0;i<uNs;i++){if(Tr<.015||t>far)break;vec3 p=uO+d*t;float e=dn(p,true)*smoothstep(far,far*.55,t);
   if(e>1e-5){float h=(p.y-uK0.x)/(uK0.y-uK0.x),od=0.,s=0.,a=45.;for(int k=0;k<5;k++){s+=a;od+=dn(p+S*(s-a*.4),k<2)*a;a*=1.85;}
    float pw=1.-.65*exp(-od*3.-e*160.);
    vec3 su=sc*(p0*exp(-od)*.95+p1*exp(-od*.3)*mix(.42,.3,lo)+p2*exp(-od*.09)*mix(.17,.07,lo))*pw*.66;
    vec3 am=mix(amB,amT,clamp(h*.9+.1,0.,1.))*(.45+.55*h)+city*(1.-h)*(1.-h)*exp(-dot(p.xz-uK2.zw,p.xz-uK2.zw)/9e7);
    // пасмурно: рисунок даёт толщина облака над точкой
    if(uK1.x>.1||uK1.w>.1){float up=dn(p+vec3(0,260,0),false)*300.+dn(p+vec3(0,760,0),false)*650.;am*=mix(1.,.5+2.1*exp(-up*.042),max(uK1.x,uK1.w)*.95);}
    su*=1.-uK1.w*.75;float x=exp(-e*ds);L+=Tr*(1.-x)*(su+am*1.05);tm+=t*Tr*(1.-x);tw+=Tr*(1.-x);Tr*=x;}
   t+=ds;}}
 // даль: облака тонут в дымке у горизонта
 if(tw>0.){float k=1.-exp(-tm/tw*(3.1e-5+uFog*.12));L=mix(L,sky(d)*(1.-Tr),k);}
 // дальний край слоя сходит на нет, иначе над горизонтом тёмный пунктир
 {float w=smoothstep(far*.8,far*mix(.3,.08,uK1.x),t0);L*=w;Tr=mix(1.,Tr,w);}
 // перистые: тонкий слой на 8 км
 if(uK1.z>.01){float t=(8200.-uO.y)/d.y;vec2 p=(uO.xz*.6+d.xz*t);if(t<90000.){vec2 a=vec2(p.x*.85+p.y*.53,p.y*.85-p.x*.53);float w=textureLod(uN3,vec3(p/70000.,.7),0.).b,w2=textureLod(uN3,vec3(p/90000.,.13),0.).b;a.y+=(w2-.5)*7000.;float f=textureLod(uN3,vec3(a/vec2(70000.,16000.),.2),0.).b*.42+textureLod(uN3,vec3(a/vec2(31000.,5200.),.6),0.).b*.33+textureLod(uN3,vec3(a/vec2(12000.,1700.),.9),0.).b*.17+textureLod(uN3,vec3(a/vec2(5000.,900.),.33),0.).b*.1;
   float k=smoothstep(.47,.92,f+(w-.5)*1.1)*uK1.z*smoothstep(90000.,35000.,t);vec3 c=uSunC*(.2+.22*hg(cs,.6)*.4)*.8+uAmbT*.35+uHor*.12;c=mix(c,sky(d),1.-exp(-t*1.4e-5));L+=Tr*k*c;Tr*=1.-k;}}
 vec3 E=vec3(0);
 if(uNight>.6){ // Млечный Путь
  vec3 n=normalize(vec3(.62,.38,-.68));float b=dot(d,n);vec3 m=textureLod(uN3,d*.55+.2,0.).rgb,m2=textureLod(uN3,d*1.7,0.).rgb;float k=exp(-b*b*22.)*(.35+m.b)*smoothstep(.25,.75,m2.r*.5+m.r*.5+.1);k*=1.-.75*exp(-pow(b+.05*(m.g-.5),2.)*260.)*smoothstep(.35,.6,m2.b);E+=vec3(.62,.68,.95)*k*.05*(uNight-.6)*2.5*smoothstep(.05,.5,d.y);}
 if(uK2.x>.01){ // полярное сияние: занавеси на высоте 100–300 км
  vec3 A=vec3(0);float T_=uK2.y;for(int i=0;i<48;i++){float h=(float(i)+j)/48.,H=1.+h*h*1.5+h*.35;vec2 p=d.xz*H/(d.y+.16);p.y+=1.1;vec2 w=textureLod(uN3,vec3(p*.055+T_*.0021,T_*.0016),0.).br-.5;vec2 u=p+w.yx*2.6+w*1.5;
    float f=textureLod(uN3,vec3(u*vec2(.05,.13)+3.3,T_*.003),0.).b-.5,g=textureLod(uN3,vec3(u*vec2(.031,.1)+7.7,T_*.0024+.5),0.).b-.5;
    float ray=.12+1.9*smoothstep(.36,.74,textureLod(uN3,vec3(u*vec2(1.3,.4),T_*.011),0.).b*.65+textureLod(uN3,vec3(u*vec2(3.7,1.1),T_*.017),0.).b*.35);
    float v=(exp(-abs(f)*70.)+.6*exp(-abs(g)*85.))*ray*smoothstep(0.,.05,h)*exp(-h*3.4);
    A+=v*mix(mix(vec3(.12,1.,.42),vec3(.16,.75,.75),smoothstep(.1,.35,h)),vec3(.75,.18,.62),smoothstep(.3,.8,h));}
  E+=A*uK2.x*.13*smoothstep(.015,.2,d.y)*smoothstep(1.35,.1,length(d.xz-vec2(-.05,-.85)));}
 L+=E*Tr;O=vec4(sqrt(clamp(L*.125,0.,1.)),1.-Tr);
 // копим по кругам: зерно марша тает, а прошлый купол сдвинут на ветер и камеру
 if(uAc.w>0.){vec3 a=normalize(d+uAc.xyz*d.y);O=mix(O,texture(uPv,a.xz/(1.+a.y)*.49+.5),uAc.w);}}

export const weatherKinds = [
  ['clear', 'Ясно'],
  ['cloud', 'Облачно'],
  ['rain', 'Дождь'],
  ['storm', 'Гроза'],
  ['fog', 'Туман'],
  ['snow', 'Снегопад'],
  ['aurora', 'Сияние'],
];

export const cloudSampleGlsl = `
uniform sampler2D uClA,uClB;uniform vec3 uCa,uCb;uniform vec2 uCx;
vec2 clU(vec3 d){return d.xz/(1.+d.y)*.49+.5;}
// rgb \u2014 \u0441\u0432\u0435\u0442 \u043E\u0431\u043B\u0430\u043A\u043E\u0432 (\u0443\u0436\u0435 \u0443\u043C\u043D\u043E\u0436\u0435\u043D \u043D\u0430 \u043F\u043B\u043E\u0442\u043D\u043E\u0441\u0442\u044C), a \u2014 \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u0431\u0430 \u0437\u0430\u043A\u0440\u044B\u0442\u043E
vec4 clD(vec3 d){d.y=max(d.y,0.);vec4 q=mix(texture(uClA,clU(normalize(d+uCa*d.y))),texture(uClB,clU(normalize(d+uCb*d.y))),uCx.x)*uCx.y;q.rgb*=q.rgb*8.;return q;}
vec3 skyC(vec3 d){vec4 q=clD(d);return sky(d)*(1.-q.a)+q.rgb;}
`;

export const cloudShadowGlsl = `
uniform sampler2D uClS;uniform vec4 uClP;
float cSh(vec3 P){vec2 g=(P.xz-uSun.xz/max(uSun.y,.04)*P.y-uClP.xy)*uClP.z;return 1.-uClP.w*texture(uClS,g+.5).r*smoothstep(.5,.4,max(abs(g.x),abs(g.y)));}
`;

export const cloudNoiseFragment = `in vec2 vU;out vec4 O;uniform float uZ;
uvec3 pc(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p,int f,uint s){p=((p%f)+f)%f;return vec3(pc(uvec3(p)+s*37u))/4294967295.;}
float pn(vec3 p,int f,uint s){p*=float(f);ivec3 i=ivec3(floor(p));vec3 t=fract(p),w=t*t*t*(t*(t*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=h3(i+o,f,s)*2.-1.,q=mix(1.-w,w,vec3(o));r+=dot(normalize(g+1e-4),t-vec3(o))*q.x*q.y*q.z;}return r;}
float wo(vec3 p,int f,uint s){p*=float(f);ivec3 i=ivec3(floor(p));vec3 t=fract(p);float r=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),q=o+h3(i+ivec3(x,y,z),f,s)-t;r=min(r,dot(q,q));}return 1.-sqrt(r);}
void main(){vec3 p=vec3(vU,uZ);float a=0.,m=.5;for(int i=0;i<5;i++){a+=pn(p,4<<i,3u)*m;m*=.5;}a=clamp(a*1.25+.5,0.,1.);
 float w1=wo(p,4,1u),w2=wo(p,8,2u),w3=wo(p,16,5u),w4=wo(p,28,7u),lo=w1*.625+w2*.25+w3*.125,hi=w2*.5+w3*.32+w4*.18;
 float b=pn(p+.31,3,11u)*.5+pn(p,6,12u)*.3+pn(p,12,13u)*.2;O=vec4(clamp((a-(lo-1.))/(2.-lo),0.,1.),hi,clamp(b*1.4+.5,0.,1.),lo);}`;

const cloudDensityGlsl = `uniform highp sampler3D uN3;uniform vec4 uK0,uK1;uniform vec3 uO;
float dn(vec3 p,bool fine){float h=(p.y-uK0.x)/(uK0.y-uK0.x);if(h<=0.||h>=1.)return 0.;
 vec4 w=textureLod(uN3,vec3(p.xz/21000.,.37),0.);float st=uK1.x,c=uK0.z+(w.b-.5)*mix(.62,.35,st),top=mix(.35+.65*smoothstep(.3,.75,w.r+w.b-.4),.8,st);
 float g=smoothstep(0.,mix(.07,.2,st),h)*smoothstep(top,top*mix(.15,.6,st),h);
 float n=textureLod(uN3,p/vec3(4700.,3900.,4700.),0.).r;n=mix(n,n*.45+.4*textureLod(uN3,p/vec3(11000.,9000.,11000.)+.4,0.).r+.12,st*.7);
 float d=clamp((n*g-1.+c)/max(c,.05),0.,1.)*c;if(d<=0.)return 0.;
 if(fine){float e=textureLod(uN3,p/vec3(1150.)+w.rgb*.15,0.).g;e=mix(1.-e,e,clamp(h*4.,0.,1.));d=clamp((d-e*uK1.y)/(1.-e*uK1.y),0.,1.);}
 return d*uK0.w;}
`;

/** трассировка облаков на куполе неба */
export const cloudDomeFragment = `in vec2 vU;out vec4 O;uniform vec4 uK2;uniform float uJ;uniform int uNs;uniform vec4 uAc;uniform sampler2D uPv;
${cloudDensityGlsl}
float hg(float c,float g){return(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){vec2 q=(vU-.5)/.49;float r2=dot(q,q);if(r2>1.06){O=vec4(0);return;}vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);d.y=max(d.y,.004);d=normalize(d);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJ*5.588,vec2(.06711056,.00583715)))),cs=dot(d,uSun);
 vec3 L=vec3(0);float Tr=1.;
 // \u0441\u0432\u0435\u0442 \u0441\u043E\u043B\u043D\u0446\u0430 \u0432\u043D\u0443\u0442\u0440\u0438 \u043E\u0431\u043B\u0430\u043A\u0430: \u0442\u0440\u0438 \u043F\u043E\u0440\u044F\u0434\u043A\u0430 \u0440\u0430\u0441\u0441\u0435\u044F\u043D\u0438\u044F \u0438\u0437 \u043E\u0434\u043D\u043E\u0439 \u0442\u043E\u043B\u0449\u0438\u043D\u044B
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
    // \u043F\u0430\u0441\u043C\u0443\u0440\u043D\u043E: \u0440\u0438\u0441\u0443\u043D\u043E\u043A \u0434\u0430\u0451\u0442 \u0442\u043E\u043B\u0449\u0438\u043D\u0430 \u043E\u0431\u043B\u0430\u043A\u0430 \u043D\u0430\u0434 \u0442\u043E\u0447\u043A\u043E\u0439
    if(uK1.x>.1||uK1.w>.1){float up=dn(p+vec3(0,260,0),false)*300.+dn(p+vec3(0,760,0),false)*650.;am*=mix(1.,.5+2.1*exp(-up*.042),max(uK1.x,uK1.w)*.95);}
    su*=1.-uK1.w*.75;float x=exp(-e*ds);L+=Tr*(1.-x)*(su+am*1.05);tm+=t*Tr*(1.-x);tw+=Tr*(1.-x);Tr*=x;}
   t+=ds;}}
 // \u0434\u0430\u043B\u044C: \u043E\u0431\u043B\u0430\u043A\u0430 \u0442\u043E\u043D\u0443\u0442 \u0432 \u0434\u044B\u043C\u043A\u0435 \u0443 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430
 if(tw>0.){float k=1.-exp(-tm/tw*(3.1e-5+uFog*.12));L=mix(L,sky(d)*(1.-Tr),k);}
 // \u0434\u0430\u043B\u044C\u043D\u0438\u0439 \u043A\u0440\u0430\u0439 \u0441\u043B\u043E\u044F \u0441\u0445\u043E\u0434\u0438\u0442 \u043D\u0430 \u043D\u0435\u0442, \u0438\u043D\u0430\u0447\u0435 \u043D\u0430\u0434 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u043E\u043C \u0442\u0451\u043C\u043D\u044B\u0439 \u043F\u0443\u043D\u043A\u0442\u0438\u0440
 {float w=smoothstep(far*.8,far*mix(.3,.08,uK1.x),t0);L*=w;Tr=mix(1.,Tr,w);}
 // \u043F\u0435\u0440\u0438\u0441\u0442\u044B\u0435: \u0442\u043E\u043D\u043A\u0438\u0439 \u0441\u043B\u043E\u0439 \u043D\u0430 8 \u043A\u043C
 if(uK1.z>.01){float t=(8200.-uO.y)/d.y;vec2 p=(uO.xz*.6+d.xz*t);if(t<90000.){vec2 a=vec2(p.x*.85+p.y*.53,p.y*.85-p.x*.53);float w=textureLod(uN3,vec3(p/70000.,.7),0.).b,w2=textureLod(uN3,vec3(p/90000.,.13),0.).b;a.y+=(w2-.5)*7000.;float f=textureLod(uN3,vec3(a/vec2(70000.,16000.),.2),0.).b*.42+textureLod(uN3,vec3(a/vec2(31000.,5200.),.6),0.).b*.33+textureLod(uN3,vec3(a/vec2(12000.,1700.),.9),0.).b*.17+textureLod(uN3,vec3(a/vec2(5000.,900.),.33),0.).b*.1;
   float k=smoothstep(.47,.92,f+(w-.5)*1.1)*uK1.z*smoothstep(90000.,35000.,t);vec3 c=uSunC*(.2+.22*hg(cs,.6)*.4)*.8+uAmbT*.35+uHor*.12;c=mix(c,sky(d),1.-exp(-t*1.4e-5));L+=Tr*k*c;Tr*=1.-k;}}
 vec3 E=vec3(0);
 if(uNight>.6){ // \u041C\u043B\u0435\u0447\u043D\u044B\u0439 \u041F\u0443\u0442\u044C
  vec3 n=normalize(vec3(.62,.38,-.68));float b=dot(d,n);vec3 m=textureLod(uN3,d*.55+.2,0.).rgb,m2=textureLod(uN3,d*1.7,0.).rgb;float k=exp(-b*b*22.)*(.35+m.b)*smoothstep(.25,.75,m2.r*.5+m.r*.5+.1);k*=1.-.75*exp(-pow(b+.05*(m.g-.5),2.)*260.)*smoothstep(.35,.6,m2.b);E+=vec3(.62,.68,.95)*k*.05*(uNight-.6)*2.5*smoothstep(.05,.5,d.y);}
 if(uK2.x>.01){ // \u043F\u043E\u043B\u044F\u0440\u043D\u043E\u0435 \u0441\u0438\u044F\u043D\u0438\u0435: \u0437\u0430\u043D\u0430\u0432\u0435\u0441\u0438 \u043D\u0430 \u0432\u044B\u0441\u043E\u0442\u0435 100\u2013300 \u043A\u043C
  vec3 A=vec3(0);float T_=uK2.y;for(int i=0;i<48;i++){float h=(float(i)+j)/48.,H=1.+h*h*1.5+h*.35;vec2 p=d.xz*H/(d.y+.16);p.y+=1.1;vec2 w=textureLod(uN3,vec3(p*.055+T_*.0021,T_*.0016),0.).br-.5;vec2 u=p+w.yx*2.6+w*1.5;
    float f=textureLod(uN3,vec3(u*vec2(.05,.13)+3.3,T_*.003),0.).b-.5,g=textureLod(uN3,vec3(u*vec2(.031,.1)+7.7,T_*.0024+.5),0.).b-.5;
    float ray=.12+1.9*smoothstep(.36,.74,textureLod(uN3,vec3(u*vec2(1.3,.4),T_*.011),0.).b*.65+textureLod(uN3,vec3(u*vec2(3.7,1.1),T_*.017),0.).b*.35);
    float v=(exp(-abs(f)*70.)+.6*exp(-abs(g)*85.))*ray*smoothstep(0.,.05,h)*exp(-h*3.4);
    A+=v*mix(mix(vec3(.12,1.,.42),vec3(.16,.75,.75),smoothstep(.1,.35,h)),vec3(.75,.18,.62),smoothstep(.3,.8,h));}
  E+=A*uK2.x*.13*smoothstep(.015,.2,d.y)*smoothstep(1.35,.1,length(d.xz-vec2(-.05,-.85)));}
 L+=E*Tr;O=vec4(sqrt(clamp(L*.125,0.,1.)),1.-Tr);
 // \u043A\u043E\u043F\u0438\u043C \u043F\u043E \u043A\u0440\u0443\u0433\u0430\u043C: \u0437\u0435\u0440\u043D\u043E \u043C\u0430\u0440\u0448\u0430 \u0442\u0430\u0435\u0442, \u0430 \u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u043A\u0443\u043F\u043E\u043B \u0441\u0434\u0432\u0438\u043D\u0443\u0442 \u043D\u0430 \u0432\u0435\u0442\u0435\u0440 \u0438 \u043A\u0430\u043C\u0435\u0440\u0443
 if(uAc.w>0.){vec3 a=normalize(d+uAc.xyz*d.y);O=mix(O,texture(uPv,a.xz/(1.+a.y)*.49+.5),uAc.w);}}`;

export const cloudShadowMapFragment = `in vec2 vU;out vec4 O;uniform vec4 uSp;
${cloudDensityGlsl}
void main(){vec2 g=uSp.xy+(vU-.5)*uSp.z;float s=0.;for(int i=0;i<6;i++){float h=.06+.1*float(i);s+=dn(vec3(g.x,mix(uK0.x,uK0.y,h),g.y),false);}O=vec4(smoothstep(.45,1.,1.-exp(-s*(uK0.y-uK0.x)*.1*.2)));}`;

export const aerialCloudVertex =
  'in vec3 position;uniform mat4 uVP;uniform vec4 uK0;out vec3 vP;void main(){vP=vec3(position.x*40000.,uK0.y-uCam.y,position.z*40000.);gl_Position=uVP*vec4(vP+uCam,1);}';

export const aerialCloudFragment = `in vec3 vP;out vec4 O;uniform int uNs;uniform float uUn,uJt;
${cloudDensityGlsl}
void main(){float t0=length(vP);vec3 d=vP/t0;float ds=min((uK0.y-uK0.x)/max(-d.y,.01),11000.)/float(uNs),Tr=1.,cs=dot(d,uSun),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJt*5.588,vec2(.06711056,.00583715))));bool F=uJt>=0.;if(!F)j=.5+(j-.5)*.3;/* \u0431\u0435\u0437 \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u044F \u043F\u043E \u043A\u0430\u0434\u0440\u0430\u043C \u043A\u0440\u0443\u043F\u0438\u043D\u043A\u0438 \u0438 \u0441\u0442\u0443\u043F\u0435\u043D\u0438 \u0432\u0438\u0434\u043D\u044B: \u043E\u0431\u043B\u0430\u043A\u0430 \u043C\u044F\u0433\u0447\u0435, \u0431\u0435\u0437 \u0440\u0432\u0430\u043D\u044B\u0445 \u043A\u0440\u0430\u0451\u0432 */if(t0>27000.)discard;
 vec3 S=normalize(vec3(uSun.x,max(uSun.y,.2),uSun.z)),L=vec3(0),sc=mix(uSunC,vec3(.96,1.,1.06)*dot(uSunC,vec3(.34)),.85*smoothstep(.1,.4,uSun.y))*mix(1.,.3,uNight),am=(uAmbT*.9+uZen*.4+uHor*.2)*(1.-.6*uNight);
 for(int i=0;i<uNs;i++){vec3 p=uCam+d*(t0+ds*(float(i)+j));p.xz+=uO.xz;float e=dn(p,true)*(F?1.:.5);
  if(e>1e-5){float h=(p.y-uK0.x)/(uK0.y-uK0.x),od=dn(p+S*45.,F)*80.+dn(p+S*150.,F)*170.+dn(p+S*420.,false)*380.+dn(p+S*1100.,false)*500.;
   vec3 c=sc*(.8*exp(-od*.8)+.5*exp(-od*.17)+.12*exp(-od*.04))*(1.-.55*exp(-od*2.5-e*140.))*(.85+.5*max(cs,0.))+am*(.2+1.1*h);float x=exp(-e*ds);L+=Tr*(1.-x)*c;Tr*=x;if(Tr<.02)break;}}
 float a=1.-Tr;if(a<.004)discard;L=fog(L*mix(.74,.45,uNight)/a,uCam+vP);O=vec4(L,a*uUn*smoothstep(27000.,15000.,t0));}`;

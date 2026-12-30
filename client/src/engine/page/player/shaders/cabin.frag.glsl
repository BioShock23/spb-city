// освещение салона и его приборов
in vec3 vL,vR,vN;in vec4 vK;in vec2 vT;flat in vec3 vS;out vec4 O;uniform mat4 uK[10];uniform sampler2D uAt;uniform vec4 uDl;uniform vec4 uRv[3];
#define ss smoothstep
// сколько света идёт из салона наружу по лучу: стёкла пропускают, крыша и стойки нет
float win(vec3 p,vec3 d){d+=vec3(1e-4);float tr=d.y>0.?(1.33-p.y)/d.y:9.,ts=((d.x>0.?.7:-.7)-p.x)/d.x,f=p.z+.67-(p.y-.92)*1.2,fd=d.z-d.y*1.2,tf=fd<0.?-f/fd:9.,b=1.42-(p.y-.92)*.7-p.z,bd=d.z+d.y*.7,tb=bd>0.?b/bd:9.,t=min(min(tr,ts),min(tf,tb));vec3 q=p+d*t;
 if(t==tr)return 0.;float a=ss(.925,.965,q.y)*ss(1.33,1.29,q.y);if(t==ts)return a*ss(.05,.09,q.z+.67-(q.y-.92)*1.2)*(1.-ss(.36,.38,q.z)*ss(.46,.44,q.z))*ss(1.04,1.0,q.z);return a*ss(.65,.61,abs(q.x)+(q.y-.92)*.24);}
vec3 skyR(vec3 r){return mix((mix(uAmbB,uHr2,.4))*.55,sky(vec3(r.x,abs(r.y),r.z)),ss(-.02,.3,r.y));}
float bld(vec2 g){vec2 u=(g-uCtO.xy)/uCtO.z;if(max(abs(u.x-.5),abs(u.y-.5))>.49)return 0.;vec4 k=textureLod(uCt,u,0.)*64.;return k.r>max(4.5,k.g*.62)?max(k.g*1.5,k.r*1.35):0.;}
// что видно в зеркале: небо, линия домов с карты города, дорога и машины сзади
vec3 rear(vec3 p,vec3 r,float am){vec3 d=mat3(uK[0])*r,P=vR+uCam,c;float zt=uDl.w;
 if(am>.5){float t=(1.3-p.z)/max(r.z,.05);vec3 q=p+r*t;float w=ss(0.,.012,.6-(q.y-.93)*.3-abs(q.x))*ss(.95,.965,q.y)*ss(1.3,1.285,q.y);if(w<.01)return(mix(uAmbB,uAmbT,.3)*.05+uNight*vec3(.004,.006,.005))*(q.y>1.29?1.6:q.y<.95&&abs(q.x)<.55?.9:.5);}
 bool up=d.y>-.002;float T=up?1e4:(P.y-zt)/-d.y;vec3 day=uAmbT*.5+uSunC*max(uSun.y,0.)*.5;
 if(up)c=sky(d);else{c=vec3(.085,.085,.09)*mix(1.,.55,uWet)*(day+uNight*vec3(1.,.6,.3)*.5);c=mix(c,vec3(.6)*(day+.02),uWinter*.5);if(uWet>.05)c+=skyR(vec3(d.x,-d.y,d.z))*uWet*.35;}
 float s=9.,s0=5.,H=0.;vec2 sd=normalize(vec2(d.z,-d.x));bool hw=false;for(int i=0;i<17&&s<T;i++){H=bld(P.xz+d.xz*s);if(H>0.){hw=true;break;}s0=s;s*=1.27;}
 if(hw){for(int i=0;i<4;i++){float e=(s+s0)*.5,h=bld(P.xz+d.xz*e);if(h>0.){s=e;H=h;}else s0=e;}if(H>P.y+d.y*s&&s<T){vec2 g=P.xz+d.xz*s;float y=P.y+d.y*s,al=g.x*.8+g.y*.6,b=floor(al/34.);vec2 f=vec2(al/2.9,y/3.4);vec3 w=mix(vec3(.6,.45,.24),mix(vec3(.62,.58,.5),vec3(.42,.5,.42),h1(b*3.7)),h1(b*1.3));float k=ss(230.,60.,s),wn=step(.3,fract(f.x))*step(.72,1.-abs(fract(f.x)-.65)*.8)*step(.3,fract(f.y))*step(fract(f.y),.86)*k+(1.-k)*.35;c=w*mix(.8,1.12,h1(b*5.1+2.))*day*(.5+.3*ss(-1.,1.,dot(sd,uSun.xz)))*(y<4.2?.62:abs(y-4.6)<.4?1.25:1.)*(1.-.7*wn);c+=wn*uNight*vec3(1.,.65,.3)*mix(.2,step(.68,h2(floor(f))),k)*.7;if(y<4.)c+=uNight*vec3(1.,.7,.4)*.35;c=mix(c,skyR(vec3(d.x,.05,d.z)),1.-exp(-s*.0016));T=s;}}
 for(int i=0;i<3;i++){vec4 v=uRv[i];if(v.w<.5)continue;float t=(v.y-p.z)/max(r.z,.05);if(t<0.||t>T+4.)continue;vec3 q=p+r*t;float x=(q.x-v.x)/v.w,y=q.y/(v.w>1.1?2.2:1.);float b=ss(.98,.9,abs(x)+max(y-.95,0.)*.45)*step(.16,y)*ss(1.46,1.42,y);if(b>0.){float g_=fract(v.z*8.2);vec3 k=mix(vec3(g_*g_),.5+.5*cos(v.z*51.+vec3(0,2,4)),step(.6,fract(v.z*131.))*.6);c=mix(c,y>.95&&abs(x)<.74&&y<1.38?vec3(.03)+skyR(vec3(0,.4,0))*.18:k*k*.5*day,b);float l=ss(.16,.05,length(vec2(abs(x)-.68,(y-.66)*1.1)));c+=vec3(1.,.9,.7)*l*mix(.35,7.,uNight);if(uNight>.1)c+=vec3(1.,.85,.6)*uNight*.5*exp(-9.*length(vec2(abs(x)-.68,y-.66)));}}
 return c*.86;}
void main(){int m=int(vK.w+.5);vec3 N=normalize(vN),V=-normalize(vR),P=vR+uCam,c=vK.rgb;if(dot(N,V)<0.)N=-N;mat3 K=mat3(uK[0]);vec3 n=N*K,r=reflect(-V,N),rl=r*K;float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
 if(m==8||m==9){/* чуть выпуклые: плоское показало бы полоску в три градуса */rl.xy+=(vT-.5)*(m==8?vec2(.3,.2):vec2(.3,.26));if(m==9)rl.y+=.03;O=vec4(rear(vL,normalize(rl),m==8?1.:0.),1);return;}
 bool ext=m==4||m==5||m==3&&vL.z<-.66||m==0&&abs(vL.x)>.74;float dn=max(dot(N,uSun),0.),S=0.;
 if(dn>0.){S=ext?1.:win(vL,vS);if(S>.01)S*=shadow(P,N);}
 vec3 am=mix(uAmbB,uAmbT,N.y*.5+.5),l=vec3(0),gl=vec3(0);
 if(uNight>.01){vec2 w=(P.xz-uLampO.xy)/uLampO.z;if(max(abs(w.x-.5),abs(w.y-.5))<.5){l=texture(uLamp,w).rgb;float x=max(l.r,max(l.g,l.b));l*=vec3(3.2,2.8,2.3)*(x*x*3./((x*x+.1)*(1.+x*1.5)))*(N.y*.4+.6);}l+=vec3(1.,.62,.3)*.05;l*=uNight;}
 if(ext){float k=1.;if(m==4){float w=uWet*.25;if(w>.02){vec2 u=vL.xz*90.;N=normalize(N+vec3(n2(u)-.5,0.,n2(u+7.)-.5)*w);r=reflect(-V,N);}k=ss(-.3,.4,r.y);}
  vec3 q=c*(am+uSunC*dn*S+l*.55);float F=m==4?.045+.6*fr:m==3?.75:.03+.3*fr;q=mix(q,skyR(r)*(m==3?vec3(.85):vec3(1)),F)+l*F*.4+uSunC*S*(m==5?.0:pow(max(dot(r,uSun),0.),m==3?90.:500.)*(m==3?1.5:9.));O=vec4(q,1);return;}
 // внутри: светлее у окон, темнее в ногах
 float hi=ss(.5,1.02,vL.y),oc=mix(.16,.62,hi)*(n.y*.3+.7);if(vL.z<-.3&&n.y>.3)oc*=1.3;if(m==2)oc=.5;am=mix(am,vec3(dot(am,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),.45);
 if(uDl.x>.01){vec3 a=vec3(-.36,.87,-.33)-vL;float d=dot(a,a);gl=vec3(.32,.85,.62)*uDl.x*.0045/(.012+d)*(.4+.6*max(dot(normalize(a),n),0.));}
 float sp=.03,ro=0.;
 if(m==0){float g=n2(vL.xz*420.+vL.y*380.);c*=.82+.36*g;sp=.035;}
 else if(m==1){float g=n2(vT*vec2(260.,260.));c*=.85+.3*g;float a=abs(fract(vT.x*7.)-.5);if(vK.r+vK.g>.0&&vT.y<2.)c*=mix(.45,1.,ss(.0,.07,a));sp=.05;}
 else if(m==2){float g=n2(vL.xz*260.+vL.y*200.);c*=.93+.14*g*ss(1.2,.3,length(vR));sp=0.;}
 vec3 e=vec3(0);if(m==6){vec4 t=texture(uAt,vT);c=t.rgb*t.rgb;e=c*vec3(.5,1.,.74)*uDl.x*t.a*1.7;sp=.02;}
 else if(m==7){e=c*(.12+uDl.x*1.6);}else if(m==10){int b=int(vK.r*8.+.5),f=int(uDl.y+.5);bool on=(f&b)!=0;c=b==4||b==8?vec3(.5,.02,.01):vec3(.03,.4,.08);e=on?c*3.:c*.03;c*=.3;}
 vec3 q=c*(am*oc+uSunC*dn*S+l*(.12+.3*hi)+gl)+e;
 float F=m==3?.6:sp+(sp>0.?.35:0.)*fr;if(F>(uFast>.5?.075:.012)){float w=win(vL,rl);q=mix(q,skyR(r)*(m==3?.9:.75)*w+am*.05*(1.-w)+l*.15*w+gl*1.5,F);if(m!=6)q+=uSunC*S*pow(max(dot(r,uSun),0.),m==3?120.:18.)*(m==3?2.5:m==1?.12:.06);}
 O=vec4(q,1);}

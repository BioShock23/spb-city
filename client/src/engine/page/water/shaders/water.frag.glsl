// вода: отражения, рябь, лёд, следы
in vec3 vP;in vec4 vW;out vec4 O;uniform sampler2D uRefl,uReB,uRip,uShr,uWk;uniform vec2 uRes;uniform vec4 uShO,uWkO,uPn[4],uPw;uniform mat4 uMVP;uniform float uPx;
#include <waves>
// отражение: r — куда ушёл луч, b — насколько размыто. Зеркало (uSt.w>0) или панорама, снятая из-под воды на четыре стороны
vec3 refl(vec3 r,float b,vec3 sk){vec2 u;float w=1.;
 if(uSt.w>.5){vec4 q=uMVP*vec4(r,0.);u=q.xy/max(q.w,.001)*.5+.5;vec2 e=abs(u-.5);w=1.-smoothstep(.485,.5,e.x);u=clamp(u,.003,.997);}
 else{int f=abs(r.x)>abs(r.z)?(r.x>0.?1:3):(r.z<0.?0:2);vec4 n=uPn[f];if(uPw[f]<=0.)return sk;vec3 d=normalize(r)*150.+vec3(uCam.x,2.*uWl-uCam.y,uCam.z)-n.xyz;vec2 F=f==0?vec2(0,-1):f==1?vec2(1,0):f==2?vec2(0,1):vec2(-1,0),R=vec2(-F.y,F.x);float z=max(dot(d.xz,F),1.);float x=clamp(dot(d.xz,R)/z,-.996,.996),y=(d.y/z+.015)/(n.w+.015);w=uPw[f]*(1.-smoothstep(.8,1.,y));u=vec2((float(f)+x*.5+.5)*.25,clamp(y,.004,.996));}
 vec3 c=mix(texture(uRefl,u).rgb,texture(uReB,u).rgb,b);return mix(sk,min(c,vec3(14.)),w);}
vec2 rip(vec2 u){return texture(uRip,u).rg*2.-1.;}
// круги от капель
vec2 ring(vec2 p,float t,float s){p*=s;vec2 i=floor(p),f=fract(p)-.5;float h=h2(i),a=fract(t*1.3+h*7.),k=h2(i+floor(t*1.3+h*7.)*3.7);f-=(vec2(k,fract(k*37.))-.5)*.5;float d=length(f),w=d-a*.42;return f/(d+.01)*sin(w*44.)*exp(-w*w*420.)*(1.-a)*step(k,.8);}
// ледяное поле: x — край между льдинами, y — номер льдины
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.,id=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),o=vec2(h2(n+g),h2(n+g+41.3))*.8+.1,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h2(n+g+7.7);}else b=min(b,d);}return vec2(sqrt(b)-sqrt(a),id);}
void main(){vec3 V=uCam-vP;float d=length(V);V/=d;vec2 p=vec2(vP.x,-vP.z);float t=uTime,fl=uSt.y;vec4 S=seaT(p);float op=max(S.r,fl*.45),am=seaA(S.r);vec2 F=(S.gb*2.-1.);float fv=length(F);
 if(fl>0.)F=mix(F,vec2(.95,.2),fl*(1.-S.r));
 // берег, стены, быки
 float sh=0.,wa=0.,br=0.;{vec2 q=(p-uShO.xy)*uShO.z+.5;float e=1.-smoothstep(.44,.5,max(abs(q.x-.5),abs(q.y-.5)));if(e>0.&&uShO.w>0.){vec4 s=texture(uShr,q);sh=s.r*e;wa=s.g*e*fl;br=s.b*e;if(wa>.3){vec2 g=vec2(texture(uShr,q+vec2(uShO.w,0)).g-texture(uShr,q-vec2(uShO.w,0)).g,texture(uShr,q+vec2(0,uShO.w)).g-texture(uShr,q-vec2(0,uShO.w)).g);float l=length(g);if(l>.02){g/=l;F-=g*dot(F,g)*smoothstep(.3,.8,wa);}}}}
 float fp=d*uPx/max(abs(V.y),.06); // сколько метров воды в точке экрана вдоль взгляда
 vec3 w=waveD(p,t,am,fp);
 // рябь двух размеров сносит течением; порывы ветра ложатся пятнами
 vec4 gt=texture(uRip,p.yx*vec2(1,-1)/97.-vec2(t*.011,t*.004));float gu=gt.b;if(uMq>.5)gu=gu*.4+texture(uRip,p/310.+vec2(t*.004,0)).b*.6;gu=smoothstep(.3,.72,gu);float ra=(.35+.65*gu)*(.5+.5*op)*(.55+.45*min(uSt.x,2.));if(uWinter>.5)ra*=.5;
 float f0=fract(t*.16),f1=fract(t*.16+.5),k=abs(1.-2.*f0);vec2 fo=F*(1.1+fl*1.6)/.16;
 vec2 r1=mix(rip((p-fo*(f0-.5))/13.),rip((p-fo*(f1-.5))/13.+.37),k),r2=rip(p.yx*vec2(1,-1)/4.3+vec2(t*.13,t*.05)),r3=(gt.gr*2.-1.)*vec2(-1,1);if(uMq>.5)r3=rip(p/41.-vec2(t*.021,t*.009));
 vec2 g=w.yz+(r1*.24+r2.yx*vec2(-1,1)*.22+r3*.13)*ra;float dr=0.;
 if(uWet>.03&&d<45.){float q=uWet*(1.-smoothstep(20.,45.,d));g+=(ring(p,t,2.1)+ring(p+3.3,t+.37,3.4)+ring(p.yx+8.1,t+.71,1.3))*.55*q;}
 float fo_=0.;if(uWkO.w>0.){vec2 q=(p-uWkO.xy)*uWkO.z+.5;if(max(abs(q.x-.5),abs(q.y-.5))<.495){vec4 s=textureLod(uWk,q,0.);if(s.r+s.g+s.b+s.a>.004){vec4 a=textureLod(uWk,q+vec2(uWkO.w,0),0.),b=textureLod(uWk,q+vec2(0,uWkO.w),0.);float e=1./(uWkO.w/uWkO.z);g+=vec2(a.g-a.b-s.g+s.b,b.g-b.b-s.g+s.b)*e;fo_=s.r;g*=1.-.55*min(s.a,1.)*smoothstep(.0,.3,s.r);}}}
 // что мельче точки экрана, уходит в шероховатость
 float s2=.0009+ra*ra*(.0055*smoothstep(.1,2.2,fp)+.0035*smoothstep(.03,.7,fp))+am*am*.02*smoothstep(1.,9.,fp);
 vec3 N=normalize(vec3(-g.x,1.,g.y)),N0=vec3(0,1,0);float nv=dot(N,V);if(nv<.02)N=normalize(N+V*(.02-nv)),nv=.02;float sg=sqrt(s2);
 float Fr=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
 // луч отклоняем слабее, если берег близко: отражение дома у самой стенки не разлетается
 float Dp=mix(9.,240.,op*op),kd=Dp/(d+Dp);vec3 r0=reflect(-V,N0),r=normalize(mix(r0,reflect(-V,N),mix(.35,1.,kd)*min(1.,kd*2.2+.1)));r.y=.5*(r.y+sqrt(r.y*r.y+mix(.0012,.004,op)+s2*.6))+.002;
 vec3 sk=skyC(normalize(r+vec3(0,sg*1.3,0))),rf=refl(r,clamp(sg*9.+fp*.12-.1,0.,1.)*mix(.5,1.,kd),sk);
 // толща: свинец с зеленью, в наводнение муть; гребень на просвет
 vec3 deep=mix(vec3(.014,.022,.022),vec3(.022,.031,.027),gu);deep=mix(deep,vec3(.07,.058,.04),fl);float Sh=dot(uSunC,vec3(1))>.05?shadow(vP,N0):1.;
 float cr=clamp(w.x/max(am*.2,.02),-1.,1.6);vec3 lt=uAmbT*1.1+uSunC*(.12+max(uSun.y,0.))*Sh*.9;vec3 c=deep*lt*(1.+.35*cr);c+=vec3(.01,.018,.014)*(1.-fl*.3)*uSunC*Sh*max(cr,0.)*am*(.35+pow(max(dot(-V.xz,normalize(uSun.xz+1e-4)),0.),2.)*1.2);
 vec3 LM=lamps(vP,N0);c+=LM*deep*.55;c=mix(c,rf,Fr);
 // солнечная дорожка: по наклонам, которые отразили бы солнце прямо в глаз
 if(uSun.y>0.){vec3 H=normalize(V+uSun);vec2 e=vec2(-H.x,-H.z)/H.y-vec2(g.x,-g.y);float q=s2+.0012,E=dot(e,e)/(2.*q);if(E<34.){float D=(exp(-E)+exp(-E*.17)*.05*smoothstep(.01,.2,fp))/(6.283*q),gl=log2(max(fp,.25)*9.),g0=floor(gl);float k0=smoothstep(.6,1.,gl-g0);g0=exp2(g0);
  vec2 a1=vec2(t*.31,-t*.17),a2=vec2(-t*.13,t*.23);float n0=textureLod(uRip,p/g0+a1,1.).b*.55+textureLod(uRip,p.yx/g0/1.63+a2,1.).b*.45;if(k0>0.&&uMq>.5)n0=mix(n0,textureLod(uRip,p/g0*.5+a1,1.).b*.55+textureLod(uRip,p.yx/g0/3.26+a2,1.).b*.45,k0);
  float sp=mix(1.,.1+smoothstep(.56,.8,n0)*(5.5+7.*smoothstep(1.,9.,E)),smoothstep(.0,.16,fp)),fs=.02+.98*pow(1.-max(dot(V,H),0.),5.);c+=uSunC*Sh*min(D*fs/(4.*H.y*H.y*H.y*H.y*max(V.y,.12)),12.)*sp*(uNight>.5?1.1:.5);}}
 // пена: у гранита, за быками, на гребнях, за судами
 float I=0.;
 float ds=(1.-sh)*16.,sw=.5+.5*sin(t*1.1+p.x*.35+p.y*.27)*sin(t*.7-p.x*.13+p.y*.2);
 I=max(I,smoothstep(1.+1.3*sw*min(am,1.5),.0,ds)*(.3+.35*min(am,1.5))*step(.01,sh));I=max(I,br*(.95+.25*sin(t*1.7+p.x*.4)));
 if(fl>0.){float dw=(1.-wa)*16.;I=max(I,step(.01,wa)*(smoothstep(1.4+3.2*sw,0.,dw)*1.05+smoothstep(9.,1.,dw)*.42)*fl);I=max(I,fl*.42*smoothstep(.42,.7,texture(uRip,(p-F*t*.7)/vec2(37.,23.)).b));}
 I=max(I,smoothstep(.62,1.35,w.x/max(am*.2,.02))*clamp((am-.8)*.75,0.,1.)*(.35+.65*gu));I=max(I,fo_);
 if(uSt.z<.5)I*=.85;float fm=0.,pt=0.;if(I>.015){float l=log2(max(fp*.3,d*uPx)*84.);pt=textureLod(uRip,(p-fo*(f0-.5)*.5)/6.1,l).a*(1.-k)+textureLod(uRip,(p-fo*(f1-.5)*.5)/6.1+.5,l).a*k;pt=(pt*.7+textureLod(uRip,p/2.1+vec2(t*.05,0),l+1.5).a*.3)*1.45;fm=smoothstep(1.-I,1.22-I*.6,pt+.12)*smoothstep(0.,.12,I);}
 vec3 fa=mix(vec3(.62,.66,.66),vec3(.46,.42,.35),fl)*(.55+.45*pt);
 if(uAut>.01&&d<48.&&uWinter<.5){vec2 q=p-vec2(.16,.06)*t+sin(p.yx*.35+t*.2)*.25;for(int i=0;i<2;i++){vec2 u=q*(i==0?2.3:3.4)+float(i)*17.3,n=floor(u),z=fract(u)-.5;float h=h2(n),de=uAut*(.03+.6*smoothstep(.72,.97,sh)+.34*smoothstep(.62,.8,gt.b));if(h>de)continue;float a=h2(n+5.3)*6.28+t*.12*(h2(n+9.1)-.5);z-=(vec2(h2(n+1.7),h2(n+2.9))-.5)*.5;z=mat2(cos(a),sin(a),-sin(a),cos(a))*z;float e=length(z*vec2(1.,1.9))-.2-.05*cos(atan(z.y,z.x)*5.),A=smoothstep(.05+fp*2.,-.02,e)*(1.-smoothstep(30.,48.,d));if(A<.01)continue;float w_=h2(n+3.3);vec3 lf=w_<.45?vec3(.62,.36,.04):w_<.8?vec3(.55,.17,.03):vec3(.3,.16,.06);lf*=.7+.5*smoothstep(.03,.0,abs(z.y));c=mix(c,litS(lf,normalize(vec3(-g.x*.3,1.,g.y*.3)),1.,Sh,LM),A);}}
 // лёд: льдины с трещинами, забереги у гранита, полыньи по течению
 if(uWinter>0.){float ed=iceE(p,S.r,sh);vec2 jg=(vec2(n2(p*.9),n2(p*.9+31.))-.5);vec2 v=vor(p*vec2(.075,.095)+jg*.12),v2=vor(p*.42+jg*.3+3.1);float gp=mix(.3,.022,ed),ic=smoothstep(gp,gp+.05+fp*.03,v.x)*step(v.y,.35+ed*.9);float s_=smoothstep(.1,.16,v2.x)*step(v2.y,.55)*(1.-ic);// шуга
  float sn=texture(uRip,p/29.).b*.5+texture(uRip,p/7.3).b*.5,bl=smoothstep(.3,.56,sn+v.y*.16-.05);vec3 al=mix(vec3(.34,.44,.49),vec3(.76,.81,.88),bl)*(.8+.26*v.y);float rd=smoothstep(gp+.02,gp+.06,v.x)*(1.-smoothstep(gp+.07,gp+.16,v.x));al=mix(al,vec3(.86,.9,.95),rd*.6);float cz=abs(texture(uRip,p/57.+.6).b-.5);al=mix(al,vec3(.2,.29,.34),(1.-smoothstep(.0,.006+fp*.004,cz))*.6);
  vec2 ig=r1*.14+(jg*.5+r2*.3)*rd;vec3 In=normalize(vec3(-ig.x,1.,ig.y));vec3 q=litS(al,In,1.,Sh,LM);q=mix(q,rf,(1.-bl)*(.04+.4*pow(1.-max(V.y,0.),5.)));c=mix(c,q,max(ic,s_*.75)*uWinter);fm*=1.-ic;}
 if(fm>.003)c=mix(c,litS(fa,normalize(vec3(-g.x*.6,1.,g.y*.6)),1.,Sh,LM),min(fm,.93));
 /* отблеск салюта (night) */if(uFwC.x+uFwC.y+uFwC.z>.004){vec3 nq=normalize(vec3(-g.x*1.4,1.,g.y*1.4)),w=reflect(-V,nq),q=normalize(uFwP-vP);w.y=abs(w.y);float k=max(dot(normalize(w*vec3(1,.4,1)),normalize(q*vec3(1,.4,1))),0.);k*=k;k*=k;k*=k;float m=k*k;m*=m;c+=uFwC*(m*.8*(.27+.7*pow(1.-max(dot(nq,V),0.),5.))+k*.025+.012*uWinter);}
 O=vec4(fog(c,vP),1);}

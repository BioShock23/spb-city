#include "./vertex-shadow.glsl"

in vec4 vA,vE,vK;in vec3 vP,vN;flat in int vM;out vec4 O;uniform sampler2D uRas;uniform mat4 modelMatrix;
float n2t(vec2 p){return nz(p).b;}float fbt(vec2 p){return nz(p).r;}
#define n2 n2t
#define fbm fbt
vec2 dX_,dY_;
#include <pavingFunctions>
/* зерно асфальта под ногами: слабая карта короткой землёй рисует и ближнюю */float gr3(vec2 z,float px){if(px>.06)return 1.;vec4 t=mtg(3.,z*.5,dX_*.5,dY_*.5);return mix(1.,1.18*(.42+1.35*t.w)*(.5+.5*t.z),smoothstep(.06,.02,px));}
/* полный асфальт рядом темнее на четверть: без этого по границе клетки шёл светлый шаг */float as3(float px){return mix(1.,.72,smoothstep(.9,.15,px));}
/* Дворцовая рядом — те же камни, розовые и серые, то же зерно и пятна, что у полной (palW в ground.js): иначе посреди площади стоит шов */
vec3 pal3(vec2 w,float px,inout float k){vec3 c=palace(w,px);k=1.;c*=1.-.35*smoothstep(.35,.7,nz(w*.5).b*nz((w+40.)*.09).b*1.7);if(px>.07)return c;vec2 q=mat2(.809,.588,-.588,.809)*w*vec2(5.2,7.6);q.x+=.5*mod(floor(q.y),2.);q=floor(q);
 float fd=smoothstep(.07,.018,px),r=h2(q+3.),b=smoothstep(.2,.27,c.r);c*=mix(1.,.72+.56*r,fd*(1.-b));c=mix(c,c*vec3(1.25,.95,.86),step(.85,r)*fd*.7);vec4 g=mtg(2.,(w+q*.37)/1.5,dX_/1.5,dY_/1.5);return c*mix(.8,(.5+g.w)*(.6+.4*g.z),smoothstep(.07,.05,px));}
float sn3(vec2 z){return .8*smoothstep(.34,.56,nz((z+20.)*.35).r);}
void main(){vec3 c=vK.rgb;vec2 z=vP.xz;int m=vM&63;float ny=vN.y;dX_=dFdx(z);dY_=dFdy(z);float px=max(length(dX_),length(dY_));px=min(px,1.6*sqrt(length(dX_)*length(dY_)));
 if(m==1||m==12){vec2 r_=z-modelMatrix[3].xz;vec3 t=texture(uRas,vec2(r_.x/500.,1.+r_.y/500.)).rgb;vec4 b=nz(z*.09),b2=nz(z*.017+4.);float n=(nz(z*3.3).b-.5)*.17;vec3 w=smoothstep(.32,.68,t+n*vec3(1,0,1)*step(.02,t)*step(t,vec3(.98)));w.g=smoothstep(.44,.56,t.g);w.r=min(w.r,1.-w.g);float g=w.r,a=w.g,s=w.b,tt=g+a+s;
  vec3 ps=vec3(.2,.192,.184)*.93*(.8+.4*b.r);float k_=1.,rr=length(z);if(px<1.2&&t.g<.9){if(px<.5&&rr>160.)ps=slab(z,px);if(rr<175.)ps=mix(ps,pal3(m==12&&uCam.y>.5?mix(z,uCam.xz,.15/uCam.y)/* эта земля на 15 см ниже подробной: камни ставим туда, где они лежат у соседней */:z,px,k_),smoothstep(175.,160.,rr));}if(px<.12&&rr>160.){float f=nz(z*2.3).b;k_=mix(1.,.62+.76*f,smoothstep(.12,.04,px)*(1.-.7*smoothstep(.05,.02,px)));}
  if(a>.01)k_*=mix(1.,gr3(z,px)*as3(px),a);
  c=mix(ps,vec3(.115,.113,.112),smoothstep(.45,.6,b2.r)*smoothstep(1000.,1250.,length(z-vec2(300.,150.))));
  if(tt>.01){vec3 G=mix(vec3(.05,.076,.021),vec3(.092,.112,.036),b.r);G=mix(G,vec3(.125,.115,.05),.25*b.b)*.97;G=mix(G,vec3(.72,.77,.86)*.95,uWinter);c=mix(c,(vec3(.24,.19,.13)*.95*s+vec3(.112,.112,.111)*(.7+.6*b.r)*a+G*g)/tt,smoothstep(0.,.55,tt));}
  if(uWinter>0.){vec3 w_=vec3(.62,.665,.745)*(.76+.4*b.r);float q=smoothstep(.3,.12,px),s_=nz((z+20.)*.35).r;/* рядом — снег полной земли: светлее и мельче пятнами */if(q>0.)w_=mix(w_,vec3(.79,.84,.92)*(.8+.32*nz(z*.5).r),q);c=mix(c*k_,w_*mix(k_,1.,q),uWinter*mix(mix(.88,.7+.3*smoothstep(.3,.55,s_),q),.8*smoothstep(.34,.56,s_),a)/* на асфальте снег пятнами, как вблизи */);}else c*=k_;if(px<.12)c=mix(c,vec3(.25,.243,.232)*k_,smoothstep(.16,.05,abs(t.g-.47))*smoothstep(.12,.05,px)*(1.-.6*uWinter));c*=1.-.22*uWet;
  vec3 P=vP,N=vec3(0,1,0),L=lamps(P,N);c=litS(c,N,1.,shF(P,N)*cSh(P),L);
#ifdef PHL
  /* дождь: небо в мокрой мостовой, рядом с полным шейдером (wet) */if(uWet>.01){vec3 V=normalize(uCam-P);float pu=smoothstep(.5,.6,nz(z*.13).r);c=mix(c,env(vec3(-V.x,max(V.y,.02),-V.z)),clamp((.02+.98*pow(1.-max(V.y,0.),5.))*mix(.62,1.,pu)+.1*pu,0.,1.)*(1.-g)*uWet);}
#endif
  O=vec4(fog(c,P),1);return;}
 if(m==3||m==4){vec4 b=nz(z*.22),b2=nz(z*.04+4.);
  if(m==3){float nw=step(vK.a,.97),rs=smoothstep(.49,.68,b2.b*.55+b.r*.35+.12-nw*.35);c*=.77*(.55+.75*b.r)*.92;c=mix(c,mix(vec3(.2,.075,.03),vec3(.1,.05,.032),b.g)*.95,rs*.85);c=mix(c,vec3(.86,.9,.98)*(.9+.15*b.r),uWinter*smoothstep(.25,.5,ny+(b.r-.5)*.3));}
  else{c*=.42*(.5+.75*b.r)*1.13;c=mix(c,c*vec3(1.9,1.8,1.65)+.012,smoothstep(.52,.6,b2.r+(b.g-.5)*.25)*.6);c*=1.-.45*smoothstep(.56,.62,b2.g+(b.r-.5)*.3);c=mix(c,vec3(.86,.9,.98)*(.8+.3*b.r),uWinter*.95);}}
 else if(m==0){bool sl=vK.r>.13;c=sl?vec3(.19,.182,.175):vec3(.112,.112,.111)*(.7+.6*nz(z*.09).r);if(px<.12)c*=mix(1.,.62+.76*nz(z*2.3).b,smoothstep(.12,.04,px)*(1.-.7*smoothstep(.05,.02,px)));
  if(ny>.7){/* свет по точкам: у проезжей треугольники длиннее фонарного пятна */if(!sl)c*=gr3(z,px)*as3(px);if(uWinter>0.)c=mix(c,vec3(.55,.58,.66)*(.8+.4*nz(z*1.7).b),uWinter*(sl?.88:sn3(z)));c*=1.-.22*uWet;vec3 P=vP,N=vec3(0,1,0);O=vec4(fog(litS(c,N,1.,shF(P,N)*cSh(P),lamps(P,N)),P),1);return;}}
 else if(m==8){c=mix(vec3(.07,.088,.03),vec3(.085,.066,.043)*.95,smoothstep(-.75,-1.25,vP.y));c=mix(c,vec3(.7,.75,.84),uWinter*.6);}
 else if(uWinter>0.&&(m==9||m==14||m==15||m==2))c=mix(c,vec3(.83,.87,.95),uWinter*smoothstep(.55,.8,ny));
 /* 64 — крышка вместо крыши: она ниже настоящей и лежала бы в её тени */float S=vA.w+vE.w>0.?(vM>63?1.:shF(vP,vN)):0.;O=vec4(c*(uSunC*(vA.w*S)+vA.rgb)+uSunC*(vE.w*S)+vE.rgb,1);}

// освещение инстансов
#include "../common/building-palette.glsl"

in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in float vS;out vec4 O;
void main(){
#include "../common/clip-discard.glsl"

#ifdef DEPTH
 O=vec4(1);
#else
 // свет, небо в отражении и дымка вставлены в код по одному разу: каждая копия — лишние доли секунды сборки шейдера. Ветки только готовят слагаемые: (свет·qk + ad) + небо·ew
 vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb,ad=vec3(0),ew=vec3(0);float ao=1.,qk=1.,ro=0.;bool lt=true,un=true;
#if !defined(TREE)&&!defined(MAN)&&!defined(CAR)&&!defined(HOME)
 float tr_=0.;if(abs(vK.w-.23)<.01){c=vec3(floor(vS/65536.),floor(mod(vS,65536.)/256.),mod(vS,256.))/255.;c*=c;vec4 m=mtP(0.,vP,N,2.,.6);c*=(1.+.5*(m.w-.5))*1.22*mix(1.,m.z,.45);c*=mix(1.,.72,max(-vN.y,0.));if(vN.y>.7)c*=.85;tr_=1.;}
#endif
#ifdef HOME
 if(vK.w>.25&&vK.w<.35){float F=.1+.8*pow(1.-max(dot(N,V),0.),4.);c=vec3(.07,.075,.08);ao=.8;qk=1.-F;ad=vec3(1.,.6,.28)*uNight*.5*step(fract(vS*7.7),.4)*qk;ew=vec3(F);un=false;}
 if(vK.w>.1&&vK.w<.25)c=bpal(vS)*(.85+.15*step(.12,fract((abs(N.z)+abs(N.x)>.5?dot(vP.xz,vec2(N.z,-N.x)):0.)*6.)));
#endif
 if(abs(vK.w-.66)<.015){vec2 u=vK.xy;vec3 q=fract(vS*vec3(7.3,17.1,29.7)+vK.z*3.3),a=lin(.25+.65*q),b=lin(.9-.6*q.yzx);c=mix(a,b,smoothstep(.01,-.01,length(vec2(u.x-.35-.3*q.y,(u.y-.62)*1.6))-.2-.18*q.x));if(u.y<.34)c=mix(a*.6,vec3(.75),step(abs(fract(u.y*11.)-.5),.2)*step(.1,u.x)*step(u.x,.35+.55*fract(q.z*9.+floor(u.y*11.)*.37)));ad=c*uNight*1.2;un=false;}
 if(vK.w>.85){float t=fract(uTime/30.+vS);bool r=vK.r>.5,g=vK.g>.5;bool on=r&&!g?t<.5:g&&!r?t>.54&&t<.94:(t>=.5&&t<=.54)||t>=.94;ad=c*(on?mix(3.,6.,uNight):.05);lt=un=false;}
 if(vK.w>.6&&vK.w<.8&&un){ad=c*mix(.8,9.,uNight);lt=un=false;}
 if(un){
 if(abs(vK.w-.4)<.02){float px=max(length(dFdx(vP)),length(dFdy(vP)));vec2 q=vec2(abs(N.x)>abs(N.z)?vP.z:vP.x,vP.y)*vec2(3.9,13.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float j=min(min(f.x,1.-f.x)*3.3,min(f.y,1.-f.y)),r=h2(floor(q));vec3 b=mix(vec3(.3,.13,.08),vec3(.42,.24,.15),r)*(.7+.5*n2(vP.xy*2.+vP.z));c=vS>.94?vec3(.34,.33,.315)*(.8+.35*n2(vP.xy*1.3+vP.z)):mix(mix(vec3(.42,.38,.33),b,smoothstep(.05,.16,j)),vec3(.33,.2,.14),smoothstep(.02,.08,px));}
 if(uWinter>0.&&N.y>.7&&(vK.w<.3||vK.w>.6||abs(vK.w-.4)<.02))c=mix(c,vec3(.8,.85,.93),uWinter*.8);
 if(abs(vK.w-.51)<.01){vec4 m=mtP(2.,vP,N,1.4,.25);c*=(.45+1.*m.w)*mix(.6,1.,smoothstep(.0,.9,vP.y));}
 if(abs(vK.w-.48)<.01){vec4 m=mtP(0.,vP,N,1.6,.5);float g=smoothstep(.35,.8,m.w*.6+.3*N.y+.25);c=mix(c*.6,vec3(.16,.27,.22),g*.6)*(.6+.7*m.w)*mix(1.,.5,max(-N.y,0.));}
 // уличная мелочь: потёртая краска, грязь у земли и блик
#if !defined(TREE)&&!defined(MAN)&&!defined(CAR)&&!defined(HOME)
 if(tr_>.5){float h=length(N.xz);ao=.92;ad=c*uSunC*vec3(.118,.094,.065)*(h>.3?max(.3-.7*dot(N.xz/h,uSun.xz),0.):N.y<0.?.6:.3);}else if(vK.w<.3){vec4 w=nz(vec2(vP.x+vP.z,vP.y)*3.1);c*=(.72+.5*w.r)*mix(.62,1.,smoothstep(-.1,.55,vP.y+(w.g-.5)*.7));ro=mix(.3+.35*w.g,.22,uWet);ew=vec3(glR(N,V,ro,.045,1.));}
#endif
if(abs(vK.w-.48)<.01){qk=.8;ew=vec3(.13,.11,.08)*(.4+.6*smoothstep(-.3,.4,reflect(-V,N).y));}if(abs(vK.w-.55)<.02)ad+=c*vec3(1.,.8,.55)*uNight*(.1+.1*N.y+.12*max(0.,-N.y));}
 vec3 q_=ad;if(lt){float S=dot(N,uSun)>0.?shadow(vP,N):0.;q_+=litS(c,N,ao,S,lamps(vP,N))*qk;if(ro>0.)q_+=uSunC*(glS(N,V,ro,.045)*S);if(ew.r>0.)q_+=env(normalize(reflect(-V,N)+N*ro*ro))*ew;}
 O=vec4(fog(q_,vP),1.-min(Rk,.95));
#endif
}

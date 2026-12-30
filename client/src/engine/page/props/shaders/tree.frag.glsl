// фрагментный шейдер кроны и коры
#include "./wind-gust.glsl"

in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in vec4 vS;out vec4 O;uniform sampler2D uTa;uniform float uMs;const float uLv=.2; // качаются на ветру: сглаживание по кадрам копит их меньше

#ifdef BAKE
uniform mat4 uBk;
#endif
void main(){float sp=vS.x,s=vS.y,al=1.,sn=0.;
#ifndef BAKE
 if(uClip>.5&&vP.y<uClip-9.)discard;if(vS.w<1.&&ign(gl_FragCoord.xy)>=vS.w)discard;
#endif
 bool cd=vK.w>.05&&vK.w!=2.;
 if(vK.w==2.&&vS.z>-1.5&&abs(vK.x-.5)>.46*sin(3.14*pow(vK.y,.75)))discard;vec4 x=vec4(.5,.5,.2,1);
 if(cd){x=texture(uTa,vT);x.rgb/=max(x.a,.02);
#ifdef DEPTH
  if(x.a<.42)discard;
#else
  vec2 e=vT*float(textureSize(uTa,0).x),e0=dFdx(e),e1=dFdy(e);float m=.5*log2(max(dot(e0,e0),dot(e1,e1)));al=x.a*(1.+max(m,0.)*.22);if(uWinter>.5&&sp==4.){sn=smoothstep(-.03,.13,.17+.12*fract(vK.w*37.+s*9.)-abs(vK.x-.5)*(.75+.5*vK.y)-.16*vK.y+(n2(vT*70.+s*70.)-.5)*.34+(n2(vT*210.)-.5)*.16);al=max(al,sn*smoothstep(.22,.42,texture(uTa,vT,3.).a));}
#ifndef BAKE
  vec3 gn=normalize(cross(dFdx(vP),dFdy(vP)));if(vK.w<1.5)al*=smoothstep(sp==4.?.02:.1,sp==4.?.09:.42,abs(dot(gn,normalize(uCam-vP))));al*=smoothstep(.8,2.3,distance(uCam,vP));al=clamp((al-.45)/max(fwidth(al),.06)+.5,0.,1.);if(al<(uMs>.5&&uClip<.5?.03:.5))discard;
#else
  if(x.a<(uWinter>.5&&sp!=4.?.32:.45))discard;
#endif
#endif
 }
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN);float ao=vK.z,b=x.b,lf=0.;vec3 c;int md=0;/* 1 — лист на земле, 2 — летящий, 3 — капля; свет, небо и дымка — в конце, один раз на весь шейдер */
#ifndef BAKE
 if(vK.w>2.4){N=normalize(vec3(x.r-.5,1.1,x.g-.5));float q=fract(s*17.+floor(b*13.)*.37);c=(sp==1.?mix(vec3(.55,.17,.03),vec3(.62,.36,.04),q):sp==2.?vec3(.5,.36,.05):mix(vec3(.6,.4,.045),vec3(.42,.24,.04),q*q))*(.35+.8*b)*(1.-.3*uWet);ao=.9;md=1;}
#endif
#ifdef BAKE
 if(vK.w>1.5)discard;
#else
 else if(vK.w>1.5){md=vS.z<-1.5?3:2;ao=1.;}
 if(md<1){
#endif
 if(cd){vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 t0=dFdx(vT),t1=dFdy(vT);vec3 Tn=normalize(q0*t1.y-q1*t0.y+1e-9),Bn=normalize(q1*t0.x-q0*t1.x+1e-9);if(t0.x*t1.y-t0.y*t1.x<0.){Tn=-Tn;Bn=-Bn;}vec2 r=x.rg*2.-1.;vec3 W=Tn*r.x-Bn*r.y;
  if(uWinter>.5){if(sp!=4.)b+=.24;else b=clamp(b*.7+.1,.41,.6);float w=smoothstep(.02,.34,W.y);b=mix(b,sp==4.?.84+.14*n2(vT*190.):.95,sp==4.?sn:w*.9);N=normalize(N*.6+W);}else N=normalize(N+W*.75);
  if(uWinter<.5){float l=smoothstep(.3,.42,b);b=mix(b,.4+max(b-.4,0.)*(.35+.65*ao),l);}}
 else{ /* кора */
  vec2 u=vec2(vK.x*6.,vK.y);float r;if(sp==2.){r=n2(vec2(vK.x*5.,vK.y*7.));float k=(1.-smoothstep(.5,1.,vK.z))*.85+smoothstep(.66,.74,r)+smoothstep(1.6,.2,vK.y)*n2(u*vec2(3.,5.));b=mix(.3,.02,clamp(k,0.,1.));}
  else{r=n2(u*vec2(4.,1.6)+n2(u*3.)*.8);b=.05+.3*r*r;N=normalize(N+vec3(dFdx(r),0.,dFdy(r))*0.);}
  if(uWinter>.5)b=mix(b,.95,smoothstep(.35,.7,N.y+.25*n2(vP.xz*7.+vP.y*3.)));}
#ifdef BAKE
 vec3 n_=normalize(vec3(uBk[0][0],uBk[1][0],uBk[2][0]))*1.;vec3 u_=normalize(vec3(uBk[0][1],uBk[1][1],uBk[2][1]));O=vec4(dot(N,n_)*.5+.5,dot(N,u_)*.5+.5,b,1);
#else
 }if(md!=1)c=tcol(md>1&&sp==4.?0.:sp,md>1?fract(s+vK.w*3.1):s,md>1?.85:b,lf);if(md==2)lf=1.;vec3 V=normalize(uCam-vP);
 if(md<1){
 if(vS.z==9.&&b>.72&&uWinter<.5)c=mix(vec3(.34,.16,.42),mix(vec3(.62,.5,.7),vec3(.72,.7,.72),step(.7,fract(s*11.))),(b-.7)*3.);
 if(vS.z==15.&&b>.72){float q=fract(s*13.+step(.15,vK.w)*.31+step(.25,vK.w)*.4);vec3 f=q<.2?vec3(.62,.03,.03):q<.36?vec3(.75,.45,.02):q<.52?vec3(.72,.7,.66):q<.7?vec3(.3,.07,.42):q<.86?vec3(.7,.16,.3):vec3(.75,.22,.02);c=b<.79?vec3(.6,.4,.03):f*(.35+.8*(b-.2));}
 if(!cd&&sp<5.5){vec3 M=N;vec4 k=mtP(14.,vP,M,sp==2.?.9:1.3,sp==2.?.5:1.4);N=normalize(mix(N,M,1.-uWinter*.6));c*=sp==2.?.8+.35*k.z:mix(.3,1.55,k.z)*(.75+.5*k.w);}
 if(sp==6.&&!cd){ /* стена шпалеры: сплошная мелкая листва из клетки 14 */
  vec3 T1=N.y>.7?vec3(1,0,0):normalize(vec3(-N.z,0.,N.x)+1e-5),B1=N.y>.7?vec3(0,0,1):vec3(0,1,0);vec2 u=vec2(dot(vP,T1),dot(vP,B1))*2.7,g0=dFdx(u)*.25,g1=dFdy(u)*.25,f=fract(u);vec4 t=textureGrad(uTa,(vec2(2.,3.)+.004+.992*f)*.25,g0,g1);t.rgb/=max(t.a,.02);
  float k=n2(u*.8);b=mix(.42,t.b,smoothstep(.35,.65,t.a));b=clamp(.6+(b-.6)*1.3,.3,1.);N=normalize(N+(T1*(t.r-.5)+B1*(t.g-.5))*1.3+(T1*(k-.5)+B1*(n2(u*.8+9.)-.5))*.5);lf=.75;
  c=mix(vec3(.036,.074,.02),vec3(.115,.105,.024),uAut*(.55+.45*k))*(.25+1.05*(b-.4)*1.5)*(.75+.5*k)*(.55+.45*vK.z*1.2);if(uWinter>.01)c=mix(c,mix(vec3(.05,.036,.025)*(.5+b),vec3(.7,.76,.86),max(step(.8,N.y),smoothstep(.84,1.05,b+.25*N.y))),uWinter);}
 if(sp==8.&&!cd)c=vec3(.1,.068,.045)*(.6+.8*n2(vP.xz*9.));
 if(!cd){c*=1.-.45*uWet;if(sp!=2.&&sp<5.5&&uWinter<.5)c=mix(c,vec3(.05,.075,.02),.7*smoothstep(1.4,.1,vP.y+n2(vP.xz*5.+vP.y*4.)*1.2)*smoothstep(.0,.7,-N.z+.3));}
 ao=cd?.3+.7*ao:.75;}
 vec3 q=md==3?vec3(0):tlit(c,lf,N,V,vP,vP+uSun*(md<1&&cd&&sp<4.5?1.9:0.),ao);float ek=md==3?.8:md<1&&uWet>.05?uWet*(.03+.12*pow(1.-max(dot(N,V),0.),3.)):0.;if(ek>0.)q+=env(reflect(-V,N))*ek;
 O=vec4(fog(q,vP),md>0?(md==1?al:1.):uMs>.5?al:1.+uLv*smoothstep(70.,6.,distance(uCam,vP)));
#endif
#endif
}

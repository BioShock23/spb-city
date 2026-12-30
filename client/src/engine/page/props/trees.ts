import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';

/** общий GLSL: порывы ветра и смежные функции листвы */
const windGustGlsl = `
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* \u0442\u0430 \u0436\u0435 \u0444\u0430\u0437\u0430, \u0447\u0442\u043E \u0432 wind.js: \u0434\u0435\u0440\u0435\u0432\u044C\u044F, \u0442\u0440\u0430\u0432\u0430 \u0438 \u0444\u043B\u0430\u0433\u0438 \u043A\u0430\u0447\u0430\u044E\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 */
// \u0446\u0432\u0435\u0442 \u043F\u043E \u043F\u043E\u0440\u043E\u0434\u0435 sp, \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u0438 s \u0438 \u043A\u043E\u0434\u0443 b \u0438\u0437 \u0430\u0442\u043B\u0430\u0441\u0430; lf \u2014 \u0434\u043E\u043B\u044F \u043B\u0438\u0441\u0442\u0432\u044B
vec3 tcol(float sp,float s,float b,out float lf){lf=smoothstep(.3,.42,b);float l=clamp((b-.4)/.6,0.,1.),h=fract(s*7.31),g=fract(s*53.7);
 vec3 a=sp<.5?vec3(.066,.108,.022):sp<1.5?vec3(.058,.106,.026):sp<2.5?vec3(.098,.132,.034):sp<3.5?vec3(.068,.104,.036):sp<4.5?vec3(.022,.05,.028):sp<5.5?vec3(.05,.094,.03):sp<6.5?vec3(.036,.072,.02):sp<7.5?vec3(.036,.08,.022):vec3(.055,.11,.026);if(sp>5.5)h=.4;
 a*=mix(vec3(.82,.86,.95),vec3(1.22,1.12,.8),h);
 if(uAut>.01&&(sp<3.5||sp>4.5)){vec3 y=sp<.5?mix(vec3(.44,.225,.018),vec3(.36,.24,.025),h):sp<1.5?mix(vec3(.5,.1,.018),vec3(.52,.27,.02),smoothstep(.25,.75,h)):sp<2.5?vec3(.52,.36,.035):sp<3.5?mix(vec3(.36,.27,.03),vec3(.2,.2,.04),h):sp<6.5?vec3(.15,.14,.03):sp<7.5?mix(vec3(.34,.03,.018),vec3(.42,.12,.02),fract(s*31.)):a;y=mix(y,a*1.5,.75*step(.92,g));a=mix(a,y*(.8+.45*l),uAut);}
 vec3 k=sp>1.5&&sp<2.5?vec3(.42,.41,.38):sp>2.5&&sp<3.5?vec3(.12,.115,.095):vec3(.07,.055,.043);
 if(uWinter>.5){float w=smoothstep(.62,.78,b);k=sp>3.5&&sp<4.5?mix(vec3(.05,.04,.03),vec3(.024,.058,.032),lf):sp>1.5&&sp<2.5?vec3(.17,.13,.12):vec3(.095,.078,.068);lf=0.;return mix(mix(k*(.6+b),vec3(.6,.65,.75),(.25+.25*h)*smoothstep(.36,.5,b)),vec3(.78,.83,.92),w);}
 return mix(k*(.5+1.7*b),a*(.3+1.15*l),lf);}
/* fr: \u043D\u0430 \u043D\u0438\u0437\u043A\u043E\u043C \u0441\u043E\u043B\u043D\u0446\u0435 \u0434\u0430\u043B\u044C\u043D\u0438\u0435 \u043A\u0440\u043E\u043D\u044B \u0442\u0435\u0440\u044F\u044E\u0442 \u043F\u0440\u043E\u0441\u0432\u0435\u0442 \u0438 \u0442\u0435\u043F\u043B\u0435\u044E\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u0433\u043E\u0440\u043E\u0434\u043E\u043C */
vec3 tlit(vec3 c,float lf,vec3 N,vec3 V,vec3 P,vec3 Q,float ao){float lo=1.-smoothstep(.12,.45,uSun.y),fr=lo*lf*(1.-uAut)*smoothstep(110.,340.,distance(uCam,P));c*=mix(vec3(1.),vec3(.9,.68,.76),fr);float nl=dot(N,uSun),S=nl>0.||lf>.01?shadow(Q,mix(N,uSun,lf)):0.,v=max(dot(-V,uSun),0.);
 S=mix(S,mix(.28,.16,lo)+mix(.72,.84,lo)*S,lf);vec3 q=litS(c,N,mix(ao,.35+1.15*ao,lf),0.,lamps(P,N)),t=c*mix(vec3(1.15,1.32,.42),vec3(1.9,1.95,.7),lo)*(1.-.74*fr);
 return q+uSunC*S*(.45+.55*ao)*mix(c*max(nl,0.),c*max(nl*.8+.2,0.)*.9+t*(.2+.42*max(-nl,0.)+.95*pow(v,4.)),lf);}
`;

/** вершинный шейдер дерева с качанием и сменой уровня */
export const treeVertex = `
in vec3 position,normal;in vec4 color,aX;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;uniform vec3 uLr;uniform vec4 uAn;uniform vec3 uAp;float lev(vec3 b,float R){return mix(step(distance(b,uAp),R),step(distance(b,uAn.xyz),R),uAn.w);} /* \u0441\u043C\u0435\u043D\u0430 \u0443\u0440\u043E\u0432\u043D\u044F: \u043A\u0440\u0443\u0433 \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435, \u043F\u043E\u043A\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u043D\u0435 \u043E\u0442\u043E\u0448\u0451\u043B \u043D\u0430 2,5 \u043C, \u0438 \u043F\u0435\u0440\u0435\u0435\u0437\u0436\u0430\u0435\u0442 \u0437\u0430 \u0442\u0440\u0435\u0442\u044C \u0441\u0435\u043A\u0443\u043D\u0434\u044B */
#ifdef BAKE
uniform mat4 uBk;
#endif
out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out vec4 vS;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* \u0442\u0430 \u0436\u0435 \u0444\u0430\u0437\u0430, \u0447\u0442\u043E \u0432 wind.js: \u0434\u0435\u0440\u0435\u0432\u044C\u044F, \u0442\u0440\u0430\u0432\u0430 \u0438 \u0444\u043B\u0430\u0433\u0438 \u043A\u0430\u0447\u0430\u044E\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 */
void main(){float sp=iB.z,s=iB.w,w=color.w,cl=0.,sc=1.,f=aX.w;vec3 p=position,n=normal,o=aX.xyz,b=iA.xyz+modelMatrix[3].xyz;vK=color;
#ifdef BAKE
 float d=0.;
#else
 float d=distance(b,uCam);
#endif
 float ls=iB.x*.1,wd=sp>5.5?1.:.86+.3*fract(s*5.13);
#ifdef DEPTH
 if(w>.05&&w<1.5&&fract(w*7.3)<.3)o*=0.; /* \u043F\u0440\u043E\u0441\u0432\u0435\u0442\u044B: \u043F\u043E\u0434 \u043A\u0440\u043E\u043D\u043E\u0439 \u043B\u0435\u0436\u0430\u0442 \u043F\u044F\u0442\u043D\u0430 \u0441\u043E\u043B\u043D\u0446\u0430 */
#endif
 if(w>2.4){ /* \u043F\u0430\u043B\u044B\u0435 \u043B\u0438\u0441\u0442\u044C\u044F \u043F\u043E\u0434 \u043A\u0440\u043E\u043D\u043E\u0439 */
  o*=smoothstep(.2,.8,uAut)*step(d,uLr.y*.9);vT=(vec2(1.,3.)+vec2(color.x,color.y))*.25;cl=13.;f=0.;p.y=.165/ls;
#ifdef DEPTH
  o*=0.;
#endif
 }
 else if(w>1.5){ /* \u043B\u0438\u0441\u0442\u043E\u043F\u0430\u0434, \u0437\u0438\u043C\u043E\u0439 \u0438 \u043B\u0435\u0442\u043E\u043C \u0441\u043F\u0440\u044F\u0442\u0430\u043D; \u0432 \u0434\u043E\u0436\u0434\u044C \u2014 \u043A\u0430\u043F\u043B\u0438 \u0441 \u0432\u0435\u0442\u043E\u043A */
  float ph=fract(s*31.+w*7.7),on=max(step(.35,uAut),step(.25,uWet)*step(uWinter,.5));bool dr=uAut<.35;
  float v=dr?1.6:.07+.05*ph,t=fract(uTime*v+ph*13.),y=mix(p.y,.35/ls,dr?t*t:t);p.xz=p.xz*(1.+.25*t)+(dr?vec2(0):vec2(sin(uTime*1.3+ph*40.),cos(uTime*1.1+ph*70.))*.35+vec2(1.7,-1.)*t);p.y=y;
  float a=uTime*(2.+3.*ph)+ph*50.;vec3 q=o*on*(d<26.?1.:0.);if(dr)q=vec3(q.x*.09,q.y*1.7,q.z*.09);else{q.yz=vec2(q.y*cos(a)-q.z*sin(a),q.y*sin(a)+q.z*cos(a));q.xz=vec2(q.x*cos(a*.7)-q.z*sin(a*.7),q.x*sin(a*.7)+q.z*cos(a*.7));}
  o=q/ls;f=0.;cl=dr?-2.:-1.;vK.w=2.;
#ifdef DEPTH
  o*=0.;
#endif
 }
 else if(w>.05){float t=smoothstep(uLr.x*.5,uLr.x,d);sc=w>.38?1.-t:1.+.5*t;if(uAut>.5&&w>.9||uWinter>.5&&(sp==8.||sp==7.&&w>.16))sc=0.;if(sp==6.){p.y*=iB.y;}float v=step(.5,fract(w*17.));
  if(uWinter>.5)cl=sp==4.?8.:sp==2.?11.:10.;else cl=sp==0.?v:sp==1.?2.+v:sp==2.?4.+v:sp==3.?6.:sp==4.?8.:sp==6.?v:sp==7.?12.:sp==8.?15.:(v>.5&&fract(s*97.)>.35&&uAut<.5?9.:7.);
  vT=(vec2(mod(cl,4.),floor(cl*.25))+vec2(color.x,1.-color.y))*.25;}
 p+=o*sc;
#ifdef BAKE
 vP=p;vN=n;vS=vec4(sp,s,cl,1.);gl_Position=uBk*vec4(p,1);
#else
 /* \u0432\u0435\u0442\u0435\u0440: \u0441\u0442\u0432\u043E\u043B, \u0432\u0435\u0442\u043A\u0430, \u0434\u0440\u043E\u0436\u044C \u043B\u0438\u0441\u0442\u044C\u0435\u0432, \u043F\u043E \u0441\u0430\u0434\u0443 \u0438\u0434\u0451\u0442 \u0432\u043E\u043B\u043D\u0430 */
 {float g=gust(b.xz)*(1.+.7*uWet),h=p.y*.1,ph=dot(position,vec3(.7,.5,.9))+s*40.;p.xz+=vec2(.82,-.48)*(g*.16+.07*sin(uTime*1.3+s*20.))*h*h;p+=vec3(sin(uTime*1.7+ph),.7*sin(uTime*2.1+ph*1.3),cos(uTime*1.5+ph*.8))*f*(.035+.085*g);if(w>.05&&w<1.5)p+=n*sin(uTime*(5.+2.*w)+ph*5.+color.x*3.)*(.02+.035*g)*color.y;}
 if(sp==7.||sp==6.&&w<.05)p.y*=iB.y;p*=vec3(ls*wd,ls,ls*(sp>5.5?1.:wd*(.92+.16*fract(s*9.7))));
 float a=iA.w,c=cos(a),z=sin(a);p=vec3(p.x*c+p.z*z,p.y,-p.x*z+p.z*c);n=vec3(n.x*c+n.z*z,n.y,-n.x*z+n.z*c);
 {vec2 q=(vec2(fract(s*71.3),fract(s*37.9))-.5)*(sp>4.5?0.:.09);p.xz+=q*p.y;} /* \u043B\u0451\u0433\u043A\u0438\u0439 \u043D\u0430\u043A\u043B\u043E\u043D */
 float R1=sp>6.5?uLr.y*.6:uLr.y,k=min(1.,2.*(s<0.?1.-lev(b,R1):lev(b,R1)));vP=p+b;vN=n;vS=vec4(sp,s,cl,k);gl_Position=uVP*vec4(vP,1);if(k<=0.)gl_Position=vec4(2,2,2,1);
#endif
}`;

/** фрагментный шейдер кроны и коры */
export const treeFragment = `${windGustGlsl}
in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in vec4 vS;out vec4 O;uniform sampler2D uTa;uniform float uMs;const float uLv=.2; // \u043A\u0430\u0447\u0430\u044E\u0442\u0441\u044F \u043D\u0430 \u0432\u0435\u0442\u0440\u0443: \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u0435 \u043F\u043E \u043A\u0430\u0434\u0440\u0430\u043C \u043A\u043E\u043F\u0438\u0442 \u0438\u0445 \u043C\u0435\u043D\u044C\u0448\u0435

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
 vec3 N=normalize(vN);float ao=vK.z,b=x.b,lf=0.;vec3 c;int md=0;/* 1 \u2014 \u043B\u0438\u0441\u0442 \u043D\u0430 \u0437\u0435\u043C\u043B\u0435, 2 \u2014 \u043B\u0435\u0442\u044F\u0449\u0438\u0439, 3 \u2014 \u043A\u0430\u043F\u043B\u044F; \u0441\u0432\u0435\u0442, \u043D\u0435\u0431\u043E \u0438 \u0434\u044B\u043C\u043A\u0430 \u2014 \u0432 \u043A\u043E\u043D\u0446\u0435, \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u043D\u0430 \u0432\u0435\u0441\u044C \u0448\u0435\u0439\u0434\u0435\u0440 */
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
 else{ /* \u043A\u043E\u0440\u0430 */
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
 if(sp==6.&&!cd){ /* \u0441\u0442\u0435\u043D\u0430 \u0448\u043F\u0430\u043B\u0435\u0440\u044B: \u0441\u043F\u043B\u043E\u0448\u043D\u0430\u044F \u043C\u0435\u043B\u043A\u0430\u044F \u043B\u0438\u0441\u0442\u0432\u0430 \u0438\u0437 \u043A\u043B\u0435\u0442\u043A\u0438 14 */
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
}`;

export const fallingLeafVertex = `
in vec3 position;in vec4 iA;uniform mat4 uVP;out vec3 vP;out vec2 vU;flat out float vS;
void main(){float s=iA.w,t=uTime;vec2 w=vec2(.86,-.51),c=uCam.xz;float g=clamp(.62*sin(dot(c,w)*.052-t*.46)+.55*sin(dot(c,w)*.021-t*.173+1.3)+.05,0.,1.);
 vec2 q=mod(iA.xz*26.+w*(t*(1.1+1.5*s)+3.*sin(t*.31+s*6.))-uCam.xz,26.)-13.;q+=vec2(sin(t*1.7+s*50.),cos(t*1.3+s*90.))*.25;
 float hop=pow(abs(sin(t*(.7+s)+s*40.)),3.)*(.12+.9*g)*step(.35,fract(s*17.)),a=t*(1.+5.*step(.05,hop))*(s-.5)*4.+s*60.,f=.12+min(hop*6.,1.)*1.2*sin(t*5.+s*30.);
 vec3 p=position*(.075+.045*fract(s*7.));p=vec3(p.x*cos(a)-p.z*sin(a),0.,p.x*sin(a)+p.z*cos(a));p.y=p.x*sin(f);p.x*=cos(f);
 vP=vec3(uCam.x+q.x,.2+hop,uCam.z+q.y)+p*smoothstep(13.,9.,length(q));vU=position.xz;vS=s;gl_Position=uVP*vec4(vP,1);if(uCam.y>14.)gl_Position=vec4(2,2,2,1);}`;

export const fallingLeafFragment = `${windGustGlsl}
in vec3 vP;in vec2 vU;flat in float vS;out vec4 O;
void main(){if(uClip>.5)discard;float y=vU.y*.5+.5;if(abs(vU.x)>.92*sin(3.14*pow(y,.75)))discard;float lf;vec3 c=tcol(vS<.45?1.:vS<.6?2.:0.,fract(vS*31.),.85,lf);if(vS>.8)c=vec3(.2,.11,.04);c*=1.-.35*step(abs(vU.x),.05);O=vec4(fog(tlit(c,.6,vec3(0,1,0),normalize(uCam-vP),vP,vP,1.),vP),1);}`;

export const treeImpostorVertex = `
in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;uniform vec3 uLr;uniform vec4 uAn;uniform vec3 uAp;float lev(vec3 b,float R){return mix(step(distance(b,uAp),R),step(distance(b,uAn.xyz),R),uAn.w);} /* \u0441\u043C\u0435\u043D\u0430 \u0443\u0440\u043E\u0432\u043D\u044F: \u043A\u0440\u0443\u0433 \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435, \u043F\u043E\u043A\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u043D\u0435 \u043E\u0442\u043E\u0448\u0451\u043B \u043D\u0430 2,5 \u043C, \u0438 \u043F\u0435\u0440\u0435\u0435\u0437\u0436\u0430\u0435\u0442 \u0437\u0430 \u0442\u0440\u0435\u0442\u044C \u0441\u0435\u043A\u0443\u043D\u0434\u044B */uniform vec2 uSp[6];
out vec3 vP,vX,vY,vZ;out vec4 vT;flat out vec4 vS;flat out vec2 vR;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* \u0442\u0430 \u0436\u0435 \u0444\u0430\u0437\u0430, \u0447\u0442\u043E \u0432 wind.js: \u0434\u0435\u0440\u0435\u0432\u044C\u044F, \u0442\u0440\u0430\u0432\u0430 \u0438 \u0444\u043B\u0430\u0433\u0438 \u043A\u0430\u0447\u0430\u044E\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 */
void main(){float s=iB.w,ls=iB.x*.1,wd=.86+.3*fract(s*5.13);int sp=int(iB.z);vec3 b=iA.xyz+modelMatrix[3].xyz;vec2 q=uSp[sp];vec3 c=b+vec3(0,q.x*ls,0);
 float d=distance(b,uCam),k=uClip>.5?0.:max(0.,2.*lev(b,uLr.y)-1.);
#ifdef DEPTH
 vec3 F=uSun;
#else
 vec3 F=normalize(uCam-c);
#endif
 vec3 X=normalize(cross(vec3(0,1,0),F)+vec3(1e-5,0,0)),Y=cross(F,X);float e=asin(clamp(F.y,-1.,1.))*57.296,v=floor(fract(s*19.3)*2.),fr=float(sp)*5.,f0,f1,m;
 if(e<40.){f0=fr+v;f1=fr+2.+v;m=smoothstep(.2,.8,clamp((e-8.)/32.,0.,1.));}else{f0=fr+2.+v;f1=fr+4.;m=smoothstep(.2,.8,clamp((e-40.)/40.,0.,1.));}
 float mx=fract(s*43.1)<.5?-1.:1.;vec2 l=position.xy;vec3 p=X*l.x*wd+Y*l.y*mix(1.,wd,abs(F.y));p*=q.y*ls;{float h=(l.y*.5+.5);p.xz+=vec2(.82,-.48)*(gust(b.xz)*.16)*h*h*ls*abs(1.-F.y);}
 vec2 g=vec2(l.x*mx,l.y)*.49+.5;vT=vec4((vec2(mod(f0,8.),floor(f0/8.))+g)/vec2(8,4),(vec2(mod(f1,8.),floor(f1/8.))+g)/vec2(8,4));
 vP=c+p;vX=X*mx;vY=Y;vZ=F;vS=vec4(iB.z,s,m,k);vR=vec2(q.y*ls,ls);gl_Position=uVP*vec4(vP,1);if(k>=1.||d>uLr.z)gl_Position=vec4(2,2,2,1);}`;

export const treeImpostorFragment = `${windGustGlsl}
in vec3 vP,vX,vY,vZ;in vec4 vT;flat in vec4 vS;flat in vec2 vR;out vec4 O;uniform sampler2D uTi;uniform float uMs;
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;if(vS.w>0.&&ign(gl_FragCoord.xy)<vS.w)discard;
 vec4 x=mix(texture(uTi,vT.xy),texture(uTi,vT.zw),vS.z);x.rgb/=max(x.a,.02);
#ifdef DEPTH
 if(x.a<.4)discard;O=vec4(1);
#else
 vec2 e=vT.xy*vec2(textureSize(uTi,0)),e0=dFdx(e),e1=dFdy(e);float m=.5*log2(max(dot(e0,e0),dot(e1,e1))),al=x.a*(1.+max(m,0.)*.3);if(uWinter>.5&&vS.x!=4.){al=min(1.,x.a*1.35);if(uMs<.5||uClip>.5)al=al>ign(gl_FragCoord.xy+3.)?1.:0.;}else al=clamp((al-.42)/max(fwidth(al),.08)+.5,0.,1.);if(al<(uMs>.5&&uClip<.5?.03:.5))discard;
 vec2 r=x.rg*2.-1.;vec3 N=normalize(vX*r.x+vY*r.y+vZ*sqrt(max(.05,1.-dot(r,r)))),V=normalize(uCam-vP);float lf;vec3 c=tcol(vS.x,vS.y,x.b,lf);
 float ao=.35+.65*clamp((x.b-.35)/.4,0.,1.);if(vS.x==5.&&x.b>.8&&uAut<.5&&uWinter<.5&&fract(vS.y*97.)>.35)c=vec3(.4,.26,.48);
 O=vec4(fog(tlit(c,lf,N,V,vP,vP+uSun*vR.x*.9,ao),vP),uMs>.5?al:1.);
#endif
}`;

export const makePixelTexture = (pixels: Uint8Array<ArrayBuffer>) => {
  const side = Math.sqrt(pixels.length / 4);
  const texture = new DataTexture(pixels, side, side);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  texture.onUpdate = () => {
    texture.image.data = null as unknown as Uint8Array;
  };
  return texture;
};

/** параметры четырёх пород лиственных деревьев */
const broadleafSpecies = [
  {
    height: 9.1,
    lowestBranchHeight: 2.3,
    branchCount: 13,
    len: 3.5,
    lowestBranchElevation: 0.25,
    topBranchElevation: 1.15,
    twigCount: 5,
    leafCardSize: 1.9,
    r: 0.17,
    lengthProfile: (t: number) => Math.sin(3.14 * (t * 0.78 + 0.17)) ** 0.7,
    droop: 0.1,
    crownShape: [6.1, 3.7, 4.1],
  },
  {
    height: 8.6,
    lowestBranchHeight: 2.6,
    branchCount: 11,
    len: 4.2,
    lowestBranchElevation: 0.35,
    topBranchElevation: 1.2,
    twigCount: 6,
    leafCardSize: 2,
    r: 0.18,
    lengthProfile: (t2: number) => Math.sin(3.14 * (t2 * 0.7 + 0.22)) ** 0.6,
    droop: -0.05,
    crownShape: [6.2, 4.3, 3.9],
  },
  {
    height: 9.7,
    lowestBranchHeight: 2.2,
    branchCount: 15,
    len: 2.7,
    lowestBranchElevation: 0.6,
    topBranchElevation: 1.25,
    twigCount: 4,
    leafCardSize: 1.8,
    r: 0.12,
    lengthProfile: (t3: number) => Math.sin(3.14 * (t3 * 0.72 + 0.2)),
    droop: 0.75,
    crownShape: [6, 2.9, 4.4],
  },
  {
    height: 9.8,
    lowestBranchHeight: 1.1,
    branchCount: 19,
    len: 2.3,
    lowestBranchElevation: 1.15,
    topBranchElevation: 1.35,
    twigCount: 3,
    leafCardSize: 1.55,
    r: 0.16,
    lengthProfile: (t4: number) => Math.sin(3.14 * (t4 * 0.75 + 0.2)) ** 0.5,
    droop: -0.2,
    crownShape: [5.5, 1.9, 4.8],
  },
];

/** строит ствол, ветви и крону дерева по породе */
export function buildTreeGeometry(species: number) {
  let seed = 11 + species * 97;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const cardOffsets: number[] = [];
  const indices: number[] = [];
  const liteIndices: number[] = [];
  const addVertex = (position: Vector3, normal: Vector3, color: number[], offset: number[]) => {
    positions.push(position.x, position.y, position.z);
    normals.push(normal.x, normal.y, normal.z);
    colors.push(...color);
    cardOffsets.push(...offset);
    return positions.length / 3 - 1;
  };
  const randomVector = () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const addTube = (points: Vector3[], radii: number[], sides: number, swayAmount: number, isInLite: number) => {
    let previousRing: number[] | undefined;
    let runLength = 0;
    points.forEach((point, pointIndex) => {
      const tangent = (points[pointIndex + 1] || point)
        .clone()
        .sub(points[pointIndex - 1] || point)
        .normalize();
      const side = new Vector3(tangent.y, -tangent.x, 0.3).normalize();
      const binormal = tangent.clone().cross(side).normalize();
      side.crossVectors(binormal, tangent);
      if (pointIndex) {
        runLength += point.distanceTo(points[pointIndex - 1]);
      }
      const ring: number[] = [];
      for (let corner = 0; corner <= sides; corner++) {
        const angle = (corner / sides) * 6.2832;
        const outward = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(binormal, Math.sin(angle));
        ring.push(
          addVertex(
            point
              .clone()
              .addScaledVector(
                outward,
                radii[pointIndex] * (sides == 11 && pointIndex < 2 ? 1 + (pointIndex ? 0.1 : 0.3) * Math.cos(angle * 4 + species) : 1),
              ),
            outward,
            [(corner / sides) * Math.max(1, Math.round(radii[pointIndex] * 12)), runLength, isInLite == 1 && swayAmount < 0.3 ? 1 : 0.5, 0],
            [0, 0, 0, swayAmount * (pointIndex / (points.length - 1))],
          ),
        );
      }
      if (previousRing) {
        for (let segment = 0; segment < sides; segment++) {
          const face = [
            previousRing[segment],
            previousRing[segment + 1],
            ring[segment + 1],
            previousRing[segment],
            ring[segment + 1],
            ring[segment],
          ];
          indices.push(...face);
          if (isInLite) {
            liteIndices.push(...face);
          }
        }
      }
      previousRing = ring;
    });
  };
  const branches: { points: Vector3[]; r: number }[] = [];
  const spec = broadleafSpecies[species];
  const [crownY, crownRadius, crownHalfHeight] = spec ? spec.crownShape : species == 4 ? [4, 2.6, 6] : [4.5, 5, 5.5];
  let cardCounter = 0;
  const addLeafCard = (base: Vector3, direction: Vector3, width: number, cardLength: number, facing: Vector3, fixedSeed?: number) => {
    direction = direction.clone().normalize();
    const sideAxis = direction.clone().cross(facing.clone().normalize().addScaledVector(randomVector(), 2.6)).normalize();
    const center = base.clone().addScaledVector(direction, cardLength * 0.45);
    const inCrown = new Vector3(center.x / crownRadius, (center.y - crownY) / crownHalfHeight, center.z / crownRadius);
    const crownDepth = inCrown.length();
    const leafNormal = inCrown.clone().normalize().addScaledVector(randomVector(), 0.35);
    if (species == 4) {
      leafNormal.set(center.x, 1.4, center.z).normalize();
    }
    leafNormal.normalize();
    const exposure = Math.min(1, Math.max(0.12, (crownDepth - 0.25) * 1.15 + inCrown.y * 0.18));
    const leafSeed = fixedSeed ?? 0.06 + 0.94 * ((cardCounter++ * 0.618) % 1);
    const corners: number[] = [];
    for (const [sideU, sideV] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corners.push(
        addVertex(
          center,
          leafNormal,
          [sideU * 0.5 + 0.5, sideV * 0.5 + 0.5, exposure, leafSeed],
          [
            (sideAxis.x * sideU * width) / 2 + (direction.x * sideV * cardLength) / 2,
            (sideAxis.y * sideU * width) / 2 + (direction.y * sideV * cardLength) / 2,
            (sideAxis.z * sideU * width) / 2 + (direction.z * sideV * cardLength) / 2,
            1,
          ],
        ),
      );
    }
    const faces = [corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]];
    indices.push(...faces);
    if (leafSeed <= 0.38) {
      liteIndices.push(...faces);
    }
  };
  if (spec) {
    const trunk: Vector3[] = [];
    for (let level = 0; level <= 7; level++) {
      const share = level / 7;
      trunk.push(new Vector3((random() - 0.5) * 0.35 * share, spec.height * share, (random() - 0.5) * 0.35 * share));
    }
    const trunkPointAt = (atHeight: number) => {
      const trunkStep = Math.min(6.999, (atHeight / spec.height) * 7);
      const trunkIndex = trunkStep | 0;
      return trunk[trunkIndex].clone().lerp(trunk[trunkIndex + 1], trunkStep - trunkIndex);
    };
    branches.push({
      points: trunk,
      r: spec.r,
    });
    {
      const trunkPoints = [trunk[0], trunkPointAt(0.3), trunkPointAt(0.8), ...trunk.slice(1)];
      addTube(
        trunkPoints,
        trunkPoints.map((trunkPoint, trunkPointIndex) =>
          trunkPointIndex
            ? spec.r * (1.06 - (trunkPoint.y / spec.height) ** 1.2 * 0.94) + (trunkPointIndex == 1 ? spec.r * 0.16 : 0)
            : spec.r * 1.55,
        ),
        11,
        0.25,
        1,
      );
    }
    for (let branch = 0; branch < spec.branchCount; branch++) {
      const branchShare = (branch + 0.4) / spec.branchCount;
      const azimuth = branch * 2.4 + random() * 0.7;
      const branchLength = spec.len * spec.lengthProfile(branchShare) * (0.8 + random() * 0.4);
      const elevation = mix(spec.lowestBranchElevation, spec.topBranchElevation, branchShare) + (random() - 0.5) * 0.25;
      const branchBase = trunkPointAt(mix(spec.lowestBranchHeight, spec.height * 0.97, branchShare ** 0.92));
      const branchDirection = new Vector3(
        Math.cos(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.sin(azimuth) * Math.cos(elevation),
      );
      const branchPoints: Vector3[] = [];
      for (let branchStep = 0; branchStep <= 3; branchStep++) {
        const stepShare = branchStep / 3;
        branchPoints.push(
          branchBase
            .clone()
            .addScaledVector(branchDirection, branchLength * stepShare)
            .add(
              new Vector3(
                (random() - 0.5) * 0.25 * stepShare,
                (species < 2 ? 0.16 : 0.05) * branchLength * stepShare * stepShare -
                  spec.droop * 0.35 * stepShare * stepShare * stepShare * branchLength,
                (random() - 0.5) * 0.25 * stepShare,
              ),
            ),
        );
      }
      const branchRadius = spec.r * (0.44 - 0.24 * branchShare);
      addTube(branchPoints, [branchRadius, branchRadius * 0.7, branchRadius * 0.45, branchRadius * 0.18], 5, 0.5, 1);
      branches.push({
        points: branchPoints,
        r: branchRadius,
      });
      const branchPointAt = (along: number) => {
        const branchStepAt = Math.min(2.999, along * 3);
        const branchIndex = branchStepAt | 0;
        return branchPoints[branchIndex].clone().lerp(branchPoints[branchIndex + 1], branchStepAt - branchIndex);
      };
      const crownFacing = (at: Vector3) => new Vector3(at.x, (at.y - crownY) * 0.7, at.z);
      const addLeafCluster = (clusterPosition: Vector3, clusterDirection: Vector3, clusterScale: number) => {
        const hanging = clusterDirection.clone().addScaledVector(randomVector(), 0.9);
        hanging.y += species == 2 ? -spec.droop * (0.7 + random()) : 0.15;
        addLeafCard(
          clusterPosition,
          hanging,
          spec.leafCardSize * clusterScale * (species == 3 ? 0.8 : 1),
          spec.leafCardSize * clusterScale,
          crownFacing(clusterPosition),
        );
      };
      for (let twig = 0; twig < spec.twigCount; twig++) {
        const twigShare = 0.28 + (0.68 * (twig + random() * 0.6)) / spec.twigCount;
        const twigBase = branchPointAt(twigShare);
        const twigSide = twig % 2 ? 1 : -1;
        const twigTurn = twigSide * (0.6 + random() * 0.5);
        const twigDirection = new Vector3(
          branchDirection.x * Math.cos(twigTurn) - branchDirection.z * Math.sin(twigTurn),
          branchDirection.y + (random() - 0.35) * 0.6,
          branchDirection.x * Math.sin(twigTurn) + branchDirection.z * Math.cos(twigTurn),
        ).normalize();
        const twigLength = branchLength * (0.3 + 0.22 * random()) * (1.15 - twigShare * 0.5) + 0.35;
        const twigMiddle = twigBase.clone().addScaledVector(twigDirection, twigLength * 0.55);
        const twigTip = twigBase.clone().addScaledVector(twigDirection, twigLength);
        twigTip.y -= spec.droop * 0.25 * twigLength;
        addTube([twigBase, twigMiddle, twigTip], [branchRadius * 0.34, branchRadius * 0.22, branchRadius * 0.1], 3, 0.8, 0);
        addLeafCluster(twigTip, twigDirection, 1);
        addLeafCluster(twigMiddle, twigDirection, 0.95);
        addLeafCluster(twigMiddle.lerp(twigBase, 0.5), twigDirection, 0.85);
      }
      addLeafCluster(branchPoints[3], branchDirection, 1.05);
      addLeafCluster(branchPointAt(0.8), branchDirection, 1);
    }
    for (let topCard = 0; topCard < 5; topCard++) {
      addLeafCard(
        trunkPointAt(spec.height * (0.86 + topCard * 0.03)),
        new Vector3((random() - 0.5) * 1.4, 1, (random() - 0.5) * 1.4),
        spec.leafCardSize,
        spec.leafCardSize,
        new Vector3(random() - 0.5, 0.5, random() - 0.5),
      );
    }
  } else if (species == 4) {
    addTube(
      [new Vector3(0, 0, 0), new Vector3(0, 3, 0), new Vector3(0.05, 7, 0), new Vector3(0, 9.9, 0)],
      [0.24, 0.17, 0.08, 0.02],
      6,
      0.2,
      1,
    );
    const whorlCount = 17;
    for (let whorl = 0; whorl < whorlCount; whorl++) {
      const whorlHeight = 1.1 + 8.6 * (whorl / whorlCount) ** 0.95;
      const boughCount = whorl < 11 ? 7 : 5;
      const boughReach = 3 * (1 - whorlHeight / 10.4) ** 0.85 + 0.25;
      for (let bough = 0; bough < boughCount; bough++) {
        const boughAzimuth = ((bough + random() * 0.6) / boughCount) * 6.283 + whorl * 1.1;
        const boughSlope = -0.42 + 0.5 * (whorl / whorlCount) + (random() - 0.5) * 0.14;
        const boughDirection = new Vector3(Math.cos(boughAzimuth), boughSlope, Math.sin(boughAzimuth));
        const boughBase = new Vector3(0, whorlHeight + (random() - 0.5) * 0.3, 0);
        const boughLength = boughReach * (0.85 + random() * 0.3);
        addLeafCard(
          boughBase,
          boughDirection,
          boughLength * 0.95,
          boughLength * 1.12,
          new Vector3(0, 1, 0).addScaledVector(randomVector(), 0.2),
          whorl < 11 && bough > 4 ? 0.5 + random() * 0.4 : 0.08 + random() * 0.28,
        );
      }
    }
    addLeafCard(new Vector3(0, 8.9, 0), new Vector3(0, 1, 0), 0.7, 1.3, new Vector3(1, 0, 0), 0.1);
    addLeafCard(new Vector3(0, 8.9, 0), new Vector3(0, 1, 0), 0.7, 1.3, new Vector3(0, 0, 1), 0.1);
  } else {
    for (let stem = 0; stem < 7; stem++) {
      const stemAzimuth = stem * 0.9 + random() * 0.4;
      const stemLean = 0.6 + random() * 0.5;
      const stemDirection = new Vector3(Math.cos(stemAzimuth) * stemLean * 0.75, 1, Math.sin(stemAzimuth) * stemLean * 0.75).normalize();
      const stemPoints = [0, 0.4, 1].map((stemShare) =>
        new Vector3(Math.cos(stemAzimuth) * 0.35, 0, Math.sin(stemAzimuth) * 0.35).addScaledVector(stemDirection, stemShare * 6.4),
      );
      addTube(stemPoints, [0.2, 0.14, 0.05], 4, 0.6, 1);
      for (let stemLeaf = 0; stemLeaf < 11; stemLeaf++) {
        const leafBase = stemPoints[0].clone().lerp(stemPoints[2], 0.18 + (0.82 * stemLeaf) / 10);
        const leafDirection = stemDirection.clone().addScaledVector(randomVector(), 2.2);
        leafDirection.y = Math.abs(leafDirection.y) * 0.7;
        addLeafCard(
          leafBase,
          leafDirection,
          4,
          4,
          new Vector3(leafBase.x + randomVector().x * 3, (leafBase.y - crownY) * 0.5, leafBase.z + randomVector().z * 3),
        );
      }
    }
  }
  if (species != 4) {
    for (let speck = 0; speck < (species == 5 ? 2 : 16); speck++) {
      const speckAngle = random() * 6.28;
      const speckRadius = Math.sqrt(random()) * crownRadius * 0.95;
      const speckPosition = new Vector3(
        Math.cos(speckAngle) * speckRadius,
        crownY + (random() - 0.5) * crownHalfHeight,
        Math.sin(speckAngle) * speckRadius,
      );
      const speckSize = 0.055 + random() * 0.03;
      const speckCode = 2 + random() * 0.3;
      const speckCorners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([speckU, speckV]) =>
        addVertex(
          speckPosition,
          new Vector3(0, 1, 0),
          [speckU * 0.5 + 0.5, speckV * 0.5 + 0.5, 1, speckCode],
          [speckU * speckSize, speckV * speckSize * 1.2, 0, 0],
        ),
      );
      const speckFaces = [speckCorners[0], speckCorners[1], speckCorners[2], speckCorners[0], speckCorners[2], speckCorners[3]];
      indices.push(...speckFaces);
    }
  }
  if (species < 4) {
    for (let litter = 0; litter < 17; litter++) {
      const litterAngle = litter * 2.4 + random();
      const litterDistance = crownRadius * (0.12 + 1.05 * Math.sqrt(litter / 17));
      const litterPosition = new Vector3(Math.cos(litterAngle) * litterDistance, 0, Math.sin(litterAngle) * litterDistance);
      const litterTurn = random() * 6.28;
      const litterSize = 0.85 + random() * 0.4;
      const litterCos = Math.cos(litterTurn) * litterSize;
      const litterSin = Math.sin(litterTurn) * litterSize;
      const litterCorners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([litterU, litterV]) =>
        addVertex(
          litterPosition,
          new Vector3(0, 1, 0),
          [litterU * 0.5 + 0.5, litterV * 0.5 + 0.5, 1, 2.6],
          [litterU * litterCos - litterV * litterSin, 0, litterU * litterSin + litterV * litterCos, 0],
        ),
      );
      const litterFaces = [litterCorners[0], litterCorners[1], litterCorners[2], litterCorners[0], litterCorners[2], litterCorners[3]];
      indices.push(...litterFaces);
      liteIndices.push(...litterFaces);
    }
  }
  let minY = 1000000000;
  let maxY = -1000000000;
  let maxRadius = 0;
  for (let i = 0; i < positions.length; i += 3) {
    if (colors[(i / 3) * 4 + 3] > 1.5) {
      continue;
    }
    const farX = positions[i] + cardOffsets[(i / 3) * 4];
    const farY = positions[i + 1] + cardOffsets[(i / 3) * 4 + 1];
    const farZ = positions[i + 2] + cardOffsets[(i / 3) * 4 + 2];
    minY = Math.min(minY, farY);
    maxY = Math.max(maxY, farY);
    maxRadius = Math.max(maxRadius, vectorLength(farX, farZ));
  }
  const makeGeometry = (indexList: number[]) => {
    const geometry = new BufferGeometry();
    for (const [attributeName, numbers, itemSize] of [
      ['position', positions, 3],
      ['normal', normals, 3],
      ['color', colors, 4],
      ['aX', cardOffsets, 4],
    ] as [string, number[], number][]) {
      geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(numbers), itemSize));
    }
    geometry.setIndex(indexList);
    return geometry;
  };
  const fullGeometry = makeGeometry(indices);
  const liteGeometry = new BufferGeometry();
  for (const attributeKey in fullGeometry.attributes) {
    liteGeometry.setAttribute(attributeKey, fullGeometry.attributes[attributeKey]);
  }
  liteGeometry.setIndex(liteIndices);
  return {
    g: [fullGeometry, liteGeometry],
    boundingSphere: [(minY + maxY) / 2, Math.max((maxY - minY) / 2, maxRadius) * 1.03],
    triangleCounts: [indices.length / 3, liteIndices.length / 3],
    branches,
  };
}

export function pickTreeSpecies(greenType: number, seed: number, x: number, y: number) {
  if (greenType < 3) {
    return 5;
  }
  if ((seed * 13.7) % 1 >= 0.8) {
    return 2;
  }
  const isCentral = x * x + y * y < 17600000;
  const roll = (seed * 91.7) % 1;
  return isCentral ? (roll < 0.62 ? 0 : roll < 0.9 ? 1 : roll < 0.96 ? 3 : 4) : roll < 0.36 ? 0 : roll < 0.6 ? 1 : roll < 0.88 ? 3 : 4;
}

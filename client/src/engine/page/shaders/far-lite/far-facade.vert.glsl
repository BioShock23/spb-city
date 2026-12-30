#include <cloudUniforms>
#include <vertexLighting>
#include "./shadow-offset.glsl"

#include <cloudShadow>
vec4 vD,vF;
#include "./facade-window.glsl"

in vec4 aE,aY,aC,aF;uniform mat4 modelMatrix;uniform mat4 uVP;
out vec4 vA,vE,vG;out vec3 vS_;out vec2 vU;flat out vec3 fN;flat out vec4 fW,fG,fO,fB,fR,fX;flat out vec3 fL;
void main(){vec4 e=aE*.05;float y0=aY.x*.05,y1=aY.y*.05;int id=gl_VertexID;vec2 d=e.zw-e.xy;L=length(d);d/=L;vec3 N=vec3(-d.y,0.,d.x);float s=(id==1||id==2)?1.:0.,t=id>1?1.:0.;vec2 q2=mix(e.xy,e.zw,s);float y=mix(y0<.5?-.3:y0,y1,t),z_=fract(aY.w*.618)*.05;q2+=N.xz*z_+d*(s*2.-1.)*z_;vec3 P=vec3(q2.x,y,q2.y)+modelMatrix[3].xyz;gl_Position=uVP*vec4(P,1);
 vD=vec4(L,y0,y1,aY.w);vF=vec4(aF.x,aF.y/255.,aF.z,aF.w);H=y1-y0;st=aC.w;sd=vF.y;vec3 V=normalize(uCam-P);
 if(st==2.||st==3.||st==8.){ty=vF.z;bay=vF.w>1.5;tw=vF.w==1.;}else{ty=0.;bay=tw=false;}int fl=int(vF.x);en=(fl&128)!=0;if(st==10.){st=6.;arc=true;}street=(fl&4)!=0;shop=(fl&8)!=0;yard=(fl&16)!=0;if(ty==7.)v7=floor(sd*5.+.004);bool part=(fl&32)!=0,gold=(fl&64)!=0;old=st==0.||st==1.||st==6.;bool bm=old&&en;
 ehs=h2(floor(vec2(L*7.,N.x*50.+N.z*91.)));vec3 base=lin(aC.rgb/255.);
 float fh0=st==0.?3.7:st==1.?3.5:st==2.?2.8:st==3.?3.:st==4.?3.6:st==5.?5.:st==6.?4.6:3.;co=old?1.:st==7.?.1:.7;bs=y0<1.?(old?.6:st==2.||st==8.?.9:.3):0.;if(H<4.){co=.2;bs=.1;}
 float b0=st==0.?2.35+sd*.75:st==1.?3.3:st==2.?3.2:st==3.?3.4:st==4.?1.5+sd*2.:st==5.?4.5:st==6.?4.:3.;
 if(ty>.5){bs=ty==7.?.3:ty>2.&&ty<6.?.7:.9;co=ty>2.&&ty<6.?1.5:.7;fh0=ty==7.||ty==2.||ty==6.?3.:ty==1.?2.8:2.7;b0=ty==7.?3.3:ty==4.||ty==5.?3.2:3.;if(bay)bs=co=0.;if(y0>=1.)bs=0.;}
 nf=max(1.,floor((H-co-bs)/fh0+.5));fh=(H-co-bs)/nf;nb=max(1.,floor(L/b0+.35));bw=L/nb;
 nowin=(L<1.7&&!arc)||H<2.2||(part&&(H<4.||L<2.))||(old&&st!=6.&&!street&&!part&&L>5.&&L<13.&&ehs<.18);if(st==11.||bm||st==7.&&(part||!street&&ehs<.5))nowin=true;
 k_=st==4.||st==5.||st==7.||st==9.?vF.z:0.;rs_=fract(sd*17.3);if(k_>0.)gridK();
 {float q=fract(sd*11.3);wk=st==1.?.7:.56+.17*q;hk=.55+.08*fract(sd*5.7);rz=false;}
 vec3 w1=win1();wh=w1.x;sy=w1.y;hh=w1.z;if(nowin)hh=0.;float wa=wh*2.*hh/(bw*fh);if(tw)wa*=.5;if(ty==7.&&(v7==1.||v7==3.))wa=.7;if(k_==1.&&st==4.)wa*=.5;
 // цвет стены, первого этажа и пояса
 bool bw_=st==0.&&nowin&&!street&&!part&&(bm?fract(sd*7.9)<.45:L>9.&&ehs<.1);vec3 w=base,w0;float lm;
 if(old&&!street&&!part)w=mix(base,lin(mix(vec3(.80,.68,.47),vec3(.72,.66,.58),fract(sd*6.1))),bm?.75:.6)*.86;if(bw_)w=mix(lin(vec3(.60,.47,.39)),base,.3)*.67;if(st==11.)w=base*.9;if(st==2.&&ty<.5&&sd>.55)w*=vec3(.93,.95,.97);
 fB=fR=vec4(0);if(ty>.5){float s1=fract(sd*7.31),s2=fract(sd*17.7);if(bay){if(ty<7.)w=mix(w,vec3(.5,.49,.46),.6);}
  else if(ty==7.){s1=fract(fract(sd*5.)*7.31);s2=fract(fract(sd*5.)*17.7);vec3 a=s2<.2?vec3(.42,.17,.09):s2<.38?vec3(.5,.33,.1):s2<.55?vec3(.16,.23,.31):s2<.7?vec3(.3,.41,.1):s2<.85?vec3(.17,.13,.11):vec3(.3,.31,.32);
   if(v7<.5&&s1<.55){fB=vec4(a,.85);fR=vec4(0,99,5.,2.);}else if(v7==2.){fB=vec4(s2<.6?vec3(.07):a,.8);fR=vec4(.4,2.5,2.,1.);}else if(v7==4.){fB=vec4(s2<.4?vec3(.62,.46,.13):s2<.7?vec3(.62,.6,.54):vec3(.48,.1,.07),.9);fR=vec4(0,.62,1.,1.);}else if(s1>=.8&&v7<.5){fB=vec4(.62,.6,.56,.7);fR=vec4(0,.32,1.,1.);}}
  else if(ty==6.){fB=vec4(s1<.5?w*.62:vec3(.56,.53,.47),.65);fR=vec4(0,.85,1.,1.);}
  else if(ty==3.){fB=vec4(s1<.4?vec3(.19,.17,.155):s1<.65?vec3(.15,.2,.25):s1<.85?vec3(.3,.18,.12):vec3(.17,.22,.18),.8);fR=vec4(.72,2.38,1.,1.);}
  else if(ty==4.){fB=vec4(w*(s1<.5?vec3(.74,.76,.8):vec3(.86,.72,.6)),1.);fR=vec4(0,99,2.,1.);}
  if(tw)fB.a=0.;}
 if(st!=11.&&!(st==4.&&k_==2.)&&ty!=7.){float gr=st==6.?.15:old?(street?.2+.6*pow(fract(sd*83.1),1.5):1.):.8;if(old&&street)w*=1.12;lm=dot(w,vec3(.3,.59,.11));w=mix(w,vec3(lm)*vec3(1.12,1.07,.98),gr*.16)*(1.-.05*gr);}
 w*=.95*(1.-uWet*.16);w0=w;if(y0<1.){if(old&&street&&!part){float q=fract(sd*5.31);if(q<.22)w0=lin(vec3(.56,.52,.49))*.9;else if(q<.5)w0=w*vec3(.74,.72,.72);}if(ty==7.)w0=vec3(.13);if(st==3.&&ty<.5)w0=lin(vec3(.35,.34,.34));w0*=.88;}
 if(gold){w=w0=vec3(1.,.68,.24);hh=0.;}
 // свет и дымка
 amb_(P,N);vec3 l0=lamps0(P,N),A=ambL(N)+l0,Fc,rv=env(reflect(-V,N));float f=fogK(P,Fc),nl=max(dot(N,uSun),0.)*cSh(P);if(y0<1.)A+=uSunC*max(.3-.7*dot(uSun,N),0.)*vec3(.135,.106,.073)*(old?1.:.45);if(gold)A=rv*1.4;
 float gl=.17+.55*pow(1.-max(dot(V,N),0.),4.5);vG=vec4(mix(vec3(.05,.047,.042)*(uAmbT*1.5+uSunC*.12),rv,gl)*f,(1.-gl)*f);
 vA=vec4(A*f,nl*f);vE=vec4(Fc*(1.-f),0.);vS_=P;fN=N;fS=off_();vU=vec2(s*L,y-(y0<1.?0.:y0));
 fW=vec4(w,old&&street&&!yard?(st==6.?.55:shop?.36:sd>.7?.16:.05):st==11.?-1.:0.);fL=w0;fG=vec4(bw,fh,bs,nf);fO=vec4(wh,sy+hh*.5,hh*.5,wa);fX=vec4(sd,ehs,y0<1.?(street||!old?.86:.66):1.,ty<2.5&&ty>.5&&!tw&&!bay&&sd>.1&&L>14.?(en?2.:1.):0.);if(hh<=0.)fO.w=0.;}

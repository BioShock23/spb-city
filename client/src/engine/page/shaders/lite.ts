// @ts-nocheck
const clipBelowGlsl = 'if(uClip>.5&&vP.y<uClip-9.)discard;';

const liteLightGlsl = `
vec3 l1(vec3 c,vec3 N,float s){vec2 u=(vP.xz-uCtO.xy)/uCtO.z;vec4 m=max(abs(u.x-.5),abs(u.y-.5))<.49?texture(uCt,u):vec4(.1,.1,.4,.55);float x0=max((m.r*.5+m.g*.9)*64.-vP.y,0.)*.1,k=mix(1./(1.+x0*(.5+.3*x0)),1.,.3*uNight),up=N.y*.5+.5;vec3 gi=uHz.w<.5?vec3(0):uSunC*(mix(vec3(.2,.185,.16),vec3(.6,.62,.68),uWinter)*uSun.y*m.b*(1.-up)*1.1+vec3(.3,.235,.165)*(m.a*(1.-k)*(.16+.55*max(-dot(N.xz,uSun.xz),0.)+.12*up)));float wk=1.-.42*uWinter;vec3 l=vec3(1.,.62,.3)*(.12*wk);vec2 w=(vP.xz-uLampO.xy)/uLampO.z;if(uNight>.01&&max(abs(w.x-.5),abs(w.y-.5))<.5){l=texture(uLamp,w).rgb;float x=max(l.r,max(l.g,l.b));l*=vec3(3.2,2.8,2.3)*wk*(1.-.5*uWinter)*(x*x*3./((x*x+.1)*(1.+x*1.5)))*exp(-max(vP.y-3.,0.)*.19)*(N.y*.45+.55);}
 return c*(uSunC*max(dot(N,uSun),0.)*s*shadow(vP,N)+(mix(uAmbB,uAmbT,up)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*k+gi+l*uNight);}
`;

export const liteGenericFragment = `in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;
#ifdef LM
in float vO;
#endif
${liteLightGlsl}
void main(){${clipBelowGlsl}int m=vM;
#ifdef LM
 if(m==32)discard;
#else
 if(m==31||m==25||m==35)discard;
#endif
 if(m==10){if(vK.a<.99&&dot(vN,uCam-vP)<0.)discard;float s=vK.a<.99&&vK.a<.25?.15:.3;if(abs(fract(vT.x/s)-.5)*s>.03&&abs(fract(vT.y/.8+.1)-.5)*.8>.035)discard;}
 vec3 N=normalize(vN),c=lin(vK.rgb),a=vec3(0);float h=vP.y;
#ifdef LM
 if(m==23||m==35)c=mix(c*.75,vec3(.14,.23,.19),.27)*.72;else if(m==1)c=vec3(.18);else if(m==2)c*=.72;else if(m==4)c*=.4;else if(m==3||m==15)c*=.92;
#else
 if(m==0||m==1||m==12)c=vec3(.13);else if(m==2)c*=.5;else if(m==3)c*=.46;else if(m==4)c*=.36;else if(m==8)c=vec3(.07,.075,.035);else if(m==24)c=vec3(.3);else if(m==34)a=c*uNight*.4;else if(m==23)c*=.8;
#endif
 if(m==11){c=vec3(.62,.31,.06);a=c*mix(uAmbB,uHr2,.6)*.9;}
 else if(m==18){c=vec3(.03);a=mix(uAmbB,uHr2,.5)*(.06+.5*pow(1.-abs(dot(N,normalize(uCam-vP))),4.))+vec3(1.,.75,.45)*uNight*.12;}else if(m==19)a=c*4.5*uNight;
 if(uWinter>0.&&N.y>.6&&m!=11)c=mix(c,vec3(.8,.85,.93),uWinter*.9);c*=1.-.2*uWet;
#ifdef LM
 a+=c*uNight*uNight*vec3(1.,.73,.42)*(.7*exp(-max(h,0.)*.045)+.14+.4*smoothstep(24.,55.,h));c*=.35+.65*clamp(vO,0.,1.);
#endif
 O=vec4(fog(l1(c,N,1.)+a,vP),1);}`;

export const litePeopleFragment = `in vec3 vP,vN,vR;in vec4 vK;flat in vec3 vS;flat in float vG;out vec4 O;${liteLightGlsl}
#define SM(a,b,x) clamp(((x)-(a))/((b)-(a)),0.,1.)
void main(){${clipBelowGlsl}vec3 N=normalize(vN),c=vK.rgb,R=vR;if(dot(N,uCam-vP)<0.)N=-N;float k=vS.z,r=vS.x,d=distance(uCam,vP),w=clamp(d*.0007,.0004,.02),X=abs(R.x),y=R.y;
 if(k<1.5||abs(k-22.5)<1.){c*=vec3(.7,.68,.77);if(k>.5&&R.z>.02&&d<30.){float fm=k>22.5?1.:vS.y,es=1.+.12*fm;vec2 e=vec2(X-.0315,y-1.6985)/es,q=e/vec2(.021,.012);c*=1.-.38*max(0.,1.-.6*dot(q,q));
   float x=e.x/.015,a=max(0.,1.-x*x),ut=.0068*sqrt(a),ey=SM(w,-w,e.y-ut)*SM(w,-w,-e.y-.0048*a)*step(abs(x),1.),ir=length(vec2(e.x,e.y-.0007));vec3 ic=r<.3?vec3(.09,.15,.2):r<.7?vec3(.11,.12,.1):vec3(.075,.036,.016);
   c=mix(c,mix(vec3(.46,.43,.4),ic*SM(.0022,.0036,ir),SM(.0063+w,.0063-w,ir)),ey);c=mix(c,vec3(.035,.024,.02),SM(.0021+w,0.,abs(e.y-ut))*step(abs(x),1.05)*.8);
   float bx=X-.032;c=mix(c,vec3(.055,.036,.025),SM(w+.001,-w-.0004,abs(y-1.7168-fm*.0022+bx*bx*12.)-.0024)*step(-.02,bx)*step(bx,.024)*.7);
   float my=y-1.6254-2.2*X*X,l=1.-X*X/.0005;if(l>0.)c=mix(c,c*vec3(.86,.55,.54),SM(w,-w,abs(my+.001)-.0062*l)*.8)*(1.-.6*SM(.001+w,0.,abs(my)));c*=1.-.5*SM(.0034+w,.001,length(vec2(X-.0072,y-1.6508)));}}
 else if(k<2.5){c=mix(vec3(dot(c,vec3(.4,.4,.2))),c,.74)*(.35+.65*vK.w)*(.8+.12*sin(atan(R.x,R.z)*70.));}
 else if(k>13.5&&k<14.5){vec2 f=abs(fract(vec2(X>.19?R.z:R.x,y)*vec2(17.,15.))-.5);c=mix(c,vec3(.03,.035,.05),.5*step(.28,f.x)+.4*step(.28,f.y));c=mix(c,vec3(.6,.58,.5),.3*SM(.05,.02,min(f.x,f.y)));}
 else if(k>4.5&&k<5.5)c*=.6+.4*SM(0.,.3,abs(sin(y*36.96)));else if(k>5.5&&k<6.5)c*=.88+.12*sin(atan(R.x,R.z)*62.);
 else if(R.z>0.&&X<.2&&y>.9&&y<1.53){if(k>16.5&&k<17.5)c=mix(c,vec3(.12),SM(.0045+w,.0045-w,X)*.9);else if(k<3.5||k>17.5&&k<18.5){bool su=k>17.5;float v=(su?min((y-1.13)*.25,.052):min((y-1.24)*.28,.052))-.02*SM(.004,.02,w);c=mix(c,su?mix(vec3(.62),vec3(.05,.04,.07),step(X,.018)):vec3(.2),SM(w,-w,X-v)*step(0.,v));if(v<0.)c*=1.-.6*SM(.0018+w,0.,abs(R.x-.012));}}
 if(k>10.5&&k<11.5){O=vec4(fog(c*vec3(.55,.75,1.)*mix(1.1,2.6,uNight),vP),vG>.5?2.+vG:1.);return;}
 O=vec4(fog(l1(c,N,1.)*(.35+.65*vK.w),vP),vG>.5?2.+vG:1.);}`;

export const slowPeopleFragment = litePeopleFragment.replace(liteLightGlsl, 'vec3 l1(vec3 c,vec3 N,float s){return lit(c,N,vP,1.,1.);}');

export const liteVehicleFragment = `in vec3 vP,vN,vL;in vec4 vK;in vec2 vT;flat in float vS;flat in vec4 vA;out vec4 O;
const vec3 PC[8]=vec3[8](vec3(.56),vec3(.012),vec3(.36,.37,.385),vec3(.58),vec3(.1,.105,.115),vec3(.235,.014,.014),vec3(.022,.045,.115),vec3(.2));${liteLightGlsl}
void main(){${clipBelowGlsl}vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb,a=vec3(0);float w=vK.w,F=pow(1.-max(dot(N,V),0.),4.),r=0.;bool n=uNight>.2;
 if(w<.2){c*=vS>.965?vec3(.86,.52,.02):PC[int(vS*8.2)%8];c*=mix(1.,.3,smoothstep(.9,.2,vL.y));r=.06+.6*F;}else if(abs(w-.3)<.01){c=vec3(.03);r=.1+.8*F;}else if(abs(w-.52)<.004)c=vec3(.022);else if(abs(w-.53)<.005)c=vec3(.2);else if(w>.5&&w<.6)c=vec3(w<.57&&w>.555?.6:.04);
 else if(abs(w-.93)<.004){c=vec3(.3);if(n)a=vec3(6.,5.,3.8);}else if(abs(w-.96)<.004){c=vec3(.25,.008,.007);if(n)a=vec3(1.1,.03,.02);}else if(w>.6&&vA.z>.5)a=c*(n?3.:.4);
 O=vec4(fog(l1(c,N,1.)+a+mix(uAmbB,uHr2,smoothstep(-.1,.3,reflect(-V,N).y))*r*.8,vP),1);}`;

/** строит лёгкий шейдер листвы из обычного */
export const makeLiteFoliageFragment = (source: string) =>
  source.slice(0, source.indexOf('/* fr:')) +
  `
in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in vec4 vS;out vec4 O;uniform sampler2D uTa;uniform float uMs;${liteLightGlsl}
void main(){${clipBelowGlsl}if(vK.w>1.5||vS.w<1.&&ign(gl_FragCoord.xy)>=vS.w)discard;float b=.12,lf=0.;bool cd=vK.w>.05;if(cd){vec4 x=texture(uTa,vT);if(x.a<.4)discard;b=x.b/x.a;if(uWinter>.5&&vS.x!=4.)b+=.2;}vec3 c=tcol(vS.x,vS.y,b,lf);if(vS.z==9.&&b>.72&&uWinter<.5)c=mix(vec3(.34,.16,.42),vec3(.65,.56,.7),(b-.7)*3.);if(vS.z==15.&&b>.72){float q=fract(vS.y*13.+step(.15,vK.w)*.31+step(.25,vK.w)*.4);c=(q<.36?vec3(.68,.2,.03):q<.52?vec3(.72,.7,.66):q<.7?vec3(.3,.07,.42):vec3(.7,.16,.25))*(.2+.45*(b-.2));}if(!cd)c*=.7;c*=mix(vec3(1),vec3(1.7,1.75,1.25),lf*(1.-.55*uNight));vec3 N=normalize(vN);
 O=vec4(fog(l1(c,cd?normalize(N*.6+vec3(0,.6,0)+uSun*1.4*lf):N,cd?.75:1.)*(cd?.45+.55*vK.z:.8),vP),1);}`;

export const liteInstancedFragment = `in vec3 vP,vN;in vec4 vK;flat in float vS;out vec4 O;${liteLightGlsl}
void main(){${clipBelowGlsl}vec3 N=normalize(vN),c=vK.rgb,a=vec3(0);float w=vK.w;if(dot(N,uCam-vP)<0.)N=-N;if(abs(w-.23)<.01){c=vec3(floor(vS/65536.),floor(mod(vS,65536.)/256.),mod(vS,256.))/255.;c*=c;}else if(abs(w-.66)<.015)c=vec3(.35);else if(w>.85){a=c*.4;c=vec3(.02);}else if(w>.6&&w<.8)a=c*mix(.4,9.,uNight);
 if(uWinter>0.&&N.y>.7&&w<.6)c=mix(c,vec3(.8,.85,.93),uWinter*.8);O=vec4(fog(l1(c,N,1.)+a,vP),1);}`;

export const liteAtlasFragment = `in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in float vG;out vec4 O;uniform sampler2D uAt;${liteLightGlsl}
void main(){${clipBelowGlsl}vec3 c=vK.rgb,N=normalize(vN),a=vec3(0);float w=vK.w;if(vT.x<-1.5)w=0.;else if(vT.x>-.5){vec4 t=texture(uAt,vT);if(t.a<.45)discard;c*=t.rgb*t.rgb;}if(dot(N,uCam-vP)<0.)N=-N;if(w>.6)a=c*(w>.85?mix(1.4,4.,uNight):mix(.35,4.,uNight));else if(w>.22&&w<.38)c=vec3(.03);O=vec4(fog(l1(c,N,w>.85?0.:1.)+a,vP),vG>.5?2.+vG:1.);}`;

export const liteAtlasTranslucentFragment = `in vec3 vP,vN,vR;in vec4 vK;in vec2 vT;out vec4 O;uniform sampler2D uAt;${liteLightGlsl}
void main(){${clipBelowGlsl}vec3 c=vK.rgb;float w=vK.w;if(vT.x<-1.5)w=0.;else if(vT.x>-.5){vec4 t=texture(uAt,vT);if(t.a<.45)discard;c*=t.rgb*t.rgb;}
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;bool f=c.r>7.;float k=1.,n=n2(f?vP.xz*.8+uTime*.1:c.r>3.?vR.xy*2.3+vR.z*1.7:vec2(0));
 if(f){c.r-=8.;k=.12+1.15*smoothstep(.36,.66,n);}else if(c.r>3.){c.r-=4.;float d=dot(N,V);k=smoothstep(.05,.95,d)*smoothstep(.3,.85,n*.7+d*.42);N=normalize(N+vec3(0,1.1,0));}
 bool g=w>1.;float A=g&&!f?(w-1.)*k:g?w-1.:w*k;if(A<.004)discard;O=vec4(fog(g?c*mix(1.2,3.2,uNight):l1(c,N,1.)+c*uNight*.12,vP),A);}`;

/** вырезает разметку из общего шейдера в лёгкий */
export const makeLiteDecalFragment = (source, decalGlsl: string) => {
  const start = source.indexOf(' else if(m==5){');
  const end = source.indexOf('#elif defined(LM)', start);
  if (start < 0 || end < 0) {
    throw Error('PF_DEC');
  }
  return `in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;${decalGlsl}${liteLightGlsl}
void main(){${clipBelowGlsl}int m=vM;if(m==25){O=vec4(fog(vec3(.012,.013,.016)+uAmbT*.02,vP),min(1.,vT.x*1.5)*clamp((1.-abs(vT.y))/max(fwidth(vT.y),1e-4),0.,1.));return;}
 float pa=length(dFdx(vP)),pb=length(dFdy(vP)),px=max(pa,pb),kl=1.,km=0.,A=1.;vec3 N=normalize(vN),c=lin(vK.rgb),mc=vec3(0);bool wg=true;if(abs(N.y)>.7)px=min(px,1.6*sqrt(pa*pb));
 if(m==35){if(N.y<.5)discard;float d=length(vT)*.55;c=vec3(.07);A=smoothstep(.4+px,.39,d);}
${source.slice(start, end)}
 O=vec4(fog(l1(c,N,1.)*kl+mc*km*mix(uAmbB,uHr2,.6)*.7,vP),A);}`;
};

export const liteCorniceFragment = `in vec3 vP;in vec2 vU;flat in vec4 vD;flat in vec4 vC;flat in vec4 vF;flat in vec3 vN;flat in float vA;out vec4 O;${liteLightGlsl}
void main(){${clipBelowGlsl}vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,uCam-vP)<0.)N=-N;float px=max(length(dFdx(vP)),length(dFdy(vP))),t=vU.y-vD.z;vec3 c=mix(lin(vC.rgb),vec3(.78,.75,.68),.55)*.9;
 if(t>.002)c=lin(vec3(.47,.46,.45));else if(vP.y>vD.z-1.){c*=mix(1.,.62,smoothstep(-.42,-.8,t)*.6);bool st=(int(vF.x)&4)!=0;if(st&&t>-.67&&t<-.56)c*=1.-.5*step(.55,fract(vU.x/.15))*smoothstep(.06,.02,px);else if(st&&t>-.55&&t<-.33&&px<.14&&fract(vU.x/.46)>.43)c*=.5;}
 c=mix(c,vec3(.9,.93,1.),uWinter*smoothstep(.6,.9,N.y));O=vec4(fog(l1(c,N,1.)*.85,vP),1);}`;

export const liteWaterFragment = `in vec3 vP;in vec4 vW;out vec4 O;uniform sampler2D uRefl,uRip;uniform vec4 uSt;uniform mat4 uMVP;uniform float uPx;${liteLightGlsl}
void main(){vec3 V=uCam-vP;float d=length(V);V/=d;vec2 p=vec2(vP.x,-vP.z);float t=uTime,fp=d*uPx/max(abs(V.y),.06);
 vec2 g=((texture(uRip,p/13.-vec2(t*.05,t*.02)).rg-.5)*.4+(texture(uRip,p.yx*vec2(1,-1)/4.3+vec2(t*.13,t*.05)).gr-.5)*.32+(texture(uRip,p/41.-vec2(t*.021,t*.009)).rg-.5)*.2)*(uWinter>.5?.3:.62);
 vec3 N=normalize(vec3(-g.x,1.,g.y)),r=reflect(-V,normalize(mix(vec3(0,1,0),N,.35+.4/(1.+d*.02))));r.y=abs(r.y)+.004;float F=.02+.98*pow(1.-max(dot(N,V),.02),4.2)/(1.+.5*smoothstep(1.,20.,fp));
 vec3 s=sky(r);if(uSt.w>.5){vec4 q=uMVP*vec4(r,0.);vec2 u=clamp(q.xy/max(q.w,.001)*.5+.5,.003,.997);s=min(texture(uRefl,u).rgb,vec3(14.));}
 vec3 c=mix(mix(vec3(.018,.027,.025),vec3(.07,.058,.04),uSt.y)*(uAmbT*1.1+uSunC*(.12+max(uSun.y,0.))*.8),s,F);if(uWinter>.5)c=mix(c,l1(vec3(.6,.66,.72),vec3(0,1,0),1.),smoothstep(.36,.5,texture(uRip,p/29.).b*.5+texture(uRip,p/57.+.6).b*.5)*.8);
 vec3 H=normalize(V+uSun);vec2 e=vec2(-H.x,-H.z)/H.y+vec2(-g.x,g.y);c+=uSunC*min(exp(-dot(e,e)*60.)*2.,6.)*step(0.,uSun.y)*(.02+.6*pow(1.-max(dot(V,H),0.),5.));O=vec4(fog(c,vP),1);}`;

/** облака для лёгкой графики */
export const liteCloudDomeFragment = `in vec2 vU;out vec4 O;uniform vec4 uK0,uK1;uniform vec3 uO;
// s \u2014 \u043A\u043B\u0435\u0442\u043A\u0430 \u0448\u0443\u043C\u0430 \u0432 \u043C\u0435\u0442\u0440\u0430\u0445, fp \u2014 \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0435\u0442\u0440\u043E\u0432 \u0432 \u0442\u043E\u0447\u043A\u0435 \u043A\u0443\u043F\u043E\u043B\u0430: \u0434\u0430\u043B\u044C\u0448\u0435 \u0431\u0435\u0440\u0451\u043C \u0443\u043C\u0435\u043D\u044C\u0448\u0435\u043D\u043D\u0443\u044E \u043A\u043E\u043F\u0438\u044E, \u0438\u043D\u0430\u0447\u0435 \u043A\u0440\u0430\u0439 \u043E\u0431\u043B\u0430\u043A\u0430 \u0438\u0434\u0451\u0442 \u0433\u0440\u0435\u0431\u0451\u043D\u043A\u043E\u0439
float fp=1.;vec4 nq(vec2 p,float s,float o){return textureLod(uMt,vec3((p/s+o)*.0625,13.),max(0.,log2(fp*16./s)));}
float dc(vec2 p,float h){float a=nq(p,1350.,0.).b,w=nq(p,7000.,3.3).b,e=nq(p+vec2(h*900.,-h*1300.),430.,0.).r,n=nq(p,2600.,7.).r;return mix(a*.5+n*.3,n*.8,uK1.x)+e*.2+(w-.5)*.22*(1.-uK1.x)+uK0.z*mix(.62,.95,uK1.x)-.8-h*h*mix(.2,.05,uK1.x);}
void main(){vec2 q=(vU-.5)/.49;float r2=dot(q,q);if(r2>1.06){O=vec4(0);return;}vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);d.y=max(d.y,.012);d=normalize(d);
 float cs=dot(d,uSun),lo=smoothstep(.42,.08,uSun.y)*(1.-uNight),Tr=1.,tm=0.;vec3 L=vec3(0),S=normalize(vec3(uSun.x,max(uSun.y,.13),uSun.z));
 vec3 sc=uSunC*mix(vec3(1),vec3(1.12,.86,.66),lo)*mix(vec3(1),vec3(.27,.34,.5),uNight)*(1.-uK1.w*.75),aT=(mix(uAmbT,uZen,.35)*.95+uHor*.15)*(1.-.45*uNight),aB=(uAmbB*.55+uHor*.34)*(1.-uK1.w*.35)*(1.-.35*uNight)+vec3(1.,.62,.42)*uNight*uNight*.012;
 float ph=.5+.55*pow(max(cs,0.),6.),H=(uK0.y-uK0.x)*.6*clamp(d.y*4.,.12,1.);/* \u0443 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430 \u0441\u043B\u043E\u0438 \u0441\u0445\u043E\u0434\u044F\u0442\u0441\u044F, \u0438\u043D\u0430\u0447\u0435 \u0432\u0438\u0434\u043D\u044B \u0441\u0442\u0443\u043F\u0435\u043D\u044C\u043A\u0438 */
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));/* \u0441\u0434\u0432\u0438\u0433 \u0441\u043B\u043E\u0451\u0432 \u043E\u0442 \u0442\u043E\u0447\u043A\u0438 \u043A \u0442\u043E\u0447\u043A\u0435: \u043A\u0440\u0430\u0439 \u043E\u0431\u043B\u0430\u043A\u0430 \u043F\u0443\u0448\u0438\u0441\u0442\u044B\u0439, \u0430 \u043D\u0435 \u0433\u0440\u0435\u0431\u0451\u043D\u043A\u043E\u0439 */
 for(int i=0;i<14;i++){float h=(float(i)+.3+.4*j)*.0714,t=(uK0.x+H*h-uO.y)/d.y;vec2 p=uO.xz+d.xz*t;fp=t*.0022/d.y;float a=smoothstep(0.,.13+.1*uK1.x+min(fp*.0002,.12),dc(p,h))*smoothstep(38000.,16000.,t);if(a<.004)continue;
  float o=max(dc(p+S.xz/max(S.y,.35)*420.,h+.22),0.),l=exp(-o*19.);vec3 c=mix(aB,aT,h*.9+.1)*(.55+.5*h)+sc*(l*ph*mix(.6,1.3,h)+.07)*.9;a*=mix(.39,.53,uK1.w);L+=Tr*a*c;tm+=Tr*a*t;Tr*=1.-a;}
 if(Tr<.999){float k=1.-exp(-tm/(1.-Tr)*(3.1e-5+uFog*.12));L=mix(L,sky(d)*(1.-Tr),k);}
 if(uK1.z>.01){float t=(8200.-uO.y)/d.y;vec2 p=uO.xz*.6+d.xz*t,a=vec2(p.x*.85+p.y*.53,p.y*.85-p.x*.53);fp=t*.002;/* z \u2014 \u043A \u0437\u0435\u043D\u0438\u0442\u0443: \u0442\u0430\u043C \u0442\u043E\u0442 \u0436\u0435 \u043C\u0430\u0437\u043E\u043A \u0432\u0438\u0434\u0435\u043D \u0441\u043D\u0438\u0437\u0443 \u0432\u043E \u0432\u0441\u044E \u0434\u043B\u0438\u043D\u0443, \u043F\u043E\u043B\u043E\u0441\u044B \u0441\u0445\u043E\u0434\u0438\u043B\u0438\u0441\u044C \u0432\u0435\u0435\u0440\u043E\u043C. \u041C\u0430\u0437\u043E\u043A \u043A\u043E\u0440\u043E\u0447\u0435, \u043F\u0440\u044F\u043C\u0435\u0435 \u0438 \u0431\u043B\u0435\u0434\u043D\u0435\u0435 */float z=smoothstep(.3,.75,d.y);a.y+=(nq(p,9000.,0.).b-.5)*mix(6000.,2200.,z);float f=mix(nq(a*vec2(.173,1.),2600.,0.).r*.6+nq(a*vec2(.154,1.),800.,.4).r*.4,nq(a*vec2(.42,1.),2600.,0.).r*.6+nq(a*vec2(.4,1.),800.,.4).r*.4,z),k=smoothstep(.45,.85,f+(nq(p,16000.,.7).b-.5)*.7)*uK1.z*mix(.75,.42,z)*smoothstep(80000.,30000.,t);
  vec3 c=mix(uSunC*.23+uAmbT*.35+uHor*.12,sky(d),1.-exp(-t*1.4e-5));L+=Tr*k*c;Tr*=1.-k;}
 /* \u0431\u0430\u0439\u0442 \u043D\u0430 \u0446\u0432\u0435\u0442: \u0431\u0435\u0437 \u0434\u0440\u043E\u0436\u0438 \u0432 \u043F\u043E\u043B\u0441\u0442\u0443\u043F\u0435\u043D\u0438 \u043D\u0430 \u0440\u043E\u0432\u043D\u043E\u043C \u0432\u0438\u0434\u043D\u044B \u043A\u043E\u043B\u044C\u0446\u0430 */O=vec4(sqrt(clamp(L*.125,0.,1.))+(j-.5)/255.,1.-Tr);}`;

export const basicDecalFragment = `in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;
void main(){int m=vM;if(m==25){O=vec4(fog(vec3(.012,.013,.016)+uAmbT*.02,vP),min(1.,vT.x*1.5)*clamp((1.-abs(vT.y))/max(fwidth(vT.y),1e-4),0.,1.));return;}
 float px=max(length(dFdx(vP)),length(dFdy(vP))),W=0.;px=min(px,1.6*sqrt(length(dFdx(vP))*length(dFdy(vP))));vec3 c=vec3(.5,.5,.48);
 if(m==5){float w=.075+px*.3,ln=max(floor(vK.r*25.5+.5),1.);int bt=int(vK.g*255.+.5);float lw=((bt&16)!=0?vK.b*255./(8.*ln):3.4),p=vT.y/lw+ln*.5,id=floor(p+.5),e=abs(p-id)*lw;if(id<.5||id>ln-.5)discard;bool mid=vK.g<=.5&&abs(id-((bt&16)!=0?float(bt&15):ln*.5))<.3;int mode=int(vK.r*255.+.5)%10;bool customLine=mode==2||(mode==1&&mid);if(customLine)discard;W=smoothstep(w+px*.4,w-px*.4,e)*step(fract(vT.x/(mid?9.:12.)),mid?.66:.33)*smoothstep(.45,.15,px);}
 else if(m==60){c=vec3(.86,.86,.82);W=.96*(1.-smoothstep(125.,275.,length(uCam-vP)));}
 else if(m==61){float f=abs(fract(vT.y)-.5);
  c=vT.x>.5 && mod(floor(vT.y),2.)>.5 ? vec3(.79,.55,.09) : vec3(.85,.85,.82);
  float band=1.-smoothstep(.20,.29,f);W=band*.96*(1.-smoothstep(125.,275.,length(uCam-vP)));}
 else if(m==6){W=smoothstep(.02+px,.0,abs(fract(vT.y)-.5)-.25)*(smoothstep(.5,.2,px)*.8+.2)*.8;c=mod(floor(vT.y),2.)>.5?vec3(.65,.5,.12):vec3(.66);}
 else if(m==7||m==13){W=smoothstep(.04+px*.5,.03,abs(abs(vT.y)-.76))*smoothstep(.6,.2,px);c=m==7?vec3(.12,.13,.14):vec3(.2);}
 else discard;
 W*=(.62+.45*nz(vP.xz*.9).r)*(1.-uWinter*.45);if(W<.03)discard;O=vec4(fog(litS(c,vec3(0,1,0),1.,1.,lamps(vP,vec3(0,1,0))),vP),W);}`;

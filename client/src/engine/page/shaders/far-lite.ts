// @ts-nocheck
import { commonLibGlsl } from './common.ts';
import { wallFragment } from './wall.ts';
import { genericFragment } from './main.ts';

const extractGlslFunction = (source: string, signature: string) => {
  const start = source.indexOf(signature);
  if (start < 0) {
    throw Error('pho_far: ' + signature);
  }
  let i = source.indexOf('{', start);
  let depth = 0;
  for (; i < source.length; i++) {
    if (source[i] == '{') {
      depth++;
    } else if (source[i] == '}' && !--depth) {
      break;
    }
  }
  return (
    source.slice(start, i + 1) +
    `
`
  );
};

const pickFacadeFunction = (signature: string) => extractGlslFunction(wallFragment, signature);

const pickDetailFunction = (signature: string) => extractGlslFunction(genericFragment, signature);

const pickCommonFunction = (signature: string) => extractGlslFunction(commonLibGlsl, signature);

const sliceBetween = (source, fromMarker: string, toMarker: string) => source.slice(source.indexOf(fromMarker), source.indexOf(toMarker));

const vertexLightingChunk = `
#define PHL
float sk_=1.,sp_=0.;vec3 gi_=vec3(0);
${pickCommonFunction('float h1(float p)')}${pickCommonFunction('float h2(vec2 p)')}${pickCommonFunction('vec3 lin(vec3 c)')}${pickCommonFunction('vec3 sky(vec3 d)')}${pickCommonFunction('void amb_(vec3 P,vec3 N)')}${pickCommonFunction('vec3 lamps0(vec3 P,vec3 N)')}${pickCommonFunction('vec3 env(vec3 r)')}
float pm_(mat4 m){return length(vec3(m[0].x,m[1].x,m[2].x));}
// \u0434\u044B\u043C\u043A\u0430 fog() \u043F\u043E \u0447\u0430\u0441\u0442\u044F\u043C: \u0434\u043E\u043B\u044F \u0438 \u0446\u0432\u0435\u0442
float fogK(vec3 P,out vec3 c){vec3 v=P-uCam;float d=length(v);v/=d;float o=d*uFog*exp(-max(uCam.y,0.)/1300.),a=max(uCam.y,-3.)*uHz.y,b=max(P.y,-3.)*uHz.y,q=b-a;o+=o*o*.3+d*uHz.x*smoothstep(0.,90.,d)*(abs(q)<.02?exp(-a):(exp(-a)-exp(-b))/q);c=sky(normalize(vec3(v.x,max(v.y,.015),v.z)))+uSunC*uHz.z*pow(max(dot(v,uSun),0.),8.);return exp(-o);}
vec3 ambL(vec3 N){return(mix(uAmbB,uAmbT,N.y*.5+.5)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*sk_+gi_;}
`;

const cloudUniformDeclarations = commonLibGlsl.match(/uniform[^;]*uCl[^;]*;/g) || [];

const vertexShadowFragmentChunk = `flat in vec3 fS;float shF(vec3 P,vec3 N){if(uShm<.5)return 1.;vec3 q=(uM0*vec4(P+N*fS.x,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.)return(textureLod(uS0,vec3(q.xy+vec2(.6,.25)*.0007,q.z),0.)+textureLod(uS0,vec3(q.xy-vec2(.6,.25)*.0007,q.z),0.))*.5;
 q=(uM1*vec4(P+N*fS.y,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.)return textureLod(uS1,q,0.);q=(uM2*vec4(P+N*fS.z,1)).xyz;float m=max(abs(q.x-.5),abs(q.y-.5));return m<.49&&q.z<1.?mix(textureLod(uS2,q,0.),1.,smoothstep(.4,.49,m)):1.;}
`;

const shadowOffsetVertexChunk = `flat out vec3 fS;vec3 off_(){return max(uTx.xyz,1.15/vec3(pm_(uM0)*float(textureSize(uS0,0).x),pm_(uM1)*float(textureSize(uS1,0).x),pm_(uM2)*float(textureSize(uS2,0).x)));}
`;

const facadeLayoutChunk =
  sliceBetween(wallFragment, 'float H,L,st', '// жилые дома') +
  `float ty,v7=0.;bool bay,tw,en;
` +
  pickFacadeFunction('bool stc(float i)') +
  sliceBetween(wallFragment, 'float k_=0.,rs_', 'void winK') +
  `
vec3 win1(){float b=bw*.5;if(ty>.5)return bay?vec3(b-.07,0.,fh-.17):ty==7.?v7==1.||v7==3.?vec3(bw*.42,.3,fh-.7):v7==2.?vec3(bw*.34,.4,2.1):v7==4.?vec3(bw*.44,.9,1.65):vec3(.88,.55,1.75):tw?vec3(.7,.85,sd>.4&&ty!=5.?1.45:0.):ty==3.?vec3(bw*.43,.8,1.5):vec3(ty==5.?.92:ty<4.?.76:.85,.85,1.47);
 if(k_>0.)return st==4.?k_==1.?vec3(bw*.47,.2,2.35):k_==2.?vec3(b-.02,.9,fh-.92):vec3(bw*.42,.9,fh-1.7):st==5.?k_==7.?vec3(b-.03,0.,fh):k_==2.?vec3(b,fh-2.6,ehs>.35?1.3:0.):vec3(bw*.4,1.4,fh*.55):st==7.?k_==1.?vec3(min(1.3,bw*.42),.02,2.25):k_==2.?vec3(.55,.3,1.4):k_==3.?vec3(bw*.44,.85,H-1.75):vec3(b-.03,0.,fh):vec3(min(.55,bw*.28),.75,1.4);
 if(old)return arc?vec3(bw*.33,.35,fh*.74):vec3(min(st==6.?.85:wk,bw*.3),.72,fh*(st==6.?.6:hk-.03));
 return st==2.?vec3(.82,.85,1.45):st==3.?vec3(bw*.4,.6,1.85):st==4.?vec3(bw*.47,.55,fh-.8):st==5.?vec3(bw*.34,1.4,fh*.55):st==8.?nf<4.?vec3(min(1.05,bw*.35),.8,min(1.75,fh-1.)):vec3(.75,.85,1.45):st==7.?vec3(.5,.5,0.):vec3(min(.65,bw*.26),.9,1.4);}
`;

/** вершинный шейдер упрощённых фасадов */
export const farFacadeVertex = `${cloudUniformDeclarations.join('')}${vertexLightingChunk}${shadowOffsetVertexChunk}${pickCommonFunction('float cSh(vec3 P)')}vec4 vD,vF;${facadeLayoutChunk}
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
 // \u0446\u0432\u0435\u0442 \u0441\u0442\u0435\u043D\u044B, \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u044D\u0442\u0430\u0436\u0430 \u0438 \u043F\u043E\u044F\u0441\u0430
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
 // \u0441\u0432\u0435\u0442 \u0438 \u0434\u044B\u043C\u043A\u0430
 amb_(P,N);vec3 l0=lamps0(P,N),A=ambL(N)+l0,Fc,rv=env(reflect(-V,N));float f=fogK(P,Fc),nl=max(dot(N,uSun),0.)*cSh(P);if(y0<1.)A+=uSunC*max(.3-.7*dot(uSun,N),0.)*vec3(.135,.106,.073)*(old?1.:.45);if(gold)A=rv*1.4;
 float gl=.17+.55*pow(1.-max(dot(V,N),0.),4.5);vG=vec4(mix(vec3(.05,.047,.042)*(uAmbT*1.5+uSunC*.12),rv,gl)*f,(1.-gl)*f);
 vA=vec4(A*f,nl*f);vE=vec4(Fc*(1.-f),0.);vS_=P;fN=N;fS=off_();vU=vec2(s*L,y-(y0<1.?0.:y0));
 fW=vec4(w,old&&street&&!yard?(st==6.?.55:shop?.36:sd>.7?.16:.05):st==11.?-1.:0.);fL=w0;fG=vec4(bw,fh,bs,nf);fO=vec4(wh,sy+hh*.5,hh*.5,wa);fX=vec4(sd,ehs,y0<1.?(street||!old?.86:.66):1.,ty<2.5&&ty>.5&&!tw&&!bay&&sd>.1&&L>14.?(en?2.:1.):0.);if(hh<=0.)fO.w=0.;}`;

export const farFacadeFragment = `${vertexShadowFragmentChunk}
in vec4 vA,vE,vG;in vec3 vS_;in vec2 vU;flat in vec3 fN;flat in vec4 fW,fG,fO,fB,fR,fX;flat in vec3 fL;out vec4 O;
vec3 bpal(float h){return h<.3?vec3(.5,.49,.46):h<.45?vec3(.2,.3,.38):h<.58?vec3(.24,.33,.24):h<.7?vec3(.5,.42,.26):h<.8?vec3(.38,.2,.14):h<.9?vec3(.6,.6,.58):vec3(.3,.31,.32);}
void main(){float v=vU.y-fG.z;vec2 g=vec2(vU.x/fG.x,v/fG.y),id=floor(g),c=vec2((g.x-id.x-.5)*fG.x,(g.y-id.y)*fG.y),e=fwidth(vU)+.01;
 vec3 w=id.y<1.?fL:fW.rgb;float in_=step(0.,id.y)*step(id.y,fG.w-1.);
 if(fB.a>0.&&c.y>fR.x&&c.y<fR.y&&mod(id.x+floor(fX.x*5.),fR.z)<fR.w)w=mix(w,fB.rgb,fB.a*in_);
 if(fX.w>.5&&id.y>0.&&c.y<.98&&abs(c.x)<1.4){float m=mod(id.x,6.);if(m==4.||m==2.-fX.w)w=mix(w,bpal(h2(vec2(id.x*3.+fX.x*91.,id.y)))*.95,in_);}
 vec2 a=clamp((fO.xz-abs(c-vec2(0.,fO.y)))/e+.5,0.,1.);float k=mix(a.x*a.y,fO.w,smoothstep(.35,1.1,max(e.x,e.y)/min(fG.x,fG.y)*2.))*in_*step(1e-4,fO.w);
 vec3 fr_=vec3(0);float fk=0.;if(e.x<.14&&in_>.5&&fO.w>0.){vec2 q=c-vec2(0.,fO.y),h=fO.xz,o=abs(q)-h;float d=max(o.x,o.y),n=smoothstep(.14,.05,e.x),z=min(min(-d,abs(q.x)),abs(q.y-h.y*.36));fr_=mix(vec3(.62,.6,.55),w*.55,.35);fk=smoothstep(.055+e.x,.055-e.x*.5,z)*n*step(d,0.);w*=1.+.16*n*smoothstep(.2+e.x,.2-e.x,d)*step(0.,d);w*=1.-.35*n*smoothstep(.09,.0,abs(q.y+h.y+.07));}
 if(e.x<.14&&id.y<1.&&fX.z>.8&&v>0.){float m=abs(fract(v/.46)-.5)*.92;w*=1.-.2*smoothstep(.41,.46,m)*smoothstep(.12,.04,e.x);}
 float ao=mix(fX.z,1.,smoothstep(0.,8.,vU.y)),S=vA.w>0.?shF(vS_,fN):0.;vec3 l=vA.rgb*ao;
 if(uNight>.5&&fW.a!=0.){float cs;if(fW.a>0.){cs=cos(3.14159*vU.x/fG.x);cs*=cs;cs=1.5*mix(cs*cs*cs*cs,cs,smoothstep(1.,15.,vU.y));l+=vec3(1.,.72,.4)*uNight*fW.a*(.14+cs)*(exp(-vU.y*.085)+.07)*vG.a;}else{cs=.5+.5*cos(vU.x*.63);l+=vec3(1.,.7,.42)*uNight*.42*(.3+cs*cs)*(exp(-vU.y*.17)+.12)*vG.a;}}
 vec3 q=w*(uSunC*(vA.w*S)+l),gl=vG.rgb;
 if(uNight>.05&&k>.0){float r=h2(vec2(id.x+fX.y*71.,id.y+fX.x*131.)),r2=fract(r*37.7);gl+=mix(vec3(1.,.5,.17),mix(vec3(1.,.7,.38),vec3(.72,.85,1.),step(.9,r2)),fract(r*3.3))*(uNight*2.*(.35+.8*r2)*.95*vG.a*step(liv(r),uLit*.95));}
 O=vec4(fog_(mix(q,mix(gl,fr_*(uSunC*(vA.w*S)+l),fk),k)),1);}`.replace(/fog_\((.*),k\)\)/, '$1,k)+vE.rgb');

export const farDetailVertex = `${cloudUniformDeclarations.join('')}${vertexLightingChunk}${shadowOffsetVertexChunk}${pickCommonFunction('float cSh(vec3 P)')}${pickCommonFunction('float spec1(vec3 N,vec3 V,float ro,float f0)')}${pickCommonFunction('vec3 metalE(vec3 c,vec3 N,vec3 r,vec3 e,float S,vec3 L)')}${pickCommonFunction('vec3 metalS(vec3 c,vec3 N,vec3 V,float ro,float S,vec3 L)')}
in vec4 aP;in vec4 aN;in vec4 aK;in vec2 aT;uniform mat4 modelMatrix,uVP,uMat;uniform float uS;
out vec4 vA,vE,vK;out vec3 vP,vN;flat out int vM;
void main(){vec4 w=uMat*vec4(aP.xyz*uS,1);vec3 P=w.xyz+modelMatrix[3].xyz,N=normalize(mat3(uMat)*aN.xyz),V=normalize(uCam-P);int m=int(aP.w+.5);vM=m;m&=63;vK=aK/255.;vec3 k=lin(vK.rgb);
 if((m==29||m==34&&aK.b<111.)&&uWinter>.5||m==30&&uWinter<.5||m==32&&uNight<.5||m==31||m==25)P=uCam;
 gl_Position=uVP*vec4(P,1);amb_(P,N);vec3 A=ambL(N)+lamps0(P,N),Fc,E=vec3(0);float f=fogK(P,Fc),nl=max(dot(N,uSun),0.)*cSh(P),ro=m==3?.7-.7*uWinter:m==9||m==15||m==29?.5:m==2?.6:0.,sp=0.;
 if(ro>.02){float e=exp2(-9.28*max(dot(N,V),0.)),R=.045+max(1.-ro-.045,0.)*e*(1.-ro);sp=spec1(N,V,ro,.045);sp/=1.+sp*ro*7.;E=env(normalize(reflect(-V,N)+N*ro*ro))*R;}
 if(uWet>.01&&(m==3||m==2))E+=env(reflect(-V,N))*uWet*.35*pow(1.-max(dot(N,V),0.),3.);
 if(m==11){E=metalS(vec3(1.,.66,.22)*.97,N,V,.06,1.,A);k=vec3(0);sp=0.;}if(m==34){E+=k*uNight*1.9;k*=.8;}if(m==14)A*=.55;
 if(m==9||m==14||m==15||m==29)k*=.93;if(m==2)k*=mix(.51,.12,smoothstep(-.9,-2.3,P.y));if(m!=11&&m!=34)k*=1.-.22*uWet;
 vK.rgb=k;if(m==1||m==12)f=1.;vA=vec4(A,nl)*f;vE=vec4(E*f+Fc*(1.-f),sp*f);vP=P;vN=N;fS=off_();}`;

/** фрагментный шейдер упрощённой мелочи */
export const farDetailFragment = `${vertexShadowFragmentChunk}
in vec4 vA,vE,vK;in vec3 vP,vN;flat in int vM;out vec4 O;uniform sampler2D uRas;uniform mat4 modelMatrix;
float n2t(vec2 p){return nz(p).b;}float fbt(vec2 p){return nz(p).r;}
#define n2 n2t
#define fbm fbt
vec2 dX_,dY_;${pickDetailFunction('float jn(float x')}${pickDetailFunction('float jn2(vec2 q')}${pickDetailFunction('vec3 palace(')}${pickDetailFunction('vec3 slab(')}
/* \u0437\u0435\u0440\u043D\u043E \u0430\u0441\u0444\u0430\u043B\u044C\u0442\u0430 \u043F\u043E\u0434 \u043D\u043E\u0433\u0430\u043C\u0438: \u0441\u043B\u0430\u0431\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u043A\u043E\u0440\u043E\u0442\u043A\u043E\u0439 \u0437\u0435\u043C\u043B\u0451\u0439 \u0440\u0438\u0441\u0443\u0435\u0442 \u0438 \u0431\u043B\u0438\u0436\u043D\u044E\u044E */float gr3(vec2 z,float px){if(px>.06)return 1.;vec4 t=mtg(3.,z*.5,dX_*.5,dY_*.5);return mix(1.,1.18*(.42+1.35*t.w)*(.5+.5*t.z),smoothstep(.06,.02,px));}
/* \u043F\u043E\u043B\u043D\u044B\u0439 \u0430\u0441\u0444\u0430\u043B\u044C\u0442 \u0440\u044F\u0434\u043E\u043C \u0442\u0435\u043C\u043D\u0435\u0435 \u043D\u0430 \u0447\u0435\u0442\u0432\u0435\u0440\u0442\u044C: \u0431\u0435\u0437 \u044D\u0442\u043E\u0433\u043E \u043F\u043E \u0433\u0440\u0430\u043D\u0438\u0446\u0435 \u043A\u043B\u0435\u0442\u043A\u0438 \u0448\u0451\u043B \u0441\u0432\u0435\u0442\u043B\u044B\u0439 \u0448\u0430\u0433 */float as3(float px){return mix(1.,.72,smoothstep(.9,.15,px));}
/* \u0414\u0432\u043E\u0440\u0446\u043E\u0432\u0430\u044F \u0440\u044F\u0434\u043E\u043C \u2014 \u0442\u0435 \u0436\u0435 \u043A\u0430\u043C\u043D\u0438, \u0440\u043E\u0437\u043E\u0432\u044B\u0435 \u0438 \u0441\u0435\u0440\u044B\u0435, \u0442\u043E \u0436\u0435 \u0437\u0435\u0440\u043D\u043E \u0438 \u043F\u044F\u0442\u043D\u0430, \u0447\u0442\u043E \u0443 \u043F\u043E\u043B\u043D\u043E\u0439 (palW \u0432 ground.js): \u0438\u043D\u0430\u0447\u0435 \u043F\u043E\u0441\u0440\u0435\u0434\u0438 \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u0441\u0442\u043E\u0438\u0442 \u0448\u043E\u0432 */
vec3 pal3(vec2 w,float px,inout float k){vec3 c=palace(w,px);k=1.;c*=1.-.35*smoothstep(.35,.7,nz(w*.5).b*nz((w+40.)*.09).b*1.7);if(px>.07)return c;vec2 q=mat2(.809,.588,-.588,.809)*w*vec2(5.2,7.6);q.x+=.5*mod(floor(q.y),2.);q=floor(q);
 float fd=smoothstep(.07,.018,px),r=h2(q+3.),b=smoothstep(.2,.27,c.r);c*=mix(1.,.72+.56*r,fd*(1.-b));c=mix(c,c*vec3(1.25,.95,.86),step(.85,r)*fd*.7);vec4 g=mtg(2.,(w+q*.37)/1.5,dX_/1.5,dY_/1.5);return c*mix(.8,(.5+g.w)*(.6+.4*g.z),smoothstep(.07,.05,px));}
float sn3(vec2 z){return .8*smoothstep(.34,.56,nz((z+20.)*.35).r);}
void main(){vec3 c=vK.rgb;vec2 z=vP.xz;int m=vM&63;float ny=vN.y;dX_=dFdx(z);dY_=dFdy(z);float px=max(length(dX_),length(dY_));px=min(px,1.6*sqrt(length(dX_)*length(dY_)));
 if(m==1||m==12){vec2 r_=z-modelMatrix[3].xz;vec3 t=texture(uRas,vec2(r_.x/500.,1.+r_.y/500.)).rgb;vec4 b=nz(z*.09),b2=nz(z*.017+4.);float n=(nz(z*3.3).b-.5)*.17;vec3 w=smoothstep(.32,.68,t+n*vec3(1,0,1)*step(.02,t)*step(t,vec3(.98)));w.g=smoothstep(.44,.56,t.g);w.r=min(w.r,1.-w.g);float g=w.r,a=w.g,s=w.b,tt=g+a+s;
  vec3 ps=vec3(.2,.192,.184)*.93*(.8+.4*b.r);float k_=1.,rr=length(z);if(px<1.2&&t.g<.9){if(px<.5&&rr>160.)ps=slab(z,px);if(rr<175.)ps=mix(ps,pal3(m==12&&uCam.y>.5?mix(z,uCam.xz,.15/uCam.y)/* \u044D\u0442\u0430 \u0437\u0435\u043C\u043B\u044F \u043D\u0430 15 \u0441\u043C \u043D\u0438\u0436\u0435 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0439: \u043A\u0430\u043C\u043D\u0438 \u0441\u0442\u0430\u0432\u0438\u043C \u0442\u0443\u0434\u0430, \u0433\u0434\u0435 \u043E\u043D\u0438 \u043B\u0435\u0436\u0430\u0442 \u0443 \u0441\u043E\u0441\u0435\u0434\u043D\u0435\u0439 */:z,px,k_),smoothstep(175.,160.,rr));}if(px<.12&&rr>160.){float f=nz(z*2.3).b;k_=mix(1.,.62+.76*f,smoothstep(.12,.04,px)*(1.-.7*smoothstep(.05,.02,px)));}
  if(a>.01)k_*=mix(1.,gr3(z,px)*as3(px),a);
  c=mix(ps,vec3(.115,.113,.112),smoothstep(.45,.6,b2.r)*smoothstep(1000.,1250.,length(z-vec2(300.,150.))));
  if(tt>.01){vec3 G=mix(vec3(.05,.076,.021),vec3(.092,.112,.036),b.r);G=mix(G,vec3(.125,.115,.05),.25*b.b)*.97;G=mix(G,vec3(.72,.77,.86)*.95,uWinter);c=mix(c,(vec3(.24,.19,.13)*.95*s+vec3(.112,.112,.111)*(.7+.6*b.r)*a+G*g)/tt,smoothstep(0.,.55,tt));}
  if(uWinter>0.){vec3 w_=vec3(.62,.665,.745)*(.76+.4*b.r);float q=smoothstep(.3,.12,px),s_=nz((z+20.)*.35).r;/* \u0440\u044F\u0434\u043E\u043C \u2014 \u0441\u043D\u0435\u0433 \u043F\u043E\u043B\u043D\u043E\u0439 \u0437\u0435\u043C\u043B\u0438: \u0441\u0432\u0435\u0442\u043B\u0435\u0435 \u0438 \u043C\u0435\u043B\u044C\u0447\u0435 \u043F\u044F\u0442\u043D\u0430\u043C\u0438 */if(q>0.)w_=mix(w_,vec3(.79,.84,.92)*(.8+.32*nz(z*.5).r),q);c=mix(c*k_,w_*mix(k_,1.,q),uWinter*mix(mix(.88,.7+.3*smoothstep(.3,.55,s_),q),.8*smoothstep(.34,.56,s_),a)/* \u043D\u0430 \u0430\u0441\u0444\u0430\u043B\u044C\u0442\u0435 \u0441\u043D\u0435\u0433 \u043F\u044F\u0442\u043D\u0430\u043C\u0438, \u043A\u0430\u043A \u0432\u0431\u043B\u0438\u0437\u0438 */);}else c*=k_;if(px<.12)c=mix(c,vec3(.25,.243,.232)*k_,smoothstep(.16,.05,abs(t.g-.47))*smoothstep(.12,.05,px)*(1.-.6*uWinter));c*=1.-.22*uWet;
  vec3 P=vP,N=vec3(0,1,0),L=lamps(P,N);c=litS(c,N,1.,shF(P,N)*cSh(P),L);
#ifdef PHL
  /* \u0434\u043E\u0436\u0434\u044C: \u043D\u0435\u0431\u043E \u0432 \u043C\u043E\u043A\u0440\u043E\u0439 \u043C\u043E\u0441\u0442\u043E\u0432\u043E\u0439, \u0440\u044F\u0434\u043E\u043C \u0441 \u043F\u043E\u043B\u043D\u044B\u043C \u0448\u0435\u0439\u0434\u0435\u0440\u043E\u043C (wet) */if(uWet>.01){vec3 V=normalize(uCam-P);float pu=smoothstep(.5,.6,nz(z*.13).r);c=mix(c,env(vec3(-V.x,max(V.y,.02),-V.z)),clamp((.02+.98*pow(1.-max(V.y,0.),5.))*mix(.62,1.,pu)+.1*pu,0.,1.)*(1.-g)*uWet);}
#endif
  O=vec4(fog(c,P),1);return;}
 if(m==3||m==4){vec4 b=nz(z*.22),b2=nz(z*.04+4.);
  if(m==3){float nw=step(vK.a,.97),rs=smoothstep(.49,.68,b2.b*.55+b.r*.35+.12-nw*.35);c*=.77*(.55+.75*b.r)*.92;c=mix(c,mix(vec3(.2,.075,.03),vec3(.1,.05,.032),b.g)*.95,rs*.85);c=mix(c,vec3(.86,.9,.98)*(.9+.15*b.r),uWinter*smoothstep(.25,.5,ny+(b.r-.5)*.3));}
  else{c*=.42*(.5+.75*b.r)*1.13;c=mix(c,c*vec3(1.9,1.8,1.65)+.012,smoothstep(.52,.6,b2.r+(b.g-.5)*.25)*.6);c*=1.-.45*smoothstep(.56,.62,b2.g+(b.r-.5)*.3);c=mix(c,vec3(.86,.9,.98)*(.8+.3*b.r),uWinter*.95);}}
 else if(m==0){bool sl=vK.r>.13;c=sl?vec3(.19,.182,.175):vec3(.112,.112,.111)*(.7+.6*nz(z*.09).r);if(px<.12)c*=mix(1.,.62+.76*nz(z*2.3).b,smoothstep(.12,.04,px)*(1.-.7*smoothstep(.05,.02,px)));
  if(ny>.7){/* \u0441\u0432\u0435\u0442 \u043F\u043E \u0442\u043E\u0447\u043A\u0430\u043C: \u0443 \u043F\u0440\u043E\u0435\u0437\u0436\u0435\u0439 \u0442\u0440\u0435\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u0438 \u0434\u043B\u0438\u043D\u043D\u0435\u0435 \u0444\u043E\u043D\u0430\u0440\u043D\u043E\u0433\u043E \u043F\u044F\u0442\u043D\u0430 */if(!sl)c*=gr3(z,px)*as3(px);if(uWinter>0.)c=mix(c,vec3(.55,.58,.66)*(.8+.4*nz(z*1.7).b),uWinter*(sl?.88:sn3(z)));c*=1.-.22*uWet;vec3 P=vP,N=vec3(0,1,0);O=vec4(fog(litS(c,N,1.,shF(P,N)*cSh(P),lamps(P,N)),P),1);return;}}
 else if(m==8){c=mix(vec3(.07,.088,.03),vec3(.085,.066,.043)*.95,smoothstep(-.75,-1.25,vP.y));c=mix(c,vec3(.7,.75,.84),uWinter*.6);}
 else if(uWinter>0.&&(m==9||m==14||m==15||m==2))c=mix(c,vec3(.83,.87,.95),uWinter*smoothstep(.55,.8,ny));
 /* 64 \u2014 \u043A\u0440\u044B\u0448\u043A\u0430 \u0432\u043C\u0435\u0441\u0442\u043E \u043A\u0440\u044B\u0448\u0438: \u043E\u043D\u0430 \u043D\u0438\u0436\u0435 \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0439 \u0438 \u043B\u0435\u0436\u0430\u043B\u0430 \u0431\u044B \u0432 \u0435\u0451 \u0442\u0435\u043D\u0438 */float S=vA.w+vE.w>0.?(vM>63?1.:shF(vP,vN)):0.;O=vec4(c*(uSunC*(vA.w*S)+vA.rgb)+uSunC*(vE.w*S)+vE.rgb,1);}`;

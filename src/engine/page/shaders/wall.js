import { buildingPaletteGlsl, clipDiscardGlsl } from './common.js';

export const wallVertex = `invariant gl_Position;
in vec4 aE,aY,aC,aF;uniform mat4 modelMatrix;uniform mat4 uVP;
out vec3 vP;out vec2 vU;flat out vec4 vD;flat out vec4 vC;flat out vec4 vF;flat out vec3 vN;flat out float vA;
void main(){vec4 e=aE*.05;float y0=aY.x*.05,y1=aY.y*.05;int i=gl_VertexID;vec2 d=e.zw-e.xy;float L=length(d);d/=L;vN=vec3(-d.y,0.,d.x);
#ifdef CORN
 int k=i/2;float s=float(i&1),st=aC.w;float o,h;bool top=k<8;
 float H=y1-y0,b=y0<1.?.6:0.;float fh0=st==6.?4.6:st==1.?3.5:3.7;float nf=max(1.,floor((H-1.-b)/fh0+.5)),fh=(H-1.-b)/nf;
 float P0[8]=float[8](0.,.12,.14,.42,.5,.5,.58,0.),P1[8]=float[8](-.95,-.85,-.55,-.38,-.3,-.1,0.,.05);
 float Q0[4]=float[4](0.,.13,.16,0.),Q1[4]=float[4](-.12,-.08,.1,.17);
 if(top){o=P0[k];h=y1+P1[k];}else{o=Q0[k-8];h=y0+b+fh+Q1[k-8];}
 int fi=int(aF.x);bool ok=(st==0.||st==1.||st==6.)&&fi<128&&H>4.&&(top||(nf>1.5&&y0<1.&&fi%8>=4));if(H<6.)o*=.5;
 if((fi&16)!=0)o*=.6;else if(st==0.)o*=.78+.34*fract(aF.y*.137);float ea=aF.z/60.*o,eb=aF.w/60.*o;vec2 p=mix(e.xy-d*ea,e.zw+d*eb,s)+vN.xz*o;
 vP=vec3(p.x,h,p.y)+modelMatrix[3].xyz;vU=vec2(s*L,h);
 if(!ok){gl_Position=vec4(2,2,2,1);return;}
#else
 float s=(i==1||i==2)?1.:0.,t=i>1?1.:0.;vec2 p=mix(e.xy,e.zw,s);float y=mix(y0<.5?-.3:y0,y1,t);float sh=fract(aY.w*.618)*.05;p+=vN.xz*sh+d*(s*2.-1.)*sh;vP=vec3(p.x,y,p.y)+modelMatrix[3].xyz;vU=vec2(s*L,y);
#endif
 vD=vec4(L,y0,y1,aY.w);vC=vec4(aC.rgb/255.,aC.w);vF=vec4(aF.x,aF.y/255.,aF.z,aF.w);vA=aY.z;gl_Position=uVP*vec4(vP,1);}`;

/** фасады: окна, витрины, двери, балконы */
export const wallFragment = `
// FAST \u2014 \u043F\u043E\u043B\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442 \u0434\u043B\u044F \u043B\u0451\u0433\u043A\u043E\u0439 \u0433\u0440\u0430\u0444\u0438\u043A\u0438: \u0447\u0442\u043E \u0441\u0447\u0438\u0442\u0430\u0442\u044C, \u0440\u0435\u0448\u0430\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u0441\u0431\u043E\u0440\u043A\u0435, \u0430 \u043D\u0435 \u0432 \u043A\u0430\u0436\u0434\u043E\u043C \u043F\u0438\u043A\u0441\u0435\u043B\u0435
#ifdef FAST
#define UF true
#elif defined(LITE)
#define UF (uFast>.5)
#else
#define UF false
#endif
${buildingPaletteGlsl}
in vec3 vP;in vec2 vU;flat in vec4 vD;flat in vec4 vC;flat in vec4 vF;flat in vec3 vN;flat in float vA;out vec4 O;uniform float uSsr;
float H,L,st,sd,fh,nf,bw,nb,bs,co,ehs;bool street,shop,nowin,yard,old;float ii,jj;
float wh,sy,hh;int kind; // 0 \u043E\u043A\u043D\u043E, 1 \u0432\u0438\u0442\u0440\u0438\u043D\u0430, 2 \u0434\u0432\u0435\u0440\u044C, 3 \u043B\u043E\u0434\u0436\u0438\u044F, -1 \u0433\u043B\u0443\u0445\u043E
bool arched,arc=false,rz=false,quo=false;float fw_,wk,hk,bs_;vec2 bT; // \u0440\u0438\u0437\u0430\u043B\u0438\u0442, \u0440\u0443\u0441\u0442 \u043D\u0430 \u0443\u0433\u043B\u0430\u0445; \u043D\u0430\u043B\u0438\u0447\u043D\u0438\u043A, \u0448\u0438\u0440\u0438\u043D\u0430 \u0438 \u0432\u044B\u0441\u043E\u0442\u0430 \u043E\u043A\u043D\u0430, \u043F\u043E\u044F\u0441 \u044D\u0442\u0430\u0436\u0430; \u0433\u043B\u0443\u0445\u043E \u0437\u0430 \u0431\u0430\u0448\u0435\u043D\u043A\u043E\u0439
// \u0436\u0438\u043B\u044B\u0435 \u0434\u043E\u043C\u0430: ty \u2014 \u0442\u0438\u043F (kind \u0432 worker.js), bay \u2014 \u0432\u044B\u043D\u043E\u0441\u043D\u0430\u044F \u043B\u043E\u0434\u0436\u0438\u044F, tw \u2014 \u0433\u043B\u0443\u0445\u043E\u0439 \u0442\u043E\u0440\u0435\u0446, dr \u2014 \u0431\u0430\u043B\u043A\u043E\u043D\u043D\u0430\u044F \u0434\u0432\u0435\u0440\u044C \u0441\u043B\u0435\u0432\u0430 \u043E\u0442 \u043E\u043A\u043D\u0430
float ty,xo,v7=0.;bool bay,tw,en,dr=false;vec3 sg7=vec3(0); // v7 \u2014 \u0432\u0438\u0434 \u043D\u043E\u0432\u043E\u0441\u0442\u0440\u043E\u0439\u043A\u0438, sg7 \u2014 \u0441\u0432\u0435\u0442 \u0432\u044B\u0432\u0435\u0441\u043E\u043A
// \u043E\u043A\u043D\u0430 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u0433\u043E\u0440\u044F\u0442 \u0432\u0441\u044E \u043D\u043E\u0447\u044C: \u0440\u043E\u0432\u043D\u044B\u0439 \u0434\u0435\u0436\u0443\u0440\u043D\u044B\u0439 \u0441\u0432\u0435\u0442, \u0441\u0432\u043E\u0439 \u0443 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0434\u043E\u043C\u0430
bool ldr(){return kind==0&&en&&mod(ii,6.)==2.&&(ty>.5||st==2.)&&nf>4.;}vec3 ldc(){return sd<.45?vec3(.8,.95,.78):vec3(1.,.8,.5);}
bool stc(float i){return ty>.5&&en&&mod(i,6.)==2.&&nb-i>1.;}
bool bl(float i){float m=mod(i,6.);return ty<2.5&&ty>.5&&!tw&&sd>.1&&L>14.&&i>.5&&i<nb-1.5&&(en?m==0.||m==4.:m==1.||m==4.);}
// \u043A\u043B\u0435\u0442\u043A\u0430 \u0441\u0435\u0442\u043A\u0438; \u043E\u043A\u043D\u0430 \u043B\u0435\u0441\u0442\u043D\u0438\u0446\u044B \u0441\u0434\u0432\u0438\u043D\u0443\u0442\u044B \u043D\u0430 \u043F\u043E\u043B-\u044D\u0442\u0430\u0436\u0430
vec2 cel(vec2 p,out float i,out float j){float v=p.y-bs;i=floor(p.x/bw);j=floor(v/fh);if(v>fh&&stc(i)){v-=fh*.5;j=floor(v/fh);if(j<1.)j=-1.;}return vec2(p.x-(i+.5)*bw,v-(j<0.?0.:j)*fh);}
// \u0431\u0435\u0437 \u0440\u0430\u043D\u043D\u0438\u0445 \u0432\u044B\u0445\u043E\u0434\u043E\u0432: \u043A\u0430\u0436\u0434\u044B\u0439 return \u0432\u043D\u0443\u0442\u0440\u0438 \u0432\u0441\u0442\u0430\u0432\u043A\u0438 \u0443\u0434\u043E\u0440\u043E\u0436\u0430\u0435\u0442 \u0441\u0431\u043E\u0440\u043A\u0443
void home(float i,float j){
 if(bay){kind=3;wh=bw*.5-.07;sy=.0;hh=fh-.17;}
 else if(stc(i)){if(j==0.){kind=2;wh=.72;sy=-.6;hh=2.75;}else{kind=j<nf-1.?0:-1;wh=ty<3.?.45:.68;sy=.55;hh=1.6;}}
 else if(ty==7.){if(j==0.&&vD.y<1.){kind=1;wh=bw*.45;sy=.1;hh=fh*.76;if(mod(i+floor(ehs*8.),8.)==4.){kind=2;wh=.95;sy=-.25;hh=2.55;}}else if(v7==1.&&mod(i+floor(ehs*4.),4.)<2.||v7==3.&&mod(i+floor(ehs*4.),4.)!=3.){kind=3;wh=bw*.5-.03;sy=0.;hh=fh-.03;}else if(v7==2.){wh=bw*.34;sy=.4;hh=2.1;}else if(v7==4.){wh=bw*.44;sy=.9;hh=1.65;}else{wh=mod(i+floor(sd*4.),3.)<1.?min(1.3,bw*.42):.78;sy=.55;hh=1.75;}}
 else if(tw){kind=ty!=5.&&sd>.4&&i==floor(nb*.5)?0:-1;wh=.7;sy=.85;hh=1.45;}
 else{sy=.85;hh=1.47;
 if(ty==3.){wh=bw*.43;sy=.8;hh=1.5;}else if(ty==4.)wh=mod(i,2.)<1.?1.:.68;else if(ty==5.)wh=mod(i,3.)==0.?.7:1.02;else if(ty==6.){wh=mod(i,2.)<1.?1.:.7;hh=1.55;}else wh=mod(i,3.)==1.?.98:.68;
 if(bl(i)&&j>0.){dr=true;wh=.66;xo=.36;}}}
float k_=0.,rs_; // \u0432\u0438\u0434 \u043D\u0435\u0436\u0438\u043B\u043E\u0433\u043E \u0434\u043E\u043C\u0430 \u0438\u0437 worker.js (kindOf, kind7)
// \u043D\u0435\u0436\u0438\u043B\u044B\u0435 \u0434\u043E\u043C\u0430: \u0441\u0432\u043E\u044F \u0441\u0435\u0442\u043A\u0430 \u0438 \u043F\u0440\u043E\u0451\u043C\u044B
void gridK(){float y0=vD.y;co=.7;bs=y0<1.?.3:0.;float f=3.7,b=3.;
 if(st==4.){if(k_==1.){co=.5;f=99.;b=6.;}else if(k_==2.){co=1.;b=sd<.45?1.5:sd<.75?3.:2.2+sd;}else{f=4.;b=3.3;}}
 else if(st==5.){if(k_==1.){f=5.;b=4.5;}else if(k_==2.){f=99.;b=6.;co=.5;}else if(k_==7.){co=.22;bs=.3;b=1.4;f=9.;}else{f=6.4;b=6.;}}
 else if(st==7.){co=k_==1.?.45:.3;bs=k_==5.?.5:0.;f=99.;b=k_==1.?3.2:k_==5.?2.:2.6;}
 else{co=.35;bs=.55;f=3.;}
 nf=max(1.,floor((H-co-bs)/f+.5));fh=(H-co-bs)/nf;nb=max(1.,floor(L/b+.35));bw=L/nb;nowin=k_==6.||(k_!=7.&&(L<1.7||H<2.2))||(st==7.&&k_<5.&&(int(vF.x)&128)==0&&(k_!=3.||L<2.));}
void winK(float i,float j,float r){bool en=(int(vF.x)&128)!=0;float m=floor(nb*.5);
 if(st==4.&&k_==1.){float s=floor(i/5.),q=h2(vec2(s+ehs*31.,sd*7.));kind=-1;if((en||street&&L>40.)&&abs(i-m)<1.5){kind=1;wh=bw*.5-.03;sy=-.25;hh=min(fh-1.7,10.);}else if((en||street||q>.75)&&q>.3){kind=1;wh=bw*.47;sy=.2;hh=2.35;}else if(!street&&!en&&r<.14&&bw>4.){kind=2;wh=1.7;sy=-.25;hh=3.5;}}
 else if(st==4.&&k_==2.){wh=bw*.5-.02;sy=.9;hh=fh-.92;if(sd>.75){wh=bw*(r<.45?.24:.37);sy=.35;hh=fh-.7;}if(j==0.&&vD.y<1.&&(street||en)){kind=1;wh=bw*.5-.04;sy=-.2;hh=fh-.4;}else if(nf>6.&&j==nf-1.)kind=-1;}
 else if(st==4.){wh=bw*.42;sy=.9;hh=fh-1.7;if(j==0.&&vD.y<1.){if(street||en||ehs>.6){kind=1;wh=bw*.45;sy=.15;hh=2.35;}else if(r<.12){kind=2;wh=.6;sy=-.25;hh=2.3;}else if(r<.6)kind=-1;}}
 else if(st==5.){if(k_==7.){wh=bw*.5-.03;sy=0.;hh=fh;}else if(k_==2.){kind=-1;if(en&&mod(i,3.)<2.){kind=2;wh=1.6;sy=-.3;hh=3.6;}else if(ehs>.35){kind=0;wh=bw*.5;sy=fh-2.6;hh=1.3;}}
  else{wh=k_==1.?bw*.34:bw*.5-.13;sy=1.4;hh=k_==1.?fh*.55:fh-2.5;if(j==0.&&vD.y<1.&&(en?mod(i+floor(sd*5.),5.)==2.:r<.04)){kind=2;wh=min(1.9,bw*.42);sy=-.3;hh=min(4.1,fh-.8);}}}
 else if(st==7.){kind=2;if(k_==1.){wh=min(1.3,bw*.42);sy=.02;hh=min(2.25,H-.7);}else if(k_==2.){wh=.55;sy=.12;hh=2.1;if(mod(i,2.)==1.){sy=H-1.25;hh=.5;wh=.5;}}else if(k_==3.){kind=1;wh=bw*.44;sy=.85;hh=H-1.75;}else{kind=0;wh=bw*.5-.03;sy=0.;hh=fh;}}
 else{wh=min(.62,bw*.28);sy=.75;hh=1.4;if(en&&j==0.&&vD.y<1.&&i==m){kind=2;wh=.52;sy=-.45;hh=2.5;}else if(r<.12&&L<9.)kind=-1;}}
void win(float i,float j){kind=0;arched=false;dr=false;xo=0.;float r=h2(vec2(i+ehs*71.,j+sd*131.));
 if(j<0.||j>=nf||i<0.||i>=nb){kind=-1;wh=sy=hh=0.;}
 else if(ty>.5)home(i,j);
 else if(k_>0.)winK(i,j,r);
 else{if(old){float w=st==6.?.85:wk;if(rz&&abs(i-nb*.5+.5)<1.6)w*=1.12;wh=min(w,bw*.3);sy=.72;hh=fh*hk;if(j==1.){hh=fh*.66;arched=rz&&w>wk&&st==0.;}if(j==nf-1.&&nf>3.){hh=fh*.5;}
  if(j==0.&&vD.y<1.){sy=1.;hh=fh*.52;arched=sd>.6;if(shop){if(h2(vec2(floor(i/3.),sd*77.))<.8){kind=1;wh=bw*.36;sy=.45;hh=fh*.68;arched=sd>.72;}}if(street&&(nb>5.5?mod(i+floor(sd*6.),6.)==3.:nb>2.5&&h2(vec2(i,sd*31.))<.12)){kind=2;wh=.85;sy=-.5;hh=3.2;arched=sd>.45;}}
  if(!street&&st!=6.&&j==0.&&vD.y<1.&&nb>2.5&&ehs<.62&&i==floor(ehs*1.6*nb)){kind=2;wh=.62;sy=-.55;hh=2.6;arched=false;}
  if(st==6.){arched=j==0.||sd>.5;hh=fh*.6;}if(arc&&street){kind=1;arched=true;wh=bw*.33;sy=j==0.?.0:.35;hh=fh*(j==0.?.84:.74);}}
 else if(st==2.){wh=mod(i,3.)==1.?.95:.72;sy=.85;hh=1.45;if(mod(i+floor(sd*3.),4.)==1.&&j>0.){kind=3;wh=bw*.47;sy=.06;hh=fh-.22;}if(j==0.&&(int(vF.x)&128)!=0){float m=mod(i,6.);if(m==2.&&nb-i>1.){kind=2;wh=.72;sy=-.6;hh=2.75;}}else if(j<nf-.5&&j>0.&&(int(vF.x)&128)!=0&&mod(i,6.)==2.&&nb-i>1.){kind=0;sy=1.6;hh=.75;wh=.8;}}
 else if(st==3.){wh=bw*.36;sy=.6;hh=1.85;if(mod(i+floor(sd*4.),3.)==1.){kind=3;wh=bw*.47;sy=.05;hh=fh-.15;}if(j==0.){kind=1;wh=bw*.42;sy=.2;hh=fh*.8;}}
 else if(st==4.){wh=bw*.47;sy=.55;hh=fh-.8;if(j==0.){sy=.1;hh=fh-.4;kind=1;}}
 else if(st==5.){wh=bw*.34;sy=1.4;hh=fh*.55;if(r<.12&&j==0.){kind=2;wh=1.6;sy=-.4;hh=3.4;}}
 else if(st==7.){kind=-1;if(j==0.&&bw>2.4&&L>2.5&&r<.7){kind=2;wh=1.15;sy=-.5;hh=2.6;}}
 else if(st==8.){float m=mod(i,6.);bool en=(int(vF.x)&128)!=0;if(nf<4.){wh=min(1.05,bw*.35);sy=.8;hh=min(1.75,fh-1.);}else{wh=m==1.||m==3.?.88:.66;sy=.85;hh=1.45;if(j>0.&&(m==4.||m==0.)&&sd<.75){kind=3;wh=bw*.45;sy=.06;hh=fh-.24;}}
  if(en&&m==2.&&nb-i>1.){if(j==0.){kind=2;wh=.72;sy=-.6;hh=2.75;}else if(j<nf-.5){kind=0;wh=.75;sy=1.5;hh=.95;}}}
 else{wh=min(.65,bw*.26);sy=.9;hh=1.4;if(j==0.&&(street&&nb>7.5?mod(i+floor(sd*8.),8.)==3.:r<.07)){kind=2;wh=.6;sy=-.4;hh=2.5;}}
 if(kind==0&&old&&!street&&r<.05)kind=-1;if(bT.x+bT.y>0.&&j>0.){float x=(i+.5)*bw;if(x-wh<bT.x||x+wh>L-bT.y)kind=-1;}}}
float wd(vec2 c){float t=sy+hh;if(kind<0)return 9.;if(arched&&c.y>t-wh)return length(vec2(c.x,c.y-t+wh))-wh;float d=max(abs(c.x)-wh,max(sy-c.y,c.y-t));if(dr)d=min(d,max(abs(c.x+wh+.36)-.36,max(.08-c.y,c.y-t)));return d;}
// \u043F\u043E\u043B\u043E\u0432\u0438\u043D\u0430 \u0448\u0438\u0440\u0438\u043D\u044B \u043F\u043E\u043B\u043E\u0441\u044B \u043F\u043E\u0434 \u043E\u043A\u043D\u043E\u043C \u0431\u0430\u0448\u043D\u0438; \u044D\u043A\u0440\u0430\u043D\u044B \u043B\u043E\u0434\u0436\u0438\u0439; \u043A\u0440\u0430\u0441\u043A\u0430 \u0431\u0430\u043B\u043A\u043E\u043D\u043E\u0432
float wh_(float i){return mod(i,2.)<1.?1.04:.74;}
vec3 hpw(){float a=fract(sd*11.3);if(ty==5.)return a<.25?vec3(.2,.29,.4):a<.45?vec3(.42,.22,.13):a<.65?vec3(.47,.36,.17):a<.8?vec3(.23,.31,.24):vec3(.55,.54,.5);if(ty==7.&&v7>0.){float r=fract(sd*5.),q=fract(r*7.3),h=h2(vec2(ii*3.+ehs*41.,jj+r*77.));vec3 w=vec3(.55,.55,.52);if(v7==3.)return h<.86?mix(vec3(.33,.42,.41),vec3(.5,.52,.53),step(.5,q)):q<.35?vec3(.62,.2,.04):q<.7?vec3(.5,.07,.05):w;
 return q<.22?(h<.45?vec3(.05,.15,.42):h<.7?vec3(.62,.42,.06):w):q<.42?(h<.5?vec3(.14,.34,.09):h<.75?vec3(.38,.5,.1):w):q<.64?(h<.4?vec3(.66,.22,.04):h<.6?vec3(.25,.26,.27):w):q<.82?(h<.5?vec3(.38,.07,.05):h<.7?vec3(.55,.45,.3):w):(h<.6?vec3(.2,.3,.42):w);}
 if(ty==7.)return a<.4?vec3(.1,.12,.14):a<.7?vec3(.5,.51,.52):vec3(.24,.16,.12);return a<.5?vec3(.56,.55,.51):a<.75?vec3(.36,.42,.46):vec3(.5,.42,.3);}
bool deco,pil,ped;float gj,or_,tr_;vec3 trm;
vec3 acc(float h){return lin(h<.25?vec3(.62,.24,.2):h<.45?vec3(.24,.35,.5):h<.6?vec3(.27,.44,.34):h<.8?vec3(.8,.54,.26):vec3(.26,.27,.3));}
// \u043E\u0431\u043B\u0438\u0446\u043E\u0432\u043A\u0430 \u043D\u0435\u0436\u0438\u043B\u044B\u0445 \u0434\u043E\u043C\u043E\u0432: \u043A\u0430\u0441\u0441\u0435\u0442\u044B, \u043F\u0440\u043E\u0444\u043B\u0438\u0441\u0442, \u0444\u0440\u0438\u0437 \u0441 \u0432\u044B\u0432\u0435\u0441\u043A\u0430\u043C\u0438, \u0434\u043E\u0441\u043A\u0430; e \u2014 \u0441\u0432\u0435\u0442 \u0432\u044B\u0432\u0435\u0441\u043A\u0438, r \u2014 \u0431\u043B\u0435\u0441\u043A
void matK(inout vec3 w,inout vec3 e,inout float r,vec2 p,vec2 c,float px,float d){float f=smoothstep(.12,.03,px),gnd=step(vD.y,1.),y=H-p.y;
 if(st==4.){float J=0.;
  if(k_==1.){float s=floor(ii/5.),q=h2(vec2(s+ehs*31.,sd*7.)),fr=step(2.9,p.y)*step(p.y,3.85)*gnd;vec2 g=vec2(p.x/bw*2.,p.y/1.15);J=min(abs(fract(g.x)-.5)*-1.+.5,1.)*bw*.5;J=min(J,min(fract(g.y),1.-fract(g.y))*1.15);w*=.94+.1*h2(floor(g)+sd*9.);if(q>.82&&p.y>3.85)w=mix(w,acc(rs_),.6);w*=1.-.4*smoothstep(.025+px*.5,.01,J)*f;
   bool en=(int(vF.x)&128)!=0,m=abs(ii-floor(nb*.5))<1.5;if(fr>0.&&(en||street||q>.75)&&q>.3&&!(m&&(en||street&&L>40.))){w=mix(acc(fract(rs_+s*.37)),vec3(.75),step(.6,fract(q*9.)));e=w*uNight*.5;}
   if((en||street&&L>40.)&&m&&d>0.&&p.y>bs+hh-.1&&y>.35){w=acc(rs_);e=w*uNight*.8;}}
  else if(k_==2.){if(nf>6.&&jj==nf-1.)w=vec3(.05,.055,.06)*mix(1.,.55+.9*step(.5,fract(c.y*4.)),f);else if(sd<.45){r=jj<nf?.42:.1;w*=.5;}else if(sd<.75){J=min(fract(p.x/bw),1.-fract(p.x/bw))*bw;w*=1.-.3*smoothstep(.02+px*.5,.008,J)*f;}}
  else{if(p.y>2.75&&p.y<3.7&&gnd>0.&&(street||(int(vF.x)&128)!=0||ehs>.6)){float s=floor(ii/2.);w=mix(acc(fract(rs_+s*.37)),vec3(.7),step(.7,h2(vec2(s,sd*9.))));e=w*uNight*.45;}else{vec2 g=vec2(p.x/1.2,p.y/2.4);J=min(min(fract(g.x),1.-fract(g.x))*1.2,min(fract(g.y),1.-fract(g.y))*2.4);w*=1.-.22*smoothstep(.02+px*.5,.006,J)*f*step(.4,rs_);}}
  if(y<.22)w=mix(w*.6,vec3(.12),.4);}
 else if(st==5.&&k_==2.){w*=1.-.13*(.5+.5*cos(p.x*25.))*smoothstep(.09,.03,px);if(y<1.1||p.y<1.2&&gnd>0.)w=mix(w,acc(rs_)*.8,y<1.1?.9:.0);if(p.y<.45&&gnd>0.)w=vec3(.2,.195,.19);}
 else if(st==5.&&k_==7.)w=vec3(.4);
 else if(st==7.){if(k_==1.){if(y<.16)w=vec3(.13,.13,.135);else w*=1.-.35*smoothstep(.06,.02,min(fract(p.x/bw),1.-fract(p.x/bw))*bw)*f*step(.55,rs_);}else if(k_==2.&&d>0.&&d<.05)w*=.6;else if(k_==3.&&y<.6){w=acc(rs_);e=w*uNight*.4;}else if(k_==6.){w*=y<.12&&H>.6?.7:1.;if(H>.6)e=w*uNight*.9;}else if(k_==5.)w=vec3(.5);}
 else if(st==9.){if(k_==1.)w*=1.-.4*smoothstep(.022+px*.5,.004,fract(p.y/.16)*.16)*smoothstep(.06,.015,px);if(kind==0&&d>0.&&d<.12)w=mix(w,k_==1.?vec3(.66,.65,.6):w*1.25,smoothstep(.09,.04,px));if(p.y<bs&&gnd>0.)w=lin(vec3(.4,.38,.37))*(.75+.4*h2(floor(p*vec2(2.6,5.))));}}
// \u043F\u043B\u0438\u0442\u043A\u0430 \u043B\u0435\u043F\u043D\u0438\u043D\u044B k \u0438\u0437 uFa (facade.js), u 0..1, \u0432\u044B\u0441\u043E\u0442\u0430 \u0432 \u043C\u0435\u0442\u0440\u0430\u0445
uniform sampler2D uFa;float lo_=0.;
float rel(vec2 p,vec2 c,float i,float j){ // \u0440\u0435\u043B\u044C\u0435\u0444 \u0441\u0442\u0435\u043D\u044B \u0432 \u043C\u0435\u0442\u0440\u0430\u0445; \u043E\u043A\u043D\u043E \u043A\u043B\u0435\u0442\u043A\u0438 \u0443\u0436\u0435 \u043F\u043E\u0441\u0447\u0438\u0442\u0430\u043D\u043E win(i,j)
 float r=0.,v=p.y-bs,ax=abs(c.x);c.x-=xo;
 float d=wd(c),t=sy+hh,x=abs(c.x),gd=step(vD.y,1.);
 if(p.y<bs)r=st==8.?.05:old?.1-.05*smoothstep(.09,.0,bs-p.y):.08;
 if(old&&street){
  float W=wh+fw_,y=c.y-t,k=-1.;vec2 u=vec2(c.x/W*.37+.5,y);
  if((j==0.||st==1.&&j==1.&&nf>3.)&&vD.y<1.&&p.y>bs){ // \u0440\u0443\u0441\u0442: \u043B\u0435\u043D\u0442\u0430, \u0431\u043B\u043E\u043A\u0438 \u0441 \u0444\u0430\u0441\u043A\u043E\u0439 \u0438\u043B\u0438 \xAB\u0431\u0440\u0438\u043B\u043B\u0438\u0430\u043D\u0442\xBB
   float a=fract(v/.46),b=fract(p.x/.92+.5*mod(floor(v/.46),2.)),m=min(a,1.-a)*.46;if(gj>.35)m=min(m,min(b,1.-b)*.92);r=gj>.8&&d>.25?.012+.17*min(m,.2):.032*smoothstep(.008,.026,m);
   if(kind>=0&&y>0.&&y<.6&&x<(arched?.22:W*1.3))k=14.;}
  if(d>0.&&d<fw_&&kind<2&&(kind==0||arched||y<0.))r=max(r,.045+.03*smoothstep(fw_*.62,fw_*.55,d)); // \u043D\u0430\u043B\u0438\u0447\u043D\u0438\u043A \u0434\u0432\u0443\u043C\u044F \u043F\u043E\u043B\u043A\u0430\u043C\u0438
  if(deco&&j>0.&&j<nf&&kind==0){float m=mod(j+floor(or_*3.),3.),g=bw*.5-x,K=min(bw*.5-W-.04,.42);bool be=j==1.&&nf>2.;
   if(y>0.)k=be?ped?0.:or_<.45?1.:2.:j<nf-1.||nf<4.?m<1.?7.:or_<.35?3.:or_<.65?4.:5.:or_>.55?6.:5.;
   else if(c.y<sy-.1){k=be?or_>.5?8.:9.:m<1.?10.:9.;u.y=(c.y-.08)/(sy-.18);}
   if(be&&!pil&&K>.2&&x>W+.15&&y<.4){k=or_<.3?11.:or_>.72?12.:-1.;u=vec2(-sign(c.x)*g/K*.5+.5,(y+.35)/K*.5+.5);}
   if(x>W*1.35&&k<11.||u.y<0.||u.y>1.)k=-1.;if(c.y<sy&&c.y>sy-.1&&x<W+.07)r=.13;}
  float z=abs(p.x-L*.5)/bw;if(rz&&j>0.&&z<1.5)r+=.06;
  if(j>0.&&c.y>0.&&c.y<.2&&(j==1.||(bs_>.45?j==nf-1.&&nf>3.:j==2.)))r=max(r,.06+.05*step(.06,c.y)+.04*step(.13,c.y));
  if(quo&&j>0.){float e=min(p.x,L-p.x),q=v/.42;if(e<.5+.26*mod(floor(q),2.)&&fract(q)>.1)r=max(r,.052);}
  if(pil&&j>0.&&(!rz||z<1.6)){float g=bw*.5-x,q=H-1.-p.y;if(g<.27)r=max(r,.13-.03*step(abs(fract(g/.108+.5)-.5),.3)*step(g,.22)*step(.4,v-fh));if(v-fh<.35&&g<.36)r=.17;if(g<.42&&q>0.&&q<.72){k=13.;u=vec2(-sign(c.x)*g*1.15+.5,1.-q/.72);}}
  if(k>-1.){u=clamp(u,.01,.99);float h=textureLod(uFa,(vec2(mod(k,4.),floor(k*.25))+u)*vec2(.25,1./12.),lo_).r*.35-.05;r=k==8.?h:max(r,h);}
 }else if(old&&kind==0&&!street){if(c.y<sy&&c.y>sy-.08&&x<wh+.08)r=.06;}
 float q=L-.45-p.x;if(abs(q)<.075&&L>6.&&old)r=max(r,.09+.05*sqrt(max(0.,1.-q*q/.0057)));
 if(st==8.||st==5.){if(kind==0&&c.y<sy&&c.y>sy-.11&&x<wh+.09)r=.075;if(kind==0&&st==8.&&c.y>t&&c.y<t+.2&&x<wh+.14)r=.035;if(H-p.y<.42)r=H-p.y<.2?.13:.07;else if(st==5.&&x>bw*.5-.24)r=.11;else if(st==8.&&sd>.45&&j>0.&&c.y>0.&&c.y<.2&&j<nf)r=max(r,.045);}
 if(st==2.&&!bay&&p.y>bs){float a=bw*.5-ax,b=min(c.y,fh-c.y);if(min(a,b)<.025)r=-.03;if(ty>0.&&ty<3.&&H-p.y<.25)r=.1;}
 return r;}
// \u0441\u043B\u0435\u0434 \u043F\u0440\u044F\u043C\u043E\u0443\u0433\u043E\u043B\u044C\u043D\u0438\u043A\u0430 \u0441\u043E \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u0435\u043C
float bx(vec2 q,vec2 h,float px){q=h-abs(q);return clamp(q.x/px+.5,0.,1.)*clamp(q.y/px+.5,0.,1.);}
// \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435: \u043D\u0435\u0431\u043E \u0441 \u043E\u0431\u043B\u0430\u043A\u0430\u043C\u0438, \u0430 \u043D\u0438\u0436\u0435 \u043A\u0440\u044B\u0448 \u2014 \u0434\u043E\u043C\u0430 \u043D\u0430\u043F\u0440\u043E\u0442\u0438\u0432, \u043E\u0441\u0432\u0435\u0449\u0451\u043D\u043D\u044B\u0435 \u0441 \u0434\u0440\u0443\u0433\u043E\u0439 \u0441\u0442\u043E\u0440\u043E\u043D\u044B
#if defined(FAST)||defined(LITE)
// \u043B\u0451\u0433\u043A\u0430\u044F \u0433\u0440\u0430\u0444\u0438\u043A\u0430: \u0434\u043E\u043C\u0430 \u0432 \u0441\u0442\u0435\u043A\u043B\u0435 \u0431\u0435\u0437 \u043E\u043A\u043E\u043D, \u043D\u0435\u0431\u043E \u043E\u0434\u043D\u043E \u043D\u0430 \u0432\u0441\u0451 \u043E\u043A\u043D\u043E
vec3 oppo(vec2 p,vec3 r,vec3 N,vec3 T,vec3 k){float D=old?(street?19.:9.):38.,rn=max(dot(r,N),.07);vec2 o=vec2(p.x-dot(r,T)/rn*D,vP.y+r.y/rn*D);float i=floor(o.x/21.+sd*7.),h=h1(i+sd*31.),top=old?(street?13.:15.)+7.*h:7.+16.*step(.5,h)*h;
 vec2 e=abs(fract(o/vec2(2.7,3.6))-vec2(.5,.48));vec3 w=(street?mix(vec3(.55,.45,.3),vec3(.42,.4,.36),h):vec3(.4,.34,.24))*mix(.55,1.,smoothstep(.2,.31,max(e.x*1.3,e.y)));return mix(k,w*(uAmbT*.75+uSunC*max(-dot(N,uSun),0.)*.6+uNight*vec3(.1,.06,.03)),smoothstep(top+.3,top-.3,o.y));}
#else
vec3 oppo(vec2 p,vec3 r,vec3 N,vec3 T,vec3 kk){vec3 k=env(r);if(r.y>.03){vec2 u=r.xz/(r.y+.12)*.9+uTime*.004;float c=textureLod(uMt,vec3(u*.13,13.),2.).r;k=mix(k,(uAmbT*.9+uSunC*.22)*mix(.55,1.,c),smoothstep(.48,.66,c)*.85*smoothstep(.03,.2,r.y));}
 float D=old?(street?19.:9.):38.,rn=max(dot(r,N),.07);vec2 o=vec2(p.x-dot(r,T)/rn*D,vP.y+r.y/rn*D);float i=floor(o.x/21.+sd*7.),h=h1(i+sd*31.),g=fract(h*7.7),top=old?(street?13.:15.)+7.*h:7.+16.*step(.5,h)*h,u=fract(o.x/21.+sd*7.)*21.;top+=step(abs(u-4.-12.*g),.7)*1.6;
 vec3 w=old?(street?mix(mix(vec3(.62,.46,.2),vec3(.6,.56,.47),step(.3,h)),mix(vec3(.5,.3,.22),vec3(.36,.45,.4),step(.8,h)),step(.6,h)):vec3(.47,.38,.23)*(.8+.4*g)):mix(vec3(.05,.085,.03),vec3(.45,.43,.4),step(.5,h));
 vec2 e=abs(fract(o/vec2(2.7,3.6))-vec2(.5,.48));float a=max(e.x*1.3,e.y),wi=smoothstep(.2,.31,a),id=h2(floor(o/vec2(2.7,3.6))+i);if(!old&&h<.5)wi=1.;w*=mix(.55,1.,wi)*(1.-.45*step(fract((o.y-.6)/3.6),.05));
 w*=uAmbT*.75+uSunC*max(-dot(N,uSun),0.)*.62*smoothstep(-1.,street?7.:16.,o.y)+uNight*vec3(1.,.6,.3)*.1*smoothstep(12.,0.,o.y);w+=vec3(1.,.6,.25)*uNight*.5*(1.-wi)*step(id,uLit*.5);if(o.y<0.)w=uAmbT*.1+uNight*vec3(.1,.06,.03);
 return mix(k,w,smoothstep(top+.5,top-.5,o.y));}
#endif
#ifndef LITE
// \u043A\u043E\u043C\u043D\u0430\u0442\u0430-\u044F\u0449\u0438\u043A: \u0441\u0442\u0435\u043D\u044B, \u043F\u043E\u043B, \u043C\u0435\u0431\u0435\u043B\u044C, \u043B\u044E\u0441\u0442\u0440\u0430, \u043B\u044E\u0434\u0438. q \u2014 \u0442\u043E\u0447\u043A\u0430 \u043D\u0430 \u0441\u0442\u0435\u043A\u043B\u0435, on \u2014 \u044F\u0440\u043A\u043E\u0441\u0442\u044C \u0441\u0432\u0435\u0442\u0430, tv \u2014 \u043C\u0435\u0440\u0446\u0430\u043D\u0438\u0435 \u044D\u043A\u0440\u0430\u043D\u0430.
// sg>0 \u2014 \u043C\u0430\u0433\u0430\u0437\u0438\u043D: \u043E\u0434\u0438\u043D \u0437\u0430\u043B \u043D\u0430 \u0442\u0440\u0438 \u043E\u043A\u043D\u0430, xw \u2014 \u0433\u0434\u0435 \u044D\u0442\u043E \u043E\u043A\u043D\u043E \u043E\u0442 \u0435\u0433\u043E \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u044B; \u0447\u0442\u043E \u043F\u0440\u043E\u0434\u0430\u044E\u0442, \u0440\u0435\u0448\u0430\u0435\u0442 sg (\u043F\u043B\u0438\u0442\u043A\u0438 8\u201315 \u0432 uFa \u0438 \u0432\u0438\u0442\u0440\u0438\u043D\u0430 \u043A \u043D\u0438\u043C)
vec3 room(vec2 q,vec3 Vt,float id,float on,vec3 wc,float tv,vec3 day,float px,float sg,float xw,float y0_){
 bool mg=sg>0.;float ty_=floor(sg*8.),lr=clamp(log2(px/.02),0.,3.),W=mg?bw*1.5:bw*.5+1.3*fract(id*5.3),H_=fh-.3,D=mg?5.2:3.+2.6*fract(id*9.7);vec3 d=vec3(-Vt.x,-Vt.y,max(Vt.z,.05)),b=vec3(q,0);b.x+=mg?xw:(fract(id*19.)-.5)*(W*2.-bw)*.9;
 vec3 v=1./(abs(d)+1e-4);float tx=(W-b.x*sign(d.x))*v.x,yy=(d.y>0.?H_-b.y:b.y)*v.y,tz=D*v.z,t=min(min(tx,yy),tz),lit_=uNight*on;vec3 h=b+d*t,a=mg?lin(mix(vec3(.82,.76,.66),.55+.3*cos(6.28*(sg*3.+vec3(0,.12,.25))),.42)):lin(mix(vec3(.72,.66,.54),vec3(.35+.45*fract(id*37.),.4+.35*fract(id*53.),.35+.4*fract(id*71.)),.6)),c;
 vec2 u=t==tz?vec2(h.x/W*.5+.5,h.y/H_):vec2(h.z/D,h.y/H_);float n=mg?ty_+4.*step(t,tz-.001)*step(.5,fract(sg*37.)):floor(fract(id*(t==tz?113.:171.))*8.);if(mg)n=mod(n,8.);
 vec4 z=textureLod(uFa,(vec2(mod(n,4.),floor(n*.25)+(mg?8.:4.))+clamp(u,.01,.99))*vec2(.25,1./12.),lr);if(t==yy)a=d.y>0.?vec3(.7,.68,.64):(mg?mix(vec3(.3,.29,.27),vec3(.24,.13,.07),step(.5,fract(sg*13.))):vec3(.2,.11,.055))*(.8+.4*step(.5,fract(h.x*3.+.5*floor(h.z*1.3))));else a=mix(u.y>.965||u.y<.03?vec3(.6,.58,.54):a,z.rgb*z.rgb,z.a);
 if(mg){ // \u0441\u0432\u0435\u0442 \u0440\u044F\u0434\u0430\u043C\u0438 \u043F\u043E\u0434 \u043F\u043E\u0442\u043E\u043B\u043A\u043E\u043C, \u043D\u0430 \u043F\u043E\u043B\u0443 \u0435\u0433\u043E \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435
  float L=mix(.34,2.6,uNight)*on;vec2 m=(fract(h.xz/vec2(1.3,1.5))-.5)*1.4;float l=length(m);c=a*(wc*L*(1.05-.09*h.z)*(t==yy?.7:.75+.25*u.y)+day*.6*exp(-h.z*.6));if(t==yy)c+=wc*L*(d.y>0.?3.4*smoothstep(.17+px,.13-px,l):.22*smoothstep(.45,.0,l));lit_=L;}
 else{vec3 l=vec3(0,H_-.85,D*.45),e=h-l;c=a*(wc*lit_*(1.9/(.55+dot(e,e)*.38)+.1)+day*.55*exp(-h.z*.75)*(t==yy&&d.y<0.?1.6:1.)+uNight*tv*vec3(.16,.3,.62)*1.5/(1.+.25*dot(h-vec3(W*.6,1.,.6),h-vec3(W*.6,1.,.6))));
  // \u043B\u044E\u0441\u0442\u0440\u0430 \u0432\u0438\u0441\u0438\u0442 \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435
  float s=l.z*v.z;if(s<t){vec2 k=b.xy+d.xy*s-l.xy;float y=fract(id*23.)<.5?length(k*vec2(.75,1.5)):max(abs(k.x)-.12,abs(k.y)-.07)+.12;c+=wc*lit_*(3.2*smoothstep(.2+px*.4,.14-px*.2,y)+.3*exp(-dot(k,k)*5.));c=mix(c,vec3(.02),max(step(on,.1)*step(y,.17),step(abs(k.x),.012+px*.4)*step(0.,k.y)*.8)*smoothstep(.12,.03,px));}}
 // \u043F\u043B\u043E\u0441\u043A\u0438\u0435 \u0444\u0438\u0433\u0443\u0440\u044B \u043E\u0442 \u0434\u0430\u043B\u044C\u043D\u0435\u0439 \u043A \u0431\u043B\u0438\u0436\u043D\u0435\u0439: \u043C\u0435\u0431\u0435\u043B\u044C \u0437\u0430\u043B\u0430, \u0447\u0435\u043B\u043E\u0432\u0435\u043A (\u0438\u043B\u0438 \u0451\u043B\u043A\u0430, \u0444\u0438\u043A\u0443\u0441, \u0442\u043E\u0440\u0448\u0435\u0440), \u0432\u044B\u043A\u043B\u0430\u0434\u043A\u0430 \u043D\u0430 \u0432\u0438\u0442\u0440\u0438\u043D\u0435 \u043B\u0438\u0431\u043E \u043F\u043E\u0434\u043E\u043A\u043E\u043D\u043D\u0438\u043A
 for(int i=mg?0:1;i<3;i++){float r=fract((mg&&i<2?sg:id)*(i==0?61.7:i==1?41.3:61.3)),s=(i==0?3.1:i==1?(mg?1.9:.7+1.3*fract(id*3.1)):mg?.5:.16)*v.z,k=i==2?(mg?1.75:1.28):1.9;
  if(s<t&&(mg||r<(i==1?.42:.5))){vec2 m=(mg&&i<2?b.xy:q)+d.xy*s;m.x-=i==2?0.:mg?(r-.5)*W*1.3+(i==1?.35*sin(uTime*.17+sg*90.):0.):(fract(id*71.)-.5)*1.2+(r<.26?.14*sin(uTime*.21+id*90.):0.);if(i==2)m.y-=y0_;m=m/k+vec2(.5,0);
   if(max(abs(m.x-.5),abs(m.y-.5))<.49){float g=mg?(i==1?floor(r*4.99):ty_):floor(r*(i==1?19.:16.));z=textureLod(uFa,(vec2(g,mg&&i!=1?(i==0?11.:10.):5.+float(i))+m)*vec2(.125,1./12.),lr);
    c=mix(c,z.rgb*z.rgb*(mg?wc*lit_*(i==2?1.15:.85)+day*(i==2?.9:.4):day*(i==2?1.1:.5)+uNight*(wc*on*(i==2?.45:g>4.5?1.3:.55)+tv*vec3(.1,.2,.4)+(i==1&&g==5.?.25:i==2?.1:0.))),z.a);}}}
 return c;}
#endif
// \u0432\u043E\u0434\u043E\u0441\u0442\u043E\u043A\u0438, \u043A\u043E\u043D\u0434\u0438\u0446\u0438\u043E\u043D\u0435\u0440\u044B, \u0437\u0430\u043A\u0440\u0430\u0448\u0435\u043D\u043D\u044B\u0435 \u043D\u0430\u0434\u043F\u0438\u0441\u0438, \u0442\u0435\u0433\u0438, \u043F\u0440\u043E\u0434\u0443\u0445\u0438 \u0432 \u0446\u043E\u043A\u043E\u043B\u0435, \u0441\u0442\u0440\u043E\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u0441\u0435\u0442\u043A\u0430
void wear(inout vec3 w,vec2 p,vec2 c,float px,bool part){float gnd=step(vD.y,1.),y=H-p.y;
 if(old&&st!=6.&&!part&&L>6.){float k=floor(p.x/bw+.5),q=abs(p.x-L+.45)<.3?p.x-L+.45:mod(k+floor(sd*7.),6.)==0.&&k>1.&&k<nb-1.?p.x-k*bw:9.,r=y<1.1&&y>.72?.15:.068;
  if(abs(q)<.4){float a=clamp((r-abs(q))/px+.5,0.,1.)*min(1.,r*2./px)*step(.28,p.y)*step(.6,y),z=clamp(q/r,-1.,1.);w*=1.-.35*smoothstep(.2,.07,abs(q-.06))*smoothstep(.1,.03,px);vec3 pc=fract(sd*41.)<.5?vec3(.33,.34,.35):w*1.1;pc*=(.45+.75*sqrt(1.-z*z*.96))*(abs(fract(p.y/1.9)-.5)>.485?.6:1.);if(uWinter>0.&&p.y<.75)pc=mix(pc,vec3(.75,.82,.9),uWinter*.8);w=mix(w,pc,a);}}
 if(px<.09){float f=smoothstep(.09,.05,px);
  if(jj>0.&&!nowin&&bw>2.2){float k=floor(p.x/bw+.5),a=h2(vec2(k*7.+ehs*13.,jj*3.+sd*77.));if(a<(street&&old?.018:st==6.?0.:.07)&&k>.5&&k<nb-.5){vec2 z=vec2(p.x-k*bw,c.y-sy-.1-a*4.);float b=bx(z,vec2(.38,.27),px),l=length(z-vec2(.1,0.));w=mix(w*(1.-.4*bx(z+vec2(0,.12),vec2(.42,.33),px*4.)*f),vec3(.62,.62,.6)*(l<.2?.45+.25*step(.5,fract(l*22.)):1.),b*f);}}
  if(gnd>0.&&p.y<2.6&&st!=6.&&st!=11.&&st!=9.&&st!=4.){float g=floor(p.x/2.3),a=h2(vec2(g+ehs*37.,sd*53.)),b=fract(a*17.),q=fract(a*131.);vec2 z=p-vec2((g+.35+.3*b)*2.3,1.15+q*.5);
   // \u0437\u0430\u043A\u0440\u0430\u0448\u0435\u043D\u043D\u044B\u0435 \u043A\u043E\u043C\u043C\u0443\u043D\u0430\u043B\u044C\u0449\u0438\u043A\u0430\u043C\u0438 \u043F\u044F\u0442\u043D\u0430 \u0447\u0443\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0442\u043E\u043D\u0430
   if(a<(street?.16:.4))w=mix(w,w*mix(vec3(.72,.73,.75),vec3(1.12,1.08,.98),step(.45,b)),.85*f*bx(z,vec2(.5+.5*b,.25+.4*q),px*2.));
   if(a>(street?.965:.84)&&px<.04){float e=fract(a*977.);z/=vec2(.35+.6*e,.2+.3*b);float u=z.x*3.1416,t=sin(u*(1.+2.*e)+a*90.)*.55+sin(u*(3.+3.*b)+b*40.)*.3*e,s=cos(u*(1.+2.*e)+a*90.)*.55*(1.+2.*e)+cos(u*(3.+3.*b)+b*40.)*.3*e*(3.+3.*b),l=abs(z.y-t)/sqrt(1.+s*s*2.);l=min(l,abs(length(z-vec2(e-.5,-.1))-.34)*(e<.6?1.:9.));l=min(l,abs(z.y+.95+z.x*.12)*(b>.6?1.:9.));w=mix(w,q<.6?vec3(.02):q<.75?vec3(.03,.07,.3):q<.88?vec3(.35,.03,.04):vec3(.6),smoothstep(.1+px*2.,.06,l)*step(abs(z.x),1.)*.85*smoothstep(.04,.02,px));}
   if(old&&p.y<bs&&street){float k=h2(vec2(ii,sd*71.));vec2 q=vec2(c.x,p.y-.3);if(k<.55){float e=bx(q,vec2(.34,.17),px);w=mix(w,abs(fract(q.x/.12)-.5)<.12+px?vec3(.06):vec3(.012),e*f);}}}}}
// \u043C\u0430\u043D\u0441\u0430\u0440\u0434\u043D\u044B\u0439 \u0440\u0435\u043C\u043E\u043D\u0442: \u043B\u0435\u0441\u0430 \u043F\u043E\u0434 \u0441\u0435\u0442\u043A\u043E\u0439, \u0432\u043D\u0438\u0437\u0443 \u0437\u0430\u0431\u043E\u0440
vec3 net(vec2 p,float px,vec3 w){float y=H-p.y;vec3 c=fract(sd*97.)<.5?vec3(.19,.27,.22):vec3(.42,.43,.41);c*=.95+.12*sin(p.x*3.1+2.*sin(p.y*.4+sd*9.));float a=min(abs(fract(p.x/2.5)-.5)*2.5,abs(fract(p.y/2.)-.5)*2.);c*=1.-.4*smoothstep(.05+px*.6,.02,a)*smoothstep(.4,.1,px);if(p.y<2.4&&vD.y<1.)c=vec3(.16,.24,.42)*(1.-.25*step(.5,fract(p.x*4.))*smoothstep(.12,.04,px));return y<.5?w:c;}
void main(){${clipDiscardGlsl}
 float y0=vD.y,y1=vD.z;H=y1-y0;L=vD.x;st=vC.w;sd=vF.y;if(st==2.||st==3.||st==8.){ty=vF.z;bay=vF.w>1.5;tw=vF.w==1.;}else{ty=0.;bay=tw=false;}en=(int(vF.x)&128)!=0;if(st==10.){st=6.;arc=true;}int fl=int(vF.x);street=(fl&4)!=0;shop=(fl&8)!=0;yard=(fl&16)!=0;if(ty==7.)v7=floor(sd*5.+.004);bool part=(fl&32)!=0,gold=(fl&64)!=0;old=st==0.||st==1.||st==6.;bool bm=old&&en;
 float aA=mod(vA,4096.),aB=floor(vA/4096.);bT=vec2(mod(aB,2.)>.5?3.3:0.,aB>1.5?3.3:0.);
 vec3 N=vN,T=normalize(cross(vec3(0,1,0),N)),V=normalize(uCam-vP);T=vec3(-N.z,0,N.x)*-1.;
 vec2 p=vec2(vU.x,vU.y-(y0<1.?0.:y0));float px=max(length(dFdx(vP)),length(dFdy(vP)));ehs=h2(floor(vec2(L*7.,N.x*50.+N.z*91.)));
 if(aA>.5){float a=aA-1.;float w=mod(a,2.)>.5?1.2:1.8,u=floor(a/2.)/5.;vec2 q=vec2(vU.x-u,vU.y);float hgt=w>1.5?3.9:3.,e=abs(q.x)-w;if(q.y>hgt-w*.55)e=(length(vec2(q.x,(q.y-hgt+w*.55)/.55))-w);if(e<0.&&q.y<hgt+.3)discard;if(e<.0&&q.y<hgt)discard;}
#ifdef DEPTH
 O=vec4(1);
#else
 float S=0.;
#ifndef CORN
 if(dot(N,uSun)>0.)S=shadow(vP,N);
#endif
 vec3 L0=lamps(vP,N);
 // \u043D\u0435\u0431\u043E \u0432 \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0438 \u0438 \u0434\u044B\u043C\u043A\u0430 \u2014 \u043F\u043E \u043E\u0434\u043D\u043E\u0439 \u0432\u0441\u0442\u0430\u0432\u043A\u0435 \u043D\u0430 \u0432\u0435\u0441\u044C \u0448\u0435\u0439\u0434\u0435\u0440
 vec3 r0=reflect(-V,N),envN=env(gold?normalize(r0+N*.05):r0),col;float gk=0.;/* \u0434\u043E\u043B\u044F \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0432 \u0441\u0442\u0435\u043A\u043B\u0435: \u0443\u0445\u043E\u0434\u0438\u0442 \u0432 \u0430\u043B\u044C\u0444\u0443 \u0441 \u043C\u0438\u043D\u0443\u0441\u043E\u043C, post.js \u043A\u043B\u0430\u0434\u0451\u0442 \u043F\u043E\u0432\u0435\u0440\u0445 \u0443\u043B\u0438\u0446\u0443 \u0438\u0437 \u043A\u0430\u0434\u0440\u0430 */
 if(gold)col=metalE(vec3(1.,.68,.24),N,r0,envN,S,L0);else{
 vec3 base=lin(vC.rgb);
#ifdef CORN
 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,V)<0.)N=-N;vec3 cc=mix(base,vec3(.78,.75,.68),.55);float ca=.8;{float t=vU.y-y1,f=smoothstep(.14,.05,px),k=(yard?.6:st==0.?.78+.34*fract(vF.y*34.935):1.);vec4 m=mt(0.,vec2(vU.x,vU.y*1.3)/3.),g=mt(9.,vec2(vU.x,vU.y*.5)/4.+sd*3.);float gr=st==6.?.12:street?.35:.8;
  cc*=(.76+.48*m.w)*(1.-gr*.45*smoothstep(.35,.8,g.w)-gr*.25*(1.-g.z));
  if(t>.002)cc=lin(vec3(.47,.46,.45));else if(vP.y>y1-1.){cc*=mix(1.,.62,smoothstep(-.42,-.8,t)*.6);
   if(street&&t>-.67&&t<-.56)cc*=1.-.5*step(.55,fract(vU.x/.15))*smoothstep(.06,.02,px); // \u0441\u0443\u0445\u0430\u0440\u0438\u043A\u0438
   if(street&&t>-.55&&t<-.33&&px<.14){ // \u043C\u043E\u0434\u0443\u043B\u044C\u043E\u043D\u044B: \u043C\u0435\u0436\u0434\u0443 \u043D\u0438\u043C\u0438 \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430, \u043B\u0443\u0447 \u0438\u0434\u0451\u0442 \u0434\u043E \u0431\u043E\u043A\u043E\u0432\u0438\u043D\u044B, \u043F\u043E\u0442\u043E\u043B\u043A\u0430 \u0438\u043B\u0438 \u0441\u0442\u0435\u043D\u044B
    float x=fract(vU.x/.46)*.46,w=.2;if(x>w){vec3 d=-vec3(dot(V,T),V.y,dot(V,vN));float z=(t+.55)*1.55*k,tz=z/max(-d.z,.02),ty=d.y>0.?(-.33-t)/d.y:9.,tx=(d.x>0.?.46-x:x-w)/max(abs(d.x),.01);float q=min(tz,min(tx,ty));vec3 n=q==tz?vN:q==tx?-sign(d.x)*T:vec3(0,-1,0);N=normalize(mix(N,n,f));ca=mix(.8,q==ty?.3:q==tz?.38:.55,f);if(q!=tx)N=normalize(mix(N,vec3(0,-1,0)+vN*.2,.6*f));}
    else ca=mix(.8,.95,f);}}}
 if(uWinter>0.)cc=mix(cc,vec3(.9,.93,1.),uWinter*smoothstep(.6,.9,N.y));L0+=uSunC*max(-dot(vN,uSun),0.)*vec3(.13,.1,.07);{float S_=0.;if(dot(N,uSun)>0.)S_=shadow(vP,N);O=vec4(fog(litS(cc,N,ca,S_,L0),vP),1);}return;
#endif
 float fh0=st==0.?3.7:st==1.?3.5:st==2.?2.8:st==3.?3.:st==4.?3.6:st==5.?5.:st==6.?4.6:3.;co=old?1.:st==7.?.1:.7;bs=y0<1.?(old?.6:st==2.||st==8.?.9:.3):0.;if(H<4.){co=.2;bs=.1;}
 nf=max(1.,floor((H-co-bs)/fh0+.5));fh=(H-co-bs)/nf;float b0=st==0.?2.35+sd*.75:st==1.?3.3:st==2.?3.2:st==3.?3.4:st==4.?1.5+sd*2.:st==5.?4.5:st==6.?4.:st==7.?3.:3.;nb=max(1.,floor(L/b0+.35));bw=L/nb;
 // \u0442\u0430 \u0436\u0435 \u0441\u0435\u0442\u043A\u0430 \u0432 grid() (worker.js)
 if(ty>.5){bs=ty==7.?.3:ty>2.&&ty<6.?.7:.9;co=ty>2.&&ty<6.?1.5:.7;fh0=ty==7.||ty==2.||ty==6.?3.:ty==1.?2.8:2.7;b0=ty==7.?3.3:ty==4.||ty==5.?3.2:3.;if(bay)bs=co=0.;if(y0>=1.)bs=0.;nf=max(1.,floor((H-co-bs)/fh0+.5));fh=(H-co-bs)/nf;nb=max(1.,floor(L/b0+.35));bw=L/nb;}
 nowin=(L<1.7&&!arc)||H<2.2||(part&&(H<4.||L<2.))||(old&&st!=6.&&!street&&!part&&L>5.&&L<13.&&ehs<.18);if(st==11.||bm||st==7.&&(part||!street&&ehs<.5))nowin=true;
 k_=st==4.||st==5.||st==7.||st==9.?vF.z:0.;rs_=fract(sd*17.3);if(k_>0.)gridK();
 {float q=fract(sd*11.3);wk=st==1.?.7:.56+.17*q;hk=.55+.08*fract(sd*5.7);fw_=.1+.09*fract(sd*23.1);bs_=fract(sd*9.1);rz=street&&st!=6.&&y0<1.&&nb>6.&&mod(nb,2.)>.5&&fract(sd*3.3)<.6;quo=street&&!part&&y0<1.&&L>8.&&fract(sd*17.3)<.4;}
 trm=mix(lin(vec3(.88,.86,.8)),base*1.35+.05,step(.62,fract(sd*53.9))*.7);tr_=.35+.45*fract(sd*19.1);deco=old&&street&&sd>.12;ped=sd>.62;pil=(st==6.&&!part)||(street&&old&&(sd>.86||rz&&fract(sd*29.)<.5));gj=fract(sd*7.7);or_=fract(sd*41.3);
 float v=p.y-bs;vec2 c=cel(p,ii,jj);bool cap=ty>.5&&!bay&&v>fh*nf;
 // \u0446\u0432\u0435\u0442 \u0441\u0442\u0435\u043D\u044B
 vec2 pX=dFdx(p),pY=dFdy(p);float dirt=mt(13.,p*vec2(.022,.01)+sd*5.).r;
 vec3 wall=base;if(old&&!street&&!part)wall=mix(base,lin(mix(vec3(.80,.68,.47),vec3(.72,.66,.58),fract(sd*6.1))),bm?.75:.6)*.86;
 bool bw_=st==0.&&nowin&&!street&&!part&&(bm?fract(sd*7.9)<.45:L>9.&&ehs<.1);bool brick=(st==5.&&sd>.4)||(st==8.)||(st==9.&&sd>.6)||bw_;
 if(k_>0.)brick=st==5.&&k_==1.||st==9.&&k_==3.||st==7.&&(k_==1.&&rs_<.55||k_==2.&&rs_<.5);
 if(brick&&px<.1){vec2 q=p*vec2(4.,13.3);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float m=smoothstep(.0,.08,min(f.x,1.-f.x)*.33)*smoothstep(0.,.16,min(f.y,1.-f.y));wall*=mix(1.,mix(1.25,.82+.3*h2(floor(q)),m),smoothstep(.1,.03,px));}
 if(st==11.){bool g=abs(base.r-base.b)<.1;vec2 q=p/(g?vec2(1.9,.62):vec2(.28,.09));q.x+=.5*mod(floor(q.y),2.);vec2 f=min(fract(q),1.-fract(q))*(g?vec2(1.9,.62):vec2(.28,.09));float w=g?.025:.008,m=mix(1.,smoothstep(0.,w,min(f.x,f.y)),smoothstep(w*6.,w,px));wall=base*(.72+.5*dirt)*mix(.62,mix(1.,.8+.4*h2(floor(q)),smoothstep(.5,.1,px)),m);if(H-p.y<.9)wall=mix(wall,lin(vec3(.62,.6,.57)),H-p.y<.78?.75:.2);} // \u043A\u0440\u0435\u043F\u043E\u0441\u0442\u043D\u0430\u044F \u0441\u0442\u0435\u043D\u0430
 if(bw_)wall=mix(lin(vec3(.60,.47,.39)),base,.3)*(.75+.45*dirt);
 if(old&&street&&!part&&jj==0.&&y0<1.&&p.y>bs){float q=fract(sd*5.31);if(q<.22)wall=lin(vec3(.56,.52,.49))*(.8+.3*h2(floor(vec2(p.x/.92,v/.46))));else if(q<.5)wall*=vec3(.74,.72,.72);
  if(shop){float g=floor(ii/3.),r=h2(vec2(g,sd*77.)),u=fract(r*17.3);float top=fh*.9,aq=mod(vA,4096.);if(r<.8&&(aq<.5||abs(vU.x-floor((aq-1.)/2.)/5.)>2.5)&&u<.42&&p.x>g*3.*bw+.2&&p.x<min(L,(g+1.)*3.*bw)-.2&&c.y>fh*.79&&c.y<top){wall=u<.1?lin(vec3(.36,.37,.37)):u<.18?lin(vec3(.55,.17,.14)):u<.25?lin(vec3(.2,.38,.31)):u<.33?lin(vec3(.2,.28,.45)):lin(vec3(.8,.76,.68));if(r<.36)wall=mix(wall,vec3(.7,.68,.62),step(.5,fract(p.x*1.7))*smoothstep(.2,.08,px));wall*=.72+.4*smoothstep(fh*.79,top,c.y);}}}
 if(st==3.&&ty<.5){if(mod(ii+floor(sd*5.),4.)<1.)wall=mix(wall,lin(vec3(.55,.42,.32)),.7);if(jj<1.)wall=lin(vec3(.35,.34,.34));}
 if(st==2.&&ty<.5&&sd>.55&&mod(ii,4.)<2.)wall*=vec3(.86,.9,.95);
 if(ty>.5){float s1=fract(sd*7.31),s2=fract(sd*17.7),far=smoothstep(1.4,.5,px),ex=bw*.5-abs(c.x),ey=min(c.y,fh-c.y);bool sc=stc(ii),wz=!tw&&!sc&&!cap&&jj>=0.;
  if(bay){if(ty<7.)wall=mix(wall,vec3(.5,.49,.46),.6);}
  else if(ty==7.){ // \u0446\u0432\u0435\u0442\u043D\u044B\u0435 \u0432\u0441\u0442\u0430\u0432\u043A\u0438: \u043F\u043E\u043B\u043E\u0441\u044B, \u043F\u044F\u0442\u043D\u0430, \u043F\u043E\u044F\u0441\u0430 \u0438\u043B\u0438 \u043A\u0438\u0440\u043F\u0438\u0447 \u0441 \u0431\u0435\u043B\u044B\u043C\u0438 \u043F\u043E\u044F\u0441\u0430\u043C\u0438
   {s1=fract(fract(sd*5.)*7.31);s2=fract(fract(sd*5.)*17.7);}
   vec3 a=s2<.2?vec3(.42,.17,.09):s2<.38?vec3(.5,.33,.1):s2<.55?vec3(.16,.23,.31):s2<.7?vec3(.3,.41,.1)/* \u0441\u0430\u043B\u0430\u0442\u043E\u0432\u044B\u0439 \u041A\u0443\u0434\u0440\u043E\u0432\u0430 */:s2<.85?vec3(.17,.13,.11):vec3(.3,.31,.32);float g=nf-jj,o=floor(sd*5.);bool q=v7>.5?false:s1<.3?mod(ii+o,5.)<2.:s1<.55?h2(vec2(floor((ii+o)/2.)+ehs*9.,floor(jj/3.)))<.36:s1<.8?jj<3.||g<3.5&&nf>9.:false;
   if(q)wall=mix(wall,a,.85);else if(v7==2.){if(c.y>.4&&c.y<2.5&&c.x*(mod(ii,2.)<1.?1.:-1.)>0.)wall=mix(wall,s2<.6?vec3(.07,.07,.075):a,.9*far+.0);else if(nf-jj<2.5&&s1<.5)wall=mix(wall,a,.7);}
   else if(v7==4.){if(c.y<.62)wall=mix(wall,s2<.4?vec3(.62,.46,.13):s2<.7?vec3(.62,.6,.54):vec3(.48,.1,.07),.9);}
   else if(s1>=.8&&v7<.5&&c.y<.32)wall=mix(wall,vec3(.62,.6,.56),.8*far);
   if(jj<1.&&y0<1.){wall=vec3(.13,.13,.135);
    // \u0432\u044B\u0432\u0435\u0441\u043A\u0438 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u044D\u0442\u0430\u0436\u0430: \u043F\u043E \u0442\u0440\u0438 \u043E\u043A\u043D\u0430 \u043D\u0430 \u043C\u0430\u0433\u0430\u0437\u0438\u043D
    if(c.y>fh*.8){float g=floor(ii/3.),r=h2(vec2(g+ehs*17.,sd*91.));if(r<.6){vec3 k=r<.1?vec3(.5,.03,.035):r<.19?vec3(.03,.24,.07):r<.27?vec3(.6,.22,.03):r<.4?vec3(.6,.6,.57):r<.46?vec3(.03,.09,.32):r<.51?vec3(.56,.4,.05):vec3(.05,.05,.055);float u=fract(p.x/(3.*bw));if(r<.1&&u>.5)k=vec3(.68);if(u>.02&&u<.98){wall=k;sg7=k*uNight*1.1;}}}}}
  else if(ty==6.){if(wz&&abs(c.x)<wh_(ii)&&c.y<.85)wall=mix(wall,s1<.5?wall*.62:vec3(.56,.53,.47),.75*far);}
  else if(ty!=2.){float pn=h2(vec2(ii+ehs*31.,jj+sd*57.));wall*=1.+(pn-.5)*.09*far;
   if(ty==3.&&wz&&c.y>.72&&c.y<2.38)wall=mix(wall,s1<.4?vec3(.19,.17,.155):s1<.65?vec3(.15,.2,.25):s1<.85?vec3(.3,.18,.12):vec3(.17,.22,.18),.82*far);
   if(ty==4.&&wz&&mod(ii,2.)>.5)wall*=mix(vec3(1),s1<.5?vec3(.74,.76,.8):vec3(.86,.72,.6),far);
   if(ty==5.){if(px<.03){vec2 q=fract(p*vec2(20.));wall*=1.-.16*smoothstep(.16,.04,min(q.x,q.y))*smoothstep(.03,.01,px);}if(tw&&abs(p.x-L*.5)<L*.17&&s1<.6)wall=mix(wall,s2<.4?vec3(.2,.29,.4):s2<.7?vec3(.42,.22,.13):vec3(.45,.33,.15),.7);}
   // \u0448\u0432\u044B \u043F\u0430\u043D\u0435\u043B\u0435\u0439: \u0437\u0430\u043C\u0430\u0437\u0430\u043D\u044B \u043A\u043E\u0435-\u0433\u0434\u0435 \u0442\u0435\u043C\u043D\u0435\u0435
   if(p.y>bs){float e=min(ex,ey),w=.022+pn*.03;wall*=1.-(.22+.3*pn)*smoothstep(w+px*.6,w-px*.3,e)*min(1.,w*2.2/px)*smoothstep(.5,.1,px);}
   if(p.y<bs&&y0<1.)wall=mix(wall,vec3(.24,.235,.23),.75);}
  if(cap&&ty<6.&&ty>2.){float z=v-fh*nf;wall=mix(wall,wall*.8,far);if(abs(c.x)<.34&&abs(z-.62)<.17)wall=vec3(.02);}}
 // \u0431\u0430\u043B\u043A\u043E\u043D\u044B \u043F\u044F\u0442\u0438\u044D\u0442\u0430\u0436\u0435\u043A \u0432\u0434\u0430\u043B\u0438, \u0433\u0434\u0435 \u043E\u0431\u044A\u0451\u043C\u043D\u044B\u0445 \u0443\u0436\u0435 \u043D\u0435\u0442
 float fb=0.;if(jj>0.&&jj<nf&&bl(ii)&&abs(c.x)<1.4&&c.y<.98){fb=smoothstep(130.,190.,length(uCam-vP))*smoothstep(1.4,.6,px);wall=mix(wall,bpal(h2(vec2(ii*3.+sd*91.,jj))),fb);}
 wall*=.82+.26*dirt;wall*=1.-uWet*(.1+.22*smoothstep(3.,0.,p.y)*step(y0,1.)+.12*dirt);
 if(st==8.&&H>8.&&sd>.45&&jj>0.&&c.y<.2)wall=mix(wall,sd>.72?vec3(.62,.6,.55):lin(vec3(.5,.26,.18)),.55*smoothstep(.4,.05,px));
 if((st==8.||st==5.)&&p.y<bs&&y0<1.)wall=lin(vec3(.42,.41,.4))*(.75+.4*n2(p*9.));
 if(old&&p.y<bs&&y0<1.)wall=lin(vec3(.47,.43,.42))*(.75+.4*n2(p*9.));
#ifndef LITE
 bool nt=st==0.&&street&&!part&&H>12.&&fract(sd*61.7)<.016;if(st!=11.)wear(wall,p,c,px,part);if(nt){wall=net(p,px,wall);nowin=true;}
#endif
 vec3 Nn=N;float ao=1.,sh=1.,oc_=1.;vec3 Vt=vec3(dot(V,T),V.y,max(dot(V,N),.05)),St=vec3(dot(uSun,T),uSun.y,dot(uSun,N));
 float nr=smoothstep(.16,.05,px);
 // win() \u0432\u044B\u0437\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0432 \u043E\u0434\u043D\u043E\u043C \u043C\u0435\u0441\u0442\u0435, \u0440\u0435\u043B\u044C\u0435\u0444 \u0432 \u043B\u0451\u0433\u043A\u043E\u0439 \u0433\u0440\u0430\u0444\u0438\u043A\u0435 \u2014 \u0431\u0435\u0437 \u0446\u0438\u043A\u043B\u0430: \u0438\u0437-\u0437\u0430 dFdx \u0446\u0438\u043A\u043B \u0440\u0430\u0437\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F, \u0438 \u0441\u0431\u043E\u0440\u043A\u0430 \u0432\u0442\u0440\u043E\u0435 \u0434\u043E\u043B\u044C\u0448\u0435
 float wa=0.;
#ifdef LITE
 win(ii,jj);wa=wh*2.*hh/(bw*fh);
#else
 float n0=nr;if(UF)nr*=smoothstep(.06,.035,px); // \u043B\u0451\u0433\u043A\u0430\u044F \u0433\u0440\u0430\u0444\u0438\u043A\u0430: \u0440\u0435\u043B\u044C\u0435\u0444 \u0442\u043E\u043B\u044C\u043A\u043E \u0431\u043B\u0438\u0436\u0435 ~50 \u043C, \u0434\u0430\u043B\u044C\u0448\u0435 \u0435\u0433\u043E \u043C\u0435\u0441\u0442\u043E \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u0446\u0432\u0435\u0442 \u043D\u0430\u043B\u0438\u0447\u043D\u0438\u043A\u0430
 bool rl=nr>0.&&(old||st==2.||st==8.||st==5.&&k_!=2.&&k_!=7.)&&!nowin;float e=max(.018,px*.8),r0=0.,gx=0.,gy=0.,sa=1.,cv=0.,up=0.;vec2 s_=St.z>.02?St.xy/St.z:vec2(0);
 lo_=clamp(log2(px/.0076),0.,3.);
 win(ii,jj);wa=wh*2.*hh/(bw*fh);
 // \u0440\u0435\u043B\u044C\u0435\u0444: 0 \u0442\u043E\u0447\u043A\u0430, 1\u20134 \u043D\u0430\u043A\u043B\u043E\u043D, 5 \u043D\u0430\u0432\u0435\u0441 \u0441\u0432\u0435\u0440\u0445\u0443, 6\u20137 \u043A \u0441\u043E\u043B\u043D\u0446\u0443. \u041A\u043B\u0435\u0442\u043A\u0430 \u0442\u0430 \u0436\u0435: \u043F\u043E x \u0437\u0430\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0435\u043C, \u0441\u043E\u0441\u0435\u0434\u043D\u0435\u0435 \u043E\u043A\u043D\u043E \u043F\u043E\u0447\u0442\u0438 \u0442\u0430\u043A\u043E\u0435 \u0436\u0435
 s_=clamp(s_,-4.,4.);
#ifdef FAST
 if(rl){r0=rel(p,c,ii,jj);if(St.z>.02){vec2 o=s_*.14,z=c+o;z.x=mod(z.x+bw*.5,bw)-bw*.5;sa=smoothstep(.19,.12,rel(p+o,z,ii,jj)-r0);}}
 float hx=dFdx(r0),hy=dFdy(r0); // \u043D\u0430\u043A\u043B\u043E\u043D \u0431\u0435\u0440\u0451\u043C \u0441\u043D\u0430\u0440\u0443\u0436\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u044F, \u0438\u043D\u0430\u0447\u0435 \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0430 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u043E\u0431\u0435 \u0432\u0435\u0442\u043A\u0438
#else
 float hx=0.,hy=0.;
for(int i=rl?0:8;i<8;i++){vec2 o=i==0?vec2(0):i==1?vec2(e,0):i==2?vec2(-e,0):i==3?vec2(0,e):i==4?vec2(0,-e):i==5?vec2(0,.13):s_*(i==6?.05:.14),z=c+o;z.x=mod(z.x+bw*.5,bw)-bw*.5;
  float r=rel(p+o,z,ii,jj);if(i==0)r0=r;else if(i<3){gx+=i==1?r:-r;cv+=r;}else if(i<5){gy+=i==3?r:-r;cv+=r;}else if(i==5)up=r;else if(St.z>.02)sa*=smoothstep(i==6?.075:.19,i==6?.035:.12,r-r0);}
#endif
 if(rl){if(UF){ // \u043B\u0451\u0433\u043A\u0430\u044F \u0433\u0440\u0430\u0444\u0438\u043A\u0430: \u043D\u0430\u043A\u043B\u043E\u043D \u0440\u0435\u043B\u044C\u0435\u0444\u0430 \u0431\u0435\u0440\u0451\u043C \u0443 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0445 \u043F\u0438\u043A\u0441\u0435\u043B\u0435\u0439
   vec2 a=pX,b=pY;float h=hx,k=hy,D_=a.x*b.y-a.y*b.x;if(abs(D_)>1e-9){gx=(h*b.y-k*a.y)/D_;gy=(k*a.x-h*b.x)/D_;float z=smoothstep(.016,.006,px)*smoothstep(6.,3.,abs(gx)+abs(gy))*.55/max(.55,length(vec2(gx,gy)));gx*=z;gy*=z;}} // \u0432\u0434\u0430\u043B\u0438 \u0438 \u043D\u0430 \u0440\u0435\u0437\u043A\u0438\u0445 \u043A\u0440\u043E\u043C\u043A\u0430\u0445 \u043A\u0432\u0430\u0434\u0440\u0430\u0442\u044B 2x2 \u0434\u0430\u044E\u0442 \u043F\u0443\u043D\u043A\u0442\u0438\u0440
  else{gx/=2.*e;gy/=2.*e;ao*=1.-nr*(clamp((cv*.25-r0)*7.,0.,.45)+clamp((up-r0)*3.2,0.,.5));}
  Nn=normalize(N-(T*clamp(gx,-2.,2.)+vec3(0,1,0)*clamp(gy,-2.,2.))*nr);
  sh=mix(1.,sa,nr);if(r0>.05&&(st!=5.||r0<.1))wall=mix(wall,trm,(old?tr_:.45)*nr*smoothstep(.05,.06,r0));else if(old&&r0<.0)wall*=.6;if(r0>.12&&abs(L-.45-p.x)<.08)wall=vec3(.45);}
 if(UF&&old&&!nowin&&nr<n0){float d=wd(c-vec2(xo,0));if(p.y<bs||street&&d>0.&&d<fw_&&(kind==0||kind==1&&arched))wall=mix(wall,trm,.45*(n0-nr));}
#endif
 if(old&&!nowin&&!part)ao*=1.-.35*smoothstep(1.7,.9,H-p.y);
 c.x-=xo;float d=nowin?9.:wd(c);float mask=smoothstep(px*.6+.001,-px*.6-.001,d);
#ifdef LITE
 if(old&&street&&(jj==0.||st==1.&&jj==1.&&nf>3.)&&d>fw_&&vD.y<1.&&p.y>bs&&px<.12){float v=(p.y-bs)/.46,a=fract(v),b=fract(p.x/.92+.5*mod(floor(v),2.)),m=min(a,1.-a)*.46;if(gj>.35)m=min(m,min(b,1.-b)*.92);wall*=1.-.3*smoothstep(.026+px,.012,m)*smoothstep(.12,.04,px);}
 if(old&&!nowin&&(p.y<bs||street&&d>0.&&d<fw_&&(kind==0||kind==1&&arched)))wall=mix(wall,trm,.45*nr); // \u0446\u043E\u043A\u043E\u043B\u044C \u0438 \u043D\u0430\u043B\u0438\u0447\u043D\u0438\u043A\u0438 \u0431\u0435\u0437 \u0440\u0435\u043B\u044C\u0435\u0444\u0430
#endif

 vec4 mw=vec4(0,0,1,.5);
 if(st!=11.&&!(st==4.&&k_==2.)&&ty!=7.){ // \u0438\u0437\u043D\u043E\u0441: gr \u2014 \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0433\u0440\u044F\u0437\u0438, rn \u2014 \u0441\u0442\u0440\u0443\u0438, wt \u2014 \u0441\u044B\u0440\u043E\u0441\u0442\u044C
  float gr=st==6.?.15:old?(street?.2+.6*pow(fract(sd*83.1),1.5):1.):.8,gd=step(y0,1.),f=smoothstep(.5,.08,px),yt=H-(old&&!part?.95:.1)-p.y;bool pl=old&&p.y<bs&&y0<1.;
  float ml=pl?2.:brick?6.:old||st==8.||st==9.?0.:8.;{float z=ml==2.?1./1.5:1./3.;mw=mtg(ml,p*z+(ml==2.||ml==6.?0.:floor(sd*16.)*.19),pX*z,pY*z);if(!UF&&ml==2.&&uMq>.5){mat2 r=mat2(.292,.225,-.225,.292);vec4 b=mtg(2.,r*p*z+.37,r*pX*z,r*pY*z);b.xy=mat2(.792,-.610,.610,.792)*b.xy;mw=vec4(mw.xy+b.xy*.7,mw.z*mix(1.,b.z,.6),clamp(mw.w+(b.w-.5)*.8,0.,1.));}}if(ml==0.)mw=mix(vec4(0,0,1,.5),mw,street?.35+.5*gr:1.);const vec2 zr=vec2(.25,.15),zc=vec2(.032,.026);vec4 rn=mtg(9.,p*zr+sd*9.,pX*zr,pY*zr),mc=mtg(13.,p*zc+sd*3.7,pX*zc,pY*zc);float sn_=smoothstep(.3,.75,rn.w);
  float lum=dot(wall,vec3(.3,.59,.11));if(old&&street)wall*=1.12;wall=mix(wall,vec3(lum)*vec3(1.12,1.07,.98),gr*(.06+.34*smoothstep(.4,.75,mc.b)*smoothstep(1.,H,p.y))); // \u0432\u044B\u0433\u043E\u0440\u0435\u043B\u043E
  wall*=1.+(mw.a-.5)*(ml==2.?1.3:.6)*smoothstep(.25,.05,px)+(mc.g-.5)*.3*gr;wall*=mix(1.,mw.b,.7*smoothstep(.09,.02,px));
  if(old&&!pl&&!brick&&(!UF||!street&&px<.15)){float k=(street?.2:.3+.4*fract(sd*37.7))*gr+1.1*(mc.r-.5)+.3*exp(-p.y*.5)*gr-.25;if(k>.0){vec4 z=mtg(1.,p*.25+sd*7.,pX*.25,pY*.25);float e=clamp(k*3.,0.,1.),t=mix(.62,z.w,step(.5-e*.5,mc.g*.6+.2+.2*e));if(t<.42){wall=mix(wall,t<.17?mix(vec3(.23,.19,.15),vec3(.27,.125,.075)*(.6+4.*t),smoothstep(.02,.05,t)):lin(vec3(.6,.55,.47))*(.75+t),f);mw.xyz=mix(mw.xyz,z.xyz,f);}else mw.xy+=z.xy*e;}}
  // \u043F\u043E\u0434\u0442\u0451\u043A\u0438: \u043F\u043E\u0434 \u043A\u043E\u043D\u0446\u0430\u043C\u0438 \u0438 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u043E\u0439 \u043F\u043E\u0434\u043E\u043A\u043E\u043D\u043D\u0438\u043A\u0430, \u043F\u043E\u0434 \u043A\u0430\u0440\u043D\u0438\u0437\u043E\u043C \u0438 \u0443 \u0432\u043E\u0434\u043E\u0441\u0442\u043E\u043A\u0430
  float s=0.,x=abs(c.x),ys=c.y<sy?sy-c.y:c.y>sy+hh?fh-c.y+.72:9.;if(!nowin&&kind==0&&jj>=0.&&(c.y<sy||jj<nf-1.)){float e=(x-wh-(old?.12:.03))*8.;s=(.75*exp(-e*e)*(.25+sn_)+.6*smoothstep(wh+.1,wh-.1,x)*sn_)*exp(-ys*1.15);}
  if(yt>0.)s+=sn_*(exp(-yt*.4)*.9+.12);else s+=.3*sn_;wall=mix(wall,vec3(.3,.28,.25),(1.-rn.z)*.35*gr*f);
  if(old&&L>6.)s+=.45*exp(-abs(L-.45-p.x)*4.)*(.3+sn_);
  wall*=mix(vec3(1),vec3(.42,.4,.36),clamp(s*gr,0.,.85)*f);
  if(gd>0.){ // \u0446\u043E\u043A\u043E\u043B\u044C \u0438 \u043D\u0438\u0437: \u0431\u0440\u044B\u0437\u0433\u0438, \u0441\u044B\u0440\u043E\u0441\u0442\u044C \u0441 \u0431\u0435\u043B\u043E\u0439 \u043A\u0440\u043E\u043C\u043A\u043E\u0439 \u0441\u043E\u043B\u0438
   float h=mc.b*3.4+mc.a*1.2-p.y*.75-1.55+(street?0.:.5),wt=smoothstep(0.,.35,h)*gr;wall*=mix(vec3(1),vec3(.56,.55,.52),wt*.75);wall*=1.+.22*gr*smoothstep(.3,.0,abs(h+.15))*mw.a;
   wall*=1.-.5*exp(-p.y*1.7)*(.5+.7*mw.a);}
  if(ty>.5&&ty<6.5&&jj>=0.&&jj<nf&&px<.4){float a=h2(vec2(floor(ii*.5)+ehs*37.,jj+sd*51.)),b=h2(vec2(ii+sd*23.,jj*3.+ehs*11.)),g=smoothstep(.4,.12,px),e=min(c.y,fh-c.y),x=min(bw*.5-abs(c.x),9.);
   if(a>.955&&!bay&&st==2.){vec3 z=a>.985?vec3(.62,.6,.55):a>.97?vec3(.5,.53,.5):vec3(.6,.52,.4);wall=mix(wall,z*(.8+.4*mw.a),.8*g);}else if(st==2.&&b>.68)wall=mix(wall,b>.86?vec3(.13,.13,.135):vec3(.55,.54,.51),(1.-smoothstep(.05,.075,min(e,x)+.03*mc.a-.015))*.75*g);
   float r=sn_*exp(-(fh-c.y)*2.2)*smoothstep(.55,.75,mc.g+.25*b);if(c.y<sy&&kind>=0)r+=.8*sn_*exp(-(sy-c.y)*2.6)*step(.72,fract(b*7.))*smoothstep(wh+.1,wh,abs(c.x));wall=mix(wall,vec3(.3,.135,.055),clamp(r,0.,.7)*g);}
  // \u0441\u043A\u043E\u043B\u044B: \u0443\u0433\u043B\u044B \u0434\u043E\u043C\u0430, \u043A\u0440\u0430\u0439 \u0446\u043E\u043A\u043E\u043B\u044F, \u043F\u0440\u043E\u0451\u043C\u044B \u0430\u0440\u043E\u043A
#ifndef PHL
  if(old&&px<.07&&!pl){float e=min(p.x,L-p.x)+step(3.8,p.y)*.12,h=mc.a*.28+mw.a*.2-.2-e;h=max(h,(gd>0.?mc.a*.5+mw.a*.35-.44-(p.y-bs)*.9:-1.));float k=smoothstep(0.,.025,h)*gr*smoothstep(.07,.03,px);if(k>0.){vec2 q=p*vec2(4.,13.3);q.x+=.5*mod(floor(q.y),2.);vec2 u=fract(q);float m=smoothstep(.0,.1,min(u.x,1.-u.x)*.3)*smoothstep(0.,.18,min(u.y,1.-u.y));wall=mix(wall,mix(lin(vec3(.66,.6,.52)),mix(vec3(.24,.2,.16),mix(vec3(.2,.08,.045),vec3(.3,.14,.08),h2(floor(q))),m),smoothstep(.05,.09,h))*(.7+.5*mw.a),k);wall*=1.-.45*smoothstep(.03,0.,abs(h))*k;}}
#endif
  Nn=normalize(Nn-(T*mw.r+vec3(0,1,0)*mw.g)*(uMq>1.5?1.2:.9)*smoothstep(.09,.02,px));
 }
 // \u043E\u0442\u0441\u0432\u0435\u0442: \u0441\u043E\u043B\u043D\u0435\u0447\u043D\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u0443\u043B\u0438\u0446\u044B \u0433\u0440\u0435\u0435\u0442 \u0442\u0435\u043D\u0435\u0432\u0443\u044E; \u0447\u0435\u043C \u043D\u0438\u0436\u0435 \u0438 \u0442\u0435\u0441\u043D\u0435\u0435, \u0442\u0435\u043C \u043C\u0435\u043D\u044C\u0448\u0435 \u043D\u0435\u0431\u0430
 if(y0<1.){float k=old?1.:.45;L0+=uSunC*max(.3-.7*St.z,0.)*vec3(.135,.106,.073)*k*(.35+.65*smoothstep(0.,7.,p.y));oc_=mix(street||!old?.86:.66,1.,smoothstep(0.,street?8.:max(H,8.),p.y));ao*=oc_;}
 float cov=smoothstep(.35,1.1,px/min(bw,fh)*2.);if(!nowin&&jj>=0.&&jj<nf){if(stc(ii)||tw)wa*=.5;if(ty==7.&&kind==3)wa=.94;mask=mix(mask,kind<0?0.:wa,cov);}mask*=1.-fb;
 vec3 gK=sg7;float rK=0.;if(k_>0.){if(k_==1.&&st==4.)mask*=1.-cov*.5;
#ifndef LITE
matK(wall,gK,rK,p,c,px,d);
#endif
}
 vec3 fl_=vec3(0);if(uNight>.5&&old&&street&&!yard){float cs=cos(3.14159*p.x/bw);cs*=cs;cs=1.5*mix(cs*cs*cs*cs,cs,smoothstep(1.,15.,p.y));/* \u043F\u0440\u043E\u0436\u0435\u043A\u0442\u043E\u0440 \u0443 \u0446\u043E\u043A\u043E\u043B\u044F: \u043B\u0443\u0447 \u0443\u0437\u043A\u0438\u0439 \u0432\u043D\u0438\u0437\u0443, \u0448\u0438\u0440\u0435 \u043A \u043A\u0430\u0440\u043D\u0438\u0437\u0443 */fl_=vec3(1.,.72,.4)*uNight*(st==6.?.55:shop?.36:sd>.7?.16:.05)*(.14+cs)*(exp(-p.y*.085)+.07);if(st!=6.)fl_*=smoothstep(2.6,4.4,p.y);}
 if(uNight>.5&&st==11.){/* \u043A\u0440\u0435\u043F\u043E\u0441\u0442\u044C: \u0440\u0435\u0434\u043A\u0438\u0435 \u043F\u0440\u043E\u0436\u0435\u043A\u0442\u043E\u0440\u044B \u0443 \u043F\u043E\u0434\u043E\u0448\u0432\u044B */float cs=.5+.5*cos(p.x*.63);fl_=vec3(1.,.7,.42)*uNight*.42*(.3+cs*cs)*(exp(-p.y*.17)+.12);}
 col=litS(wall,Nn,ao,sh*S,L0*((Nn).y*.43+1.))+wall*fl_*ao+gK;if(rK>0.)col=mix(col,envN,rK);
 if(uWinter>0.&&Nn.y>.3)col=mix(col,litS(vec3(.9,.93,1.),N,1.,S,L0),uWinter*.75*smoothstep(.35,.8,Nn.y));
 if(mask>.003){
  float dp=kind==3?.9:kind==1?(arc?1.5:.35):kind==2?.3:old?.3:.16;dp*=smoothstep(.3,.08,px);vec2 q=c-Vt.xy/Vt.z*dp;float d2=wd(q);vec3 g;float rnd=h2(vec2(ii+ehs*71.,jj+sd*131.)),r2=fract(rnd*37.7);
  float ls=1.;if(St.z>.01&&dp>.02){vec2 s=q+St.xy/St.z*dp;ls=smoothstep(.03,-.03,wd(s));}else if(St.z<=.01)ls=0.;
  bool gl=true;
#ifdef LITE
 {vec3 wc=mix(vec3(1.,.5,.17),mix(vec3(1.,.7,.38),vec3(.72,.85,1.),step(.9,r2)),fract(rnd*3.3));if(ldr())wc=ldc();g=mix(vec3(.05,.047,.042)*(uAmbT*1.5+uSunC*.12)+wc*uNight*2.*(.35+.8*r2)*(.7+.5*smoothstep(sy,sy+hh,c.y))*(ldr()?.75:step(liv(rnd),uLit*(kind==1?3.:st==5.||st==7.?.12:old&&jj<.5?1.2:old&&street?1.05:.8))),px>.35?envN:oppo(p,reflect(-V,N),N,T,envN),.17+.55*pow(1.-max(dot(V,N),0.),4.5));if(kind==1)g+=(uNight<.5?.16:.5*uNight)*vec3(1.,.8,.58)*mix(1.,.72+.56*n2(c*vec2(5.,2.6)+rnd*9.),smoothstep(.12,.04,px)); /* \u043F\u044F\u0442\u043D\u0430 \u0442\u043E\u0432\u0430\u0440\u0430 \u043D\u0430 \u043F\u043E\u043B\u043A\u0430\u0445 */
  vec3 la=vec3(0),ln_=N;float lo=.6,ls_=ls*S,lk=0.; // \u043E\u0441\u0432\u0435\u0449\u0430\u0435\u043C\u0430\u044F \u0447\u0430\u0441\u0442\u044C: litS \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u0432\u043D\u0438\u0437\u0443
  if(kind==2){lk=1.;la=k_>0.?vec3(.22,.23,.24):sd<.5?lin(vec3(.3,.18,.11)):lin(vec3(.17,.21,.19));}
  // \u043F\u0440\u043E\u0441\u0442\u044B\u0435 \u0440\u0430\u043C\u044B \u0438 \u0437\u0430\u043D\u0430\u0432\u0435\u0441\u043A\u0438, \u043F\u043E\u043A\u0430 \u043D\u0435 \u0434\u043E\u0433\u0440\u0443\u0437\u0438\u043B\u0441\u044F \u043F\u043E\u043B\u043D\u044B\u0439 \u0448\u0435\u0439\u0434\u0435\u0440
  if(kind==0)g=mix(g,vec3(.5,.47,.41)*(uAmbT*.42+uSunC*.05)+vec3(1.,.6,.3)*uNight*.5*step(liv(rnd),uLit*.75),step(wh*(.3+r2*.6),abs(q.x))*step(.3,rnd)*.8*smoothstep(.5,.12,px));
  if(ty>.5&&kind==3&&ty!=7.&&st!=3.&&c.y>1.05&&h2(vec2(ii*3.+sd*17.,jj))>=.62){lk=1.;la=wall*.8;ln_=vec3(0,-1,0);lo=.35;ls_=0.;} /* \u043E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u043B\u043E\u0434\u0436\u0438\u044F */else if(ty>.5&&kind==3&&(c.y<(v7==3.?.7:1.05)||fract(c.x/.8+.5)<.08)){lk=1.;la=c.y<1.05?hpw():vec3(.5);lo=1.;ls_=S;}
  // \u0440\u0430\u043C\u044B \u0438 \u043E\u0442\u043A\u043E\u0441: \u043F\u0435\u0440\u0432\u044B\u0435 \u0441\u0435\u043A\u0443\u043D\u0434\u044B \u0433\u043E\u0440\u043E\u0434 \u0432\u0438\u0434\u0435\u043D \u044D\u0442\u0438\u043C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u043C
  if(d2>0.&&dp>.03&&kind!=3){lk=1.;la=wall;ln_=q.y<sy?vec3(0,1,0):N;lo=q.y<sy?.6:.5;}
  else if(kind<2){vec2 z=vec2(abs(q.x),q.y-sy);float ln=min(-d2,kind==1?min(abs(z.y-hh*.74),abs(z.x-wh*.36)+.012):old?min(z.x,abs(z.y-hh*.68))-.01:abs(q.x-wh*.25)-.01),fw=.045+px*.4;
   la=kind==1?vec3(.05):old&&fract(sd*13.)>=.55?vec3(.09,.04,.02):vec3(.66,.65,.6);lo=.75;lk=smoothstep(fw+px*.5,fw-px*.5,ln)*smoothstep(.5,.12,px);}
  if(lk>0.)g=mix(g,litS(la,ln_,lo,ls_,L0),lk);}
#else
  vec3 la=vec3(0),ln_=N;float lo=.6,ls_=ls*S,lk=1.,sn=0.,rv=0.;g=vec3(0); // \u043E\u0441\u0432\u0435\u0449\u0430\u0435\u043C\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u043E\u043A\u043D\u0430: litS \u0432\u044B\u0437\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0434\u0438\u043D \u0440\u0430\u0437 \u0432\u043D\u0438\u0437\u0443
  // \u0433\u043E\u0440\u0438\u0442 \u043B\u0438 \u043E\u043A\u043D\u043E \u0438 \u043A\u0430\u043A\u0438\u043C \u0441\u0432\u0435\u0442\u043E\u043C; \u043E\u0442\u043A\u043E\u0441 \u0433\u043E\u0440\u044F\u0449\u0435\u0433\u043E \u043E\u043A\u043D\u0430 \u0442\u043E\u0436\u0435 \u0442\u0451\u043F\u043B\u044B\u0439, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0441\u0447\u0438\u0442\u0430\u0435\u043C \u0434\u043E \u043D\u0435\u0433\u043E
    float sg=kind==1?.01+.98*h2(vec2(floor(ii/3.)+3.,sd*47.)):0.,on=kind==1?step(h2(vec2(floor(ii/3.),sd*19.)),ty==7.?.7:.93):step(liv(rnd),uLit*(st==5.||st==7.?.12:old&&jj<.5?1.2:old&&street?1.05:.8))*mix(1.,2.2,uNight);bool ld=ldr();if(ld)on=uNight*1.2;vec3 wc=mix(vec3(1.,.5,.17),mix(vec3(1.,.7,.38),vec3(.72,.85,1.),step(.9,r2)),fract(rnd*3.3));if(st==4.)wc=vec3(1.,.85,.65);if(ld)wc=ldc();if(kind==1)wc=mix(vec3(1.,.66,.33),vec3(1.,.88,.72),step(.4,fract(sg*29.)))*1.25;
  if(d2>0.&&dp>.03&&kind!=3){ // \u043E\u0442\u043A\u043E\u0441
   vec3 n=abs(q.x)>wh?-sign(q.x)*T:q.y<sy?vec3(0,1,0):vec3(0,-1,0);la=wall*1.05;ln_=n;lo=.55;rv=kind<2?.26:0.;}
  else{
   if(kind==2){vec3 w=sd<.5?lin(vec3(.36,.22,.13)):lin(vec3(.2,.24,.22));if(st==7.)w=lin(mix(vec3(.35,.4,.42),vec3(.45,.3,.2),r2));vec2 f=vec2(fract((q.x+wh)/wh),fract(q.y*1.1));float b=min(min(f.x,1.-f.x)*wh,min(f.y,1.-f.y)*.9);w*=.7+.5*smoothstep(.05,.1,b);if(abs(q.x)<.015)w*=.3;if(old&&q.y>sy+hh-.75)w=vec3(.02,.024,.03)+uNight*vec3(.5,.3,.12);{vec2 e=vec2(q.x-wh*.3,q.y-sy-1.45);float n=floor(e.y/.24);if(abs(n)<2.&&px<.05&&h2(vec2(n,rnd*77.))<.45)w=mix(w,vec3(.6,.59,.55),bx(vec2(e.x-(h2(vec2(n,rnd))-.5)*.2,fract(e.y/.24)*.24-.12),vec2(.075,.1),px));w=mix(w,vec3(.35),bx(vec2(abs(q.x)-.12,q.y-sy-1.1),vec2(.03,.12),px));}la=w;gl=false;}
   if(kind==2&&k_>0.&&st!=9.){vec3 w=st==7.?lin(r2<.3?vec3(.46,.48,.5):r2<.55?vec3(.36,.43,.38):r2<.8?vec3(.43,.33,.27):vec3(.36,.42,.5)):lin(rs_<.4?vec3(.8,.81,.82):rs_<.7?vec3(.45,.5,.56):vec3(.32,.4,.52));w*=st==7.?1.-.35*smoothstep(-.03,.0,max(abs(abs(q.x)-wh*.5)-wh*.42,abs(q.y-sy-hh*.5)-hh*.46)):1.-.25*smoothstep(.06,.02,abs(fract(q.y/.5)-.5)*.5)*smoothstep(.12,.04,px);if(st==7.&&abs(q.x)<.012+px*.3)w*=.35;la=w*(.8+.3*n2(p*2.));lo=.7;gl=false;}
   if(kind==3){bool gz=st==3.||ty==7.||h2(vec2(ii*3.+sd*17.,jj))<.62;vec3 pw=ty>0.?hpw():st==3.?wall:mix(vec3(.62,.64,.62),lin(vec3(h1(sd*91.),.6,h1(sd*53.)+.2)),.35);
    if(c.y<(v7==3.?.7:1.05)){la=pw*(fract(c.x*5.)<.06?.75:1.);lo=1.;ls_=S;gl=false;}else if(!gz){la=wall*.8;if(d2>0.){ln_=abs(q.x)>wh?-sign(q.x)*T:vec3(0,-1,0);lo=.4;}else{float w=step(abs(q.x+.35),.42)*step(q.y,2.2);lo=.35;lk=1.-w;g=envN*.12+vec3(.012);if(px<.1&&fract(rnd*19.)<.55){float n=floor(q.x/.42),a=h2(vec2(n,rnd*61.)),u=abs(fract(q.x/.42)-.5)*.42,y=2.25-q.y;if(a>.3&&y>0.&&y<.35+.75*a&&u<.19-.04*fract(a*9.)){la=lin(a>.65?vec3(.86,.85,.82):vec3(.3+.5*fract(a*31.),.35+.3*fract(a*47.),.4+.4*fract(a*71.)));lo=.7;lk=1.;}}}gl=false;}else q=c;}
   if(gl){
    // \u043F\u0435\u0440\u0435\u043F\u043B\u0451\u0442
    float fw=.045+px*.4;vec2 z=vec2(q.x,q.y-sy);float fr=min(wh-abs(z.x),min(z.y,hh-z.y));if(arched)fr=min(fr,-wd(q));float ln=fr;
    if(kind==0&&old){ln=min(ln,abs(z.x)-.01);ln=min(ln,abs(z.y-hh*.68)-.01);}else if(kind==1){ln=min(ln,abs(z.y-hh*.74));ln=min(ln,abs(abs(z.x)-wh*.36)+.012);}else if(kind==3){ln=min(ln,abs(fract(z.x/.75+.5)-.5)*.75);ln=min(ln,abs(z.y-1.05));}else if(st==4.)ln=min(ln,.5);else if(st==5.){ln=min(ln,min(abs(fract(z.x/.5)-.5)*.5,abs(fract(z.y/.6)-.5)*.6)+.015);}else if(dr&&z.x<-wh){float x=.36-abs(z.x+wh+.36);ln=q.y<.8?0.:min(x,sy+hh-q.y);}else ln=min(ln,abs(z.x-wh*.25)-.01);
    if(k_==1.&&st==4.&&hh>3.)ln=min(ln,min(abs(fract(z.x/1.5)-.5)*1.5,abs(fract((z.y-2.6)/2.2+.5)-.5)*2.2)+.012);
    float f=smoothstep(fw+px*.5,fw-px*.5,ln)*smoothstep(.5,.12,px);
    vec3 fc=old?(fract(sd*13.)<.55?vec3(.66,.65,.6):lin(vec3(.34,.22,.15))):kind==1?vec3(.05):st==4.?vec3(.1,.11,.12):st==5.?vec3(.27,.28,.28):vec3(.7);
    // \u043A\u0430\u0436\u0434\u043E\u0435 \u0441\u0442\u0435\u043A\u043B\u043E \u0441\u0442\u043E\u0438\u0442 \u0441\u043E \u0441\u0432\u043E\u0438\u043C \u043D\u0430\u043A\u043B\u043E\u043D\u043E\u043C, \u0441\u0442\u0430\u0440\u043E\u0435 \u0435\u0449\u0451 \u0438 \u0432\u043E\u043B\u043D\u0438\u0441\u0442\u043E\u0435: \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u043B\u043E\u043C\u0430\u0435\u0442\u0441\u044F \u043D\u0430 \u043F\u0435\u0440\u0435\u043F\u043B\u0451\u0442\u0435
    vec2 pn=kind==1?vec2(floor(z.x/wh*1.39+.5),step(hh*.74,z.y)):kind==3?vec2(floor(z.x/.75+.5),step(1.05,z.y)):old?vec2(step(0.,z.x),step(hh*.68,z.y)):vec2(step(wh*.25,z.x),0.);bool od=old&&kind==0;
    float pr=h2(pn+rnd*97.),pq=fract(pr*57.3);vec2 tl=(vec2(pr,pq)-.5)*(od?.026:kind==1?.01:.02);if(px<.12){vec4 w=mtg(13.,p*(od?.075:.03)+pr,pX*.075,pY*.075);tl+=(w.bg-.5)*(od?.006:.004)*smoothstep(.12,.05,px);}
    vec3 nj=normalize(N+T*tl.x+vec3(0,tl.y,0));vec3 r=reflect(-V,nj);float F=.17+.83*pow(1.-max(dot(V,nj),0.),4.5);if(st==4.)F=max(F,.32);F*=1.-.55*uNight*min(on,1.);
    vec3 rf=px>.35&&UF?envN:oppo(p,r,N,T,envN);if(ls>0.){float s=max(dot(r,uSun),0.);rf+=uSunC*S*(pow(s,900.)*5.+pow(s,60.)*.12);}
    // \u043A\u043E\u043C\u043D\u0430\u0442\u0430 \u0437\u0430 \u0441\u0442\u0435\u043A\u043B\u043E\u043C
    vec2 rq=q-Vt.xy/Vt.z*1.8;float dk=smoothstep(3.,.0,abs(rq.x)+abs(rq.y-sy)*.5);
    float cu=kind==1||st==5.?0.:step(wh*(.3+r2*.6),abs(z.x))*step(.3,rnd)+step(hh*(.55+.4*r2),z.y)*step(rnd,.2)+(rnd>.72?.75:0.);cu=min(cu,1.);
    float tv=0.;if(kind==0||kind==3){if(fract(r2*13.7)<.022){wc=vec3(.95,.22,1.);on*=1.3;}/* \u0444\u0438\u0442\u043E\u043B\u0430\u043C\u043F\u0430 \u043D\u0430\u0434 \u0440\u0430\u0441\u0441\u0430\u0434\u043E\u0439 */else if(on<.3&&fract(r2*29.)<.09*step(.02,uLit)){float a=uTime*2.3+rnd*90.;tv=.35+.65*mix(h1(floor(a)),h1(floor(a)+1.),smoothstep(.0,.3,fract(a)));}}
    vec3 day=uAmbT*.55+uSunC*(.05+.2*ls*max(St.z,0.)),in_;
    if(px>.16)in_=kind==1?wc*on*mix(.13,1.5,uNight)*(.6+.7*fract(rnd*11.)):vec3(.03,.028,.025)*(uAmbT*1.4+uSunC*.12)*(.4+dk)+uNight*(wc*on*(.35+1.1*dk)*(.45+.55*fract(rnd*11.))+vec3(.12,.2,.42)*tv);
    else in_=room(q,Vt,rnd,kind==1?on:on*(.55+.6*fract(rnd*11.)),wc,tv,day,px,sg,(mod(ii,3.)-1.)*bw,sy);
    {float fo=.5+.5*sin(z.x*(30.+20.*r2)+rnd*9.+sin(z.y*2.+rnd*7.)*.7),sm_=smoothstep(.05,.02,px);vec3 ct=mix(vec3(.72,.68,.6),lin(mix(vec3(.72,.42+.2*r2,.36),vec3(.4,.5+.2*rnd,.52),step(.9,r2))),step(.8,r2));ct*=mix(.85,.55+.5*fo,sm_);in_=mix(in_,ct*(day*.75*oc_*oc_+uNight*(wc*on*(.3+.55*dk)+vec3(.12,.2,.42)*tv*.6)),cu*(rnd>.72?.8:.93));}
    // \u0433\u0438\u0440\u043B\u044F\u043D\u0434\u0430 \u0432 \u043E\u043A\u043D\u0435
    if(kind==0&&px<.05&&st!=5.){float f=smoothstep(.05,.02,px);
     if(uNight>.2&&fract(rnd*83.)<.13){vec2 g=vec2(wh-.07-abs(z.x),z.y);float u=g.x<hh-g.y?z.y+sign(z.x)*7.:z.x+3.,o=min(g.x,hh-.1-g.y)-.03*sin(u*9.)-.02,n=floor(u/.13);vec2 k=vec2((fract(u/.13)-.5)*.13,o);float b=fract(rnd*7.7)<.5?0.:1.,tw=.45+.55*step(.35,fract(h1(n+rnd*50.)+uTime*.35));vec3 l=b<.5?vec3(1.,.55,.16):lin(.5+.5*cos(6.28*(n*.21+vec3(0,.33,.67))));in_+=l*tw*uNight*(3.*smoothstep(.028+px*.5,.006,length(k))+.25*smoothstep(.14,0.,length(k)))*f;}}
    if(kind==3&&ty<6.5&&px<.1){float n=floor(q.x/.34),a=h2(vec2(n,rnd*43.)),y=q.y-1.05,m=a>.35?step(y,(a-.3)*(fract(rnd*31.)<.4?1.3:.45))*step(.02,abs(abs(fract(q.x/.34)-.5)-.5)*.34):0.;in_=mix(in_,lin(a>.8?vec3(.62,.47,.3):vec3(.25+.6*fract(a*17.),.3+.4*fract(a*37.),.3+.5*fract(a*59.)))*(day*.9+uNight*(on*wc*.4+.01)),m*smoothstep(.1,.05,px));}
    if(st==4.)in_+=base*.05;
    g=mix(in_,rf,F);gk=F*smoothstep(.45,.2,px);la=fc;lo=.75;lk=f;if(kind==0&&uWinter>0.)sn=uWinter*.6*smoothstep(.12,.05,z.y);
    gk*=(1.-clamp(lk,0.,1.))*(1.-clamp(sn,0.,1.));
   }}
  g=mix(g,litS(la,ln_,lo*oc_,ls_,L0*(ln_.y*.43+1.)),lk);g=mix(g,vec3(.8,.85,.95)*uAmbT,sn);g+=wall*wc*(on*uNight*rv);
#endif
#ifndef LITE
  if(v7>.5&&kind==3&&!bay){vec3 l1=litS(vec3(1),N,1.,S,L0);if(gl)g+=(v7==3.?vec3(.1,.115,.12):vec3(.07,.075,.08))*l1;float z=smoothstep(.3,.8,px);if(z>0.)g=mix(g,mix(hpw()*l1,mix(vec3(.03)*uAmbT*1.4+vec3(1.,.62,.3)*uNight*.8*step(liv(rnd),uLit*.75),envN,.16),v7==3.?.68:.58),z);}
#endif
  col=mix(col,g,mask);gk*=mask;
 }
 if(uWl>-1.){float h=vP.y-uWl-.25*n2(vec2(dot(vP.xz,vec2(1.3)),uTime*.4))-.12;col*=mix(.42,1.,smoothstep(0.,.35,h));}
 }
 O=vec4(fog(col,vP),uSsr>.5&&gk>.03?-min(gk,.95):1.);
#endif
}`;

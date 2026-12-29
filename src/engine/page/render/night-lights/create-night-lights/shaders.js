const lightDotVertexCommon = `uniform mat4 uVP;uniform vec2 uRes;out vec3 vC;
void dot_(vec3 p,vec3 c,float R,float far){vec4 q=uVP*vec4(p,1);float d=max(length(p-uCam),1.),m=max(uRes.y/900.,.8)*2.3,s=uRes.y*R/d;gl_Position=q;gl_Position.z-=.00002*q.w;gl_PointSize=clamp(s,m,48.);
 vC=c*min(1.,pow(far/d,.95))/(1.+d*d*3.6e-8)*min(1.,.3+s/m)*exp(-d*uFog*.35)*min(1.,max(2.e7/(d*d),uCam.y*14./d));/* \u0443 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430 \u043E\u0433\u043D\u0438 \u043B\u043E\u0436\u0430\u0442\u0441\u044F \u0432 \u043E\u0434\u043D\u0443 \u0441\u0442\u0440\u043E\u043A\u0443 \u0438 \u0441\u043B\u0438\u0432\u0430\u043B\u0438\u0441\u044C \u0432 \u0431\u0435\u043B\u0443\u044E \u043F\u043E\u043B\u043E\u0441\u0443; \u0441 \u0432\u044B\u0441\u043E\u0442\u044B \u043E\u043D\u0438 \u0432\u0440\u043E\u0437\u044C */}`;

export const lightDotFragment =
  'in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;d=max(0.,1.-d);O=vec4(vC*d*d*(1.+2.*d*d),1);}';

const lampColorGlsl = `vec3 lc(float k,float r){return k<.5?vec3(1.,.6,.27):k<1.5?mix(vec3(1.,.84,.62),vec3(.86,.93,1.),r*r):k<2.5?vec3(1.,.5,.16):k<3.5?vec3(1.,.06,.03):vec3(1.,.74,.42);}
`;

export const streetLampVertex =
  lightDotVertexCommon +
  lampColorGlsl +
  `in vec2 aP;in vec4 aL;uniform vec4 uNr;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05)return;float k=floor(aL.y*255.+.5),dc=distance(aP,uNr.xy),a=k>2.5?1.:smoothstep(uNr.z,uNr.w,dc);if(a<=0.)return;
 vec3 p=vec3(aP.x,aL.x*63.75,aP.y);float d=distance(p,uCam);p.y+=min(5.,d*.0016);dot_(p,lc(k,aL.z)*a*uNight*(k>2.5?k>3.5?3.8:3.*(.35+.65*step(.45,fract(uTime*.5+aL.z))):5.),k>2.5?.8:1.15,1300.);}`;

export const farCarLightsVertex =
  lightDotVertexCommon +
  `in vec4 aA;in vec4 aB;uniform float uCd;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05||fract(aB.z*91.7)>uCd)return;vec3 m=vec3(aA.x+aA.z*.5,0,aA.y+aA.w*.5);float dc=distance(m.xz,uCam.xz),a=smoothstep(330.,480.,max(dc,uCam.y*2.));if(a<=0.||dc>16000.)return;
 float t=fract(aB.z+uTime*aB.w);vec3 p=vec3(aA.x+aA.z*t,mix(aB.x,aB.y,t)+.8,aA.y+aA.w*t),v=uCam-p;float d=length(v),f=dot(v/d,normalize(vec3(aA.z,0.,aA.w)));p.y+=min(4.,d*.0014);
 dot_(p,(f>0.?vec3(1.,.93,.78)*(2.+7.*f*f):vec3(1.,.04,.02)*(1.6+4.*f*f))*a*uNight,1.1,1300.);}`;

export const waterGlintVertex =
  lampColorGlsl +
  `in vec2 position;in vec2 aP;in vec4 aL;uniform mat4 uVP;out vec3 vC;out vec2 vU;out vec3 vP;flat out vec3 vL;
void main(){gl_Position=vec4(2,2,2,1);vC=vec3(0);vU=position;vP=vL=vec3(0);if(uNight<.05)return;float k=floor(aL.y*255.+.5);vec3 L=vL=vec3(aP.x,aL.x*63.75,aP.y);vec2 e=L.xz-uCam.xz;float d=length(e),hc=uCam.y-uWl,hl=L.y-uWl;if(d>6000.||d<4.||hc<.5)return;e/=d;
 float s=hc/(hc+hl)*d,sp=.09+.05*smoothstep(0.,300.,hc),a0=atan(hc,s),n=hc/tan(min(a0+sp*1.5,1.5)),f=min(hc/tan(max(a0-sp*.8,.004)),d*.985);
 float y=position.y*.5+.5,q=mix(n,f,y),w=max(.35+q*.006,1.6*q/900.);vP=vec3(uCam.x+e.x*q-e.y*w*position.x,uWl+.02,uCam.z+e.y*q+e.x*w*position.x);
 vC=lc(k,aL.z)*uNight*1.7*min(1.,pow(220./d,.8))*mix(1.,.07,smoothstep(12.,240.,hc))*exp(-d*uFog*.6)*.75*(1.-uWinter*.75);vU.y=(q-s)/(q<s?s-n+.01:f-s+.01);vec4 up=uVP*vec4(vP.x,uWl+.5+min(q*.004,1.),vP.z,1);gl_Position=uVP*vec4(vP,1);gl_Position.z=up.z/up.w*gl_Position.w;}`;

export const lampBeamVertex =
  lampColorGlsl +
  `in vec2 position;in vec4 aL4;uniform mat4 uVP;out vec3 vC;out vec2 vU;
void main(){vec3 L=vec3(aL4.x,aL4.y,aL4.z);vec2 e=uCam.xz-L.xz;float d=length(e),H=aL4.y-aL4.w*0.;e/=max(d,.01);float w=mix(3.4,.16,position.y),g=fract(aL4.w)*64.;float h=L.y-g;vec2 r=vec2(-e.y,e.x)*position.x*w*h*.2;vU=vec2(position.x,position.y);vec3 p=vec3(L.x+r.x,g+h*position.y,L.z+r.y);
 float up=clamp((uCam.y-L.y)/max(d,1.),0.,1.);vC=lc(floor(aL4.w),.5)*uNight*(.075+uWet*.2+uWinter*.06+uFog*180.)*smoothstep(140.,60.,d)*smoothstep(2.5,9.,d)*(1.-up);gl_Position=uVP*vec4(p,1);}`;

export const lampBeamFragment =
  'in vec3 vC;in vec2 vU;out vec4 O;void main(){float x=1.-abs(vU.x);O=vec4(vC*x*x*(3.-2.*x)*(.12+1.6*vU.y*vU.y*vU.y),1);}';

export const lampMapVertex =
  'precision highp float;in vec2 aP;in vec4 aL;uniform vec3 uO3;out float vk;void main(){vk=floor(aL.y*255.+.5);vec2 q=(aP-uO3.xy)/uO3.z*2.;gl_Position=vk>2.5||max(abs(q.x),abs(q.y))>1.02?vec4(2,2,2,1):vec4(q,0,1);gl_PointSize=14.;}';

export const lampMapFragment =
  'precision highp float;in float vk;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(1./(1.+d*d*7.)-.125,0.)*.5;O=vk==1.?vec4(0,a,0,1):vec4(a,0,0,1);}';

export const towerLightVertex =
  lightDotVertexCommon +
  lampColorGlsl +
  `in vec3 aP;in vec4 aL;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05||aL.w>.5)return;float k=floor(aL.x*255.+.5),t=uTime;vec3 c=k>4.5?.5+.5*cos(aP.y*.016-t*.35+vec3(0.,1.1,2.4)+.6*sin(t*.07)):lc(k,aL.y);
 float b=k>4.5?11.*(.55+.45*sin(aP.y*.05-t*1.3+aL.y*3.)):k>2.5&&k<3.5?6.*(.25+.75*smoothstep(.2,.9,sin(t*2.2+aL.y*6.3))):4.;dot_(aP,c*b*uNight,.2+aL.z*2.+(k>4.5?1.6:0.),k>2.5&&k<3.5?2600.:1500.);}`;

export const searchlightVertex = `in vec3 position;in vec4 iP;uniform mat4 uVP;uniform float uBm;out vec2 vQ;out vec3 vC;
void main(){float t=uTime*.16+iP.w*2.4,L=820.;vec2 h=vec2(sin(t*1.3)+.5*sin(t*.7+iP.w),cos(t)+.4*sin(t*1.9))*.42;bool M=iP.w>6.5;/* \u043C\u0430\u044F\u043A \u043F\u0430\u0440\u043A\u0430 300-\u043B\u0435\u0442\u0438\u044F: \u043B\u0443\u0447 \u0445\u043E\u0434\u0438\u0442 \u043F\u043E \u043A\u0440\u0443\u0433\u0443 */vec3 D=M?vec3(cos(uTime*.55),.012,sin(uTime*.55)):normalize(vec3(h.x,1.,h.y)),A=iP.xyz,p=A+D*L*position.y,s=cross(D,uCam-p);s=normalize(s+1e-5);p+=s*position.x*(M?.5+11.*position.y:1.6+30.*position.y);
 vQ=position.xy;float e=mod(iP.w,3.);vC=(e<1.?vec3(.62,.78,1.):e<2.?vec3(1.,.9,.72):vec3(.8,.72,1.))*(M?.7:uBm)*uNight*smoothstep(20.,160.,distance(uCam,p));gl_Position=uVP*vec4(p,1);}`;

export const searchlightFragment =
  'in vec2 vQ;in vec3 vC;out vec4 O;void main(){float x=1.-abs(vQ.x);O=vec4(vC*x*x*(.42*exp(-vQ.y*3.6)+.02)*smoothstep(1.,.6,vQ.y)*smoothstep(0.,.004,vQ.y),1);}';

export const wallSignVertex = `in vec2 position;in vec4 iA;in vec3 iB;uniform mat4 uVP;out vec2 vQ;out vec3 vP;flat out vec2 vK;
void main(){float k=iB.z,s=k<1.5?.46:.56;vec3 n=vec3(iA.z,0,-iA.w);if(k<0.){/* \u043B\u0430\u043C\u043F\u0430 \u043F\u043E\u0434 \u043A\u043E\u0437\u044B\u0440\u044C\u043A\u043E\u043C \u043F\u043E\u0434\u044A\u0435\u0437\u0434\u0430 */vec3 c=vec3(iA.x,iB.x,-iA.y)+n*(k<-1.5?.24:.7),e=uCam-c;s=max(.38,length(e)*.007);e=normalize(cross(vec3(0,1,0),e));vP=c+e*position.x*s+vec3(0,position.y*s,0);vQ=position;vK=vec2(k,iB.y);gl_Position=uVP*vec4(vP,1);return;}vP=vec3(iA.x,iB.x,-iA.y)+n*(.62+position.x*s)+vec3(0,position.y*s,0);vQ=position;vK=vec2(k,iB.y);gl_Position=uVP*vec4(vP,1);}`;

/** рисует значки неоновых вывесок и лампы */
export const wallSignFragment = `in vec2 vQ;in vec3 vP;flat in vec2 vK;out vec4 O;
float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
void main(){vec2 p=vQ;if(vK.x<0.){float r=max(1.-length(p),0.);vec3 c=vK.y<.35?vec3(.8,.9,1.):vec3(1.,.68,.34);O=vec4(fog(c,vP)*(r*r*.5+3.*smoothstep(.72,.95,r))*uNight,0.);return;}p.x*=gl_FrontFacing?1.:-1.;float px=max(fwidth(vQ.y),.001),a=1.,d=1.,t=uTime;vec3 c;
 if(vK.x<1.5){vec2 q=abs(p);float x=min(max(q.x-.92,q.y-.32),max(q.y-.92,q.x-.32));a=smoothstep(px,-px,x);if(a<.01)discard;c=vec3(.06,1.,.28);float w=fract(t*.45),r=max(q.x,q.y),f=.12+.9*smoothstep(.2,.0,abs(r-w*1.25))+1.2*smoothstep(.05+px,.02,abs(x+.09));
  vec2 g=fract(p*9.)-.5;f*=mix(1.,smoothstep(.45,.2,length(g))*1.6,smoothstep(.09,.03,px));O=vec4(mix(vec3(.02,.05,.03)*(uAmbT+.1),c*f,.25+.75*uNight)*mix(.35,3.2,uNight),a);}
 else{float k=mod(vK.x-2.,5.),h=floor((vK.x-1.99)/5.);
  if(k<.5){d=min(min(sg(p,vec2(-.6,.65),vec2(.6,.65)),sg(p,vec2(-.6,.65),vec2(0,-.02))),min(sg(p,vec2(.6,.65),vec2(0,-.02)),min(sg(p,vec2(0,-.02),vec2(0,-.68)),sg(p,vec2(-.34,-.68),vec2(.34,-.68)))));d=min(d,abs(length(p-vec2(.12,.38))-.1));}
  else if(k<1.5){vec2 q=abs(p-vec2(-.12,-.1))-vec2(.4,.52);d=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.05);float e=length((p-vec2(.38,-.1))*vec2(1.,.8));d=min(d,p.x>.36?abs(e-.26):9.);d=min(d,p.y>.4?abs(length(vec2(fract((p.x+.12)*2.4)-.5,(p.y-.5)*2.4))-.46)/2.4:9.);if(abs(p.x+.12)>.6&&p.y>.4)d=1.;}
  else if(k<2.5)d=min(min(abs(length((p-vec2(-.38,-.5))*vec2(.8,1.))-.17),abs(length((p-vec2(.34,-.36))*vec2(.8,1.))-.17)),min(min(sg(p,vec2(-.17,-.5),vec2(-.17,.52)),sg(p,vec2(.55,-.36),vec2(.55,.7))),sg(p,vec2(-.17,.52),vec2(.55,.7))));
  else if(k<3.5){d=abs(length(p-vec2(0,.25))-.42);float e=abs(length(p-vec2(.2,.34))-.36);d=length(p-vec2(.2,.34))<.36?1.:d;d=min(d,length(p-vec2(0,.25))<.42?e:1.);d=min(d,abs(p.x)<.8?abs(p.y+.45-.09*sin(p.x*9.))*.8:1.);d=min(d,abs(p.x)<.55?abs(p.y+.7-.09*sin(p.x*9.))*.8:1.);}
  else{d=min(sg(p,vec2(-.7,.5),vec2(.1,.5)),min(sg(p,vec2(.1,.5),vec2(.1,-.55)),min(sg(p,vec2(.1,-.55),vec2(-.18,-.25)),sg(p,vec2(.1,-.55),vec2(.38,-.25)))));d=min(d,length(fract((p-vec2(.62,.1))*vec2(1,3.))-.5)/3.+(abs(p.x-.62-.0)>.5?1.:0.));}
  c=h<.5?vec3(1.,.08,.35):h<1.5?vec3(.08,.5,1.):h<2.5?vec3(1.,.32,.04):h<3.5?vec3(.5,.14,1.):vec3(.05,.9,.65);float z=vK.y;z=1.-.65*step(.93,fract(sin(floor(t*9.)+z*50.)*43.7))*step(.8,z);
  float w=.035,co=smoothstep(w+px,w-px*.5,d),gw=exp(-max(d-w,0.)*9.);vec2 q=abs(p)-vec2(.86);float bd=smoothstep(px,-px,length(max(q,0.))+min(max(q.x,q.y),0.)-.08);a=max(bd*.82,co);vec3 bk=vec3(.02,.022,.028)*(1.+uAmbT*2.);
  O=vec4(bk*.8+mix(vec3(.5),mix(c,vec3(1.),.35)*7.*z,uNight)*co+c*gw*bd*1.1*uNight*z,a);}
 if(O.a<.02)discard;O=vec4(fog(O.rgb,vP)*O.a,O.a)*smoothstep(.02,.2,uNight);}`;

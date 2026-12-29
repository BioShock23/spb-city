import { causticsGlsl } from '../shaders.ts';
import { waveGlsl } from '../waves.ts';

export const sprayVertex =
  'in vec4 position;in vec4 aV;uniform mat4 uVP;uniform vec2 uRes;out float vA,vB;void main(){float t=mod(uTime-position.w+3600.,3600.),L=.9+min(aV.w,.2)*3.;vA=0.;vB=aV.w>.15?.42:1.;gl_Position=vec4(2,2,2,1);gl_PointSize=1.;if(t>L)return;vec3 p=position.xyz+aV.xyz*t*(1.-t*.12)-vec3(0,4.4*t*t,0);if(p.y<uWl-.25)return;gl_Position=uVP*vec4(p,1);float k=t/L;gl_PointSize=clamp(uRes.y*(aV.w*(1.+k*3.2))/gl_Position.w,1.5,240.);vA=(1.-k)*smoothstep(0.,.06,t)*smoothstep(.5,2.,gl_Position.w);}';

export const sprayFragment =
  'in float vA,vB;out vec4 O;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,n=n2(gl_PointCoord*5.+vA*7.);O=vec4(vec3(.93,.95,.95)*(uAmbT*.9+uSunC*.35*max(uSun.y+.15,0.)+vec3(1.,.66,.36)*uNight*.3),smoothstep(1.,.05,d+n*.6)*vA*vB);}';

export const seaMistVertex = `in vec3 position;uniform mat4 uVP;uniform vec2 uRes;out vec2 vA;
${waveGlsl}
void main(){vec2 c=uCam.xz,q=position.xy*260.;q.x+=uTime*.9;q=mod(q-c,260.)-130.+c;float o=seaT(vec2(q.x,-q.y)).r,d=distance(q,c),k=fract(position.z*7.+uTime*.05);vec3 p=vec3(q.x+k*3.,uWl+3.4+k*4.9,q.y);gl_Position=uVP*vec4(p,1);gl_PointSize=min(uRes.y*(9.+k*13.)/gl_Position.w,uRes.y*.6);vA=vec2(smoothstep(.03,.3,o)*smoothstep(130.,85.,d)*smoothstep(5.,14.,d)*sin(k*3.1416)*uWinter,position.z);if(vA.x<.01)gl_Position=vec4(2,2,2,1);}`;

export const seaMistFragment =
  'in vec2 vA;out vec4 O;void main(){vec2 q=gl_PointCoord-.5;float d=length(q*vec2(1.,1.5))*2.,n=n2(gl_PointCoord*3.+vA.y*40.+uTime*.12)*.6+n2(gl_PointCoord*7.-uTime*.1+vA.y*9.)*.4;float lo=smoothstep(.27,.02,q.y)/* у самой воды тает, без среза */;O=vec4(uHor*.7+uAmbT*.35+uSunC*.14*(1.-uNight),smoothstep(1.,.0,d)*smoothstep(.25,.75,n)*vA.x*lo*.85);}';

export const bowWaveVertex = `in vec3 position;uniform mat4 uVP;uniform vec4 uB,uC;out vec4 vA;out vec3 vW;void main(){float u=position.x,v=position.y,g=position.z,k=uC.x,t=max(0.,1.-g*uC.y*.8),z=uC.z+.4-u*6.8,hb=1.24*sqrt(clamp((3.8-z)/3.,0.,1.));
 float s=smoothstep(0.,.16,u)*(1.-u*u),W=(.9+3.6*u)*(.3+.7*k)*t,H=(.16+.86*k)*t*s*(.75+.5*sin((uB.w+z)*1.7+g*2.)*sin((uB.w+z)*.63)),o=hb-.12*(1.-v)+v*W,y=H*(v*(1.12-v)*3.1+.22*(1.-v))-.07+(.06*sin((uB.w+z)*5.+g)+.1*sin((uB.w+z)*9.-v*7.+g*3.)*v)*v*s*k;vec2 f=vec2(sin(uB.z),-cos(uB.z)),r=vec2(cos(uB.z),sin(uB.z));vec2 p=uB.xy+f*z+r*g*o;
 vW=vec3(p.x,uC.w+y,p.y);vA=vec4(u,v,(uB.w+z)+g*37.,k*t);gl_Position=uVP*vec4(vW,1);}`;

export const bowWaveFragment = `uniform sampler2D uRip;in vec4 vA;in vec3 vW;out vec4 O;void main(){float u=vA.x,v=vA.y,a=texture(uRip,vec2(vA.z*.15+v*.13,v*.2-uTime*.23)).b*.5+texture(uRip,vec2(vA.z*.43+v*.35,v*.5-uTime*.5)).b*.5,b=texture(uRip,vec2(vA.z*1.1+v*.7,v*1.3-uTime*.9)).b;
 float e=smoothstep(0.,.08,u)*smoothstep(1.,.55,u),al=smoothstep(.34+v*.24,.56+v*.32,a+.5*(b-.42))*e*smoothstep(.0,.35,vA.w)*(1.-smoothstep(.85,1.,v));al=max(al,e*(1.-smoothstep(.0,.55,v))*.3*smoothstep(.05,.4,vA.w)*(.4+.8*a));
 float sh=.55+.62*smoothstep(.3,.75,a*.55+b*.5)-.18*(1.-v);O=vec4(mix(vec3(.5,.62,.61),vec3(.95,.97,.97),smoothstep(.15,.6,al))*sh*(uAmbT*.9+uSunC*.4*max(uSun.y+.15,0.)+vec3(1.,.66,.36)*uNight*.3),al*.88);}`;

export const fountainVertex = `in vec4 position;in vec4 aV;uniform mat4 uVP;uniform vec2 uRes;out float vA,vB;void main(){float t=fract(uTime*(.62+.1*aV.w)+aV.y),r=position.z,R=r*.78,h=.9+r*.16;vec3 p;vec2 d=vec2(cos(aV.x),sin(aV.x));
 if(aV.z<.5){float q=R*(1.-t*.72);p=vec3(d.x*q,.45+4.*h*t*(1.-t*.75),d.y*q)+(fract(sin(vec3(aV.y,aV.w,aV.y+aV.w)*vec3(917.3,533.1,271.7))*437.5)-.5)*(.02+t*.16);}else{float H=2.2+r*.34+position.w,k=t*2.;p=vec3(d.x*k*k*(.05+aV.w*.16),1.5-position.w*1.05+H*(k*(2.-k))-step(1.,k)*.8*(k-1.)*(k-1.),d.y*k*k*(.05+aV.w*.16));}
 gl_Position=uVP*vec4(p.x+position.x,p.y,p.z-position.y,1);gl_PointSize=clamp(uRes.y*(.026+.06*t*aV.w*aV.w+(abs(r-4.)<.1?.3:.052)*aV.z)/gl_Position.w,1.2+aV.z,60.);vA=(1.-smoothstep(.8,1.,t))*smoothstep(.0,.05,t)*smoothstep(.4,1.5,gl_Position.w)*(1.-uWinter);vB=.8;}`;

export const fountainPoolVertex =
  'in vec4 position;in float aR;uniform mat4 uVP;out vec3 vP;out vec3 vL;void main(){vP=vec3(position.x+position.z,.47,-position.y-position.w);vL=vec3(position.z,-position.w,aR);gl_Position=uVP*vec4(vP,1);}';

export const fountainPoolFragment = `uniform sampler2D uRip;in vec3 vP,vL;out vec4 O;${causticsGlsl}
void main(){vec2 l=vL.xy;float R=vL.z,r=length(l),d=distance(uCam,vP),fd=1.-smoothstep(25.,80.,d);vec3 V=normalize(uCam-vP);vec2 e=l/max(r,.01),g=(texture(uRip,vP.xz*.37+uTime*vec2(.03,.05)).rg-.5)*.5+(texture(uRip,vP.xz*.9-uTime*vec2(.11,.07)).rg-.5)*.45;
 float q=R*.24,w=r-q;g+=e*(sin(w*17.-uTime*8.)*.2*exp(-abs(w)*.8)+sin(w*9.-uTime*5.)*.1)*step(0.,1.);
 if(abs(w)<1.3)for(int i=0;i<10;i++){float a=float(i)*.6283;vec2 o=l-vec2(cos(a),-sin(a))*q;float m=length(o)+.02;g+=o/m*sin(m*26.-uTime*11.+float(i)*1.7)*.22*exp(-m*3.2);}
 vec3 N=normalize(vec3(-g.x*fd,1.,-g.y*fd));float nv=max(dot(N,V),.02),F=.03+.97*pow(1.-nv,5.);float s=shadow(vP+vec3(0,.16,0),vec3(0,1,0)); // \u0432\u044B\u0448\u0435 \u0433\u043B\u0430\u0434\u0438: \u0438\u043D\u0430\u0447\u0435 \u0442\u0435\u043D\u044C \u0440\u044F\u0431\u0438\u0442 \u043F\u043E\u043B\u043E\u0441\u0430\u043C\u0438
 vec2 b=l-V.xz/max(V.y,.25)*.32-N.xz*.35;vec3 bot=mix(vec3(.2,.26,.24),vec3(.33,.36,.32),n2(b*3.))*(.82+.18*smoothstep(.0,.06,abs(fract(length(b)*1.6)-.5)));/* \u043A\u0430\u043C\u0435\u043D\u043D\u043E\u0435 \u0434\u043D\u043E \u0441 \u043A\u043E\u043B\u044C\u0446\u0435\u0432\u044B\u043C\u0438 \u0448\u0432\u0430\u043C\u0438 */
 vec3 c=bot*(uAmbT*.75+uSunC*max(uSun.y,0.)*s*(.25+caus(b*3.2,uTime*1.3)*1.9)+lamps(vP,vec3(0,1,0))*.3);c*=mix(vec3(1),vec3(.62,.82,.8),.7);
 vec3 rf=reflect(-V,N);rf.y=abs(rf.y);c=mix(c,skyC(rf)*mix(.62,1.,smoothstep(.1,.5,rf.y)),F);vec3 H=normalize(V+uSun);c+=uSunC*s*pow(max(dot(N,H),0.),420.)*5.*step(.02,uSun.y);
 float fo=texture(uRip,l*.55+uTime*.05).b*.6+texture(uRip,l*1.3-uTime*.09).b*.5;fo=smoothstep(.42,.75,fo*(exp(-pow(w/(R*.13),2.))*1.25+.35*smoothstep(R*.93,R,r)));c=mix(c,vec3(.9,.93,.93)*(uAmbT*.9+uSunC*.4*s*max(uSun.y+.15,0.)+lamps(vP,vec3(0,1,0))*.6),fo*.85);O=vec4(fog(c,vP),1);}`;

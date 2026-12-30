uniform sampler2D uRip;in vec3 vP,vL;out vec4 O;
#include "../../shaders/caustics.glsl"

void main(){vec2 l=vL.xy;float R=vL.z,r=length(l),d=distance(uCam,vP),fd=1.-smoothstep(25.,80.,d);vec3 V=normalize(uCam-vP);vec2 e=l/max(r,.01),g=(texture(uRip,vP.xz*.37+uTime*vec2(.03,.05)).rg-.5)*.5+(texture(uRip,vP.xz*.9-uTime*vec2(.11,.07)).rg-.5)*.45;
 float q=R*.24,w=r-q;g+=e*(sin(w*17.-uTime*8.)*.2*exp(-abs(w)*.8)+sin(w*9.-uTime*5.)*.1)*step(0.,1.);
 if(abs(w)<1.3)for(int i=0;i<10;i++){float a=float(i)*.6283;vec2 o=l-vec2(cos(a),-sin(a))*q;float m=length(o)+.02;g+=o/m*sin(m*26.-uTime*11.+float(i)*1.7)*.22*exp(-m*3.2);}
 vec3 N=normalize(vec3(-g.x*fd,1.,-g.y*fd));float nv=max(dot(N,V),.02),F=.03+.97*pow(1.-nv,5.);float s=shadow(vP+vec3(0,.16,0),vec3(0,1,0)); // выше глади: иначе тень рябит полосами
 vec2 b=l-V.xz/max(V.y,.25)*.32-N.xz*.35;vec3 bot=mix(vec3(.2,.26,.24),vec3(.33,.36,.32),n2(b*3.))*(.82+.18*smoothstep(.0,.06,abs(fract(length(b)*1.6)-.5)));/* каменное дно с кольцевыми швами */
 vec3 c=bot*(uAmbT*.75+uSunC*max(uSun.y,0.)*s*(.25+caus(b*3.2,uTime*1.3)*1.9)+lamps(vP,vec3(0,1,0))*.3);c*=mix(vec3(1),vec3(.62,.82,.8),.7);
 vec3 rf=reflect(-V,N);rf.y=abs(rf.y);c=mix(c,skyC(rf)*mix(.62,1.,smoothstep(.1,.5,rf.y)),F);vec3 H=normalize(V+uSun);c+=uSunC*s*pow(max(dot(N,H),0.),420.)*5.*step(.02,uSun.y);
 float fo=texture(uRip,l*.55+uTime*.05).b*.6+texture(uRip,l*1.3-uTime*.09).b*.5;fo=smoothstep(.42,.75,fo*(exp(-pow(w/(R*.13),2.))*1.25+.35*smoothstep(R*.93,R,r)));c=mix(c,vec3(.9,.93,.93)*(uAmbT*.9+uSunC*.4*s*max(uSun.y+.15,0.)+lamps(vP,vec3(0,1,0))*.6),fo*.85);O=vec4(fog(c,vP),1);}

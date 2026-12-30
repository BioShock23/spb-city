in vec3 vP;out vec4 O;uniform int uNs;uniform float uUn,uJt;
#include "./cloud-density.glsl"

void main(){float t0=length(vP);vec3 d=vP/t0;float ds=min((uK0.y-uK0.x)/max(-d.y,.01),11000.)/float(uNs),Tr=1.,cs=dot(d,uSun),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJt*5.588,vec2(.06711056,.00583715))));bool F=uJt>=0.;if(!F)j=.5+(j-.5)*.3;/* без сглаживания по кадрам крупинки и ступени видны: облака мягче, без рваных краёв */if(t0>27000.)discard;
 vec3 S=normalize(vec3(uSun.x,max(uSun.y,.2),uSun.z)),L=vec3(0),sc=mix(uSunC,vec3(.96,1.,1.06)*dot(uSunC,vec3(.34)),.85*smoothstep(.1,.4,uSun.y))*mix(1.,.3,uNight),am=(uAmbT*.9+uZen*.4+uHor*.2)*(1.-.6*uNight);
 for(int i=0;i<uNs;i++){vec3 p=uCam+d*(t0+ds*(float(i)+j));p.xz+=uO.xz;float e=dn(p,true)*(F?1.:.5);
  if(e>1e-5){float h=(p.y-uK0.x)/(uK0.y-uK0.x),od=dn(p+S*45.,F)*80.+dn(p+S*150.,F)*170.+dn(p+S*420.,false)*380.+dn(p+S*1100.,false)*500.;
   vec3 c=sc*(.8*exp(-od*.8)+.5*exp(-od*.17)+.12*exp(-od*.04))*(1.-.55*exp(-od*2.5-e*140.))*(.85+.5*max(cs,0.))+am*(.2+1.1*h);float x=exp(-e*ds);L+=Tr*(1.-x)*c;Tr*=x;if(Tr<.02)break;}}
 float a=1.-Tr;if(a<.004)discard;L=fog(L*mix(.74,.45,uNight)/a,uCam+vP);O=vec4(L,a*uUn*smoothstep(27000.,15000.,t0));}

in vec3 vP;in vec2 vU;flat in vec4 vD;flat in vec4 vC;flat in vec4 vF;flat in vec3 vN;flat in float vA;out vec4 O;
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,uCam-vP)<0.)N=-N;float px=max(length(dFdx(vP)),length(dFdy(vP))),t=vU.y-vD.z;vec3 c=mix(lin(vC.rgb),vec3(.78,.75,.68),.55)*.9;
 if(t>.002)c=lin(vec3(.47,.46,.45));else if(vP.y>vD.z-1.){c*=mix(1.,.62,smoothstep(-.42,-.8,t)*.6);bool st=(int(vF.x)&4)!=0;if(st&&t>-.67&&t<-.56)c*=1.-.5*step(.55,fract(vU.x/.15))*smoothstep(.06,.02,px);else if(st&&t>-.55&&t<-.33&&px<.14&&fract(vU.x/.46)>.43)c*=.5;}
 c=mix(c,vec3(.9,.93,1.),uWinter*smoothstep(.6,.9,N.y));O=vec4(fog(l1(c,N,1.)*.85,vP),1);}

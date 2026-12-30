#include "./wind-gust.glsl"

in vec3 vP;in vec2 vU;flat in float vS;out vec4 O;
void main(){if(uClip>.5)discard;float y=vU.y*.5+.5;if(abs(vU.x)>.92*sin(3.14*pow(y,.75)))discard;float lf;vec3 c=tcol(vS<.45?1.:vS<.6?2.:0.,fract(vS*31.),.85,lf);if(vS>.8)c=vec3(.2,.11,.04);c*=1.-.35*step(abs(vU.x),.05);O=vec4(fog(tlit(c,.6,vec3(0,1,0),normalize(uCam-vP),vP,vP,1.),vP),1);}

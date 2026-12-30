in vec3 vP,vN;in vec4 vK;flat in float vS;out vec4 O;
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
vec3 N=normalize(vN),c=vK.rgb,a=vec3(0);float w=vK.w;if(dot(N,uCam-vP)<0.)N=-N;if(abs(w-.23)<.01){c=vec3(floor(vS/65536.),floor(mod(vS,65536.)/256.),mod(vS,256.))/255.;c*=c;}else if(abs(w-.66)<.015)c=vec3(.35);else if(w>.85){a=c*.4;c=vec3(.02);}else if(w>.6&&w<.8)a=c*mix(.4,9.,uNight);
 if(uWinter>0.&&N.y>.7&&w<.6)c=mix(c,vec3(.8,.85,.93),uWinter*.8);O=vec4(fog(l1(c,N,1.)+a,vP),1);}

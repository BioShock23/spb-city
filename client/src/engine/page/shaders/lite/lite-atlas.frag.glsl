in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in float vG;out vec4 O;uniform sampler2D uAt;
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
vec3 c=vK.rgb,N=normalize(vN),a=vec3(0);float w=vK.w;if(vT.x<-1.5)w=0.;else if(vT.x>-.5){vec4 t=texture(uAt,vT);if(t.a<.45)discard;c*=t.rgb*t.rgb;}if(dot(N,uCam-vP)<0.)N=-N;if(w>.6)a=c*(w>.85?mix(1.4,4.,uNight):mix(.35,4.,uNight));else if(w>.22&&w<.38)c=vec3(.03);O=vec4(fog(l1(c,N,w>.85?0.:1.)+a,vP),vG>.5?2.+vG:1.);}

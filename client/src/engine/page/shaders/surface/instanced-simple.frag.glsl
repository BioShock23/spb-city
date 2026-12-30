in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in float vS;out vec4 O;void main(){
#include "../common/clip-discard.glsl"
 vec3 N=normalize(vN);if(dot(N,uCam-vP)<0.)N=-N;O=vec4(fog(vK.rgb*(mix(uAmbB,uAmbT,N.y*.5+.5)+uSunC*max(dot(N,uSun),0.)*.8+uNight*vec3(.34,.2,.1)),vP),1);}

in vec3 vP,vN,vR;in vec4 vK;flat in vec3 vS;flat in float vG;out vec4 O;
#ifndef DEPTH
#include "../../../shaders/human.glsl"

#endif
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN);if(dot(N,uCam-vP)<0.)N=-N;O=vec4(fog(hum(vK.rgb,vS.z,vR,vP,N,vK.w,vS.xy),vP),vG>.5?2.+vG:1.);
#endif
}

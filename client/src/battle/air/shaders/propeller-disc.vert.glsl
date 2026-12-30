in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;
#include "./plane-stand.glsl"

void main(){vQ=position;vP=iA.xyz+stand(iA,iB)*vec3(position*DISC_RADIUS,-DISC_AT)*iB.x;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

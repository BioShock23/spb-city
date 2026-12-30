in vec3 position,normal;in vec4 aLook,iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vL,vS;flat out vec3 vC;flat out float vK;
#include "./plane-stand.glsl"

void main(){vec3 p=position,n=normal;vK=aLook.w;vC=aLook.rgb;vS=normal;
 if(vK>BLADE_KIND_FROM&&vK<BLADE_KIND_TO){float t=uTime*31.,s=sin(t),c=cos(t);mat2 m=mat2(c,s,-s,c);p.xy=m*p.xy;n.xy=m*n.xy;}
 mat3 m=stand(iA,iB);vL=p;vP=iA.xyz+m*p*iB.x;vN=m*n;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

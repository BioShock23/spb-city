in vec3 position,normal,color;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vC;
void main(){float s=sin(iA.w),c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*position*iB.x;vN=turn*normal;vC=color;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

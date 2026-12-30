in vec3 position,normal;in float base;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN;flat out vec2 vK;
void main(){float s=sin(iB.x),c=cos(iB.x);mat3 tumble=mat3(1,0,0,0,c,s,0,-s,c);s=sin(iA.w);c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*tumble*(position*vec3(iB.y,iB.y,iB.z));vN=turn*tumble*normal;vK=vec2(base,iB.w);gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

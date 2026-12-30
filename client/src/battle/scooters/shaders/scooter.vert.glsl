in vec3 position,normal,color;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vC;
vec3 paint(float kind){return kind<.5?vec3(.2,.63,.04):kind<1.5?vec3(.9,.9,.86):vec3(1.,.64,.01);}
void main(){float s=sin(-iA.w),c=cos(iA.w),ls=sin(iB.x),lc=cos(iB.x);
 mat3 turn=mat3(c,0,-s,0,1,0,s,0,c)*mat3(lc,-ls,0,ls,lc,0,0,0,1);
 vP=iA.xyz+turn*(position*vec3(1.,iB.z,1.)-vec3(0,0,iB.w));vN=turn*normal;vC=color.r<0.?paint(iB.y):color;
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;flat out vec3 vO;
void main(){vO=iA.xyz;vP=vec3(iA.x+position.x*iA.z,position.y,iA.y+position.z*iA.z);gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

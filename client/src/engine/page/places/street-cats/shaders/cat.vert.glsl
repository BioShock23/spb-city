// вершинный шейдер котов и воробьёв: кости лежат в текстуре
in vec3 position,normal;in vec4 color;in vec3 aB;in vec3 iC;uniform sampler2D uBn;uniform mat4 uVP,modelMatrix;out vec3 vP,vN,vR;out vec4 vK;flat out vec2 vI;flat out float vG;
mat4 bn(float i){int y=int(i+.5);return mat4(texelFetch(uBn,ivec2(0,y),0),texelFetch(uBn,ivec2(1,y),0),texelFetch(uBn,ivec2(2,y),0),texelFetch(uBn,ivec2(3,y),0));}
void main(){mat4 m=bn(iC.x+aB.x);if(aB.z>.001)m=m*(1.-aB.z)+bn(iC.x+aB.y)*aB.z;vK=color;vR=position;vG=floor(iC.y/16.);vI=vec2(iC.y-vG*16.,iC.z);vec3 r=(m*vec4(position,1)).xyz+(modelMatrix[3].xyz-uCam);vP=r+uCam;vN=mat3(m)*normal;gl_Position=uVP*vec4(r,0)+uVP*vec4(uCam,1);}

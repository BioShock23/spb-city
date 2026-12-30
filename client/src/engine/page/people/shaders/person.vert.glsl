in vec3 position,normal;in vec4 color;in vec3 aB;in vec2 aT;uniform sampler2D uBn;uniform mat4 uW,uVP;out vec3 vP,vN;out vec4 vK;out vec2 vT;out float vH;out vec3 vR;flat out float vG;
mat4 bn(float i){int y=int(i+.5);return mat4(texelFetch(uBn,ivec2(0,y),0),texelFetch(uBn,ivec2(1,y),0),texelFetch(uBn,ivec2(2,y),0),texelFetch(uBn,ivec2(3,y),0));}
void main(){mat4 m=bn(aB.x);if(aB.z>.001)m=m*(1.-aB.z)+bn(aB.y)*aB.z;vK=color;
vG=bn(aB.x)[1][3];
#ifdef AIR
 float f=1.-bn(aB.x)[0][3];vK.w=color.w>1.?1.+(color.w-1.)*f:color.w*f;
#endif
 vT=aT;vR=position;vH=(m*vec4(position,1)).y+(aB.x+aB.z>.5?9.:0.);
 vec3 r=mat3(uW)*(m*vec4(position,1)).xyz+(uW[3].xyz-uCam);vP=r+uCam;vN=mat3(uW)*mat3(m)*normal;gl_Position=uVP*vec4(r,0)+uVP*vec4(uCam,1);}

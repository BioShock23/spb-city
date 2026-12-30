in vec3 position,normal,aT;in vec4 color;uniform mat4 uVR,uK[10];out vec3 vL,vR,vN;out vec4 vK;out vec2 vT;flat out vec3 vS;
void main(){mat4 m=uK[int(aT.x+.5)];vec4 q=m*vec4(position,1);vR=q.xyz;vN=mat3(m)*normal;vK=color;vT=aT.yz;mat3 I=transpose(mat3(uK[0]));vL=I*(q.xyz-uK[0][3].xyz);vS=I*uSun;gl_Position=uVR*q;}

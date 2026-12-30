in vec3 position,normal;in vec4 color;in vec4 iA;in vec4 iB;uniform mat4 modelMatrix,uVP;
out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out float vS;
void main(){vec3 p=position,n=normal;vK=color;vS=iB.w;vT=vec2(0);
 p*=vec3(iB.x,iB.y,iB.z);
 float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vP=p+iA.xyz+modelMatrix[3].xyz;vN=n;gl_Position=uVP*vec4(vP,1);}

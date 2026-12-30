in vec3 position,normal;in vec4 color;in vec4 iA;in vec4 iB;uniform mat4 modelMatrix,uVP;uniform float uR;
out vec3 vP,vN;out vec4 vK;flat out float vS;flat out float vG;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;}
void main(){vec3 p=position;float r=iB.w,y=p.y;if(color.w>.5&&(r<.955||iB.z<.5))p*=0.;
 p.xz*=iB.x;p.y*=iB.y*(.75+.75*r*r);float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);vec3 n=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c),b=iA.xyz+modelMatrix[3].xyz;
 float d=length(b.xz-uCam.xz),k=smoothstep(uR,uR*.6,d);float w=sin(uTime*1.7+b.x*.35+b.z*.22)*.5+sin(uTime*3.1+b.x*1.3-b.z*.9)*.22;float g=dot(b.xz,vec2(.86,-.51))*.42-uTime*2.1+1.6*sin(dot(b.xz,vec2(-.11,.19))+uTime*.13);vG=smoothstep(.25,1.,sin(g))*(gust(b.xz)-.15)*(1.+.4*uWet);p.xz+=vec2(.86,-.51)*(w*.16+.05+.75*max(vG,0.))*y*y*max(iB.y,.12);p.y*=1.-.22*max(vG,0.)*y;p.y*=k;
 // под ногами приминается
 float f=smoothstep(.55,.1,d);p.y*=1.-.75*f;if(uWinter>.5||k<.01)p*=0.;
 vP=p+b;vN=n;vK=vec4(color.rgb,color.w>.5?2.:y);vS=r;gl_Position=uVP*vec4(vP,1);}

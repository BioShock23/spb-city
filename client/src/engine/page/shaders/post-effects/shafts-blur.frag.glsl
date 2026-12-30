#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 c=texture(tA,vU);vec3 s=c.rga;float w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture(tA,vU+uD*float(i));float k=exp(-abs(q.b-c.b)/(c.b*.06+.1)-float(i*i)*.09);s+=q.rga*k;w+=k;}s/=w;O=vec4(s.xy,c.b,s.z);}

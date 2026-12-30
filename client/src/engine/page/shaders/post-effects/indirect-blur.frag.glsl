#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 c=textureLod(tA,vU,0.);vec3 s=c.rgb;float w=1.;for(int i=-2;i<=2;i++){if(i==0)continue;vec4 q=textureLod(tA,vU+uD*float(i),0.);float k=exp(-abs(q.a-c.a)/(c.a*.03+.05)-float(i*i)*.15);s+=q.rgb*k;w+=k;}O=vec4(s/w,c.a);}

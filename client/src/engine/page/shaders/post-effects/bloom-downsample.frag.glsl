#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;uniform float uT;
vec3 g(vec2 o){vec3 q=min(textureLod(tA,vU+o*uD,0.).rgb,vec3(60));
#ifdef FIRST
 float l=max(q.r,max(q.g,q.b)),k=clamp(l-uT*.6,0.,uT*.8);k=max(k*k/(uT*1.6),l-uT);q*=max(k,0.)/(l+.001);q/=1.+l*.06;
#endif
 return q;}
void main(){
#ifdef CHEAP
 vec3 c=(g(vec2(-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1)))*.25;
#else
 vec3 a=g(vec2(-1)),b=g(vec2(1,-1)),c_=g(vec2(-1,1)),d=g(vec2(1)),e=g(vec2(0));
#ifdef FIRST
 vec4 w=1./(1.+vec4(max(a.r,a.g),max(b.r,b.g),max(c_.r,c_.g),max(d.r,d.g)));float we=1./(1.+max(e.r,e.g));vec3 c=(a*w.x+b*w.y+c_*w.z+d*w.w+e*we)/(w.x+w.y+w.z+w.w+we);
#else
 vec3 c=(a+b+c_+d)*.125+e*.125+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.0625+(g(vec2(-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2)))*.03125;
#endif
#endif
 O=vec4(c,1);}

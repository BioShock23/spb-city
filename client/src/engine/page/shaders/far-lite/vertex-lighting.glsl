#define PHL
float sk_=1.,sp_=0.;vec3 gi_=vec3(0);
#include <commonFunctions>
float pm_(mat4 m){return length(vec3(m[0].x,m[1].x,m[2].x));}
vec3 ambL(vec3 N){return(mix(uAmbB,uAmbT,N.y*.5+.5)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*sk_+gi_;}

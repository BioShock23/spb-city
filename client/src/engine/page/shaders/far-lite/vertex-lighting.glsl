#define PHL
float sk_=1.,sp_=0.;vec3 gi_=vec3(0);
#include <commonFunctions>
float pm_(mat4 m){return length(vec3(m[0].x,m[1].x,m[2].x));}
// дымка fog() по частям: доля и цвет
float fogK(vec3 P,out vec3 c){vec3 v=P-uCam;float d=length(v);v/=d;float o=d*uFog*exp(-max(uCam.y,0.)/1300.),a=max(uCam.y,-3.)*uHz.y,b=max(P.y,-3.)*uHz.y,q=b-a;o+=o*o*.3+d*uHz.x*smoothstep(0.,90.,d)*(abs(q)<.02?exp(-a):(exp(-a)-exp(-b))/q);c=sky(normalize(vec3(v.x,max(v.y,.015),v.z)))+uSunC*uHz.z*pow(max(dot(v,uSun),0.),8.);return exp(-o);}
vec3 ambL(vec3 N){return(mix(uAmbB,uAmbT,N.y*.5+.5)+uHor*.2*max(dot(N,normalize(vec3(uSun.x,.15,uSun.z))),0.))*sk_+gi_;}

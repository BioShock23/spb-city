#include "../common/common-uniforms.glsl"
#include "../common/common-lib.glsl"
in vec2 vU;out vec4 O;uniform mat4 uIV;uniform vec3 uFd;uniform vec4 uLm[NLM];uniform int uLn_;
#include "./depth-read.glsl"

float vis(vec3 P){vec3 q=(uM1*vec4(P,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.49&&q.z<1.)return texture(uS1,q);q=(uM2*vec4(P,1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.49&&q.z<1.)return texture(uS2,q);return 1.;}
void main(){float d=z(vU);vec4 a=uIV*vec4(vU*2.-1.,1,1);vec3 v=normalize(a.xyz/a.w-uCam);float D0=d/max(dot(v,uFd),.05),D=min(D0,STL),r=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),s=0.,l=0.,pt=0.,fu=0.;
 if(uNight<.9||uSun.y>0.)for(int i=0;i<STN;i++){float t=(float(i)+r)/float(STN);t=D*t*t;float dt=t-pt;pt=t;vec3 p=uCam+v*t;
  float w=dt*exp(-max(p.y,0.)*.012-t*.0035);fu+=w;s+=vis(p)*w;}
 for(int i=0;i<uLn_;i++){vec3 L=uLm[i].xyz-uCam;float b=dot(L,v);if(b<-4.5)continue;float h2_=dot(L,L)-b*b;if(h2_>20.)continue;float h=sqrt(h2_+.02),k=1.-h2_/20.;l+=(atan((D0-b)/h)+atan(b/h))/h*k*k*k*uLm[i].w;}
 O=vec4(s,l,min(d,3e4),fu);}

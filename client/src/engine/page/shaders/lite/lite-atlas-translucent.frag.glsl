in vec3 vP,vN,vR;in vec4 vK;in vec2 vT;out vec4 O;uniform sampler2D uAt;
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
vec3 c=vK.rgb;float w=vK.w;if(vT.x<-1.5)w=0.;else if(vT.x>-.5){vec4 t=texture(uAt,vT);if(t.a<.45)discard;c*=t.rgb*t.rgb;}
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;bool f=c.r>7.;float k=1.,n=n2(f?vP.xz*.8+uTime*.1:c.r>3.?vR.xy*2.3+vR.z*1.7:vec2(0));
 if(f){c.r-=8.;k=.12+1.15*smoothstep(.36,.66,n);}else if(c.r>3.){c.r-=4.;float d=dot(N,V);k=smoothstep(.05,.95,d)*smoothstep(.3,.85,n*.7+d*.42);N=normalize(N+vec3(0,1.1,0));}
 bool g=w>1.;float A=g&&!f?(w-1.)*k:g?w-1.:w*k;if(A<.004)discard;O=vec4(fog(g?c*mix(1.2,3.2,uNight):l1(c,N,1.)+c*uNight*.12,vP),A);}

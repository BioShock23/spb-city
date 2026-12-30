in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;
#ifdef LM
in float vO;
#endif
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
int m=vM;
#ifdef LM
 if(m==32)discard;
#else
 if(m==31||m==25||m==35)discard;
#endif
 if(m==10){if(vK.a<.99&&dot(vN,uCam-vP)<0.)discard;float s=vK.a<.99&&vK.a<.25?.15:.3;if(abs(fract(vT.x/s)-.5)*s>.03&&abs(fract(vT.y/.8+.1)-.5)*.8>.035)discard;}
 vec3 N=normalize(vN),c=lin(vK.rgb),a=vec3(0);float h=vP.y;
#ifdef LM
 if(m==23||m==35)c=mix(c*.75,vec3(.14,.23,.19),.27)*.72;else if(m==1)c=vec3(.18);else if(m==2)c*=.72;else if(m==4)c*=.4;else if(m==3||m==15)c*=.92;
#else
 if(m==0||m==1||m==12)c=vec3(.13);else if(m==2)c*=.5;else if(m==3)c*=.46;else if(m==4)c*=.36;else if(m==8)c=vec3(.07,.075,.035);else if(m==24)c=vec3(.3);else if(m==34)a=c*uNight*.4;else if(m==23)c*=.8;
#endif
 if(m==11){c=vec3(.62,.31,.06);a=c*mix(uAmbB,uHr2,.6)*.9;}
 else if(m==18){c=vec3(.03);a=mix(uAmbB,uHr2,.5)*(.06+.5*pow(1.-abs(dot(N,normalize(uCam-vP))),4.))+vec3(1.,.75,.45)*uNight*.12;}else if(m==19)a=c*4.5*uNight;
 if(uWinter>0.&&N.y>.6&&m!=11)c=mix(c,vec3(.8,.85,.93),uWinter*.9);c*=1.-.2*uWet;
#ifdef LM
 a+=c*uNight*uNight*vec3(1.,.73,.42)*(.7*exp(-max(h,0.)*.045)+.14+.4*smoothstep(24.,55.,h));c*=.35+.65*clamp(vO,0.,1.);
#endif
 O=vec4(fog(l1(c,N,1.)+a,vP),1);}

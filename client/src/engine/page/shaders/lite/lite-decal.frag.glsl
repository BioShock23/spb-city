in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;
#include <roadDecals>
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
int m=vM;if(m==25){O=vec4(fog(vec3(.012,.013,.016)+uAmbT*.02,vP),min(1.,vT.x*1.5)*clamp((1.-abs(vT.y))/max(fwidth(vT.y),1e-4),0.,1.));return;}
 float pa=length(dFdx(vP)),pb=length(dFdy(vP)),px=max(pa,pb),kl=1.,km=0.,A=1.;vec3 N=normalize(vN),c=lin(vK.rgb),mc=vec3(0);bool wg=true;if(abs(N.y)>.7)px=min(px,1.6*sqrt(pa*pb));
 if(m==35){if(N.y<.5)discard;float d=length(vT)*.55;c=vec3(.07);A=smoothstep(.4+px,.39,d);}
#include <markings>
 O=vec4(fog(l1(c,N,1.)*kl+mc*km*mix(uAmbB,uHr2,.6)*.7,vP),A);}

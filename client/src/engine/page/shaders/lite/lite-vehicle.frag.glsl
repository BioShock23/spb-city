in vec3 vP,vN,vL;in vec4 vK;in vec2 vT;flat in float vS;flat in vec4 vA;out vec4 O;
const vec3 PC[8]=vec3[8](vec3(.56),vec3(.012),vec3(.36,.37,.385),vec3(.58),vec3(.1,.105,.115),vec3(.235,.014,.014),vec3(.022,.045,.115),vec3(.2));
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb,a=vec3(0);float w=vK.w,F=pow(1.-max(dot(N,V),0.),4.),r=0.;bool n=uNight>.2;
 if(w<.2){c*=vS>.965?vec3(.86,.52,.02):PC[int(vS*8.2)%8];c*=mix(1.,.3,smoothstep(.9,.2,vL.y));r=.06+.6*F;}else if(abs(w-.3)<.01){c=vec3(.03);r=.1+.8*F;}else if(abs(w-.52)<.004)c=vec3(.022);else if(abs(w-.53)<.005)c=vec3(.2);else if(w>.5&&w<.6)c=vec3(w<.57&&w>.555?.6:.04);
 else if(abs(w-.93)<.004){c=vec3(.3);if(n)a=vec3(6.,5.,3.8);}else if(abs(w-.96)<.004){c=vec3(.25,.008,.007);if(n)a=vec3(1.1,.03,.02);}else if(w>.6&&vA.z>.5)a=c*(n?3.:.4);
 O=vec4(fog(l1(c,N,1.)+a+mix(uAmbB,uHr2,smoothstep(-.1,.3,reflect(-V,N).y))*r*.8,vP),1);}

in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in vec4 vS;out vec4 O;uniform sampler2D uTa;uniform float uMs;
#include "./lite-light.glsl"

void main(){
#include "../common/clip-discard.glsl"
if(vK.w>1.5||vS.w<1.&&ign(gl_FragCoord.xy)>=vS.w)discard;float b=.12,lf=0.;bool cd=vK.w>.05;if(cd){vec4 x=texture(uTa,vT);if(x.a<.4)discard;b=x.b/x.a;if(uWinter>.5&&vS.x!=4.)b+=.2;}vec3 c=tcol(vS.x,vS.y,b,lf);if(vS.z==9.&&b>.72&&uWinter<.5)c=mix(vec3(.34,.16,.42),vec3(.65,.56,.7),(b-.7)*3.);if(vS.z==15.&&b>.72){float q=fract(vS.y*13.+step(.15,vK.w)*.31+step(.25,vK.w)*.4);c=(q<.36?vec3(.68,.2,.03):q<.52?vec3(.72,.7,.66):q<.7?vec3(.3,.07,.42):vec3(.7,.16,.25))*(.2+.45*(b-.2));}if(!cd)c*=.7;c*=mix(vec3(1),vec3(1.7,1.75,1.25),lf*(1.-.55*uNight));vec3 N=normalize(vN);
 O=vec4(fog(l1(c,cd?normalize(N*.6+vec3(0,.6,0)+uSun*1.4*lf):N,cd?.75:1.)*(cd?.45+.55*vK.z:.8),vP),1);}

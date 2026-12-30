#include "./light-dot-vertex-common.glsl"
#include "./lamp-color.glsl"
in vec2 aP;in vec4 aL;uniform vec4 uNr;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05)return;float k=floor(aL.y*255.+.5),dc=distance(aP,uNr.xy),a=k>2.5?1.:smoothstep(uNr.z,uNr.w,dc);if(a<=0.)return;
 vec3 p=vec3(aP.x,aL.x*63.75,aP.y);float d=distance(p,uCam);p.y+=min(5.,d*.0016);dot_(p,lc(k,aL.z)*a*uNight*(k>2.5?k>3.5?3.8:3.*(.35+.65*step(.45,fract(uTime*.5+aL.z))):5.),k>2.5?.8:1.15,1300.);}

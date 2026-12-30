#include "./light-dot-vertex-common.glsl"
in vec4 aA;in vec4 aB;uniform float uCd;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05||fract(aB.z*91.7)>uCd)return;vec3 m=vec3(aA.x+aA.z*.5,0,aA.y+aA.w*.5);float dc=distance(m.xz,uCam.xz),a=smoothstep(330.,480.,max(dc,uCam.y*2.));if(a<=0.||dc>16000.)return;
 float t=fract(aB.z+uTime*aB.w);vec3 p=vec3(aA.x+aA.z*t,mix(aB.x,aB.y,t)+.8,aA.y+aA.w*t),v=uCam-p;float d=length(v),f=dot(v/d,normalize(vec3(aA.z,0.,aA.w)));p.y+=min(4.,d*.0014);
 dot_(p,(f>0.?vec3(1.,.93,.78)*(2.+7.*f*f):vec3(1.,.04,.02)*(1.6+4.*f*f))*a*uNight,1.1,1300.);}

#include "./lamp-color.glsl"
in vec2 position;in vec2 aP;in vec4 aL;uniform mat4 uVP;out vec3 vC;out vec2 vU;out vec3 vP;flat out vec3 vL;
void main(){gl_Position=vec4(2,2,2,1);vC=vec3(0);vU=position;vP=vL=vec3(0);if(uNight<.05)return;float k=floor(aL.y*255.+.5);vec3 L=vL=vec3(aP.x,aL.x*63.75,aP.y);vec2 e=L.xz-uCam.xz;float d=length(e),hc=uCam.y-uWl,hl=L.y-uWl;if(d>6000.||d<4.||hc<.5)return;e/=d;
 float s=hc/(hc+hl)*d,sp=.09+.05*smoothstep(0.,300.,hc),a0=atan(hc,s),n=hc/tan(min(a0+sp*1.5,1.5)),f=min(hc/tan(max(a0-sp*.8,.004)),d*.985);
 float y=position.y*.5+.5,q=mix(n,f,y),w=max(.35+q*.006,1.6*q/900.);vP=vec3(uCam.x+e.x*q-e.y*w*position.x,uWl+.02,uCam.z+e.y*q+e.x*w*position.x);
 vC=lc(k,aL.z)*uNight*1.7*min(1.,pow(220./d,.8))*mix(1.,.07,smoothstep(12.,240.,hc))*exp(-d*uFog*.6)*.75*(1.-uWinter*.75);vU.y=(q-s)/(q<s?s-n+.01:f-s+.01);vec4 up=uVP*vec4(vP.x,uWl+.5+min(q*.004,1.),vP.z,1);gl_Position=uVP*vec4(vP,1);gl_Position.z=up.z/up.w*gl_Position.w;}

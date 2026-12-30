#include "./lamp-color.glsl"
in vec2 position;in vec4 aL4;uniform mat4 uVP;out vec3 vC;out vec2 vU;
void main(){vec3 L=vec3(aL4.x,aL4.y,aL4.z);vec2 e=uCam.xz-L.xz;float d=length(e),H=aL4.y-aL4.w*0.;e/=max(d,.01);float w=mix(3.4,.16,position.y),g=fract(aL4.w)*64.;float h=L.y-g;vec2 r=vec2(-e.y,e.x)*position.x*w*h*.2;vU=vec2(position.x,position.y);vec3 p=vec3(L.x+r.x,g+h*position.y,L.z+r.y);
 float up=clamp((uCam.y-L.y)/max(d,1.),0.,1.);vC=lc(floor(aL4.w),.5)*uNight*(.075+uWet*.2+uWinter*.06+uFog*180.)*smoothstep(140.,60.,d)*smoothstep(2.5,9.,d)*(1.-up);gl_Position=uVP*vec4(p,1);}

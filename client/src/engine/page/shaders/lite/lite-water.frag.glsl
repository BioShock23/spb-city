in vec3 vP;in vec4 vW;out vec4 O;uniform sampler2D uRefl,uRip;uniform vec4 uSt;uniform mat4 uMVP;uniform float uPx;
#include "./lite-light.glsl"

void main(){vec3 V=uCam-vP;float d=length(V);V/=d;vec2 p=vec2(vP.x,-vP.z);float t=uTime,fp=d*uPx/max(abs(V.y),.06);
 vec2 g=((texture(uRip,p/13.-vec2(t*.05,t*.02)).rg-.5)*.4+(texture(uRip,p.yx*vec2(1,-1)/4.3+vec2(t*.13,t*.05)).gr-.5)*.32+(texture(uRip,p/41.-vec2(t*.021,t*.009)).rg-.5)*.2)*(uWinter>.5?.3:.62);
 vec3 N=normalize(vec3(-g.x,1.,g.y)),r=reflect(-V,normalize(mix(vec3(0,1,0),N,.35+.4/(1.+d*.02))));r.y=abs(r.y)+.004;float F=.02+.98*pow(1.-max(dot(N,V),.02),4.2)/(1.+.5*smoothstep(1.,20.,fp));
 vec3 s=sky(r);if(uSt.w>.5){vec4 q=uMVP*vec4(r,0.);vec2 u=clamp(q.xy/max(q.w,.001)*.5+.5,.003,.997);s=min(texture(uRefl,u).rgb,vec3(14.));}
 vec3 c=mix(mix(vec3(.018,.027,.025),vec3(.07,.058,.04),uSt.y)*(uAmbT*1.1+uSunC*(.12+max(uSun.y,0.))*.8),s,F);if(uWinter>.5)c=mix(c,l1(vec3(.6,.66,.72),vec3(0,1,0),1.),smoothstep(.36,.5,texture(uRip,p/29.).b*.5+texture(uRip,p/57.+.6).b*.5)*.8);
 vec3 H=normalize(V+uSun);vec2 e=vec2(-H.x,-H.z)/H.y+vec2(-g.x,g.y);c+=uSunC*min(exp(-dot(e,e)*60.)*2.,6.)*step(0.,uSun.y)*(.02+.6*pow(1.-max(dot(V,H),0.),5.));O=vec4(fog(c,vP),1);}

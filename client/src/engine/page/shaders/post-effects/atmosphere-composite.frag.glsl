#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tC;uniform float uNight;uniform vec3 uHr2,uHor,uGlow,uSuC;uniform vec4 uHz;
#include <effects>
#ifndef SHF
uniform vec3 uFd3,uFdx,uFdy,uSu;
#endif
#include "./depth-read.glsl"
#include "./composite-effects.glsl"
/* к низкому солнцу сама дымка ярче предела для огней: предел поднимаем до цвета неба у горизонта, иначе даль темнее неба и шов */
float hzL(){vec3 v=normalize(uFd3+uFdx*(vU.x*2.-1.)+uFdy*(vU.y*2.-1.));float a=dot(normalize(v.xz),normalize(uSu.xz+1e-4)),s=max(dot(normalize(vec3(v.x,max(v.y,.015),v.z)),uSu),0.),w=smoothstep(0.,1.,.5+.5*a);vec3 h=mix(uHr2,uHor,w*w)+uGlow*.42*pow(s,6.)+uSuC*uHz.z*pow(s,8.);return max(h.r,max(h.g,h.b))*1.15*smoothstep(.45,.2,uSu.y)*smoothstep(-.5,.3,a)*(1.-uNight);}
void main(){vec4 q=texelFetch(tC,ivec2(gl_FragCoord.xy),0);vec3 c=comp(vU,q);/* далёкие огни мельче точки кадра: без предела рябят белым */{float d=z(vU);if(d>700.&&d<uNF.y*.97){float l=max(c.r,max(c.g,c.b));c/=1.+max(l-max(mix(.5,.1,uNight),hzL()),0.)*smoothstep(900.,4500.,d)*mix(1.6,6.,uNight)*(1.-smoothstep(1.004,1.02,q.a)/* облака под камерой, weather.js */);}}if(!(c.r+c.g+c.b<1e5))c=vec3(0);O=vec4(min(c,vec3(400)),q.a>1.9?q.a/* номер идущего человека */:clamp(q.a*4.-4.,0.,1.));}

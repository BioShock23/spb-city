uniform sampler2D uSea;uniform vec4 uSt; // uSt: волнение, наводнение, gs.water, отражение
vec4 seaT(vec2 p){return textureLod(uSea,vec2((p.x-(CITY_LEFT))/CITY_WIDTH,((CITY_TOP)-p.y)/CITY_HEIGHT),0.);}
float iceE(vec2 p,float o,float sh){float k=.5+.3*sin(p.x*.0061+1.7*sin(p.y*.0043))*sin(p.y*.0078+1.3*sin(p.x*.0052+2.))+.12*sin(p.x*.031+p.y*.017)*sin(p.y*.029-p.x*.011);return smoothstep(.36,.5,k+(1.-o)*.3+sh*.4);}
float seaA(float o){return(.22+.78*max(o,uSt.y*.45))*uSt.x;}
vec3 waveD(vec2 p,float t,float a,float c){vec3 r=vec3(0);float q,k,m;
#include <waveSum>
return r*a*(.75+.25*sin(p.x*.021+p.y*.034+t*.11)*sin(p.y*.017-p.x*.029-t*.07));}
float waveH(vec2 p,float t){return waveD(p,t,seaA(seaT(p).r),0.).x;}

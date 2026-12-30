uniform sampler2D uClA,uClB;uniform vec3 uCa,uCb;uniform vec2 uCx;
vec2 clU(vec3 d){return d.xz/(1.+d.y)*.49+.5;}
// rgb — свет облаков (уже умножен на плотность), a — сколько неба закрыто
vec4 clD(vec3 d){d.y=max(d.y,0.);vec4 q=mix(texture(uClA,clU(normalize(d+uCa*d.y))),texture(uClB,clU(normalize(d+uCb*d.y))),uCx.x)*uCx.y;q.rgb*=q.rgb*8.;return q;}
vec3 skyC(vec3 d){vec4 q=clD(d);return sky(d)*(1.-q.a)+q.rgb;}

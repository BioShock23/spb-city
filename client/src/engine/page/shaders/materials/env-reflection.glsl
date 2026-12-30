in float vO;vec3 lT,lB;
vec3 bp(vec3 N,vec2 s,float k){return normalize(N+(lT*s.x+lB*s.y)*k);}
// что видит блестящее: небо с облаками, кромка города, освещённая земля
vec3 envL(vec3 r,float ro){float y=r.y;vec3 s=sky(vec3(r.x,max(y,0.),r.z));
 if(uFast<.5&&y>0.){vec2 q=r.xz/(y+.16);float c=mt(13.,q*.11+uTime*.0004).r;s=mix(s,(uHor+uSunC*.1)*1.1,smoothstep(.45,.72,c)*smoothstep(.0,.25,y)*.65*(1.-ro));}
 vec3 g=(uSunC*max(uSun.y,.05)*.55+uAmbT*.8+vec3(1.,.55,.25)*uNight*.16)*vec3(.2,.19,.18);float q_=length(fwidth(r.xz)),h=.05+mix(.045,.09*mt(13.,vec2(atan(r.x,r.z)*.7,.3)).b,1./(1.+q_*q_*3e4)),e=.012+ro*.5+q_*2.;
 g*=mix(1.,.42,smoothstep(-.28,-.02,y))*(.35+.65*sk_);return mix(g,s,smoothstep(h-e,h+e,y));}

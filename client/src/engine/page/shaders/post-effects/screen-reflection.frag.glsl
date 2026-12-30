#include "../common/common-uniforms.glsl"
#include "../common/common-lib.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tC;uniform mat4 uVM,uIM;uniform vec2 uPx;
#include "./depth-read.glsl"
#include "./normal-from-depth.glsl"

vec2 pj(vec3 p){return p.xy/(-p.z*uPr)*.5+.5;}
void main(){ivec2 q0=ivec2(vU/uPx-.5);float al=min(min(texelFetch(tC,q0,0).a,texelFetch(tC,q0+ivec2(1,0),0).a),min(texelFetch(tC,q0+ivec2(0,1),0).a,texelFetch(tC,q0+1,0).a)),k=al<0.?-al:1.-al;/* меньше нуля — стекло дома: отражение не прибавляется к небу, а ложится поверх */if(k<.03){O=vec4(0);return;}float d=z(vU);if(d>900.){O=vec4(0);return;}vec3 P=ps(vU,d),V=normalize(P),N=mat3(uIM)*pnr(vU,P,uPx);
 vec3 W=(uIM*vec4(P,1)).xyz;if(N.y>.93){N=vec3(0,1,0);vec2 q=W.xz;float a=.004+.02*uWet;N.xz+=(vec2(n2(q*5.+uTime*uWet*1.5),n2(q.yx*5.3-uTime*uWet*1.7))-.5)*a*2.+(n2(q*.7)-.5)*a;N=normalize(N);}else if(abs(N.y)<.12){N=normalize(vec3(N.x,0.,N.z));if(al<0.){vec3 q=W*vec3(1.3,.9,1.3);N=normalize(N+(vec3(n2(q.xy+q.z),n2(q.zy+7.),n2(q.yx+q.z+3.))-.5)*.011);}}
 vec3 r=reflect(mat3(uIM)*V,N),R=mat3(uVM)*r;float g=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),t=.06+d*.004,pt=0.,hit=0.;vec2 u=vU;
 for(int i=0;i<SSN;i++){float st=t*(1.+g*.34);vec3 p=P+R*st;if(p.z>-.1)break;u=pj(p);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zz=z(u),df=-p.z-zz;
  if(df>0.){if(df<(st-pt)*1.6+.15+d*.004){float a=pt,b=st;for(int j=0;j<5;j++){float m=(a+b)*.5;p=P+R*m;u=pj(p);if(-p.z>z(u))b=m;else a=m;}hit=1.;break;}}pt=st;t*=1.34;}
 vec3 e=env(r);vec2 b=smoothstep(vec2(0),vec2(.07),u)*smoothstep(vec2(0),vec2(.07),1.-u);
 if(hit>.5){float f=b.x*b.y*smoothstep(-.02,.06,dot(R,V)+.6);O=vec4((min(texture(tC,u).rgb,vec3(24))-(al<0.?vec3(0):e))*f,f);}
 else if(al<0.)O=vec4(0);else{vec3 L=uSun-r;float h=length(L.xz-r.xz*dot(L.xz,r.xz)),v=L.y;O=vec4(uNight<.5?uSunC*exp(-h*h*700.-v*v*40.)*(.5+uWet)*step(0.,r.y):vec3(0),1);}}

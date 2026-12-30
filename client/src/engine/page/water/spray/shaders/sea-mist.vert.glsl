in vec3 position;uniform mat4 uVP;uniform vec2 uRes;out vec2 vA;
#include <waves>
void main(){vec2 c=uCam.xz,q=position.xy*260.;q.x+=uTime*.9;q=mod(q-c,260.)-130.+c;float o=seaT(vec2(q.x,-q.y)).r,d=distance(q,c),k=fract(position.z*7.+uTime*.05);vec3 p=vec3(q.x+k*3.,uWl+3.4+k*4.9,q.y);gl_Position=uVP*vec4(p,1);gl_PointSize=min(uRes.y*(9.+k*13.)/gl_Position.w,uRes.y*.6);vA=vec2(smoothstep(.03,.3,o)*smoothstep(130.,85.,d)*smoothstep(5.,14.,d)*sin(k*3.1416)*uWinter,position.z);if(vA.x<.01)gl_Position=vec4(2,2,2,1);}

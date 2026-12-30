in vec3 position;out vec3 vP;out vec4 vW;uniform mat4 uVP;uniform sampler2D uWk;uniform vec4 uWkO;
#include <waves>
void main(){vP=vec3(position.x+uCam.x,uWl,position.z+uCam.z);float r=length(position.xz);vW=vec4(0);if(r<900.&&uSt.x>.02){vec2 p=vec2(vP.x,-vP.z);float a=seaA(seaT(p).r)*(1.-smoothstep(500.,900.,r));vec3 w=waveD(p,uTime,a,position.y+r*.004);vP.y+=w.x;vW.x=w.x/max(a,.02);
 if(uWkO.w>0.&&r<120.){vec2 q=(p-uWkO.xy)*uWkO.z+.5;if(max(abs(q.x-.5),abs(q.y-.5))<.49){vec4 k=textureLod(uWk,q,0.);vP.y+=(k.g-k.b)*(1.-smoothstep(80.,120.,r));}}}
 gl_Position=uVP*vec4(vP,1);}

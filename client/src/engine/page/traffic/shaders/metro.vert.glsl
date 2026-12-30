precision highp float;precision highp int;in vec4 aP;in vec3 aN;
in vec4 aK;in vec2 aT;uniform mat4 uVP;uniform vec3 uO;uniform float uDoor,uEsc,uEt,uFl;uniform vec2 uPd;out vec3 vP,vN,vL;out vec4 vK;out vec2 vT;flat out int vM;
void main(){vec3 p=aP.xyz,n=aN;vM=int(aP.w+.5);if(vM==23||vM==24){p.z+=aK.a*uDoor*.6;}if(vM==29)p.z+=aK.a*(p.x>0.?uPd.x:uPd.y)*.7;if(vM==10){float s=-aK.a*uEsc*.4;s=fract(s/.4)*.4;p.z+=s-.4;p.y+=(s-.4)*ESCALATOR_SLOPE;if(p.y<.0)p.y=max(p.y,-.02);}
 if(vM==19){float s=mod(abs(aK.a)-sign(aK.a)*uEt,68.);p.z+=s;p.y+=s*ESCALATOR_SLOPE;}
 vL=p;p.xz*=uFl;n.xz*=uFl;p+=uO;
vP=p;vN=n;vK=aK;
 vT=aT;gl_Position=uVP*vec4(p,1);}

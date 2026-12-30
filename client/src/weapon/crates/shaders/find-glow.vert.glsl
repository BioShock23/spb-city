// position.z: 0 у ореола вокруг вещи, 1 у пятна на земле.
in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;flat out vec4 vS;out vec2 vSeen;
void main(){vec3 middle=iA.xyz+vec3(0,iB.w*.35,0),to=uCam-middle;float far=length(to),size=iB.w*mix(1.,1.7,smoothstep(12.,50.,far));
 vec3 side=normalize(vec3(-to.z,0,to.x)+vec3(1e-4,0,0)),up=normalize(cross(to,side));
 vP=position.z>.5?iA.xyz+vec3(position.x,0,position.y)*size+vec3(0,.07,0):middle+(side*position.x+up*position.y)*size;
 vQ=position.xy;vS=vec4(iB.rgb,position.z);vSeen=vec2(far,(vP.y-iA.y)/iB.w);gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.0004;}

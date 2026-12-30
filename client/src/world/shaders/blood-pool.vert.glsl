#define WALL_DEPTH 1.2
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;flat out vec3 vS;flat out vec3 vN;
void main(){vQ=position;bool wall=dot(iB.zw,iB.zw)>.5;vS=vec3(iB.x,fract(iB.y)/.99,wall?floor(iB.y)*.01:-1.);
 vN=wall?vec3(iB.z,0,iB.w):vec3(0,1,0);
 vP=iA.xyz+(wall?vec3(-iB.w,0,iB.z)*position.x+vec3(0,position.y,0):vec3(position.x,0,position.y))*iA.w;
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.00002*gl_Position.w+.0004;
 if(wall){vec3 d=vP-uCam;float far=length(d);vec4 near=uVP*vec4(d*max(.3,1.-WALL_DEPTH/far),0)+uVP*vec4(uCam,1);gl_Position.z=near.z/near.w*gl_Position.w;}}

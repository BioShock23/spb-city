// пар изо рта на морозе: три клуба на человека
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec3 vQ;
void main(){float j=floor(float(gl_VertexID)/4.),t=fract(uTime/3.3+iB.x)*3.3-j*.16,k=clamp(t/1.15,0.,1.);vec3 P=iA.xyz+modelMatrix[3].xyz+vec3(sin(iA.w),.12*k,cos(iA.w))*(.10+.42*(1.-exp(-2.4*k)));float s=(.035+.15*k)*step(.001,t)*step(t,1.149);
 vec3 F=normalize(uCam-P),R=normalize(vec3(F.z,0,-F.x)),U=cross(F,R);vQ=vec3(position,.0);vQ.z=(1.-k)*min(1.,t*7.);vP=P+(R*position.x+U*position.y)*s;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}

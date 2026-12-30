in vec3 position;in vec2 aT;uniform mat4 uVP;out vec3 vP;out vec2 vT;
void main(){vP=position;vT=aT;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.00002*gl_Position.w+.0004;}

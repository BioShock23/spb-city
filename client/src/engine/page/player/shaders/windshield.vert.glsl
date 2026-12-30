in vec3 position;in vec2 aB;uniform mat4 uVR,uK0;out vec2 vG;out vec3 vR;void main(){vec4 q=uK0*vec4(position,1);vR=q.xyz;vG=aB;gl_Position=uVR*q;}

in vec3 position;out vec3 vP;uniform mat4 uVP;void main(){vP=position;gl_Position=uVP*vec4(position,1);}

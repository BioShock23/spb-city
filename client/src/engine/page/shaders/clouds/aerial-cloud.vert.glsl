in vec3 position;uniform mat4 uVP;uniform vec4 uK0;out vec3 vP;void main(){vP=vec3(position.x*40000.,uK0.y-uCam.y,position.z*40000.);gl_Position=uVP*vec4(vP+uCam,1);}

precision highp float;in vec3 position;in vec4 aD;in vec4 aE;out vec4 vD;out vec4 vE;uniform vec4 uO;void main(){vD=aD;vE=aE;gl_Position=vec4((position.xy-uO.xy)*uO.z*2.,0,1);}

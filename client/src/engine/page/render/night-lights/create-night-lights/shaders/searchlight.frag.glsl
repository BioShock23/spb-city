in vec2 vQ;in vec3 vC;out vec4 O;void main(){float x=1.-abs(vQ.x);O=vec4(vC*x*x*(.42*exp(-vQ.y*3.6)+.02)*smoothstep(1.,.6,vQ.y)*smoothstep(0.,.004,vQ.y),1);}

in vec3 vP,vQ;out vec4 O;void main(){float a=exp(-dot(vQ.xy,vQ.xy)*3.2)-.05;if(a*vQ.z<.004)discard;O=vec4(fog(lit(vec3(.62),vec3(0,1,0),vP,1.,1.),vP),a*vQ.z*.34);}

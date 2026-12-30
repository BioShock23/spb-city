in vec3 vC;in vec2 vU;out vec4 O;void main(){float x=1.-abs(vU.x);O=vec4(vC*x*x*(3.-2.*x)*(.12+1.6*vU.y*vU.y*vU.y),1);}

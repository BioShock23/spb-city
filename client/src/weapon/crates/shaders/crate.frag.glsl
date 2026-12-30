in vec3 vP,vN,vC;out vec4 O;
void main(){vec3 N=normalize(vN);float pulse=.5+.5*sin(uTime*3.);
 vec3 c=lit(vC,N,vP,1.,1.)+vC*(.05+.12*pulse);O=vec4(fog(c,vP),1.);}

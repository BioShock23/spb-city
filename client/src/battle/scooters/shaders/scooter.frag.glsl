in vec3 vP,vN,vC;out vec4 O;
void main(){vec3 N=normalize(vN);vec3 c=max(vC.r,vC.g)>1.?vC:lit(vC,N,vP,1.,1.)+vC*.03;O=vec4(fog(c,vP),1.);}

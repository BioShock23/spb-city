in vec3 vL,vP,vN;
out vec4 O;
void main(){
  float t=clamp((vL.z-7.)/3.8,0.,1.);
  float flicker=sin(uTime*46.-t*22.)*.08+sin(uTime*73.+t*9.)*.05;
  float core=pow(1.-t,2.);
  float rim=abs(dot(normalize(vN), normalize(uCam-vP)));
  vec3 color=mix(vec3(.19,.41,1.8),vec3(1.4,.87,.33),core);
  color+=vec3(1.4,1.6,1.9)*pow(.5+.5*sin(t*25.-uTime*12.),4.)*(1.-t);
  O=vec4(color*(1.2+flicker),clamp((1.-t+flicker)*(.6+rim),0.,1.));
}

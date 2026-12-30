in vec3 vP,vN,vPaint,vLight;
in float vGloss;
out vec4 O;
void main(){
  vec3 n=normalize(vN),eye=normalize(uCam-vP);
  vec3 col=lit(vPaint,n,vP,1.,1.);
  if(vGloss>0.){
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
    col=mix(col,env(reflect(-eye,n)),vGloss*(.48+edge));
  }
  O=vec4(fog(col+vLight,vP),1.);
}

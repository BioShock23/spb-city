in vec2 position;
in vec4 iA,iB;
uniform mat4 modelMatrix,uVP;
out vec2 vQ;
out vec3 vP;
flat out float vAge,vTrail;

void main() {
  vAge=iA.w;
  vTrail=iB.w;
  vQ=position;
  vec3 toward=normalize(uCam-iB.xyz+vec3(.0001));
  vec3 right=normalize(cross(toward,vec3(.0001,1.,.0001)));
  vec3 up=cross(right,toward);
  if(vTrail>.5) {
    vec3 axis=iB.xyz-iA.xyz;
    vec3 side=normalize(cross(axis,toward)+.00001*up);
    float t=clamp(.3+vAge*7.+position.y*.28,.025,1.);
    vP=iA.xyz+axis*t+side*position.x*.21;
  } else {
    float radius=1.5+5.*(1.-exp(-vAge*8.));
    vP=iB.xyz+vec3(0.,1.+vAge*5.,0.)+toward*.45+radius*(right*position.x+up*position.y);
  }
  gl_Position=uVP*vec4(vP-uCam,0.)+uVP*vec4(uCam,1.);
}

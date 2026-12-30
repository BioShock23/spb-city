in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;d=max(0.,1.-d);O=vec4(vC*d*d*(1.+2.*d*d),1);}

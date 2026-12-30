in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;O=vec4(vC*smoothstep(1.,.1,d),1);}

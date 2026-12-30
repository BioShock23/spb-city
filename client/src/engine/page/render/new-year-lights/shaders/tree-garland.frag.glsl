in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);O=vec4(vC*(a*a*1.1+smoothstep(.45,.25,d)*.7),1);}

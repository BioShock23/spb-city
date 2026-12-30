in vec3 vP;in vec2 vQ;out vec4 O;
void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),d=smoothstep(1.,.97,r)*(.13+.1*pow(.5+.5*cos(a*4.+uTime*9.),3.));if(d<.01)discard;
 vec3 c=mix(vec3(.03),vec3(.6,.38,.05),smoothstep(.85,.9,r));O=vec4(fog(c*(uSunC+uAmbT*2.)*.35,vP),d);}

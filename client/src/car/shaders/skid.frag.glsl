in vec3 vP;in vec2 vT;out vec4 O;
void main(){float a=vT.x*(1.-smoothstep(45.,60.,uTime-vT.y));if(a<.01)discard;O=vec4(fog(lit(vec3(.012),vec3(0,1,0),vP,1.,1.),vP),a);}

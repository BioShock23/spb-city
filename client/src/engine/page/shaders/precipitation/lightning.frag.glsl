in vec2 vA;uniform vec4 uBolt;out vec4 O;void main(){float k=1.-abs(vA.x);O=vec4(mix(vec3(.55,.6,1.),vec3(1.),k)*uBolt.w*(k*k*60.*vA.y+6.*k*vA.y),1.);}

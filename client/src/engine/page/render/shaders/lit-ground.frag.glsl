precision highp float;precision highp sampler2DShadow;in vec2 vU;out vec4 O;uniform sampler2D tH;uniform sampler2DShadow uS2;uniform mat4 uM2;uniform vec4 uCtO;
float t(vec2 p,float y){vec3 q=(uM2*vec4(p.x,y,p.y,1)).xyz;return max(abs(q.x-.5),abs(q.y-.5))<.49?texture(uS2,q):-1.;}
void main(){float y=419.-429.*texture(tH,vec2(vU.x,1.-vU.y)).r;y=max(y,0.);vec2 p=uCtO.xy+vU*uCtO.z;float l=t(p,1.5),h=t(p,10.);if(l<0.){if(uCtO.w>.5)discard;l=.5;h=.6;}float o=y<3.5?1.:0.;O=vec4(min(y/64.,1.),o,l*o,h*o);}

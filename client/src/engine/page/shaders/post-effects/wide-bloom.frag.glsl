#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec3 c=vec3(0);for(int i=0;i<9;i++){vec2 o=vec2(i%3,i/3)-1.;c+=texture(tA,vU+o*uD*1.7).rgb*(2.-abs(o.x))*(2.-abs(o.y));}O=vec4(texture(tA,vU).rgb*1.9+c*(1.045/16.),1);}

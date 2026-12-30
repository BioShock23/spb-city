#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec3 c=vec3(0);for(int i=0;i<16;i++)c+=texture(tA,vU+(vec2(i&3,i>>2)*2.-3.)*uD).rgb;O=vec4(c/16.,1);}

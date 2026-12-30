in vec2 vU;out vec4 O;uniform vec4 uSp;
#include "./cloud-density.glsl"

void main(){vec2 g=uSp.xy+(vU-.5)*uSp.z;float s=0.;for(int i=0;i<6;i++){float h=.06+.1*float(i);s+=dn(vec3(g.x,mix(uK0.x,uK0.y,h),g.y),false);}O=vec4(smoothstep(.45,1.,1.-exp(-s*(uK0.y-uK0.x)*.1*.2)));}

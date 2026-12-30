// смаз движения
#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tC;uniform vec4 uOs,uBx;uniform mat4 uPM,uPB,uIV;uniform float uMb;
#include "./depth-read.glsl"

void main(){vec3 c=textureLod(tC,vU,0.).rgb;float r=pgn(gl_FragCoord.xy);
{float d=textureLod(tD,vU,0.).r;vec4 e=vec4(vU*2.-1.,d*2.-1.,1),p=uPM*e;if(uBx.w>0.){vec4 w=uIV*e;if(distance(w.xyz/w.w,uBx.xyz)<uBx.w)p=uPB*e;/* свой транспорт едет вместе с камерой */}vec2 v=(p.xy/p.w*.5+.5-vU)*uMb;float l=length(v*uOs.xy);if(l>.8){v*=min(1.,uOs.y*.05/l);vec3 s=vec3(0);for(int i=0;i<12;i++)s+=textureLod(tC,clamp(vU+v*((float(i)+r)/12.-.5),0.,1.),0.).rgb;c=s/12.;}}
 O=vec4(c,1);}

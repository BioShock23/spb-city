#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform vec2 uPx;uniform float uFr;
#include "./depth-read.glsl"
#include "./normal-from-depth.glsl"

void main(){float d=z(vU);if(d>700.){O=vec4(1,d,0,1);return;}vec3 P=ps(vU,d),N=pnr(vU,P,uPx),V=normalize(-P);float R=mix(1.5,7.,smoothstep(4.,120.,d)),s=0.;
#ifdef G4
 ivec2 g4=ivec2(gl_FragCoord.xy)&3;float r1=float((g4.x*4+g4.y)*7%16)/16.,r2=(float((g4.x+g4.y*2)*5%8)+.5)/8.;/* узор 4×4: его снимают четыре выборки в comp() */
#else
 float r1=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),r2=fract(r1*7.13+gl_FragCoord.x*.5+gl_FragCoord.y*.25);
#endif
 for(int i=0;i<2;i++){float f=(float(i)+r1)*1.5707963;vec2 w=vec2(cos(f),sin(f));vec3 D=vec3(w,0),Q=D-dot(D,V)*V,A=normalize(cross(D,V)),pn=N-A*dot(N,A);float L=length(pn)+1e-4,cn=clamp(dot(pn,V)/L,0.,1.),n=sign(dot(Q,pn))*acos(cn);vec2 h=vec2(cos(n-1.5707963),cos(n+1.5707963)),o=w*min(vec2(R/d)/uPr*.5,vec2(.16));
  for(int k=0;k<2;k++){float lo=h[k],c=lo;for(int j=0;j<5;j++){float t=(float(j)+r2)/5.;t=t*t+.012;vec2 u=vU+o*t*(k==0?-1.:1.);vec3 v=ps(u,z(u))-P;float l=length(v)+1e-4;c=max(c,mix(lo,dot(v,V)/l,clamp(1.6-1.6*l*l/(R*R),0.,1.)));}h[k]=c;}
  float a=n+max(-acos(h.x)-n,-1.5707963),b=n+min(acos(h.y)-n,1.5707963),sn=sin(n);s+=L*.25*((cn+2.*a*sn-cos(2.*a-n))+(cn+2.*b*sn-cos(2.*b-n)));}
 #ifdef G4
 O=vec4(mix(1.,pow(clamp(s*.5,0.,1.),2.),smoothstep(.5,1.8,d)),d,0,1);/* вплотную к стене угол занимает полэкрана — там не затеняем */
 #else
 O=vec4(pow(clamp(s*.5,0.,1.),1.2),d,0,1);
 #endif
 }

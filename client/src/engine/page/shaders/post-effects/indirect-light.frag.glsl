#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uPx;uniform float uFr;
#include "./depth-read.glsl"
#include "./normal-from-depth.glsl"

float bc(uint v){v=v-((v>>1u)&0x55555555u);v=(v&0x33333333u)+((v>>2u)&0x33333333u);return float((((v+(v>>4u))&0xF0F0F0Fu)*0x1010101u)>>24u);}
float ac(float x){float a=abs(x),r=(1.5707963-.156583*a)*sqrt(1.-min(a,1.));return x<0.?3.14159265-r:r;}
void main(){float d=z(vU);if(d>140.){O=vec4(0,0,0,min(d,3e4));return;}vec3 P=ps(vU,d),N=pnr(vU,P,uPx),V=normalize(-P),G=vec3(0);P+=N*d*.002;float R=mix(6.,30.,smoothstep(3.,50.,d)),th=mix(.5,2.5,smoothstep(5.,80.,d)),r1=pgn(gl_FragCoord.xy+5.588238*mod(uFr,16.)),r2=fract(r1*7.13+gl_FragCoord.x*.5+gl_FragCoord.y*.25);
 vec2 sc=min(vec2(R/d)/uPr*.5,vec2(.4,.45));
 for(int i=0;i<2;i++){float f=(float(i)+r1)*1.5707963;vec2 w=vec2(cos(f),sin(f));vec3 D=vec3(w,0),Q=D-dot(D,V)*V,A=normalize(cross(D,V)),pn=N-A*dot(N,A);float L=length(pn)+1e-4,n=sign(dot(Q,pn))*ac(clamp(dot(pn,V)/L,0.,1.));uint mk=0u;
  for(int k=0;k<2;k++){float sg=k==0?-1.:1.;for(int j=0;j<7;j++){float t=(float(j)+r2)/7.;t=t*t+.006;vec2 u=vU+w*sc*t*sg;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec4 q=textureLod(tA,u,0.);if(q.a>2.9e4)continue;vec3 v=ps(u,q.a)-P;float l=length(v)+1e-4;vec3 h=v/l;
   float a=ac(dot(h,V)),b=ac(dot(normalize(v-V*th),V));vec2 x=clamp((vec2(a,b)*sg-n)/3.14159265+.5,0.,1.);if(x.x>x.y)x=x.yx;uint i0=uint(x.x*32.),c=uint(ceil((x.y-x.x)*32.));if(c==0u||i0>31u)continue;uint bt=(c>31u?0xFFFFFFFFu:(1u<<c)-1u)<<i0,nw=bt&~mk;mk|=bt;if(nw==0u)continue;
   vec2 e=smoothstep(vec2(0),vec2(.06),u)*smoothstep(vec2(0),vec2(.06),1.-u);G+=q.rgb*bc(nw)*max(dot(N,h),0.)*sqrt(max(1.-dot(h,V)*dot(h,V),0.))*e.x*e.y*clamp(2.-2.*l/R,0.,1.);}}}
 O=vec4(G*(3.14159265/64.),min(d,3e4));if(!(O.r+O.g+O.b<1e4))O.rgb=vec3(0);}

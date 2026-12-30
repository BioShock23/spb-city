#include "./precision.glsl"
#include <effects>
in vec2 vU;out vec4 O;uniform sampler2D tC,tB,tEv;uniform float uExp,uBl,uT2,uSh;uniform vec3 uTint,uLn,uFg,uFl;uniform vec4 uFk;uniform vec2 uPx;
#include "./depth-read.glsl"
#include "./composite-effects.glsl"
#include "../color-grade.glsl"

#ifdef STARS
uniform sampler2D tST;
#endif
#ifdef BL2
uniform sampler2D tB2;uniform vec4 uB2;
#endif
#ifdef SUNF
uniform vec3 uSp,uSuC;flat in float vS;
#endif
#ifdef DROP
uniform sampler2D tDrop;uniform float uDrop;
#endif
vec2 w_;vec3 g(vec2 o){vec3 q=texture(tC,w_+o*uPx).rgb;return q/(1.+max(q.r,max(q.g,q.b)));}
void main(){w_=vU;
#ifdef DROP
 vec2 dr_=(texture(tDrop,vU).xy-.5)*uDrop;w_+=dr_*.035;
#endif
 vec4 q=texture(tC,w_);vec2 v=vU-.5;float r2=dot(v,v);
#ifdef CHR
 {vec2 e=v*smoothstep(.2,.5,r2)*uLn.x*.0013;q.r=texture(tC,w_+e).r;q.b=texture(tC,w_-e).b;}
#endif
 vec3 c=q.rgb;
#ifdef SHP
 {vec3 m=c/(1.+max(c.r,max(c.g,c.b))),a=g(vec2(0,1)),b=g(vec2(0,-1)),d=g(vec2(1,0)),e=g(vec2(-1,0)),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e))),x=(hi-lo)*.12;m=clamp(m+(m*4.-a-b-d-e)*uSh,max(lo-x,vec3(0)),min(hi+x,vec3(.997)));c=m/(1.-max(m.r,max(m.g,m.b)));}
#endif
#ifdef COMPO
 c=comp(w_,vec4(c,q.a));
#endif

#ifdef BL2
 /* широкое свечение — из 1/16 кадра, кубический сплайн четырьмя выборками */
 {vec2 p=w_*uB2.xy-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f,a=(1.-3.*f+3.*f2-f3)/6.,b=(4.-6.*f2+3.*f3)/6.,d=(1.+3.*f+3.*f2-3.*f3)/6.,e=f3/6.,g=a+b,h=d+e,u=(i-.5+b/g)*uB2.zw,v=(i+1.5+e/h)*uB2.zw;c+=((texture(tB2,u).rgb*g.x+texture(tB2,vec2(v.x,u.y)).rgb*h.x)*g.y+(texture(tB2,vec2(u.x,v.y)).rgb*g.x+texture(tB2,v).rgb*h.x)*h.y)*uBl;}
#endif
 c+=texture(tB,w_).rgb*uBl;
#ifdef DROP
 {float k=smoothstep(.015,.07,length(dr_));if(k>0.){vec3 a=vec3(0);for(int i=0;i<8;i++){float t=float(i)*2.4+vU.x*900.;a+=min(texture(tC,w_+vec2(cos(t),sin(t))*sqrt(float(i)+.5)*uPx*4.5).rgb,vec3(4));}a*=.125;c=mix(c,a*(1.+clamp(dr_.y*.6,-.12,.4)),k*.85);}}
#endif
#ifdef STARS
 c+=texture(tST,vU).rgb*uLn.y;
#endif
#ifdef SUNF
 if(vS>0.){vec2 a=(vU-uSp.xy)*vec2(uPx.y/uPx.x,1);float d=length(a)+.001,t=atan(a.y,a.x);vec3 f=vec3(.012/(d*d*8.+.012))*.35+pow(abs(cos(t*3.+.35)),90.)*.05/(d*3.+.06)*smoothstep(.6,0.,d);
  for(int i=0;i<4;i++){float k=float(i),s=1.-(.55+k*.42)*(k==2.?-.6:1.)-0.;vec2 p=(vU-.5-(uSp.xy-.5)*(s-.35*k))*vec2(uPx.y/uPx.x,1);float R=.018+.022*k;f+=smoothstep(R,R*.75,length(p))*.018*(k==1.?vec3(.4,.9,1.):k==3.?vec3(1.,.5,.35):vec3(.7,1.,.6));}
  c+=uSuC*f*vS*uLn.y;}
#endif
 c*=uExp*texture(tEv,vec2(.5)).r*uTint;c*=1.-r2*(.3+uLn.x*.55+uFk.w);c=grade(c);
#ifdef FILM
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uFk.x);c=(c-.5)*uFk.y+.5;c=c*uFg+uFl*(1.-c);
#endif
 float n=fract(sin(dot(gl_FragCoord.xy+uT2,vec2(12.9898,78.233)))*43758.5)-.5;c+=n*(1./170.+(uLn.z+uFk.z*.06)*(1.-.6*dot(c,vec3(.33))));O=vec4(c,1);}

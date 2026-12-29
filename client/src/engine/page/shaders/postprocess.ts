export const screenVertex = 'in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}';

export const ambientOcclusionFragment = `precision highp float;precision highp sampler2D;in vec2 vU;out vec4 O;uniform sampler2D tD;uniform vec2 uNF,uPr,uPx;
float z(vec2 u){float d=textureLod(tD,u,0.).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec3 ps(vec2 u,float d){return vec3((u*2.-1.)*uPr*d,-d);}
void main(){float d=z(vU);if(d>900.){O=vec4(1,d,0,1);return;}vec3 P=ps(vU,d);vec2 e=uPx;vec3 a=ps(vU+vec2(e.x,0),z(vU+vec2(e.x,0)))-P,b=P-ps(vU-vec2(e.x,0),z(vU-vec2(e.x,0))),c=ps(vU+vec2(0,e.y),z(vU+vec2(0,e.y)))-P,f=P-ps(vU-vec2(0,e.y),z(vU-vec2(0,e.y)));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));

#ifdef G4
 ivec2 g4=ivec2(gl_FragCoord.xy)&3;float r=float((g4.x*4+g4.y)*7%16)*.3927,
#else
 float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,
#endif
 R=mix(.9,3.,smoothstep(5.,60.,d)),s=0.;for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,an=r+float(i)*2.4;vec2 o=vec2(cos(an),sin(an))*t*R/d/uPr*.5;o=clamp(o,-.18,.18);float q=z(vU+o);vec3 v=ps(vU+o,q)-P;float l=length(v);s+=max(dot(v,N)/l-.12,0.)*smoothstep(R*1.6,R*.4,l);}
 O=vec4(clamp(1.-s/14.*2.3,0.,1.),d,0,1);}`;

export const occlusionBlurFragment =
  'precision highp float;in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 c=texture(tA,vU);float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture(tA,vU+uD*float(i));float k=exp(-abs(q.g-c.g)/(c.g*.03+.05));s+=q.r*k;w+=k;}O=vec4(s/w,c.g,0,1);}';

#include "./vertex-shadow.glsl"

in vec4 vA,vE,vG;in vec3 vS_;in vec2 vU;flat in vec3 fN;flat in vec4 fW,fG,fO,fB,fR,fX;flat in vec3 fL;out vec4 O;
vec3 bpal(float h){return h<.3?vec3(.5,.49,.46):h<.45?vec3(.2,.3,.38):h<.58?vec3(.24,.33,.24):h<.7?vec3(.5,.42,.26):h<.8?vec3(.38,.2,.14):h<.9?vec3(.6,.6,.58):vec3(.3,.31,.32);}
void main(){float v=vU.y-fG.z;vec2 g=vec2(vU.x/fG.x,v/fG.y),id=floor(g),c=vec2((g.x-id.x-.5)*fG.x,(g.y-id.y)*fG.y),e=fwidth(vU)+.01;
 vec3 w=id.y<1.?fL:fW.rgb;float in_=step(0.,id.y)*step(id.y,fG.w-1.);
 if(fB.a>0.&&c.y>fR.x&&c.y<fR.y&&mod(id.x+floor(fX.x*5.),fR.z)<fR.w)w=mix(w,fB.rgb,fB.a*in_);
 if(fX.w>.5&&id.y>0.&&c.y<.98&&abs(c.x)<1.4){float m=mod(id.x,6.);if(m==4.||m==2.-fX.w)w=mix(w,bpal(h2(vec2(id.x*3.+fX.x*91.,id.y)))*.95,in_);}
 vec2 a=clamp((fO.xz-abs(c-vec2(0.,fO.y)))/e+.5,0.,1.);float k=mix(a.x*a.y,fO.w,smoothstep(.35,1.1,max(e.x,e.y)/min(fG.x,fG.y)*2.))*in_*step(1e-4,fO.w);
 vec3 fr_=vec3(0);float fk=0.;if(e.x<.14&&in_>.5&&fO.w>0.){vec2 q=c-vec2(0.,fO.y),h=fO.xz,o=abs(q)-h;float d=max(o.x,o.y),n=smoothstep(.14,.05,e.x),z=min(min(-d,abs(q.x)),abs(q.y-h.y*.36));fr_=mix(vec3(.62,.6,.55),w*.55,.35);fk=smoothstep(.055+e.x,.055-e.x*.5,z)*n*step(d,0.);w*=1.+.16*n*smoothstep(.2+e.x,.2-e.x,d)*step(0.,d);w*=1.-.35*n*smoothstep(.09,.0,abs(q.y+h.y+.07));}
 if(e.x<.14&&id.y<1.&&fX.z>.8&&v>0.){float m=abs(fract(v/.46)-.5)*.92;w*=1.-.2*smoothstep(.41,.46,m)*smoothstep(.12,.04,e.x);}
 float ao=mix(fX.z,1.,smoothstep(0.,8.,vU.y)),S=vA.w>0.?shF(vS_,fN):0.;vec3 l=vA.rgb*ao;
 if(uNight>.5&&fW.a!=0.){float cs;if(fW.a>0.){cs=cos(3.14159*vU.x/fG.x);cs*=cs;cs=1.5*mix(cs*cs*cs*cs,cs,smoothstep(1.,15.,vU.y));l+=vec3(1.,.72,.4)*uNight*fW.a*(.14+cs)*(exp(-vU.y*.085)+.07)*vG.a;}else{cs=.5+.5*cos(vU.x*.63);l+=vec3(1.,.7,.42)*uNight*.42*(.3+cs*cs)*(exp(-vU.y*.17)+.12)*vG.a;}}
 vec3 q=w*(uSunC*(vA.w*S)+l),gl=vG.rgb;
 if(uNight>.05&&k>.0){float r=h2(vec2(id.x+fX.y*71.,id.y+fX.x*131.)),r2=fract(r*37.7);gl+=mix(vec3(1.,.5,.17),mix(vec3(1.,.7,.38),vec3(.72,.85,1.),step(.9,r2)),fract(r*3.3))*(uNight*2.*(.35+.8*r2)*.95*vG.a*step(liv(r),uLit*.95));}
 O=vec4(mix(q,mix(gl,fr_*(uSunC*(vA.w*S)+l),fk),k)+vE.rgb,1);}

// временное сглаживание по прошлому кадру
#include "./precision.glsl"
in vec2 vU;out vec4 O;uniform sampler2D tC,tH;uniform vec4 uRs,uOs;uniform vec2 uJ;uniform mat4 uPM,uPB,uIV,uPV;uniform vec4 uBx,uMa[10],uMb[10],uMc[10],uWk[64];uniform int uMn;uniform float uRe;
#include "./depth-read.glsl"

vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0025);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 cy(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec4 hs(vec2 u){vec2 p=u*uOs.xy,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*uOs.zw,b=(c+o)*uOs.zw,d=(c+2.)*uOs.zw;
 vec4 m=textureLod(tH,b,0.);vec3 s=tm(m.rgb)*w.x*w.y;float k=w.x*w.y,q;q=w.x*w0.y;s+=tm(textureLod(tH,vec2(b.x,a.y),0.).rgb)*q;k+=q;q=w0.x*w.y;s+=tm(textureLod(tH,vec2(a.x,b.y),0.).rgb)*q;k+=q;q=w3.x*w.y;s+=tm(textureLod(tH,vec2(d.x,b.y),0.).rgb)*q;k+=q;q=w.x*w3.y;s+=tm(textureLod(tH,vec2(b.x,d.y),0.).rgb)*q;k+=q;return vec4(max(s/k,vec3(0)),m.a);}
void main(){vec2 pr=vU*uRs.xy;ivec2 ic=ivec2(floor(pr+uJ)),mx=ivec2(uRs.xy)-1;vec2 cc=vec2(ic)+.5-uJ-pr;float up=uOs.x*uRs.z,kn=2.3*mix(1.,up*up,.6);
 vec3 s=vec3(0),m1=vec3(0),m2=vec3(0),mi=vec3(9),ma=vec3(-9),sw_=vec3(0);float ww=0.,w=0.,re=0.,dn=2.,df=0.,dc=0.;ivec2 dp=ic;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(ic+ivec2(x,y),ivec2(0),mx);vec4 c=texelFetch(tC,q,0);vec3 v=yc(tm(c.rgb));vec2 o=cc+vec2(x,y);float k=exp(-kn*dot(o,o));s+=v*k;w+=k;k=exp(-.8*dot(o,o));sw_+=v*k;ww+=k;re=max(re,c.a>1.9?0.:c.a);m1+=v;m2+=v*v;mi=min(mi,v);ma=max(ma,v);float d=texelFetch(tD,q,0).r;if(d<dn){dn=d;dp=q;}df=max(df,d);if(x==0&&y==0)dc=d;}
 s/=w;m1/=9.;m2=sqrt(max(m2/9.-m1*m1,vec3(0)));
 vec2 su=(vec2(dp)+.5)*uRs.zw;vec4 nd=vec4(su*2.-1.,dn*2.-1.,1),pv=uPM*nd;
 // едущие рядом машины: точка внутри короба машины берётся оттуда, где эта машина была кадр назад
 if(uMn>0&&lz(dn)<90.){vec4 q=uIV*nd;vec3 p=q.xyz/q.w;for(int i=0;i<uMn;i++){vec4 A=uMa[i],B=uMb[i],C=uMc[i];vec2 r=p.xz-A.xy;float f=r.x*B.x-r.y*B.y,g=r.x*B.y+r.y*B.x;if(abs(f)<B.w&&abs(g)<B.z&&p.y>A.z+.06&&p.y<A.z+A.w){pv=uPV*vec4(C.x+f*sin(C.w)+g*cos(C.w),p.y+C.z,C.y-f*cos(C.w)+g*sin(C.w),1);break;}}}
 if(uBx.w>0.){vec4 wp=uIV*nd;if(distance(wp.xyz/wp.w,uBx.xyz)<uBx.w)pv=uPB*nd;}
 // люди: в альфе города номер человека (2+номер), по номеру — его сдвиг за кадр; дробное число — поверх человека легло прозрачное
 {float a=texelFetch(tC,dp,0).a-2.;int i=int(a+.5);if(a>.5&&i<64&&abs(a-float(i))<.02){vec4 q=uIV*nd;pv=uPV*vec4(q.xyz/q.w-uWk[i].xyz,1);}}
 vec2 vl=pv.xy/pv.w*.5+.5-(su-uJ*uRs.zw),hu=vU+vl;float zn=lz(dn)*pv.w,zf=lz(df)*pv.w,al=1.,sp=length(vl*uOs.xy);
 if(uRe<.5&&hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.&&pv.w>0.){vec4 h=hs(hu);
  float bad=smoothstep(0.,1.,max((zn*.93-.04-h.a)/(zn*.05+.02),(h.a-zf*1.07-.04)/(zf*.07+.04)));
  vec3 hy=yc(h.rgb),e=m2*mix(1.6,1.05,min(sp*.25,1.))+.0015,lo=max(m1-e,mi-.01),hi=min(m1+e,ma+.01),c=(lo+hi)*.5,x=(hi-lo)*.5,d=hy-c,q=abs(d/x);float n=max(q.x,max(q.y,q.z));if(n>1.&&uRe>-.5)hy=c+d/n;
  float cf=exp(-kn*dot(cc,cc));al=mix(.055,.13,min(sp*.12,1.))*mix(1.,cf*1.6,step(1.02,up));al=max(al,max(bad*.85,re*.75));al=max(al,smoothstep(2.,7.,n)*.5);/* история чужая (мимо едет машина): верим новому кадру */al=clamp(al,.02,1.);/* истории нет: край сглаживают соседи */s=mix(s,sw_/ww,smoothstep(.25,.6,al));
  float a1=al/(1.+s.x*1.5),a0=(1.-al)/(1.+hy.x*1.5);s=(s*a1+hy*a0)/(a1+a0);}
 O=vec4(max(it(cy(s)),vec3(0)),min(lz(dc),6e4));}

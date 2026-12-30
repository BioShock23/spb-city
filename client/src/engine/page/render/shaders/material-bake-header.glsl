#version 300 es
// шумы для генерации текстур материалов
precision highp float;precision highp int;precision highp sampler2D;out vec4 O;uniform vec2 uZ;uniform int uI;
uint hs(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
int md(int a,int b){a=a%b;return a<0?a+b:a;}
uint hc(ivec2 c,ivec2 p,int s){return hs(uint(md(c.x,p.x))+hs(uint(md(c.y,p.y))+uint(s)*7919u));}
// ещё одно случайное из готового. fract(x*7.) не годится: Direct3D считает его от номера клетки нулём
float rd(float x,int k){return uintBitsToFloat(hs(floatBitsToUint(x)+uint(k)*7919u)>>9|0x3f800000u)-1.;}
float h1(ivec2 c,ivec2 p,int s){return uintBitsToFloat(hc(c,p,s)>>9|0x3f800000u)-1.;}
vec2 h2(ivec2 c,ivec2 p,int s){uint h=hc(c,p,s);return uintBitsToFloat(uvec2((h&65535u)<<7,(h>>16)<<7)|0x3f800000u)-1.;}
// шумы с повтором: p в клетках, q — период
float vn(vec2 p,ivec2 q,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,q,s),h1(i+ivec2(1,0),q,s),f.x),mix(h1(i+ivec2(0,1),q,s),h1(i+ivec2(1,1),q,s),f.x),f.y);}
float gd(ivec2 c,ivec2 q,int s,vec2 d){float a=h1(c,q,s)*6.2832;return dot(vec2(cos(a),sin(a)),d);}
float gn(vec2 p,ivec2 q,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<4+uI;k++){ivec2 c=ivec2(k&1,k>>1);vec2 o=vec2(c),e=mix(1.-w,w,o);r+=gd(i+c,q,s,f-o)*e.x*e.y;}return 1.5*r;}
// несколько частот: u 0..1, q клеток на плитку, n частот; около −1..1
float fb(vec2 u,ivec2 q,int n,int s){float a=.5,r=0.;for(int i=0;i<n+uI;i++){r+=a*gn(u*vec2(q),q,s+i);q*=2;a*=.5;}return r*1.4;}
// клетки: расстояние до точки, до границы, номер
vec3 vo(vec2 p,ivec2 q,int s,float j){ivec2 i=ivec2(floor(p));vec2 f=fract(p),b=vec2(0);float m=9.,e=9.,id=0.;int g=0;for(int k=0;k<9+uI;k++){ivec2 c=ivec2(k%3,k/3)-1;vec2 r=vec2(c)+.5+(h2(i+c,q,s)-.5)*j-f;float d=dot(r,r);if(d<m){m=d;b=r;g=k;}}
 id=h1(i+ivec2(g%3,g/3)-1,q,s+77);for(int k=0;k<9+uI;k++){ivec2 c=ivec2(k%3,k/3)-1;vec2 r=vec2(c)+.5+(h2(i+c,q,s)-.5)*j-f;if(k!=g)e=min(e,dot(.5*(b+r),normalize(r-b)));}return vec3(sqrt(m),e,id);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
// волосяные трещины: нитка там, где искажённый шум проходит через ноль; w — ширина в долях клетки
float cf(vec2 u,ivec2 q,float w,int s,float a,float b){vec2 k=u*vec2(q)+vec2(a,b)*.17;return 1.-S(0.,w,vo(k,q,s,1.).y);}
float cr(vec2 u,ivec2 q,float w,int s){return cf(u,q,w,s,fb(u,q*2,4,s+5),fb(u,q*2,4,s+9));}
// зерно: две решётки, одна под 45°, клеток не видно
float gr(vec2 u,int s){return .62*gn(vec2(u.x+u.y,u.y-u.x)*128.,ivec2(128),s)+.55*gn(u*236.,ivec2(236),s+1);}
// раковины: рваные, от точки до ямки, больше th не бывает; n клеток
float pt(vec2 u,int n,int s,float th){vec2 k=u*float(n)+vec2(gn(u*float(n*3),ivec2(n*3),s+3),gn(u*float(n*3),ivec2(n*3),s+4))*.13;vec3 v=vo(k,ivec2(n),s,1.);float e=S(.62,1.,v.z),r=th*(.25+.75*e*e*e);return S(r,r*.3,v.x)*step(.62,v.z);}

/** шумы для генерации текстур материалов */
const materialBakeHeader = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 O;uniform vec2 uZ;uniform int uI;
uint hs(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
int md(int a,int b){a=a%b;return a<0?a+b:a;}
uint hc(ivec2 c,ivec2 p,int s){return hs(uint(md(c.x,p.x))+hs(uint(md(c.y,p.y))+uint(s)*7919u));}
// \u0435\u0449\u0451 \u043E\u0434\u043D\u043E \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0435 \u0438\u0437 \u0433\u043E\u0442\u043E\u0432\u043E\u0433\u043E. fract(x*7.) \u043D\u0435 \u0433\u043E\u0434\u0438\u0442\u0441\u044F: Direct3D \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u0435\u0433\u043E \u043E\u0442 \u043D\u043E\u043C\u0435\u0440\u0430 \u043A\u043B\u0435\u0442\u043A\u0438 \u043D\u0443\u043B\u0451\u043C
float rd(float x,int k){return uintBitsToFloat(hs(floatBitsToUint(x)+uint(k)*7919u)>>9|0x3f800000u)-1.;}
float h1(ivec2 c,ivec2 p,int s){return uintBitsToFloat(hc(c,p,s)>>9|0x3f800000u)-1.;}
vec2 h2(ivec2 c,ivec2 p,int s){uint h=hc(c,p,s);return uintBitsToFloat(uvec2((h&65535u)<<7,(h>>16)<<7)|0x3f800000u)-1.;}
// \u0448\u0443\u043C\u044B \u0441 \u043F\u043E\u0432\u0442\u043E\u0440\u043E\u043C: p \u0432 \u043A\u043B\u0435\u0442\u043A\u0430\u0445, q \u2014 \u043F\u0435\u0440\u0438\u043E\u0434
float vn(vec2 p,ivec2 q,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,q,s),h1(i+ivec2(1,0),q,s),f.x),mix(h1(i+ivec2(0,1),q,s),h1(i+ivec2(1,1),q,s),f.x),f.y);}
float gd(ivec2 c,ivec2 q,int s,vec2 d){float a=h1(c,q,s)*6.2832;return dot(vec2(cos(a),sin(a)),d);}
float gn(vec2 p,ivec2 q,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<4+uI;k++){ivec2 c=ivec2(k&1,k>>1);vec2 o=vec2(c),e=mix(1.-w,w,o);r+=gd(i+c,q,s,f-o)*e.x*e.y;}return 1.5*r;}
// \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0447\u0430\u0441\u0442\u043E\u0442: u 0..1, q \u043A\u043B\u0435\u0442\u043E\u043A \u043D\u0430 \u043F\u043B\u0438\u0442\u043A\u0443, n \u0447\u0430\u0441\u0442\u043E\u0442; \u043E\u043A\u043E\u043B\u043E \u22121..1
float fb(vec2 u,ivec2 q,int n,int s){float a=.5,r=0.;for(int i=0;i<n+uI;i++){r+=a*gn(u*vec2(q),q,s+i);q*=2;a*=.5;}return r*1.4;}
// \u043A\u043B\u0435\u0442\u043A\u0438: \u0440\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0434\u043E \u0442\u043E\u0447\u043A\u0438, \u0434\u043E \u0433\u0440\u0430\u043D\u0438\u0446\u044B, \u043D\u043E\u043C\u0435\u0440
vec3 vo(vec2 p,ivec2 q,int s,float j){ivec2 i=ivec2(floor(p));vec2 f=fract(p),b=vec2(0);float m=9.,e=9.,id=0.;int g=0;for(int k=0;k<9+uI;k++){ivec2 c=ivec2(k%3,k/3)-1;vec2 r=vec2(c)+.5+(h2(i+c,q,s)-.5)*j-f;float d=dot(r,r);if(d<m){m=d;b=r;g=k;}}
 id=h1(i+ivec2(g%3,g/3)-1,q,s+77);for(int k=0;k<9+uI;k++){ivec2 c=ivec2(k%3,k/3)-1;vec2 r=vec2(c)+.5+(h2(i+c,q,s)-.5)*j-f;if(k!=g)e=min(e,dot(.5*(b+r),normalize(r-b)));}return vec3(sqrt(m),e,id);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
// \u0432\u043E\u043B\u043E\u0441\u044F\u043D\u044B\u0435 \u0442\u0440\u0435\u0449\u0438\u043D\u044B: \u043D\u0438\u0442\u043A\u0430 \u0442\u0430\u043C, \u0433\u0434\u0435 \u0438\u0441\u043A\u0430\u0436\u0451\u043D\u043D\u044B\u0439 \u0448\u0443\u043C \u043F\u0440\u043E\u0445\u043E\u0434\u0438\u0442 \u0447\u0435\u0440\u0435\u0437 \u043D\u043E\u043B\u044C; w \u2014 \u0448\u0438\u0440\u0438\u043D\u0430 \u0432 \u0434\u043E\u043B\u044F\u0445 \u043A\u043B\u0435\u0442\u043A\u0438
float cf(vec2 u,ivec2 q,float w,int s,float a,float b){vec2 k=u*vec2(q)+vec2(a,b)*.17;return 1.-S(0.,w,vo(k,q,s,1.).y);}
float cr(vec2 u,ivec2 q,float w,int s){return cf(u,q,w,s,fb(u,q*2,4,s+5),fb(u,q*2,4,s+9));}
// \u0437\u0435\u0440\u043D\u043E: \u0434\u0432\u0435 \u0440\u0435\u0448\u0451\u0442\u043A\u0438, \u043E\u0434\u043D\u0430 \u043F\u043E\u0434 45\xB0, \u043A\u043B\u0435\u0442\u043E\u043A \u043D\u0435 \u0432\u0438\u0434\u043D\u043E
float gr(vec2 u,int s){return .62*gn(vec2(u.x+u.y,u.y-u.x)*128.,ivec2(128),s)+.55*gn(u*236.,ivec2(236),s+1);}
// \u0440\u0430\u043A\u043E\u0432\u0438\u043D\u044B: \u0440\u0432\u0430\u043D\u044B\u0435, \u043E\u0442 \u0442\u043E\u0447\u043A\u0438 \u0434\u043E \u044F\u043C\u043A\u0438, \u0431\u043E\u043B\u044C\u0448\u0435 th \u043D\u0435 \u0431\u044B\u0432\u0430\u0435\u0442; n \u043A\u043B\u0435\u0442\u043E\u043A
float pt(vec2 u,int n,int s,float th){vec2 k=u*float(n)+vec2(gn(u*float(n*3),ivec2(n*3),s+3),gn(u*float(n*3),ivec2(n*3),s+4))*.13;vec3 v=vo(k,ivec2(n),s,1.);float e=S(.62,1.,v.z),r=th*(.25+.75*e*e*e);return S(r,r*.3,v.x)*step(.62,v.z);}
`;

const heightPackMain = `
void main(){vec4 v=L(gl_FragCoord.xy/uZ.x);float h=clamp(v.x/uZ.y+.5,0.,.99998)*255.;O=vec4(floor(h)/255.,fract(h),clamp(v.yz,0.,1.));}`;

const normalOcclusionFragment = `#version 300 es
precision highp float;precision highp int;uniform highp sampler2D tH;uniform vec4 uK;uniform vec2 uZ;out vec4 O;
float H(ivec2 p){int n=int(uZ.x);vec4 t=texelFetch(tH,(p+n*4)%n,0);return((t.r*255.+t.g)/255.-.5)*uZ.y;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int n=int(uZ.x);float w=uK.x/uZ.x,h=H(p),a=0.;
 vec2 g=vec2(2.*(H(p+ivec2(1,0))-H(p-ivec2(1,0)))+H(p+ivec2(1,1))-H(p+ivec2(-1,1))+H(p+ivec2(1,-1))-H(p+ivec2(-1,-1)),2.*(H(p+ivec2(0,1))-H(p-ivec2(0,1)))+H(p+ivec2(1,1))-H(p+ivec2(1,-1))+H(p+ivec2(-1,1))-H(p+ivec2(-1,-1)))/(8.*w)*uK.z;
 for(int r=0;r<3;r++){int d=max(1,n*(r==0?1:r==1?3:8)/512);float s=0.;for(int i=0;i<8;i++){float b=float(i)*.785398+float(r)*.4;s+=max(0.,H(p+ivec2(round(vec2(cos(b),sin(b))*float(d))))-h);}a+=s/8.;}
 vec3 m=normalize(vec3(-g,1.));vec4 t=texelFetch(tH,p,0);O=vec4(m.xy*.5+.5,clamp(1.-a*uK.y,0.,1.)*t.a,t.b);}`;

const bakeTriangleVertex = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`;

/** рецепты текстур: размер, глубина, функция слоя */
/** Рецепт слоя: метров в плитке, глубина рельефа, сила затенения, сила уклона, код шейдера. */
type MaterialRecipe = [tileMeters: number, heightDepth: number, occlusionStrength: number, slopeScale: number, source: string];

const materialRecipes: MaterialRecipe[] = [
  [
    3,
    0.012,
    240,
    1,
    `vec4 L(vec2 u){float a=fb(u,ivec2(3),5,1),b=fb(u,ivec2(26),4,11),g=gr(u,21);vec2 k=u+vec2(b,a)*.006;float st=fb(k,ivec2(5,22),4,61),sw=fb(k,ivec2(9,60),2,65);float pit=pt(u,30,31,.34)*S(-.1,.35,fb(u,ivec2(4),2,33))+.6*pt(u,75,35,.4)*S(-.2,.3,b);float c=cr(u,ivec2(3),.009,41)*S(.02,.3,fb(u,ivec2(3),2,51));
 // \u0437\u0430\u043F\u043B\u0430\u0442\u043A\u0430 \u043F\u043E\u0441\u043B\u0435 \u0440\u0435\u043C\u043E\u043D\u0442\u0430 \u0447\u0443\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0442\u043E\u043D\u0430, \u043A\u0440\u043E\u043C\u043A\u0430 \u043F\u0440\u0430\u0432\u0438\u043B\u0430
 float m=fb(u,ivec2(3),5,81),z=S(.3,.315,m);float h=a*.002+b*.0009+st*.0008+sw*.00045+g*.00042-pit*.002-c*.0022+z*.0007;return vec4(h,.5+a*.17+b*.12+st*.05+g*.07-pit*.16-c*.35+z*.05,1.-.45*c,0);}`,
  ],
  [
    4,
    0.05,
    75,
    1,
    `vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(9),5,3),fb(u,ivec2(9),5,8))*.013;float m=fb(w,ivec2(3),6,1)+.3*fb(w,ivec2(14),5,12),e=.009,p=S(-.13-e,-.13+e,m),o=S(-.165-e,-.165+e,m+.05*fb(u,ivec2(20),3,90)),q=S(-.4-e*1.6,-.4+e*1.6,m);float g=gr(u,21),b=fb(u,ivec2(30),5,31);
 vec2 k=u*vec2(16.,54.);k.x+=.5*mod(floor(k.y),2.);vec2 f=fract(k),d=min(f,1.-f)*vec2(.25,.074);float id=h1(ivec2(floor(k)),ivec2(16,54),5),br=S(.003,.012,min(d.x,d.y)+b*.003);
 float curl=S(.08,0.,m+.13)*p;float c=cr(u,ivec2(5),.011,41)*p,fl=pt(u,60,44,.42)*p*S(.05,.45,fb(u,ivec2(5),3,45)),cz=cr(u,ivec2(26),.03,47)*p*S(.1,.5,fb(u,ivec2(4),3,48));
 float h=q*.013+o*.0018+p*.0028+curl*.0015+g*.0005+b*mix(.0026,.0008,p)+br*.008*(1.-q)-c*.002-fl*.003-cz*.0008;
 float t=mix(mix(mix(.02+.1*id*br,.27+b*.13+g*.05,q),.42,o*.75),.62+b*.07+fb(u,ivec2(4),4,71)*.11+g*.03-c*.2-fl*.24-cz*.08,p);return vec4(h,t,1.-.3*c,0);}`,
  ],
  [
    1.5,
    0.012,
    300,
    1,
    `vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(60),3,3),fb(u,ivec2(60),3,8))*.0045;vec3 v=vo(w*74.,ivec2(74),1,1.),x=vo(w*140.,ivec2(140),5,1.),z=vo(w*236.,ivec2(236),9,1.);float a=fb(u,ivec2(4),5,21),b=fb(u,ivec2(60),3,31),g=gr(u,71);
 // \u043A\u0440\u0443\u043F\u043D\u044B\u0439 \u043F\u043E\u043B\u0435\u0432\u043E\u0439 \u0448\u043F\u0430\u0442, \u043A\u0432\u0430\u0440\u0446 \u043F\u043E\u043C\u0435\u043B\u044C\u0447\u0435, \u0441\u043B\u044E\u0434\u0430 \u043A\u0443\u0447\u043A\u0430\u043C\u0438
 float F=S(.5,.56,v.z)*S(.02,.1,v.y+g*.02),t=mix(.36+.3*x.z+.16*(z.z-.5),.6+.2*rd(v.z,9)+.07*g,F*.8);float mi=max(S(.84,.9,z.z+.16*b)*S(.0,.12,z.y),S(.88,.93,x.z+.12*b)*S(.0,.1,x.y))*(1.-F*.75);t=mix(t,.07,mi*.92)+a*.08+g*.04;
 float pk=S(.3,.8,b);float h=a*.001+b*.0008+(x.z-.5)*.0004+g*.0003-pk*.0014-mi*.0004;return vec4(h,t,1.-.25*pk,0);}`,
  ],
  [
    2,
    0.02,
    150,
    1,
    `vec4 L(vec2 u){float a=fb(u,ivec2(3),5,21),b=fb(u,ivec2(24),4,31),g=gr(u,71);vec2 w=u+vec2(gn(u*150.,ivec2(150),3),gn(u*150.,ivec2(150),8))*.0016;vec3 v=vo(w*84.,ivec2(84),1,.9),z=vo(w*150.,ivec2(150),5,.9);
 // \u043A\u0430\u043C\u043D\u0438 \u043A\u0440\u0443\u0433\u043B\u044B\u0435, \u0440\u0430\u0437\u043D\u043E\u0433\u043E \u0440\u0430\u0437\u043C\u0435\u0440\u0430, \u0447\u0430\u0441\u0442\u044C \u0443\u0442\u043E\u043F\u043B\u0435\u043D\u0430 \u0432 \u0431\u0438\u0442\u0443\u043C
 float s=S(.0,.13,v.y)*S(.45+.4*rd(v.z,5),.25,v.x)*S(.2,.3,v.z+a*.25),q=S(.0,.16,z.y)*S(.7,.3,z.x)*S(.15,.25,z.z)*(1.-s);float c=cr(u,ivec2(2),.0055,41)*S(-.05,.2,fb(u,ivec2(2),3,51));
 float h=s*(.0016+.0018*rd(v.z,7))+q*(.0007+.0012*rd(z.z,7))+b*.0011+a*.0012+g*.0005-c*.007;float lt=S(.72,1.,rd(v.z,13)),l2=S(.75,1.,rd(z.z,13));float t=.2+.08*a+.06*b+g*.05+s*(.09+.42*lt+.2*(rd(v.z,17)-.5))+q*(.07+.34*l2+.12*(rd(z.z,17)-.5))-c*.25;return vec4(h,t,1.-.5*c,0);}`,
  ],
  [
    2.4,
    0.06,
    26,
    1,
    `float k_(ivec2 i,int s){return h1(i,ivec2(12,16),s);}
vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(14),3,3),fb(u,ivec2(14),3,8))*.0035;float y=w.y*16.;int j=int(floor(y));float x=w.x*12.+.5*float(j&1)+(h1(ivec2(j,0),ivec2(16,1),9)-.5)*.25;int i=int(floor(x));float fx=fract(x),fy=fract(y);
 float l=(k_(ivec2(i,j),1)-.5)*.22,r=(k_(ivec2(i+1,j),1)-.5)*.22;int I=i;if(fx<l){I=i-1;fx+=1.;r=l;l=(k_(ivec2(I,j),1)-.5)*.22;}else if(fx>1.+r){I=i+1;fx-=1.;l=r;r=(k_(ivec2(I+1,j),1)-.5)*.22;}
 ivec2 id=ivec2(I,j);float A=(fx-l)*.2,Bq=(1.+r-fx)*.2,C=(fy-.04*k_(id,4))*.15,D=(.99-.05*k_(id,5)-fy)*.15,rd=.022;vec2 e=vec2(min(A,Bq),min(C,D));float d=e.x<rd&&e.y<rd?rd-length(rd-e):min(e.x,e.y);
 float b=fb(u,ivec2(30),5,31),g=gr(u,51),t=k_(id,7);d+=b*.0035;float m=S(.004,.026,d),pk=pt(u,90,57,.4);float top=(k_(id,11)-.5)*.007+(fx-.5)*(k_(id,12)-.5)*.016+(fy-.5)*(k_(id,13)-.5)*.016;
 float st=S(.003,.007,d);float h=mix(-.013+g*.002+b*.003,-.002+.011*sqrt(m)+top+b*.0034+g*.0009-pk*.0025,st);return vec4(h,mix(.17+g*.08+b*.08,.3+.38*t+b*.16+g*.13-pk*.1+.08*(1.-m),st),mix(.66,1.,st),0);}`,
  ],
  [
    3,
    0.02,
    90,
    1,
    `vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(20),3,3),fb(u,ivec2(20),3,8))*.0011;vec2 k=w*vec2(6.,8.);k.x+=.5*mod(floor(k.y),2.);ivec2 id=ivec2(floor(k)),q=ivec2(6,8);vec2 f=fract(k),e=min(f,1.-f)*vec2(.5,.375);float a=fb(u,ivec2(3),4,21),b=fb(u,ivec2(40),3,31),g=gr(u,51),t=h1(id,q,1),pk=pt(u,80,57,.34)*step(.6,h1(id,q,16));
 vec3 v=vo(u*236.,ivec2(236),61,1.);float sp=S(.8,.95,v.z)-S(.2,.05,v.z);float ch=S(.02,.0,e.x+e.y-.03*S(.6,1.,h1(id*2+ivec2(step(.5,f)),q*2,5))-b*.008);float d=min(e.x,e.y),s=S(.0035,.0085,d);vec2 tl=(h2(id,q,9)-.5)*.007*step(.45,h1(id,q,10));
 float c=step(.86,h1(id,q,14))*S(.0035,.0,abs(dot(f-.5,normalize(h2(id,q,15)-.5))*.42+b*.02));
 float h=s*.009+dot(f-.5,tl)*s+(h1(id,q,12)-.5)*.003*s+b*.0005+g*.0004-pk*.0016-ch*.005*s-c*.004+a*.0006;return vec4(h,mix(.12,.36+.26*t+a*.12+b*.09+g*.06+sp*.1-pk*.09-ch*.12-c*.25,s),1.-.4*c,0);}`,
  ],
  [
    3,
    0.035,
    75,
    1,
    `vec4 L(vec2 u){float b=fb(u,ivec2(40),4,31),g=gr(u,51),a=fb(u,ivec2(3),5,21);vec2 w=u+vec2(fb(u,ivec2(36),2,3),fb(u,ivec2(36),2,8))*.0009,k=w*vec2(12.,40.);k.x+=.5*mod(floor(k.y),2.);ivec2 id=ivec2(floor(k)),q=ivec2(12,40);vec2 f=fract(k),e=min(f,1.-f)*vec2(.25,.075);
 float t=h1(id,q,1),r=.008,d=e.x<r&&e.y<r?r-length(r-e):min(e.x,e.y);d+=b*.003-.004*S(.7,1.,h1(id*2+ivec2(step(.5,f)),q*2,5))*S(.03,.0,e.x+e.y);float s=S(.0035,.0085,d);vec2 tl=(h2(id,q,9)-.5)*.006;
 float pit=pt(u,90,71,.4)*step(.5,rd(t,9));float bu=S(.55,.0,abs(f.x-.3-.4*t))*S(.7,1.,h1(id,q,17));float h=mix(.002+b*.0016+g*.0011,.0095+(t-.5)*.003+dot(f-.5,tl)+b*.0015+g*.0007-pit*.0026,s);return vec4(h,mix(.86+b*.1+g*.05,.2+.42*t+b*.14+g*.07+a*.07-pit*.1-bu*.14+.05*S(.02,.004,d),s),mix(.9,1.,s),0);}`,
  ],
  [
    2.4,
    0.06,
    22,
    1,
    `vec4 L(vec2 u){float a=fb(u,ivec2(5,3),3,21),b=fb(u,ivec2(30),4,31);float x=u.x*4.,i=floor(x),f=(fract(x)-.5)*.6;float d=.3-abs(f);float y=u.y+h1(ivec2(int(i),0),ivec2(4,1),3);float yy=(fract(y)-.5)*2.4;float sm=S(.013,.006,d),lp=S(.0,.004,yy)*S(.03,.022,yy);
 float ru=S(.25,.6,fb(u,ivec2(8,5),5,41)+.55*S(.05,.0,d)+.4*S(.05,-.06,abs(yy-.02))-.12)+.0;float dr=S(.3,.75,fb(u,ivec2(44,3),3,61));ru=clamp(ru+.35*dr*S(.2,.0,yy)*S(-.6,.0,yy),0.,1.);
 float h=sm*.022+S(.03,.013,d)*.0015+lp*.0045+a*.0034+b*.0004*ru+ru*.0012*gr(u,51);return vec4(h,mix(.45+a*.12+b*.09+gr(u,55)*.03+.07*(h1(ivec2(int(i),int(floor(y))),ivec2(4,1),7)-.5),.8+b*.2+gr(u,53)*.06,ru),1.,0);}`,
  ],
  [
    3,
    0.012,
    200,
    1,
    `vec4 L(vec2 u){float a=fb(u,ivec2(3),5,21),b=fb(u,ivec2(28),4,31),g=gr(u,51),cl=fb(u,ivec2(5),3,33);float p=pt(u,34,1,.36)*S(-.05,.4,cl),r=pt(u,80,5,.4)*S(-.1,.35,-cl+.1*b);
 float y=u.y*10.;int j=int(floor(y));float bd=S(.022,.0,.5-abs(fract(y)-.5)+b*.01);float wd=fb(u,ivec2(7,120),3,61);float c=cr(u,ivec2(2),.006,41)*S(.0,.3,fb(u,ivec2(3),2,54)),dr=fb(u,ivec2(40,3),4,71),ef=S(.25,.7,fb(u,ivec2(6),5,81));
 float h=a*.0011+b*.0008+g*.00045+wd*.0005-p*.004-r*.0018-bd*.0013+(h1(ivec2(j,0),ivec2(10,1),3)-.5)*.0014-c*.003;return vec4(h,.5+a*.18+b*.1+dr*.1+g*.05+wd*.05+(h1(ivec2(j,0),ivec2(10,1),9)-.5)*.09+ef*.14-p*.2-r*.12-bd*.07-c*.35,1.-.4*c,0);}`,
  ],
  [
    4,
    1,
    0,
    0,
    `vec4 L(vec2 u){float a=fb(u,ivec2(3),5,1),s=0.,f=fb(u,ivec2(64,5),4,31),c=fb(u,ivec2(7),5,41);for(int k=0;k<5;k++){int n=k==0?9:k==1?17:k==2?31:k==3?55:90;float x=u.x*float(n)+fb(u,ivec2(5,8),3,90+k)*.4;int i=int(floor(x));vec2 r=h2(ivec2(i,0),ivec2(n,1),10+k);float y=fract(r.y-u.y),l=.2+.75*r.x*r.x,w=abs(fract(x)-.5),o=y/l;
  // \u0441\u0432\u0435\u0440\u0445\u0443 \u0443\u0437\u043A\u0430\u044F \u0441\u0442\u0440\u0443\u0439\u043A\u0430, \u043D\u0438\u0436\u0435 \u0440\u0430\u0441\u043F\u043B\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0438 \u0441\u0445\u043E\u0434\u0438\u0442 \u043D\u0430 \u043D\u0435\u0442
  s=max(s,step(.38,rd(r.x,7))*S(1.,.05,o)*S(.0,.09,o)*S(.1+.38*S(0.,.25,o),.0,w+f*.1)*(.35+.65*rd(r.y,13))*(.6+.6*S(-.3,.3,f))*(k==0?.35:k==1?.6:1.));}
 return vec4(0.,clamp(s*.9+.2*f+.14*c+.1,0.,1.),clamp(.5+a*.55+c*.3,0.,1.),0);}`,
  ],
  [
    2,
    0.09,
    20,
    0.55,
    `vec4 L(vec2 u){float a=fb(u,ivec2(4),5,1),b=fb(u,ivec2(40),4,31),e=S(.16,.5,a+.25*b),g=gr(u,51);vec3 v=vo(u*70.,ivec2(70),71,1.);float h=-.032+a*.01+b*.006+g*.0015+S(.6,.2,v.x)*.006*v.z,t=mix(.36,.14,S(.35,.8,e))+b*.08+g*.04+(v.z-.5)*.09;
 // \u0434\u0435\u0432\u044F\u0442\u044C \u0441\u043B\u043E\u0451\u0432 \u0442\u043E\u043D\u043A\u0438\u0445 \u0441\u0442\u0435\u0431\u043B\u0435\u0439, \u043B\u0435\u0436\u0430\u0442 \u043A\u0443\u0441\u0442\u0438\u043A\u0430\u043C\u0438
 for(int k=0;k<9;k++){int n=26+k*3;vec2 p=u*float(n);ivec2 i=ivec2(floor(p));for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 c=i+ivec2(x,y);vec2 r=h2(c,ivec2(n),k*9+2),q=h2(c,ivec2(n),k*9+5);if(q.y<e*1.25)continue;float an=gn(vec2(md(c.x,n),md(c.y,n))*6./float(n),ivec2(6),91)*4.+(r.x-.5)*4.4+float(k)*.7;vec2 d=p-(vec2(c)+r),w=vec2(cos(an),sin(an));float s=dot(d,w)/(.75+.5*r.y);if(s<0.||s>1.)continue;float o=abs(dot(d,vec2(-w.y,w.x))-(q.x-.5)*.8*s*s),z=.06*(1.-s*s*.8);if(o<z){float H=-.026+.05*(s*(1.6-s))*(.45+.8*q.y)+.004*float(k)-o*.05;if(H>h){h=H;t=.36+.36*rd(q.x,7)+.2*s-.14*S(.5,1.,1.-o/z);}}}}
 return vec4(h,t,1.,0);}`,
  ],
  [
    2,
    0.05,
    20,
    1,
    'vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(4),3,3),fb(u,ivec2(4),3,8))*.05;float a=fb(w,ivec2(3,5),5,1),b=fb(u,ivec2(26),5,31),g=gr(u,51),r=fb(w,ivec2(4,17),3,13);vec3 z=vo(u*236.,ivec2(236),71,1.);float cl=pt(u,14,61,.4)*S(.0,.4,b+a);float h=a*.012+r*.0035+b*.003+g*.0012+cl*.006;return vec4(h,.46+a*.1+b*.07+g*.03+.5*step(.968,z.z)*S(.45,.1,z.x),1.,0);}',
  ],
  [
    4,
    0.3,
    0,
    1,
    'vec4 L(vec2 u){float h=0.;vec2 w=u+vec2(gn(u*3.,ivec2(3),5),gn(u*3.,ivec2(3),6))*.02;for(int i=0;i<44+uI;i++){vec2 r=h2(ivec2(i,0),ivec2(64,1),3),q=h2(ivec2(i,1),ivec2(64,2),5);float k=2.+30.*pow(float(i)/44.,1.7),a=(r.x-.5)*2.5;ivec2 n=ivec2(round(vec2(cos(a),sin(a))*k));float l=length(vec2(n));if(l<1.)continue;float s=sin(6.2832*dot(vec2(n),w)+q.x*6.2832);h+=(exp(s*.9)-1.2)*.021/pow(l,1.12);}h+=fb(u,ivec2(18),4,31)*.0035;return vec4(h,.5+h*7.,1.,0);}',
  ],
  [
    16,
    1,
    0,
    0,
    `float f4(vec2 p,int s){float a=.5,r=0.;int q=16;for(int i=0;i<4;i++){r+=a*vn(p,ivec2(q),s+i);p*=2.;q*=2;a*=.5;}return r;}
vec4 L(vec2 u){vec2 p=u*16.;return vec4(f4(p,1),f4(p,11),vn(p,ivec2(16),21),vn(p*4.,ivec2(64),31));}`,
  ],
  [
    1,
    0.09,
    22,
    1,
    'vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(5,3),4,3)*.05,fb(u,ivec2(6,4),3,8)*.05);vec3 v=vo(w*vec2(9.,3.),ivec2(9,3),1,1.),z=vo(w*vec2(26.,9.),ivec2(26,9),5,1.);float b=fb(u,ivec2(40,16),4,31),a=fb(u,ivec2(3),3,21),r=S(.02,.3,v.y),q=S(.0,.22,z.y);float h=r*.03+q*.008*r+b*.004+a*.004-.02;return vec4(h,.22+.32*r+.14*q*r+b*.12+a*.08+(v.z-.5)*.1,1.,0);}',
  ],
  [
    2,
    0.004,
    0,
    1,
    'vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(3),5,3),fb(u,ivec2(3),5,8))*.09;float a=fb(w,ivec2(3),5,1),v=abs(fb(w,ivec2(2,4),4,21)),z=abs(fb(w,ivec2(6,9),3,41));float n=S(.07,.0,v)*(.5+.5*S(-.3,.4,a)),t=S(.035,.0,z)*S(.0,.4,a);return vec4(a*.0004+gr(u,51)*.00004,.62+a*.22-n*.42-t*.2,1.,0);}',
  ],
  [
    8,
    0.02,
    0,
    1,
    `vec4 L(vec2 u){vec2 j=vec2(fb(u,ivec2(44),4,3),fb(u,ivec2(44),4,8)),w=u+vec2(fb(u,ivec2(5),3,13),fb(u,ivec2(5),3,18))*.018+j*.0045;float n=fb(u,ivec2(28),3,31)+.4*j.x;
 float G=S(-.12,.22,fb(u,ivec2(3),3,51)),Q=S(-.02,.3,fb(u,ivec2(4),3,57)+.35*G-.15);float a=vo(w*3.,ivec2(3),1,1.).y*2.667,b=vo(w*9.,ivec2(9),5,1.).y*.889,k=vo((u+j*.0035)*36.,ivec2(36),9,1.).y*.222;
 float d=(.0125+.013*n)*G,e=(.007+.009*n)*Q,f=.0055+.007*n;float A=1.-S(d*.45,d+.003,a+(1.-step(.002,d))),E=1.-S(e*.4,e+.003,b+(1.-step(.002,e))),K=1.-S(f*.3,f+.0035,k+(1.-step(.001,f)));float c=max(A,E*.85);
 return vec4(-c*.006-K*.003+S(.05,.0,a)*G*.0015,1.-K,1.-c,0);}`,
  ],
];

/** сворачивает вызовы шума в циклы ради быстрой компиляции */
const optimizeMaterialRecipe = (source: string) => {
  const noiseCalls: string[] = [];
  const crackCalls: [cells: string, width: string, seed: string, noise: number, widthNoise: number][] = [];
  const pitCalls: string[][] = [];
  const entryMarker = 'vec4 L(vec2 u){';
  const addNoiseCall = (cellsX: string | number, cellsY: string | number, octaves: string | number, seed: string | number) => {
    const call = `ivec4(${cellsX},${cellsY},${octaves},${seed})`;
    const found = noiseCalls.indexOf(call);
    return found < 0 ? noiseCalls.push(call) - 1 : found;
  };
  let bodyStart = source.indexOf(entryMarker);
  if (bodyStart < 0) {
    return source;
  }
  bodyStart += entryMarker.length;
  const body = source
    .slice(bodyStart)
    .replace(
      /\bcr\(u,ivec2\((\d+)\),(\.\d+),(\d+)\)/g,
      (match: string, cells: string, width: string, seed: string) =>
        `C_[${crackCalls.push([cells, width, seed, addNoiseCall((cells as unknown as number) * 2, (cells as unknown as number) * 2, 4, +seed + 5), addNoiseCall((cells as unknown as number) * 2, (cells as unknown as number) * 2, 4, +seed + 9)]) - 1}]`,
    )
    .replace(/\bpt\(u,(\d+),(\d+),(\.\d+)\)/g, (match: string, cells: string, seed: string, threshold: string) => `P_[${pitCalls.push([cells, seed, threshold]) - 1}]`)
    .replace(
      /\bfb\(u,ivec2\((\d+)(?:,(\d+))?\),(\d+),(\d+)\)/g,
      (match: string, cellsX: string, cellsY: string | undefined, octaves: string, seed: string) => `F_[${addNoiseCall(cellsX, cellsY || cellsX, octaves, seed)}]`,
    );
  const makeLoop = (calls: unknown[], statement: string) => `for(int i=0;i<${calls.length}+uI;i++){${statement}}`;
  const makeConstArray = (type: string, arrayName: string, values: string[]) =>
    `const ${type} ${arrayName}[${values.length}]=${type}[${values.length}](${values.join()});`;
  let prelude = '';
  if (noiseCalls.length) {
    prelude +=
      makeConstArray('ivec4', 'TF', noiseCalls) +
      `float F_[${noiseCalls.length}];` +
      makeLoop(noiseCalls, 'ivec4 t=TF[i];F_[i]=fb(u,t.xy,t.z,t.w);');
  }
  if (crackCalls.length) {
    prelude +=
      makeConstArray(
        'ivec4',
        'TC',
        crackCalls.map((crack) => `ivec4(${crack[0]},${crack[2]},${crack[3]},${crack[4]})`),
      ) +
      makeConstArray(
        'float',
        'TW',
        crackCalls.map((crack) => crack[1]),
      ) +
      `float C_[${crackCalls.length}];` +
      makeLoop(crackCalls, 'ivec4 t=TC[i];C_[i]=cf(u,t.xx,TW[i],t.y,F_[t.z],F_[t.w]);');
  }
  if (pitCalls.length) {
    prelude +=
      makeConstArray(
        'ivec2',
        'TP',
        pitCalls.map((pit) => `ivec2(${pit[0]},${pit[1]})`),
      ) +
      makeConstArray(
        'float',
        'TH',
        pitCalls.map((pit) => pit[2]),
      ) +
      `float P_[${pitCalls.length}];` +
      makeLoop(pitCalls, 'P_[i]=pt(u,TP[i].x,TP[i].y,TH[i]);');
  }
  return source.slice(0, bodyStart) + prelude + body;
};

/** по слою за шаг печёт массив текстур материалов */
interface MaterialBakerParts {
  gpuFences: GpuFences | false;
  size?: number;
  anisotropy?: number;
  done: (texture: WebGLTexture) => void;
  /** печь ли только самые нужные слои */
  isReducedSet: () => boolean;
}

export type MaterialBaker = ReturnType<typeof createMaterialBaker>;

export function createMaterialBaker(gl: WebGL2RenderingContext, { gpuFences: fences, size, anisotropy = 8, done: onReady, isReducedSet }: MaterialBakerParts) {
  const parallelCompile = gl.getExtension('KHR_parallel_shader_compile');
  const anisotropyExt = gl.getExtension('EXT_texture_filter_anisotropic');
  const compileShader = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const vertexShader = compileShader(gl.VERTEX_SHADER, bakeTriangleVertex);
  const linkProgram = (fragmentSource: string) => {
    const program = gl.createProgram()!;
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(fragmentShader);
    return program;
  };
  const fullLayerOrder = [13, 3, 0, 4, 5, 2, 1, 6, 9, 8, 10, 12, 16, 7, 11, 14, 15];
  let readyTexture: WebGLTexture | null = null;
  let heightTexture: WebGLTexture | null;
  let layerFramebuffer: WebGLFramebuffer;
  let heightFramebuffer: WebGLFramebuffer;
  const layerPrograms: WebGLProgram[] = [];
  let normalProgram: WebGLProgram;
  let queue: number[] = [];
  let fence: GpuFence | null = null;
  let bakedCount = 0;
  let textureSize = 0;
  const setSampling = (target: number, filter: number) => {
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter == gl.NEAREST ? filter : gl.LINEAR);
  };
  const buildLayerProgram = (layer: number) =>
    (layerPrograms[layer] = linkProgram(
      materialBakeHeader +
        optimizeMaterialRecipe(materialRecipes[layer][4]) +
        (layer == 13 ? 'void main(){O=L(gl_FragCoord.xy/uZ.x);}' : heightPackMain),
    ));
  let isReduced = false;
  const start = (newSize: number, newAnisotropy: number) => {
    if (newSize == textureSize && !(isReduced && !isReducedSet())) {
      setAnisotropy(newAnisotropy);
      return;
    }
    textureSize = newSize;
    anisotropy = newAnisotropy;
    if (buildingTexture) {
      if (buildingTexture != readyTexture) {
        gl.deleteTexture(buildingTexture);
      }
      gl.deleteTexture(heightTexture);
      buildingTexture = null;
    }
    queue = (isReduced = isReducedSet && isReducedSet()) ? [13, 3, 0, 2, 5, 10, 11, 9, 7] : fullLayerOrder.slice();
    bakedCount = 0;
    if (!normalProgram) {
      buildLayerProgram(13);
      normalProgram = linkProgram(normalOcclusionFragment);
      layerFramebuffer = gl.createFramebuffer();
      heightFramebuffer = gl.createFramebuffer();
      if (fences) {
        fence = fences.mark();
      }
    }
  };
  const setAnisotropy = (level: number) => {
    anisotropy = level;
    if (!(!readyTexture || !anisotropyExt)) {
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, readyTexture);
      gl.texParameterf(
        gl.TEXTURE_2D_ARRAY,
        anisotropyExt.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(level, gl.getParameter(anisotropyExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    }
  };
  const makeMipmaps = () => {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, buildingTexture);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  };
  let buildingTexture: WebGLTexture | null = null;
  const createTargets = () => {
    buildingTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, buildingTexture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(textureSize) + 1, gl.RGBA8, textureSize, textureSize, materialRecipes.length);
    setSampling(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR);
    heightTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, heightTexture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, textureSize, textureSize);
    setSampling(gl.TEXTURE_2D, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, heightFramebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, heightTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, layerFramebuffer);
    for (let layer = 0; layer < materialRecipes.length; layer++) {
      gl.clearColor(0.5, 0.5, 1, layer == 16 ? 1 : 0.5);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, buildingTexture, 0, layer);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const isLinked = (program: WebGLProgram) => !parallelCompile || gl.getProgramParameter(program, parallelCompile.COMPLETION_STATUS_KHR);
  return {
    start,
    step: () => {
      if (!queue.length || gl.isContextLost()) {
        return false;
      }
      if (fence) {
        if (!(fences as GpuFences).done(fence)) {
          return false;
        }
        fence = null;
      }
      for (let i = 0; i < Math.min(fences ? 1 : 2, queue.length); i++) {
        if (!layerPrograms[queue[i]] && (buildLayerProgram(queue[i]), fences)) {
          fence = fences.mark();
          return false;
        }
      }
      if (!isLinked(normalProgram)) {
        return false;
      }
      const queueIndex = queue.findIndex((layer) => layerPrograms[layer] && isLinked(layerPrograms[layer]));
      if (queueIndex < 0 || (!buildingTexture && !isLinked(layerPrograms[13]))) {
        return false;
      }
      const layer = buildingTexture ? queue[queueIndex] : 13;
      queue.splice(queue.indexOf(layer), 1);
      gl.bindVertexArray(null);
      for (const capability of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE]) {
        gl.disable(capability);
      }
      gl.colorMask(true, true, true, true);
      gl.activeTexture(gl.TEXTURE0);
      if (!buildingTexture) {
        createTargets();
      }
      gl.viewport(0, 0, textureSize, textureSize);
      const [tileMeters, heightDepth, occlusionStrength, slopeScale] = materialRecipes[layer];
      const isNoiseLayer = layer == 13;
      const program = layerPrograms[layer];
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, isNoiseLayer ? layerFramebuffer : heightFramebuffer);
        if (isNoiseLayer) {
          gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, buildingTexture, 0, layer);
        }
        gl.useProgram(program);
        gl.uniform2f(gl.getUniformLocation(program, 'uZ'), textureSize, heightDepth);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!isNoiseLayer) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, layerFramebuffer);
          gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, buildingTexture, 0, layer);
          gl.useProgram(normalProgram);
          gl.uniform2f(gl.getUniformLocation(normalProgram, 'uZ'), textureSize, heightDepth);
          gl.uniform4f(gl.getUniformLocation(normalProgram, 'uK'), tileMeters, occlusionStrength, slopeScale, 0);
          gl.bindTexture(gl.TEXTURE_2D, heightTexture);
          gl.uniform1i(gl.getUniformLocation(normalProgram, 'tH'), 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        bakedCount++;
        makeMipmaps();
        if ((!readyTexture || !queue.length) && readyTexture != buildingTexture) {
          if (readyTexture) {
            gl.deleteTexture(readyTexture);
          }
          readyTexture = buildingTexture;
          setAnisotropy(anisotropy);
          onReady(readyTexture!);
        }
        if (!queue.length) {
          gl.deleteTexture(heightTexture);
          heightTexture = buildingTexture = null;
        }
        return true;
      }
      console.error(
        'материал ' + layer,
        gl.getProgramInfoLog(program),
        ...gl.getAttachedShaders(program)!.map((shader) => gl.getShaderInfoLog(shader)),
      );
      return true;
    },
    get left() {
      return queue.length;
    },
    get texture() {
      return readyTexture;
    },
  };
}

/** отметки готовности GPU, с опросом через воркер */
/** Метка в очереди видеокарты: по ней видно, что всё до неё уже выполнено. */
export interface GpuFence {
  y: WebGLSync;
  id: number;
}

export type GpuFences = ReturnType<typeof createGpuFences>;

export function createGpuFences(gl: WebGL2RenderingContext) {
  let lastId = 0;
  let doneId = 0;
  let worker: Worker | null = null;
  const dropWorker = () => {
    worker = null;
    doneId = 0;
  };
  if (self.OffscreenCanvas) {
    try {
      const scriptUrl = URL.createObjectURL(
        new Blob(
          [
            "let g=null;try{g=new OffscreenCanvas(1,1).getContext('webgl2')}catch{}onmessage=e=>{let r=-1;if(g&&!g.isContextLost()){g.getError();r=e.data}postMessage(r)}",
          ],
          {
            type: 'text/javascript',
          },
        ),
      );
      worker = new Worker(scriptUrl);
      worker.onmessage = (message) => {
        if (message.data < 0) {
          worker?.terminate();
          dropWorker();
        } else {
          doneId = message.data;
        }
      };
      worker.onerror = dropWorker;
    } catch {
      worker = null;
    }
  }
  return {
    mark(): GpuFence {
      const mark = {
        y: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!,
        id: ++lastId,
      };
      gl.flush();
      worker?.postMessage(lastId);
      return mark;
    },
    done(mark: GpuFence) {
      if (!(worker && doneId >= mark.id) && gl.getSyncParameter(mark.y, gl.SYNC_STATUS) != gl.SIGNALED) {
        return false;
      }
      gl.deleteSync(mark.y);
      return true;
    },
  };
}

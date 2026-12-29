export const skyUniformsGlsl = `uniform vec3 uHr2;uniform sampler2D uCt;uniform vec4 uCtO,uHz;uniform float uShm;
`;

/** цвет неба и дымка с туманом */
export const skyFogGlsl = `
vec3 sky(vec3 d){float y=max(d.y,0.),s=max(dot(d,uSun),0.),w=smoothstep(.0,1.,.5+.5*dot(d.xz,uSun.xz)/(length(uSun.xz)+.001));vec3 c=mix(mix(uHr2,uHor,w*w),uZen,1.-exp(-y*4.2));return c+uGlow*(pow(s,6.)*.42*exp(-y*2.6)+pow(s,56.)*.6);}
// \u0434\u044B\u043C\u043A\u0430: \u043E\u0431\u0449\u0430\u044F \u043F\u043E \u0440\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u044E \u0438 \u0442\u0443\u043C\u0430\u043D \u0443 \u0437\u0435\u043C\u043B\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0440\u0435\u0434\u0435\u0435\u0442 \u0441 \u0432\u044B\u0441\u043E\u0442\u043E\u0439; \u043A \u0441\u043E\u043B\u043D\u0446\u0443 \u0441\u0432\u0435\u0442\u0438\u0442\u0441\u044F
vec3 fog(vec3 c,vec3 P){vec3 v=P-uCam;float d=length(v);v/=d;float o=d*uFog*exp(-max(uCam.y,0.)/1300.),a=max(uCam.y,-3.)*uHz.y,b=max(P.y,-3.)*uHz.y,q=b-a;o+=o*o*.3+d*uHz.x*smoothstep(0.,90.,d)*(abs(q)<.02?exp(-a):(exp(-a)-exp(-b))/q);
 return mix(c,sky(normalize(vec3(v.x,max(v.y,.015),v.z)))+uSunC*uHz.z*pow(max(dot(v,uSun),0.),8.),1.-exp(-o));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// k \u2014 \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u043F\u0440\u0438\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u043D\u0430 \u043C\u0435\u0442\u0440. \u041C\u044F\u0433\u043A\u0438\u0435 \u0442\u0435\u043D\u0438: \u043F\u043E \u0442\u0440\u0451\u043C \u043E\u0442\u0441\u0442\u0443\u043F\u0430\u043C \u0432 \u0433\u043B\u0443\u0431\u0438\u043D\u0443 \u0443\u0437\u043D\u0430\u0451\u043C, \u0434\u0430\u043B\u0435\u043A\u043E \u043B\u0438 \u0442\u043E, \u0447\u0442\u043E \u0437\u0430\u0441\u043B\u043E\u043D\u044F\u0435\u0442, \u0438 \u0432\u043E \u0441\u0442\u043E\u043B\u044C\u043A\u043E \u0436\u0435 \u0440\u0430\u0437 \u0448\u0438\u0440\u0435 \u043A\u0440\u0430\u0439
// \u041F\u043E\u0447\u0442\u0438 \u0432\u0435\u0437\u0434\u0435 \u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u043D\u0430 \u0441\u043E\u043B\u043D\u0446\u0435 \u0438\u043B\u0438 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0432 \u0442\u0435\u043D\u0438: \u044D\u0442\u043E \u0432\u0438\u0434\u043D\u043E \u043F\u043E \u043F\u0435\u0440\u0432\u044B\u043C \u043F\u0440\u043E\u0431\u0430\u043C, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u043D\u0443\u0436\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u043A\u0440\u0430\u044E
float zk_=1.;// \u0443 \u0431\u043B\u0438\u0436\u043D\u0435\u0439 \u043A\u0430\u0440\u0442\u044B \u043E\u0442\u0440\u0435\u0437\u043E\u043A \u0432\u0434\u043E\u043B\u044C \u043B\u0443\u0447\u0430 \u043A\u043E\u0440\u043E\u0447\u0435 (desk_sh.js)
float sm(sampler2DShadow s,vec3 q,float r,float k){
#ifdef PHL
 return(textureLod(s,vec3(q.xy+vec2(.6,.25)*r,q.z),0.)+textureLod(s,vec3(q.xy-vec2(.6,.25)*r,q.z),0.))*.5;}
#elif defined(S1)
 return textureLod(s,q,0.);}
#else
 if(uShm<1.5)return textureLod(s,q,0.);// \u043B\u0451\u0433\u043A\u0430\u044F: \u043E\u0434\u043D\u0430 \u043F\u0440\u043E\u0431\u0430, \u043A\u0430\u0440\u0442\u0430 \u0441\u0430\u043C\u0430 \u0441\u043C\u0435\u0448\u0438\u0432\u0430\u0435\u0442 \u0447\u0435\u0442\u044B\u0440\u0435 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0435 \u043A\u043B\u0435\u0442\u043A\u0438. \u0412\u0442\u043E\u0440\u0430\u044F \u0441\u0442\u043E\u0438\u043B\u0430 \u0448\u0435\u0441\u0442\u0443\u044E \u0447\u0430\u0441\u0442\u044C \u0432\u0441\u0435\u0439 \u043E\u0442\u0440\u0438\u0441\u043E\u0432\u043A\u0438 \u0433\u043E\u0440\u043E\u0434\u0430
 if(uShm<2.5||k<=0.){/* \u0441\u0440\u0435\u0434\u043D\u044F\u044F \u0438 \u0432\u044B\u0441\u043E\u043A\u0430\u044F, \u0430 \u0434\u0430\u043B\u044C\u043D\u044F\u044F \u043A\u0430\u0440\u0442\u0430 \u0432\u0441\u0435\u0433\u0434\u0430: \u0447\u0435\u0442\u044B\u0440\u0435 \u043F\u0440\u043E\u0431\u044B, \u043C\u0435\u0436\u0434\u0443 \u043A\u043B\u0435\u0442\u043A\u0430\u043C\u0438 \u0441\u043C\u0435\u0448\u0438\u0432\u0430\u0435\u0442 \u0441\u0430\u043C\u0430 \u043A\u0430\u0440\u0442\u0430 \u2014 \u0442\u0430 \u0436\u0435 \u0448\u0438\u0440\u0438\u043D\u0430 \u043A\u0440\u0430\u044F, \u0447\u0442\u043E \u0443 \u0441\u0435\u0442\u043A\u0438 3\xD73, \u0438 \u0431\u0435\u0437 \u0437\u0435\u0440\u043D\u0430. \u0414\u0430\u043B\u044C\u043D\u044F\u044F \u0437\u043E\u0432\u0451\u0442 \u0441 k=0, \u0438 \u043C\u044F\u0433\u043A\u0438\u0439 \u043F\u0443\u0442\u044C \u0438\u0437 \u0435\u0451 \u043A\u043E\u043F\u0438\u0438 \u0432\u044B\u043F\u0430\u0434\u0430\u0435\u0442: \u0444\u0443\u043D\u043A\u0446\u0438\u044F \u0432\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0442\u0440\u0438\u0436\u0434\u044B, \u043A\u0430\u0436\u0434\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u0437\u0434\u0435\u0441\u044C \u0443\u0434\u043E\u0440\u043E\u0436\u0430\u0435\u0442 \u0441\u0431\u043E\u0440\u043A\u0443 \u0437\u0435\u043C\u043B\u0438 \u0438 \u0441\u0442\u0435\u043D \u0434\u043E \u0432\u0445\u043E\u0434\u0430 (tools/prog_time.py) */vec2 e=vec2(zk_>1.?1.02:.6,0)/float(textureSize(s,0).x);e.y=-e.x;
  return(textureLod(s,vec3(q.xy+e.xx,q.z),0.)+textureLod(s,vec3(q.xy+e.xy,q.z),0.)+textureLod(s,vec3(q.xy+e.yx,q.z),0.)+textureLod(s,vec3(q.xy+e.yy,q.z),0.))*.25;}
 float rot=ign(gl_FragCoord.xy+uFr*5.37)*6.283,a=0.;
 {vec2 e=vec2(cos(rot),sin(rot)),o=vec2(-e.y,e.x),e_=e*k*.35;e*=k*.9;o*=k*.35;vec2 A=q.xy+e,B=q.xy+vec2(-e.y,e.x),C=q.xy-e_,D=q.xy-o;
  vec4 x=vec4(textureLod(s,vec3(A,q.z),0.),textureLod(s,vec3(B,q.z),0.),textureLod(s,vec3(C,q.z),0.),textureLod(s,vec3(D,q.z),0.));float z=4.-dot(x,vec4(1));if(z<.01)return 1.;
  float y=4.-textureLod(s,vec3(A,q.z-.0025*zk_),0.)-textureLod(s,vec3(B,q.z-.0025*zk_),0.)-textureLod(s,vec3(C,q.z-.0025*zk_),0.)-textureLod(s,vec3(D,q.z-.0025*zk_),0.),w=y<.01?0.:4.-textureLod(s,vec3(A,q.z-.011*zk_),0.)-textureLod(s,vec3(B,q.z-.011*zk_),0.)-textureLod(s,vec3(C,q.z-.011*zk_),0.)-textureLod(s,vec3(D,q.z-.011*zk_),0.);
  r=max(r,k*min((.06*z+.3*y+.85*w)/z,1.3));}
 // \u0441\u043F\u0435\u0440\u0432\u0430 \u0447\u0435\u0442\u044B\u0440\u0435 \u043F\u0440\u043E\u0431\u044B \u0443 \u043A\u0440\u0430\u044F \u043A\u0440\u0443\u0433\u0430: \u0441\u043E\u0448\u043B\u0438\u0441\u044C \u2014 \u043E\u0442\u0432\u0435\u0442 \u0433\u043E\u0442\u043E\u0432
 for(int i=0;i<4;i++){float t=rot+float(i)*1.571;a+=textureLod(s,vec3(q.xy+vec2(cos(t),sin(t))*r*(i<2?.92:.6),q.z),0.);}
 if(a<.01||a>3.99)return a*.25;
 const int n=8;for(int i=0;i<n;i++){float t=rot+.7+float(i)*2.4;a+=textureLod(s,vec3(q.xy+vec2(cos(t),sin(t))*r*sqrt((float(i)+.5)/float(n)),q.z),0.);}return a/float(n+4);}
#endif
float pm(mat4 m){return length(vec3(m[0].x,m[1].x,m[2].x));}
// \u043E\u0442\u0441\u0442\u0443\u043F \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 \u043A\u043B\u0435\u0442\u043A\u0438 \u043A\u0430\u0440\u0442\u044B \u0442\u0435\u043D\u0435\u0439, \u0438\u043D\u0430\u0447\u0435 \u0441 \u0432\u044B\u0441\u043E\u0442\u044B \u043F\u043E \u0437\u0435\u043C\u043B\u0435 \u0438\u0434\u0451\u0442 \u0440\u044F\u0431\u044C
#ifdef PHL
#define TXK 1.15 // \u043A\u0430\u0440\u0442\u0430 1024 \u0438 16 \u0431\u0438\u0442
#else
#define TXK .7
#endif
float tx_(float k,sampler2DShadow s){return TXK/(k*float(textureSize(s,0).x));}
float shadow(vec3 P,vec3 N){if(uShm<.5)return cSh(P);
 float R=1.,k=pm(uM0);vec3 q=(uM0*vec4(P+N*max(uTx.x,tx_(k,uS0)*(uShm>1.5?3.:1.)),1)).xyz;
 if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.){zk_=2.46;R=sm(uS0,q,.0007,k);zk_=1.;}
 else{k=pm(uM1);q=(uM1*vec4(P+N*max(uTx.y,tx_(k,uS1)),1)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))<.48&&q.z<1.)R=sm(uS1,q,.0006,k);
 else{k=pm(uM2);q=(uM2*vec4(P+N*max(uTx.z,tx_(k,uS2)),1)).xyz;float m=max(abs(q.x-.5),abs(q.y-.5));if(m<.49&&q.z<1.)R=mix(sm(uS2,q,.0005,0.),1.,smoothstep(.4,.49,m));}}return mix(1.,R,1.-.5*uNight*uNight)*cSh(P);}
// \u043A\u0430\u0440\u0442\u0430 \u0433\u043E\u0440\u043E\u0434\u0430 uCt: r \u2014 \u0432\u044B\u0441\u043E\u0442\u0430 \u0434\u043E\u043C\u043E\u0432 \u0440\u044F\u0434\u043E\u043C, g \u2014 \u0432\u043E\u043A\u0440\u0443\u0433, b \u2014 \u0434\u043E\u043B\u044F \u0441\u043E\u043B\u043D\u0446\u0430 \u043D\u0430 \u0437\u0435\u043C\u043B\u0435, a \u2014 \u043D\u0430 \u0432\u044B\u0441\u043E\u0442\u0435 \u0442\u0440\u0435\u0442\u044C\u0435\u0433\u043E \u044D\u0442\u0430\u0436\u0430. \u0421\u0447\u0438\u0442\u0430\u0435\u0442 \u0435\u0451 CityMap
float sk_=1.,sp_=0.;vec3 gi_=vec3(0);
void amb_(vec3 P,vec3 N){vec2 u=(P.xz-uCtO.xy)/uCtO.z;float e=max(abs(u.x-.5),abs(u.y-.5));vec4 f=vec4(.1,.1,.4,.55),m=f;if(e<.5)m=mix(texture(uCt,u),f,smoothstep(.4,.49,e));
 float x=max((m.r*.5+m.g*.9)*64.-P.y,0.)*.1;
#if !defined(PHL)&&!defined(S1)
 if(uHz.w>1.5&&e<.4){ // \u0442\u043E\u0447\u043D\u0435\u0435: \u0441\u043C\u043E\u0442\u0440\u0438\u043C, \u0447\u0442\u043E \u0441\u0442\u043E\u0438\u0442 \u0441 \u0447\u0435\u0442\u044B\u0440\u0451\u0445 \u0441\u0442\u043E\u0440\u043E\u043D \u043E\u0442 \u043D\u043E\u0440\u043C\u0430\u043B\u0438
  float a=0.;vec2 g=vec2(0);vec2 n=normalize(N.xz+vec2(.001,0)),t=vec2(-n.y,n.x);float s=1.-.8*abs(N.y);for(int i=0;i<4;i++){float w=float(i)-1.5;vec2 d=normalize(n*s+t*w*mix(1.6,.9,s))*(i==0||i==3?11.:17.);if(N.y>.7)d=(i<2?n:t)*(float(i&1)*2.-1.)*13.;vec4 z=texture(uCt,u+d/uCtO.z);a+=max(z.r*64.*1.35-P.y,0.);g+=z.ba;}x=mix(x,a*.25*.12,.65);m.ba=mix(m.ba,g*.25,.7);}
#endif
 sk_=mix(1./(1.+x*(.5+.3*x)),1.,.3*uNight); // \u043D\u043E\u0447\u044C\u044E \u0434\u0432\u043E\u0440 \u043D\u0435 \u0447\u0451\u0440\u043D\u044B\u0439
 float up=N.y*.5+.5,cl=1.-sk_;vec2 L=uSun.xz;gi_=uHz.w<.5?vec3(0):uSunC*(mix(vec3(.2,.185,.16),vec3(.6,.62,.68),uWinter)*uSun.y*m.b*(1.-up)*1.1+vec3(.3,.235,.165)*(m.a*cl*(.16+.55*max(dot(N.xz,-L),0.)+.12*up)));
 vec3 V=normalize(uCam-P);float nv=1.-max(dot(N,V),0.),bk=max(-dot(V,uSun),0.);nv*=nv;gi_+=uGlow*(bk*bk*bk*nv*sk_*1.3); // \u043A\u043E\u043D\u0442\u0440\u043E\u0432\u043E\u0439: \u043A\u0440\u0430\u044F \u043F\u0440\u043E\u0442\u0438\u0432 \u0441\u043E\u043B\u043D\u0446\u0430 \u0441\u0432\u0435\u0442\u044F\u0442\u0441\u044F \u0437\u0430\u0440\u0435\u0432\u043E\u043C
 sp_=pow(max(dot(reflect(-V,N),uSun),0.),48.)*(.02+.06*nv*nv);}
`;

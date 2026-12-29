/** запечённые шумы и рельеф для мокрой земли */
export const puddleLayersGlsl = `
uniform float uPud;
// \u0437\u0430\u043F\u0435\u0447\u0451\u043D\u043D\u044B\u0435 \u0441\u043B\u043E\u0438 \u0441 \u0437\u0430\u0440\u0430\u043D\u0435\u0435 \u043F\u043E\u0441\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u043C \u0441\u043B\u0435\u0434\u043E\u043C \u043F\u0438\u043A\u0441\u0435\u043B\u044F: ng \u2014 \u0448\u0443\u043C\u044B (r,g \u043A\u0430\u043A fbm, b \u043A\u0430\u043A n2), mg \u2014 \u0440\u0435\u043B\u044C\u0435\u0444
vec4 ng(vec2 p,float s){s*=.0625;return textureGrad(uMt,vec3(p*s,13.),dX_*s,dY_*s);}
vec4 mg(float l,vec2 p,float m){vec4 t=textureGrad(uMt,vec3(p/m,l),dX_/m,dY_/m);t.xy=(t.xy*255.-128.)/127.;return t;}
// \u0433\u0434\u0435 \u0441\u0442\u043E\u0438\u0442 \u0432\u043E\u0434\u0430: 0..1, \u043F\u043E\u0440\u043E\u0433 \u043E\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 uPud
vec2 pudF(vec2 p,float low){float a=mix(ng(p+7.,.4).r,ng(p,.21).r,uPud)*.8+ng(p,.05).b*.24+low;a+=(ng(p,1.3).a-.5)*.012;float t=mix(.762,.5,uPud)-.03*uAut+.03*(1.-uPud)*step(dot(p,p),28900.);return smoothstep(vec2(t-.006,t-.045),vec2(t+mix(.055,.016,uPud),t-.02),vec2(a))*step(.01,uPud);}
#ifdef LITE
// \u0432\u0445\u043E\u0434: \u0442\u0435 \u0436\u0435 \u0446\u0432\u0435\u0442\u0430 \u0438 \u0437\u0430\u043F\u0435\u0447\u0451\u043D\u043D\u044B\u0439 \u0440\u0435\u043B\u044C\u0435\u0444 \u0431\u0435\u0437 \u0437\u0430\u043F\u043B\u0430\u0442, \u0442\u0440\u0435\u0449\u0438\u043D \u0438 \u0441\u043B\u0435\u0434\u043E\u0432; \u043F\u043E\u043B\u043D\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 (upg \u0432 main.js)
vec3 asphW(vec2 p,float px,inout vec2 nn,inout float gl){float a=ng(p,.13).r,a2=ng(p+97.,.031).b;vec4 t3=mg(3.,p,2.);nn+=t3.xy*.55;return mix(vec3(.072,.073,.078),vec3(.132,.128,.121),clamp(a*.9+a2*.5-.25,0.,1.))*(.42+1.35*t3.w)*(.5+.5*t3.z);}
vec3 slabW(vec2 p,float px,inout vec2 nn,inout float low,inout float gl){vec2 S_=vec2(1.9,2.9),q=p*S_,f=(abs(dX_)+abs(dY_))*S_;float j=jn2(q,vec2(.034,.05),f);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q);
 float fd=smoothstep(1.4,.45,max(f.x,f.y)),r=mix(.5,h2(id),fd),r2=h2(id+51.7),big=h2(floor(p*S_/vec2(6.,8.))+7.),a=ng(p,.3).r;vec4 t2=mg(2.,p+id*.37,1.5),z2=ng(p+5.,.43);nn+=t2.xy*.5;gl+=.5*r*(1.-j);
 // \u0440\u044B\u0436\u0438\u0435 \u0438 \u0442\u0451\u043C\u043D\u044B\u0435 \u043F\u043B\u0438\u0442\u044B \u0438 \u043F\u044B\u043B\u044C \u2014 \u043A\u0430\u043A \u0432 \u043F\u043E\u043B\u043D\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438, \u043B\u0438\u0448\u043D\u0438\u0445 \u0432\u044B\u0431\u043E\u0440\u043E\u043A \u043D\u0435\u0442
 vec3 c=mix(vec3(.185,.181,.176),vec3(.232,.222,.21),r)*(.84+.14*big)*(.72+.5*a)*(.5+t2.w)*(.6+.4*t2.z);c*=mix(vec3(1.),r2<.045?vec3(.68):r2>.8?vec3(1.07,.96,.92):vec3(1.),fd);c*=1.-.34*smoothstep(.22,.7,ng(p,1.9).b*z2.b);
 return mix(c,vec3(.14,.125,.1),.3*smoothstep(.5,.75,z2.a))*(1.-.72*j);}
#else
// \u0430\u0441\u0444\u0430\u043B\u044C\u0442: \u0437\u0430\u043F\u043B\u0430\u0442\u044B, \u0432\u0441\u043A\u0440\u044B\u0442\u044B\u0435 \u0442\u0440\u0430\u043D\u0448\u0435\u0438, \u0437\u0430\u043B\u0438\u0442\u044B\u0435 \u0431\u0438\u0442\u0443\u043C\u043E\u043C \u0442\u0440\u0435\u0449\u0438\u043D\u044B, \u0441\u0435\u0442\u043A\u0430 \u0442\u0440\u0435\u0449\u0438\u043D, \u043B\u044E\u043A\u0438
vec3 asphW(vec2 p,float px,inout vec2 nn,inout float gl){
 float a=ng(p,.13).r,a2=ng(p+97.,.031).b;vec4 t3=mg(3.,p,2.);if(uMq>1.5){vec4 b=mg(3.,mat2(.8,.6,-.6,.8)*p+.37,3.1);t3.w=clamp(t3.w+(b.w-.5)*.8,0.,1.);t3.z*=mix(1.,b.z,.5);}nn+=t3.xy*.55;
 vec3 c=mix(vec3(.072,.073,.078),vec3(.132,.128,.121),clamp(a*.9+a2*.5-.25,0.,1.))*(.42+1.35*t3.w)*(.5+.5*t3.z);
 vec2 w=mat2(.97,.24,-.24,.97)*p;
 for(int i=0;i<2;i++){vec2 C_=i==0?vec2(9.,6.):vec2(23.,31.),id=floor(w/C_);float h=h2(id+31.+float(i)*7.),q=fract(h*37.);
  vec2 hs=i==0?vec2(.5+2.2*fract(h*53.),.4+1.3*q):vec2(.42,7.+7.*q);vec2 z=abs(w-(id+vec2(.3+.4*q,.3+.4*fract(h*91.)))*C_)-hs;float d=max(z.x,z.y)+(ng(p,3.).b-.5)*.05,e=max(px,.012);
  if(h<(i==0?.4:.5)){float in_=smoothstep(e,-e,d),k=h<.24?.5:1.42;c=mix(c,c*k,in_*.85);gl+=in_*(h<.24?.14:0.);c*=1.-.62*smoothstep(.07+e,.02,abs(d))*smoothstep(.16,.03,px);nn+=(z.x>z.y?vec2(sign(w.x),0.):vec2(0.,1.))*.12*smoothstep(.05,.0,abs(d))*smoothstep(.05,.02,px);}}
 // \u0441\u043B\u043E\u0439 16: \u0434\u043B\u0438\u043D\u043D\u044B\u0435 \u0432\u0435\u0442\u0432\u0438\u0441\u0442\u044B\u0435 \u0442\u0440\u0435\u0449\u0438\u043D\u044B \u043F\u043E\u0447\u0442\u0438 \u0432\u0435\u0437\u0434\u0435, \xAB\u043A\u0440\u043E\u043A\u043E\u0434\u0438\u043B\xBB \u043F\u044F\u0442\u043D\u0430\u043C\u0438, \u0447\u0430\u0441\u0442\u044C \u0437\u0430\u043B\u0438\u0442\u0430 \u0431\u0438\u0442\u0443\u043C\u043E\u043C
 if(px<.12){float f=smoothstep(.12,.04,px),b=ng(p+100.,.07).b,s=smoothstep(.36,.6,b),zz=smoothstep(.65,.77,ng(p+230.,.09).b);if(s+zz>0.){vec4 t=mg(16.,mat2(.94,.34,-.34,.94)*p,8.);float l=(1.-t.z)*s*f,k=(1.-t.w)*zz*f,h=step(.66,b);
  c*=1.-.72*l-.55*k*(1.-l);c=mix(c,vec3(.016),l*h*.6);nn+=t.xy*(s*.5+zz*.35)*f*(1.-h*.6);}}
 {vec2 q=floor(p/15.),o=(q+.15+.7*vec2(h2(q+3.),h2(q+9.)))*15.,r=p-o;float d=length(r),e=max(px,.008);if(d<.75&&h2(q+5.)>.3){vec2 z=abs(fract(r*9.)-.5);float b=smoothstep(.17,.17+.05+px*9.,min(z.x,z.y));
   vec3 l=mix(vec3(.028),vec3(.125,.112,.1)*(.7+.6*h2(q)),d>.3?1.:mix(.55,b,smoothstep(.03,.01,px)));l*=1.-.85*smoothstep(.035+e,.012,abs(d-.33));
   c*=mix(1.,.6,smoothstep(.7,.42,d));c=mix(c,l,smoothstep(.4+e,.4-e,d));float k=smoothstep(.4,.36,d);gl=mix(gl,1.1,k);nn=mix(nn,(z-.25)*.5*step(d,.3),k*smoothstep(.02,.006,px));}}
 return c;}
// \u043F\u043B\u0438\u0442\u044B \u0442\u0440\u043E\u0442\u0443\u0430\u0440\u0430: \u043A\u0430\u0436\u0434\u0430\u044F \u0447\u0443\u0442\u044C \u043F\u0435\u0440\u0435\u043A\u043E\u0448\u0435\u043D\u0430, \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0442\u043E\u043D\u0430, \u0441 \u0444\u0430\u0441\u043A\u043E\u0439; \u0447\u0430\u0441\u0442\u044C \u043F\u0440\u043E\u0441\u0435\u043B\u0430, \u0447\u0430\u0441\u0442\u044C \u0437\u0430\u043C\u0435\u043D\u0435\u043D\u0430
vec3 slabW(vec2 p,float px,inout vec2 nn,inout float low,inout float gl){vec2 S_=vec2(1.9,2.9),q=p*S_,f=(abs(dX_)+abs(dY_))*S_;float j=jn2(q,vec2(.034,.05),f);q.x+=.5*mod(floor(q.y),2.);
 vec2 id=floor(q),u=fract(q)-.5;float fd=smoothstep(1.4,.45,max(f.x,f.y)),r=mix(.5,h2(id),fd),r2=h2(id+51.7),big=h2(floor(p*S_/vec2(6.,8.))+7.),a=ng(p,.3).r;vec4 z2=ng(p+5.,.43);float st=ng(p,1.9).b*z2.b;vec4 t2=mg(2.,p+id*.37,1.5);
 nn+=((vec2(r2,h2(id+9.3))-.5)*.08+sign(u)*smoothstep(.4,.5,abs(u))*.17*smoothstep(.05,.015,px))*fd+t2.xy*.5;
 vec3 c=mix(vec3(.185,.181,.176),vec3(.232,.222,.21),r)*(.84+.14*big)*(.72+.5*a)*(.5+t2.w)*(.6+.4*t2.z);
 if(fd>.01){c=mix(c,c*vec3(1.1,.94,.88),step(.8,r2)*fd*.7);c=mix(c,c*.68,step(r2,.045)*fd);
  // \u043F\u0440\u043E\u0441\u0435\u0432\u0448\u0438\u0439 \u043A\u0443\u0441\u043E\u043A \u0442\u0440\u0438 \u043D\u0430 \u0434\u0432\u0435 \u043F\u043B\u0438\u0442\u044B: \u043D\u0430\u043A\u043B\u043E\u043D \u043A \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435, \u0442\u0430\u043C \u0436\u0435 \u0441\u0442\u043E\u0438\u0442 \u0432\u043E\u0434\u0430
  vec2 gq=(id+.5+u)/vec2(3.,2.),gu=fract(gq)-.5;float sn=step(.94,h2(floor(gq)+13.));if(sn>0.){nn+=gu*.22*fd;c*=1.-.2*fd;low+=.12*smoothstep(.5,.25,max(abs(gu.x),abs(gu.y)));}}
 float sk=smoothstep(.62,.78,ng(p+190.,.16).b);low+=sk*.1;
 c*=1.-.34*smoothstep(.22,.7,st);c=mix(c,vec3(.14,.125,.1),.3*smoothstep(.5,.75,z2.a));
 if(px<.014){vec2 g=floor(p*1.7),o=fract(p*1.7)-.5-(vec2(h2(g),h2(g+7.))-.5)*.8;c*=1.-.6*smoothstep(.055,.035,length(o))*step(.35,h2(g+2.))*smoothstep(.014,.006,px);}
 gl+=.5*r*(1.-j);return c*(1.-.72*j);}
#endif
// \u0414\u0432\u043E\u0440\u0446\u043E\u0432\u0430\u044F: \u0431\u0440\u0443\u0441\u0447\u0430\u0442\u043A\u0430 \u0441 \u0432\u044B\u043F\u0443\u043A\u043B\u044B\u043C\u0438 \u043A\u0430\u043C\u043D\u044F\u043C\u0438, \u0433\u0440\u0430\u043D\u0438\u0442\u043D\u044B\u0435 \u043F\u043E\u043B\u043E\u0441\u044B
void palW(vec2 w,float px,vec3 V,inout vec3 c,inout vec2 nn,inout float gl,float k){mat2 R=mat2(.809,.588,-.588,.809);vec2 p=R*w,S_=vec2(5.2,7.6),q=p*S_;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),u=fract(q)-.5;float fd=smoothstep(.07,.018,px);
 float r=h2(id+3.);vec2 t=(vec2(h2(id+5.),r)-.5)*.09-u*u*u*mix(1.3,2.8,smoothstep(.12,.5,abs(uSun.y)));float b=smoothstep(.2,.27,c.r);nn+=(t*R)*fd*k*(1.-b);gl+=(.4+.35*r)*k;c*=mix(1.,.72+.56*r,fd*k*(1.-b));c=mix(c,c*vec3(1.25,.95,.86),step(.85,r)*fd*k*.7);c*=1.-.35*k*smoothstep(.35,.7,ng(w,.5).b*ng(w+40.,.09).b*1.7);vec4 g=mg(2.,w+id*.37,1.5);nn+=g.xy*.6*k;c*=mix(1.,(.5+g.w)*(.6+.4*g.z),k);}
// \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0441\u043E \u0441\u0434\u0432\u0438\u0433\u043E\u043C \u0434\u043B\u044F \u0431\u0440\u0443\u0441\u0447\u0430\u0442\u043A\u0438 \u0414\u0432\u043E\u0440\u0446\u043E\u0432\u043E\u0439: \u043A\u0430\u043C\u0435\u043D\u044C \u0432\u044B\u043F\u0443\u043A\u043B\u044B\u0439, \u0448\u043E\u0432 \u043D\u0438\u0436\u0435 \u043D\u0430 3 \u0441\u043C
vec2 palP(vec2 w,vec3 V,float px){
#ifdef LITE
 return w;
#endif
 if(uMq<1.5||px>.02||dot(w,w)>25600.)return w;vec2 o=V.xz/max(V.y,.22)*.03*smoothstep(.02,.008,px),s=w;mat2 R=mat2(.809,.588,-.588,.809);for(int i=0;i<3;i++){vec2 q=R*s*vec2(5.2,7.6);q.x+=.5*mod(floor(q.y),2.);vec2 u=abs(fract(q)-.5)*2.;u*=u;u*=u;s=w-o*max(u.x,u.y);}return s;}
#ifdef LITE
vec3 lawnW(vec2 p,float px,inout vec2 nn){vec4 t=mg(10.,p,2.);nn+=t.xy*.5;return mix(vec3(.05,.076,.021),vec3(.092,.112,.036),ng(p,.21).r)*(.42+.36*ng(p,1.7).b)*2.*(.35+1.3*t.w)*(.45+.55*t.z)*.95;}
#else
// \u0433\u0430\u0437\u043E\u043D: \u0440\u0435\u043B\u044C\u0435\u0444, \u0432\u044B\u0442\u043E\u043F\u0442\u0430\u043D\u043D\u044B\u0435 \u0442\u0440\u043E\u043F\u0438\u043D\u043A\u0438, \u043E\u043F\u0430\u0432\u0448\u0438\u0435 \u043B\u0438\u0441\u0442\u044C\u044F
vec3 lawnW(vec2 p,float px,inout vec2 nn){vec4 t=mg(10.,p,2.);vec3 c=grass(p,px)*(.35+1.3*t.w)*(.45+.55*t.z);nn+=t.xy*.5;if(uWinter<.5){vec2 w=p+vec2(n2(p*.05),n2(p*.05+9.))*9.;float u=abs(n2(w*.031+31.)-.5),h=smoothstep(.026,.01,u+(n2(p*1.1)-.5)*.012);c=mix(c,vec3(.15,.118,.078)*(.7+.6*n2(p*3.)),h*.85);}
 nn+=(vec2(n2(p*2.3),n2(p*2.3+19.))-.5)*.5*smoothstep(.2,.05,px);return c;}
#endif
// \u043F\u0435\u0441\u043E\u043A \u0438 \u0433\u0440\u0430\u0432\u0438\u0439 \u0434\u043E\u0440\u043E\u0436\u0435\u043A: \u0443\u0442\u043E\u043F\u0442\u0430\u043D, \u0441 \u043A\u0430\u043C\u0435\u0448\u043A\u0430\u043C\u0438
vec3 sandW(vec2 p,float px,inout vec2 nn,float s){vec4 t=mg(3.,p+.7,1.3);nn+=t.xy*.6*s;return vec3(.245,.198,.14)*(.6+.75*ng(p,.8).r)*(.55+.9*t.w)*(.55+.45*t.z);}
#ifdef LITE
vec3 leaves(vec3 c,vec2 p,float px,float d){return uAut>.01&&d>.01?mix(c,mix(vec3(.3,.19,.035),vec3(.3,.1,.02),ng(p,.9).b),clamp(d*.75*smoothstep(.008,.05,px),0.,.8)):c;}/* \u043E\u0441\u0435\u043D\u044C\u044E \u043C\u043E\u0441\u0442\u043E\u0432\u0430\u044F \u0440\u044B\u0436\u0435\u0435\u0442 \u043E\u0442 \u043B\u0438\u0441\u0442\u044C\u0435\u0432 */
vec3 snowW(vec2 p,float px,float g,vec3 c,inout vec2 nn,inout float gl,vec3 V){vec4 t=mg(11.,p,2.);nn+=t.xy*.5;vec3 s=vec3(.68,.73,.82)*(.76+.28*ng(p,.5).r)*(.95+.35*t.z);
 // \u043E\u0434\u043D\u0430 \u0446\u0435\u043F\u043E\u0447\u043A\u0430 \u0441\u043B\u0435\u0434\u043E\u0432 \u0432\u043C\u0435\u0441\u0442\u043E \u0434\u0432\u0443\u0445 \u0438 \u043D\u0430\u043B\u0435\u0434\u044C \u043D\u0430 \u043D\u0430\u0442\u043E\u043F\u0442\u0430\u043D\u043D\u043E\u043C
 if(px<.05){vec2 w=mat2(.878,.479,-.479,.878)*p;w.x+=n2(w*.13)*1.6;vec2 q=vec2(w.x/2.7,w.y/.68),id=floor(q);if(h2(vec2(id.x,floor(id.y/40.)))<.6){vec2 o=vec2((fract(q.x)-.5)*2.7-(mod(id.y,2.)*2.-1.)*.12-(h2(vec2(id.x,3.))-.5)*1.2,(fract(q.y)-.5)*.68);float l=length(o*vec2(13.3,6.7));s*=1.-.42*smoothstep(1.05,.8,l)*smoothstep(.05,.02,px);nn+=normalize(o+1e-4)*(smoothstep(.75,1.,l)*smoothstep(1.4,1.05,l))*-.6;}}
 float ic=smoothstep(.62,.8,ng(p+200.,.23).b+.06)*(1.-g);nn*=1.-.8*ic;gl+=ic;return mix(s,vec3(.33,.38,.44),ic*.7);}
#else
// \u0440\u043E\u0441\u0441\u044B\u043F\u044C \u043B\u0438\u0441\u0442\u044C\u0435\u0432: d \u2014 \u0433\u0443\u0441\u0442\u043E\u0442\u0430
vec3 leaves(vec3 c,vec2 p,float px,float d){if(d<.01)return c;if(uAut>.01)c=mix(c,mix(vec3(.3,.19,.035),vec3(.3,.1,.02),ng(p,.9).b),clamp(d*.75*smoothstep(.008,.05,px),0.,.8));if(px>.03)return c;for(int i=0;i<2;i++){vec2 q=p*(i==0?6.:8.3)+float(i)*3.7,g=floor(q);float h=h2(g+11.);if(h>d)continue;vec2 o=fract(q)-.5-(vec2(h2(g+1.),h2(g+2.))-.5)*.5;float a=h2(g+4.)*6.28;o=vec2(o.x*cos(a)+o.y*sin(a),o.y*cos(a)-o.x*sin(a));float l=length(o*vec2(1.,1.9)),k=h2(g+8.);
  c=mix(c,k<.5?vec3(.42,.27,.035):k<.75?vec3(.3,.12,.03):vec3(.16,.19,.04),smoothstep(.27,.2,l)*smoothstep(.03,.012,px));c*=1.-.3*smoothstep(.05,.0,abs(o.y))*step(l,.2);}return c;}
// \u0440\u0435\u043B\u044C\u0435\u0444 \u0441\u043D\u0435\u0433\u0430: \u043D\u0430\u043C\u0435\u0442\u0451\u043D\u043D\u044B\u0435 \u0432\u043E\u043B\u043D\u044B, \u0441\u043B\u0435\u0434\u044B, \u0431\u043B\u0451\u0441\u0442\u043A\u0438. g \u2014 \u0433\u0430\u0437\u043E\u043D
vec3 snowW(vec2 p,float px,float g,vec3 c,inout vec2 nn,inout float gl,vec3 V){vec4 t=mg(11.,p,2.),t_=mg(11.,mat2(.8,.6,-.6,.8)*p+.37,5.3);vec3 s=snowY(p,px,g,c)*(.95+.35*t.z*t_.z);nn+=(t.xy*.5+t_.xy*.55)*.7;float e=.12,f=smoothstep(.25,.06,px);
 float a=n2(p*.9)+.5*n2(p*2.3);nn+=(vec2(n2((p+vec2(e,0))*.9)+.5*n2((p+vec2(e,0))*2.3),n2((p+vec2(0,e))*.9)+.5*n2((p+vec2(0,e))*2.3))-a)/e*-.24*f;
 if(px<.05){float k=smoothstep(.05,.02,px);for(int i=0;i<2;i++){float t=i==0?.5:2.1;vec2 w=mat2(cos(t),sin(t),-sin(t),cos(t))*p;w.x+=n2(w*.13)*1.6;vec2 q=vec2(w.x/2.7,w.y/.68),id=floor(q);float sd=mod(id.y,2.)*2.-1.;vec2 o=vec2((fract(q.x)-.5)*2.7-sd*.12-(h2(vec2(id.x,3.))-.5)*1.2,(fract(q.y)-.5)*.68);if(h2(vec2(id.x,floor(id.y/40.))+float(i)*9.)>.55)continue;
   float l=length(o*vec2(1./.075,1./.15)),in_=smoothstep(1.05,.8,l);s*=1.-.42*in_*k;nn+=normalize(o+1e-4)*(smoothstep(.75,1.,l)*smoothstep(1.4,1.05,l))*-.7*k;}}
 // \u043D\u0430\u043B\u0435\u0434\u044C \u043D\u0430 \u043D\u0430\u0442\u043E\u043F\u0442\u0430\u043D\u043D\u043E\u043C: \u0442\u0451\u043C\u043D\u0430\u044F \u0438 \u0433\u043B\u0430\u0434\u043A\u0430\u044F
 float ic=smoothstep(.62,.8,ng(p+200.,.23).b+.12*ng(p,1.7).b)*(1.-g);s=mix(s,vec3(.3,.36,.42)*(.7+.3*a),ic*.75);gl+=ic*1.1;nn*=1.-.85*ic;
 if(px<.02){vec2 q=floor(p*150.);float h=h2(q);s+=max(step(.9965,h),step(.93,t.w)*.6)*step(.4,fract(h*913.+dot(V.xz,vec2(9.,7.))))*2.6*smoothstep(.02,.006,px)*(1.-ic);}
 return s;}
#endif
`;

export const roadDecalGlsl = `
void ov(inout vec4 q,vec3 c,float a){a=clamp(a,0.,1.);q=vec4(mix(q.rgb,c,a),1.-(1.-q.a)*(1.-a));}
vec4 road5(float s,float o,float hw,float rw,float lw,float px,bool in_,out float lit_){vec4 q=vec4(0);lit_=0.;float eb=in_?9.:hw-abs(o),ps=o/lw+rw*.5,ln=floor(ps),lx=ps>0.&&ps<rw?(fract(ps)-.5)*lw:9.;vec2 dx=vec2(dFdx(s),dFdx(o)),dy=vec2(dFdy(s),dFdy(o));vec4 t1=textureGrad(uMt,vec3(s*.0069,o*.0687,13.),dx*vec2(.0069,.0687),dy*vec2(.0069,.0687)),t2=textureGrad(uMt,vec3(s*.106,o*.144,13.),dx*vec2(.106,.144),dy*vec2(.106,.144));float n=t1.b,n1=mix(t2.b,t2.r,.5),W=uWinter,tr=smoothstep(mix(.42,.66,W),.1,abs(abs(lx)-.8+W*(n1-.5)*.35));
 float sg=ln*7.3;
 if(W<.5){float a=tr*(.12+.3*n)+smoothstep(.5,.05,abs(lx))*(.1+.36*smoothstep(.35,.7,n2(vec2(s*.05+sg,3.))))*(.5+.8*n1);
  if(px<.12){vec2 c=vec2(s/1.9,ln),i=floor(c);float h=h2(i+3.);vec2 d=vec2((fract(c.x)-.5)*1.9-(h-.5),lx-(h2(i+8.)-.5)*.9);float r=.05+.26*fract(h*17.)*fract(h*17.);a=max(a,.72*step(h,.5)*smoothstep(r+px,r*.55,length(d)+.05*(n1-.5)));
   float u=s/8.,k=floor(u),x=abs((fract(u)-.2-.6*h1(k+hw))*8.+(n2(vec2(o*.6,k))-.5)*1.1+(n1-.5)*.12);a=max(a,.85*step(h1(k*3.+hw),.6)*smoothstep(.022+px*.6,.004,x)*smoothstep(.12,.03,px));}
  ov(q,vec3(.012),a*.75);
  if(eb<1.1){float d=smoothstep(.75,.02,eb+(n1-.5)*.4);ov(q,vec3(.155,.135,.108)*(.7+.5*n1),d*.62);float fl=smoothstep(.55,.75,t1.g*.6+n1*.5)*smoothstep(.3,.02,eb+(t2.a-.5)*.3);ov(q,vec3(.34,.33,.3),fl*.45*smoothstep(.1,.02,px));lit_=max(d,fl);}}
 else{vec4 t3=textureGrad(uMt,vec3(s*.37,o*.37,11.),dx*.37,dy*.37);float dn=(t3.z-.55)*.55+(t3.w-.5)*.5;n1=clamp(n1+dn,0.,1.);tr=clamp(tr+dn*tr*(1.-tr)*3.,0.,1.);n=clamp(n+dn*.6,0.,1.);float e=smoothstep(1.5,.25,eb+(n-.5)*1.2),b=(1.-tr*.85)*(.45+.55*n)*step(abs(lx),2.)*smoothstep(.12,.5,n1+n*.35);ov(q,mix(vec3(.3,.29,.285),vec3(.6,.63,.7),n1)*(.7+.5*t2.a),b*.9);ov(q,vec3(.66,.7,.78)*(.6+.55*n1),e);ov(q,mix(vec3(.05),vec3(.2,.19,.182),t2.g),tr*(1.-.8*smoothstep(.35,.65,t1.g))*(1.-e)*(.35+.45*smoothstep(.25,.6,n1)));lit_=1.;}
 {vec2 g=vec2((fract(s/27.)-.5)*27.,eb-.27);if(abs(g.x)<.4&&abs(g.y)<.26&&px<.1){float in_=smoothstep(px,-px,max(abs(g.x)-.3,abs(g.y)-.19)),b=smoothstep(.3,.42,abs(fract(g.x*11.)-.5));vec3 c=mix(vec3(.006),vec3(.1,.09,.082),max(b,step(.15,abs(g.y))*.9));ov(q,mix(c,vec3(.05),smoothstep(.015,.04,px)),in_);lit_=max(lit_,in_);}}
 return q;}
`;

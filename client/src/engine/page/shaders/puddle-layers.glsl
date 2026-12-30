// запечённые шумы и рельеф для мокрой земли
uniform float uPud;
// запечённые слои с заранее посчитанным следом пикселя: ng — шумы (r,g как fbm, b как n2), mg — рельеф
vec4 ng(vec2 p,float s){s*=.0625;return textureGrad(uMt,vec3(p*s,13.),dX_*s,dY_*s);}
vec4 mg(float l,vec2 p,float m){vec4 t=textureGrad(uMt,vec3(p/m,l),dX_/m,dY_/m);t.xy=(t.xy*255.-128.)/127.;return t;}
// где стоит вода: 0..1, порог опускается вместе с uPud
vec2 pudF(vec2 p,float low){float a=mix(ng(p+7.,.4).r,ng(p,.21).r,uPud)*.8+ng(p,.05).b*.24+low;a+=(ng(p,1.3).a-.5)*.012;float t=mix(.762,.5,uPud)-.03*uAut+.03*(1.-uPud)*step(dot(p,p),28900.);return smoothstep(vec2(t-.006,t-.045),vec2(t+mix(.055,.016,uPud),t-.02),vec2(a))*step(.01,uPud);}
#ifdef LITE
// вход: те же цвета и запечённый рельеф без заплат, трещин и следов; полная версия собирается после (upg в main.js)
vec3 asphW(vec2 p,float px,inout vec2 nn,inout float gl){float a=ng(p,.13).r,a2=ng(p+97.,.031).b;vec4 t3=mg(3.,p,2.);nn+=t3.xy*.55;return mix(vec3(.072,.073,.078),vec3(.132,.128,.121),clamp(a*.9+a2*.5-.25,0.,1.))*(.42+1.35*t3.w)*(.5+.5*t3.z);}
vec3 slabW(vec2 p,float px,inout vec2 nn,inout float low,inout float gl){vec2 S_=vec2(1.9,2.9),q=p*S_,f=(abs(dX_)+abs(dY_))*S_;float j=jn2(q,vec2(.034,.05),f);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q);
 float fd=smoothstep(1.4,.45,max(f.x,f.y)),r=mix(.5,h2(id),fd),r2=h2(id+51.7),big=h2(floor(p*S_/vec2(6.,8.))+7.),a=ng(p,.3).r;vec4 t2=mg(2.,p+id*.37,1.5),z2=ng(p+5.,.43);nn+=t2.xy*.5;gl+=.5*r*(1.-j);
 // рыжие и тёмные плиты и пыль — как в полной версии, лишних выборок нет
 vec3 c=mix(vec3(.185,.181,.176),vec3(.232,.222,.21),r)*(.84+.14*big)*(.72+.5*a)*(.5+t2.w)*(.6+.4*t2.z);c*=mix(vec3(1.),r2<.045?vec3(.68):r2>.8?vec3(1.07,.96,.92):vec3(1.),fd);c*=1.-.34*smoothstep(.22,.7,ng(p,1.9).b*z2.b);
 return mix(c,vec3(.14,.125,.1),.3*smoothstep(.5,.75,z2.a))*(1.-.72*j);}
#else
// асфальт: заплаты, вскрытые траншеи, залитые битумом трещины, сетка трещин, люки
vec3 asphW(vec2 p,float px,inout vec2 nn,inout float gl){
 float a=ng(p,.13).r,a2=ng(p+97.,.031).b;vec4 t3=mg(3.,p,2.);if(uMq>1.5){vec4 b=mg(3.,mat2(.8,.6,-.6,.8)*p+.37,3.1);t3.w=clamp(t3.w+(b.w-.5)*.8,0.,1.);t3.z*=mix(1.,b.z,.5);}nn+=t3.xy*.55;
 vec3 c=mix(vec3(.072,.073,.078),vec3(.132,.128,.121),clamp(a*.9+a2*.5-.25,0.,1.))*(.42+1.35*t3.w)*(.5+.5*t3.z);
 vec2 w=mat2(.97,.24,-.24,.97)*p;
 for(int i=0;i<2;i++){vec2 C_=i==0?vec2(9.,6.):vec2(23.,31.),id=floor(w/C_);float h=h2(id+31.+float(i)*7.),q=fract(h*37.);
  vec2 hs=i==0?vec2(.5+2.2*fract(h*53.),.4+1.3*q):vec2(.42,7.+7.*q);vec2 z=abs(w-(id+vec2(.3+.4*q,.3+.4*fract(h*91.)))*C_)-hs;float d=max(z.x,z.y)+(ng(p,3.).b-.5)*.05,e=max(px,.012);
  if(h<(i==0?.4:.5)){float in_=smoothstep(e,-e,d),k=h<.24?.5:1.42;c=mix(c,c*k,in_*.85);gl+=in_*(h<.24?.14:0.);c*=1.-.62*smoothstep(.07+e,.02,abs(d))*smoothstep(.16,.03,px);nn+=(z.x>z.y?vec2(sign(w.x),0.):vec2(0.,1.))*.12*smoothstep(.05,.0,abs(d))*smoothstep(.05,.02,px);}}
 // слой 16: длинные ветвистые трещины почти везде, «крокодил» пятнами, часть залита битумом
 if(px<.12){float f=smoothstep(.12,.04,px),b=ng(p+100.,.07).b,s=smoothstep(.36,.6,b),zz=smoothstep(.65,.77,ng(p+230.,.09).b);if(s+zz>0.){vec4 t=mg(16.,mat2(.94,.34,-.34,.94)*p,8.);float l=(1.-t.z)*s*f,k=(1.-t.w)*zz*f,h=step(.66,b);
  c*=1.-.72*l-.55*k*(1.-l);c=mix(c,vec3(.016),l*h*.6);nn+=t.xy*(s*.5+zz*.35)*f*(1.-h*.6);}}
 {vec2 q=floor(p/15.),o=(q+.15+.7*vec2(h2(q+3.),h2(q+9.)))*15.,r=p-o;float d=length(r),e=max(px,.008);if(d<.75&&h2(q+5.)>.3){vec2 z=abs(fract(r*9.)-.5);float b=smoothstep(.17,.17+.05+px*9.,min(z.x,z.y));
   vec3 l=mix(vec3(.028),vec3(.125,.112,.1)*(.7+.6*h2(q)),d>.3?1.:mix(.55,b,smoothstep(.03,.01,px)));l*=1.-.85*smoothstep(.035+e,.012,abs(d-.33));
   c*=mix(1.,.6,smoothstep(.7,.42,d));c=mix(c,l,smoothstep(.4+e,.4-e,d));float k=smoothstep(.4,.36,d);gl=mix(gl,1.1,k);nn=mix(nn,(z-.25)*.5*step(d,.3),k*smoothstep(.02,.006,px));}}
 return c;}
// плиты тротуара: каждая чуть перекошена, другого тона, с фаской; часть просела, часть заменена
vec3 slabW(vec2 p,float px,inout vec2 nn,inout float low,inout float gl){vec2 S_=vec2(1.9,2.9),q=p*S_,f=(abs(dX_)+abs(dY_))*S_;float j=jn2(q,vec2(.034,.05),f);q.x+=.5*mod(floor(q.y),2.);
 vec2 id=floor(q),u=fract(q)-.5;float fd=smoothstep(1.4,.45,max(f.x,f.y)),r=mix(.5,h2(id),fd),r2=h2(id+51.7),big=h2(floor(p*S_/vec2(6.,8.))+7.),a=ng(p,.3).r;vec4 z2=ng(p+5.,.43);float st=ng(p,1.9).b*z2.b;vec4 t2=mg(2.,p+id*.37,1.5);
 nn+=((vec2(r2,h2(id+9.3))-.5)*.08+sign(u)*smoothstep(.4,.5,abs(u))*.17*smoothstep(.05,.015,px))*fd+t2.xy*.5;
 vec3 c=mix(vec3(.185,.181,.176),vec3(.232,.222,.21),r)*(.84+.14*big)*(.72+.5*a)*(.5+t2.w)*(.6+.4*t2.z);
 if(fd>.01){c=mix(c,c*vec3(1.1,.94,.88),step(.8,r2)*fd*.7);c=mix(c,c*.68,step(r2,.045)*fd);
  // просевший кусок три на две плиты: наклон к середине, там же стоит вода
  vec2 gq=(id+.5+u)/vec2(3.,2.),gu=fract(gq)-.5;float sn=step(.94,h2(floor(gq)+13.));if(sn>0.){nn+=gu*.22*fd;c*=1.-.2*fd;low+=.12*smoothstep(.5,.25,max(abs(gu.x),abs(gu.y)));}}
 float sk=smoothstep(.62,.78,ng(p+190.,.16).b);low+=sk*.1;
 c*=1.-.34*smoothstep(.22,.7,st);c=mix(c,vec3(.14,.125,.1),.3*smoothstep(.5,.75,z2.a));
 if(px<.014){vec2 g=floor(p*1.7),o=fract(p*1.7)-.5-(vec2(h2(g),h2(g+7.))-.5)*.8;c*=1.-.6*smoothstep(.055,.035,length(o))*step(.35,h2(g+2.))*smoothstep(.014,.006,px);}
 gl+=.5*r*(1.-j);return c*(1.-.72*j);}
#endif
// Дворцовая: брусчатка с выпуклыми камнями, гранитные полосы
void palW(vec2 w,float px,vec3 V,inout vec3 c,inout vec2 nn,inout float gl,float k){mat2 R=mat2(.809,.588,-.588,.809);vec2 p=R*w,S_=vec2(5.2,7.6),q=p*S_;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),u=fract(q)-.5;float fd=smoothstep(.07,.018,px);
 float r=h2(id+3.);vec2 t=(vec2(h2(id+5.),r)-.5)*.09-u*u*u*mix(1.3,2.8,smoothstep(.12,.5,abs(uSun.y)));float b=smoothstep(.2,.27,c.r);nn+=(t*R)*fd*k*(1.-b);gl+=(.4+.35*r)*k;c*=mix(1.,.72+.56*r,fd*k*(1.-b));c=mix(c,c*vec3(1.25,.95,.86),step(.85,r)*fd*k*.7);c*=1.-.35*k*smoothstep(.35,.7,ng(w,.5).b*ng(w+40.,.09).b*1.7);vec4 g=mg(2.,w+id*.37,1.5);nn+=g.xy*.6*k;c*=mix(1.,(.5+g.w)*(.6+.4*g.z),k);}
// глубина со сдвигом для брусчатки Дворцовой: камень выпуклый, шов ниже на 3 см
vec2 palP(vec2 w,vec3 V,float px){
#ifdef LITE
 return w;
#endif
 if(uMq<1.5||px>.02||dot(w,w)>25600.)return w;vec2 o=V.xz/max(V.y,.22)*.03*smoothstep(.02,.008,px),s=w;mat2 R=mat2(.809,.588,-.588,.809);for(int i=0;i<3;i++){vec2 q=R*s*vec2(5.2,7.6);q.x+=.5*mod(floor(q.y),2.);vec2 u=abs(fract(q)-.5)*2.;u*=u;u*=u;s=w-o*max(u.x,u.y);}return s;}
#ifdef LITE
vec3 lawnW(vec2 p,float px,inout vec2 nn){vec4 t=mg(10.,p,2.);nn+=t.xy*.5;return mix(vec3(.05,.076,.021),vec3(.092,.112,.036),ng(p,.21).r)*(.42+.36*ng(p,1.7).b)*2.*(.35+1.3*t.w)*(.45+.55*t.z)*.95;}
#else
// газон: рельеф, вытоптанные тропинки, опавшие листья
vec3 lawnW(vec2 p,float px,inout vec2 nn){vec4 t=mg(10.,p,2.);vec3 c=grass(p,px)*(.35+1.3*t.w)*(.45+.55*t.z);nn+=t.xy*.5;if(uWinter<.5){vec2 w=p+vec2(n2(p*.05),n2(p*.05+9.))*9.;float u=abs(n2(w*.031+31.)-.5),h=smoothstep(.026,.01,u+(n2(p*1.1)-.5)*.012);c=mix(c,vec3(.15,.118,.078)*(.7+.6*n2(p*3.)),h*.85);}
 nn+=(vec2(n2(p*2.3),n2(p*2.3+19.))-.5)*.5*smoothstep(.2,.05,px);return c;}
#endif
// песок и гравий дорожек: утоптан, с камешками
vec3 sandW(vec2 p,float px,inout vec2 nn,float s){vec4 t=mg(3.,p+.7,1.3);nn+=t.xy*.6*s;return vec3(.245,.198,.14)*(.6+.75*ng(p,.8).r)*(.55+.9*t.w)*(.55+.45*t.z);}
#ifdef LITE
vec3 leaves(vec3 c,vec2 p,float px,float d){return uAut>.01&&d>.01?mix(c,mix(vec3(.3,.19,.035),vec3(.3,.1,.02),ng(p,.9).b),clamp(d*.75*smoothstep(.008,.05,px),0.,.8)):c;}/* осенью мостовая рыжеет от листьев */
vec3 snowW(vec2 p,float px,float g,vec3 c,inout vec2 nn,inout float gl,vec3 V){vec4 t=mg(11.,p,2.);nn+=t.xy*.5;vec3 s=vec3(.68,.73,.82)*(.76+.28*ng(p,.5).r)*(.95+.35*t.z);
 // одна цепочка следов вместо двух и наледь на натоптанном
 if(px<.05){vec2 w=mat2(.878,.479,-.479,.878)*p;w.x+=n2(w*.13)*1.6;vec2 q=vec2(w.x/2.7,w.y/.68),id=floor(q);if(h2(vec2(id.x,floor(id.y/40.)))<.6){vec2 o=vec2((fract(q.x)-.5)*2.7-(mod(id.y,2.)*2.-1.)*.12-(h2(vec2(id.x,3.))-.5)*1.2,(fract(q.y)-.5)*.68);float l=length(o*vec2(13.3,6.7));s*=1.-.42*smoothstep(1.05,.8,l)*smoothstep(.05,.02,px);nn+=normalize(o+1e-4)*(smoothstep(.75,1.,l)*smoothstep(1.4,1.05,l))*-.6;}}
 float ic=smoothstep(.62,.8,ng(p+200.,.23).b+.06)*(1.-g);nn*=1.-.8*ic;gl+=ic;return mix(s,vec3(.33,.38,.44),ic*.7);}
#else
// россыпь листьев: d — густота
vec3 leaves(vec3 c,vec2 p,float px,float d){if(d<.01)return c;if(uAut>.01)c=mix(c,mix(vec3(.3,.19,.035),vec3(.3,.1,.02),ng(p,.9).b),clamp(d*.75*smoothstep(.008,.05,px),0.,.8));if(px>.03)return c;for(int i=0;i<2;i++){vec2 q=p*(i==0?6.:8.3)+float(i)*3.7,g=floor(q);float h=h2(g+11.);if(h>d)continue;vec2 o=fract(q)-.5-(vec2(h2(g+1.),h2(g+2.))-.5)*.5;float a=h2(g+4.)*6.28;o=vec2(o.x*cos(a)+o.y*sin(a),o.y*cos(a)-o.x*sin(a));float l=length(o*vec2(1.,1.9)),k=h2(g+8.);
  c=mix(c,k<.5?vec3(.42,.27,.035):k<.75?vec3(.3,.12,.03):vec3(.16,.19,.04),smoothstep(.27,.2,l)*smoothstep(.03,.012,px));c*=1.-.3*smoothstep(.05,.0,abs(o.y))*step(l,.2);}return c;}
// рельеф снега: наметённые волны, следы, блёстки. g — газон
vec3 snowW(vec2 p,float px,float g,vec3 c,inout vec2 nn,inout float gl,vec3 V){vec4 t=mg(11.,p,2.),t_=mg(11.,mat2(.8,.6,-.6,.8)*p+.37,5.3);vec3 s=snowY(p,px,g,c)*(.95+.35*t.z*t_.z);nn+=(t.xy*.5+t_.xy*.55)*.7;float e=.12,f=smoothstep(.25,.06,px);
 float a=n2(p*.9)+.5*n2(p*2.3);nn+=(vec2(n2((p+vec2(e,0))*.9)+.5*n2((p+vec2(e,0))*2.3),n2((p+vec2(0,e))*.9)+.5*n2((p+vec2(0,e))*2.3))-a)/e*-.24*f;
 if(px<.05){float k=smoothstep(.05,.02,px);for(int i=0;i<2;i++){float t=i==0?.5:2.1;vec2 w=mat2(cos(t),sin(t),-sin(t),cos(t))*p;w.x+=n2(w*.13)*1.6;vec2 q=vec2(w.x/2.7,w.y/.68),id=floor(q);float sd=mod(id.y,2.)*2.-1.;vec2 o=vec2((fract(q.x)-.5)*2.7-sd*.12-(h2(vec2(id.x,3.))-.5)*1.2,(fract(q.y)-.5)*.68);if(h2(vec2(id.x,floor(id.y/40.))+float(i)*9.)>.55)continue;
   float l=length(o*vec2(1./.075,1./.15)),in_=smoothstep(1.05,.8,l);s*=1.-.42*in_*k;nn+=normalize(o+1e-4)*(smoothstep(.75,1.,l)*smoothstep(1.4,1.05,l))*-.7*k;}}
 // наледь на натоптанном: тёмная и гладкая
 float ic=smoothstep(.62,.8,ng(p+200.,.23).b+.12*ng(p,1.7).b)*(1.-g);s=mix(s,vec3(.3,.36,.42)*(.7+.3*a),ic*.75);gl+=ic*1.1;nn*=1.-.85*ic;
 if(px<.02){vec2 q=floor(p*150.);float h=h2(q);s+=max(step(.9965,h),step(.93,t.w)*.6)*step(.4,fract(h*913.+dot(V.xz,vec2(9.,7.))))*2.6*smoothstep(.02,.006,px)*(1.-ic);}
 return s;}
#endif

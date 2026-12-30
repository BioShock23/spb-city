// функция comp: складывает эффекты с кадром
#ifdef AO
uniform sampler2D tAO;
#endif
#ifdef GIC
uniform sampler2D tGI;uniform vec4 uGz;
#endif
#ifdef RF
uniform sampler2D tRF;
#endif
#ifdef SHF
uniform sampler2D tSH;uniform vec3 uSS,uSN;uniform vec4 uSz;uniform vec3 uFd3,uFdx,uFdy,uSu;
#endif
vec3 comp(vec2 u,vec4 q){vec3 c=q.rgb;
#ifdef AO

#ifdef AO4
 /* лёгкая: узор углов повторяется через 4 точки, четыре выборки его снимают — отдельных проходов размытия нет */
 vec4 a0=texture(tAO,u);float a=a0.r*.1,aw=.1;/* на краю предмета глубина смешана и не подходит никто — берём середину */for(int i=0;i<4;i++){vec4 t=texture(tAO,(floor(u/uAoP+.5)+vec2(i&1,i>>1)*2.-1.)*uAoP);/* в углах точек: четыре выборки — ровно 4×4, узор уходит целиком */float k=exp(-abs(t.g-a0.g)/(a0.g*.03+.05));a+=t.r*k;aw+=k;}a/=aw;
#else
 float a=texture(tAO,u).r;
#endif
#ifdef GIC
 a*=sqrt(a);/* свет в углы теперь приносит отскок, а не ровная заливка: тень в углу гуще, зато цветная */
#endif
 c*=mix(vec3(a),vec3(1),.1+.35*clamp(max(c.r,c.g)-1.,0.,1.));
#endif
#ifdef GIC
 {float d=z(u);if(d<140.){vec2 p=u*uGz.xy-.5,i=floor(p),f=p-i;vec3 s=vec3(0);float w=1e-5;for(int j=0;j<4;j++){vec2 o=vec2(j&1,j>>1);vec4 t=texelFetch(tGI,ivec2(clamp(i+o,vec2(0),uGz.xy-1.)),0);vec2 b=mix(1.-f,f,o);float h=(b.x*b.y+.002)/(.01+abs(t.a-d)/(d+1.));s+=t.rgb*h;w+=h;}s/=w;
  float m=max(c.r,max(c.g,c.b))+1e-4;/* чем точка отвечает на свет, знаем по ней самой: цвет и насколько она темна при этом свете */vec3 al=mix(vec3(1),c/m,.65)*clamp(m*uGz.w,.1,.5);s*=al*uGz.z;/* тёмное не белеет: добавка не больше самой точки */s/=1.+max(s.r,max(s.g,s.b))/m;c+=s*smoothstep(140.,70.,d)*(1.-clamp(abs(1.-min(q.a,1.)),0.,1.)*step(0.,q.a)-clamp(-q.a,0.,1.)*step(q.a,0.));}}
#endif
#ifdef RF
 if(q.a<0.){vec4 r=texture(tRF,u);c=max(c-q.a*(r.rgb-c*r.a),vec3(0));}else{float k=1.-q.a;if(k>.03)c=max(c+min(k,.95)*texture(tRF,u).rgb,vec3(0));}
#endif
#ifdef SHF
 {float d=z(u);vec2 p=u*uSz.xy-.5,i=floor(p),f=p-i;vec3 s=vec3(0);float w=1e-4;for(int j=0;j<4;j++){vec2 o=vec2(j&1,j>>1);vec4 t=texelFetch(tSH,ivec2(clamp(i+o,vec2(0),uSz.xy-1.)),0);vec2 b=mix(1.-f,f,o);float h=(b.x*b.y+.002)/(.02+abs(t.b-min(d,3e4))/(d+1.));s+=t.rga*h;w+=h;}s/=w;
  vec3 v=normalize(uFd3+uFdx*(u.x*2.-1.)+uFdy*(u.y*2.-1.));float m=max(dot(v,uSu),0.),h=.19*pow(1.5-1.2*m,-2.)-.035;/* дальний дом получает столько же света, сколько небо за ним, иначе силуэт против солнца тонет */float sk=mix(1.,.3,smoothstep(120.,700.,d));h*=mix(.4,1.,smoothstep(30.,350.,d));c=c*exp(-s.z*uSz.z*sk)+uSS*s.x*h*sk+uSN*s.y;}
#endif
 return c;}

vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(9),5,3),fb(u,ivec2(9),5,8))*.013;float m=fb(w,ivec2(3),6,1)+.3*fb(w,ivec2(14),5,12),e=.009,p=S(-.13-e,-.13+e,m),o=S(-.165-e,-.165+e,m+.05*fb(u,ivec2(20),3,90)),q=S(-.4-e*1.6,-.4+e*1.6,m);float g=gr(u,21),b=fb(u,ivec2(30),5,31);
 vec2 k=u*vec2(16.,54.);k.x+=.5*mod(floor(k.y),2.);vec2 f=fract(k),d=min(f,1.-f)*vec2(.25,.074);float id=h1(ivec2(floor(k)),ivec2(16,54),5),br=S(.003,.012,min(d.x,d.y)+b*.003);
 float curl=S(.08,0.,m+.13)*p;float c=cr(u,ivec2(5),.011,41)*p,fl=pt(u,60,44,.42)*p*S(.05,.45,fb(u,ivec2(5),3,45)),cz=cr(u,ivec2(26),.03,47)*p*S(.1,.5,fb(u,ivec2(4),3,48));
 float h=q*.013+o*.0018+p*.0028+curl*.0015+g*.0005+b*mix(.0026,.0008,p)+br*.008*(1.-q)-c*.002-fl*.003-cz*.0008;
 float t=mix(mix(mix(.02+.1*id*br,.27+b*.13+g*.05,q),.42,o*.75),.62+b*.07+fb(u,ivec2(4),4,71)*.11+g*.03-c*.2-fl*.24-cz*.08,p);return vec4(h,t,1.-.3*c,0);}

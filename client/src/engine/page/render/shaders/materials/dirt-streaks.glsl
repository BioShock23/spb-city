vec4 L(vec2 u){float a=fb(u,ivec2(3),5,1),s=0.,f=fb(u,ivec2(64,5),4,31),c=fb(u,ivec2(7),5,41);for(int k=0;k<5;k++){int n=k==0?9:k==1?17:k==2?31:k==3?55:90;float x=u.x*float(n)+fb(u,ivec2(5,8),3,90+k)*.4;int i=int(floor(x));vec2 r=h2(ivec2(i,0),ivec2(n,1),10+k);float y=fract(r.y-u.y),l=.2+.75*r.x*r.x,w=abs(fract(x)-.5),o=y/l;
  // сверху узкая струйка, ниже расплывается и сходит на нет
  s=max(s,step(.38,rd(r.x,7))*S(1.,.05,o)*S(.0,.09,o)*S(.1+.38*S(0.,.25,o),.0,w+f*.1)*(.35+.65*rd(r.y,13))*(.6+.6*S(-.3,.3,f))*(k==0?.35:k==1?.6:1.));}
 return vec4(0.,clamp(s*.9+.2*f+.14*c+.1,0.,1.),clamp(.5+a*.55+c*.3,0.,1.),0);}

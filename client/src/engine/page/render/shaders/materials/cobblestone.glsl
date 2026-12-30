float k_(ivec2 i,int s){return h1(i,ivec2(12,16),s);}
vec4 L(vec2 u){vec2 w=u+vec2(fb(u,ivec2(14),3,3),fb(u,ivec2(14),3,8))*.0035;float y=w.y*16.;int j=int(floor(y));float x=w.x*12.+.5*float(j&1)+(h1(ivec2(j,0),ivec2(16,1),9)-.5)*.25;int i=int(floor(x));float fx=fract(x),fy=fract(y);
 float l=(k_(ivec2(i,j),1)-.5)*.22,r=(k_(ivec2(i+1,j),1)-.5)*.22;int I=i;if(fx<l){I=i-1;fx+=1.;r=l;l=(k_(ivec2(I,j),1)-.5)*.22;}else if(fx>1.+r){I=i+1;fx-=1.;l=r;r=(k_(ivec2(I+1,j),1)-.5)*.22;}
 ivec2 id=ivec2(I,j);float A=(fx-l)*.2,Bq=(1.+r-fx)*.2,C=(fy-.04*k_(id,4))*.15,D=(.99-.05*k_(id,5)-fy)*.15,rd=.022;vec2 e=vec2(min(A,Bq),min(C,D));float d=e.x<rd&&e.y<rd?rd-length(rd-e):min(e.x,e.y);
 float b=fb(u,ivec2(30),5,31),g=gr(u,51),t=k_(id,7);d+=b*.0035;float m=S(.004,.026,d),pk=pt(u,90,57,.4);float top=(k_(id,11)-.5)*.007+(fx-.5)*(k_(id,12)-.5)*.016+(fy-.5)*(k_(id,13)-.5)*.016;
 float st=S(.003,.007,d);float h=mix(-.013+g*.002+b*.003,-.002+.011*sqrt(m)+top+b*.0034+g*.0009-pk*.0025,st);return vec4(h,mix(.17+g*.08+b*.08,.3+.38*t+b*.16+g*.13-pk*.1+.08*(1.-m),st),mix(.66,1.,st),0);}

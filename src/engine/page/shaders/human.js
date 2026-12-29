/** кусок шейдера с раскраской лица и тела человека */
export const humanColorGlsl = `
vec3 hum(vec3 c,float k,vec3 R,vec3 P,vec3 N,float ao,vec2 s){
 vec3 V=uCam-P;float d=length(V),r=s.x,fz=.45,gl=0.,X=abs(R.x),y=R.y;V/=d;float w=clamp(d*.0011,.0006,.03);bool sk=k<1.5||abs(k-22.5)<1.,fr=R.z>0.;
 if(k>10.5&&k<11.5)return c*vec3(.55,.75,1.)*mix(1.1,2.6,uNight);
 if(sk){fz=.1;c*=vec3(.70,.68,.77);
  if(k>.5&&R.z>.02&&d<22.){float fm=k>22.5?1.:s.y;vec2 e=vec2(X-.0315,y-1.6985),q1=vec2(X-.043,y-1.664)/vec2(.017,.013),q3=e/vec2(.021,.012);
   c*=mix(vec3(1),vec3(1.06,.74,.70),exp(-dot(q1,q1))*(.5+.35*uWinter))*mix(vec3(1),vec3(.66,.56,.56),exp(-dot(q3,q3)));if(fm<.5&&r>.45)c*=mix(vec3(1),vec3(.7,.71,.76),smoothstep(1.664,1.640,y)*.7);
   float lp=smoothstep(.0062+w,.0062-w,abs(y-1.6248))*smoothstep(.023+w,.023-w,X);c=mix(c,c*mix(vec3(.82,.58,.56),vec3(.86,.42,.42),fm),lp*.8);c*=1.-.6*smoothstep(.0012+w,0.,abs(y-1.6254-1.5*X*X))*step(X,.022);
   vec2 q=e/vec2(.0150,.0062);float l=dot(q,q),ey=smoothstep(1.+w*70.,1.-w*70.,l),ir=length(e);c=mix(c,mix(vec3(.6,.565,.53),r<.35?vec3(.09,.14,.18):vec3(.06,.035,.02),smoothstep(.0062+w,.0062-w,ir)),ey);c=mix(c,vec3(.035,.024,.02),smoothstep(.002+w,0.,abs(e.y-.006+e.x*e.x*18.))*step(abs(e.x),.0158)*(.55+.35*fm));
   c=mix(c,vec3(.055,.036,.025),smoothstep(.0028+w,.0028-w,abs(y-1.7175+(X-.032)*(X-.032)*11.))*smoothstep(.024,.018,abs(X-.034))*.75);}
 }else if(k<2.5){c=mix(vec3(dot(c,vec3(.4,.4,.2))),c,.74)*(.72+.4*n2(vec2(atan(R.x,R.z)*20.,y*7.+r*9.)))*(.35+.65*ao);fz=.18;}
 else{
  float n=n2(vec2(y*9.+r*50.+X*4.,R.x*13.+R.z*11.));c*=.86+.26*n;c=max(c,vec3(.026,.027,.031)); /* \u0447\u0451\u0440\u043D\u043E\u0435 \u0441\u0443\u043A\u043D\u043E \u043D\u0435 \u0431\u0435\u0437\u0434\u043D\u0430: \u0438\u043D\u0430\u0447\u0435 \u043D\u0430 \u0441\u043D\u0435\u0433\u0443 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u2014 \u0434\u044B\u0440\u0430 */
  if(k>7.5&&k<8.5)gl=.3;else if(k>12.5&&k<13.5)return mix(vec3(.012),env(reflect(-V,N)),.12+.8*pow(1.-abs(dot(N,V)),4.));
  if(fr&&y>.4&&y<1.53&&X<.2){
   if(k<3.5||k>17.5&&k<18.5){bool su=k>17.5;float v=min((y-(su?1.13:1.24))*(su?.25:.28),.052-.25*max(0.,y-1.42))-.02*smoothstep(.004,.02,w);vec3 h=su?vec3(.62,.63,.65):mix(vec3(.05,.05,.06),vec3(.40,.37,.33),fract(r*6.1));if(su)h=mix(h,mix(vec3(.16,.02,.03),vec3(.03,.045,.11),step(.5,fract(r*9.))),smoothstep(w,-w,X-.02));c=mix(c,h*.85,smoothstep(w,-w,X-v)*step(0.,v));if(v<0.)c*=1.-.5*smoothstep(.002+w,0.,abs(R.x-.012));}
   else if(k>16.5&&k<17.5||k>4.5&&k<5.5)c=mix(c,vec3(.1),smoothstep(.005+w,.005-w,X)*.85);}
  if(k>4.5&&k<5.5)c*=.66+.36*abs(sin(y*36.96));
  else if(k>9.5&&k<10.5&&y<.125)c=mix(c,mix(c*.35,vec3(.62),step(dot(c,vec3(.33)),.16)),.55*smoothstep(.024+w,.024-w,abs(R.z-.02))*step(.03,abs(X-.099)));
  else if(k>13.5&&k<14.5){vec2 f=abs(fract(vec2(X>.19?R.z:R.x,y)*vec2(17.,15.))-.5);c=mix(c,vec3(.03,.035,.05),.5*step(.28,f.x)+.4*step(.28,f.y));}
  else if(k>19.5&&k<20.5&&fract(r*17.3)<.62){vec2 g=vec2(X>.2?R.z:atan(R.x,R.z)*.17,y)*24.;g.x+=.5*mod(floor(g.y),2.);c=mix(c,vec3(.60,.57,.5),.7*mix(smoothstep(.17+w*24.,.17-w*24.,length(fract(g)-.5)),.09,smoothstep(.12,.42,w*24.)));}
  else if(k>21.5)c=(mix(c,vec3(dot(c,vec3(.33))),.35)*1.75+.02);
  if(k>15.5&&k<16.5)c=mix(c,vec3(.75),.5)*(1.+.35*uNight);
  if(uWinter>.5&&N.y>.55&&y>1.4)c=mix(c,vec3(.72,.77,.85),.3*smoothstep(.55,.95,N.y));
 }
 float nl=dot(N,uSun),z=1.-max(dot(N,V),0.);vec3 L=lamps(P,N);sp_*=.1;vec3 q=litS(c,N,ao,nl>0.?shadow(P,N):0.,L)+c*(uAmbT*1.3+uSunC*.12*max(nl*.5+.5,0.))*fz*z*z*z*ao;if(sk)q+=c*vec3(1.,.36,.22)*uSunC*.12*exp(-nl*nl*9.);
 if(gl>0.)q+=(uZen*.5+uHor*.3)*gl*z;return q;}`;

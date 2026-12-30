in vec3 vP,vN,vR;in vec4 vK;flat in vec3 vS;flat in float vG;out vec4 O;
#include <light>
#define SM(a,b,x) clamp(((x)-(a))/((b)-(a)),0.,1.)
void main(){
#include "../common/clip-discard.glsl"
vec3 N=normalize(vN),c=vK.rgb,R=vR;if(dot(N,uCam-vP)<0.)N=-N;float k=vS.z,r=vS.x,d=distance(uCam,vP),w=clamp(d*.0007,.0004,.02),X=abs(R.x),y=R.y;
 if(k<1.5||abs(k-22.5)<1.){c*=vec3(.7,.68,.77);if(k>.5&&R.z>.02&&d<30.){float fm=k>22.5?1.:vS.y,es=1.+.12*fm;vec2 e=vec2(X-.0315,y-1.6985)/es,q=e/vec2(.021,.012);c*=1.-.38*max(0.,1.-.6*dot(q,q));
   float x=e.x/.015,a=max(0.,1.-x*x),ut=.0068*sqrt(a),ey=SM(w,-w,e.y-ut)*SM(w,-w,-e.y-.0048*a)*step(abs(x),1.),ir=length(vec2(e.x,e.y-.0007));vec3 ic=r<.3?vec3(.09,.15,.2):r<.7?vec3(.11,.12,.1):vec3(.075,.036,.016);
   c=mix(c,mix(vec3(.46,.43,.4),ic*SM(.0022,.0036,ir),SM(.0063+w,.0063-w,ir)),ey);c=mix(c,vec3(.035,.024,.02),SM(.0021+w,0.,abs(e.y-ut))*step(abs(x),1.05)*.8);
   float bx=X-.032;c=mix(c,vec3(.055,.036,.025),SM(w+.001,-w-.0004,abs(y-1.7168-fm*.0022+bx*bx*12.)-.0024)*step(-.02,bx)*step(bx,.024)*.7);
   float my=y-1.6254-2.2*X*X,l=1.-X*X/.0005;if(l>0.)c=mix(c,c*vec3(.86,.55,.54),SM(w,-w,abs(my+.001)-.0062*l)*.8)*(1.-.6*SM(.001+w,0.,abs(my)));c*=1.-.5*SM(.0034+w,.001,length(vec2(X-.0072,y-1.6508)));}}
 else if(k<2.5){c=mix(vec3(dot(c,vec3(.4,.4,.2))),c,.74)*(.35+.65*vK.w)*(.8+.12*sin(atan(R.x,R.z)*70.));}
 else if(k>13.5&&k<14.5){vec2 f=abs(fract(vec2(X>.19?R.z:R.x,y)*vec2(17.,15.))-.5);c=mix(c,vec3(.03,.035,.05),.5*step(.28,f.x)+.4*step(.28,f.y));c=mix(c,vec3(.6,.58,.5),.3*SM(.05,.02,min(f.x,f.y)));}
 else if(k>4.5&&k<5.5)c*=.6+.4*SM(0.,.3,abs(sin(y*36.96)));else if(k>5.5&&k<6.5)c*=.88+.12*sin(atan(R.x,R.z)*62.);
 else if(R.z>0.&&X<.2&&y>.9&&y<1.53){if(k>16.5&&k<17.5)c=mix(c,vec3(.12),SM(.0045+w,.0045-w,X)*.9);else if(k<3.5||k>17.5&&k<18.5){bool su=k>17.5;float v=(su?min((y-1.13)*.25,.052):min((y-1.24)*.28,.052))-.02*SM(.004,.02,w);c=mix(c,su?mix(vec3(.62),vec3(.05,.04,.07),step(X,.018)):vec3(.2),SM(w,-w,X-v)*step(0.,v));if(v<0.)c*=1.-.6*SM(.0018+w,0.,abs(R.x-.012));}}
 if(k>10.5&&k<11.5){O=vec4(fog(c*vec3(.55,.75,1.)*mix(1.1,2.6,uNight),vP),vG>.5?2.+vG:1.);return;}
 O=vec4(fog(l1(c,N,1.)*(.35+.65*vK.w),vP),vG>.5?2.+vG:1.);}

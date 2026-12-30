in vec3 vP,vN,vL,vS;flat in vec3 vC;flat in float vK;out vec4 O;
float line(float v,float at,float half_){float w=fwidth(v);return smoothstep(half_+w,half_-w,abs(v-at));}
float pane(vec2 p,vec2 half_){vec2 q=abs(p)-half_+.09;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.09,w=fwidth(d);return smoothstep(w,-w,d);}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 c=vC;float glass=0.,f=-vL.z,gl=.07;
 if(vK>3.5&&vK<4.5){float on=vC.g>.5&&vC.r>.5?step(.86,fract(uTime*.8)):1.;O=vec4(vC*(.6+7.*uNight)*on+.03,1.);return;}
 if(vK>.5&&vK<1.5){float side=smoothstep(.35,.6,abs(vS.x)),low=-.42+max(0.,-1.8-f)*.17;
  c=mix(c,vec3(.56,.022,.012),line(vL.y,low,.15)*side);c=mix(c,vec3(.56,.022,.012),line(vL.y,low-.27,.035)*side);
  for(int i=0;i<4;i++)glass=max(glass,pane(vec2(f-.75+float(i)*.95,vL.y-.36),vec2(.24,.24)));glass*=side;
  float door=side*step(.0,-vL.x)*(line(f,-1.,.012)+line(f,-2.35,.012))*step(-.85,vL.y)*step(vL.y,.8);c*=1.-.45*min(door,1.);
  c*=1.-.12*line(fract(f*.8),.5,.01);}
 if(vK>1.5&&vK<2.5){vec2 bars=vec2(line(fract(vL.x*2.1+.5),.5,.05),line(fract(f*1.45+.12),.5,.04));glass=smoothstep(.72,.78,vL.y)*(1.-max(bars.x*step(abs(vS.x),.8),bars.y*step(.5,abs(vS.x))))*smoothstep(1.34,1.28,vL.y);}
 if(vK>4.5){c*=1.-.1*line(fract(vL.x*2.2),.5,.03);gl=.03;}
 if(glass>.0){c=mix(c,vec3(.012,.018,.026),glass);}
 vec3 o=lit(c,N,vP,1.,1.)+env(reflect(-V,N))*mix(gl*(.4+pow(1.-max(dot(N,V),0.),4.)),.42,glass)+vec3(1.,.72,.38)*glass*uNight*.55*step(vK,1.5);
 O=vec4(fog(o,vP),1.);}

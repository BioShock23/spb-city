// рисует значки неоновых вывесок и лампы
in vec2 vQ;in vec3 vP;flat in vec2 vK;out vec4 O;
float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
void main(){vec2 p=vQ;if(vK.x<0.){float r=max(1.-length(p),0.);vec3 c=vK.y<.35?vec3(.8,.9,1.):vec3(1.,.68,.34);O=vec4(fog(c,vP)*(r*r*.5+3.*smoothstep(.72,.95,r))*uNight,0.);return;}p.x*=gl_FrontFacing?1.:-1.;float px=max(fwidth(vQ.y),.001),a=1.,d=1.,t=uTime;vec3 c;
 if(vK.x<1.5){vec2 q=abs(p);float x=min(max(q.x-.92,q.y-.32),max(q.y-.92,q.x-.32));a=smoothstep(px,-px,x);if(a<.01)discard;c=vec3(.06,1.,.28);float w=fract(t*.45),r=max(q.x,q.y),f=.12+.9*smoothstep(.2,.0,abs(r-w*1.25))+1.2*smoothstep(.05+px,.02,abs(x+.09));
  vec2 g=fract(p*9.)-.5;f*=mix(1.,smoothstep(.45,.2,length(g))*1.6,smoothstep(.09,.03,px));O=vec4(mix(vec3(.02,.05,.03)*(uAmbT+.1),c*f,.25+.75*uNight)*mix(.35,3.2,uNight),a);}
 else{float k=mod(vK.x-2.,5.),h=floor((vK.x-1.99)/5.);
  if(k<.5){d=min(min(sg(p,vec2(-.6,.65),vec2(.6,.65)),sg(p,vec2(-.6,.65),vec2(0,-.02))),min(sg(p,vec2(.6,.65),vec2(0,-.02)),min(sg(p,vec2(0,-.02),vec2(0,-.68)),sg(p,vec2(-.34,-.68),vec2(.34,-.68)))));d=min(d,abs(length(p-vec2(.12,.38))-.1));}
  else if(k<1.5){vec2 q=abs(p-vec2(-.12,-.1))-vec2(.4,.52);d=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.05);float e=length((p-vec2(.38,-.1))*vec2(1.,.8));d=min(d,p.x>.36?abs(e-.26):9.);d=min(d,p.y>.4?abs(length(vec2(fract((p.x+.12)*2.4)-.5,(p.y-.5)*2.4))-.46)/2.4:9.);if(abs(p.x+.12)>.6&&p.y>.4)d=1.;}
  else if(k<2.5)d=min(min(abs(length((p-vec2(-.38,-.5))*vec2(.8,1.))-.17),abs(length((p-vec2(.34,-.36))*vec2(.8,1.))-.17)),min(min(sg(p,vec2(-.17,-.5),vec2(-.17,.52)),sg(p,vec2(.55,-.36),vec2(.55,.7))),sg(p,vec2(-.17,.52),vec2(.55,.7))));
  else if(k<3.5){d=abs(length(p-vec2(0,.25))-.42);float e=abs(length(p-vec2(.2,.34))-.36);d=length(p-vec2(.2,.34))<.36?1.:d;d=min(d,length(p-vec2(0,.25))<.42?e:1.);d=min(d,abs(p.x)<.8?abs(p.y+.45-.09*sin(p.x*9.))*.8:1.);d=min(d,abs(p.x)<.55?abs(p.y+.7-.09*sin(p.x*9.))*.8:1.);}
  else{d=min(sg(p,vec2(-.7,.5),vec2(.1,.5)),min(sg(p,vec2(.1,.5),vec2(.1,-.55)),min(sg(p,vec2(.1,-.55),vec2(-.18,-.25)),sg(p,vec2(.1,-.55),vec2(.38,-.25)))));d=min(d,length(fract((p-vec2(.62,.1))*vec2(1,3.))-.5)/3.+(abs(p.x-.62-.0)>.5?1.:0.));}
  c=h<.5?vec3(1.,.08,.35):h<1.5?vec3(.08,.5,1.):h<2.5?vec3(1.,.32,.04):h<3.5?vec3(.5,.14,1.):vec3(.05,.9,.65);float z=vK.y;z=1.-.65*step(.93,fract(sin(floor(t*9.)+z*50.)*43.7))*step(.8,z);
  float w=.035,co=smoothstep(w+px,w-px*.5,d),gw=exp(-max(d-w,0.)*9.);vec2 q=abs(p)-vec2(.86);float bd=smoothstep(px,-px,length(max(q,0.))+min(max(q.x,q.y),0.)-.08);a=max(bd*.82,co);vec3 bk=vec3(.02,.022,.028)*(1.+uAmbT*2.);
  O=vec4(bk*.8+mix(vec3(.5),mix(c,vec3(1.),.35)*7.*z,uNight)*co+c*gw*bd*1.1*uNight*z,a);}
 if(O.a<.02)discard;O=vec4(fog(O.rgb,vP)*O.a,O.a)*smoothstep(.02,.2,uNight);}

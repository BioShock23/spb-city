// фрагментный шейдер людей
in vec3 vP,vN,vR;in vec4 vK;in vec2 vT;in float vH;flat in float vG;out vec4 O;uniform sampler2D uAt;uniform float uSn;
#include "./human.glsl"

void main(){if(uClip>.5&&vP.y<uClip-9.)discard;vec3 c=vK.rgb;float w=vK.w;if(vT.x<-1.5)w=0.;else if(vT.x>-.5){vec4 t=texture(uAt,vT);if(t.a<.45)discard;c*=t.rgb*t.rgb;}
#ifdef DEPTH
 if(w>1.5)discard;O=vec4(1);
#elif defined(AIR)
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;/* красный +4 — клуб: край тает, форма рваная; +8 — кружево пены на воде */if(c.r>7.){c.r-=8.;w*=.12+1.15*smoothstep(.36,.66,n2(vP.xz*.55+uTime*.1)*.6+n2(vP.xz*1.7-uTime*.17)*.4);}else if(c.r>3.){c.r-=4.;float d=dot(N,V),k=smoothstep(.05,.95,d)*smoothstep(.3,.85,n2(vR.xy*2.3+vR.z*1.7)*.45+n2(vR.yz*4.7-vR.x*3.)*.25+d*.42);w=w>1.?1.+(w-1.)*k:w*k;N=normalize(N+vec3(0,1.1,0));}O=w>1.?vec4(fog(c*mix(1.2,3.2,uNight),vP),w-1.):vec4(fog(lit(c,N,vP,1.,1.)+c*uNight*.12,vP),w);if(O.a<.004)discard;
#else
/* номер едущей фигуры для сглаживания по кадрам, post.js */float A=vG>.5?2.+vG:1.; vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;
 vec3 q=vec3(0),ad=vec3(0);float lk=1.,ek=0.;bool un=false;/* свет и дымка в коде по одному разу */
 if(vT.x<-1.5){q=hum(c,floor(-vT.x-1.5),vR,vP,N,vK.w,vec2(fract(vT.y),step(1.5,vT.y)));ad=vK.rgb*uNight*(.1+.08*max(N.y*.4+.6,0.));lk=0.;}
 else if(w>1.5){ad=c*mix(1.9,.8,uNight);lk=0.;}
 else if(w>.85){ad=c*mix(1.4,5.,uNight);lk=0.;}
 else if(w>.6){ad=c*mix(.35,4.,uNight);lk=.6;}
 else if(w>.22&&w<.38){ek=.2+.7*pow(1.-max(dot(N,V),0.),4.);ad=vec3(.01)*(1.-ek);lk=0.;}
 else un=true;
 if(un&&abs(w-.53)<.008){vec2 u=c.xy*2.-1.;float r=length(u),k=fwidth(r)+.02,a=atan(u.x,u.y),sp=abs(fract(a*.7957747)-.5)*1.2566*r,m=max(max(smoothstep(.84-k,.84,r),1.-smoothstep(.13,.13+k,sp-.1*(1.-r)))*(1.-smoothstep(.98-k,.98,r)),1.-smoothstep(.2,.2+k,r));c=mix(vec3(.02,.02,.022),vec3(.38,.39,.4),mix(m,.45*step(r,.98),clamp(k*1.6-.25,0.,1.)));w=.5;}
 // зимой площадка сцены под снегом с протоптанными местами, неподвижные полки и крыши — тоже; людей и предметы на костях, рисунки и блестящее не трогаем
 if(un&&uWinter*uSn>0.&&w<.05&&vT.x<-.5&&vH<8.){float s=uWinter*smoothstep(.96,.99,N.y),n=n2(vP.xz*1.1)*.7+n2(vP.xz*5.3)*.3;c=mix(c,vec3(.72,.77,.84),s*(vH<.2?.55+.45*smoothstep(.3,.5,n):.95));}
 if(un){ad=c*uNight*(.1+.08*max(N.y*.4+.6,0.));if(w>.05&&w<.2)ek=.05+.5*pow(1.-max(dot(N,V),0.),5.);}
 if(lk>0.)q=lit(c,N,vP,1.,1.)*lk;q+=ad;if(ek>0.)q+=env(reflect(-V,N))*ek*(abs(w-.12)<.005?vec3(1.25,.80,.46):vec3(1));/* .12 — бронза: отражает тёплым */O=vec4(fog(q,vP),A);
#endif
}

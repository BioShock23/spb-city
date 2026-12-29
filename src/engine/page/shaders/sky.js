/** небо: облака, звёзды, сияние, молнии */
export const skyFragment = `in vec3 vD;out vec4 O;uniform vec4 uWx;uniform vec4 uBolt;
float star(vec3 d,float N,float den,float px){px*=N;vec2 s=d.xz/(1.+d.y)*N,id=floor(s),f=fract(s);float r=h2(id+N);if(r>den)return 0.;vec2 c=.2+.6*vec2(h2(id+7.7),h2(id+3.1));float m=1.-r/den,l=length(f-c)/(px*mix(.72,1.15,pow(m,9.)));/* \u044F\u0440\u043A\u0438\u0445 \u0435\u0434\u0438\u043D\u0438\u0446\u044B, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0435\u043B\u0435 \u0432\u0438\u0434\u043D\u044B */return exp(-l*l)*(.03+.2*m*m*m+3.*pow(m,26.))*(.75+.25*sin(uTime*(7.-5.*m)+r*999.))*step(px,.3);}
vec3 bow(float x){vec3 k=(vec3(x)-vec3(.12,.46,.82))/vec3(.26,.22,.22);return exp(-k*k)+vec3(.0,.0,.0);}
void main(){vec3 d=normalize(vD);vec3 c=sky(d);vec4 q=clD(d);float up=smoothstep(-.004,.004,d.y),px=max(length(fwidth(d.xz/(1.+max(d.y,0.))))*.5,1e-5),s=dot(d,uSun),cl=1.-q.a;q*=up;
 if(uNight>.5&&d.y>0.){float k=(uNight-.5)*2.*smoothstep(.02,.35,d.y);c+=(star(d,70.,.1,px)*vec3(1.,.93,.85)+star(d,170.,.07,px)*vec3(.8,.88,1.)*.5)*k*.42;}
 float day=step(uNight,.5);
 if(s>.99){ // \u0441\u043E\u043B\u043D\u0446\u0435 \u0438\u043B\u0438 \u043B\u0443\u043D\u0430
  if(day>.5){float a=acos(min(s,1.));c+=uSunC*(smoothstep(.0072,.0058,a)*28.+exp(-a*160.)*2.2);}
  else{vec3 t=normalize(cross(uSun,vec3(0,1,0))),b=cross(t,uSun);vec2 m=vec2(dot(d,t),dot(d,b))/.0125;float r=length(m),e=px*150.;if(r<1.3){float z=sqrt(max(0.,1.-r*r));float sp=n2(m*2.1+4.)*.6+n2(m*5.+1.)*.3+n2(m*13.)*.1;vec3 n=vec3(m,z);float ph=smoothstep(-.12,.5,dot(n,normalize(vec3(.55,.2,.75))));c=mix(c,vec3(1.,.96,.88)*(.035+1.75*ph)*(.62+.5*smoothstep(.35,.62,sp)),smoothstep(1.+e,1.-e,r));}}}
 if(uNight>.5){float a=acos(clamp(s,-1.,1.));c+=uSunC*(exp(-a*26.)*.55+exp(-a*7.)*.12)*(1.+q.a);}
 c=c*(1.-q.a)+q.rgb;
 if(uWx.x>.001){vec2 a=normalize(d.xz+1e-4);float w=n2(a*3.1+uTime*.006)*.6+n2(a*8.3-uTime*.01)*.4,t=n2(vec2((a.x*a.y+a.x)*46.+d.y*9.,d.y*2.5+uTime*.35));c=mix(c,uHor*(.62+.5*t),uWx.x*smoothstep(.42,.72,w)*smoothstep(.42,.04,d.y)*smoothstep(0.,.07,d.y)*.8);}
 // \u043C\u043E\u043B\u043D\u0438\u044F \u0438\u0437\u043D\u0443\u0442\u0440\u0438 \u043F\u043E\u0434\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0435\u0442 \u043E\u0431\u043B\u0430\u043A\u0430
 if(uWx.y>.001){float a=acos(clamp(dot(normalize(vec3(d.x,d.y*.7,d.z)),normalize(vec3(uBolt.x,.18,uBolt.z))),-1.,1.));c+=vec3(.62,.72,1.)*uWx.y*(exp(-a*5.5)*1.9+.12)*(.08+q.a*2.2*min(1.6,dot(q.rgb,vec3(.33))/(dot(uHor,vec3(.33))*.7+.004))*.55);}
 // \u0440\u0430\u0434\u0443\u0433\u0430 \u043D\u0430\u043F\u0440\u043E\u0442\u0438\u0432 \u0441\u043E\u043B\u043D\u0446\u0430
 if(uWx.z>.001){float a=degrees(acos(clamp(-s,-1.,1.))),x=(42.6-a)/2.3,y=(a-50.2)/3.2;vec3 b=bow(x)*smoothstep(-.12,.1,x)*smoothstep(1.25,.95,x)+bow(y)*smoothstep(-.12,.1,y)*smoothstep(1.25,.95,y)*.32+.09*smoothstep(43.,39.,a);c+=b*uWx.z*(uSunC*.06+uHor*.2)*smoothstep(-.01,.05,d.y);}
 // \u0442\u0443\u043C\u0430\u043D \u0443 \u0437\u0435\u043C\u043B\u0438 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0438 \u043D\u0435\u0431\u043E \u043D\u0430\u0434 \u0443\u043B\u0438\u0446\u0435\u0439, \u0435\u0441\u043B\u0438 \u0441\u0442\u043E\u044F\u0442\u044C \u0432\u043D\u0443\u0442\u0440\u0438 \u0441\u043B\u043E\u044F
 if(uHz.x>.002&&d.y>0.){float o=uHz.x/uHz.y*exp(-max(uCam.y,0.)*uHz.y)/max(d.y,.012);c=mix(c,sky(normalize(vec3(d.x,.015,d.z)))+uSunC*uHz.z*pow(max(s,0.),8.),1.-exp(-o));}
 O=vec4(c,1);}`;

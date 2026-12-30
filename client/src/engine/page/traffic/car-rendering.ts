const plateGlyphs: Record<string, number> = {};

'0:111101101101111 1:010110010010111 2:111001111100111 3:111001111001111 4:101101111001001 5:111100111001111 6:111100111101111 7:111001001001001 8:111101111101111 9:111101111001111 А:010101111101101 В:110101110101110 Е:111100111100111 К:101101110101101 М:101111111101101 Н:101101111101101 О:111101101101111 Р:111101111100100 С:111100100100111 Т:111010010010010 У:101101111001111 Х:101101010101101'
  .split(' ')
  .forEach((glyph, index) => (plateGlyphs[index] = parseInt(glyph.slice(2), 2)));

/** вершинный шейдер машин */
export const carVertex = `
in vec3 position,normal;in vec4 color;in vec4 iA,iB,iC;uniform mat4 modelMatrix,uVP;
out vec3 vP,vN,vL;out vec4 vK;out vec2 vT;flat out float vS;flat out vec4 vA;
void main(){vec3 p=position,n=normal;vK=color;vS=fract(iB.w);vT=vec2(floor(iB.w)*.0981748,0.);float w=color.w;
 // \xAB\u0427\u0438\u0436\u0438\u043A\xBB: \u0448\u0438\u0440\u0438\u043D\u0430 \u044D\u043A\u0437\u0435\u043C\u043F\u043B\u044F\u0440\u0430 \u0447\u0443\u0442\u044C \u0431\u043E\u043B\u044C\u0448\u0435 \u0435\u0434\u0438\u043D\u0438\u0446\u044B \u2014 \u043A\u0440\u0430\u0441\u043D\u043E\u0435 \u0432 \u0441\u0430\u043B\u0430\u0442\u043E\u0432\u043E\u0435, \u043F\u043E\u044F\u0441 \u043E\u043A\u043E\u043D \u0432 \u0447\u0451\u0440\u043D\u043E\u0435, \u0432\u0435\u0440\u0445 \u0432 \u0431\u0435\u043B\u043E\u0435
 if(iB.x>1.001&&iB.x<1.003&&w>.445&&w<.457){if(color.r>.2&&color.g<.03)vK.rgb=vec3(.29,.52,.02);else if(color.r>.59&&color.r<.61)vK.rgb=vec3(.02,.021,.023);else if(color.r>.57)vK.rgb=vec3(.6,.61,.6);}
 if(w>.565&&w<.572&&uWinter<.5||w>.572&&w<.578&&uWinter>.5)p*=0.;
 if(iC.w>17.5&&uWinter>.5&&n.y>.55&&p.y>.6)p.y+=.05*(.6+vS)*smoothstep(.55,.95,n.y);
 bool wh=w>.515&&w<.54;
 if(wh){float z0=(w<.525?color.r:color.b)*8.-4.;if(z0>.3&&abs(iC.x)>.004){float c=cos(iC.x),s=sin(iC.x);vec3 o=vec3(sign(p.x)*(abs(p.x)-.1),0.,p.z-z0);vec2 q=vec2(p.x-sign(p.x)*.8,p.z-z0);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);p.xz=q+vec2(sign(p.x)*.8,z0);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}}
 else if(iC.w>1.5){float a=iC.y,b=iC.z,y=p.y-.35;p=vec3(p.x-y*b,p.y+p.x*b-p.z*a,p.z+y*a);n=normalize(vec3(n.x-n.y*b,n.y+n.x*b-n.z*a,n.z+n.y*a));}
 p*=iB.xyz;vL=p;float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vA=vec4(c,s,iC.w,iB.y);
 // \u0437\u0430 \u043A\u0438\u043B\u043E\u043C\u0435\u0442\u0440\u044B \u043E\u0442 \u0446\u0435\u043D\u0442\u0440\u0430 \u0433\u043E\u0440\u043E\u0434\u0430 \u043C\u0438\u0440\u043E\u0432\u044B\u0435 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0433\u0440\u0443\u0431\u0435\u0435 \u0437\u0430\u0437\u043E\u0440\u0430 \u043C\u0435\u0436\u0434\u0443 \u0441\u0442\u0435\u043A\u043B\u043E\u043C \u0438 \u0431\u043E\u0440\u0442\u043E\u043C: \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0431\u0435\u0440\u0451\u043C \u043E\u0442 \u043A\u0430\u043C\u0435\u0440\u044B, \u043E\u0431\u0449\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u0443 \u0432\u0441\u0435\u0445 \u0432\u0435\u0440\u0448\u0438\u043D \u043E\u0434\u043D\u0430
 vec3 o=iA.xyz+(modelMatrix[3].xyz-uCam);vP=p+iA.xyz+modelMatrix[3].xyz;vN=n;gl_Position=uVP*vec4(p+o,0)+uVP*vec4(uCam,1);}`;

/** фрагментный шейдер машин: краска, стёкла, номера */
export const carFragment = `
in vec3 vP,vN,vL;in vec4 vK;in vec2 vT;flat in float vS;flat in vec4 vA;out vec4 O;
#ifndef DEPTH
const int FN[22]=int[22](${Object.values(plateGlyphs).join(',')});
// \u0446\u0432\u0435\u0442\u0430 \u043F\u043E\u0442\u043E\u043A\u0430: \u0431\u0435\u043B\u044B\u0439, \u0447\u0451\u0440\u043D\u044B\u0439, \u0441\u0435\u0440\u0435\u0431\u0440\u043E \u0438 \u0441\u0435\u0440\u044B\u0439 \u2014 \u0442\u0440\u0438 \u0447\u0435\u0442\u0432\u0435\u0440\u0442\u0438 \u043C\u0430\u0448\u0438\u043D
const vec3 PC[16]=vec3[16](vec3(.56,.565,.56),vec3(.011,.011,.013),vec3(.36,.37,.385),vec3(.58,.585,.58),vec3(.1,.105,.115),vec3(.235,.014,.014),vec3(.022,.045,.115),vec3(.2,.205,.215),
 vec3(.54,.54,.52),vec3(.017,.016,.019),vec3(.4,.41,.42),vec3(.27,.275,.285),vec3(.55,.55,.54),vec3(.05,.053,.06),vec3(.15,.125,.1),vec3(.07,.105,.15));
// \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0443\u043B\u0438\u0446\u044B: \u043D\u0435\u0431\u043E, \u043F\u043E\u0434 \u043D\u0438\u043C \u0440\u044F\u0434 \u0434\u043E\u043C\u043E\u0432 \u0441 \u043E\u043A\u043D\u0430\u043C\u0438, \u043D\u0438\u0436\u0435 \u0430\u0441\u0444\u0430\u043B\u044C\u0442
vec3 street(vec3 r,float ro){float a=atan(r.x,r.z)*3.82+dot(vP.xz,vec2(.021,.017)),k=floor(a),q=h1(k+7.),h=.13+.3*q,e=.02+ro;
 vec3 up=sky(vec3(r.x,abs(r.y),r.z));float f=fract(a);vec3 b=mix(vec3(.5,.42,.29),vec3(.42,.4,.38),h1(k+31.))*(uAmbT*.8+uAmbB*.6+uSunC*.2*max(0.,-dot(normalize(vec2(r.x,r.z)+1e-4),normalize(uSun.xz))+.35));
 if(ro<.2){vec2 w=vec2(fract(a*7.),fract(r.y*17.)),i=floor(vec2(a*7.,r.y*17.));float g=smoothstep(.08,.5,w.x)*smoothstep(.98,.56,w.x)*smoothstep(.05,.45,w.y)*smoothstep(1.,.6,w.y)*(.5+.5*h2(i*1.7+k));float fw=1.-smoothstep(.25,.9,max(fwidth(r.y)*17.,fwidth(r.x+r.z)*20.));b=mix(b,b*.74,g*fw*(1.-smoothstep(.15,.45,abs(r.y-.1))));b+=vec3(1.,.62,.26)*uNight*1.6*step(.6,h2(i+k))*g*max(fw,.25);}
 b=mix(b,b*.5+vec3(1.,.6,.28)*uNight*.55,smoothstep(.1,0.,r.y));
 vec3 g=vec3(.13,.128,.125)*(uAmbT+uSunC*max(uSun.y,0.)*.45+vec3(1.,.62,.32)*uNight*.5);g=mix(g,vec3(.7,.74,.8)*(uAmbT+uSunC*max(uSun.y,0.)*.4),uWinter*.55);
 return mix(g,mix(b,up,smoothstep(h-e,h+e,r.y+(ro>.2?.0:.02*step(.5,f)))),smoothstep(-.02-e,.02+e,r.y));}
float gly(int c,vec2 u){if(u.x<0.||u.y<0.||u.x>=1.||u.y>=1.)return 0.;int i=int(u.x*3.),j=int((1.-u.y)*5.);return float((FN[c]>>(14-j*3-i))&1);}
#ifndef LITE
// \u0441\u043F\u0438\u0446\u044B \u043B\u0435\u0433\u043A\u043E\u0441\u043F\u043B\u0430\u0432\u043D\u043E\u0433\u043E \u0434\u0438\u0441\u043A\u0430 \u0438 \u0434\u044B\u0440\u043A\u0438 \u0448\u0442\u0430\u043C\u043F\u043E\u0432\u0430\u043D\u043D\u043E\u0433\u043E: 1 \u2014 \u043C\u0435\u0442\u0430\u043B\u043B
float spk(vec2 u,float px){float hs=fract(vS*57.3),R=length(u),a=atan(u.x,u.y)-vT.x,n=hs<.3||hs>.62&&hs<.86?5.:hs<.48?10.:hs<.62?7.:14.,s=abs(fract(a*n*.159155)-.5)*6.2832/n*R,t;
 if(n>13.)t=1.-smoothstep(0.,px,s-.03*(1.2-.4*R));else if(n<6.)t=1.-smoothstep(.0,px,abs(s-.05-.1*R)-.042-.02*(1.-R));else t=1.-smoothstep(0.,px,s-(n<8.?.075:.045)*(1.25-.55*R));
 t=max(t,1.-smoothstep(.21,.21+px,R));float k=abs(fract(a*.795775)-.5)*1.25664;return t*smoothstep(.016,.016+px,length(vec2(R*cos(k)-.125,R*sin(k))));}
float stl(vec2 u,float px){float R=length(u),a=atan(u.x,u.y)-vT.x,k=abs(fract(a*1.9099)-.5)*.5236;return smoothstep(.055,.055+px,length(vec2(R*cos(k)-.7,(R*sin(k))*.6)));}
// \u0441\u0430\u043B\u043E\u043D \u0437\u0430 \u0441\u0442\u0435\u043A\u043B\u043E\u043C: \u043B\u0443\u0447 \u0438\u0449\u0435\u0442 \u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F, \u0441\u0438\u0434\u0435\u043D\u044C\u044F, \u0440\u0443\u043B\u044C; \u0447\u0442\u043E \u043D\u0430\u0441\u043A\u0432\u043E\u0437\u044C \u2014 \u0443\u043B\u0438\u0446\u0430 \u0437\u0430 \u0434\u0430\u043B\u044C\u043D\u0438\u043C \u0441\u0442\u0435\u043A\u043B\u043E\u043C
vec3 cabin(vec3 o,vec3 d,float sz,float R,float ty,bool drv,vec3 amb){
 vec3 dk=vec3(.05,.047,.045)*amb;float t=1e3;vec3 c=dk;float bl=R-.55;
 vec3 iv=1./(d+vec3(1e-5));float X=(R>1.9?.95:.72),tx=(sign(d.x)*X-o.x)*iv.x,zf=sz+1.5,zr=ty>.7?sz-.45:ty>.3?-2.4:sz-1.75,tz=((d.z>0.?zf:zr)-o.z)*iv.z,tr=(R-.06-o.y)*iv.y,tb=((d.y>0.?R-.06:bl-.35)-o.y)*iv.y,te=min(min(tx,tz),tb);
 vec3 e=o+d*te;if(te<tb-1e-3&&e.y>bl+.02&&!(ty>.7&&d.z<0.&&tz<tx))c=street(d,.05)*.62;else if(d.y>0.)c=vec3(.2,.195,.18)*amb;t=te;
 float dx=abs(o.x);
 for(int i=0;i<3;i++){float z=i==0?sz-.14:sz-.14-float(i)*.95;if(i>0&&ty>.7||i==2&&ty<.3)break;float q=(z-o.z)*iv.z;if(q<.02||q>t)continue;vec3 p=o+d*q;float x=abs(abs(p.x)-.36),top=R-.47+.02*float(i),e=max(p.y-top+.16,0.)/.16;bool s=x<.245*sqrt(max(1.-e*e*.8,0.))&&e<1.||pow(x/.125,4.)+pow(abs(p.y-top-.085)/.075,4.)<1.||abs(x-.045)<.008&&p.y>top-.02&&p.y<top+.03;if(i==1&&ty<.3)s=s||p.y<top-.03-.5*p.x*p.x*p.x*p.x&&abs(p.x)<.64;if(s){t=q;c=mix(vec3(.05,.05,.055),vec3(.17,.13,.09),step(.72,fract(vS*47.)))*amb*(d.z<0.?1.:.65);}}
 {float q=(sz+.5-o.z)*iv.z;if(q>.02&&q<t){vec3 p=o+d*q;float r=length((p.xy-vec2(.36,bl+.03))*vec2(1.,1.12));if(abs(r-.175)<.016||r<.05||p.y<bl-.03){t=q;c=vec3(.03)*amb;}}}
 for(int i=0;i<2;i++){if(!drv||i==1&&fract(vS*83.)>.4)break;float x=i==0?.36:-.36;vec3 q=o-vec3(x,R-.27,sz+.04),s=vec3(1.,.8,.95);vec3 a=q*s,b=d*s;float A=dot(b,b),B=dot(a,b),C=dot(a,a)-.0112,D=B*B-A*C;if(D>0.){float k=(-B-sqrt(D))/A;if(k>0.&&k<t){t=k;vec3 h=q+d*k;c=(h.y>.045||h.z<-.03?mix(vec3(.03,.02,.015),vec3(.2,.12,.05),fract(vS*19.+float(i)*.37)):vec3(.5,.33,.25))*amb*(.7+.3*h.y*8.);}}
  q=o-vec3(x,R-.66,sz-.0);s=vec3(1.,.78,1.7);a=q*s;b=d*s;A=dot(b,b);B=dot(a,b);C=dot(a,a)-.056;D=B*B-A*C;if(D>0.){float k=(-B-sqrt(D))/A;if(k>0.&&k<t){t=k;vec3 u=fract(vS*vec3(7.1,13.7,29.3)+float(i)*.4);c=(.06+.3*u*u)*amb;}}}
 return c;}
// \u0441\u0430\u043B\u043E\u043D \u0430\u0432\u0442\u043E\u0431\u0443\u0441\u0430 \u0438 \u0442\u0440\u0430\u043C\u0432\u0430\u044F: \u0440\u044F\u0434\u044B \u0441\u0438\u0434\u0435\u043D\u0438\u0439, \u043F\u043E\u0440\u0443\u0447\u043D\u0438, \u043F\u0430\u0441\u0441\u0430\u0436\u0438\u0440\u044B, \u043B\u0430\u043C\u043F\u044B \u043F\u043E\u0434 \u043F\u043E\u0442\u043E\u043B\u043A\u043E\u043C. \u0427\u0435\u043B\u043E\u0432\u0435\u043A \u2014 \u0441\u0438\u043B\u0443\u044D\u0442, \u043F\u043E\u0432\u0451\u0440\u043D\u0443\u0442\u044B\u0439 \u043A \u0437\u0440\u0438\u0442\u0435\u043B\u044E
void human(vec3 o,vec3 d,vec3 a,float h,vec3 amb,inout float t,inout vec3 c){vec2 e=a.xz-o.xz;float D=dot(d.xz,d.xz),q=dot(e,d.xz)/D;if(q<.03||q>t)return;float x=(e.x*d.z-e.y*d.x)/sqrt(D),y=o.y+d.y*q-a.y;vec3 u=fract(h*vec3(7.1,13.7,29.3));
 if(length(vec2(x,y-.02)*vec2(1.15,.88))<.112){t=q;c=(y>.05+.03*u.x?vec3(.05,.035,.025)+.12*u.z*u.z:vec3(.42,.27,.19)*(.8+.25*y/.1))*amb;}
 else if(y<-.12&&y>-1.2&&abs(x)<.225-.13*smoothstep(-.3,-.13,y)){t=q;vec3 k=.04+.27*u*u;c=mix(vec3(dot(k,vec3(.33))),k,.45)*amb*(1.-.5*smoothstep(.1,.23,abs(x)));}}
vec3 salon(vec3 o,vec3 d,float R,float dz,float lt,vec3 am,float wd){
 vec3 amb=am*.6+vec3(1.,.93,.8)*lt*.95,iv=1./(d+vec3(1e-5)),c;float tx=(sign(d.x)*wd-o.x)*iv.x,ty=((d.y>0.?R-.14:.95)-o.y)*iv.y,tz=((d.z>0.?dz+.7:-dz-.5)-o.z)*iv.z,t=min(max(tx,.01),min(ty,tz));vec3 e=o+d*t;
 if(t==ty)c=d.y>0.?mix(vec3(.42)*amb,vec3(1.,.95,.84)*lt*5.,smoothstep(.12,.08,abs(abs(e.x)-.55))*step(.12,fract(e.z*.7))):vec3(.09,.09,.1)*amb;
 else{float w=smoothstep(1.3,1.33,e.y)*smoothstep(2.48,2.45,e.y);if(t==tx)w*=step(.09,fract(e.z/1.49+.1));c=mix(vec3(.4,.4,.38)*amb,street(d,.05)*.6,w);}
 vec3 sc=vec3(.028,.075,.17)*amb;
 for(int i=0;i<2;i++){float q=((i==0?-1.:1.)*sign(d.x)*(i==0?wd-.08:.44)-o.x)*iv.x;if(q<.01||q>t)continue;vec3 p=o+d*q;float z=abs(fract(p.z/.92+.5)-.5)*.92;if(p.y<1.62&&(z<.06||p.y<1.3)&&abs(p.z)<dz-.3){t=q;c=p.y>1.575?vec3(.5,.3,.03)*amb:sc*(p.y<1.3?.6:1.);}}
 float s=sign(d.z),k=floor(o.z/.92+(s>0.?0.:1.));human(o,d,vec3(.7,1.98,dz+.15),fract(vS*71.),amb,t,c);
 for(int i=0;i<7;i++,k+=s){float z=k*.92,q=(z-o.z)*iv.z;if((z-o.z)*s>d.z*s*t+.3||(z-o.z)*s>6.)break;if(abs(z)>dz-.3)continue;
  if(q>.02&&q<t){vec3 p=o+d*q;float x=abs(p.x);if(abs(x-.8)<.36&&p.y<1.62){t=q;c=p.y>1.575?vec3(.5,.3,.03)*amb:sc;}else if(abs(x-.42)<.017){t=q;c=vec3(.7,.42,.04)*amb;}}
  for(int j=0;j<2;j++){float g=j==0?1.:-1.,h=h1(k*3.7+g*1.3+vS*91.);if(h>.42)human(o,d,vec3(g*(h>.7?.62:.93),1.96,z+.2),h,amb,t,c);}
  float m=h1(k*5.1+vS*37.);if(m>.74)human(o,d,vec3((m-.87)*2.4,2.34,z+.4),m,amb,t,c);}
 return c;}
#else
// \u0432\u0445\u043E\u0434: \u0441\u0430\u043B\u043E\u043D\u044B \u0442\u0451\u043C\u043D\u044B\u0435, \u043F\u043E\u043B\u043D\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 (upg \u0432 main.js)
#define cabin(a,b,c,d,e,f,g) (vec3(.04)*(g))
#define salon(a,b,c,d,e,f,g) (vec3(.05)*(f)+vec3(1.,.9,.72)*(e)*.3)
#endif
#endif
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=uCam-vP;float dist=length(V);V/=dist;float w=vK.w,nv=max(dot(N,V),0.),fr=pow(1.-nv,5.),fl=vA.z;bool leg=fl>.5&&fl<1.5;int fb=leg?8:max(int(fl+.5)-2,0);bool snowy=fl>17.5;
 float S=dot(N,uSun)>0.?shadow(vP,N):0.;vec3 L=lamps(vP,N),r=reflect(-V,N),c=vK.rgb,q;L*=.85/(1.+.25*dot(L,vec3(.33)));float sn=0.;
#ifdef LITE
 vec3 sr=street(r,.21);
#define street(a,b) sr
#endif
 // \u0433\u0440\u044F\u0437\u044C \u0441\u043D\u0438\u0437\u0443, \u0437\u0438\u043C\u043E\u0439 \u0441\u0432\u0435\u0442\u043B\u0430\u044F \u043E\u0442 \u0440\u0435\u0430\u0433\u0435\u043D\u0442\u043E\u0432; \u0441\u043D\u0435\u0433 \u0438 \u0438\u043D\u0435\u0439 \u0441\u0432\u0435\u0440\u0445\u0443
 float hs=fract(vS*57.3),nz=dist<60.?n2(vL.zy*vec2(3.,7.)+vS*50.)*.6+n2(vL.zx*9.+vS*20.)*.4:.5,dt=smoothstep(.8,.12,vL.y+nz*.35-.1)*(.08+.42*hs*hs*hs+.35*uWinter+.22*uWet);vec3 dc=mix(vec3(.13,.11,.09),vec3(.36,.36,.37),uWinter);
 if(uWinter>0.&&w<.6&&w!=.3){float k=snowy?1.:.32*hs;sn=uWinter*k*smoothstep(.45,.8,N.y+(nz-.5)*.7)*step(.5,vL.y);}
 float sun=pow(max(dot(r,uSun),0.),700.)*S;
 if(w<.2||abs(w-.451)<.002){ // \u043A\u0440\u0430\u0441\u043A\u0430: \u0441\u043B\u043E\u0439 \u0446\u0432\u0435\u0442\u0430 \u0441 \u043C\u0435\u0442\u0430\u043B\u043B\u0438\u0447\u0435\u0441\u043A\u0438\u043C \u043E\u0442\u043B\u0438\u0432\u043E\u043C \u0438 \u043B\u0430\u043A \u0441\u0432\u0435\u0440\u0445\u0443
  if(w<.2){int i=int(vS*8.2)%8;c*=vS>.965?vec3(.86,.52,.02):PC[i+(fract(vS*131.)>.55?8:0)];}
  float met=w<.2&&vS<=.965?.55:.12;c*=mix(1.,.2,smoothstep(-.35,-.8,N.y));c=mix(c,dc,dt);met*=1.-dt;
  float ao=mix(1.,mix(.42,1.,smoothstep(.12,.85,vL.y)),1.-max(N.y,0.));q=litS(c,N,ao,S,L)*(1.-met*.45)+c*met*(street(normalize(r+N*.7),.35)*1.25+uSunC*S*pow(max(dot(r,uSun),0.),24.)*.9);
  float gl=(1.-dt*.9)*(1.-sn);vec3 rn=r;if(uWet>.05&&dist<14.){vec2 u=vL.xz*70.;rn=normalize(r+vec3(n2(u)-.5,0.,n2(u+9.)-.5)*.35*uWet);}
  q=mix(q,street(rn,.012),(.075+.925*fr)*gl)+uSunC*sun*14.*gl;
  if(sn>0.)q=mix(q,litS(vec3(.8,.84,.9),N,1.,S,L),smoothstep(.15,.6,sn));
 }else if(abs(w-.3)<.01){ // \u0441\u0442\u0435\u043A\u043B\u043E
  float R=vK.g*3.;vec3 am=uAmbT*.8+uAmbB*.4+L*.3+uSunC*S*.3;if(vK.b>.7&&vK.b<.9){bool bt=vK.b>.8;vec3 d=-V;d=vec3(d.x*vA.x-d.z*vA.y,d.y,d.x*vA.y+d.z*vA.x);float lt=fl>.5?max(smoothstep(.12,.35,uNight),.35*uWinter):0.;q=dist<(uFast>.5?25.:75.)?salon(vL-vec3(0,bt?vK.g*4.:0.,0),d,bt?2.95:R,vK.r*(bt?40.:8.),lt,am,max(1.14,abs(vL.x)-.1)):vec3(.05)*am+vec3(1.,.9,.72)*lt*.3;q*=.85;}else if(R>.1){vec3 d=-V,o=vL;d=vec3(d.x*vA.x-d.z*vA.y,d.y,d.x*vA.y+d.z*vA.x);
   q=dist<(uFast>.5?16.:45.)?cabin(o,d,vK.r*6.-3.,R*vA.w,vK.b,(fb&8)!=0&&fl>1.5||leg,am):vec3(.035)*am;float z=vK.r*6.-3.;q*=vK.b<.3&&vL.z<z-.25&&hs>.45?.3:.82;}else q=vec3(.03)*am;
  float F=.085+.915*fr;q=mix(q,street(r,.008),F)+uSunC*sun*18.;if(snowy)q=mix(q,litS(vec3(.72,.77,.84),N,1.,S,L),uWinter*smoothstep(.25,.6,nz*.5+.35*N.y+.1));q=mix(q,litS(dc,N,1.,S,L),dt*.35);
 }else if(abs(w-.64)<.005){q=c*street(r,.03)*1.15+uSunC*sun*9.;q=mix(q,litS(dc,N,1.,S,L),dt*.6);}
 else if(abs(w-.52)<.004){c=mix(vec3(.022),dc*.6,min(.6,dt*.45+.1*hs));q=litS(c,N,1.,S,L)+street(r,.4)*.03;}
 else if(abs(w-.53)<.0045){ // \u0434\u0438\u0441\u043A: \u0441\u043F\u0438\u0446\u044B \u0432 \u0433\u043B\u0443\u0431\u0438\u043D\u0435 \u043E\u0431\u043E\u0434\u0430, \u0437\u0430 \u043D\u0438\u043C\u0438 \u0442\u043E\u0440\u043C\u043E\u0437; \u0440\u0438\u0441\u0443\u043D\u043E\u043A \u0443 \u043A\u0430\u0436\u0434\u043E\u0439 \u043C\u0430\u0448\u0438\u043D\u044B \u0441\u0432\u043E\u0439, .533 \u2014 \u0448\u0442\u0430\u043C\u043F\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441 \u043A\u043E\u043B\u043F\u0430\u043A\u043E\u043C
  vec2 u=vK.xy*2.-1.;float R=length(u),px=fwidth(R)+.012,m,sd_=0.;bool st=w>.5315;vec3 mc=st?vec3(.3,.305,.31):mix(vec3(.48,.49,.51),vec3(.05),step(.62,hs)*step(hs,.86)*.9),bk=vec3(.012);
#ifndef LITE
  if(dist<26.){vec3 d=-V;d=vec3(d.x*vA.x-d.z*vA.y,d.y,d.x*vA.y+d.z*vA.x);vec2 of=clamp(d.zy/max(abs(d.x),.12),-3.,3.),b=u+of*.34;float rb=length(b),z=1.-smoothstep(16.,26.,dist);
   m=st?stl(u,px):spk(u,px);sd_=st?0.:max(spk(u+of*.09,px)-m,0.);bk=rb<.64&&rb>.2?vec3(.2,.19,.185)*(.75+.25*sin(rb*90.)):vec3(.012);float ca=abs(atan(b.y,b.x+.0001)-(vL.z>0.?2.5:.6));if(ca<.42&&rb>.34&&rb<.74)bk=hs<.07?vec3(.3,.01,.008):vec3(.075);bk*=.55*z;
  }else
#endif
  m=.52*step(.2,R)+step(R,.2);
  m=max(m,smoothstep(.87-px,.87,R))*(1.-smoothstep(.985-px,.985,R));mc=mix(mc,dc,dt*.6);
  vec3 Nr=normalize(N+(vec3(vA.y,0.,vA.x)*u.x+vec3(0,1,0)*u.y)*(R>.86?-.6:.35));vec3 bc=mix(bk,mc*.3,sd_);q=mix(litS(bc,N,.55,S,L),litS(mc*.55,Nr,.85,S,L)+mc*street(reflect(-V,Nr),.2)*.6,m);}
#ifndef LITE
 else if(abs(w-.56)<.002){ // \u043D\u043E\u043C\u0435\u0440: \u0431\u0443\u043A\u0432\u0430, \u0442\u0440\u0438 \u0446\u0438\u0444\u0440\u044B, \u0434\u0432\u0435 \u0431\u0443\u043A\u0432\u044B \u0438 \u0440\u0435\u0433\u0438\u043E\u043D
  vec2 u=vK.xy;c=vec3(.72,.73,.72);if(dist<22.){vec2 b=min(u,1.-u)*vec2(4.6,1.);float k=step(min(b.x,b.y),.05);if(abs(u.x-.755)<.006)k=1.;float t=0.;if(u.x<.75){float x=(u.x-.045)/.115;int i=int(x);if(i<6&&x>0.){float h=h1(vS*977.+float(i)*3.1);int g=i==0||i>3?10+int(h*11.99):int(h*9.99);bool bg=i>0&&i<4;t=gly(g,vec2(fract(x)*1.3-.12,(u.y-.18)/(bg?.66:.5)));}}
   else{float x=(u.x-.785)/.095;int i=int(x);if(i<2&&x>0.)t=gly(i==0?(hs<.5?7:9):8,vec2(fract(x)*1.3-.12,(u.y-.42)/.42));if(u.y>.14&&u.y<.3&&u.x>.8&&u.x<.95)t=max(t,.4);}
   k=max(k,t);c=mix(c,vec3(.02),k*smoothstep(22.,12.,dist));}c=mix(c,dc,dt*.7);q=litS(c,N,1.,S,L)+c*uNight*((fb&8)!=0?.35:0.);}
 else if(abs(w-.55)<.004){ // \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u043D\u044B\u0439 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u044C: \u043D\u043E\u043C\u0435\u0440 \u0438 \u0431\u0435\u0433\u0443\u0449\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u0442\u043E\u0447\u043A\u0430\u043C\u0438
  vec2 u=vK.xy*vec2(64.,16.),f=fract(u)-.5,g=(floor(u)+.5)/vec2(64.,16.);float n=floor(hs*89.)+1.,a=0.;for(int i=0;i<2;i++){int dg=i==0?int(n/10.):int(mod(n,10.));if(i==0&&dg==0)continue;a=max(a,gly(dg,vec2((g.x-.06-float(i)*.13)/.105,(g.y-.12)/.76)));}
  if(g.x>.38&&g.x<.96){float x=(g.x-.38)/.047;int i=int(x);a=max(a,gly(10+int(h1(float(i)+hs*77.)*11.),vec2(fract(x)*1.25-.1,(g.y-.28)/.46))*step(.12,h1(float(i)*3.+hs*31.)));}
  float dot_=dist<16.?smoothstep(.46,.3,length(f)):.55;q=vec3(.012)+vec3(1.,.5,.06)*a*dot_*mix(2.2,4.,uNight)*(fl>.5?1.:0.);q=mix(q,street(r,.02),.03+.7*fr);}
 else if(abs(w-.58)<.002){ // \u0440\u0435\u0448\u0451\u0442\u043A\u0430: \u043B\u0430\u043C\u0435\u043B\u0438, \u0441\u043E\u0442\u044B \u0438\u043B\u0438 \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u043F\u0440\u0443\u0442\u044C\u044F
  vec2 u=vK.xy;float b=vK.z,k;vec2 f=fwidth(u)*vec2(1.,8.)+.001;if(b<.2){vec2 g=fract(u*vec2(22.,5.));k=.35*step(.25,g.x)*step(.3,g.y);k=.3-k;}else if(b<.4){float x=abs(fract(u.x*26.)-.5);k=smoothstep(.2,.12,x)*(.3+.45*u.y);}else{float y=fract(u.y*(b<.6?4.:6.));k=smoothstep(.66,.74,y)*smoothstep(1.,.93,y)*(b<.6?.35:.6);}
  k=mix(k,.3,clamp(fwidth(u.x*20.)*1.4-.3,0.,1.));float ed=step(min(min(u.x,1.-u.x)*7.,min(u.y,1.-u.y)),.09);k=max(k,b>.65?ed:0.);c=mix(vec3(.01),b>.45||b>.2&&b<.4?vec3(.5):vec3(.06),k);q=litS(c*.5,N,1.,S,L)+c*street(r,.12)*.8;q=mix(q,litS(dc,N,1.,S,L),dt*.4);}
#else
 else if(abs(w-.56)<.002||abs(w-.55)<.004||abs(w-.58)<.002){c=abs(w-.56)<.002?vec3(.6):vec3(.03);q=litS(mix(c,dc,dt*.6),N,1.,S,L);} // \u0432\u043C\u0435\u0441\u0442\u043E \u0446\u0432\u0435\u0442\u0430 \u0442\u0443\u0442 \u043A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u044B \u0440\u0438\u0441\u0443\u043D\u043A\u0430
#endif
 else if(abs(w-.59)<.002){vec2 g=floor(vK.xy*vec2(26.,2.));q=litS(mod(g.x+g.y,2.)<.5?vec3(.02):c.z>.5?c:vec3(.8,.5,.03),N,1.,S,L);q=mix(q,street(r,.05),.05+.9*fr);}
 else if(abs(w-.93)<.004){ // \u0444\u0430\u0440\u0430: \u043E\u0442\u0440\u0430\u0436\u0430\u0442\u0435\u043B\u044C \u0437\u0430 \u0441\u0442\u0435\u043A\u043B\u043E\u043C
  vec2 u=vK.xy;float b=vK.z;bool on=(fb&8)!=0,nt=uNight>.2||uSun.y<.16;vec3 em=vec3(0);vec3 hc=mix(vec3(1.,.8,.55),vec3(.86,.93,1.),step(.45,hs));float k;
  if(b>.85){float R=length(u-.5)*2.;k=smoothstep(1.,.9,R)*(.22+.5*smoothstep(.2,.95,R)*(.75+.25*sin(u.x*70.))+.5*smoothstep(.28,.2,R)*smoothstep(.08,.16,R)+.25*smoothstep(.1,.5,u.y-.4*u.x));if(on&&(nt||uWinter+uWet>.4)&&b>.95)em=hc*mix(2.,16.,uNight)*smoothstep(1.,.2,R);if(R>.9)k=b<.95?.03:1.2;}
  else{ // \u0442\u0451\u043C\u043D\u044B\u0439 \u043A\u043E\u0440\u043F\u0443\u0441, \u043B\u0438\u043D\u0437\u0430 \u0431\u043B\u0438\u0436\u043D\u0435\u0433\u043E, \u0447\u0430\u0448\u0430 \u0434\u0430\u043B\u044C\u043D\u0435\u0433\u043E, \u043F\u043E\u043B\u043E\u0441\u043A\u0430 \u0445\u043E\u0434\u043E\u0432\u044B\u0445 \u043E\u0433\u043D\u0435\u0439: \u0441\u043D\u0438\u0437\u0443 \u0438\u043B\u0438 \u0441\u0432\u0435\u0440\u0445\u0443 \u0441 \u0437\u0430\u0433\u0438\u0431\u043E\u043C
   vec2 a=vec2((u.x-.63)*3.6,u.y-.5),e=vec2((u.x-.33)*3.6,u.y-.52);float R=length(a),Q=length(e),D=min(min(u.x*3.6,(1.-u.x)*3.6),min(u.y,1.-u.y));k=.035+.1*smoothstep(.12,.03,D);
   k=mix(k,.8+.35*a.y,smoothstep(.36,.34,R)*smoothstep(.27,.29,R));k=mix(k,.12+.5*smoothstep(.1,-.25,a.y+a.x*.4),smoothstep(.27,.25,R));k=mix(k,.35+.75*smoothstep(.05,.3,Q)*(.6+.4*sin(atan(e.y,e.x)*12.)),smoothstep(.3,.28,Q));
   bool hi=b>.31;float drl=hi?max(smoothstep(.05,.03,abs(u.y-.85))*step(.08,u.x),smoothstep(.05,.03,abs(u.x*3.6-3.35))*step(.2,u.y)*step(u.y,.88)):smoothstep(.055,.03,abs(u.y-.13))*step(.06,u.x)*step(u.x,.95);k=mix(k,.75,drl*.8);
   if(on)em=vec3(1.,.97,.92)*drl*mix(2.6,3.4,uNight)+(nt?hc*mix(3.,17.,uNight)*(smoothstep(.3,.05,R)+.35*smoothstep(.3,.05,Q)):hc*.5*smoothstep(.3,.1,R)*uWet);}
  if(uNight>.25&&on&&(b<.85||b>.95))em+=hc*(b<.85?.07:.8);q=litS(vec3(.16)*k,N,1.,S,L)+vec3(.8)*k*k*street(normalize(r+vec3(u.x-.5,u.y-.5,0.)*.7),.1)*.8;q=mix(q,street(r,.01),.05+.95*fr)+uSunC*sun*12.+em;
  if(on&&b<.85&&u.x>.84){int t=vL.x>0.?2:4;if((fb&t)!=0&&fract(uTime*1.45+vS)<.5)q=vec3(1.,.42,.03)*mix(4.,7.,uNight);}q=mix(q,litS(dc,N,1.,S,L),dt*.35);}
 else if(abs(w-.96)<.004){ // \u0437\u0430\u0434\u043D\u0438\u0439 \u0444\u043E\u043D\u0430\u0440\u044C: \u0433\u0430\u0431\u0430\u0440\u0438\u0442, \u0441\u0442\u043E\u043F, \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u043D\u0438\u043A, \u0437\u0430\u0434\u043D\u0438\u0439 \u0445\u043E\u0434
  vec2 u=vK.z>.5?vK.yx:vK.xy;float b=vK.z;bool on=(fb&8)!=0,br=on&&(fb&1)!=0,nt=uNight>.12||uSun.y<.2||uWinter+uWet>.5;float D=min(min(u.x,1.-u.x)*(b<.2?2.6:1.),min(u.y,1.-u.y)*(b<.2?1.:1.6)),rb=.8+.2*sin(u.x*90.)*step(dist,18.),am=step(.44,u.y)*step(u.y,.6)*step(.1,D+.02)*step(b<.2?.3:.0,u.x),wt=step(.14,u.y)*step(u.y,.32)*step(u.x,b<.2?.34:.62)*step(.1,D);
  float gd=smoothstep(.05,.09,D)*smoothstep(.2,.15,D);c=am>.5?vec3(.33,.12,.05):wt>.5?vec3(.36,.35,.35):mix(vec3(.16,.004,.004),vec3(.34,.01,.008),gd);q=litS(c*rb,N,1.,S,L);vec3 em=vec3(0);if(am>.5){int t=vL.x>0.?2:4;if(on&&(fb&t)!=0&&fract(uTime*1.45+vS)<.5)em=vec3(1.,.4,.02)*mix(4.,7.,uNight);}else if(wt<.5)em=vec3(1.,.03,.018)*((on&&nt?mix(.8,1.5,uNight)*(.35+1.5*gd):0.)+(br?mix(4.,7.5,uNight)*(.5+.7*gd):0.));
  q=mix(q+em,street(r,.02),.04+.8*fr)+uSunC*sun*8.;q=mix(q,litS(dc,N,1.,S,L),dt*.4);}
 else if(w>.6){float e=uNight>.3?7.:.9;if(abs(w-.8)<.03){float t=fract(uTime*1.7+(c.b>c.r?.5:0.));e=vS>.5&&fract(t*4.)<.6&&t<.5?mix(5.,14.,uNight):.3;}else if(w<.75)e=mix(.9,5.,uNight);if(fl<.5||snowy)e=.5;q=c*e;}
 else{c=mix(c,dc,dt*.6);if(sn>0.)c=mix(c,vec3(.8,.84,.9),sn);q=litS(c,N,1.,S,L)+street(r,.35)*(.02+.12*fr);}
 O=vec4(fog(q,vP),1);
#endif
}`;

/** вершинный шейдер теней и пятен света машин */
export const carLightsVertex = `
in vec3 position;in vec4 iA,iB,iC;uniform mat4 uVP;uniform vec3 uO;uniform float uFx;out vec2 vU;flat out vec4 vC;flat out float vM;out vec3 vP;
// iA \u2014 \u043C\u0435\u0441\u0442\u043E \u0438 \u043F\u043E\u0432\u043E\u0440\u043E\u0442, iB \u2014 [\u043F\u043E\u043B\u0443\u0448\u0438\u0440\u0438\u043D\u0430, \u043F\u0435\u0440\u0451\u0434, \u0437\u0430\u0434, \u0432\u044B\u0441\u043E\u0442\u0430 \u0444\u0430\u0440], iC \u2014 [\u043E\u0433\u043D\u0438, \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C, \u043D\u043E\u043C\u0435\u0440, \u043A\u0440\u044B\u0448\u0430]
void main(){int id=int(position.z);vec2 u=position.xy;vU=u;vC=vec4(0);vM=0.;float c=cos(iA.w),s=sin(iA.w);vec3 F=vec3(s,0.,c),X=vec3(c,0.,-s),B=iA.xyz+uO,p=B;int f=max(int(iC.x+.5)-2,0);bool on=(f&8)!=0,rear=false;gl_Position=vec4(0,0,-2,1);
 float d=distance(B,uCam),nt=uNight;vec3 hc=mix(vec3(1.,.74,.45),vec3(.8,.9,1.),step(.45,fract(iC.z*57.3)));vec2 to=normalize(uCam.xz-B.xz+1e-4);
 if(iC.w>.5){ // \u0438\u0441\u043A\u0440\u044B \u043D\u0430 \u043F\u0440\u043E\u0432\u043E\u0434\u0435: \u0432\u0441\u043F\u044B\u0448\u043A\u0430 \u0438 \u043A\u0430\u043F\u043B\u0438
  if(id>11||d>320.)return;float T=iC.y,fl=.4+.6*fract(sin(floor(uTime*38.)*7.7+iC.z)*437.);vec3 v=normalize(uCam-B),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);float z=1.3*fl*(1.-T*.6);p=B;
  if(id>0){float a=float(id)*2.4+iC.z*9.,q=fract(sin(float(id)*12.9+iC.z*78.)*437.);p+=vec3(cos(a),.6,sin(a))*T*(.5+q)*1.3;p.y-=4.4*T*T;z=.06*(1.2-T);}
  p+=(rt*u.x+up*u.y)*z;vC=vec4(id>0?vec3(12.,6.8,2.4):vec3(3.4,4.6,6.6)*mix(.7,1.3,nt),0.);vM=4.;vP=p;gl_Position=uVP*vec4(p,1);return;}
 if(id==0){if(d>160.)return;p=B+X*u.x*(iB.x+.42)+F*((iB.y+iB.z)*.5+u.y*((iB.y-iB.z)*.5+.42));p.y+=.018;vC=vec4(0,0,0,.72*smoothstep(160.,90.,d));vM=1.;}
 else if(!on)return;
 else if(id==1){if(nt<.05||d>260.||iB.y<.1)return;float l=(u.y+1.)*.5;p=B+F*(iB.y+.3+l*17.)+X*u.x*(1.3+l*4.2);p.y+=.05;vC=vec4(hc*nt*.24*(1.-.35*uWinter)*smoothstep(260.,150.,d)*clamp((uCam.y-p.y)*9./(d+4.),.18,1.),0.);vM=2.;}
 else if(id<6){ // \u043C\u043E\u043A\u0440\u044B\u0439 \u0430\u0441\u0444\u0430\u043B\u044C\u0442: \u043F\u043E\u043B\u043E\u0441\u0430 \u043E\u0442 \u0444\u043E\u043D\u0430\u0440\u044F \u043A \u0437\u0440\u0438\u0442\u0435\u043B\u044E
  float w=max(uWet,.12*nt);rear=id>3;if(rear?iB.z>-.1:iB.y<.1)return;if(uFx<.5||w<.03||d>200.)return;float sd=(id&1)==0?1.:-1.;vec3 a=B+F*(rear?iB.z:iB.y)+X*sd*iB.x*1.1;vec2 v=uCam.xz-a.xz;float D=length(v);v/=D;float H=uCam.y-a.y,q=D*iB.w/(H+iB.w);float fc=dot(v,F.xz)*(rear?-1.:1.);if(fc<.02||H<.3||H>60.)return;vec2 n=vec2(-v.y,v.x);float l=min(q*.5+1.2,6.);p=a+vec3(v.x,0.,v.y)*(q+u.y*l)+vec3(n.x,0.,n.y)*u.x*(.16+D*.0035);p.y=B.y+.035;
  bool br=(f&1)!=0;float day=max(nt,.25*uWet);vC=vec4((rear?vec3(1.,.04,.02)*(br?.8:.32):hc*1.05)*w*day*smoothstep(.02,.4,fc)*smoothstep(200.,90.,d),0.);vM=3.;}
 else if(id<10){rear=id>7;if(rear?iB.z>-.1:iB.y<.1)return;if(uFx<.5||d>900.)return;float sd=(id&1)==0?1.:-1.;vec3 a=B+F*(rear?iB.z+.1*step(-4.,iB.z):iB.y-.14*step(iB.y,4.))+X*sd*iB.x*(rear?1.16:1.13);a.y+=iB.w+(rear&&iB.y<2.8?.14:0.);vec3 v=uCam-a;float D=length(v);v/=D;float fc=dot(v,F)*(rear?-1.:1.);bool br=(f&1)!=0;float e=rear?(br?mix(.35,.9,nt):.28*nt):nt;if(fc<.05||e<.02)return;vec3 rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);float z=(rear?.32:.62)*(1.+D*.012);p=a+v*.25+(rt*u.x+up*u.y)*z;vC=vec4((rear?vec3(1.,.05,.03):hc)*e*smoothstep(.05,.8,fc)*(rear?.7:1.25),0.);vM=4.;}
 else{ // \u0434\u044B\u043C\u043E\u043A \u0437\u0438\u043C\u043E\u0439 \u0438 \u0431\u0440\u044B\u0437\u0433\u0438 \u0432 \u0434\u043E\u0436\u0434\u044C
  if(d>70.)return;float k=float(id-10),h=fract(iC.z*91.7+k*.377),v=iC.y;
  if(uWinter>.5){float T=fract(uTime*(.42+.1*h)+k/8.);p=B-X*iB.x*.55+F*iB.z;p.y+=.26;p+=-F*(.12+T*(1.5+v*.35))+vec3(sin(k*2.4+uTime*.7)*.3+.5,.75,cos(k*1.7)*.25)*T*T;float z=.07+T*.5;vec3 q=normalize(uCam-p),rt=normalize(cross(vec3(0,1,0),q)),up=cross(q,rt);p+=(rt*u.x+up*u.y)*z;vC=vec4((uAmbT*1.1+uAmbB*.5+uSunC*.12+vec3(1.,.62,.36)*nt*.22+((f&1)!=0?vec3(.5,.02,.01)*nt*(1.-T):vec3(0))),.3*(1.-T)*smoothstep(0.,.1,T)*smoothstep(70.,40.,d));}
  else{float w=uWet*smoothstep(2.,11.,v);if(w<.03)return;float T=fract(uTime*(1.5+.5*h)+k/8.),sd=(id&1)==0?1.:-1.;p=B+X*sd*(iB.x*.9+T*.5)+F*((id&2)==0?iB.z*.6:iB.y*.55)-F*T*(.8+v*.16);p.y+=.1+T*(1.-T)*1.7*w;float z=.12+T*(.35+v*.03);vec3 q=normalize(uCam-p),rt=normalize(cross(vec3(0,1,0),q)),up=cross(q,rt);p+=(rt*u.x+up*u.y)*z;vC=vec4(uAmbT*.9+uHor*.35+vec3(1.,.62,.36)*nt*.25,.3*w*(1.-T)*smoothstep(70.,40.,d));}
  vC.rgb*=vC.a;vM=5.;}
 vP=p;gl_Position=uVP*vec4(p,1);}`;

export const carLightsFragment = `in vec2 vU;flat in vec4 vC;flat in float vM;in vec3 vP;out vec4 O;
void main(){float a,r=length(vU);
 if(vM<1.5){vec2 q=max(abs(vU)-vec2(.45,.72),0.)/vec2(.55,.28);a=max(0.,1.-length(q));a*=a*(1.6-.6*a);}
 else if(vM<2.5){float l=(vU.y+1.)*.5,x=vU.x,b=smoothstep(.62,.0,abs(abs(x)-.3));a=b*smoothstep(0.,.22,l)*pow(max(0.,1.-l),1.6)*(1.-smoothstep(.75,1.,abs(x)));a*=.75+.25*n2(vP.xz*3.);}
 else if(vM<3.5){float n=.55+.9*n2(vec2(vP.x+vP.z,vP.x-vP.z)*vec2(1.3,5.));a=max(0.,1.-vU.x*vU.x);a*=a*pow(max(0.,1.-abs(vU.y)),1.3)*n;}
 else if(vM<4.5){// \u0438\u0441\u043A\u0440\u0430: \u0431\u0435\u043B\u0430\u044F \u0442\u043E\u0447\u043A\u0430, \u0440\u0432\u0430\u043D\u044B\u0435 \u043B\u0443\u0447\u0438 \u0438 \u0441\u043B\u0430\u0431\u044B\u0439 \u043E\u0440\u0435\u043E\u043B; \u043A\u0430\u0436\u0434\u044B\u0439 \u043C\u0438\u0433 \u0434\u0440\u0443\u0433\u0430\u044F
  float g=max(0.,1.-r),k=floor(uTime*38.);a=g*g*g*g*.22+pow(max(0.,1.-r*7.),2.)*3.;for(int i=0;i<5;i++){float w=fract(sin(k*3.1+float(i)*17.3)*437.)*6.283,l=.35+.65*fract(sin(k*5.7+float(i)*9.1)*291.);vec2 e=vec2(cos(w),sin(w));float t=dot(vU,e),h=abs(dot(vU,vec2(-e.y,e.x)));a+=step(0.,t)*max(0.,1.-t/l)*smoothstep(.035*(1.-t/l)+.012,0.,h)*1.3;}}
 else{a=smoothstep(1.,.15,r)*(.55+.45*n2(vU*2.4+vC.a*9.));}
 if(a<=.002)discard;float d=distance(vP,uCam),k=exp(-d*uFog*1.2);O=vC*a*k;}`;

export const carLightDimensions = [
  [0.68, 2.17, -2.19, 0.7],
  [0.72, 2.2, -2.21, 0.83],
  [0.66, 2, -1.96, 0.7],
  [0.8, 2.68, -2.79, 0.92],
  [0.8, 2.68, -2.79, 0.92],
  [0.68, 2.17, -2.19, 0.7],
  [0.62, 2.14, -2.18, 0.84],
  [0.72, 2.2, -2.21, 0.83],
  [0.68, 2.16, -2.34, 0.7],
  [0.6, 2.02, -2.02, 0.69],
  [0.68, 2.17, -2.19, 0.7],
  [0.66, 2, -1.96, 0.7],
  [0.8, 2.98, -3.35, 0.8],
  [0.8, 2.98, -3.35, 0.8],
  [0.9, 5.8, -5.83, 0.8],
  [0.9, 5.8, -5.83, 0.8],
  [0.85, 6.5, -0.05, 0.88],
  [0.9, 0.05, -6.5, 0.9],
];

Object.assign(carLightDimensions, {
  26: [0.72, 2.4, -2.42, 0.69],
  27: [0.8, 2.68, -2.79, 0.92],
  28: [0.72, 2.12, -2.14, 0.85],
  29: [0.74, 2.34, -2.34, 0.7],
  30: [0.6, 1.86, -1.85, 0.77],
});

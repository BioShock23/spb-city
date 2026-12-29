export const rainVertex = `in vec4 position;uniform mat4 uVP;uniform vec2 uRes;uniform vec3 uWind;uniform vec2 uWsh;uniform float uNr;out vec2 vA;void main(){vec3 B=vec3(21.,15.,21.);float r=fract(position.x*91.7);vec3 v=vec3(uWind.x*(.8+.4*r),-(8.2+3.*r),uWind.y*(.8+.4*r));vec3 q=mod(position.xyz*B+vec3(uWsh.x,-uTime*(8.2+3.*r),uWsh.y)*vec3(.8+.4*r,1.,.8+.4*r)-uCam,B)-B*.5;float d=length(q);
 float e=step(1.5,position.w),sd=mod(position.w,2.)*2.-1.;vec3 a=q+v*(e-.5)*.031;vec4 c=uVP*vec4(q+uCam,1),p=uVP*vec4(a+uCam,1),p2=uVP*vec4(a+v*.02+uCam,1);vec2 t=(p2.xy/p2.w-p.xy/p.w)*uRes;t=normalize(vec2(-t.y,t.x)+1e-5);float w=max(.0034*uRes.y/max(p.w,.1),.8);p.xy+=t*sd*w/uRes*p.w*2.;gl_Position=p.w>.2?p:vec4(2,2,2,1);
 vA=vec2(smoothstep(.5+uNr,1.6+uNr,d)*smoothstep(10.5,6.,d)*min(1.,.0034*uRes.y/max(p.w,.1)/.8)*(.45+.45*r),sd);if(q.y+uCam.y<max(.05,uWl)||cab(q.xz+uCam.xz)<.5)vA.x=0.;}`;

export const rainFragment =
  'in vec2 vA;uniform vec4 uWx;uniform float uPour;out vec4 O;void main(){float k=1.-vA.y*vA.y;O=vec4(uAmbT*1.25+uHor*.9+vec3(1.,.72,.45)*uNight*.3+vec3(.7,.8,1.)*uWx.y*2.,vA.x*k*uPour*(.3+.16*uNight));}';

export const rainSplashVertex =
  'in vec4 position;uniform mat4 uVP;uniform float uGy;out vec3 vU;void main(){float id=floor(position.w),r=h_(id),t=uTime*(2.2+r)+r*17.,cy=floor(t);vec2 c=position.xy;vec3 q;q.xz=mod(vec2(h_(id+cy*.37),h_(id*1.7+cy*.91))*26.-uCam.xz,26.)-13.;float d=length(q.xz);vU=vec3(c,fract(t));float s=(.05+.05*r)*(.6+.6*vU.z);vec3 R=normalize(vec3(-q.z,0.,q.x));q+=R*c.x*s;q.y=uGy-uCam.y+.012+(c.y*.5+.5)*s*1.5;gl_Position=uVP*vec4(q+uCam,1);if(d<.7||d>13.||cab(q.xz+uCam.xz)<.5)gl_Position=vec4(2,2,2,1);}'.replace(
    'void main',
    'float h_(float n){return fract(sin(n*12.9898)*43758.5453);}void main',
  );

export const rainSplashFragment =
  'in vec3 vU;uniform float uPour;out vec4 O;void main(){float t=vU.z,y=vU.y*.5+.5,x=vU.x;float R=.25+.7*t,h=.75*sin(min(1.,t*1.4)*3.14)*(1.-.2*t);float cr=smoothstep(.16,.02,abs(abs(x)-R*(.55+.5*y)))*step(y,h*.8);float dr=0.;for(int i=0;i<4;i++){float f=float(i),a=(f-1.5)*.55;vec2 p=vec2(a*(.4+t*1.1),h*(.9+.25*sin(f*2.3))*1.1-t*t*.35);dr=max(dr,smoothstep(.13,.04,length(vec2(x-p.x,y-p.y))));}O=vec4(uAmbT*1.3+uHor*.8+vec3(1.,.72,.45)*uNight*.25,max(cr*.55,dr)*(1.-t)*uPour*.75);}';

export const snowVertex = `in vec3 position;uniform mat4 uVP;uniform vec2 uRes;uniform vec3 uWind;uniform vec2 uWsh;uniform float uSnow,uGy,uNr;out vec3 vA;void main(){float r=fract(position.x*77.7),k=mix(1.,1.5,uSnow);vec3 B=vec3(r<.6?12.:mix(56.,34.,uSnow));vec3 q=position*B;q.y-=uTime*(1.05+.7*r)*k;q.xz+=uWsh*(.75+.5*r);float lo=step(.86,r)*uSnow;/* \u043F\u043E\u0437\u0451\u043C\u043A\u0430: \u0443 \u0437\u0435\u043C\u043B\u0438 \u043D\u0435\u0441\u0451\u0442 \u0431\u044B\u0441\u0442\u0440\u0435\u0435 */q.xz+=uWsh*lo*1.6;B=mix(B,vec3(26.),lo);q.x+=sin(uTime*(.7+r)+position.z*40.)*.55;q.z+=cos(uTime*(.6+r)+position.y*40.)*.55;q=mod(q-uCam,B)-B*.5;if(lo>.5){vec2 e=(q.xz+uCam.xz)*.31-uWsh*.5;float g=.5+.5*sin(e.x+2.*sin(e.y*.7))*sin(e.y*1.3+sin(e.x*.6)*1.7);q.y=uGy-uCam.y+.04+pow(position.y,3.)*(.35+1.1*g);r=mix(r,.0,step(g,.42));}vec4 p=uVP*vec4(q+uCam,1);if(dot(q,q)<uNr*1.8)p=vec4(2,2,2,1);gl_Position=p;float s=(.012+.018*fract(r*7.3))*mix(1.,1.65,uSnow)*mix(1.15,.62,lo)*uRes.y/max(p.w,.05);
 gl_PointSize=clamp(s,1.3,uRes.y*.045);float big=smoothstep(uRes.y*.012,uRes.y*.045,s);vA=vec3(clamp(2.-length(q)/(B.x*.25),0.,1.)*smoothstep(.25,.9,p.w)*min(1.,s/1.3)*(1.-.72*big)*min(1.,cab(q.xz+uCam.xz)),big,r*6.28+uTime*(r-.5)*2.);}`;

export const snowFragment =
  'in vec3 vA;uniform vec4 uWx;out vec4 O;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vA.z),s=sin(vA.z);q=mat2(c,s,-s,c)*q;q.y*=1.35;float a=atan(q.y,q.x),d=length(q)*(1.+.07*sin(a*3.)+.07*sin(a*7.+1.));O=vec4(uAmbT*1.25+uHor*.55+uSunC*.12+vec3(1.,.7,.4)*uNight*.3+vec3(.7,.8,1.)*uWx.y,smoothstep(.5,mix(.18,.02,vA.y),d)*vA.x*.92);}';

export const lensDropsFragment = `in vec2 vU;out vec4 O;uniform float uAs,uDk;
vec2 dl(vec2 u,float n,float t){vec2 q=u*vec2(uAs,1.)*n,id=floor(q),f=fract(q)-.5;float r=h2(id+n),k=t*(.05+.07*r)+r*9.,cy=floor(k),a=fract(k);vec2 c=vec2(h2(id+cy*1.7),h2(id+cy*2.3+5.))-.5;float e=step(1.-uDk*.42,h2(id+cy*3.1));vec2 v=f-c*.55;v.x*=1.+.25*sin(v.y*9.+r*20.);float R=(.07+.17*r*r)*(1.-a*a),g=atan(v.y,v.x),l=length(v)*(1.+.13*sin(g*2.+r*40.)+.08*sin(g*3.+r*90.))/R;/* \u043A \u043A\u0440\u0430\u044E \u043A\u0430\u043F\u043B\u044F \u0441\u0445\u043E\u0434\u0438\u0442 \u043D\u0430 \u043D\u0435\u0442, \u0431\u0435\u0437 \u043E\u0431\u043E\u0434\u043A\u0430 */return v/R*pow(max(1.-l*l,0.),.8)*(.75+.5*r)*e;}
void main(){float t=uTime;vec2 o=dl(vU,9.,t)+dl(vU+.37,17.,t*1.4)*.8+dl(vU+.71,31.,t*2.)*.6;
 vec2 q=vU*vec2(uAs*5.,1.);float c=floor(q.x),r=h2(vec2(c,3.)),k=t*(.07+.08*r)+r*7.,cy=floor(k),a=fract(k);a+=.035*sin(a*50.)*(1.-a);if(h2(vec2(c,cy))<uDk*.4){float x=(fract(q.x)-.5-(h2(vec2(cy,c))-.5)*.5-.06*sin(vU.y*21.+r*30.)-.03*sin(vU.y*53.))/5.,y=vU.y-(1.15-a*1.4);vec2 v=vec2(x,y);v.y*=y>0.?.55:1.;float R=.011+.007*r;float l=length(v)/R;o+=v/R*pow(max(1.-l*l,0.),.7)*1.2;if(y>0.&&y<.5){float n=vU.y*46.,m=fract(n)-.5;vec2 w=vec2(x,m/46.);float z=.0045*(1.-y*2.)*(.4+.6*h2(vec2(floor(n),c)));o+=w/max(z,1e-4)*smoothstep(z,z*.6,length(w))*.8;}}
 O=vec4(clamp(o*.42+.5,0.,1.),0,1);}`;

export const lightningVertex =
  'in vec4 position,aB;uniform mat4 uVP;uniform vec2 uRes;uniform vec4 uBolt;out vec2 vA;void main(){vec4 a=uVP*vec4(position.xyz,1),b=uVP*vec4(aB.xyz,1);vec2 t=(b.xy/max(b.w,.1)-a.xy/max(a.w,.1))*uRes;t=normalize(vec2(-t.y,t.x)+1e-5);float k=aB.w,w=max(uRes.y*2.4*k/max(a.w,1.),1.1);a.xy+=t*position.w*w/uRes*a.w*2.2;vA=vec2(position.w,k);gl_Position=a.w>1.?a:vec4(2,2,2,1);}';

export const lightningFragment =
  'in vec2 vA;uniform vec4 uBolt;out vec4 O;void main(){float k=1.-abs(vA.x);O=vec4(mix(vec3(.55,.6,1.),vec3(1.),k)*uBolt.w*(k*k*60.*vA.y+6.*k*vA.y),1.);}';

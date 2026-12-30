export const { sin, cos, abs, min, max, PI, sqrt } = Math;

export const DRIVER_EYE = [-0.36, 1.165, 0.32];

export const STEERING_WHEEL_MOUNT = [-0.36, 0.8, -0.075, 0.45];

export const INSTRUMENT_PANEL_MOUNT = [-0.36, 0.888, -0.425, 0.3];

export const GAUGE_LAYOUT = [
  [-0.118, 0, 0.066],
  [0.118, 0, 0.066],
  [0, 0.035, 0.027],
  [0, -0.036, 0.027],
];

export const REAR_MIRROR_POSITION = [0, 1.238, -0.21];

export const WIPER_PIVOTS = [
  [-0.3, 0.913, -0.7],
  [0.2, 0.913, -0.7],
];

export const WINDSHIELD_TILT = 0.875;

export const cabinVertex = `in vec3 position,normal,aT;in vec4 color;uniform mat4 uVR,uK[10];out vec3 vL,vR,vN;out vec4 vK;out vec2 vT;flat out vec3 vS;
void main(){mat4 m=uK[int(aT.x+.5)];vec4 q=m*vec4(position,1);vR=q.xyz;vN=mat3(m)*normal;vK=color;vT=aT.yz;mat3 I=transpose(mat3(uK[0]));vL=I*(q.xyz-uK[0][3].xyz);vS=I*uSun;gl_Position=uVR*q;}`;

/** освещение салона и его приборов */
export const cabinFragment = `in vec3 vL,vR,vN;in vec4 vK;in vec2 vT;flat in vec3 vS;out vec4 O;uniform mat4 uK[10];uniform sampler2D uAt;uniform vec4 uDl;uniform vec4 uRv[3];
#define ss smoothstep
// \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0441\u0432\u0435\u0442\u0430 \u0438\u0434\u0451\u0442 \u0438\u0437 \u0441\u0430\u043B\u043E\u043D\u0430 \u043D\u0430\u0440\u0443\u0436\u0443 \u043F\u043E \u043B\u0443\u0447\u0443: \u0441\u0442\u0451\u043A\u043B\u0430 \u043F\u0440\u043E\u043F\u0443\u0441\u043A\u0430\u044E\u0442, \u043A\u0440\u044B\u0448\u0430 \u0438 \u0441\u0442\u043E\u0439\u043A\u0438 \u043D\u0435\u0442
float win(vec3 p,vec3 d){d+=vec3(1e-4);float tr=d.y>0.?(1.33-p.y)/d.y:9.,ts=((d.x>0.?.7:-.7)-p.x)/d.x,f=p.z+.67-(p.y-.92)*1.2,fd=d.z-d.y*1.2,tf=fd<0.?-f/fd:9.,b=1.42-(p.y-.92)*.7-p.z,bd=d.z+d.y*.7,tb=bd>0.?b/bd:9.,t=min(min(tr,ts),min(tf,tb));vec3 q=p+d*t;
 if(t==tr)return 0.;float a=ss(.925,.965,q.y)*ss(1.33,1.29,q.y);if(t==ts)return a*ss(.05,.09,q.z+.67-(q.y-.92)*1.2)*(1.-ss(.36,.38,q.z)*ss(.46,.44,q.z))*ss(1.04,1.0,q.z);return a*ss(.65,.61,abs(q.x)+(q.y-.92)*.24);}
vec3 skyR(vec3 r){return mix((mix(uAmbB,uHr2,.4))*.55,sky(vec3(r.x,abs(r.y),r.z)),ss(-.02,.3,r.y));}
float bld(vec2 g){vec2 u=(g-uCtO.xy)/uCtO.z;if(max(abs(u.x-.5),abs(u.y-.5))>.49)return 0.;vec4 k=textureLod(uCt,u,0.)*64.;return k.r>max(4.5,k.g*.62)?max(k.g*1.5,k.r*1.35):0.;}
// \u0447\u0442\u043E \u0432\u0438\u0434\u043D\u043E \u0432 \u0437\u0435\u0440\u043A\u0430\u043B\u0435: \u043D\u0435\u0431\u043E, \u043B\u0438\u043D\u0438\u044F \u0434\u043E\u043C\u043E\u0432 \u0441 \u043A\u0430\u0440\u0442\u044B \u0433\u043E\u0440\u043E\u0434\u0430, \u0434\u043E\u0440\u043E\u0433\u0430 \u0438 \u043C\u0430\u0448\u0438\u043D\u044B \u0441\u0437\u0430\u0434\u0438
vec3 rear(vec3 p,vec3 r,float am){vec3 d=mat3(uK[0])*r,P=vR+uCam,c;float zt=uDl.w;
 if(am>.5){float t=(1.3-p.z)/max(r.z,.05);vec3 q=p+r*t;float w=ss(0.,.012,.6-(q.y-.93)*.3-abs(q.x))*ss(.95,.965,q.y)*ss(1.3,1.285,q.y);if(w<.01)return(mix(uAmbB,uAmbT,.3)*.05+uNight*vec3(.004,.006,.005))*(q.y>1.29?1.6:q.y<.95&&abs(q.x)<.55?.9:.5);}
 bool up=d.y>-.002;float T=up?1e4:(P.y-zt)/-d.y;vec3 day=uAmbT*.5+uSunC*max(uSun.y,0.)*.5;
 if(up)c=sky(d);else{c=vec3(.085,.085,.09)*mix(1.,.55,uWet)*(day+uNight*vec3(1.,.6,.3)*.5);c=mix(c,vec3(.6)*(day+.02),uWinter*.5);if(uWet>.05)c+=skyR(vec3(d.x,-d.y,d.z))*uWet*.35;}
 float s=9.,s0=5.,H=0.;vec2 sd=normalize(vec2(d.z,-d.x));bool hw=false;for(int i=0;i<17&&s<T;i++){H=bld(P.xz+d.xz*s);if(H>0.){hw=true;break;}s0=s;s*=1.27;}
 if(hw){for(int i=0;i<4;i++){float e=(s+s0)*.5,h=bld(P.xz+d.xz*e);if(h>0.){s=e;H=h;}else s0=e;}if(H>P.y+d.y*s&&s<T){vec2 g=P.xz+d.xz*s;float y=P.y+d.y*s,al=g.x*.8+g.y*.6,b=floor(al/34.);vec2 f=vec2(al/2.9,y/3.4);vec3 w=mix(vec3(.6,.45,.24),mix(vec3(.62,.58,.5),vec3(.42,.5,.42),h1(b*3.7)),h1(b*1.3));float k=ss(230.,60.,s),wn=step(.3,fract(f.x))*step(.72,1.-abs(fract(f.x)-.65)*.8)*step(.3,fract(f.y))*step(fract(f.y),.86)*k+(1.-k)*.35;c=w*mix(.8,1.12,h1(b*5.1+2.))*day*(.5+.3*ss(-1.,1.,dot(sd,uSun.xz)))*(y<4.2?.62:abs(y-4.6)<.4?1.25:1.)*(1.-.7*wn);c+=wn*uNight*vec3(1.,.65,.3)*mix(.2,step(.68,h2(floor(f))),k)*.7;if(y<4.)c+=uNight*vec3(1.,.7,.4)*.35;c=mix(c,skyR(vec3(d.x,.05,d.z)),1.-exp(-s*.0016));T=s;}}
 for(int i=0;i<3;i++){vec4 v=uRv[i];if(v.w<.5)continue;float t=(v.y-p.z)/max(r.z,.05);if(t<0.||t>T+4.)continue;vec3 q=p+r*t;float x=(q.x-v.x)/v.w,y=q.y/(v.w>1.1?2.2:1.);float b=ss(.98,.9,abs(x)+max(y-.95,0.)*.45)*step(.16,y)*ss(1.46,1.42,y);if(b>0.){float g_=fract(v.z*8.2);vec3 k=mix(vec3(g_*g_),.5+.5*cos(v.z*51.+vec3(0,2,4)),step(.6,fract(v.z*131.))*.6);c=mix(c,y>.95&&abs(x)<.74&&y<1.38?vec3(.03)+skyR(vec3(0,.4,0))*.18:k*k*.5*day,b);float l=ss(.16,.05,length(vec2(abs(x)-.68,(y-.66)*1.1)));c+=vec3(1.,.9,.7)*l*mix(.35,7.,uNight);if(uNight>.1)c+=vec3(1.,.85,.6)*uNight*.5*exp(-9.*length(vec2(abs(x)-.68,y-.66)));}}
 return c*.86;}
void main(){int m=int(vK.w+.5);vec3 N=normalize(vN),V=-normalize(vR),P=vR+uCam,c=vK.rgb;if(dot(N,V)<0.)N=-N;mat3 K=mat3(uK[0]);vec3 n=N*K,r=reflect(-V,N),rl=r*K;float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
 if(m==8||m==9){/* \u0447\u0443\u0442\u044C \u0432\u044B\u043F\u0443\u043A\u043B\u044B\u0435: \u043F\u043B\u043E\u0441\u043A\u043E\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043B\u043E \u0431\u044B \u043F\u043E\u043B\u043E\u0441\u043A\u0443 \u0432 \u0442\u0440\u0438 \u0433\u0440\u0430\u0434\u0443\u0441\u0430 */rl.xy+=(vT-.5)*(m==8?vec2(.3,.2):vec2(.3,.26));if(m==9)rl.y+=.03;O=vec4(rear(vL,normalize(rl),m==8?1.:0.),1);return;}
 bool ext=m==4||m==5||m==3&&vL.z<-.66||m==0&&abs(vL.x)>.74;float dn=max(dot(N,uSun),0.),S=0.;
 if(dn>0.){S=ext?1.:win(vL,vS);if(S>.01)S*=shadow(P,N);}
 vec3 am=mix(uAmbB,uAmbT,N.y*.5+.5),l=vec3(0),gl=vec3(0);
 if(uNight>.01){vec2 w=(P.xz-uLampO.xy)/uLampO.z;if(max(abs(w.x-.5),abs(w.y-.5))<.5){l=texture(uLamp,w).rgb;float x=max(l.r,max(l.g,l.b));l*=vec3(3.2,2.8,2.3)*(x*x*3./((x*x+.1)*(1.+x*1.5)))*(N.y*.4+.6);}l+=vec3(1.,.62,.3)*.05;l*=uNight;}
 if(ext){float k=1.;if(m==4){float w=uWet*.25;if(w>.02){vec2 u=vL.xz*90.;N=normalize(N+vec3(n2(u)-.5,0.,n2(u+7.)-.5)*w);r=reflect(-V,N);}k=ss(-.3,.4,r.y);}
  vec3 q=c*(am+uSunC*dn*S+l*.55);float F=m==4?.045+.6*fr:m==3?.75:.03+.3*fr;q=mix(q,skyR(r)*(m==3?vec3(.85):vec3(1)),F)+l*F*.4+uSunC*S*(m==5?.0:pow(max(dot(r,uSun),0.),m==3?90.:500.)*(m==3?1.5:9.));O=vec4(q,1);return;}
 // \u0432\u043D\u0443\u0442\u0440\u0438: \u0441\u0432\u0435\u0442\u043B\u0435\u0435 \u0443 \u043E\u043A\u043E\u043D, \u0442\u0435\u043C\u043D\u0435\u0435 \u0432 \u043D\u043E\u0433\u0430\u0445
 float hi=ss(.5,1.02,vL.y),oc=mix(.16,.62,hi)*(n.y*.3+.7);if(vL.z<-.3&&n.y>.3)oc*=1.3;if(m==2)oc=.5;am=mix(am,vec3(dot(am,vec3(.3,.5,.2)))*vec3(1.05,1.,.92),.45);
 if(uDl.x>.01){vec3 a=vec3(-.36,.87,-.33)-vL;float d=dot(a,a);gl=vec3(.32,.85,.62)*uDl.x*.0045/(.012+d)*(.4+.6*max(dot(normalize(a),n),0.));}
 float sp=.03,ro=0.;
 if(m==0){float g=n2(vL.xz*420.+vL.y*380.);c*=.82+.36*g;sp=.035;}
 else if(m==1){float g=n2(vT*vec2(260.,260.));c*=.85+.3*g;float a=abs(fract(vT.x*7.)-.5);if(vK.r+vK.g>.0&&vT.y<2.)c*=mix(.45,1.,ss(.0,.07,a));sp=.05;}
 else if(m==2){float g=n2(vL.xz*260.+vL.y*200.);c*=.93+.14*g*ss(1.2,.3,length(vR));sp=0.;}
 vec3 e=vec3(0);if(m==6){vec4 t=texture(uAt,vT);c=t.rgb*t.rgb;e=c*vec3(.5,1.,.74)*uDl.x*t.a*1.7;sp=.02;}
 else if(m==7){e=c*(.12+uDl.x*1.6);}else if(m==10){int b=int(vK.r*8.+.5),f=int(uDl.y+.5);bool on=(f&b)!=0;c=b==4||b==8?vec3(.5,.02,.01):vec3(.03,.4,.08);e=on?c*3.:c*.03;c*=.3;}
 vec3 q=c*(am*oc+uSunC*dn*S+l*(.12+.3*hi)+gl)+e;
 float F=m==3?.6:sp+(sp>0.?.35:0.)*fr;if(F>(uFast>.5?.075:.012)){float w=win(vL,rl);q=mix(q,skyR(r)*(m==3?.9:.75)*w+am*.05*(1.-w)+l*.15*w+gl*1.5,F);if(m!=6)q+=uSunC*S*pow(max(dot(r,uSun),0.),m==3?120.:18.)*(m==3?2.5:m==1?.12:.06);}
 O=vec4(q,1);}`;

export const windshieldVertex =
  'in vec3 position;in vec2 aB;uniform mat4 uVR,uK0;out vec2 vG;out vec3 vR;void main(){vec4 q=uK0*vec4(position,1);vR=q.xyz;vG=aB;gl_Position=uVR*q;}';

export const windshieldFragment = `in vec2 vG;in vec3 vR;out vec4 O;uniform vec4 uW;uniform vec2 uWp[2];uniform float uRt,uRs;
float ag(vec2 p){float b=1e3;for(int i=0;i<2;i++){vec2 d=p-uWp[i];float r=length(d),a=atan(d.y,d.x);if(r<.075||r>.445||a<.06||a>2.02)continue;/* \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0441\u0435\u043A\u0443\u043D\u0434 \u043D\u0430\u0437\u0430\u0434 \u0437\u0434\u0435\u0441\u044C \u043F\u0440\u043E\u0448\u043B\u0430 \u0449\u0451\u0442\u043A\u0430 */float T=uW.y,x=.5-sin(asin(clamp(1.-2.*(a-.02)/1.95,-1.,1.))/3.),t1=x*T*.5,t2=T-x*T*.5,t=mod(uW.x,T);float q=min(mod(t-t1+T,T),mod(t-t2+T,T));b=min(b,q);}return b;}
void main(){vec2 p=vG;float a=uW.x<0.?9.:ag(p),al=0.;vec3 V=normalize(vR);vec3 c=vec3(0);float sl=clamp(uRs*.03,0.,1.);
 for(int k=0;k<2;k++){float z=k==0?26.:62.;vec2 g=p*z;g.y-=float(k)*3.7+uRt*(k==0?.0:.0);vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+float(k)*31.),h_=h2(i+9.7);float per=2.5+h*6.,ph=fract(uRt/per+h_),n=floor(uRt/per+h_);vec2 o=vec2(h2(i+n*1.7),h2(i+n*2.3+5.))-.5;f-=o*.6;f.y-=(sl*.5)*ph;f*=vec2(1.,1.-.35*sl);float age=min(ph*per,a);float s=(k==0?.2:.26)*(.5+.7*h)*ss_(age)*step(h2(i+n),uW.z*(k==0?.42:.8));float d=length(f);if(d<s){vec2 e=f/s;float r=dot(e,e);vec3 R=normalize(vec3(V.x-e.x*.7,V.y+e.y*.9,V.z));vec3 q=mix(uAmbB*.35,sky(vec3(R.x,abs(R.y),R.z)),smoothstep(-.35,.45,e.y*-1.+.1));q+=uNight*vec3(1.,.62,.32)*.35*smoothstep(.5,0.,length(e-vec2(.2,.35)));float w=smoothstep(1.,.75,r)*(.35+.45*r);c=mix(c,q,w);al=max(al,w);}}
 if(uW.x>=0.&&a<.5){float w=.1*(1.-a*2.)*uW.z;c=mix(c,uAmbT,w);al=max(al,w);}
 if(al<.01)discard;O=vec4(c,al);}`.replace('ss_(age)', 'smoothstep(.02,.7,age)');

export const DASHBOARD_ATLAS: Record<string, number[]> = {
  speedometer: [0, 0, 256, 256],
  tachometer: [256, 0, 256, 256],
  fuelGauge: [512, 0, 128, 128],
  temperatureGauge: [640, 0, 128, 128],
  clock: [768, 0, 128, 128],
  voltmeter: [896, 0, 128, 128],
  radio: [0, 256, 384, 128],
  heaterPanel: [384, 256, 384, 128],
  stickyNote: [768, 128, 256, 192],
  switches: [512, 128, 256, 64],
  badge: [512, 192, 256, 64],
  airVent: [768, 320, 256, 96],
  gearKnob: [0, 384, 128, 128],
};

/** готовая картинка приборов */
export interface DashboardAtlas {
  data: Uint8Array;
  w: number;
  h: number;
}

/** рисует атлас приборов Жигулей на canvas */
export function* drawDashboardAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d', {
    willReadFrequently: true,
  })!;
  context.fillStyle = '#0b0b0c';
  context.fillRect(0, 0, 1024, 512);
  const fontFamily = '"Arial Narrow",Arial,sans-serif';
  const drawRegion = (region: string, draw: (width: number, height: number) => void) => {
    const [x, y, width, height] = DASHBOARD_ATLAS[region];
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    context.translate(x, y);
    draw(width, height);
    context.restore();
  };
  const drawText = (text: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center', style = '') => {
    context.fillStyle = color;
    context.font = style + ' ' + size + 'px ' + fontFamily;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(text, x, y);
  };
  const drawDial = (tickCount: number, majorEvery: number, labelFor: (tick: number) => number | string, labelSize: number, redFrom?: number) => {
    context.translate(128, 128);
    for (let i = 0; i <= tickCount; i++) {
      const angle = -2.25 + (4.5 * i) / tickCount;
      const isMajor = i % majorEvery == 0;
      const dirX = sin(angle);
      const dirY = -cos(angle);
      context.strokeStyle = redFrom && i >= redFrom ? '#ff4a2c' : '#f4f4ea';
      context.lineWidth = isMajor ? 5 : 2.4;
      context.beginPath();
      context.moveTo(dirX * 118, dirY * 118);
      context.lineTo(dirX * (isMajor ? 97 : 106), dirY * (isMajor ? 97 : 106));
      context.stroke();
      if (isMajor) {
        drawText(labelFor(i) as string, dirX * 77, dirY * 77, labelSize, redFrom && i >= redFrom ? '#ff6a4c' : '#f6f6ee', 'center', '700');
      }
    }
  };
  yield;
  drawRegion('speedometer', () => {
    drawDial(36, 4, (i: number) => i * 5, 25);
    drawText('км/ч', 0, 46, 20);
    context.fillStyle = '#e9e9e0';
    context.fillRect(-42, 62, 84, 22);
    drawText('052 703', 0, 74, 20, '#141414', 'center', '700');
  });
  yield;
  drawRegion('tachometer', () => {
    drawDial(32, 4, (i: number) => i / 4, 30, 26);
    drawText('об/мин', 0, 44, 17);
    drawText('x1000', 0, 64, 17);
  });
  const drawSmallGauge = (lowLabel: string, highLabel: string, kind: string) => (_size: number) => {
    context.translate(64, 70);
    context.lineWidth = 5;
    context.strokeStyle = '#f4f4ea';
    context.beginPath();
    context.arc(0, 0, 48, PI * 1.1, PI * 1.9);
    context.stroke();
    context.strokeStyle = '#ff4a2c';
    context.beginPath();
    if (kind == 't') {
      context.arc(0, 0, 48, PI * 1.75, PI * 1.9);
    } else {
      context.arc(0, 0, 48, PI * 1.1, PI * 1.2);
    }
    context.stroke();
    drawText(lowLabel, -40, 8, 18, '#fff', 'center', '700');
    drawText(highLabel, 40, 8, 18, '#fff', 'center', '700');
    drawText(kind == 't' ? '°C' : kind == 'v' ? 'V' : 'бенз.', 0, 34, kind == 'f' ? 16 : 20);
  };
  yield;
  drawRegion('fuelGauge', drawSmallGauge('0', '1', 'f'));
  drawRegion('temperatureGauge', drawSmallGauge('50', '115', 't'));
  drawRegion('voltmeter', drawSmallGauge('8', '16', 'v'));
  yield;
  drawRegion('clock', () => {
    context.translate(64, 64);
    for (let i = 0; i < 12; i++) {
      context.save();
      context.rotate((i * PI) / 6);
      context.fillStyle = '#fff';
      context.fillRect(-2.5, -56, 5, i % 3 ? 9 : 16);
      context.restore();
    }
    const now = new Date();
    const hours = (now.getHours() % 12) + now.getMinutes() / 60;
    for (const [angle, handLength, handWidth] of [
      [(hours / 12) * 2 * PI, 30, 6],
      [(now.getMinutes() / 60) * 2 * PI, 46, 4],
    ]) {
      context.save();
      context.rotate(angle);
      context.fillStyle = '#fff';
      context.fillRect(-handWidth / 2, -handLength, handWidth, handLength + 6);
      context.restore();
    }
  });
  yield;
  drawRegion('radio', (width: number, height: number) => {
    context.fillStyle = '#19191b';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#26302a';
    context.fillRect(70, 16, 244, 50);
    context.strokeStyle = '#cfe8d8';
    context.lineWidth = 2;
    for (let i = 0; i < 25; i++) {
      context.beginPath();
      context.moveTo(82 + i * 9.2, 60);
      context.lineTo(82 + i * 9.2, i % 4 ? 54 : 47);
      context.stroke();
    }
    ['64', '70', '76', '88', '100', '108'].forEach((frequency, i) => drawText(frequency, 88 + i * 42, 32, 17, '#e9fff2', 'center', '700'));
    context.fillStyle = '#ff5a30';
    context.fillRect(214, 18, 4, 46);
    for (let i = 0; i < 5; i++) {
      context.fillStyle = '#39393d';
      context.fillRect(74 + i * 48, 80, 42, 30);
      context.fillStyle = '#d6d6d0';
      context.fillRect(74 + i * 48, 80, 42, 3);
      drawText(['ДВ', 'СВ', 'УКВ', '1', '2'][i], 95 + i * 48, 98, 16, '#f0f0ea');
    }
    for (const x of [35, 349]) {
      context.fillStyle = '#8d8d90';
      context.beginPath();
      context.arc(x, 64, 27, 0, 7);
      context.fill();
      context.fillStyle = '#202022';
      context.beginPath();
      context.arc(x, 64, 21, 0, 7);
      context.fill();
      context.fillStyle = '#e8e8e4';
      context.fillRect(x - 1.5, 45, 3, 12);
    }
  });
  yield;
  drawRegion('heaterPanel', (width: number, height: number) => {
    context.fillStyle = '#161618';
    context.fillRect(0, 0, width, height);
    [
      ['#e8472c', '#4a86e8'],
      ['#ddd', '#666'],
      ['#ddd', '#666'],
    ].forEach((colors, row) => {
      const y = 26 + row * 38;
      const gradient = context.createLinearGradient(60, 0, 320, 0);
      gradient.addColorStop(0, colors[1]);
      gradient.addColorStop(1, colors[0]);
      context.fillStyle = '#050505';
      context.fillRect(54, y - 7, 272, 14);
      context.fillStyle = gradient;
      context.fillRect(60, y - 13, 260, 3);
      context.fillStyle = '#d8d8d4';
      context.fillRect(120 + row * 70, y - 13, 15, 26);
    });
    drawText('хол', 30, 26, 16);
    drawText('тепл', 352, 26, 16);
    drawText('стекло', 30, 64, 13);
    drawText('ноги', 352, 64, 14);
    drawText('0', 34, 102, 17);
    drawText('3', 350, 102, 17);
  });
  yield;
  drawRegion('stickyNote', (width: number, height: number) => {
    context.fillStyle = '#f3e06a';
    context.fillRect(0, 0, width, height);
    context.fillStyle = 'rgba(0,0,0,.06)';
    context.fillRect(0, 0, width, 30);
    const writeNote = (text: string, y: number, size = 27) => {
      context.fillStyle = '#23356e';
      context.font = 'italic 700 ' + size + 'px "Segoe Print","Comic Sans MS",cursive';
      context.textAlign = 'left';
      context.fillText(text, 18, y);
    };
    writeNote('Мосты!', 36, 33);
    writeNote('Дворц.  1:10', 78);
    writeNote('Троицк. 1:20', 114);
    writeNote('Литейн. 1:40', 150);
    writeNote('не опоздать', 182, 20);
  });
  yield;
  drawRegion('switches', (width: number, height: number) => {
    context.fillStyle = '#0e0e10';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 4; i++) {
      context.fillStyle = '#2b2b2f';
      context.fillRect(6 + i * 64, 6, 52, 52);
      context.fillStyle = '#3c3c42';
      context.fillRect(6 + i * 64, 6, 52, 18);
      context.strokeStyle = '#eee';
      context.lineWidth = 2.5;
      const x = 32 + i * 64;
      const y = 40;
      context.beginPath();
      if (i == 0) {
        context.arc(x - 4, y, 8, -1.57, 1.57);
        for (const offset of [-6, 0, 6]) {
          context.moveTo(x + 8, y + offset);
          context.lineTo(x + 17, y + offset);
        }
      } else if (i == 1) {
        context.moveTo(x - 13, y + 8);
        context.lineTo(x + 9, y - 9);
        context.moveTo(x + 14, y + 8);
        context.arc(x, y + 10, 15, -0.2, -2.9, 1 as unknown as boolean);
      } else if (i == 2) {
        for (const offset of [-9, 0, 9]) {
          context.moveTo(x + offset, y + 9);
          context.quadraticCurveTo(x + offset + 6, y + 3, x + offset, y);
          context.quadraticCurveTo(x + offset - 6, y - 4, x + offset, y - 9);
        }
      } else {
        context.moveTo(x, y - 11);
        context.lineTo(x + 13, y + 9);
        context.lineTo(x - 13, y + 9);
        context.closePath();
      }
      context.stroke();
    }
  });
  yield;
  drawRegion('badge', (width: number, height: number) => {
    context.fillStyle = '#1b1b1d';
    context.fillRect(0, 0, width, height);
    drawText('Жигули', width / 2, height / 2 + 2, 44, '#d9d9d4', 'center', 'italic 700');
  });
  yield;
  drawRegion('airVent', (width: number, height: number) => {
    context.fillStyle = '#060607';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 6; i++) {
      context.fillStyle = '#2f2f33';
      context.fillRect(6, 6 + i * 15, width - 12, 8);
      context.fillStyle = '#4a4a50';
      context.fillRect(6, 6 + i * 15, width - 12, 2);
    }
    context.fillStyle = '#55555a';
    context.fillRect(width / 2 - 9, 36, 18, 24);
  });
  yield;
  drawRegion('gearKnob', (width, height) => {
    context.translate(64, 64);
    context.fillStyle = '#17171a';
    context.beginPath();
    context.arc(0, 0, 62, 0, 7);
    context.fill();
    context.strokeStyle = '#ddd';
    context.lineWidth = 4;
    for (const [x, label] of [
      [-34, '1'],
      [0, '2'],
      [34, '3'],
    ] as [number, string][]) {
      context.beginPath();
      context.moveTo(x, -22);
      context.lineTo(x, 22);
      context.stroke();
      drawText(label, x - 9, -32, 17);
    }
    context.beginPath();
    context.moveTo(-34, 0);
    context.lineTo(34, 0);
    context.stroke();
    for (const [x, label] of [
      [-34, '4'],
      [0, '5'],
    ] as [number, string][]) {
      drawText(label, x + 10, 34, 17);
    }
  });
  yield;
  const pixels = context.getImageData(0, 0, 1024, 512).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!(i & 262143)) {
      yield;
    }
    const x = (i / 4) % 1024;
    const y = (i / 4 / 1024) | 0;
    const brightness = max(pixels[i], pixels[i + 1], pixels[i + 2]);
    pixels[i + 3] =
      x >= 768 && y >= 128 && y < 320
        ? 2
        : max(
            2,
            brightness *
              ((x >= 0 && y >= 384 && x < 128) || (y >= 320 && x >= 768) || (y >= 192 && y < 256 && x >= 512 && x < 768) ? 0.12 : 1),
          );
  }
  return {
    data: new Uint8Array(pixels.buffer),
    w: 1024,
    h: 512,
  };
}

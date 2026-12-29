/** лампочка гирлянды: цвет и мигание по её номеру, с TR качается вместе с деревом */
export const treeGarlandVertex = `in vec3 aP;in vec4 aL;uniform mat4 uVP;uniform vec2 uRes;uniform float uOn;out vec3 vC;
#ifdef TR
in vec4 iT;in vec2 iH;
#endif
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uOn<.02)return;vec3 p=aP;float ph=aL.y,k=floor(aL.x*255.+.5);
#ifdef TR
 float ca=cos(iT.w),sa=sin(iT.w);{float g=dot(iT.xz,vec2(.86,-.51)),e=dot(iT.xz,vec2(-.51,-.86)),h=p.y*.1,s=iH.y,l=iH.x*.1,w=.86+.3*fract(s*5.13);g=.3+.75*clamp(.62*sin(g*.052-uTime*.46+sin(e*.021+uTime*.11)*1.7)+.55*sin(g*.021-uTime*.173+e*.013+1.3)+.05,0.,1.);p.xz+=vec2(.82,-.48)*(g*.16+.07*sin(uTime*1.3+s*20.))*h*h;p*=vec3(l*w,l,l*w*(.92+.16*fract(s*9.7)));} /* \u0440\u043E\u0441\u0442, \u043F\u043E\u0432\u043E\u0440\u043E\u0442, \u043D\u0430\u043A\u043B\u043E\u043D \u0438 \u0432\u0435\u0442\u0435\u0440 \u2014 \u0442\u0435 \u0436\u0435, \u0447\u0442\u043E \u0432 TR_V */
 p=vec3(p.x*ca+p.z*sa,p.y,p.z*ca-p.x*sa);p.xz+=(vec2(fract(iH.y*71.3),fract(iH.y*37.9))-.5)*.09*p.y;p+=iT.xyz;ph=fract(ph+iT.w);k=fract(iT.w*3.7)<.62?0.:fract(iT.w*3.7)<.85?1.:2.;
#endif
 vec3 v=p-uCam;float d=length(v);if(d>9000.)return;vec3 c=k<.5?vec3(1.,.66,.32):k<1.5?vec3(.78,.88,1.):k<2.5?vec3(.1,.32,1.):k<3.5?vec3(1.,.06,.05):k<4.5?vec3(1.,.5,.08):k<5.5?vec3(.1,1.,.3):k<6.5?vec3(.1,.85,.95):vec3(1.,.25,.6);
 float m=floor(aL.z*255.+.5),t=uTime,b=m<.5?.92+.08*sin(t*2.+ph*40.):m<1.5?.3+.9*pow(.5+.5*cos((ph-t*.22)*6.283),4.):m<2.5?.35+.9*step(.55,fract(ph*7.+t*.5)):.25+1.1*smoothstep(.0,.25,fract(ph+t*.35))*smoothstep(1.,.35,fract(ph+t*.35));
 float R=.05+.11*aL.w,px=uRes.y*R/d*1.7,mn=max(uRes.y/900.,.8)*1.7;vec4 q=uVP*vec4(p,1);gl_Position=q;gl_Position.z-=.0003*min(1.,30./d);gl_PointSize=clamp(px,mn,26.);
 vC=c*b*uOn*5.*min(1.,pow(px/mn,.9))*exp(-d*uFog*.5);}`;

export const treeGarlandFragment =
  'in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);O=vec4(vC*(a*a*1.1+smoothstep(.45,.25,d)*.7),1);}';

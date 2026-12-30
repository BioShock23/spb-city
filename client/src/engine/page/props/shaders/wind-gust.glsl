// общий GLSL: порывы ветра и смежные функции листвы
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* та же фаза, что в wind.js: деревья, трава и флаги качаются вместе */
// цвет по породе sp, случайности s и коду b из атласа; lf — доля листвы
vec3 tcol(float sp,float s,float b,out float lf){lf=smoothstep(.3,.42,b);float l=clamp((b-.4)/.6,0.,1.),h=fract(s*7.31),g=fract(s*53.7);
 vec3 a=sp<.5?vec3(.066,.108,.022):sp<1.5?vec3(.058,.106,.026):sp<2.5?vec3(.098,.132,.034):sp<3.5?vec3(.068,.104,.036):sp<4.5?vec3(.022,.05,.028):sp<5.5?vec3(.05,.094,.03):sp<6.5?vec3(.036,.072,.02):sp<7.5?vec3(.036,.08,.022):vec3(.055,.11,.026);if(sp>5.5)h=.4;
 a*=mix(vec3(.82,.86,.95),vec3(1.22,1.12,.8),h);
 if(uAut>.01&&(sp<3.5||sp>4.5)){vec3 y=sp<.5?mix(vec3(.44,.225,.018),vec3(.36,.24,.025),h):sp<1.5?mix(vec3(.5,.1,.018),vec3(.52,.27,.02),smoothstep(.25,.75,h)):sp<2.5?vec3(.52,.36,.035):sp<3.5?mix(vec3(.36,.27,.03),vec3(.2,.2,.04),h):sp<6.5?vec3(.15,.14,.03):sp<7.5?mix(vec3(.34,.03,.018),vec3(.42,.12,.02),fract(s*31.)):a;y=mix(y,a*1.5,.75*step(.92,g));a=mix(a,y*(.8+.45*l),uAut);}
 vec3 k=sp>1.5&&sp<2.5?vec3(.42,.41,.38):sp>2.5&&sp<3.5?vec3(.12,.115,.095):vec3(.07,.055,.043);
 if(uWinter>.5){float w=smoothstep(.62,.78,b);k=sp>3.5&&sp<4.5?mix(vec3(.05,.04,.03),vec3(.024,.058,.032),lf):sp>1.5&&sp<2.5?vec3(.17,.13,.12):vec3(.095,.078,.068);lf=0.;return mix(mix(k*(.6+b),vec3(.6,.65,.75),(.25+.25*h)*smoothstep(.36,.5,b)),vec3(.78,.83,.92),w);}
 return mix(k*(.5+1.7*b),a*(.3+1.15*l),lf);}
/* fr: на низком солнце дальние кроны теряют просвет и теплеют вместе с городом */
vec3 tlit(vec3 c,float lf,vec3 N,vec3 V,vec3 P,vec3 Q,float ao){float lo=1.-smoothstep(.12,.45,uSun.y),fr=lo*lf*(1.-uAut)*smoothstep(110.,340.,distance(uCam,P));c*=mix(vec3(1.),vec3(.9,.68,.76),fr);float nl=dot(N,uSun),S=nl>0.||lf>.01?shadow(Q,mix(N,uSun,lf)):0.,v=max(dot(-V,uSun),0.);
 S=mix(S,mix(.28,.16,lo)+mix(.72,.84,lo)*S,lf);vec3 q=litS(c,N,mix(ao,.35+1.15*ao,lf),0.,lamps(P,N)),t=c*mix(vec3(1.15,1.32,.42),vec3(1.9,1.95,.7),lo)*(1.-.74*fr);
 return q+uSunC*S*(.45+.55*ao)*mix(c*max(nl,0.),c*max(nl*.8+.2,0.)*.9+t*(.2+.42*max(-nl,0.)+.95*pow(v,4.)),lf);}

import { metroFragment } from '../metro-shaders.ts';

export type CrowdShaders = ReturnType<typeof createCrowdShaders>;

/** добавляет к шейдерам прохожих свет метро: лампы станции вместо солнца и уличных фонарей */
export const createCrowdShaders = () => {
  const lampShaderChunk = metroFragment.slice(
    metroFragment.indexOf(' if(m==20||m==22'),
    metroFragment.indexOf(' if((m==6||m==23)&&uIn<.5)'),
  );
  const shaderHeader = 'precision highp float;precision highp int;precision highp sampler2D;uniform vec3 uCam;uniform float uTime,uClip;';
  const lightingHeader =
    `uniform vec3 uSun,uSunC,uAmbT,uAmbB;uniform float uNight,uWinter,uOut,uSh,uOne;float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}const vec3 W=vec3(1.,.86,.66);
#define lit lit_
vec3 mlit(vec3 c,vec3 N,vec3 vP){int m=abs(vP.x)>9.7-uSh&&uOut<2.?20:12;vec2 vT=vec2(0);vec3 L=vec3(0),Sp=L,V=normalize(uCam-vP),RV=reflect(-V,N),Q=vP,vL=vP;Q.x+=sign(Q.x)*uSh;float az=abs(vP.z),d=length(uCam-vP);` +
    lampShaderChunk +
    ` return c*L;}
#undef lit
vec3 lit(vec3 c,vec3 N,vec3 P,float ao,float s){return mlit(c,N,P)*(.35+.65*ao);}float sp_=0.;float shadow(vec3 P,vec3 N){return 1.;}vec3 lamps(vec3 P,vec3 N){return mlit(vec3(1),N,P);}vec3 litS(vec3 c,vec3 N,float ao,float S,vec3 L){return c*L*(.35+.65*ao);}vec3 env(vec3 v){return vec3(.30,.26,.20)*(.6+.4*v.y);}vec3 fog(vec3 c,vec3 P){return c;}
#define uSunC (uSunC*uOut)
#define uAmbT mix(vec3(.26,.22,.17),uAmbT,uOut)
#define uWinter 0.
`;
  return {
    vertex: (source: string) => shaderHeader + source,
    fragment: (source: string) => shaderHeader + lightingHeader + source,
  };
};

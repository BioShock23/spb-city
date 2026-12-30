import { prepareInstances, showInstances } from '../../world/instances.ts';
import { createPlaneShape, KIND, PROPELLER_DISC, SIZE } from './plane-model.ts';
import type { EngineMesh } from '../../engine/page/render/draw-batching.ts';
import type { DrawKit } from '../../world/instances.ts';
import type { PlanePlace } from '../round.ts';

/** место самолёта с креном и тангажом */
type DrawnPlane = PlanePlace & { bank: number; pitch: number };

/** Место, поворот по курсу, крен вправо и нос вверх: iA = место и курс, iB = размер, крен, тангаж. */
const STAND = `
mat3 stand(vec4 a,vec4 b){float s=sin(a.w),c=cos(a.w),r=sin(b.y),k=cos(b.y),p=sin(b.z),q=cos(b.z);
 return mat3(c,0,s,0,1,0,-s,0,c)*mat3(1,0,0,0,q,p,0,-p,q)*mat3(k,-r,0,r,k,0,0,0,1);}`;
const PLACE = 'gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);';

const VERTEX = `
in vec3 position,normal;in vec4 aLook,iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vL,vS;flat out vec3 vC;flat out float vK;${STAND}
void main(){vec3 p=position,n=normal;vK=aLook.w;vC=aLook.rgb;vS=normal;
 if(vK>${KIND.blade - 0.5}&&vK<${KIND.blade + 0.5}){float t=uTime*31.,s=sin(t),c=cos(t);mat2 m=mat2(c,s,-s,c);p.xy=m*p.xy;n.xy=m*n.xy;}
 mat3 m=stand(iA,iB);vL=p;vP=iA.xyz+m*p*iB.x;vN=m*n;${PLACE}}`;

const FRAGMENT = `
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
 O=vec4(fog(o,vP),1.);}`;

const DISC_VERTEX = `
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;${STAND}
void main(){vQ=position;vP=iA.xyz+stand(iA,iB)*vec3(position*${PROPELLER_DISC.radius},-${PROPELLER_DISC.at})*iB.x;${PLACE}}`;

const DISC_FRAGMENT = `
in vec3 vP;in vec2 vQ;out vec4 O;
void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),d=smoothstep(1.,.97,r)*(.13+.1*pow(.5+.5*cos(a*4.+uTime*9.),3.));if(d<.01)discard;
 vec3 c=mix(vec3(.03),vec3(.6,.38,.05),smoothstep(.85,.9,r));O=vec4(fog(c*(uSunC+uAmbT*2.)*.35,vP),d);}`;

const createBody = (kit: DrawKit) => {
  const { position, normal, look, index } = createPlaneShape();
  const geometry = new kit.Geometry();
  geometry.setAttribute('position', new kit.Attribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new kit.Attribute(new Float32Array(normal), 3));
  geometry.setAttribute('aLook', new kit.Attribute(new Float32Array(look), 4));
  geometry.setIndex(new kit.Attribute(new Uint16Array(index), 1));
  prepareInstances(geometry, 1, kit);
  return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { noShadow: true, refl: false });
};

const createDisc = (kit: DrawKit) => {
  const geometry = new kit.Geometry();
  geometry.setAttribute('position', new kit.Attribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  prepareInstances(geometry, 1, kit);
  return kit.add(geometry, DISC_VERTEX, DISC_FRAGMENT, {}, '', { transparent: true, depthWrite: false, noShadow: true, refl: false, renderOrder: 5 });
};

/** Рисует самолёт в месте { x, y, height, yaw, bank, pitch } или ничего, если места нет. */
export const createPlaneLayer = () => {
  let meshes: EngineMesh[] | null = null;
  return (kit: DrawKit, place: DrawnPlane | null) => {
    if (!meshes && !place) return;
    meshes ??= [createBody(kit), createDisc(kit)];
    const instances = place ? [[[place.x, place.height, -place.y, place.yaw], [SIZE, place.bank, place.pitch, 0]]] : [];
    for (const mesh of meshes) showInstances(mesh, instances);
  };
};

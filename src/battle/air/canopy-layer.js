import { prepareInstances, showInstances } from '../../world/instances.js';
import { CELLS, createCanopyShape, KIND } from './canopy-model.js';
import { paint } from './shape.js';

const LIMIT = 32;
/** Главный цвет, второй и цвет полосы. */
const COLORS = [
  ['#e8402a', '#f7f3e8', '#ffb21c'],
  ['#1769d2', '#f7f3e8', '#ff7a1a'],
  ['#ffc21a', '#22252b', '#e8402a'],
  ['#17a673', '#f3f0dc', '#0d3f63'],
  ['#8d3fd0', '#ffd23c', '#f7f3e8'],
  ['#ff7a1a', '#143a8c', '#f7f3e8'],
  ['#e2307e', '#26d0c8', '#f7f3e8'],
  ['#f4f1e6', '#e8402a', '#143a8c'],
].map((set) => set.map(paint));
const PATTERNS = 3;

const vec3 = (color) => `vec3(${color.map((value) => value.toFixed(4)).join()})`;
const is = (kind) => `(k>${(kind - 0.5).toFixed(1)}&&k<${(kind + 0.5).toFixed(1)})`;

/**
 * iA: место плеч и курс. iB: раскрытие, крен, номер расцветки, 1 для своего параплана, 2 для чужого, которому нужна простая фигурка, 3 для пустого после посадки.
 * Свой купол вынесен вперёд, чтобы его края попадали в кадр, и рисуется ближе всего: на высоте движок обрезает всё, что рядом с камерой.
 */
const VERTEX = `
in vec3 position,normal;in vec4 aLook,iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN;out vec2 vQ,vK;flat out vec3 vA,vB,vC;
const vec3 COLORS[${COLORS.length * 3}]=vec3[](${COLORS.flat().map(vec3).join()});
void main(){float k=aLook.x,w=aLook.w,o=iB.x,mine=step(.5,iB.w)*step(iB.w,1.5),e=1.-o;vec3 p=position,n=normal;
 float wave=sin(uTime*13.+p.x*2.3+p.z*3.1)*.5+sin(uTime*21.+p.x*4.7-p.z)*.3;
 p.x*=mix(1.,mix(.14,1.,o*o*(3.-2.*o)),w);p.z=mix(p.z,p.z*mix(.45,1.,o)+2.2*e*e,w);p.y*=mix(1.,mix(.5,1.,min(1.,o*1.7)),w);
 p+=vec3(.25,.3,.35)*wave*e*w;
 if(${is(KIND.cloth)}){float back=max(0.,abs(aLook.z)-.6);p.y+=back*back*.35*sin(uTime*9.+p.x*3.);}
 if(${is(KIND.pilot)}&&abs(iB.w-2.)>.5||${is(KIND.seat)}&&iB.w>2.5)p=vec3(0,-99,0);
 if(mine>.5){
  if(${is(KIND.seat)})p=vec3(0,-99,0);
  vec3 near=vec3(p.x*2.5,p.y-.12,p.z-.56),far=vec3(p.x*1.02,(p.y-.2)*.62,p.z*.9-5.1);p=mix(near,far,w);}
 float lean=iB.y*mix(.35,1.-.35*mine,w),r=sin(lean),q=cos(lean),s=sin(iA.w),c=cos(iA.w);
 mat3 m=mat3(c,0,s,0,1,0,-s,0,c)*mat3(q,-r,0,r,q,0,0,0,1);
 vP=iA.xyz+m*p;vN=m*n;
 if(${is(KIND.line)}||${is(KIND.strap)}){vec3 v=vP-uCam;float d=length(v),half_=${is(KIND.strap)}?.022:mix(clamp(d*.00042,.004,.03),clamp(d*.00055,.001,.01),mine);
  vec3 a=normalize(cross(normalize(vN),v/d));vP+=a*aLook.y*half_;vN=-v/d;}
 int id=int(iB.z+.5),set=(id%${COLORS.length})*3;vA=COLORS[set];vB=COLORS[set+1];vC=COLORS[set+2];
 vK=vec2(k,aLook.y);vQ=vec2(aLook.z,float((id/${COLORS.length})%${PATTERNS}));
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);
 if(mine>.5)gl_Position.z=(length(vP-uCam)*.0004-.99)*gl_Position.w;}`;

const FRAGMENT = `
in vec3 vP,vN;in vec2 vQ,vK;flat in vec3 vA,vB,vC;out vec4 O;
void main(){float k=vK.x;vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 c=vec3(.025,.028,.034),glow=vec3(0);
 if(${is(KIND.cloth)}){float cell=floor(vK.y),part=fract(vK.y),mid=abs(cell-${((CELLS - 1) / 2).toFixed(1)}),along=abs(vQ.x);
  if(vQ.y<.5)c=mid>7.5?vC:mid>4.5?vA:mid>2.5?vB:vA;
  else if(vQ.y<1.5)c=mod(cell,2.)<.5?vA:mid>5.5?vC:vB;
  else{float slope=along*3.+mid*.33;c=slope<2.2?vA:slope<3.1?vC:vB;}
  c*=1.-.3*smoothstep(.05+fwidth(vK.y),.02,min(part,1.-part));
  if(vQ.x<=0.&&along<.075)c=vec3(.012);
  glow=c*uSunC*max(dot(-N,uSun),0.)*.42+c*(uAmbT*.35+.012*uNight);
 }else if(${is(KIND.line)})c=mix(vA,vec3(.5),.55)*.55;
 else if(${is(KIND.pilot)})c=vK.y<.5?vA*.7:vK.y<1.5?vec3(.55,.33,.22):vec3(.03,.035,.05);
 O=vec4(fog(lit(c,N,vP,1.,1.)+glow,vP),1.);}`;

const createMesh = (kit) => {
  const { position, normal, look, index } = createCanopyShape();
  const geometry = new kit.Geometry();
  geometry.setAttribute('position', new kit.Attribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new kit.Attribute(new Float32Array(normal), 3));
  geometry.setAttribute('aLook', new kit.Attribute(new Float32Array(look), 4));
  geometry.setIndex(new kit.Attribute(new Uint16Array(index), 1));
  prepareInstances(geometry, LIMIT, kit);
  return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { noShadow: true, refl: false });
};

/** Рисует все парапланы одной сеткой. */
export const createCanopyLayer = () => {
  let mesh = null;
  return (kit, gliders) => {
    if (!mesh && !gliders.length) return;
    mesh ??= createMesh(kit);
    showInstances(mesh, gliders.slice(0, LIMIT).map(({ id, x, y, shoulders, heading, open, bank, mine, plain, flying }) => [[x, shoulders, -y, heading], [open, bank, id, !flying ? 3 : mine ? 1 : plain ? 2 : 0]]));
  };
};

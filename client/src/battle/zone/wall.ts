import { prepareInstances, showInstances } from '../../world/instances.ts';
import type { EngineMesh } from '../../engine/page/render/draw-batching.ts';
import type { Circle } from '../../net/protocol.ts';
import type { DrawKit } from '../../world/instances.ts';

const SIDES = 240;
const BOTTOM = -12;
const TOP = 130;

const VERTEX = `
in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;flat out vec3 vO;
void main(){vO=iA.xyz;vP=vec3(iA.x+position.x*iA.z,position.y,iA.y+position.z*iA.z);gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

const FRAGMENT = `
in vec3 vP;flat in vec3 vO;out vec4 O;
void main(){vec3 v=vP-uCam;float d=length(v);vec2 out_=normalize(vP.xz-vO.xy);
 float slant=1.-abs(dot(v/d,vec3(out_.x,0,out_.y))),near=smoothstep(140.,8.,d),h=max(vP.y,0.);
 float t=uTime*.16,soft=1.-smoothstep(120.,500.,d);
 float veil=n3(vec3(vP.xz*.085,h*.018-t))*.65+n3(vec3(vP.xz*.31+7.,h*.03-t*1.7))*.35*soft+.17*(1.-soft);
 float thread=pow(1.-abs(fract(n2(vP.xz*.07+t*.6)*2.5+h*.0015+t*.35)*2.-1.),7.)*(.35+.65*soft);
 float rise=pow(max(0.,1.-h/${TOP - 6}.),1.15),foot=exp(-h*.22);
 float body=mix(.36,.3,near)*(.45+.9*veil)+.16*slant*slant*slant;
 float a=(body+thread*mix(.16,.3,near))*rise+foot*.16*(.6+.8*veil);
 a*=smoothstep(.4,5.,d);if(a<.004)discard;
 float day=1.-uNight;vec3 c=mix(vec3(.05,.36,.95),vec3(.4,.7,1.),clamp(thread*.9+foot*.4+veil*.25,0.,1.))*(mix(.95,.5,near)+day*mix(.62,1.05,near));
 O=vec4(mix(fog(c,vP),c,.65),min(a,.62));}`;

const createMesh = (kit: DrawKit) => {
  const geometry = new kit.Geometry();
  const ring = Array.from({ length: SIDES }, (_, i) => [Math.cos((i / SIDES) * 2 * Math.PI), Math.sin((i / SIDES) * 2 * Math.PI)]);
  geometry.setAttribute('position', new kit.Attribute(new Float32Array(ring.flatMap(([x, z]) => [x, BOTTOM, z, x, TOP, z])), 3));
  geometry.setIndex(ring.flatMap((_, i) => {
    const [low, next] = [i * 2, ((i + 1) % SIDES) * 2];
    return [low, next, next + 1, low, next + 1, low + 1];
  }));
  prepareInstances(geometry, 1, kit);
  return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { transparent: true, depthWrite: false, noShadow: true, refl: false, renderOrder: 4 });
};

/** Стена вокруг круга { x, y, radius } или ничего. */
export const createWall = () => {
  let mesh: EngineMesh | null = null;
  return (kit: DrawKit, circle: Circle | null) => {
    if (!mesh && !circle) return;
    mesh ??= createMesh(kit);
    showInstances(mesh, circle ? [[[circle.x, -circle.y, circle.radius, 0], [0, 0, 0, 0]]] : []);
  };
};

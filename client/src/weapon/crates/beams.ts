import { prepareInstances, showInstances } from '../../world/instances.ts';
import type { EngineMesh } from '../../engine/page/render/draw-batching.ts';
import type { DrawKit } from '../../world/instances.ts';

interface LitSpot {
  x: number;
  y: number;
  height: number;
  color: number[];
}

export const YELLOW = [1, 0.66, 0.12];
export const GREEN = [0.12, 0.85, 0.36];
export const WHITE = [0.8, 0.9, 1];
export const ORANGE = [1, 0.34, 0.1];

/** position.z: 0 у столба, 1 у пятна на земле. Издалека то и другое толще, чтобы не терялось с высоты. */
const VERTEX = `
in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;flat out vec4 vS;flat out float vFar;
void main(){vec3 to=uCam-iA.xyz;float far=length(to);vec2 side=normalize(vec2(-to.z,to.x)+vec2(1e-4,0));
 vP=position.z>.5?iA.xyz+vec3(position.x,0,position.y)*max(1.1,far*.02)+vec3(0,.07,0):iA.xyz+vec3(side.x,0,side.y)*position.x*max(.3,far*.009)+vec3(0,position.y*(11.+far*.09),0);
 vQ=position.xy;vS=vec4(iB.rgb,position.z);vFar=far;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.0004;}`;

const FRAGMENT = `
in vec3 vP;in vec2 vQ;flat in vec4 vS;flat in float vFar;out vec4 O;
void main(){float pulse=.85+.15*sin(uTime*2.+vP.x);
 float glow=vS.w>.5?pow(max(0.,1.-length(vQ)),1.6)*.75:pow(max(0.,1.-abs(vQ.x)),1.5)*pow(1.-vQ.y,1.7)*.6;
 float a=min(.92,glow*pulse*mix(1.,2.6,smoothstep(35.,110.,vFar)))*smoothstep(3.,14.,vFar)*smoothstep(290.,220.,vFar);if(a<.004)discard;
 O=vec4(fog(vS.rgb*1.6,vP),a);}`;

const POLE = [[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]];
const SPOT = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];

/** Слабый столб света и пятно на земле: по ним находку видно с параплана. */
export const createBeams = (limit: number) => {
  let mesh: EngineMesh | null = null;

  const build = (kit: DrawKit) => {
    const geometry = new kit.Geometry();
    geometry.setAttribute('position', new kit.Attribute(new Float32Array([...POLE, ...SPOT].flat()), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    prepareInstances(geometry, limit, kit);
    return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { side: 2, transparent: true, depthWrite: false, renderOrder: 3, noShadow: true, refl: false });
  };

  return (kit: DrawKit, spots: LitSpot[]) => {
    if (!mesh && !spots.length) return;
    mesh ??= build(kit);
    showInstances(mesh, spots.slice(0, limit).map(({ x, y, height, color }) => [[x, height, -y, 0], [...color, 0]]));
  };
};

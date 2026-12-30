import { prepareInstances, showInstances } from '../../world/instances.ts';
import type { EngineMesh } from '../../engine/page/render/draw-batching.ts';
import type { DrawKit } from '../../world/instances.ts';

/** ящик или сумка на земле, size: доля полного размера */
interface Laid {
  x: number;
  y: number;
  height: number;
  yaw: number;
  size: number;
}

const VERTEX = `
in vec3 position,normal,color;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vC;
void main(){float s=sin(iA.w),c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*position*iB.x;vN=turn*normal;vC=color;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

const FRAGMENT = `
in vec3 vP,vN,vC;out vec4 O;
void main(){vec3 N=normalize(vN);float pulse=.5+.5*sin(uTime*3.);
 vec3 c=lit(vC,N,vP,1.,1.)+vC*(.05+.12*pulse);O=vec4(fog(c,vP),1.);}`;

/** Рисует одинаковые ящики одной сеткой: до limit штук сразу. Сетка собирается к первому ящику. */
export const createLayer = (createMesh: () => number[], limit: number) => {
  let layer: EngineMesh | null = null;

  const build = (kit: DrawKit) => {
    const mesh = createMesh();
    const geometry = new kit.Geometry();
    ['position', 'normal', 'color'].forEach((name, part) =>
      geometry.setAttribute(name, new kit.Attribute(Float32Array.from({ length: mesh.length / 3 }, (_, i) => mesh[Math.floor(i / 3) * 9 + part * 3 + (i % 3)]), 3)));
    prepareInstances(geometry, limit, kit);
    return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { side: 2, noShadow: true, refl: false });
  };

  return (kit: DrawKit, crates: Laid[]) => {
    if (!layer && !crates.length) return;
    layer ??= build(kit);
    showInstances(layer, crates.map(({ x, y, height, yaw, size }) => [[x, height, -y, yaw], [size, 0, 0, 0]]));
  };
};

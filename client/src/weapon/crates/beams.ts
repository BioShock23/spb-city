import crateBeamVertex from './shaders/crate-beam.vert.glsl';
import crateBeamFragment from './shaders/crate-beam.frag.glsl';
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
export const BLUE = [0.1, 0.45, 1];
export const WHITE = [0.8, 0.9, 1];
export const ORANGE = [1, 0.34, 0.1];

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
    return kit.add(geometry, crateBeamVertex, crateBeamFragment, {}, '', { side: 2, transparent: true, depthWrite: false, renderOrder: 3, noShadow: true, refl: false });
  };

  return (kit: DrawKit, spots: LitSpot[]) => {
    if (!mesh && !spots.length) return;
    mesh ??= build(kit);
    showInstances(mesh, spots.slice(0, limit).map(({ x, y, height, color }) => [[x, height, -y, 0], [...color, 0]]));
  };
};

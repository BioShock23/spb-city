import { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

export const TAU = Math.PI * 2;

/** провисающая между двумя точками линия */
export const sagLine = (from: number[], to: number[], sag: number, segments = 10) =>
  [...Array(segments + 1)].map((unused, i) => {
    const t = i / segments;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  });

/** собирает лампочки, провода и опоры в местных координатах вокруг заданной точки */
interface BulbLineOptions {
  bulbSpacing?: number;
  phase?: number;
  phasePerMeter?: number;
  mode?: number;
  w?: number;
}

/** цвет лампочек: один на всю нитку или по номеру метра */
type BulbColor = number | ((distance: number) => number);

export type GarlandBuilder = ReturnType<typeof createGarlandBuilder>;

export function createGarlandBuilder() {
  const positions: number[] = [];
  const attributes: number[] = [];
  const builder = new MeshBuilder();
  let originX = 0;
  let originY = 0;
  let originCos = 1;
  let originSin = 0;
  const setOrigin = (x: number, y: number, angle: number) => {
    originX = x;
    originY = y;
    originCos = Math.cos(angle);
    originSin = Math.sin(angle);
    builder.at(x, y, (angle * 180) / Math.PI);
  };
  const turnOrigin = (angle: number) => setOrigin(originX, originY, angle);
  const addBulb = (localX: number, height: number, localZ: number, color = 0, phase = 0, mode = 0, size = 0.5) => {
    positions.push(originX + localX * originCos + localZ * originSin, height, -originY - localX * originSin + localZ * originCos);
    attributes.push(color, (phase - Math.floor(phase)) * 255, mode, size * 255);
  };
  const addBulbLine = (path: number[][], color: BulbColor = 0, options: BulbLineOptions = {}) => {
    const spacing = options.bulbSpacing || 0.34;
    let walked = 0;
    let nextBulb = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const segmentLength = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      for (; nextBulb < walked + segmentLength;) {
        const t = (nextBulb - walked) / segmentLength;
        addBulb(
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t,
          from[2] + (to[2] - from[2]) * t,
          typeof color == 'function' ? color(nextBulb) : color,
          (options.phase || 0) + nextBulb * (options.phasePerMeter ?? 0.05),
          options.mode || 0,
          options.w ?? 0.4,
        );
        nextBulb += spacing;
      }
      walked += segmentLength;
    }
  };
  const addWire = (path: number[][], radius = 0.018) => {
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const dx = to[0] - from[0];
      const dz = to[2] - from[2];
      const flatLength = Math.hypot(dx, dz) || 1;
      const edges = [
        [0, 1, 0],
        [(-dz / flatLength) * 0.87, -0.5, (dx / flatLength) * 0.87],
        [(dz / flatLength) * 0.87, -0.5, (-dx / flatLength) * 0.87],
      ].map((offset) =>
        [from, to].map((point) =>
          builder.addVertex(
            point[0] + offset[0] * radius,
            point[1] + offset[1] * radius,
            point[2] + offset[2] * radius,
            ...(offset as Vec3),
            23,
            [40, 42, 46],
            0,
            0,
          ),
        ),
      );
      for (let k = 0; k < 3; k++) {
        const edge = edges[k];
        const nextEdge = edges[(k + 1) % 3];
        builder.addQuad(edge[0], nextEdge[0], nextEdge[1], edge[1]);
      }
    }
  };
  const addStar = (x: number, y: number, z: number, radius: number, rays: number, color?: BulbColor, options: BulbLineOptions = {}) => {
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * TAU + Math.PI / 2;
      const rayLength = i % 2 ? radius * 0.45 : radius;
      addBulbLine(
        [
          [x, y, z],
          [x, y + Math.sin(angle) * rayLength, z + Math.cos(angle) * rayLength],
        ],
        color,
        {
          bulbSpacing: radius * 0.11,
          phasePerMeter: 0.6 / radius,
          mode: 3,
          ...options,
        },
      );
    }
  };
  return { builder, positions, attributes, setOrigin, turnOrigin, addBulb, addBulbLine, addWire, addStar };
}

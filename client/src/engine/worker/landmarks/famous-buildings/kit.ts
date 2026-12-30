import { vectorLength } from '../../../shared/math/vector-length.ts';
import { DEG_PAGE_AND_WORKER, addFlatPolygon } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

export const spireGold = [255, 190, 70];

export const glassDark = [44, 50, 58];

export const ironBlack = [40, 44, 44];

export const alignToEdge = (builder: MeshBuilder, from: ArrayLike<number>, to: ArrayLike<number>, offset = 0) => {
  const edgeLength = vectorLength(to[0] - from[0], to[1] - from[1]);
  const direction = [(to[0] - from[0]) / edgeLength, (to[1] - from[1]) / edgeLength];
  builder.at(
    (from[0] + to[0]) / 2 + direction[1] * offset,
    (from[1] + to[1]) / 2 - direction[0] * offset,
    Math.atan2(direction[1], direction[0]) / DEG_PAGE_AND_WORKER,
  );
  return edgeLength;
};

const addDisc = (builder: MeshBuilder, x: number, y: number, z: number, radius: number, color: number[], material = 15, segments = 24) =>
  addFlatPolygon(
    builder,
    Array.from(
      {
        length: segments,
      },
      (unused, i) => [x + Math.cos((i / segments) * 6.2832) * radius, y + Math.sin((i / segments) * 6.2832) * radius],
    ),
    z,
    color,
    material,
  );

/** циферблат с делениями и стрелками */
export const addClockFace = (builder: MeshBuilder, x: number, y: number, z: number, radius: number) => {
  addDisc(builder, x, y, z, radius * 1.16, [74, 68, 58]);
  addDisc(builder, x, y, z + 0.05, radius, [240, 238, 228], 19);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    builder.bar(
      x + Math.cos(angle) * radius * 0.78,
      y + Math.sin(angle) * radius * 0.78,
      z + 0.1,
      x + Math.cos(angle) * radius * 0.94,
      y + Math.sin(angle) * radius * 0.94,
      z + 0.1,
      radius * 0.03,
      17,
      [30, 30, 32],
    );
  }
  builder
    .bar(x, y, z + 0.12, x + radius * 0.45, y + radius * 0.3, z + 0.12, radius * 0.045, 17, [30, 30, 32])
    .bar(x, y, z + 0.12, x - radius * 0.15, y + radius * 0.72, z + 0.12, radius * 0.035, 17, [30, 30, 32]);
};

export const darkGlass = [44, 50, 58];

/** триангулирует контур и кладёт плоскую крышу */
export const addFlatRoof = (builder: MeshBuilder, outline: number[][], y: number, material: number, color: number[]) => {
  builder.at(0, 0, 0);
  const remaining = outline.map((unused, i) => i);
  const vertices = outline.map(([x, z]) => builder.addVertex(x, y, -z, 0, 1, 0, material, color, x, z));
  const cross = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 400;
  for (; remaining.length > 2 && guard--;) {
    for (let i = 0; i < remaining.length; i++) {
      const count = remaining.length;
      const prev = remaining[(i + count - 1) % count];
      const current = remaining[i];
      const next = remaining[(i + 1) % count];
      if (!(
        cross(outline[prev], outline[current], outline[next]) <= 0 ||
        remaining.some(
          (other: number) =>
            other != prev &&
            other != current &&
            other != next &&
            cross(outline[prev], outline[current], outline[other]) >= 0 &&
            cross(outline[current], outline[next], outline[other]) >= 0 &&
            cross(outline[next], outline[prev], outline[other]) >= 0,
        )
      )) {
        builder.indices.push(vertices[prev], vertices[current], vertices[next]);
        remaining.splice(i, 1);
        break;
      }
    }
  }
};

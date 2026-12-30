import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
/** нос корабля для ростральной колонны */
export function addRostrum(builder: MeshBuilder, y: number, scale: number, color: number[]) {
  const levels = [1.2, 2.1, 2.9, 3.6, 4.1, 4.35];
  const halfWidths = [0.86, 0.86, 0.74, 0.48, 0.2, 0.04];
  const backOffsets = [-0.72, -0.74, -0.62, -0.36, 0, 0.4];
  const frontOffsets = [0.42, 0.46, 0.56, 0.78, 1.08, 1.4];
  const hullPoint = (level: number, side: number, ringIndex: number): Vec3 => {
    const ring = [
      [0.06, 0],
      [0.62, 0.22],
      [0.94, 0.6],
      [1, 1],
      [0.82, 1],
      [0.78, 0.86],
    ][ringIndex];
    return [
      side * halfWidths[level] * ring[0] * scale,
      y + (backOffsets[level] + (frontOffsets[level] - backOffsets[level]) * ring[1]) * scale,
      levels[level] * (scale > 1 ? scale * 0.92 : 1),
    ];
  };
  for (const side of [1, -1]) {
    for (let segment = 0; segment < 5; segment++) {
      let previous = null;
      for (let level = 0; level < 6; level++) {
        const normal: Vec3 =
          segment < 3
            ? [side * (segment ? 1 : 0.5), [-0.8, -0.35, -0.05][segment], [0, 0, 0.15, 0.4, 0.6, 0.8][level]]
            : segment == 3
              ? [0, 1, 0]
              : [-side, 0.2, 0];
        const pair = [segment, segment + 1].map((segmentEnd) =>
          builder.addVertex(...hullPoint(level, side, segmentEnd), ...normal, 23, color, levels[level], segmentEnd * 0.3),
        );
        if (previous) {
          if (side > 0) {
            builder.addQuad(previous[0], pair[0], pair[1], previous[1]);
          } else {
            builder.addQuad(pair[0], previous[0], previous[1], pair[1]);
          }
        }
        previous = pair;
      }
    }
  }
  {
    let previous = null;
    for (let level = 0; level < 6; level++) {
      const pair = [1, -1].map((end) => builder.addVertex(...hullPoint(level, end, 5), 0, 1, 0, 23, color, end, levels[level]));
      if (previous) {
        builder.addQuad(previous[1], pair[1], pair[0], previous[0]);
      }
      previous = pair;
    }
  }
  for (const side of [1, -1]) {
    for (const [ringIndex, thickness] of [
      [3, 0.07],
      [2, 0.05],
    ]) {
      builder.tube(
        [0, 1, 2, 3, 4, 5].map((level) => {
          const point = hullPoint(level, side, ringIndex);
          return [point[0] * 1.02, point[1], point[2], thickness * scale];
        }),
        23,
        color,
        {
          segments: 5,
          sub: 1,
        },
      );
    }
  }
  const zScale = scale > 1 ? scale * 0.92 : 1;
  for (const [offsetY, topZ] of [
    [-0.42, 4.75],
    [-0.2, 4.95],
    [0.02, 4.8],
  ]) {
    builder.bar(
      0,
      y + offsetY * scale,
      3.4 * zScale,
      0,
      y + (offsetY + 0.04) * scale,
      topZ * zScale,
      0.13 * scale,
      23,
      color,
      0.05 * scale,
    );
  }
  builder.tube(
    [
      [0, y + 0.7 * scale, 4.2 * zScale, 0.13 * scale],
      [0, y + 1.4 * scale, 4.42 * zScale, 0.12 * scale],
      [0, y + 1.95 * scale, 4.4 * zScale, 0.11 * scale],
      [0, y + 2.25 * scale, 4.1 * zScale, 0.09 * scale],
      [0, y + 2.1 * scale, 3.8 * zScale, 0.075 * scale],
      [0, y + 1.85 * scale, 3.86 * zScale, 0.06 * scale],
      [0, y + 1.9 * scale, 4.05 * zScale, 0.045 * scale],
    ],
    23,
    color,
    {
      segments: 7,
      sub: 2,
    },
  );
  for (const side of [1, -1]) {
    const eyePoint = hullPoint(2, side, 2);
    builder.ball(eyePoint[0], eyePoint[1], eyePoint[2] + 0.05, 0.05 * scale, 0.17 * scale, 0.17 * scale, 23, color, 8);
    for (let i = 0; i < 3; i++) {
      const eyeRing = hullPoint(i ? i - 1 + 0 : 0, side, 2);
      const z = (1.5 + i * 0.42) * zScale;
      builder.bar(side * 0.84 * scale, y + 0.05 * scale, z, side * 1.25 * scale, y - 0.42 * scale, z - 0.1, 0.035 * scale, 23, color);
    }
  }
  return builder;
}

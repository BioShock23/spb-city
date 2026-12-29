import { vectorLength } from '../../math/vector-length.ts';
import type { Color, MeshBuilder } from '../../geometry/mesh-builder.ts';
import type { Flag } from '../../math/scalar.ts';

/** коринфская капитель с листьями, волютами и абакой */
export function addCorinthianCapital(builder: MeshBuilder, x: number, y: number, z: number, radius: number, height: number, material: number, color: Color, isHalf?: Flag) {
  const leafCount = isHalf ? 6 : 8;
  const startAngle = isHalf ? -0.25 : 0;
  const arc = isHalf ? Math.PI + 0.5 : Math.PI * 2;
  builder.lathe(
    x,
    y,
    z,
    [
      [radius * 1.02, 0],
      [radius * 0.88, height * 0.08],
      [radius * 0.92, height * 0.55],
      [radius * 1.3, height * 0.86],
    ],
    material,
    color,
    {
      segments: isHalf ? 6 : 10,
      startAngle,
      arc,
    },
  );
  const addLeaf = (angle: number, baseY: number, leafHeight: number, baseRadius: number, halfWidth: number, _unused?: unknown) => {
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    const profile = [
      [baseRadius * 0.98, 0, 0.85],
      [baseRadius * 1.1, 0.7, 1],
      [baseRadius * 1.4, 1, 0.55],
      [baseRadius * 1.47, 0.86, 0.15],
    ];
    let previous: number[] | null = null;
    for (let i = 0; i < 4; i++) {
      const [reach, rise, widthScale] = profile[i];
      const ringY = baseY + leafHeight * rise;
      const normalY = i > 1 ? 0.7 : 0.12;
      const point = (across: number, pull: number) =>
        builder.addVertex(
          x + cosAngle * (reach - pull) - sinAngle * across * widthScale * halfWidth,
          ringY,
          z + sinAngle * (reach - pull) + cosAngle * across * widthScale * halfWidth,
          cosAngle * 0.8 - sinAngle * across * 0.6,
          normalY,
          sinAngle * 0.8 + cosAngle * across * 0.6,
          material,
          color,
          across * 0.2,
          ringY,
        );
      const row = [point(-1, radius * 0.1), point(0, 0), point(1, radius * 0.1)];
      if (previous) {
        builder.addQuad(row[0], row[1], previous[1], previous[0]);
        builder.addQuad(row[1], row[2], previous[2], previous[1]);
      }
      previous = row;
    }
  };
  const perRow = leafCount;
  const angleStep = isHalf ? Math.PI / (perRow - 1) : (Math.PI * 2) / perRow;
  for (let i = 0; i < perRow; i++) {
    addLeaf(i * angleStep, y + height * 0.06, height * 0.38, radius * 0.95, radius * 0.3);
  }
  if (y < 35) {
    for (let i = 0; i < (isHalf ? perRow - 1 : perRow); i++) {
      addLeaf((i + 0.5) * angleStep, y + height * 0.08, height * 0.62, radius * 0.9, radius * 0.3);
    }
  }
  for (const quarter of isHalf ? [1, 3] : [1, 3, 5, 7]) {
    const angle = (quarter * Math.PI) / 4;
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    builder.tube(
      [
        [x + cosAngle * radius * 1.15, y + height * 0.62, z + sinAngle * radius * 1.15, radius * 0.1],
        [x + cosAngle * radius * 1.66, y + height * 0.86, z + sinAngle * radius * 1.66, radius * 0.17],
        [x + cosAngle * radius * 1.68, y + height * 0.7, z + sinAngle * radius * 1.68, radius * 0.12],
        [x + cosAngle * radius * 1.5, y + height * 0.72, z + sinAngle * radius * 1.5, radius * 0.05],
      ],
      material,
      color,
      {
        segments: 4,
        sub: 1,
      },
    );
  }
  const abacus: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    abacus.push(
      [Math.cos(angle - 0.1) * radius * 1.95, Math.sin(angle - 0.1) * radius * 1.95],
      [Math.cos(angle + 0.1) * radius * 1.95, Math.sin(angle + 0.1) * radius * 1.95],
      [Math.cos(angle + Math.PI / 4) * radius * 1.22, Math.sin(angle + Math.PI / 4) * radius * 1.22],
    );
  }
  if (isHalf) {
    for (const point of abacus) {
      point[1] = Math.max(point[1], -radius * 0.6);
    }
  }
  const slabBottom = y + height * 0.87;
  const slabTop = y + height;
  for (let i = 0; i < 12; i++) {
    const from = abacus[i];
    const to = abacus[(i + 1) % 12];
    const normalX = to[1] - from[1];
    const normalZ = from[0] - to[0];
    const edgeLength = vectorLength(normalX, normalZ) || 1;
    const vertex = (point: number[], y: number) =>
      builder.addVertex(x + point[0], y, z + point[1], normalX / edgeLength, 0, normalZ / edgeLength, material, color, point[0], y);
    builder.addQuad(vertex(to, slabBottom), vertex(from, slabBottom), vertex(from, slabTop), vertex(to, slabTop));
    builder.indices.push(
      builder.addVertex(x, slabBottom, z, 0, -1, 0, material, color, 0, 0),
      builder.addVertex(x + from[0], slabBottom, z + from[1], 0, -1, 0, material, color, from[0], from[1]),
      builder.addVertex(x + to[0], slabBottom, z + to[1], 0, -1, 0, material, color, to[0], to[1]),
    );
  }
  return builder;
}

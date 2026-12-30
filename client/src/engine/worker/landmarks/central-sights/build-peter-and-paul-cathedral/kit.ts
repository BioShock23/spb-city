import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
export const yellow = [232, 196, 120];
export const white = [232, 228, 214];
export const baseYaw = 25.7;
export const roofColor = [128, 140, 150];
/** середина колокольни вдоль оси собора */
export const towerX = -25;

/** лепной картуш с крыльями */
export const addWingedOrnament = (builder: MeshBuilder, x: number, y: number, z: number, scale: number, color: number[], material = 15) => {
  builder.ball(x, y, z + 0.12 * scale, 0.2 * scale, 0.24 * scale, 0.18 * scale, material, color, 8);
  for (const side of [1, -1]) {
    for (const [y2, rise, span] of [
      [0.12, 0.1, 0.62],
      [-0.12, -0.06, 0.5],
    ]) {
      const vertex = (dx: number, dy: number, dz: number) =>
        builder.addVertex(x + side * dx * scale, y + dy * scale, z + dz * scale, side * 0.2, 0.3, 1, material, color, dx, dy);
      const points = [
        vertex(0.12, y2 + 0.06, 0.1),
        vertex(span * 0.7, y2 + rise + 0.2, 0.14),
        vertex(span, y2 + rise * 1.6, 0.03),
        vertex(span * 0.75, y2 - 0.1, 0.08),
        vertex(0.14, y2 - 0.12, 0.1),
      ];
      for (let i = 1; i < 4; i++) {
        if (side > 0) {
          builder.indices.push(points[0], points[i + 1], points[i]);
        } else {
          builder.indices.push(points[0], points[i], points[i + 1]);
        }
      }
    }
  }
};

import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** стеклянные двускатные крыши дворов, вероятно Главного штаба */
export function addAtriumRoofs(mesh: MeshBuilder) {
  const glassColor = [225, 236, 240];
  const frameColor = [150, 152, 150];
  const eaveY = 20;
  for (const z of [24, -16, -56, -98, -140]) {
    const eastEdge = 168 - Math.max(0, 1.5 - z) * 0.163 - 9 + Math.max(0, 1.5 - z) * 0.326;
    const westEdge = z > -60 ? 125 : 118;
    const centerX = (eastEdge + westEdge) / 2;
    const halfWidth = (eastEdge - westEdge) / 2;
    const halfDepth = 11;
    mesh.at(centerX, z, 0);
    for (const side of [1, -1]) {
      mesh
        .box(0, eaveY - 0.8, side * halfDepth, halfWidth * 2 + 0.6, 2, 0.5, 15, frameColor)
        .box(side * halfWidth, eaveY - 0.8, 0, 0.5, 2, halfDepth * 2, 15, frameColor)
        .face(
          [
            [-halfWidth, eaveY + 1.1, side * halfDepth],
            [halfWidth, eaveY + 1.1, side * halfDepth],
            [halfWidth, eaveY + 4.4, 0],
            [-halfWidth, eaveY + 4.4, 0],
          ],
          [0, 0.9, side * 0.4],
          18,
          glassColor,
        );
      const gable = [
        [side * halfWidth, eaveY + 1.1, halfDepth],
        [side * halfWidth, eaveY + 1.1, -halfDepth],
        [side * halfWidth, eaveY + 4.4, 0],
      ];
      mesh.face([...gable, gable[2]], [side, 0, 0], 18, glassColor);
    }
    mesh.box(0, eaveY + 4.3, 0, halfWidth * 2, 0.25, 0.35, 15, frameColor);
  }
  return mesh;
}

/** две стеклянные крыши и надстройки между ними, здание не ясно */
export function addSkylights(mesh: MeshBuilder) {
  const glassColor = [196, 212, 218];
  const frameColor = [122, 126, 124];
  const eaveY = 29.5;
  for (const [x, y, halfWidth] of [
    [342, -121, 18],
    [375, -117, 24],
  ]) {
    mesh.at(x, y, 76.5);
    const halfDepth = 7;
    for (const side of [1, -1]) {
      mesh
        .box(0, eaveY - 0.8, side * halfDepth, halfWidth * 2 + 0.5, 1.9, 0.4, 15, frameColor)
        .box(side * halfWidth, eaveY - 0.8, 0, 0.4, 1.9, halfDepth * 2, 15, frameColor)
        .face(
          [
            [-halfWidth, eaveY + 1, side * halfDepth],
            [halfWidth, eaveY + 1, side * halfDepth],
            [halfWidth, eaveY + 4, 0],
            [-halfWidth, eaveY + 4, 0],
          ],
          [0, 0.9, side * 0.4],
          18,
          glassColor,
        );
      const gable = [
        [side * halfWidth, eaveY + 1, halfDepth],
        [side * halfWidth, eaveY + 1, -halfDepth],
        [side * halfWidth, eaveY + 4, 0],
      ];
      mesh.face([...gable, gable[2]], [side, 0, 0], 18, glassColor);
      for (let i = -4; i <= 4; i++) {
        mesh.face(
          [
            [(i * halfWidth) / 4 - 0.12, eaveY + 1.06, side * (halfDepth - 0.02)],
            [(i * halfWidth) / 4 + 0.12, eaveY + 1.06, side * (halfDepth - 0.02)],
            [(i * halfWidth) / 4 + 0.12, eaveY + 4.08, 0],
            [(i * halfWidth) / 4 - 0.12, eaveY + 4.08, 0],
          ],
          [0, 0.9, side * 0.4],
          15,
          frameColor,
        );
      }
    }
    mesh.box(0, eaveY + 3.9, 0, halfWidth * 2, 0.3, 0.4, 15, frameColor);
  }
  mesh.at(358, -119, 76.5);
  for (const [x, z, width, height] of [
    [-13, 0, 5, 1.7],
    [-3, 0.6, 3.4, 2.2],
    [9, -0.4, 6, 1.5],
  ]) {
    mesh.box(x, eaveY - 0.8, z, width, height + 0.6, 2.6, 15, [156, 158, 156]);
  }
  return mesh;
}

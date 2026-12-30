import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** телебашня на Аптекарском острове */
export function addTelevisionTower(mesh: MeshBuilder) {
  mesh.at(286.8, 4177.3, 0);
  const towerRed = [196, 84, 70];
  const towerRadius = (y: number) => (y < 180 ? 30 * Math.pow(1 - y / 205, 1.25) + 2.4 : 3.4);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const nextAngle = ((i + 1) / 6) * Math.PI * 2;
    for (let y = 0; y < 200; y += 20) {
      const lowerRadius = towerRadius(y);
      const upperRadius = towerRadius(y + 20);
      const bandColor = (y / 20) & 1 ? towerRed : [214, 210, 204];
      const strutSize = 0.5 - 0.0015 * y;
      mesh.bar(
        Math.cos(angle) * lowerRadius,
        y,
        Math.sin(angle) * lowerRadius,
        Math.cos(angle) * upperRadius,
        y + 20,
        Math.sin(angle) * upperRadius,
        strutSize,
        15,
        bandColor,
      );
      mesh.bar(
        Math.cos(angle) * upperRadius,
        y + 20,
        Math.sin(angle) * upperRadius,
        Math.cos(nextAngle) * upperRadius,
        y + 20,
        Math.sin(nextAngle) * upperRadius,
        strutSize * 0.6,
        15,
        bandColor,
      );
      mesh.bar(
        Math.cos(angle) * lowerRadius,
        y,
        Math.sin(angle) * lowerRadius,
        Math.cos(nextAngle) * upperRadius,
        y + 20,
        Math.sin(nextAngle) * upperRadius,
        strutSize * 0.4,
        15,
        bandColor,
      );
      mesh.bar(
        Math.cos(nextAngle) * lowerRadius,
        y,
        Math.sin(nextAngle) * lowerRadius,
        Math.cos(angle) * upperRadius,
        y + 20,
        Math.sin(angle) * upperRadius,
        strutSize * 0.4,
        15,
        bandColor,
      );
    }
  }
  mesh
    .lathe(
      0,
      196,
      0,
      [
        [5, 0],
        [5, 5],
        [2, 6],
        [1.6, 40],
        [1, 41],
        [0.8, 80],
        [0.3, 81],
        [0.2, 114],
      ],
      15,
      towerRed,
      {
        segments: 10,
      },
    )
    .round(0, 0, 31);
}

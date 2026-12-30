import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** вход станции метро «Пушкинская» */
export function addPushkinskayaStation(mesh: MeshBuilder) {
  for (const [x, y, turn, wallColor] of [[727.2, -2104.4, 217, [232, 220, 192]]] satisfies [x: number, y: number, turn: number, wallColor: number[]][]) {
    mesh.at(x, y, turn).box(0, 0, 0.1, 11.4, 4.6, 0.3, 15, wallColor).box(0, 4.2, 1.4, 12, 0.22, 2.8, 17, [52, 58, 56]);
    for (const doorX of [-3.4, 0, 3.4]) {
      mesh
        .box(doorX, 0.15, 0.2, 2.2, 3.4, 0.3, 15, [92, 62, 42])
        .box(doorX, 0.6, 0.3, 1.5, 2.6, 0.16, 18, [50, 56, 62])
        .bar(doorX * 1.6, 4.4, 2.6, doorX * 1.6, 6.4, 0.1, 0.04, 17, [40, 44, 44]);
    }
  }
}

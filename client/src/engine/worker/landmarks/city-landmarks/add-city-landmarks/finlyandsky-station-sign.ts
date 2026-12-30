import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { AddSignText } from './sign-text.ts';
/** вывеска Финляндского вокзала */
export function addFinlyandskyStationSign(mesh: MeshBuilder, addSignText: AddSignText) {
  mesh.at(2262.3, 1832.4, -15.8);
  addSignText('ФИНЛЯНДСКИЙ ВОКЗАЛ', 12.7, 1.2, 2.6, 2.5, 0.17, 19, [232, 234, 226]);
  for (let i = 0; i < 10; i++) {
    mesh
      .bar(-22.5 + i * 5, 12, 1.2, -22.5 + i * 5, 15.2, 1.2, 0.05, 23, [70, 72, 74])
      .bar(-22.5 + i * 5, 15, 1.2, -22.5 + i * 5, 12, -1.5, 0.05, 23, [70, 72, 74]);
  }
  mesh
    .bar(-23, 13.2, 1.1, 23, 13.2, 1.1, 0.05, 23, [70, 72, 74])
    .bar(-23, 14.9, 1.1, 23, 14.9, 1.1, 0.05, 23, [70, 72, 74])
    .bar(3.24, 14.9, 1.1, 3.24, 16, 1.1, 0.05, 23, [70, 72, 74]);
}

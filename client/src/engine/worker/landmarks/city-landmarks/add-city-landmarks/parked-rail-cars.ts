import { parkedRailCars } from '../../../traffic/parked-trains.ts';
import { ROW_SECTION_PLACEMENTS } from '../../../../shared/city/district-data.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../../tiles/tile-geometry.ts';

/** вагоны на путях и в депо */
export function addParkedRailCars(mesh: MeshBuilder) {
  for (const [x, y, turn, carFlags] of [...parkedRailCars, ...ROW_SECTION_PLACEMENTS]) {
    const isShortCar = carFlags & 1;
    const carLength = isShortCar ? 19.8 : 23.8;
    const bodyColor = isShortCar ? [202, 204, 206] : [172, 177, 182];
    const stripeRed = [176, 42, 38];
    mesh
      .at(x, y, turn)
      .box(0, 2, 0, carLength, 2.05, 3.06, 15, bodyColor)
      .box(0, 1.15, 0, carLength, 0.85, 3.06, 15, isShortCar ? stripeRed : [92, 98, 106])
      .lathe(0, 0, 0, [], 15, bodyColor);
    for (const side of [1, -1]) {
      const roofVertex = (x: number, y: number, z: number, normalY: number) => mesh.addVertex(x, y, z, 0, normalY, side * 0.6, 15, [128, 132, 136], x, z);
      const slope: QuadCorners = [
        roofVertex(-carLength / 2, 4.05, side * 1.53, 0.3),
        roofVertex(carLength / 2, 4.05, side * 1.53, 0.3),
        roofVertex(carLength / 2, 4.62, side * 0.8, 1),
        roofVertex(-carLength / 2, 4.62, side * 0.8, 1),
      ];
      const crest = [roofVertex(-carLength / 2, 4.72, 0, 1), roofVertex(carLength / 2, 4.72, 0, 1)];
      if (side > 0) {
        mesh.addQuad(...slope);
        mesh.addQuad(slope[3], slope[2], crest[1], crest[0]);
      } else {
        mesh.addQuad(slope[1], slope[0], slope[3], slope[2]);
        mesh.addQuad(slope[2], slope[3], crest[0], crest[1]);
      }
      const windowCount = isShortCar ? 3 : 9;
      for (let i = 0; i < windowCount; i++) {
        const x = (i - (windowCount - 1) / 2) * (isShortCar ? 5.7 : 2.15);
        mesh.box(x, 2.35, side * 1.54, isShortCar ? 3.6 : 1.35, 1, 0.06, 18, [40, 48, 58]);
      }
      for (const doorX of isShortCar ? [-8.6, -2.85, 2.85, 8.6] : [-10.7, 10.7]) {
        mesh.box(doorX, 1.35, side * 1.54, isShortCar ? 1.3 : 0.9, 2.35, 0.07, 15, isShortCar ? [150, 36, 34] : [120, 126, 132]);
      }
    }
    for (const end of [1, -1]) {
      mesh.box(end * carLength * 0.34, 0.28, 0, 3.6, 0.85, 2.3, 15, [40, 42, 44]);
      if (carFlags & 2 && isShortCar) {
        mesh.box(end * (carLength / 2 + 0.02), 2.3, 0, 0.08, 1.2, 2.4, 18, [30, 36, 44]);
      }
    }
    mesh.solid(0, 0, carLength, 3.1);
  }
}

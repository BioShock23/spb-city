import { plasterWhite } from '../colors.ts';
import { addFlatPolygon, addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { addRoofStatue } from '../../../facade-kit/build-winter-palace-facades.ts';
import { addBalustrade, archOutline } from '../../../facade-kit/kit.ts';
import { admiraltyYellow } from './wings.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** ярус башни с колоннами и статуями над ними */
export const addTowerColonnade = (mesh: MeshBuilder) => {
  mesh
    .box(0, 25.9, 0, 19.6, 3.2, 19.6, 15, admiraltyYellow)
    .box(0, 29.1, 0, 20.4, 0.5, 20.4, 15, plasterWhite)
    .box(0, 29.6, 0, 12.4, 10, 12.4, 15, [214, 172, 98]);
  for (let i = 0; i < 4; i++) {
    mesh.at(-399, -176, 37.4 + i * 90);
    addBalustrade(mesh, -9, 9, 29.6, 9.2, plasterWhite, 1.1, 0.5);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 3.6;
      addFlatPolygon(mesh, archOutline(x, 30, 2, 7, 1, 6), 6.24, [120, 96, 60]);
    }
    for (let i = 0; i < 8; i++) {
      const x = -9 + i * 2.572;
      if (i < 7) {
        mesh.col(x, 29.6, 9, 0.5, 8.6, 15, plasterWhite);
        addRoofStatue(mesh, x, 41.4, 9, 1.55, plasterWhite, i & 3);
        mesh.box(x, 40.6, 9, 0.9, 0.8, 0.9, 15, plasterWhite);
      }
    }
    for (let i = 0; i < 30; i++) {
      addWallSlab(mesh, (i - 14.5) * 0.66, 39.4, 0.3, 0.3, 9.8, 10.1, plasterWhite, 15, 4);
    }
  }
  mesh.at(-399, -176, 37.4);
  mesh
    .box(0, 38.2, 0, 19.4, 1.2, 19.4, 15, plasterWhite)
    .box(0, 39.7, 0, 20.6, 0.5, 20.6, 15, plasterWhite)
    .box(0, 40.2, 0, 19, 0.4, 19, 3, [120, 72, 58]);
};

import { lampGold, nightGlass } from '../colors.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { archOutline } from '../../../facade-kit/kit.ts';
import { admiraltyYellow } from './wings.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

const spireGilt = [196, 150, 58];

/** восьмигранный барабан, купол и часы на четыре стороны */
const addClockDome = (mesh: MeshBuilder) => {
  mesh
    .lathe(
      0,
      40.4,
      0,
      [
        [7.2, 0],
        [7.2, 3.2],
        [7.6, 3.4],
        [7.6, 3.8],
      ],
      15,
      admiraltyYellow,
      {
        segments: 8,
        flat: 1,
        startAngle: Math.PI / 8,
      },
    )
    .lathe(
      0,
      44.2,
      0,
      [
        [7.4, 0],
        [7, 1.6],
        [5.8, 3.2],
        [4, 4.4],
        [3, 4.8],
      ],
      11,
      spireGilt,
      {
        segments: 8,
        flat: 1,
        startAngle: Math.PI / 8,
      },
    );
  for (let i = 0; i < 4; i++) {
    mesh.at(-399, -176, 37.4 + i * 90);
    mesh.box(0, 44.6, 6, 2.9, 2.9, 1.6, 11, spireGilt);
    addMedallion(mesh, 0, 46.1, 6.82, 1.2, 1.2, [236, 234, 226], 0.03, 18);
    for (const [handX, handY] of [
      [0.1, 0.85],
      [-0.55, 0.3],
    ]) {
      mesh.bar(0, 46.1, 6.92, handX, 46.1 + handY, 6.92, 0.05, 17, [26, 28, 34]);
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      addWallSlab(mesh, Math.cos(angle) * 1, 46.04 + Math.sin(angle) * 1, 0.12, 0.12, 6.84, 6.92, [26, 28, 34], 17, 0);
    }
  }
};

/** фонарик над куполом */
const addLantern = (mesh: MeshBuilder) => {
  mesh.at(-399, -176, 37.4);
  mesh
    .lathe(
      0,
      49,
      0,
      [
        [3.4, 0],
        [3.4, 0.25],
      ],
      17,
      [40, 42, 46],
      {
        segments: 16,
      },
    )
    .lathe(
      0,
      49,
      0,
      [
        [2.7, 0],
        [2.7, 3.3],
        [3.7, 3.7],
        [3.7, 4],
        [2.6, 4.6],
      ],
      15,
      [204, 204, 198],
      {
        segments: 16,
      },
    );
  for (let i = 0; i < 8; i++) {
    mesh.at(-399, -176, 37.4 + i * 45);
    addFlatPolygon(mesh, archOutline(0, 49.3, 1.1, 2.5, 0.55, 5), 2.72, nightGlass, 18, [2, 3]);
  }
};

/** золотой шпиль с корабликом */
const addSpireWithShip = (mesh: MeshBuilder) => {
  mesh.at(-399, -176, 37.4);
  mesh
    .lathe(
      0,
      53.4,
      0,
      [
        [1.9, 0],
        [1.6, 1.6],
        [0.24, 17],
        [0.14, 18],
      ],
      11,
      lampGold,
      {
        segments: 8,
        flat: 1,
      },
    )
    .ball(0, 69.6, 0, 0.6, 0.6, 0.6, 11, lampGold)
    .ball(0, 70.6, 0, 0.3, 0.3, 0.3, 11, lampGold);
  mesh
    .plate(
      [
        [-1.2, 71.5, 0],
        [-0.8, 70.9, 0],
        [0.9, 70.9, 0],
        [1.3, 71.8, 0],
      ],
      11,
      lampGold,
    )
    .plate(
      [
        [-0.85, 71.6, 0],
        [-0.1, 71.6, 0],
        [-0.15, 73.2, 0],
        [-0.7, 73, 0],
      ],
      11,
      lampGold,
    )
    .plate(
      [
        [0, 71.6, 0],
        [0.85, 71.6, 0],
        [0.7, 72.9, 0],
        [0.05, 73.3, 0],
      ],
      11,
      lampGold,
    )
    .bar(-0.05, 70.6, 0, -0.05, 73.6, 0, 0.05, 11, lampGold)
    .solid(0, 40, 0.1, 0.1);
};

/** верх башни */
export const addSpire = (mesh: MeshBuilder) => {
  addClockDome(mesh);
  addLantern(mesh);
  addSpireWithShip(mesh);
};

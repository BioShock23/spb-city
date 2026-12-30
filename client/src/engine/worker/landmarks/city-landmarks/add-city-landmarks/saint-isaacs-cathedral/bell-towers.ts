import { addPediment, archOutline } from '../../../facade-kit/kit.ts';
import { addFlatPolygon } from '../../../../../shared/geometry/relief-primitives.ts';
import { lampGold } from '../colors.ts';
import { isaacPlinth, isaacRedGranite, isaacStone } from './colors.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** две угловые колоколенки с одной стороны собора */
export const addBellTowers = (mesh: MeshBuilder, turn: number) => {
  mesh.at(-538.5, -552.3, 36.6);
  for (const towerSide of [1, -1]) {
    const towerX = (turn ? 1 : -1) * 25;
    const towerZ = towerSide * 16;
    mesh
      .at(-538.5, -552.3, 36.6)
      .box(towerX, 41.3, towerZ, 9, 2.2, 9, 2, isaacStone)
      .box(towerX, 43.5, towerZ, 5.6, 7.4, 5.6, 2, isaacStone)
      .box(towerX, 50.4, towerZ, 8.8, 0.9, 8.8, 15, isaacPlinth)
      .box(towerX, 51.3, towerZ, 7, 1.1, 7, 2, isaacStone);
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        mesh.col(towerX + dx * 3.6, 43.5, towerZ + dz * 3.6, 0.42, 6.9, 16, isaacRedGranite);
      }
    }
    const towerWorldX = -538.5 + towerX * Math.cos((36.6 * Math.PI) / 180) + towerZ * Math.sin((36.6 * Math.PI) / 180);
    const towerWorldY = -552.3 + towerX * Math.sin((36.6 * Math.PI) / 180) - towerZ * Math.cos((36.6 * Math.PI) / 180);
    for (let i = 0; i < 4; i++) {
      mesh.at(towerWorldX, towerWorldY, 36.6 + i * 90);
      addFlatPolygon(mesh, archOutline(0, 43.9, 2.4, 5.4, 1.2, 6), 2.84, [44, 46, 48]);
      addPediment(mesh, 0, 51.3, 8.6, 1.9, 3, 4.4, isaacPlinth);
      mesh.lathe(
        0,
        46,
        2.86,
        [
          [0.12, 0],
          [0.7, 0.1],
          [0.45, 0.8],
          [0.1, 1.3],
        ],
        23,
        [120, 104, 70],
        {
          segments: 8,
        },
      );
    }
    mesh.at(towerWorldX, towerWorldY, 36.6);
    mesh
      .lathe(
        0,
        52.4,
        0,
        [
          [3.3, 0],
          [3.3, 0.8],
        ],
        15,
        isaacPlinth,
        {
          segments: 16,
        },
      )
      .dome(0, 53.2, 0, 3.2, 3.4, 11, lampGold)
      .lathe(
        0,
        56.4,
        0,
        [
          [0.8, 0],
          [0.8, 1.6],
          [0.1, 2.8],
        ],
        11,
        lampGold,
        {
          segments: 12,
        },
      )
      .cross(0, 59, 0, 1.3);
  }
};

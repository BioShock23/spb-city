import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addBalustrade, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoundPanel, darkGlass, forEachTowerFace } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** дом с двумя башнями и аркой на площади Льва Толстого */
export function addTolstoySquareHouse(mesh: MeshBuilder) {
  const wallColor = [222, 208, 176];
  const stoneGrey = [112, 106, 98];
  const leftEnd = [-231.6, 3009];
  const rightEnd = [-195.2, 3003];
  const height = 25.6;
  const addTowerBelt = (radius: number, y: number, profile: number[][], color = stoneGrey) =>
    mesh.lathe(
      0,
      y,
      0,
      profile.map(([out, rise]) => [radius + out, rise]),
      15,
      color,
      {
        segments: 6,
        flat: 1,
        startAngle: 0.3,
      },
    );
  const frontWidth = alignToEdge(mesh, leftEnd, rightEnd, 1.6);
  mesh.box(0, 0, -4, frontWidth - 6, height, 8, 15, wallColor);
  addWallSlab(mesh, 0, 0, frontWidth - 6, 5.6, 0, 0.3, stoneGrey, 16);
  addFlatPolygon(mesh, archOutline(0, 0, 7, 7, 3.5, 12), 0.4, stoneGrey);
  addFlatPolygon(mesh, archOutline(0, 0, 5.6, 6, 2.8, 12), 0.45, darkGlass, 18, [5, 4]);
  const bayWidth = (frontWidth - 9) / 5;
  for (let column = 0; column < 5; column++) {
    const x = (column - 2) * bayWidth;
    if (column != 2) {
      addWindow(mesh, x, 0.9, 2.6, 3.6, 0.3, {
        r: 1.3,
        frameColor: stoneGrey,
        uv: [3, 3],
      });
    }
    for (const [floor, floorY] of [
      [0, 8.3],
      [1, 12.2],
      [2, 16.1],
      [3, 20.2],
    ]) {
      if (!(!floor && column == 2)) {
        addWindow(mesh, x, floorY, 1.7, floor == 3 ? 2.6 : 2.5, 0, {
          frameColor: stoneGrey,
          frameWidth: 0.42,
          r: floor == 3 ? 0.85 : 0,
          uv: [2, 3],
        });
        if ((column == 2 || (column == 1 && floor == 3)) && floor) {
          addWallSlab(mesh, x, floorY - 0.6, 3.4, 0.35, 0, 1.3, stoneGrey);
          addBalustrade(mesh, x - 1.6, x + 1.6, floorY - 0.3, 1.15, stoneGrey, 0.95, 0.4);
        }
      }
    }
  }
  addWallSlab(mesh, 0, 7.4, frontWidth - 7, 0.4, 0, 0.35, stoneGrey);
  addWallSlab(mesh, 0, 23.6, frontWidth - 7, 0.5, 0, 0.7, stoneGrey);
  addWallSlab(mesh, 0, 25.2, frontWidth - 7, 0.4, 0, 1, stoneGrey);
  addBalustrade(mesh, -frontWidth / 2 + 4, frontWidth / 2 - 4, 25.6, 0.6, stoneGrey, 1.4, 0.6);
  for (const [endX, endY] of [leftEnd, rightEnd]) {
    const towerX = endX + (endX == leftEnd[0] ? 2.2 : -2.2);
    const towerY = endY + 0.9;
    mesh.at(towerX, towerY, 0);
    mesh.lathe(
      0,
      0,
      0,
      [
        [5.2, 0],
        [5.2, 34],
      ],
      15,
      wallColor,
      {
        segments: 6,
        flat: 1,
        startAngle: 0.3,
      },
    );
    addTowerBelt(5.2, 0, [
      [0.35, 0],
      [0.35, 5.4],
      [0.1, 5.8],
    ]);
    addTowerBelt(5.2, 7.2, [
      [0.1, 0],
      [0.5, 0.3],
      [0.5, 0.7],
      [0.05, 0.9],
    ]);
    addTowerBelt(5.2, 24.8, [
      [0.05, 0],
      [0.4, 0.25],
      [0.4, 0.6],
      [0.05, 0.8],
    ]);
    addTowerBelt(5.2, 31.6, [
      [0.05, 0],
      [0.4, 0.4],
      [0.4, 0.8],
      [1.1, 1.5],
      [1.1, 2.4],
      [0.2, 2.5],
    ]);
    forEachTowerFace(mesh, towerX, towerY, 6, 5.2, 0.3, (faceWidth: number) => {
      for (const side of [1, -1]) {
        for (let i = 0; i < 17; i++) {
          addWallSlab(
            mesh,
            side * (faceWidth / 2 - (i % 2 ? 0.35 : 0.5)),
            8.2 + i * 1.38,
            i % 2 ? 0.7 : 1,
            0.72,
            -0.05,
            0.13,
            stoneGrey,
            15,
            1,
          );
        }
      }
      addWindow(mesh, 0, 1.2, 1.7, 3.2, 0.35, {
        frameColor: stoneGrey,
        r: 0.85,
        uv: [2, 3],
      });
      for (const windowY of [8.8, 12.7, 16.6]) {
        addWindow(mesh, 0, windowY, 1.6, 2.4, 0, {
          frameColor: stoneGrey,
          frameWidth: 0.4,
          uv: [2, 3],
        });
      }
      addWindow(mesh, 0, 21, 1.8, 3, 0, {
        frameColor: stoneGrey,
        r: 0.9,
        frameWidth: 0.45,
        uv: [2, 4],
      });
      addPediment(mesh, 0, 24.4, 2.8, 1, 0, 0.3, stoneGrey);
      addRoundPanel(mesh, 0, 28.8, 0.1, 1.45, stoneGrey);
      addRoundPanel(mesh, 0, 28.8, 0.14, 1.05, wallColor);
      addRoundPanel(mesh, 0, 28.8, 0.18, 0.75, stoneGrey);
      addWallSlab(mesh, 0, 34.1, faceWidth + 0.9, 0.3, 0.55, 1, stoneGrey, 15, 7);
      for (let i = -2; i <= 2; i++) {
        mesh.lathe(
          i * 0.95,
          34.4,
          0.75,
          [
            [0.1, 0],
            [0.2, 0.4],
            [0.1, 1],
            [0.14, 1.5],
          ],
          15,
          [150, 122, 108],
          {
            segments: 5,
          },
        );
      }
      mesh.box(0, 35.9, 0.75, faceWidth + 1.1, 0.35, 0.5, 15, [150, 122, 108]);
      mesh
        .box(-faceWidth / 2 - 0.4, 34, 0.7, 0.7, 2.8, 0.7, 15, [150, 122, 108])
        .ball(-faceWidth / 2 - 0.4, 37, 0.7, 0.35, 0.4, 0.35, 15, stoneGrey, 6);
    });
    mesh.at(towerX, towerY, 0);
    mesh.round(0, 0, 5.3);
  }
  return mesh;
}

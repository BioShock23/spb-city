import { placeBetween } from './place-between.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

const gateStone = [158, 153, 144];
const gateShade = [112, 108, 102];
const gateGlass = [40, 44, 50];

/** каменная сова на консоли */
const addOwl = (mesh: MeshBuilder, x: number, y: number, z: number) =>
  mesh
    .box(x, y - 0.5, z - 0.1, 1, 0.5, 1, 37, gateShade)
    .lathe(
      x,
      y,
      z,
      [
        [0.3, 0],
        [0.4, 0.4],
        [0.4, 1],
        [0.27, 1.35],
        [0.31, 1.6],
        [0.2, 1.86],
        [0.03, 1.9],
      ],
      2,
      gateShade,
      {
        segments: 9,
      },
    )
    .beam(x - 0.17, y + 1.75, z, x - 0.24, y + 2.05, z, 0.14, 0.14, 0.03, 0.03, 2, gateShade)
    .beam(x + 0.17, y + 1.75, z, x + 0.24, y + 2.05, z, 0.14, 0.14, 0.03, 0.03, 2, gateShade);

/** дом с совами: два фасада с башнями и круглый балкон на углу */
export const addOwlHouse = (mesh: MeshBuilder) => {
  const middlePier: Vec2 = [-827.6, 2233.4];
  for (const [from, to, mirror] of [
    [[-879.8, 2275.2], middlePier, 1],
    [middlePier, [-807.4, 2259], -1],
  ] satisfies [from: number[], to: number[], mirror: number][]) {
    const spanLength = placeBetween(mesh, from, to);
    const towerX = mirror * (spanLength / 2 - 5);
    mesh
      .box(towerX, 28.3, -1.4, 9.6, 1.6, 3.4, 15, gateStone)
      .addPediment(towerX, 29.9, -1.4, 9.6, 6.4, 3.4, 15, gateStone)
      .bar(towerX - 5, 29.8, 0.35, towerX, 36.5, 0.35, 0.24, 15, gateShade)
      .bar(towerX + 5, 29.8, 0.35, towerX, 36.5, 0.35, 0.24, 15, gateShade);
    for (let i = -1; i < 2; i++) {
      mesh.box(towerX + i * 1.3, 30.2, 0.32, 0.8, 2.2, 0.06, 18, gateGlass);
    }
    for (let i = 0; i < (mirror > 0 ? 4 : 2); i++) {
      mesh
        .box(towerX - mirror * (12 + i * 9), 28.3, -1.6, 3.4, 2.6, 3, 15, gateStone)
        .addPediment(towerX - mirror * (12 + i * 9), 30.9, -1.6, 4, 2.2, 3.4, 17, [176, 184, 190])
        .box(towerX - mirror * (12 + i * 9), 28.9, -0.08, 2, 1.5, 0.06, 18, gateGlass);
    }
    if (mirror < 0) {
      mesh
        .arch(4, 0, 0.35, 7.4, 5.8, 1, 3.2, 4.6, 37, gateStone, {
          trimColor: gateShade,
        })
        .box(4, 0, 0.1, 3.2, 4.6, 0.1, 15, [92, 62, 40])
        .addPediment(4, 5.8, 0.35, 6.4, 2.8, 1, 37, gateStone)
        .box(4, 0, 1, 4.2, 0.3, 1.4, 2, gateShade);
      addOwl(mesh, 4 - 2.6, 3.2, 1.2);
      addOwl(mesh, 4 + 2.6, 3.2, 1.2);
    }
  }
  mesh.at(...middlePier, 0);
  mesh.lathe(
    0,
    15.4,
    0,
    [
      [0.4, -1.6],
      [2.5, -0.1],
      [2.6, 0.2],
      [0.1, 0.2],
    ],
    15,
    gateStone,
    {
      segments: 14,
    },
  );
  for (let i = 0; i < 14; i++) {
    const angle = (i * Math.PI) / 7;
    const nextAngle = angle + Math.PI / 7;
    mesh
      .bar(
        Math.cos(angle) * 2.45,
        16.7,
        Math.sin(angle) * 2.45,
        Math.cos(nextAngle) * 2.45,
        16.7,
        Math.sin(nextAngle) * 2.45,
        0.05,
        17,
        gateGlass,
      )
      .bar(Math.cos(angle) * 2.45, 15.5, Math.sin(angle) * 2.45, Math.cos(angle) * 2.45, 16.7, Math.sin(angle) * 2.45, 0.04, 17, gateGlass);
  }
};

/** зелёный угловой купол */
export const addGreenCornerDome = (mesh: MeshBuilder) => {
  mesh.at(-1293.4, 1617.5);
  const domeGreen = [36, 88, 54];
  mesh.lathe(
    0,
    26.6,
    0,
    [
      [4.7, -1],
      [4.7, 3],
      [5.5, 3.2],
      [5.5, 3.8],
      [4.9, 3.9],
      [4.5, 5.6],
      [3.5, 7.2],
      [2, 8.2],
      [1.4, 8.4],
      [1.4, 8.8],
      [0.05, 8.9],
    ],
    17,
    domeGreen,
    {
      segments: 20,
    },
  );
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    mesh.bar(Math.cos(angle) * 1.3, 35.4, Math.sin(angle) * 1.3, Math.cos(angle) * 1.6, 36.9, Math.sin(angle) * 1.6, 0.05, 17, gateGlass);
  }
};

/** охристый фасад с пилястрами и большими окнами */
export const addOchreFacade = (mesh: MeshBuilder) => {
  const ochreColor = [228, 176, 70];
  const whiteTrim = [238, 236, 228];
  const facadeWidth = placeBetween(mesh, [579, 3583.2], [609.8, 3596]);
  mesh.box(0, 0, 0.12, facadeWidth, 13, 0.3, 15, ochreColor).box(0, 12.7, 0.3, facadeWidth + 0.8, 0.5, 1.2, 15, ochreColor);
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10 - 0.5) * (facadeWidth - 1.4);
    mesh.box(x, 0, 0.45, 1, 12.7, 0.5, 15, ochreColor);
    if (i < 10) {
      for (const [windowY, windowHeight] of [
        [0.8, 1.2],
        [3, 3.5],
        [7.4, 4.2],
      ]) {
        const bayX = x + (facadeWidth - 1.4) / 20;
        mesh.box(bayX, windowY, 0.29, 2, windowHeight, 0.06, 15, whiteTrim);
        for (const offsetX of [-0.47, 0.47]) {
          for (let pane = 0; pane < (windowHeight > 2 ? 2 : 1); pane++) {
            mesh.box(
              bayX + offsetX,
              windowY + 0.1 + (pane * windowHeight) / 2,
              0.34,
              0.82,
              windowHeight / (windowHeight > 2 ? 2 : 1) - 0.2,
              0.04,
              18,
              [46, 54, 62],
            );
          }
        }
      }
    }
  }
};

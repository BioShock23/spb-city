import { vectorLength } from '../../shared/math/vector-length.ts';
import { addRoofFigure } from '../../shared/landmarks/statues.ts';
import { withPlacement } from '../../shared/landmarks/statues/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { archOutline } from './facade-kit/kit.ts';
import { addCarvedDoor } from './central-sights.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { QuadCorners } from '../tiles/tile-geometry.ts';

const exchangeX = -624.3;

const exchangeY = 494.2;

const exchangeTurn = 31;

const limestoneTrim = [226, 220, 204];

const exchangeWall = [255, 247, 226];

const exchangeGranite = [158, 150, 138];

const exchangeGlass = [46, 52, 60];

const exchangeRoof = [128, 140, 146];

const sculptureStone = [222, 216, 202];

/** выдавливает плоский контур в объём с боковыми гранями */
const addExtrudedOutline = (mesh: MeshBuilder, outline: number[][], backZ: number, frontZ: number, color: number[], material = 15) => {
  addFlatPolygon(mesh, outline, frontZ, color, material);
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i];
    const [nextX, nextY] = outline[(i + 1) % outline.length];
    const normalX = nextY - y;
    const normalY = x - nextX;
    const edgeLength = vectorLength(normalX, normalY);
    if (edgeLength < 0.01) {
      continue;
    }
    const sideVertex = (x: number, y: number, z: number, u: number) => mesh.addVertex(x, y, z, normalX, normalY, 0, material, color, u, z);
    mesh.addQuad(
      sideVertex(x, y, frontZ, 0),
      sideVertex(x, y, backZ, 0),
      sideVertex(nextX, nextY, backZ, edgeLength),
      sideVertex(nextX, nextY, frontZ, edgeLength),
    );
  }
};

/** полукруглое окно с клинчатыми камнями вокруг */
const addThermalWindow = (mesh: MeshBuilder, centerX: number, baseY: number, faceZ: number, radius: number, stoneCount: number, evenRadius: number, oddRadius: number, depth: number) => {
  const arcPoint = (distance: number, angle: number) => [centerX + Math.cos(angle) * distance, baseY + Math.sin(angle) * distance];
  const glassOutline = [];
  for (let i = 0; i <= 20; i++) {
    glassOutline.push(arcPoint(radius, (i / 20) * Math.PI));
  }
  addFlatPolygon(mesh, glassOutline, faceZ + 0.06, exchangeGlass, 18, [radius > 4 ? 14 : 4, radius > 4 ? 7 : 2]);
  for (const mullionShare of [-0.36, 0.36]) {
    addWallSlab(
      mesh,
      centerX + mullionShare * radius,
      baseY,
      radius * 0.1,
      Math.sqrt(1 - mullionShare * mullionShare) * radius,
      faceZ,
      faceZ + depth * 0.55,
      limestoneTrim,
    );
  }
  addWallSlab(mesh, centerX, baseY + radius * 0.42, radius * 1.8, radius * 0.06, faceZ, faceZ + depth * 0.45, limestoneTrim);
  for (let i = 0; i < stoneCount; i++) {
    const fromAngle = (i / stoneCount) * Math.PI + 0.006;
    const toAngle = ((i + 1) / stoneCount) * Math.PI - 0.006;
    const outerRadius = i & 1 ? oddRadius : evenRadius;
    const stone = [
      arcPoint(radius, fromAngle),
      arcPoint(outerRadius, fromAngle),
      arcPoint(outerRadius, (fromAngle + toAngle) / 2),
      arcPoint(outerRadius, toAngle),
      arcPoint(radius, toAngle),
    ];
    if (stoneCount < 14) {
      stone.push(arcPoint(radius, (fromAngle + toAngle) / 2));
    }
    addExtrudedOutline(
      mesh,
      stone,
      faceZ,
      faceZ + (i & 1 ? depth : depth * 0.86) + (i == stoneCount >> 1 ? depth * 0.25 : 0),
      limestoneTrim,
    );
  }
};

/** Биржа на стрелке: стилобат, колоннада, скульптуры, Нептун */
export function addStockExchange(mesh: MeshBuilder) {
  const useExchangeFrame = () => mesh.at(exchangeX, exchangeY, exchangeTurn);
  useExchangeFrame();
  mesh.box(0, 0, 0, 95.4, 3, 71, 2, exchangeGranite);
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      mesh
        .box(sideX * 51.1, 0, sideZ * 24.6, 6.8, 3, 9, 2, exchangeGranite)
        .box(sideX * 51.1, 3, sideZ * 24.6, 7.1, 0.28, 9.3, 2, exchangeGranite)
        .solid(sideX * 51.1, sideZ * 24.6, 6.8, 9);
    }
    for (let i = 0; i < 14; i++) {
      mesh.box(
        sideX * (47.7 + (13 - i) * 0.21),
        i * 0.2,
        0,
        (13 - i) * 0.42 + 0.84,
        0.22,
        40.2,
        16,
        i & 1 ? [150, 142, 130] : [158, 150, 138],
      );
    }
    mesh.box(0, 0, sideX * 38.9, 21, 3, 6.8, 2, exchangeGranite).solid(0, sideX * 38.9, 21, 6.8);
    for (const side of [1, -1]) {
      const topVertex = (x: number, y: number, z: number) => mesh.addVertex(side * x, y, sideX * z, 0, 1, 0, 2, exchangeGranite, x, z);
      const wallVertex = (x: number, y: number, z: number) => mesh.addVertex(side * x, y, sideX * z, 0, 0, sideX, 2, exchangeGranite, x, y);
      mesh.addQuad(
        ...((side * sideX > 0
          ? [topVertex(10.5, 3, 42.3), topVertex(33.4, 0.05, 42.3), topVertex(33.4, 0.05, 35.5), topVertex(10.5, 3, 35.5)]
          : [topVertex(10.5, 3, 35.5), topVertex(33.4, 0.05, 35.5), topVertex(33.4, 0.05, 42.3), topVertex(10.5, 3, 42.3)]) as QuadCorners),
      );
      mesh.addQuad(
        ...((side * sideX > 0
          ? [wallVertex(10.5, 0, 42.3), wallVertex(33.4, 0, 42.3), wallVertex(33.4, 0.05, 42.3), wallVertex(10.5, 3, 42.3)]
          : [wallVertex(33.4, 0, 42.3), wallVertex(10.5, 0, 42.3), wallVertex(10.5, 3, 42.3), wallVertex(33.4, 0.05, 42.3)]) as QuadCorners),
      );
    }
  }
  mesh.solid(0, 0, 95.4, 71);
  mesh
    .box(0, 3, 0, 81.6, 0.35, 57.4, 2, [176, 170, 160])
    .box(0, 3.35, 0, 68.6, 11, 44.4, 2, exchangeWall)
    .box(0, 3.35, 0, 69.2, 1.1, 45, 2, [166, 158, 144])
    .box(0, 13.3, 0, 69, 1.05, 44.8, 15, limestoneTrim);
  mesh
    .box(0, 14.35, 0, 80.4, 0.62, 56.2, 15, limestoneTrim)
    .box(0, 14.97, 0, 80.6, 0.72, 56.4, 15, limestoneTrim)
    .box(0, 15.69, 0, 80.9, 0.16, 56.7, 15, limestoneTrim)
    .box(0, 15.85, 0, 79.8, 1.35, 55.6, 15, [214, 206, 188])
    .box(0, 17.2, 0, 81.4, 0.2, 57.2, 15, limestoneTrim)
    .box(0, 17.4, 0, 83.2, 0.42, 59, 15, limestoneTrim)
    .box(0, 17.82, 0, 83.6, 0.2, 59.4, 15, limestoneTrim)
    .box(0, 18.02, 0, 80.2, 0.9, 56, 15, limestoneTrim);
  const rowZ = [-27.1, -21.15, -15.1, -9, -3.1, 2.9, 8.95, 14.95, 21.1, 27.1];
  const rowX = [-39.2, -33.4, -27.2, -21.2, -15.1, -9.1, -3.1, 2.9, 8.9, 14.95, 21.1, 27.1, 33.4, 39.2];
  const addColumn = (x: number, z: number) =>
    mesh
      .box(x, 3.35, z, 2.6, 0.28, 2.6, 15, limestoneTrim)
      .lathe(
        x,
        3.63,
        z,
        [
          [1.22, 0],
          [1.26, 0.12],
          [1.2, 0.24],
          [1.06, 0.3],
          [1.04, 0.4],
          [1.04, 3.4],
          [1, 4.6],
          [0.86, 9],
          [0.85, 9.2],
          [0.92, 9.24],
          [0.92, 9.34],
          [0.87, 9.38],
          [0.87, 9.62],
          [0.94, 9.66],
          [1.18, 10],
          [1.24, 10.12],
          [1.22, 10.22],
        ],
        15,
        limestoneTrim,
        {
          segments: 20,
        },
      )
      .box(x, 13.85, z, 2.6, 0.5, 2.6, 15, limestoneTrim);
  for (const x of rowX) {
    for (const side of [1, -1]) {
      addColumn(x, side * 27.1);
    }
  }
  for (const z of rowZ.slice(1, -1)) {
    for (const side of [1, -1]) {
      addColumn(side * 39.2, z);
    }
  }
  for (const side of [1, -1]) {
    for (const x of rowX.slice(1, -1)) {
      mesh.box(x, 13.75, side * 24.2, 1.3, 0.62, 4, 15, limestoneTrim);
    }
    for (const z of rowZ.slice(1, -1)) {
      mesh.box(side * 36.6, 13.75, z, 4.6, 0.62, 1.3, 15, limestoneTrim);
    }
  }
  {
    const outerRoof = [
      [40, 28],
      [-40, 28],
      [-40, -28],
      [40, -28],
    ];
    const innerRoof = [
      [34.2, 22.2],
      [-34.2, 22.2],
      [-34.2, -22.2],
      [34.2, -22.2],
    ];
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      const slopeNormal: Vec3 = [((outerRoof[i][0] + outerRoof[next][0]) / 2) * 0.1, 6, ((outerRoof[i][1] + outerRoof[next][1]) / 2) * 0.1];
      const roofVertex = (spot: number[], y: number, u: number, v: number) => mesh.addVertex(spot[0], y, spot[1], ...slopeNormal, 3, exchangeRoof, u, v);
      mesh.addQuad(
        roofVertex(outerRoof[next], 18.5, 0, 0),
        roofVertex(outerRoof[i], 18.5, 80, 0),
        roofVertex(innerRoof[i], 20.2, 74, 6),
        roofVertex(innerRoof[next], 20.2, 6, 6),
      );
    }
  }
  mesh
    .box(0, 18, 0, 68.4, 7.2, 44.2, 2, exchangeWall)
    .addPediment(0, 25.2, 0, 45.4, 5.4, 68.4, 2, exchangeWall, Math.PI / 2)
    .box(0, 28.6, 0, 18, 2.4, 8.6, 18, [96, 110, 120])
    .addPediment(0, 31, 0, 9.4, 1.6, 19, 15, exchangeRoof, Math.PI / 2);
  for (const face of [0, 1, 2, 3]) {
    const isLongSide = face & 1;
    const faceDistance = isLongSide ? 28.1 : 40.2;
    const halfLength = isLongSide ? 40.2 : 28.1;
    const atticDistance = isLongSide ? 34.3 : 22.2;
    const frontSign = face > 1 ? -1 : 1;
    mesh.at(exchangeX, exchangeY, exchangeTurn + face * 90);
    const friezeCount = isLongSide ? 19 : 27;
    const friezeStep = isLongSide ? 3.01 : 3.02;
    for (let i = 0; i < friezeCount; i++) {
      const x = (i - (friezeCount - 1) / 2) * friezeStep;
      for (const offset of [-0.34, 0, 0.34]) {
        addWallSlab(mesh, x + offset, 15.85, 0.25, 1.27, halfLength - 0.32, halfLength + 0.02, limestoneTrim);
      }
      addWallSlab(mesh, x, 17.06, 1.06, 0.14, halfLength - 0.32, halfLength + 0.06, limestoneTrim);
      addWallSlab(mesh, x, 15.52, 1, 0.17, halfLength + 0.2, halfLength + 0.33, limestoneTrim, 15, 5);
      addWallSlab(mesh, x, 17.24, 1.05, 0.17, halfLength + 0.4, halfLength + 1.25, limestoneTrim, 15, 5);
    }
    const addWindowBay = (x: number) => {
      for (const [y, height] of [
        [4.75, 4],
        [10.3, 2.3],
      ]) {
        for (const side of [1, -1]) {
          addWallSlab(mesh, x + side * 1.32, y - 0.1, 0.42, height + 0.2, atticDistance - 0.1, atticDistance + 0.24, limestoneTrim);
        }
        addWallSlab(mesh, x, y + height, 3.06, 0.42, atticDistance - 0.1, atticDistance + 0.26, limestoneTrim);
        addWallSlab(mesh, x, y - 0.4, 3.3, 0.32, atticDistance - 0.1, atticDistance + 0.4, limestoneTrim);
        addFlatPolygon(mesh, archOutline(x, y, 2.3, height), atticDistance + 0.05, exchangeGlass, 18, [2, height > 3 ? 4 : 2]);
      }
      addWallSlab(mesh, x, 9.35, 3.6, 0.26, atticDistance - 0.1, atticDistance + 0.62, limestoneTrim);
    };
    if (isLongSide) {
      for (const x of [-18, -12, -6, 6, 12, 18]) {
        addWindowBay(x);
      }
      addCarvedDoor(mesh, 0, 3.35, 3.3, 6.4, atticDistance, 4, limestoneTrim);
    } else {
      for (let i = 0; i < 11; i++) {
        addWindowBay((i - 5) * 6.02);
      }
    }
    if (!isLongSide) {
      for (let i = 0; i < 9; i++) {
        addThermalWindow(mesh, (i - 4) * 7, 20.5, 22.1, 1.9, 9, 2.5, 2.75, 0.34);
      }
      addWallSlab(mesh, 0, 24.55, 69, 0.3, 22, 22.5, limestoneTrim);
      addWallSlab(mesh, 0, 24.85, 69.4, 0.45, 22, 22.85, limestoneTrim);
      continue;
    }
    addThermalWindow(mesh, 0, 18.7, 34.2, 6.3, 17, 8.75, 9.5, 0.62);
    for (const side of [1, -1]) {
      for (const [beamDepth, beamHeight, drop] of [
        [35.12, 0.42, 0],
        [34.8, 0.4, 0.42],
        [34.5, 0.3, 0.82],
      ]) {
        const rake = [
          [23.1, 25.33 - drop - beamHeight],
          [23.1, 25.33 - drop],
          [0, 30.72 - drop],
          [0, 30.72 - drop - beamHeight],
        ].map(([x, y]) => [x * side, y]);
        addExtrudedOutline(mesh, side > 0 ? rake : rake.reverse(), 34.2, beamDepth, limestoneTrim);
      }
    }
    for (const side of [1, -1]) {
      addWallSlab(mesh, side * 21.2, 24.2, 2.8, 0.3, 34.2, 34.6, limestoneTrim);
      addWallSlab(mesh, side * 21.3, 24.5, 3.2, 0.42, 34.2, 34.95, limestoneTrim);
      for (let i = 0; i < 5; i++) {
        addWallSlab(mesh, side * (i & 1 ? 21.45 : 21.1), 18.95 + i * 1.05, i & 1 ? 1.5 : 2.2, 0.96, 34.2, 34.42, limestoneTrim);
      }
    }
    mesh.box(0, 18, 37.3, 15, 1.7, 4.4, 2, [255, 248, 230]).box(0, 19.7, 37.3, 15.5, 0.3, 4.9, 15, limestoneTrim);
    const groupY = 20;
    const groupZ = 37.5;
    const material = 15;
    const flags = {
      isLowDetail: 0,
    };
    mesh.hero(0, groupY + (frontSign > 0 ? 0.72 : 1.05), groupZ - 0.4, 2.75, Math.PI / 2, material, sculptureStone, {
      arm: 'up',
      beard: frontSign > 0,
      wreath: 1,
      cloth: 1,
      cloak: 1,
      ...flags,
    });
    if (frontSign > 0) {
      mesh.lathe(
        0,
        groupY,
        groupZ - 0.2,
        [
          [0.5, 0],
          [1.25, 0.25],
          [1.75, 0.8],
          [1.95, 1.45],
          [1.8, 1.45],
          [1.5, 0.85],
          [0.01, 0.7],
        ],
        material,
        sculptureStone,
        {
          segments: 18,
          scaleZ: 0.62,
        },
      );
      mesh.box(0, groupY, groupZ - 0.9, 1.6, 0.75, 1, material, sculptureStone);
      const mastTop: Vec3 = [-0.93, groupY + 6.35, groupZ + 0.02];
      mesh.bar(-0.93, groupY + 0.6, groupZ + 0.5, ...mastTop, 0.075, material, sculptureStone);
      mesh.bar(mastTop[0] - 0.42, mastTop[1], mastTop[2], mastTop[0] + 0.42, mastTop[1], mastTop[2], 0.07, material, sculptureStone);
      for (const prong of [-0.42, 0, 0.42]) {
        mesh.bar(
          mastTop[0] + prong,
          mastTop[1],
          mastTop[2],
          mastTop[0] + prong,
          mastTop[1] + 0.85,
          mastTop[2],
          0.07,
          material,
          sculptureStone,
          0.02,
        );
      }
      for (const side of [1, -1]) {
        withPlacement(mesh, side * 2.7, groupZ + 0.1, Math.PI / 2 - side * 0.5, () =>
          mesh.horse(-0.2, groupY - 0.25, 0, 1.45, 0.42, material, sculptureStone, flags),
        );
      }
    } else {
      mesh.box(0, groupY, groupZ - 0.4, 2.6, 1.05, 2.2, material, sculptureStone);
      mesh
        .bar(1.9, groupY + 0.2, groupZ + 0.6, 1.2, groupY + 3.6, groupZ - 0.1, 0.13, material, sculptureStone)
        .tube(
          [
            [0.9, groupY + 0.95, groupZ + 1, 0.05],
            [1.3, groupY + 0.45, groupZ + 0.9, 0.16],
            [1.95, groupY + 0.25, groupZ + 0.7, 0.2],
            [2.6, groupY + 0.55, groupZ + 0.5, 0.16],
            [2.95, groupY + 1.1, groupZ + 0.4, 0.05],
          ],
          material,
          sculptureStone,
          {
            segments: 7,
          },
        )
        .lathe(
          -2.1,
          groupY,
          groupZ + 0.5,
          [
            [0.5, 0],
            [0.62, 0.5],
            [0.5, 1],
            [0, 1],
          ],
          material,
          sculptureStone,
          {
            segments: 12,
          },
        );
      for (const side of [1, -1]) {
        addRoofFigure(mesh, side * 2.9, groupY, groupZ - 0.7, 2.2, material, sculptureStone, side > 0 ? 1 : 2, flags);
      }
    }
    for (const side of [1, -1]) {
      mesh.box(side * 5.6, groupY, groupZ - 0.3, 2.5, 0.95, 2, 37, sculptureStone);
      mesh.hero(side * 5.5, groupY + 1.05, groupZ - 0.2, 2, Math.PI / 2 - side * 0.75, material, sculptureStone, {
        seat: 1,
        beard: side < 0,
        robe: side > 0 ? 1 : 0,
        cloak: 1,
        arm: side > 0 ? 0 : 'up',
        cloth: 1,
        ...flags,
      });
      withPlacement(mesh, side * 6.7, groupZ + 0.5, 0, () =>
        mesh.lathe(
          0,
          groupY,
          0,
          [
            [0.2, 0],
            [0.42, 0.35],
            [0.36, 0.75],
            [0.16, 0.9],
            [0.26, 1.05],
          ],
          material,
          sculptureStone,
          {
            segments: 10,
          },
        ),
      );
    }
  }
  useExchangeFrame();
  return mesh;
}

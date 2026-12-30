import {
  addArchedDoor,
  addDentils,
  addGriffinEmblem,
  bankOchre,
  bankPlinth,
  bankRoof,
  bankWhite,
  bankYellow,
  emblemGold,
  letteringBronze,
} from '../../arches-and-bank.ts';
import { addBalustrade, addPediment, addWindow } from '../../facade-kit/kit.ts';
import { addInscription } from '../../../../shared/geometry/lettering.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { placeCampus, useCampusFrame } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** стены, карнизы и вальмовая крыша с трубами */
const addBody = (mesh: MeshBuilder) => {
  mesh
    .box(1.6, 0, -54.75, 46.8, 17.2, 20.7, 15, bankYellow)
    .box(2.15, 0, -66.4, 21.3, 17.2, 2.8, 15, bankYellow)
    .box(1.6, 0, -54.75, 47.2, 0.9, 21.1, 2, bankPlinth)
    .box(1.6, 6, -54.75, 47.3, 0.5, 21.2, 15, bankWhite)
    .box(1.6, 15.3, -54.75, 47.1, 0.22, 21, 15, bankWhite)
    .box(1.6, 16.45, -54.75, 48.4, 0.75, 22.3, 15, bankWhite)
    .box(2.15, 16.45, -66.6, 22.9, 0.75, 3.4, 15, bankWhite);
  const roofPoint = (x: number, y: number, z: number) => [1.6 + x, y, -54.75 + z];
  for (const side of [1, -1]) {
    mesh
      .face(
        [roofPoint(-24.2, 17.2, side * 11.15), roofPoint(24.2, 17.2, side * 11.15), roofPoint(13.5, 21.2, 0), roofPoint(-13.5, 21.2, 0)],
        [0, 1, 0],
        3,
        bankRoof,
      )
      .face(
        [
          roofPoint(side * 24.2, 17.2, -11.15),
          roofPoint(side * 24.2, 17.2, 11.15),
          roofPoint(side * 13.5, 21.2, 0),
          roofPoint(side * 13.5, 21.2, 0),
        ],
        [side * 0.4, 1, 0],
        3,
        bankRoof,
      );
  }
  for (const chimneyX of [-15, -6, 6, 15]) {
    mesh
      .box(1.6 + chimneyX, 18.6, -54.75 - 3.4, 1.8, 3.2, 1.1, 15, bankYellow)
      .box(1.6 + chimneyX, 21.8, -54.75 - 3.4, 2.05, 0.2, 1.35, 15, bankWhite);
  }
};

/** окна трёх этажей друг над другом */
const addWindowStack = (mesh: MeshBuilder, x: number, wallZ: number) => {
  addWindow(mesh, x, 1.6, 1.35, 2.2, wallZ, {
    sill: 1,
  });
  addWindow(mesh, x, 4.6, 1.7, 0.85, wallZ, {
    r: 0.85,
    segments: 6,
  });
  addWindow(mesh, x, 7.7, 1.4, 2.7, wallZ, {
    uv: [2, 5],
    sill: 1,
  });
  addWallSlab(mesh, x, 10.75, 2.3, 0.18, wallZ, wallZ + 0.34, bankWhite);
  addPediment(mesh, x, 10.93, 2.4, 0.6, wallZ, wallZ + 0.3, bankWhite);
  addWindow(mesh, x, 12.5, 1.35, 2.1, wallZ, {
    sill: 1,
  });
};

/** окна и руст по бокам от портика */
const addSideBays = (mesh: MeshBuilder) => {
  for (const side of [-1, 1]) {
    for (const offset of [10.95, 15.4, 19.85]) {
      addWindowStack(mesh, 1.6 + side * offset, -44.4);
    }
    addDentils(mesh, side > 0 ? 1.6 + 8.7 : 1.6 - 23.4, side > 0 ? 1.6 + 23.4 : 1.6 - 8.7, 16.2, -44.4);
    for (let y = 1.4; y < 5.9; y += 0.6) {
      addWallSlab(mesh, 1.6 + side * 16.2, y, 14.6, 0.05, -44.4, -44.4 + 0.03, bankOchre, 15, 0);
    }
  }
};

/** аркада под портиком: двери, арки, медальоны */
const addArcade = (mesh: MeshBuilder) => {
  for (let i = -2; i < 3; i++) {
    const x = 1.6 + i * 3.48;
    addWindow(mesh, x, 7.4, 1.4, 2.9, -44.4, {
      uv: [2, 5],
    });
    addWallSlab(mesh, x, 10.65, 2.3, 0.18, -44.4, -44.4 + 0.34, bankWhite);
    addPediment(mesh, x, 10.83, 2.4, 0.6, -44.4, -44.4 + 0.3, bankWhite);
    addWindow(mesh, x, 12.4, 1.35, 2.1, -44.4, {});
    if (Math.abs(i) < 2) {
      addArchedDoor(mesh, x, 0.5, 1.9, 3.9, -44.4);
    }
    const solidCount = mesh.solids.length;
    mesh.arch(x, 0, -40.35, 3.48, 6, 1, i && i % 2 == 0 ? 1.7 : 2.3, i % 2 == 0 && i ? 4.1 : 4.5, 15, bankYellow, {
      trimColor: i % 2 == 0 && i ? bankWhite : bankOchre,
    });
    mesh.solids.length = solidCount;
    if (i % 2 == 0 && i) {
      addWindow(mesh, x, 1.3, 1.5, 2.7, -40.6, {
        r: 0.75,
        segments: 8,
      });
    }
    addMedallion(mesh, x, 5.25, -39.8, 0.24, 0.3, bankWhite, 0.24, 8);
  }
  for (const side of [-1, 1]) {
    mesh.box(1.6 + side * 8.5, 0, -42.6, 0.45, 6, 3.7, 15, bankYellow);
    addWallSlab(mesh, 1.6 + side * 8.35, 6.45, 0.7, 8.6, -44.4, -44.4 + 0.3, bankWhite);
  }
  for (let y = 1.4; y < 4.4; y += 0.6) {
    for (let i = 0; i < 6; i++) {
      addWallSlab(mesh, 1.6 - 8.7 + i * 3.48, y, i % 5 ? 1 : 0.6, 0.05, -39.86, -39.82, bankOchre, 15, 0);
    }
  }
  mesh
    .box(1.6, 0, -40.4, 17.9, 0.5, 1.5, 2, bankPlinth)
    .box(1.6, 0, -39.3, 11.6, 0.18, 2, 2, bankPlinth)
    .box(1.6, 6, -42.1, 18, 0.45, 4.9, 15, bankWhite);
};

/** портик над аркадой: колонны, фронтон с грифонами, статуи */
const addPortico = (mesh: MeshBuilder) => {
  for (let i = 0; i < 6; i++) {
    const columnX = -6.5 + i * 3.24;
    mesh.shaft(columnX, 6.45, -40.5, 0.5, 8.6, 15, bankWhite, {
      cap: 1.25,
    });
    if (i < 5) {
      addBalustrade(mesh, columnX + 0.6, columnX + 2.64, 6.45, -40.45, bankWhite, 0.95, 0.3);
    }
  }
  mesh
    .box(1.6, 15.05, -42.3, 17.9, 1.4, 4.7, 15, bankYellow)
    .box(1.6, 15.05, -42.3, 18.1, 0.3, 4.9, 15, bankWhite)
    .box(1.6, 16.45, -42.3, 19.3, 0.75, 6.2, 15, bankWhite);
  addDentils(mesh, 1.6 - 8.9, 1.6 + 8.9, 16.2, -39.95);
  addInscription(mesh, 'ГОСУДАРСТВЕННЫЙ  ЭКОНОМИЧЕСКИЙ  УНИВЕРСИТЕТ', [1.6, 15.58, -39.9], [1, 0, 0], [0, 0, 1], 0.46, 15, letteringBronze);
  addPediment(mesh, 1.6, 17.2, 19.7, 3.7, -52, -39.05, bankWhite);
  addFlatPolygon(
    mesh,
    [
      [1.6 - 8.1, 17.2 + 0.4],
      [1.6 + 8.1, 17.2 + 0.4],
      [1.6, 17.2 + 3.15],
    ],
    -39,
    bankYellow,
  );
  addGriffinEmblem(mesh, 1.6, 17.2 + 0.65, -38.95, 1.7, emblemGold);
  for (const side of [1, -1]) {
    mesh.face(
      [
        [1.6 + side * 9.9, 17.2 + 0.05, -39.15],
        [1.6 + side * 9.9, 17.2 + 0.05, -51],
        [1.6, 17.2 + 3.76, -51],
        [1.6, 17.2 + 3.76, -39.15],
      ],
      [0, 1, 0],
      3,
      bankRoof,
    );
  }
  for (let i = -9; i < 10; i++) {
    if (i) {
      addWallSlab(mesh, 1.6 + i * 0.95, 17.2 + 3.5 - Math.abs(i) * 0.357 - 0.32, 0.4, 0.22, -39.05, -38.8, bankWhite, 15, 5);
    }
  }
  for (const [statueX, statueY] of [
    [1.6 - 9.1, 17.2],
    [1.6, 17.2 + 3.5],
    [1.6 + 9.1, 17.2],
  ]) {
    mesh.box(statueX, statueY, -40, 1, 0.7, 1, 15, bankWhite);
    mesh.man(statueX, statueY + 0.7, -40, 1.35, 15, bankWhite);
  }
};

/** окна задней и боковых стен */
const addRearWindows = (mesh: MeshBuilder) => {
  useCampusFrame(mesh, 180);
  for (const windowX of [-22.2, -17.6, 7.6 - 1.6 * 0 + 3.8, 16.1]) {
    addWindowStack(mesh, windowX, windowX < -13 || windowX > 9 ? 65.1 : 67.8);
  }
  for (const windowX of [-10.2, -6, -1.8, 2.4, 6.2]) {
    addWindowStack(mesh, windowX, 67.8);
  }
  for (const side of [-1, 1]) {
    placeCampus(mesh, 1.6 + side * 23.4, -49, side * 90);
    for (const windowX of [-2.2, 2.2]) {
      addWindowStack(mesh, windowX, 0);
    }
  }
};

/** главный корпус посреди двора */
export const addMainBuilding = (mesh: MeshBuilder) => {
  useCampusFrame(mesh);
  addBody(mesh);
  addSideBays(mesh);
  addArcade(mesh);
  addPortico(mesh);
  addRearWindows(mesh);
};

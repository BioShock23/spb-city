import {
  addArchedDoor,
  addDentils,
  addGriffinEmblem,
  bankPlinth,
  bankRoof,
  bankWhite,
  bankYellow,
  emblemGold,
  letteringBronze,
  wroughtIron,
} from '../../arches-and-bank.ts';
import { addColumn, addPediment, addWindow } from '../../facade-kit/kit.ts';
import { buildFacade } from '../../facade-kit/build-facade.ts';
import { addInscription } from '../../../../shared/geometry/lettering.ts';
import { addFlatPolygon, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addRustication, placeCampus, toWorldPath } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec, FloorRow } from '../../facade-kit/build-facade.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';

const centerStyle = {
  wallHeight: 15.4,
  wallColor: bankYellow,
  back: 13,
  roof: bankRoof,
  plinth: [0.9, bankPlinth],
  belt: [
    [8.35, 0.3, 0.16],
    [8.65, 0.35, 0.55],
    [13.6, 0.22, 0.12],
    [14.85, 0.55, 0.65],
  ],
} satisfies FacadeSpec;
const upperFloors = [
  [6.1, 1.25, 1.35],
  [9.9, 1.4, 2.6, 0, 't'],
] satisfies FloorRow[];

/** крыло сбоку от портика с частью вывески */
const addPortalWing = (mesh: MeshBuilder, wingStart: Vec2, wingEnd: Vec2, signText: string) => {
  const facade = buildFacade(mesh, toWorldPath([wingStart, wingEnd]), {
    ...centerStyle,
    bayWidth: 3.6,
    floorRows: [[1.6, 1.25, 2.6], ...upperFloors],
    hasBalustrade: 1,
  });
  addRustication(facade, 0.4, 1.5, 8.2, 0.62);
  addRustication(facade, 0.4, 9.4, 13.4, 0.42);
  facade.go(facade.totalLength / 2);
  addDentils(mesh, -facade.totalLength / 2, facade.totalLength / 2, 8.42, 0.55);
  addDentils(mesh, -facade.totalLength / 2, facade.totalLength / 2, 14.6, 0.5);
  addInscription(mesh, signText, [0, 13.98, 0.46], [1, 0, 0], [0, 0, 1], 0.62, 15, letteringBronze);
};

/** портик в середине: колонны, окна, фронтон с грифонами */
const addPortico = (mesh: MeshBuilder) => {
  const middleFacade = buildFacade(
    mesh,
    toWorldPath([
      [8.3, -151.9],
      [-6.3, -151.9],
    ]),
    {
      ...centerStyle,
      bayWidth: 4.7,
      floorRows: upperFloors,
      startMargin: 0.2,
      endMargin: 0.2,
    },
  );
  addRustication(middleFacade, 0.4, 1.5, 8.2, 0.62);
  addRustication(middleFacade, 0.4, 9.4, 13.4, 0.42);
  placeCampus(mesh, 1, -151.9, 180);
  addDentils(mesh, -7.3, 7.3, 8.42, 0.55);
  addDentils(mesh, -7.3, 7.3, 14.6, 0.5);
  for (const columnX of [-6.75, -2.85, -1.95, 1.95, 2.85, 6.75]) {
    addColumn(mesh, columnX, 9, 0.75, 0.34, 4.6, bankWhite, bankWhite, 8);
  }
  addWallSlab(mesh, 0, 13.6, 14.6, 0.92, 0.4, 1.15, bankWhite);
  for (const side of [-1, 1]) {
    addWindow(mesh, side * 2.35, 5.9, 0.8, 1.6, 0.4, {
      r: 0.4,
    });
    addWallSlab(mesh, side * 2.35, 5.8, 0.82, 1.8, 0.4, 0.62, bankWhite);
    addPediment(mesh, side * 2.35, 7.75, 1.3, 0.35, 0.4, 0.7, bankWhite);
  }
  addInscription(mesh, 'ЭКОНОМИЧЕСКИЙ', [0, 14.06, 1.17], [1, 0, 0], [0, 0, 1], 0.62, 15, letteringBronze);
  addPediment(mesh, 0, 15.4, 15.9, 3.1, -0.6, 1.15, bankWhite);
  addFlatPolygon(
    mesh,
    [
      [-6.6, 15.72],
      [6.6, 15.72],
      [0, 18.05],
    ],
    1.19,
    bankYellow,
  );
  addGriffinEmblem(mesh, 0, 15.95, 1.24, 1.5, emblemGold);
  mesh.box(0, 15.4, -1.6, 14.8, 2.7, 1.8, 15, bankYellow).box(0, 18.1, -1.6, 15.2, 0.25, 2.2, 15, bankWhite);
};

/** двери и железный козырёк с фонарями, стоят в координатах портика */
const addEntranceCanopy = (mesh: MeshBuilder) => {
  for (const windowX of [-4.4, 0, 4.4]) {
    addArchedDoor(mesh, windowX, 0.75, 2, 4.1, 0.4);
  }
  mesh.box(0, 0, 1.3, 14, 0.35, 2.6, 2, bankPlinth).box(0, 0.35, 0.9, 13, 0.35, 1.6, 2, bankPlinth);
  mesh.box(0, 5.25, 1.6, 12.6, 0.12, 2.6, 23, wroughtIron);
  for (let i = 0; i <= 20; i++) {
    addWallSlab(mesh, -6.2 + i * 0.62, 5, 0.3, 0.27, 2.85, 2.9, wroughtIron, 23, 0);
  }
  for (const bracketX of [-6, -2.2, 2.2, 6]) {
    mesh
      .bar(bracketX, 5.25, 2.6, bracketX, 3.9, 0.45, 0.05, 23, wroughtIron)
      .bar(bracketX, 3.2, 0.5, bracketX, 5.2, 0.5, 0.05, 23, wroughtIron);
  }
  for (const side of [-1, 1]) {
    mesh
      .bar(side * 2.2, 5, 1.6, side * 2.2, 4.75, 1.6, 0.02, 23, wroughtIron)
      .ball(side * 2.2, 4.6, 1.6, 0.17, 0.2, 0.17, 19, [255, 226, 170], 8);
  }
};

/** фасад со стороны канала Грибоедова */
export const addCanalFront = (mesh: MeshBuilder) => {
  addPortalWing(mesh, [19.5, -149.9], [8.2, -151.5], 'ГОСУДАРСТВЕННЫЙ');
  addPortalWing(mesh, [-6.2, -151.5], [-17.5, -149.9], 'УНИВЕРСИТЕТ');
  addPortico(mesh);
  addEntranceCanopy(mesh);
};

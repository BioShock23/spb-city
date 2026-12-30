import { addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import {
  PI,
  cos,
  palaceColumns,
  palaceWindows,
  placeAtEastFacade,
  placeAtFacade,
  placeAtWestFacade,
  plinthStone,
  rotundaX,
  rotundaZ,
  sin,
  whiteStone,
} from '../../shared/landmarks/elagin-palace.ts';
import type { MeshBuilder, Color } from '../../shared/geometry/mesh-builder.ts';

const palaceWhite = [226, 226, 221];

const palaceGlass = [46, 52, 60];

const palaceRoof = [196, 202, 204];

const addFanlight = (mesh: MeshBuilder, x: number, y: number, radius: number, z: number, color: number[], material: number) => {
  for (let i = 0; i < 8; i++) {
    const fromAngle = (i * PI) / 8;
    const toAngle = fromAngle + PI / 8;
    mesh.indices.push(
      mesh.addVertex(x, y, z, 0, 0, 1, material, color, 0, 0),
      mesh.addVertex(x + cos(fromAngle) * radius, y + sin(fromAngle) * radius, z, 0, 0, 1, material, color, 0, 0),
      mesh.addVertex(x + cos(toAngle) * radius, y + sin(toAngle) * radius, z, 0, 0, 1, material, color, 0, 0),
    );
  }
};

const addStuccoBlock = (mesh: MeshBuilder, x: number, y: number, z: number, width: number, height: number, depth: number, color: number[]) => mesh.box(x, y, z, width, height, depth, 15, color);

/** Елагин дворец: корпус, купол ротонды, колонны и окна */
export function addElaginPalace(mesh: MeshBuilder) {
  placeAtEastFacade(mesh);
  mesh.box(0, 0, -13.2, 49.6, 2, 30, 2, plinthStone);
  addStuccoBlock(mesh, 0, 2, -13.8, 30, 10, 22.4, palaceWhite);
  for (const side of [1, -1]) {
    addStuccoBlock(mesh, side * 19, 2, -13.45, 8.2, 10, 26.9, palaceWhite);
    mesh.box(side * 19, 12, -13.45, 9, 0.45, 27.7, 15, whiteStone).box(side * 19, 12.4, -13.45, 8.4, 0.3, 27, 17, palaceRoof);
  }
  mesh.box(0, 12, -13.8, 30, 0.45, 24.2, 15, whiteStone).box(0, 12.4, -13.8, 30, 0.25, 23.4, 17, palaceRoof);
  addStuccoBlock(mesh, 0, 12.6, -13.5, 24.6, 4, 19, palaceWhite);
  mesh.box(0, 16.5, -13.5, 25.6, 0.4, 20, 15, whiteStone).box(0, 16.9, -13.5, 24.6, 0.12, 19, 17, palaceRoof);
  for (const side of [1, -1]) {
    mesh.box(side * 4.4, 16.9, -19, 1.5, 1.7, 1.5, 15, whiteStone);
  }
  mesh
    .lathe(
      rotundaX,
      2,
      rotundaZ,
      [
        [5.9, 0],
        [5.9, 8.5],
        [7.05, 8.5],
        [7.05, 9.6],
        [7.5, 9.95],
        [7.5, 10.25],
        [6.2, 10.4],
        [6.2, 14.2],
        [6.9, 14.55],
        [6.9, 14.9],
        [5.8, 15],
        [5.8, 16.1],
        [6.15, 16.3],
        [6.15, 16.6],
      ],
      15,
      whiteStone,
      {
        segments: 40,
      },
    )
    .dome(rotundaX, 18.6, rotundaZ, 6.05, 3.1, 3, [214, 218, 220], {
      segments: 40,
    })
    .lathe(
      rotundaX,
      21.6,
      rotundaZ,
      [
        [0.5, 0],
        [0.4, 0.4],
        [0.05, 0.5],
        [0.04, 2.6],
        [0, 2.7],
      ],
      23,
      [120, 122, 120],
      {
        segments: 6,
      },
    )
    .lathe(
      rotundaX,
      0,
      rotundaZ,
      [
        [9.1, 0],
        [9.1, 2],
        [0, 2.01],
      ],
      2,
      plinthStone,
      {
        segments: 40,
      },
    );
  for (const placeFacade of [placeAtEastFacade, placeAtWestFacade]) {
    for (const side of [1, -1]) {
      placeFacade(mesh);
      mesh.box(side * 19, 10.4, 0.9, 9.4, 1.55, 1.9, 15, whiteStone).addPediment(side * 19, 11.95, 0.5, 10, 2.1, 2.9, 15, whiteStone);
    }
  }
  placeAtWestFacade(mesh);
  mesh
    .box(0, 10.4, 1.6, 19.4, 1.55, 3.6, 15, whiteStone)
    .box(0, 11.95, 1.7, 20, 0.35, 4, 15, whiteStone)
    .box(0, 12.3, 1.5, 19, 1.3, 3, 15, whiteStone)
    .box(0, 0, 4, 20, 2, 8.4, 2, plinthStone);
  for (const [face, columnX, columnZ] of palaceColumns) {
    placeAtFacade(mesh, face);
    mesh.box(columnX, 2, columnZ, 0.5, 8.5, 0.5, 15, whiteStone);
  }
  let lastFace: string | number = 0;
  for (const [face, x, y, width, height, z, isArched] of palaceWindows) {
    if (face != lastFace) {
      placeAtFacade(mesh, (lastFace = face));
    }
    addWallSlab(mesh, x, y - 0.18, width + 0.44, height + (isArched ? 0.18 : 0.4), z - 0.1, z + 0.09, whiteStone, 15, 7);
    ((material, color: Color, alpha, glassZ) =>
      mesh.addQuad(
        mesh.addVertex(x - width / 2, y, glassZ, 0, 0, 1, material, color, x - width / 2, y, alpha),
        mesh.addVertex(x + width / 2, y, glassZ, 0, 0, 1, material, color, x + width / 2, y, alpha),
        mesh.addVertex(x + width / 2, y + height, glassZ, 0, 0, 1, material, color, x + width / 2, y + height, alpha),
        mesh.addVertex(x - width / 2, y + height, glassZ, 0, 0, 1, material, color, x - width / 2, y + height, alpha),
      ))(18, palaceGlass, 191, z + 0.11);
    if (isArched) {
      addFanlight(mesh, x, y + height, width / 2 + 0.24, z + 0.09, whiteStone, 15);
      addFanlight(mesh, x, y + height, width / 2, z + 0.11, palaceGlass, 18);
    }
  }
  placeAtEastFacade(mesh);
  for (let i = -3; i < 4; i++) {
    const angle = i * 0.42;
    const addCurvedWindow = (radius: number, y: number, width: number, height: number, color: number[], material: number) => {
      const curvedPoint = (across: number, pointY: number) => {
        const pointAngle = angle + across / radius;
        return mesh.addVertex(
          rotundaX + sin(pointAngle) * radius,
          pointY,
          rotundaZ + cos(pointAngle) * radius,
          sin(pointAngle),
          0,
          cos(pointAngle),
          material,
          color,
          across,
          pointY,
          material == 18 ? 191 : 255,
        );
      };
      mesh.addQuad(
        curvedPoint(-width / 2, y),
        curvedPoint(width / 2, y),
        curvedPoint(width / 2, y + height),
        curvedPoint(-width / 2, y + height),
      );
    };
    addCurvedWindow(5.96, 2.05, 1.4, 4, palaceGlass, 18);
    addCurvedWindow(5.96, 8.4, 1.3, 1.8, palaceGlass, 18);
    addCurvedWindow(6.27, 13.2, 1.35, 2.4, palaceGlass, 18);
  }
  mesh.solid(0, -13.2, 49.6, 30).round(rotundaX, rotundaZ, 9.2);
  placeAtWestFacade(mesh);
  mesh.solid(0, 4, 20, 8.4);
}

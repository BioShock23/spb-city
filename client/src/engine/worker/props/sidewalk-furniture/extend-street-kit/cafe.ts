import { foliageGreens, ironColor, umbrellaPalettes } from './colors.ts';
import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { SubTileMeshBuilder } from '../../../tiles/tile-geometry.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** полосатый зонт или навес с юбкой */
const createUmbrella =
  (builder: SubTileMeshBuilder) =>
  (x: number, y: number, z: number, radius: number, rise: number, colorA: number[], colorB: number[], segments = 8, material = 9) => {
    for (let i = 0; i < segments; i++) {
      const fromAngle = (i / segments) * 2 * Math.PI;
      const toAngle = ((i + 1) / segments) * 2 * Math.PI;
      const midAngle = (fromAngle + toAngle) / 2;
      const color = i & 1 ? colorA : colorB;
      const cosMid = Math.cos(midAngle);
      const sinMid = Math.sin(midAngle);
      const umbrellaVertex = (angle: number, vertexRadius: number, vertexZ: number, normalUp = 0.8) =>
        builder.addVertex(
          x + Math.cos(angle) * vertexRadius,
          vertexZ,
          -(y + Math.sin(angle) * vertexRadius),
          material,
          cosMid * 0.6,
          normalUp,
          -sinMid * 0.6,
          ...(color as Vec3),
        );
      builder.quad(
        umbrellaVertex(fromAngle, radius, z),
        umbrellaVertex(toAngle, radius, z),
        umbrellaVertex(toAngle, 0.05, z + rise),
        umbrellaVertex(fromAngle, 0.05, z + rise),
      );
      builder.quad(
        umbrellaVertex(fromAngle, radius, z - 0.2, 0.1),
        umbrellaVertex(toAngle, radius, z - 0.2, 0.1),
        umbrellaVertex(toAngle, radius, z, 0.1),
        umbrellaVertex(fromAngle, radius, z, 0.1),
      );
    }
  };

/** стул, место на нём запоминается для посетителей */
const createChair =
  ({ builder, kit, addBox, addFineDetail, addBar }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, color: number[], material: number) => {
    const frame = localFrame(x, y, yaw);
    (kit.seats ||= []).push(x, y, z, -yaw);
    addBox(builder, x, y, z + 0.42, yaw, 0.2, 0.2, 0.04, color, material);
    addBox(builder, ...frame(0, -0.19), z + 0.46, yaw, 0.2, 0.02, 0.42, color, material);
    addFineDetail(() => {
      for (const legAlong of [-0.17, 0.17]) {
        addBar([...frame(legAlong, 0.17), z], [...frame(legAlong, -0.17), z + 0.44], 0.012, ironColor, material);
        addBar([...frame(legAlong, -0.2), z], [...frame(legAlong, 0.15), z + 0.43], 0.012, ironColor, material);
      }
    });
  };

/** уличное кафе: столики под зонтами, ящики с цветами, гирлянда */
export const createCafe = (drawing: StreetDrawing) => {
  const { builder, kit, addBox, addCylinder, addFineDetail, addBar, addFoliage } = drawing;
  const addUmbrella = createUmbrella(builder);
  const addChair = createChair(drawing);
  return (x: number, y: number, z: number, yaw: number, seed: number, tableCount = 2) => {
    const frame = localFrame(x, y, yaw);
    const [umbrellaColorA, umbrellaColorB] = umbrellaPalettes[(seed * 4) | 0];
    const chairColor = (seed * 13) % 1 < 0.5 ? [150, 96, 54] : [52, 58, 60];
    const halfSpan = (tableCount * 2.3) / 2;
    for (let i = 0; i < tableCount; i++) {
      const along = (i - (tableCount - 1) / 2) * 2.3;
      const roll = (seed * (i + 3) * 7) % 1;
      const tableSpot = frame(along, 0.1);
      addCylinder(...tableSpot, z + 0.72, 0.36, 0.36, 0.03, 10, [226, 218, 204], 29);
      addCylinder(...tableSpot, z, 0.03, 0.03, 0.72, 5, ironColor, 29, 0);
      addCylinder(...tableSpot, z, 0.2, 0.05, 0.05, 6, ironColor, 29, 0);
      addChair(...frame(along - 0.68, 0.1 + 0.1 * roll), z, yaw - Math.PI / 2 + 0.3 * (roll - 0.5), chairColor, 29);
      addChair(...frame(along + 0.68, 0.1 - 0.1 * roll), z, yaw + Math.PI / 2 + 0.4 * (roll - 0.5), chairColor, 29);
      if (roll > 0.4) {
        addChair(...frame(along + 0.1, -0.62), z, yaw + 0.3 * roll, chairColor, 29);
      }
      if (roll < 0.7) {
        addFineDetail(() => {
          addCylinder(...frame(along + 0.12, 0.18), z + 0.75, 0.04, 0.035, 0.1, 5, [240, 240, 236], 29);
          addCylinder(...frame(along - 0.14, 0), z + 0.75, 0.03, 0.02, 0.2, 5, [70, 110, 70], 29);
        });
      }
      if (!(tableCount < 3)) {
        i != 1;
      }
      addCylinder(...tableSpot, z, 0.025, 0.025, 2.55, 5, [210, 206, 196], 29, 0);
      addUmbrella(...tableSpot, z + 2.2, 1.28, 0.5, umbrellaColorA, umbrellaColorB, 8, 29);
    }
    for (const side of [-1, 1]) {
      const planterSpot = frame(side * (halfSpan + 0.25), 0);
      addBox(builder, ...planterSpot, z, yaw + Math.PI / 2, 0.75, 0.16, 0.55, seed < 0.5 ? [96, 70, 48] : [58, 62, 64], 29);
      for (let k = -1; k < 2; k++) {
        addFoliage(
          ...frame(side * (halfSpan + 0.25), k * 0.46),
          z + 0.5,
          0.17,
          0.3,
          foliageGreens[(k + 4 + ((seed * 9) | 0)) % 3],
          29,
          seed + k,
          5,
        );
      }
      for (const across of [-0.36, 0.36]) {
        const flowerSpot = frame(side * (halfSpan + 0.25), across);
        (kit.vases ||= []).push(flowerSpot[0], -flowerSpot[1], z + 0.52, 0.4, (seed * 5 + across + side * 0.2 + 1) % 1);
      }
    }
    const garland: number[][] = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const along = (t * 2 - 1) * (halfSpan + 0.25);
      garland.push([...frame(along, -0.95), z + 2.75 - 0.35 * Math.sin(((t * 3) % 1) * Math.PI)]);
    }
    for (const side of [-1, 1]) {
      addBar([...frame(side * (halfSpan + 0.25), -0.95), z], [...frame(side * (halfSpan + 0.25), -0.95), z + 2.8], 0.018, ironColor, 29);
    }
    addFineDetail(() => {
      for (let k = 0; k < 12; k++) {
        addBar(garland[k], garland[k + 1], 0.008, ironColor, 29);
        if (k) {
          addCylinder(garland[k][0], garland[k][1], garland[k][2] - 0.15, 0.045, 0.06, 0.13, 6, [255, 196, 110], 34);
        }
      }
    });
  };
};

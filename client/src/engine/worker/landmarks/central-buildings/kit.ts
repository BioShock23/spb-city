import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Facade } from '../facade-kit/build-facade.ts';

export const darkGlassColor = [40, 46, 54];

export const stuccoWhite = [236, 233, 222];

export const bronzeDark = [46, 46, 42];

export const graniteRed = [142, 116, 104];

export const wroughtIronColor = [34, 36, 36];

export const addRailingPanel = (mesh: MeshBuilder, fromX: number, toX: number, baseY: number, z: number, railHeight: number, color = wroughtIronColor) => {
  const vertex = (x: number, y: number, facing: number) => mesh.addVertex(x, baseY + y, z, 0, 0, facing, 10, color, x - fromX, y, Math.round(railHeight * 20));
  mesh.addQuad(vertex(fromX, 0, 1), vertex(toX, 0, 1), vertex(toX, railHeight, 1), vertex(fromX, railHeight, 1));
  mesh.addQuad(vertex(toX, 0, -1), vertex(fromX, 0, -1), vertex(fromX, railHeight, -1), vertex(toX, railHeight, -1));
};

/** фонарный торшер с ярусами изогнутых рожков */
export function addLampCandelabrum(mesh: MeshBuilder, x: number, z: number, postHeight: number, tiers: number[][], postColor: number[], scale = 1) {
  const addLantern = (lx: number, ly: number, lz: number) =>
    mesh
      .lathe(
        lx,
        ly,
        lz,
        [
          [0.1 * scale, 0],
          [0.27 * scale, 0.62 * scale],
        ],
        19,
        [240, 226, 190],
        {
          segments: 6,
        },
      )
      .lathe(
        lx,
        ly + 0.62 * scale,
        lz,
        [
          [0.36 * scale, 0],
          [0.3 * scale, 0.12 * scale],
          [0.12 * scale, 0.36 * scale],
          [0.1 * scale, 0.5 * scale],
          [0.01, 0.72 * scale],
        ],
        23,
        postColor,
        {
          segments: 6,
        },
      );
  mesh.lathe(
    x,
    0,
    z,
    [
      [0.62 * scale, 0],
      [0.62 * scale, 0.35],
      [0.42 * scale, 0.55],
      [0.3 * scale, 1.2],
      [0.36 * scale, 1.35],
      [0.2 * scale, 1.6],
      [0.15 * scale, postHeight * 0.55],
      [0.24 * scale, postHeight * 0.57],
      [0.13 * scale, postHeight * 0.6],
      [0.1 * scale, postHeight - 0.15],
      [0.2 * scale, postHeight],
    ],
    23,
    postColor,
    {
      segments: 8,
    },
  );
  addLantern(x, postHeight, z);
  for (const [armY, armReach, armCount, startAngle] of tiers) {
    for (let i = 0; i < armCount; i++) {
      const angle = startAngle + (i * 6.2832) / armCount;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      mesh
        .bar(
          x,
          armY - 0.45 * scale,
          z,
          x + cosA * armReach * 0.6,
          armY - 0.5 * scale,
          z + sinA * armReach * 0.6,
          0.07 * scale,
          23,
          postColor,
        )
        .bar(
          x + cosA * armReach * 0.6,
          armY - 0.5 * scale,
          z + sinA * armReach * 0.6,
          x + cosA * armReach,
          armY,
          z + sinA * armReach,
          0.06 * scale,
          23,
          postColor,
        );
      addLantern(x + cosA * armReach, armY, z + sinA * armReach);
    }
  }
  return mesh;
}

export const addPilasters = (mesh: MeshBuilder, facade: Facade, pilasterWidth: number, baseY: number, pilasterHeight: number, wallZ: number, color: number[], hasEnds = 1) => {
  const bayOffsets = facade.at;
  const addAt = (offset: number) => {
    facade.go(offset);
    addWallSlab(mesh, 0, baseY, pilasterWidth, pilasterHeight, wallZ, wallZ + 0.22, color);
  };
  for (let i = 1; i < bayOffsets.length; i++) {
    if (bayOffsets[i] - bayOffsets[i - 1] < 6) {
      addAt((bayOffsets[i] + bayOffsets[i - 1]) / 2);
    }
  }
  if (hasEnds) {
    addAt(pilasterWidth / 2 + 0.05);
    addAt(facade.totalLength - pilasterWidth / 2 - 0.05);
  }
};

export const ivoryWhite = [224, 222, 212];

export const spireGold = [255, 190, 70];

export const windowSlate = [44, 50, 58];

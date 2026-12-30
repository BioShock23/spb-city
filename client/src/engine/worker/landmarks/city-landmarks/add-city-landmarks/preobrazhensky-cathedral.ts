import { plasterWhite, lampGold } from './colors.ts';
import { pedestalGranite } from '../kit.ts';
import { addColumnShaft } from '../../../../shared/landmarks/statues.ts';
import { addMedallion } from '../../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** Преображенский собор с оградой из пушек */
export function addPreobrazhenskyCathedral(mesh: MeshBuilder) {
  mesh.at(2046.4, 443.1, 178.3);
  const cathedralCream = [226, 214, 184];
  const domeGreen = [74, 94, 88];
  const addWindowRow = (startX: number, y: number, startZ: number, stepX: number, stepZ: number, count: number, windowWidth: number, windowHeight: number, style: { hasPediment?: Flag } = {}) => {
    for (let i = 0; i < count; i++) {
      const x = startX + stepX * i;
      const z = startZ + stepZ * i;
      const glassSize: Vec3 = stepZ ? [0.16, windowHeight, windowWidth] : [windowWidth, windowHeight, 0.16];
      const frameSize: Vec3 = stepZ ? [0.1, windowHeight + 0.5, windowWidth + 0.5] : [windowWidth + 0.5, windowHeight + 0.5, 0.1];
      mesh.box(x, y - 0.25, z, ...frameSize, 15, plasterWhite).box(x, y, z, ...glassSize, 18, [40, 46, 54]);
      if (style.hasPediment) {
        mesh.addPediment(x, y + windowHeight + 0.45, z, windowWidth + 1.1, 0.6, 0.5, 15, plasterWhite, stepZ ? Math.PI / 2 : 0);
      }
    }
  };
  mesh
    .box(0, 0, 0, 43, 1, 33, 2, pedestalGranite)
    .box(0, 1, 0, 36, 15, 18, 15, cathedralCream)
    .box(-2, 1, 0, 20, 15, 31, 15, cathedralCream)
    .box(0, 16, 0, 37.2, 1.1, 19.2, 15, plasterWhite)
    .box(-2, 16, 0, 21.2, 1.1, 32.2, 15, plasterWhite)
    .box(-2, 17.1, 0, 24, 1.4, 20, 15, cathedralCream);
  for (let i = 0; i < 4; i++) {
    addColumnShaft(mesh, 20.4, 1, -6.6 + i * 4.4, 0.8, 12.4, 15, plasterWhite, {
      isFluted: 1,
    });
  }
  for (let i = 0; i < 22; i++) {
    mesh.box(21.72, 14.75, (i - 10.5) * 0.82, 0.3, 0.4, 0.42, 15, plasterWhite);
  }
  mesh.at(2046.4, 443.1, 268.3);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const rayLength = i & 1 ? 1.15 : 1.5;
    const sinA = Math.sin(angle);
    mesh.bar(
      Math.cos(angle) * 0.62,
      16.85 + sinA * 0.62,
      21.64,
      Math.cos(angle) * rayLength * (1 + 0.5 * Math.abs(Math.cos(angle))),
      16.85 + sinA * rayLength * 0.85,
      21.62,
      0.045,
      11,
      lampGold,
    );
  }
  mesh.indices.push(
    ...[
      [-0.62, 16.42],
      [0.62, 16.42],
      [0, 17.5],
    ].map(([x, y]) => mesh.addVertex(x, y, 21.7, 0, 0, 1, 11, lampGold, x, y)),
  );
  addMedallion(mesh, 0, 16.76, 21.72, 0.22, 0.13, plasterWhite, 0.08, 10);
  mesh.at(2046.4, 443.1, 178.3);
  mesh.box(18.05, 1, 0, 0.3, 7.2, 3.3, 15, plasterWhite).box(18.2, 1, 0, 0.2, 6.4, 2.3, 15, [92, 62, 42]);
  for (const z of [-6.8, 6.8]) {
    mesh.box(18.05, 3.4, z, 0.25, 6, 2.6, 15, plasterWhite).box(18.18, 3.8, z, 0.2, 5.2, 1.8, 18, [52, 58, 68]);
  }
  for (const z of [-6.8, 0, 6.8]) {
    mesh.box(18.05, 10.8, z, 0.25, 2.7, 2.7, 15, plasterWhite).box(18.18, 11.2, z, 0.2, 1.9, 1.9, 18, [52, 58, 68]);
  }
  for (const z of [-12.4, 12.4]) {
    mesh
      .box(8.05, 3.4, z, 0.25, 6, 2.8, 15, plasterWhite)
      .box(8.18, 3.8, z, 0.2, 5.2, 2, 18, [52, 58, 68])
      .box(8.05, 10.8, z, 0.25, 2.7, 2.8, 15, plasterWhite)
      .box(8.18, 11.2, z, 0.2, 1.9, 2, 18, [52, 58, 68]);
  }
  for (const z of [-8.7, 8.7]) {
    mesh.box(17.9, 1, z, 0.8, 15, 0.9, 15, plasterWhite);
  }
  for (const z of [-15.2, -9.6, 9.6, 15.2]) {
    mesh.box(8, 1, z, 0.7, 15, 0.8, 15, plasterWhite);
  }
  mesh.box(19.6, 13.4, 0, 4, 1.8, 18, 15, plasterWhite).addPediment(19.6, 15.2, 0, 18.4, 4.2, 4, 15, cathedralCream, Math.PI / 2);
  addWindowRow(18.06, 4.4, -6.6, 0, 4.4, 4, 1.8, 4.6);
  for (const side of [1, -1]) {
    addWindowRow(-8.4, 3.4, side * 15.55, 4.2, 0, 4, 1.8, 4.4, {
      hasPediment: 1,
    });
    addWindowRow(-8.4, 10.6, side * 15.55, 4.2, 0, 4, 1.6, 2.6);
    addWindowRow(10.6, 3.4, side * 9.05, 3.6, 0, 2, 1.6, 4.4, {
      hasPediment: 1,
    });
  }
  const addDomedDrum = (x: number, z: number, radius: number, drumHeight: number, windowCount: number) => {
    mesh.lathe(
      x,
      17,
      z,
      [
        [radius, 0],
        [radius, drumHeight],
        [radius * 1.12, drumHeight + 0.3],
        [radius * 1.12, drumHeight + 0.9],
      ],
      15,
      cathedralCream,
      {
        segments: 28,
      },
    );
    for (let i = 0; i < windowCount; i++) {
      const angle = ((i + 0.5) / windowCount) * Math.PI * 2;
      mesh
        .bar(
          x + Math.cos(angle) * (radius + 0.02),
          19,
          z + Math.sin(angle) * (radius + 0.02),
          x + Math.cos(angle) * (radius + 0.02),
          17 + drumHeight - 1.2,
          z + Math.sin(angle) * (radius + 0.02),
          radius * 0.13,
          18,
          [40, 46, 54],
        )
        .bar(
          x + Math.cos(angle + Math.PI / windowCount) * (radius + 0.12),
          17,
          z + Math.sin(angle + Math.PI / windowCount) * (radius + 0.12),
          x + Math.cos(angle + Math.PI / windowCount) * (radius + 0.12),
          17 + drumHeight,
          z + Math.sin(angle + Math.PI / windowCount) * (radius + 0.12),
          radius * 0.07,
          15,
          plasterWhite,
        );
    }
    mesh
      .dome(x, 17.9 + drumHeight, z, radius * 1.06, radius * 1.05, 3, domeGreen)
      .lathe(
        x,
        17.6 + drumHeight + radius * 1.02,
        z,
        [
          [radius * 0.24, 0],
          [radius * 0.22, radius * 0.36],
          [radius * 0.3, radius * 0.42],
        ],
        15,
        cathedralCream,
        {
          segments: 12,
        },
      )
      .onion(x, 17.5 + drumHeight + radius * 1.42, z, radius * 0.24, radius * 0.62, 11, lampGold);
  };
  addDomedDrum(-2, 0, 6, 9.5, 12);
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      addDomedDrum(-2 + sideX * 8.2, sideZ * 8.2, 2.7, 6.4, 8);
    }
  }
  mesh.solid(0, 0, 36, 18).solid(-2, 0, 20, 31).solid(20.4, 0, 2, 16);
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2;
    const x = Math.cos(angle) * 36;
    const z = Math.sin(angle) * 31;
    const cannonColor = [48, 58, 52];
    if (Math.abs(z) < 3) {
      continue;
    }
    mesh.box(x, 0, z, 1.6, 0.5, 1.6, 2, pedestalGranite);
    for (const offset of [-0.42, 0, 0.42]) {
      mesh.lathe(
        x + offset * Math.sin(angle),
        0.5,
        z - offset * Math.cos(angle),
        [
          [0.2, 0],
          [0.17, 1.6],
          [0.2, 1.65],
          [0.2, 1.8],
          [0.1, 1.8],
        ],
        23,
        cannonColor,
        {
          segments: 8,
        },
      );
    }
    const nextAngle = ((i + 1) / 34) * Math.PI * 2;
    for (const chainY of [1.1, 1.7]) {
      mesh
        .bar(
          x,
          chainY,
          z,
          Math.cos((angle + nextAngle) / 2) * 36,
          chainY - 0.42,
          Math.sin((angle + nextAngle) / 2) * 31,
          0.05,
          23,
          cannonColor,
        )
        .bar(
          Math.cos((angle + nextAngle) / 2) * 36,
          chainY - 0.42,
          Math.sin((angle + nextAngle) / 2) * 31,
          Math.cos(nextAngle) * 36,
          chainY,
          Math.sin(nextAngle) * 31,
          0.05,
          23,
          cannonColor,
        );
    }
  }
}

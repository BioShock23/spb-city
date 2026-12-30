import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

type AddBlock = (offset: number, baseY: number, width: number, depth: number, height: number, kind: number) => void;

/** Севкабель Порт: арочный корпус и двор с набережной */
export function addSevkabelPort(mesh: MeshBuilder, yardMesh: MeshBuilder) {
  const wallColor = [186, 180, 166];
  const wallShade = [158, 152, 140];
  const glassColor = [34, 40, 44];
  const woodColor = [142, 120, 96];
  const ironColor = [44, 46, 48];
  const heading = -37.2;
  const placePort = (target: MeshBuilder) => target.at(-4177.2, -1659.8, heading);
  placePort(mesh);
  placePort(yardMesh);
  mesh.box(0, 0, 0, 156.3, 19.6, 50, 15, wallColor).box(0, 19.6, 0, 155.3, 0.3, 49, 3, [92, 96, 98]).solid(0, 0, 156.3, 50);
  const addArchBay = (addBlock: AddBlock, bayWidth: number) => {
    addBlock(-bayWidth / 2 + 2.3, 1.2, 0.9, 1, 21.6, 0);
    addBlock(bayWidth / 2 - 2.3, 1.2, 0.9, 1, 21.6, 0);
    addBlock(0, 1.1, bayWidth - 6.4, 0.18, 8.6, 1);
    addBlock(0, 11.6, bayWidth - 6.4, 0.18, 4.2, 1);
    for (let i = 0; i < 6; i++) {
      const u = -1 + (i + 0.5) / 3;
      addBlock((u * (bayWidth - 6.4)) / 2, 15.8, (bayWidth - 6.4) / 6 + 0.02, 0.18, Math.sqrt(1 - u * u) * 1.9, 1);
    }
    addBlock(0, 9.7, bayWidth - 5.2, 0.6, 1.3, 2);
  };
  for (const side of [1, -1]) {
    for (let bay = 0; bay < 12; bay++) {
      addArchBay(
        (offsetX: number, baseY: number, width: number, depth: number, height: number, kind: number) =>
          mesh.box(
            -71.6 + bay * 13.02 + offsetX,
            kind ? baseY : 0,
            side * (25 + depth / 2 - 0.05),
            width,
            height,
            depth,
            kind == 1 ? 18 : 15,
            kind == 1 ? glassColor : kind ? wallShade : wallColor,
            kind == 1 ? 191 : 255,
          ),
        13.02,
      );
    }
  }
  for (const side of [1, -1]) {
    for (const bayZ of [-8, 8]) {
      addArchBay(
        (offsetZ: number, baseY: number, width: number, depth: number, height: number, kind: number) =>
          mesh.box(
            side * (78.15 + depth / 2 - 0.05),
            kind ? baseY : 0,
            bayZ + offsetZ,
            depth,
            height,
            width,
            kind == 1 ? 18 : 15,
            kind == 1 ? glassColor : kind ? wallShade : wallColor,
            kind == 1 ? 191 : 255,
          ),
        16,
      );
    }
  }
  for (const postX of [78.6, 81.4]) {
    for (const postZ of [41, 45]) {
      mesh.box(postX, 0, postZ, 0.5, 21.5, 0.5, 2, wallShade);
    }
  }
  yardMesh.box(0, 0.02, 31.2, 158, 0.16, 9, 15, woodColor);
  for (let i = 0; i < 11; i++) {
    const benchX = -60 + i * 12.4;
    const benchZ = 36.6;
    if (!(benchX < -50)) {
      yardMesh.box(benchX, 0.1, benchZ, 7, 0.42, 0.9, 15, woodColor).box(benchX, 0.1, benchZ + 0.75, 7, 0.8, 0.6, 15, woodColor);
    }
  }
  const fenceLine = [
    [110, 51],
    [60, 50],
    [0, 49.8],
    [-20, 47.4],
    [-40, 43.4],
    [-60, 40.4],
    [-75, 36.6],
  ];
  for (let i = 0; i < fenceLine.length - 1; i++) {
    const [ax, az] = fenceLine[i];
    const [bx, bz] = fenceLine[i + 1];
    const posts = Math.ceil(vectorLength(bx - ax, bz - az) / 2.4);
    yardMesh.bar(ax, 1.12, az, bx, 1.12, bz, 0.08, 15, woodColor);
    for (const railY of [0.45, 0.78]) {
      yardMesh.bar(ax, railY, az, bx, railY, bz, 0.022, 17, ironColor);
    }
    for (let k = 0; k < posts; k++) {
      const t = k / posts;
      yardMesh.bar(ax + (bx - ax) * t, 0.05, az + (bz - az) * t, ax + (bx - ax) * t, 1.1, az + (bz - az) * t, 0.035, 17, ironColor);
    }
  }
  for (const swingX of [12, 24, 36]) {
    for (const legOffset of [-1.9, 1.9]) {
      yardMesh
        .bar(swingX + legOffset, 0, 43.6, swingX + legOffset, 3, 44.6, 0.09, 15, woodColor)
        .bar(swingX + legOffset, 0, 45.6, swingX + legOffset, 3, 44.6, 0.09, 15, woodColor);
      yardMesh.solid(swingX + legOffset, 44.6, 0.3, 2);
    }
    yardMesh.bar(swingX - 2.1, 3, 44.6, swingX + 2.1, 3, 44.6, 0.1, 15, woodColor);
    yardMesh.box(swingX, 0.55, 44.6, 2.2, 0.08, 0.6, 15, woodColor).box(swingX, 0.65, 44.3, 2.2, 0.5, 0.07, 15, woodColor);
    for (const ropeSide of [-1, 1]) {
      yardMesh.bar(swingX + ropeSide, 0.6, 44.6, swingX + ropeSide, 2.95, 44.6, 0.02, 17, ironColor);
    }
  }
  for (const [tableX, tableZ] of [
    [88, 6],
    [93, 13],
    [97, 9],
    [88, 24],
    [95, 22],
  ]) {
    yardMesh
      .lathe(
        tableX,
        0,
        tableZ,
        [
          [0.62, 0],
          [0.62, 0.08],
          [0.24, 0.08],
          [0.24, 0.92],
          [0.72, 0.92],
          [0.72, 1.02],
          [0.01, 1.03],
        ],
        15,
        woodColor,
        {
          segments: 12,
        },
      )
      .solid(tableX, tableZ, 0.9, 0.9);
    for (const stoolOffset of [-1.2, 1.2]) {
      yardMesh.box(tableX + stoolOffset, 0, tableZ, 0.42, 0.46, 1.3, 15, woodColor);
    }
  }
  for (const [containerX, containerZ, containerColor] of [[92, 17.5, [132, 46, 36]]] satisfies [containerX: number, containerZ: number, containerColor: number[]][]) {
    yardMesh
      .box(containerX, 0, containerZ, 6.1, 2.6, 2.44, 17, containerColor)
      .box(containerX, 1, containerZ + (containerZ > 0 ? -1.24 : 1.24), 3.4, 1.2, 0.06, 18, glassColor)
      .box(containerX, 2.25, containerZ + (containerZ > 0 ? -1.7 : 1.7), 4, 0.07, 1, 17, containerColor)
      .solid(containerX, containerZ, 6.1, 2.44);
  }
  const garlandPoles = [
    [84, 30],
    [84, 5],
    [102, 5],
    [102, 28],
  ];
  garlandPoles.forEach(([poleX, poleZ], poleIndex) => {
    yardMesh.bar(poleX, 0, poleZ, poleX, 4.6, poleZ, 0.06, 17, ironColor);
    const [oppositeX, oppositeZ] = garlandPoles[(poleIndex + 2) % 4];
    const segments = 16;
    let previous: Vec3 | null = null;
    for (let k = 0; k <= segments; k++) {
      const t = k / segments;
      const point: Vec3 = [poleX + (oppositeX - poleX) * t, 4.5 - Math.sin(t * Math.PI) * 0.9, poleZ + (oppositeZ - poleZ) * t];
      if (previous) {
        yardMesh.bar(...previous, ...point, 0.012, 17, ironColor);
      }
      if (k && k < segments) {
        yardMesh.ball(point[0], point[1] - 0.12, point[2], 0.07, 0.09, 0.07, 19, [255, 206, 130], 5);
      }
      previous = point;
    }
  });
}

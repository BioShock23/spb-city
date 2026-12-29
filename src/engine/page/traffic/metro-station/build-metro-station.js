import { buildGroundStation } from './build-ground-station.js';
import { ESCALATOR_SLOPE, createStationRandom, metroStationState, randomPassengerColors, trainDoorPositions } from './kit.js';
import { StationMeshBuilder } from './station-mesh-builder.js';

export const ESCALATOR_SPACING = 2.6;

export const stationLiftByLayout = {
  lift: 3.6,
};

/** подземная станция по типу: колонная, пилонная, односводчатая, лифтовая */
export function buildMetroStation(layout) {
  if (layout == 'gnd') {
    return buildGroundStation();
  }
  metroStationState.stationRandom = createStationRandom();
  const mesh = new StationMeshBuilder();
  const white = [1, 1, 1];
  const gold = [0.55, 0.38, 0.12];
  const inset = stationLiftByLayout[layout] || 0;
  const halfWidth = 9.5 - inset;
  const isLift = layout == 'lift';
  const isSingleVault = layout == 'one';
  const isPylon = layout == 'pyl';
  const endWallHeight = 7.6;
  mesh.quad(
    [
      [-halfWidth, 0, -60],
      [halfWidth, 0, -60],
      [halfWidth, 0, 64],
      [-halfWidth, 0, 64],
    ],
    [0, 1, 0],
    2,
    white,
    [
      [-halfWidth, -60],
      [halfWidth, -60],
      [halfWidth, 64],
      [-halfWidth, 64],
    ],
  );
  for (const side of [1, -1]) {
    const sideX = (platformX) => side * (platformX - inset);
    mesh.quad(
      [
        [sideX(9.5), -1.25, -60],
        [sideX(9.5), -1.25, 60],
        [sideX(9.5), 0, 60],
        [sideX(9.5), 0, -60],
      ],
      [side, 0, 0],
      9,
      [0.2, 0.2, 0.2],
    );
    mesh.quad(
      [
        [sideX(9.5), -1.25, -400],
        [sideX(13.3), -1.25, -400],
        [sideX(13.3), -1.25, 400],
        [sideX(9.5), -1.25, 400],
      ],
      [0, 1, 0],
      9,
      [0.13, 0.12, 0.11],
      [
        [0, -400],
        [3.8, -400],
        [3.8, 400],
        [0, 400],
      ],
    );
    for (const railOffset of [-0.76, 0.76]) {
      mesh.box(sideX(11.35) + railOffset, -1.25, 0, 0.07, 0.16, 800, 5, [0.4, 0.4, 0.42]);
    }
    mesh.box(sideX(12.9), -0.95, 0, 0.12, 0.14, 800, 5, [0.35, 0.28, 0.08]);
    if (isLift) {
      const shellColor = [0.16, 0.15, 0.14];
      mesh
        .quad(
          [
            [sideX(13.3), -1.25, -60],
            [sideX(13.3), -1.25, 60],
            [sideX(13.3), 3.6, 60],
            [sideX(13.3), 3.6, -60],
          ],
          [-side, 0, 0],
          9,
          shellColor,
        )
        .quad(
          [
            [sideX(9.5), 3.6, -60],
            [sideX(13.3), 3.6, -60],
            [sideX(13.3), 3.6, 60],
            [sideX(9.5), 3.6, 60],
          ],
          [0, -1, 0],
          9,
          shellColor,
        );
      let segmentStart = -60;
      for (const doorZ of [...trainDoorPositions, 99]) {
        const segmentEnd = doorZ > 90 ? 60 : doorZ - 0.76;
        for (const [wallX, facing] of [
          [5.68, -side],
          [5.9, side],
        ]) {
          mesh.quad(
            [
              [side * wallX, 0, segmentStart],
              [side * wallX, 0, segmentEnd],
              [side * wallX, 2.12, segmentEnd],
              [side * wallX, 2.12, segmentStart],
            ],
            [facing, 0, 0],
            facing == -side ? 1 : 9,
            facing == -side ? white : shellColor,
            [
              [segmentStart, 0],
              [segmentEnd, 0],
              [segmentEnd, 2.12],
              [segmentStart, 2.12],
            ],
          );
        }
        if (doorZ < 90) {
          for (const jambOffset of [-0.8, 0.8]) {
            mesh.box(side * 5.74, 0, doorZ + jambOffset, 0.3, 2.16, 0.1, 13, gold);
          }
          mesh.box(side * 5.74, 2.1, doorZ, 0.3, 0.12, 1.7, 13, gold);
          for (const leaf of [1, -1]) {
            mesh.box(side * 5.8, 0.01, doorZ + leaf * 0.38, 0.05, 2.1, 0.75, 29, [0.42, 0.43, 0.45], leaf);
            mesh.box(side * 5.765, 1, doorZ + leaf * 0.1, 0.02, 0.35, 0.05, 29, [0.55, 0.4, 0.14], leaf);
          }
        }
        segmentStart = doorZ + 0.76;
      }
      mesh.quad(
        [
          [side * 5.68, 2.12, -60],
          [side * 5.68, 2.12, 60],
          [side * 5.68, 4.3, 60],
          [side * 5.68, 4.3, -60],
        ],
        [-side, 0, 0],
        1,
        white,
      );
      mesh.quad(
        [
          [side * 5.9, 2.12, -60],
          [side * 5.9, 2.12, 60],
          [side * 5.9, 3.6, 60],
          [side * 5.9, 3.6, -60],
        ],
        [side, 0, 0],
        9,
        shellColor,
      );
      mesh.box(side * 5.6, 4.2, 0, 0.4, 0.12, 120, 13, gold);
      mesh.box(side * 5.45, 4.42, 0, 0.3, 0.06, 119, 4, [1, 0.87, 0.66]);
      mesh.box(side * 5.56, 4.32, 0, 0.5, 0.1, 119, 13, gold);
      for (let carIndex = 0; carIndex < 6; carIndex++) {
        const signZ = -49 + carIndex * 19.6;
        const signHalf = side * 2.6;
        mesh.quad(
          [
            [side * 5.65, 2.7, signZ - signHalf],
            [side * 5.65, 2.7, signZ + signHalf],
            [side * 5.65, 3.35, signZ + signHalf],
            [side * 5.65, 3.35, signZ - signHalf],
          ],
          [-side, 0, 0],
          8,
          gold,
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
      }
    } else {
      mesh.quad(
        [
          [sideX(13.3), -1.25, -60],
          [sideX(13.3), -1.25, 60],
          [sideX(13.3), 3.3, 60],
          [sideX(13.3), 3.3, -60],
        ],
        [-side, 0, 0],
        1,
        white,
      );
      mesh.box(sideX(13.2), 3.2, 0, 0.25, 0.16, 120, 13, gold);
      mesh.box(sideX(13.24), 0.95, 0, 0.14, 0.07, 120, 13, gold);
      for (let carIndex2 = 0; carIndex2 < 6; carIndex2++) {
        const signZ2 = -50 + carIndex2 * 20;
        const signHalf2 = side * 3.4;
        mesh.quad(
          [
            [side * 13.26, 1.5, signZ2 - signHalf2],
            [side * 13.26, 1.5, signZ2 + signHalf2],
            [side * 13.26, 2.35, signZ2 + signHalf2],
            [side * 13.26, 2.35, signZ2 - signHalf2],
          ],
          [-side, 0, 0],
          8,
          gold,
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
      }
      mesh.quad(
        [
          [side * 8.78, 0.006, -60],
          [side * 8.96, 0.006, -60],
          [side * 8.96, 0.006, 60],
          [side * 8.78, 0.006, 60],
        ],
        [0, 1, 0],
        16,
        [0.85, 0.82, 0.72],
      );
    }
    if (layout == 'col' || isPylon) {
      const vaultProfile = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        vaultProfile.push([side * (5 + 8.3 * t), 4.25 + 1.55 * Math.sin(Math.PI * t) - 0.95 * t]);
      }
      mesh.sweep(vaultProfile, -60, 60, 3, white, side * 9, 0, 20);
    }
    if (!isLift && !isSingleVault) {
      mesh.box(side * 8.4, 5.36, 0, 0.34, 0.07, 119, 4, [1, 0.87, 0.66]);
      mesh.box(side * 8.4, 5.42, 0, 0.5, 0.12, 119, 13, gold);
    }
    if (isSingleVault) {
      mesh.box(side * 12.7, 3.62, 0, 0.3, 0.07, 119, 4, [1, 0.87, 0.66]);
      mesh.box(side * 12.8, 3.45, 0, 0.7, 0.16, 119, 13, gold);
    }
    for (const endSide of [1, -1]) {
      const tunnelArch = [];
      for (let archStep = 0; archStep <= 14; archStep++) {
        const archAngle = Math.PI * (1 - archStep / 14);
        tunnelArch.push([11.35 - inset + Math.cos(archAngle) * 1.95, 2.2 + Math.sin(archAngle) * 1.75]);
      }
      for (let segment = 0; segment < 14; segment++) {
        mesh.quad(
          [
            [side * tunnelArch[segment][0], tunnelArch[segment][1], endSide * 60],
            [side * tunnelArch[segment + 1][0], tunnelArch[segment + 1][1], endSide * 60],
            [side * tunnelArch[segment + 1][0], endWallHeight, endSide * 60],
            [side * tunnelArch[segment][0], endWallHeight, endSide * 60],
          ],
          [0, 0, -endSide],
          1,
          white,
          [
            [tunnelArch[segment][0], tunnelArch[segment][1]],
            [tunnelArch[segment + 1][0], tunnelArch[segment + 1][1]],
            [tunnelArch[segment + 1][0], endWallHeight],
            [tunnelArch[segment][0], endWallHeight],
          ],
        );
      }
      const platformEdge = 9.42 - inset;
      mesh.quad(
        [
          [side * 4.3, 0, endSide * 60],
          [side * platformEdge, 0, endSide * 60],
          [side * platformEdge, endWallHeight, endSide * 60],
          [side * 4.3, endWallHeight, endSide * 60],
        ],
        [0, 0, -endSide],
        1,
        white,
        [
          [4.3, 0],
          [platformEdge, 0],
          [platformEdge, endWallHeight],
          [4.3, endWallHeight],
        ],
      );
      const portal = [[9.42 - inset, -1.25], [9.42 - inset, 2.2], ...tunnelArch, [13.28 - inset, 2.2], [13.28 - inset, -1.25]].map(
        ([px, py]) => [side * px, py],
      );
      mesh.sweep(portal, endSide * 60, endSide * 400, 9, [0.23, 0.22, 0.2], sideX(11.35), 1.2, 34);
    }
    for (let lampIndex = 0; lampIndex < 34; lampIndex++) {
      const lampZ = 65 + lampIndex * 10;
      for (const lampSide of [1, -1]) {
        mesh.box(sideX(13.16), 2.35, lampSide * lampZ, 0.1, 0.16, 0.42, 4, [1, 0.82, 0.55]);
      }
    }
    if (layout == 'col') {
      mesh.box(side * 5, 3.72, 0, 1.15, 0.55, 120, 1, white);
      mesh.box(side * 5, 3.66, 0, 1.25, 0.07, 120, 13, gold);
      mesh.box(side * 5, 4.2, 0, 1.3, 0.09, 120, 13, gold);
      for (let columnIndex = 0; columnIndex < 20; columnIndex++) {
        const columnZ = -57 + columnIndex * 6;
        mesh
          .lathe(
            side * 5,
            0,
            columnZ,
            [
              [0.72, 0],
              [0.72, 0.34],
              [0.62, 0.42],
              [0.6, 0.5],
            ],
            14,
            white,
            20,
          )
          .lathe(
            side * 5,
            0.5,
            columnZ,
            [
              [0.5, 0],
              [0.5, 2.75],
            ],
            15,
            white,
            28,
          )
          .lathe(
            side * 5,
            3.22,
            columnZ,
            [
              [0.5, 0],
              [0.56, 0.05],
              [0.56, 0.12],
              [0.52, 0.16],
              [0.7, 0.38],
              [0.74, 0.46],
            ],
            13,
            gold,
            20,
          );
      }
    }
    if (isPylon) {
      for (let pylonIndex = 0; pylonIndex < 20; pylonIndex++) {
        const pylonZ = -57 + pylonIndex * 6;
        mesh.box(side * 5.3, 0, pylonZ, 2.2, 5.6, 3.4, 14, white);
        mesh.box(side * 5.3, 0, pylonZ, 2.32, 0.3, 3.52, 14, white);
        mesh.box(side * 5.3, 2.12, pylonZ, 2.26, 0.1, 3.46, 13, gold);
        mesh
          .lathe(
            side * 4.12,
            2.6,
            pylonZ,
            [
              [0, -0.12],
              [0.1, 0],
              [0.14, 0.22],
              [0.1, 0.24],
            ],
            13,
            gold,
            14,
          )
          .lathe(
            side * 4.12,
            2.86,
            pylonZ,
            [
              [0.1, 0],
              [0.16, 0.08],
              [0.16, 0.2],
              [0, 0.3],
            ],
            4,
            [1, 0.86, 0.64],
            14,
          );
        if (pylonIndex < 19) {
          const archZ = pylonZ + 3;
          const archPoints = [];
          for (let step = 0; step <= 12; step++) {
            const angle = Math.PI * (1 - step / 12);
            archPoints.push([archZ + Math.cos(angle) * 1.3, 2.2 + Math.sin(angle) * 1.3]);
          }
          for (let i2 = 0; i2 < 12; i2++) {
            const [from, to] = [archPoints[i2], archPoints[i2 + 1]];
            for (const [faceX, faceDirection] of [
              [4.2, -side],
              [6.4, side],
            ]) {
              mesh.quad(
                [
                  [side * faceX, from[1], from[0]],
                  [side * faceX, to[1], to[0]],
                  [side * faceX, 5.6, to[0]],
                  [side * faceX, 5.6, from[0]],
                ],
                [faceDirection, 0, 0],
                14,
                white,
              );
            }
            const midAngle = ((i2 + 0.5) / 12) * Math.PI;
            mesh.quad(
              [
                [side * 4.2, from[1], from[0]],
                [side * 6.4, from[1], from[0]],
                [side * 6.4, to[1], to[0]],
                [side * 4.2, to[1], to[0]],
              ],
              [0, -Math.sin(midAngle), Math.cos(midAngle)],
              14,
              white,
              [
                [0, i2 * 0.34],
                [2.2, i2 * 0.34],
                [2.2, i2 * 0.34 + 0.34],
                [0, i2 * 0.34 + 0.34],
              ],
            );
          }
        }
      }
      mesh.box(side * 4.16, 4.22, 0, 0.14, 0.1, 120, 13, gold);
    }
    for (let benchIndex = 0; benchIndex < 9; benchIndex++) {
      const benchZ = isPylon ? -57 + benchIndex * 12 : -48 + benchIndex * 12;
      const benchX = isPylon ? 3.86 : isLift ? 0.32 : 4.9;
      mesh.box(side * benchX, 0.42, benchZ, 0.5, 0.07, 2.6, 11, [0.26, 0.13, 0.06]);
      for (const legOffset of [-1, 1]) {
        mesh.box(side * benchX, 0, benchZ + legOffset, 0.4, 0.42, 0.12, 5, [0.12, 0.1, 0.08]);
      }
      if (metroStationState.stationRandom() < 0.6) {
        mesh.man(
          side * (isPylon ? 3.72 : isLift ? 0.45 : 4.72),
          0.02,
          benchZ + (metroStationState.stationRandom() - 0.5) * 1.5,
          ((isLift ? side : -side) * Math.PI) / 2,
          randomPassengerColors(),
          {
            sit: 1,
          },
        );
      }
    }
  }
  const vaultRadius = isLift ? 5.7 : 5;
  const centralVault = [];
  for (let vaultStep = 0; vaultStep <= 26; vaultStep++) {
    const vaultAngle = Math.PI * (1 - vaultStep / 26);
    centralVault.push([Math.cos(vaultAngle) * vaultRadius, 4.25 + Math.sin(vaultAngle) * 2.5]);
  }
  if (!isSingleVault) {
    mesh.sweep(centralVault, -60, 60, 3, white, 0, 2, 20);
  }
  const endVault = [];
  for (let endStep = 0; endStep <= 26; endStep++) {
    const endAngle = Math.PI * (1 - endStep / 26);
    endVault.push([Math.cos(endAngle) * 5, 4.25 + Math.sin(endAngle) * 2.5]);
  }
  mesh.sweep(endVault, 60, 64, 3, white, 0, 2, 1);
  if (isSingleVault) {
    const bigVault = [];
    for (let bigStep = 0; bigStep <= 40; bigStep++) {
      const bigAngle = Math.PI * (1 - bigStep / 40);
      bigVault.push([Math.cos(bigAngle) * 13.3, 3.3 + Math.sin(bigAngle) * 4]);
    }
    mesh.sweep(bigVault, -60, 60, 3, white, 0, 1, 20);
    for (let ribIndex = 0; ribIndex < 21; ribIndex++) {
      const ribZ = -60 + ribIndex * 6;
      mesh.sweep(
        bigVault.map(([ribX, ribY]) => [ribX * 0.994, 3.3 + (ribY - 3.3) * 0.985]),
        ribZ - 0.16,
        ribZ + 0.16,
        13,
        gold,
        0,
        1,
        1,
      );
    }
  }
  if (isSingleVault || isLift) {
    for (let i3 = 0; i3 < 26; i3++) {
      const pointA = endVault[i3];
      const pointB = endVault[i3 + 1];
      mesh.quad(
        [
          [pointA[0], pointA[1], 59.94],
          [pointB[0], pointB[1], 59.94],
          [pointB[0], endWallHeight, 59.94],
          [pointA[0], endWallHeight, 59.94],
        ],
        [0, 0, -1],
        1,
        white,
        [pointA, pointB, [pointB[0], endWallHeight], [pointA[0], endWallHeight]],
      );
    }
  }
  if (!isSingleVault) {
    for (let ribIndex2 = 0; ribIndex2 < 21; ribIndex2++) {
      const ribZ2 = -60 + ribIndex2 * 6;
      const ribProfile = [];
      for (let ribStep = 0; ribStep <= 20; ribStep++) {
        const ribAngle = Math.PI * (1 - ribStep / 20);
        ribProfile.push([Math.cos(ribAngle) * (vaultRadius - 0.07), 4.25 + Math.sin(ribAngle) * 2.42]);
      }
      mesh.sweep(ribProfile, ribZ2 - 0.16, ribZ2 + 0.16, 13, gold, 0, 2, 1);
    }
  }
  for (let chandelierIndex = 0; chandelierIndex < 20; chandelierIndex++) {
    const chandelierZ = -57 + chandelierIndex * 6;
    mesh
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [0.02, isSingleVault ? 2.3 : 1.75],
          [0.02, 0.3],
          [0.1, 0.26],
          [0.1, 0.2],
        ],
        13,
        gold,
        8,
      )
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [1.02, 0],
          [1.08, 0.06],
          [1.02, 0.16],
          [0.96, 0.16],
        ],
        13,
        gold,
        28,
      )
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [0.1, -0.02],
          [0.99, -0.02],
          [1, 0.04],
        ],
        4,
        [1, 0.86, 0.64],
        28,
      );
  }
  for (const side2 of [1, -1]) {
    mesh.quad(
      [
        [side2 * 4.98, 0, 59.9],
        [side2 * 4.98, 0, 64],
        [side2 * 4.98, 4.4, 64],
        [side2 * 4.98, 4.4, 59.9],
      ],
      [-side2, 0, 0],
      1,
      white,
    );
  }
  mesh.quad(
    [
      [-4.4, 0, -60],
      [4.4, 0, -60],
      [4.4, endWallHeight, -60],
      [-4.4, endWallHeight, -60],
    ],
    [0, 0, 1],
    1,
    white,
    [
      [-4.4, 0],
      [4.4, 0],
      [4.4, endWallHeight],
      [-4.4, endWallHeight],
    ],
  );
  mesh.quad(
    [
      [-3.4, 2.7, -59.95],
      [3.4, 2.7, -59.95],
      [3.4, 3.55, -59.95],
      [-3.4, 3.55, -59.95],
    ],
    [0, 0, 1],
    8,
    gold,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
  mesh.box(0, 3.5, 59.6, 3.5, 0.55, 0.12, 5, [0.05, 0.05, 0.06]);
  mesh.quad(
    [
      [-1.7, 3.52, 59.52],
      [1.7, 3.52, 59.52],
      [1.7, 4.03, 59.52],
      [-1.7, 4.03, 59.52],
    ],
    [0, 0, -1],
    17,
    white,
    [
      [1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  );
  mesh.quad(
    [
      [-1.7, 3.54, 59.68],
      [1.7, 3.54, 59.68],
      [1.7, 3.96, 59.68],
      [-1.7, 3.96, 59.68],
    ],
    [0, 0, 1],
    8,
    white,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    1,
  );
  const tiltUp = (vx, vy, vz) => [vx, vy + Math.max(0, vz - 64) * ESCALATOR_SLOPE, vz];
  const escalatorVault = [];
  for (let vaultStep2 = 0; vaultStep2 <= 22; vaultStep2++) {
    const vaultAngle2 = Math.PI * (1.06 - (vaultStep2 / 22) * 1.12);
    escalatorVault.push([Math.cos(vaultAngle2) * 4.75, 1.6 + Math.sin(vaultAngle2) * 3.5]);
  }
  mesh.sweep(escalatorVault, 64, 150, 18, white, 0, 1, 43, {
    transform: tiltUp,
  });
  mesh.sweep(
    [
      [-4.7, -0.3],
      [4.7, -0.3],
    ],
    64,
    150,
    9,
    [0.1, 0.1, 0.1],
    0,
    2,
    43,
    {
      transform: tiltUp,
    },
  );
  {
    const portalRing = [];
    for (let ringStep = 0; ringStep <= 22; ringStep++) {
      const ringAngle = Math.PI * (1.06 - (ringStep / 22) * 1.12);
      const inner = [Math.cos(ringAngle) * 4.75, 1.6 + Math.sin(ringAngle) * 3.5];
      const outer = [Math.cos(ringAngle) * 5.4, 3.4 + Math.sin(ringAngle) * 4.2];
      portalRing.push([inner, outer]);
    }
    for (const side3 of [1, -1]) {
      mesh.box(side3 * 4.8, 0, 63.96, 0.5, 1.05, 0.1, 1, white);
    }
    for (let i4 = 0; i4 < 22; i4++) {
      mesh.quad(
        [
          [...portalRing[i4][0], 63.9],
          [...portalRing[i4 + 1][0], 63.9],
          [...portalRing[i4 + 1][1], 63.9],
          [...portalRing[i4][1], 63.9],
        ],
        [0, 0, -1],
        1,
        white,
        [portalRing[i4][0], portalRing[i4 + 1][0], portalRing[i4 + 1][1], portalRing[i4][1]],
      );
    }
  }
  for (const balustradeX of [-3.95, -1.3, 1.3, 3.95]) {
    const balustradeWidth = Math.abs(balustradeX) > 3 ? 1.3 : 1.45;
    mesh
      .sweep(
        [
          [balustradeX - balustradeWidth / 2, -0.2],
          [balustradeX - balustradeWidth / 2, 0.86],
          [balustradeX + balustradeWidth / 2, 0.86],
          [balustradeX + balustradeWidth / 2, -0.2],
        ],
        63.4,
        150,
        11,
        [0.3, 0.15, 0.07],
        balustradeX,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      )
      .sweep(
        [
          [balustradeX - balustradeWidth / 2 + 0.02, 0.86],
          [balustradeX - balustradeWidth / 2 + 0.02, 0.95],
          [balustradeX - balustradeWidth / 2 + 0.12, 0.95],
          [balustradeX - balustradeWidth / 2 + 0.12, 0.86],
        ],
        63.3,
        150,
        5,
        [0.025, 0.025, 0.028],
        balustradeX - balustradeWidth / 2 + 0.07,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      )
      .sweep(
        [
          [balustradeX + balustradeWidth / 2 - 0.12, 0.86],
          [balustradeX + balustradeWidth / 2 - 0.12, 0.95],
          [balustradeX + balustradeWidth / 2 - 0.02, 0.95],
          [balustradeX + balustradeWidth / 2 - 0.02, 0.86],
        ],
        63.3,
        150,
        5,
        [0.025, 0.025, 0.028],
        balustradeX + balustradeWidth / 2 - 0.07,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      );
    mesh.box(balustradeX, -0.1, 63.36, balustradeWidth, 0.95, 0.1, 5, [0.3, 0.3, 0.32]);
    if (Math.abs(balustradeX) < 3) {
      for (let lampNumber = 0; lampNumber < 15; lampNumber++) {
        const lampZ2 = 66 + lampNumber * 5.5;
        const lampBase = (lampZ2 - 64) * ESCALATOR_SLOPE + 0.86;
        mesh
          .lathe(
            balustradeX,
            lampBase,
            lampZ2,
            [
              [0.12, 0],
              [0.05, 0.08],
              [0.035, 1.1],
              [0.09, 1.18],
            ],
            13,
            gold,
            10,
          )
          .lathe(
            balustradeX,
            lampBase + 1.18,
            lampZ2,
            [
              [0.05, 0],
              [0.14, 0.03],
              [0.21, 0.1],
              [0.24, 0.2],
              [0.235, 0.3],
              [0.19, 0.39],
              [0.11, 0.45],
              [0, 0.47],
            ],
            4,
            [1, 0.85, 0.62],
            22,
          );
      }
    }
  }
  for (const laneX of [-ESCALATOR_SPACING, 0, ESCALATOR_SPACING]) {
    mesh.box(laneX, -0.02, 63.2, 1.18, 0.035, 1.7, 5, [0.33, 0.34, 0.36]);
    const direction = laneX < -1 ? 1 : -1;
    for (let stepIndex = -1; stepIndex < 215; stepIndex++) {
      const stepZ = 64 + stepIndex * 0.4;
      const stepY = stepIndex * 0.4 * ESCALATOR_SLOPE;
      const riser = 0.4 * ESCALATOR_SLOPE;
      mesh.quad(
        [
          [laneX - 0.6, stepY, stepZ],
          [laneX + 0.6, stepY, stepZ],
          [laneX + 0.6, stepY, stepZ + 0.42],
          [laneX - 0.6, stepY, stepZ + 0.42],
        ],
        [0, 1, 0],
        10,
        [0.3, 0.31, 0.33],
        [
          [0, 0],
          [1.2, 0],
          [1.2, 0.42],
          [0, 0.42],
        ],
        direction,
      );
      mesh.quad(
        [
          [laneX - 0.6, stepY - riser, stepZ],
          [laneX + 0.6, stepY - riser, stepZ],
          [laneX + 0.6, stepY, stepZ],
          [laneX - 0.6, stepY, stepZ],
        ],
        [0, 0, -1],
        10,
        [0.16, 0.165, 0.18],
        [
          [0, 0],
          [1.2, 0],
          [1.2, riser],
          [0, riser],
        ],
        direction,
      );
    }
    for (let riderIndex = 0; riderIndex < 9; riderIndex++) {
      const riderOffset = (riderIndex + metroStationState.stationRandom() * 0.6) * 7.5;
      if (!(metroStationState.stationRandom() < 0.2)) {
        mesh.man(
          laneX + direction * (metroStationState.stationRandom() < 0.8 ? 0.26 : -0.2),
          0,
          64,
          direction > 0 ? 0 : Math.PI,
          randomPassengerColors(),
          {
            materialId: 19,
            a: (direction > 0 ? 1 : -1) * (riderOffset + 1),
            scale: 0.94 + metroStationState.stationRandom() * 0.1,
          },
        );
      }
    }
  }
  return mesh;
}

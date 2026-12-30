import { TAU, metroStationStyles } from '../metro-art.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { StationMeshBuilder } from './station-mesh-builder.ts';

/** панно, медальоны, факелы и бюст поэта на станции */
export function addStationDecor(mesh: StationMeshBuilder, stationName: string, layout: string, lift: number) {
  const style = metroStationStyles[stationName];
  const relativeZ = (z: number) => z - lift;
  let medallionCount = 0;
  if (style.end) {
    const halfWidth = layout == 'one' ? 3.9 : 3.3;
    const muralHeight = layout == 'lift' ? 3.5 : 4.6;
    const muralBottom = layout == 'lift' ? 1.35 : 0.95;
    mesh.quad(
      [
        [-halfWidth, muralBottom, -59.93],
        [halfWidth, muralBottom, -59.93],
        [halfWidth, muralBottom + muralHeight, -59.93],
        [-halfWidth, muralBottom + muralHeight, -59.93],
      ],
      [0, 0, 1],
      36,
      [2 * halfWidth, muralHeight, 0],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      style.muralFinish,
    );
    for (const side of [-1, 1]) {
      mesh.box(side * (halfWidth + 0.07), muralBottom - 0.1, -59.9, 0.14, muralHeight + 0.2, 0.12, 13, [0.55, 0.38, 0.12]);
    }
    for (const frameY of [muralBottom - 0.14, muralBottom + muralHeight]) {
      mesh.box(0, frameY, -59.9, 2 * halfWidth + 0.28, 0.14, 0.12, 13, [0.55, 0.38, 0.12]);
    }
  }
  if (style.medallion) {
    for (const wallSide of [1, -1]) {
      for (let i = 0; i < 20; i++) {
        const z2 = -57 + i * 6;
        const halfSize = layout == 'pyl' ? 0.46 : layout == 'col' ? 0.3 : 0.8;
        if (layout == 'one' && i % 2) {
          continue;
        }
        const x = layout == 'pyl' ? 4.17 : layout == 'col' ? 4.37 : 13.2;
        const y = layout == 'pyl' ? 3.68 : layout == 'col' ? 3.98 : 2;
        const u = (medallionCount % 4) / 4;
        const v = medallionCount % 8 > 3 ? 0 : 0.5;
        medallionCount++;
        const facing = -wallSide;
        mesh.quad(
          [
            [wallSide * x, y - halfSize, z2 - facing * halfSize],
            [wallSide * x, y - halfSize, z2 + facing * halfSize],
            [wallSide * x, y + halfSize, z2 + facing * halfSize],
            [wallSide * x, y + halfSize, z2 - facing * halfSize],
          ],
          [-wallSide, 0, 0],
          37,
          style.medallionColor!,
          [
            [u + 0.25, v],
            [u, v],
            [u, v + 0.5],
            [u + 0.25, v + 0.5],
          ],
        );
      }
    }
  }
  if (style.wall) {
    for (const wallSide2 of [1, -1]) {
      for (let panel = 0; panel < 7; panel++) {
        const panelZ = -60 + panel * 20;
        const z0 = Math.max(-59.8, panelZ - 6.3);
        const z1 = Math.min(59.8, panelZ + 6.3);
        const wallU = (atZ: number) => ((atZ * -wallSide2 + 60) / 120) * 0.98 + 0.01;
        mesh.quad(
          [
            [wallSide2 * 13.24, 0.95, z0],
            [wallSide2 * 13.24, 0.95, z1],
            [wallSide2 * 13.24, 2.95, z1],
            [wallSide2 * 13.24, 2.95, z0],
          ],
          [-wallSide2, 0, 0],
          38,
          [1, 1, 1],
          [
            [wallU(z0), 0],
            [wallU(z1), 0],
            [wallU(z1), 1],
            [wallU(z0), 1],
          ],
        );
        for (const railY of [0.9, 2.95]) {
          mesh.box(wallSide2 * 13.22, railY, (z0 + z1) / 2, 0.05, 0.05, z1 - z0, 13, [0.55, 0.38, 0.12]);
        }
      }
    }
  }
  if (style.torch) {
    for (const torchSide of [1, -1]) {
      for (let torchIndex = 0; torchIndex < 10; torchIndex++) {
        const torchZ = -51 + torchIndex * 12;
        mesh
          .lathe(
            torchSide * 3.86,
            0,
            torchZ,
            [
              [0.26, 0],
              [0.26, 0.08],
              [0.2, 0.12],
              [0.2, 0.3],
              [0.09, 0.4],
              [0.055, 0.55],
              [0.055, 1.5],
              [0.08, 1.56],
            ],
            5,
            [0.03, 0.03, 0.032],
            16,
          )
          .lathe(
            torchSide * 3.86,
            0.9,
            torchZ,
            [
              [0.06, 0],
              [0.1, 0.05],
              [0.06, 0.1],
            ],
            13,
            [0.55, 0.38, 0.12],
            14,
          )
          .lathe(
            torchSide * 3.86,
            1.56,
            torchZ,
            [
              [0.07, 0],
              [0.13, 0.06],
              [0.1, 0.12],
              [0.16, 0.2],
            ],
            13,
            [0.55, 0.38, 0.12],
            16,
          )
          .lathe(
            torchSide * 3.86,
            1.72,
            torchZ,
            [
              [0.12, 0],
              [0.26, 0.1],
              [0.33, 0.25],
              [0.31, 0.27],
              [0, 0.2],
            ],
            4,
            [1, 0.88, 0.68],
            20,
          );
      }
    }
  }
  if (style.glass) {
    for (const glassSide of [1, -1]) {
      mesh
        .quad(
          [
            [glassSide * 4, 4.3, -60],
            [glassSide * 4, 4.3, 60],
            [glassSide * 4.35, 4.95, 60],
            [glassSide * 4.35, 4.95, -60],
          ],
          [-glassSide * 0.88, -0.47, 0],
          39,
          [1, 1, 1],
          [
            [0, 0],
            [120, 0],
            [120, 1],
            [0, 1],
          ],
        )
        .box(glassSide * 4.02, 4.24, 0, 0.1, 0.08, 120, 5, [0.6, 0.62, 0.64]);
    }
  }
  if (style.statue) {
    const stoneColor = [0.8, 0.79, 0.76];
    const scale = 1.42;
    const baseY = 1.12;
    const baseZ = -58.5;
    const statuePoint = (px: number, py: number, pz: number): Vec3 => [px * scale, baseY + py * scale, baseZ + pz * scale];
    mesh
      .box(0, 0, baseZ, 1.7, 0.16, 1.4, 5, stoneColor)
      .box(0, 0.16, baseZ, 1.45, 0.82, 1.15, 5, stoneColor)
      .box(0, 0.98, baseZ, 1.6, 0.14, 1.3, 5, stoneColor);
    const addLimb = (from: number[], to: number[], fromRadius: number, toRadius: number) => {
      const start = statuePoint(...(from as Vec3));
      const end = statuePoint(...(to as Vec3));
      const span = [0, 1, 2].map((axis) => end[axis] - start[axis]);
      const spanLength = vectorLength(...(span as Vec3));
      const direction = span.map((component) => component / spanLength);
      const helper = Math.abs(direction[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cross = [
        helper[1] * direction[2] - helper[2] * direction[1],
        helper[2] * direction[0] - helper[0] * direction[2],
        helper[0] * direction[1] - helper[1] * direction[0],
      ];
      const crossLength = vectorLength(...(cross as Vec3));
      const sideAxis = cross.map((component2) => component2 / crossLength);
      const upAxis = [
        direction[1] * sideAxis[2] - direction[2] * sideAxis[1],
        direction[2] * sideAxis[0] - direction[0] * sideAxis[2],
        direction[0] * sideAxis[1] - direction[1] * sideAxis[0],
      ];
      let previousRing: number[] | undefined;
      for (const [ringCenter, ringRadius] of [
        [start, fromRadius],
        [end, toRadius],
      ] as [Vec3, number][]) {
        const ring = [];
        for (let segment = 0; segment <= 12; segment++) {
          const angle = (segment / 12) * TAU;
          const normal = [0, 1, 2].map((axis2) => sideAxis[axis2] * Math.cos(angle) + upAxis[axis2] * Math.sin(angle));
          ring.push(
            mesh.addVertex(
              ringCenter[0] + normal[0] * ringRadius * scale,
              ringCenter[1] + normal[1] * ringRadius * scale,
              ringCenter[2] + normal[2] * ringRadius * scale,
              ...(normal as Vec3),
              5,
              stoneColor,
            ),
          );
        }
        if (previousRing) {
          for (let quadIndex = 0; quadIndex < 12; quadIndex++) {
            mesh.addQuad(previousRing[quadIndex], previousRing[quadIndex + 1], ring[quadIndex + 1], ring[quadIndex]);
          }
        }
        previousRing = ring;
      }
    };
    const addBall = (cx: number, cy: number, cz: number, radius: number, widthScale = 1, heightScale = 1, depthScale = 1) => {
      const ballProfile = [];
      for (let ballStep = 0; ballStep <= 8; ballStep++) {
        const ballAngle = (ballStep / 8) * Math.PI;
        ballProfile.push([Math.sin(ballAngle) * radius * scale, -Math.cos(ballAngle) * radius * scale * heightScale]);
      }
      const ballCenter = statuePoint(cx, cy, cz);
      mesh.lathe(...ballCenter, ballProfile, 5, stoneColor, 12, 0, widthScale, depthScale);
    };
    for (const [legSide, footForward] of [
      [-1, 0.1],
      [1, -0.03],
    ]) {
      addLimb([legSide * 0.1, 0.06, footForward], [legSide * 0.11, 0.5, footForward * 0.8], 0.06, 0.08);
      addLimb([legSide * 0.11, 0.5, footForward * 0.8], [legSide * 0.1, 0.98, 0], 0.08, 0.11);
      addBall(legSide * 0.11, 0.05, footForward + 0.06, 0.12, 0.62, 0.5, 1.15);
    }
    const addTorso = (profile: number[][], torsoX: number, torsoZ: number, torsoWidth: number, torsoDepth: number) =>
      mesh.lathe(
        ...statuePoint(torsoX, 0, torsoZ),
        profile.map(([r, h]) => [r * scale, h * scale]),
        5,
        stoneColor,
        18,
        0,
        torsoWidth,
        torsoDepth,
      );
    addTorso(
      [
        [0.29, 0.5],
        [0.265, 0.75],
        [0.2, 1.03],
        [0.225, 1.2],
        [0.25, 1.38],
        [0.2, 1.5],
        [0.08, 1.56],
      ],
      0,
      -0.03,
      1,
      0.72,
    );
    addTorso(
      [
        [0.095, 1.5],
        [0.115, 1.56],
        [0.1, 1.63],
      ],
      0,
      0,
      1,
      0.95,
    );
    for (const collarSide of [-1, 1]) {
      addLimb([collarSide * 0.03, 1.02, 0.15], [collarSide * 0.13, 1.5, 0.13], 0.035, 0.045);
      addBall(collarSide * 0.225, 1.44, -0.01, 0.085);
    }
    addLimb([-0.24, 1.44, 0], [-0.44, 1.24, 0.1], 0.075, 0.06);
    addLimb([-0.44, 1.24, 0.1], [-0.72, 1.3, 0.3], 0.06, 0.042);
    addBall(-0.78, 1.32, 0.34, 0.055, 1.3, 0.55, 1);
    addLimb([-0.79, 1.33, 0.35], [-0.88, 1.38, 0.4], 0.018, 0.012);
    addLimb([0.24, 1.44, 0], [0.33, 1.17, -0.02], 0.075, 0.06);
    addLimb([0.33, 1.17, -0.02], [0.2, 1, 0.16], 0.06, 0.042);
    addBall(0.18, 0.99, 0.18, 0.05);
    addBall(0, 1.76, 0.01, 0.115, 0.86, 1.2, 1);
    addBall(0, 1.75, 0.13, 0.022, 0.8, 1.5, 1.2);
    addLimb([0, 1.62, 0.03], [0, 1.68, 0.08], 0.05, 0.045);
    for (const faceSide of [-1, 1]) {
      addBall(faceSide * 0.092, 1.7, 0.045, 0.036, 0.7, 1.7, 1);
      addBall(faceSide * 0.045, 1.79, 0.1, 0.02, 1.4, 0.5, 0.6);
    }
    for (let curl = 0; curl < 30; curl++) {
      const curlAngle = curl * 2.399;
      const curlHeight = 1 - (curl / 30) * 1.15;
      const curlRadius = Math.sqrt(1 - curlHeight * curlHeight * 0.96);
      const curlFront = -Math.sin(curlAngle) * curlRadius;
      if (!(curlFront > 0.35 && curlHeight < 0.62)) {
        addBall(Math.cos(curlAngle) * curlRadius * 0.108, 1.79 + curlHeight * 0.115, curlFront * 0.112 - 0.01, 0.036 + (curl % 3) * 0.005);
      }
    }
  }
  return mesh;
}

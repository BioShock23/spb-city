import { gildingColor } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** два минарета мечети с решёткой и куполами */
export function addMosqueMinarets(mesh: MeshBuilder) {
  const graniteGrey = [154, 149, 141];
  const latticeStone = [176, 170, 160];
  const turquoise = [70, 162, 176];
  const lightTurquoise = [128, 204, 204];
  for (const [x, y] of [
    [436.3, 1813.3],
    [460.5, 1820.1],
  ]) {
    mesh.at(x, y, 17);
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [3.4, 0],
          [3.4, 1.6],
          [2.75, 2],
          [2.5, 32],
        ],
        15,
        graniteGrey,
        {
          segments: 20,
        },
      )
      .lathe(
        0,
        32,
        0,
        [
          [2.5, 0],
          [2.7, 0.2],
          [2.7, 0.7],
          [2.6, 0.8],
          [2.9, 1.5],
          [3.2, 2.4],
          [3.3, 3],
        ],
        15,
        graniteGrey,
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        35,
        0,
        [
          [3.45, 0],
          [3.45, 0.4],
          [2.9, 0.45],
          [2.8, 6.4],
          [3.2, 6.8],
          [3.2, 7.3],
          [1.5, 7.6],
        ],
        15,
        graniteGrey,
        {
          segments: 10,
          flat: 1,
        },
      );
    const shaftRadius = (y: number) => 2.75 - (0.25 * (y - 2)) / 30 + 0.05;
    const stripEdge = (angle: number, y: number, halfAngle: number) => {
      const addVertex = (angle: number, y: number) =>
        mesh.addVertex(
          Math.cos(angle) * shaftRadius(y),
          y,
          Math.sin(angle) * shaftRadius(y),
          Math.cos(angle),
          0,
          Math.sin(angle),
          15,
          latticeStone,
          angle * 2.7,
          y,
        );
      return [addVertex(angle - halfAngle, y), addVertex(angle + halfAngle, y)];
    };
    for (const direction of [1, -1]) {
      for (let i = 0; i < 8; i++) {
        let previous = stripEdge((i / 8) * 6.2832, 2.6, 0.045);
        for (let k = 1; k <= 12; k++) {
          const y = 2.6 + k * 2.4;
          const next = stripEdge((i / 8) * 6.2832 + direction * k * 0.3927, y, 0.045);
          mesh.addQuad(previous[1], previous[0], next[0], next[1]);
          previous = next;
        }
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 14; i++) {
        const angle = ((i + row * 0.5) / 14) * 6.2832;
        const radius = 2.74 + row * 0.17;
        mesh.ball(Math.cos(angle) * radius, 32.9 + row * 0.62, Math.sin(angle) * radius, 0.26, 0.34, 0.26, 15, latticeStone, 4);
      }
    }
    for (let i = 0; i < 10; i += 2) {
      const angle = ((i + 0.5) / 10) * 6.2832;
      mesh.lathe(
        0,
        36.4,
        0,
        [
          [2.86, 0],
          [2.86, 3.4],
        ],
        18,
        [38, 44, 50],
        {
          segments: 1,
          startAngle: angle - 0.15,
          arc: 0.3,
        },
      );
    }
    mesh.lathe(
      0,
      42.5,
      0,
      [
        [1.35, 0],
        [1.25, 0.5],
        [1.2, 3.2],
        [1.55, 3.6],
      ],
      15,
      turquoise,
      {
        segments: 14,
      },
    );
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 8; i++) {
        const angle = ((i + (row % 2) * 0.5) / 8) * 6.2832;
        mesh.ball(
          Math.cos(angle) * 1.23,
          43.3 + row * 0.7,
          Math.sin(angle) * 1.23,
          0.2,
          0.3,
          0.2,
          15,
          row % 2 ? [222, 220, 206] : lightTurquoise,
          4,
        );
      }
    }
    mesh.lathe(
      0,
      46.1,
      0,
      [
        [1.5, 0],
        [1.75, 0.7],
        [1.6, 1.6],
        [1, 2.5],
        [0.1, 3.1],
      ],
      15,
      turquoise,
      {
        segments: 14,
      },
    );
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * 6.2832;
      mesh.tube(
        [
          [1.55, 46.1],
          [1.8, 46.8],
          [1.65, 47.7],
          [1.03, 48.6],
          [0.12, 49.2],
        ].map(([radius, y], index) => [Math.cos(angle) * radius, y, Math.sin(angle) * radius, 0.17 - index * 0.03, 0.17 - index * 0.03]),
        15,
        lightTurquoise,
        {
          segments: 4,
          sub: 1,
          open: 1,
        },
      );
    }
    mesh
      .lathe(
        0,
        49.1,
        0,
        [
          [0.12, 0],
          [0.06, 1.8],
        ],
        11,
        gildingColor,
        {
          segments: 6,
        },
      )
      .solid(0, 0, 5, 5);
  }
  return mesh;
}

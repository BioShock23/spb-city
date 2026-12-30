import { addStrokeText } from '../city-landmarks/kit.ts';
import { addArcLettering, placeAlongArc } from './kit.ts';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../tiles/tile-geometry.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

const windowGlass = [52, 64, 68];

/** стеклянный четырёхугольник, развёрнутый наружу */
const addGlazedQuad = (mesh: MeshBuilder, corners: number[][], outward: number[], uvScale = 2, color = windowGlass, alpha = 255) => {
  let [a, b, c, d] = corners;
  const edgeB = b.map((coord: number, axis: number) => coord - a[axis]);
  const edgeD = d.map((coord: number, axis: number) => coord - a[axis]);
  let normal = [
    edgeB[1] * edgeD[2] - edgeB[2] * edgeD[1],
    edgeB[2] * edgeD[0] - edgeB[0] * edgeD[2],
    edgeB[0] * edgeD[1] - edgeB[1] * edgeD[0],
  ];
  if (normal[0] * outward[0] + normal[1] * outward[1] + normal[2] * outward[2] < 0) {
    normal = normal.map((component) => -component);
    [a, b, c, d] = [b, a, d, c];
  }
  const acrossU = (point: number[]) => (Math.abs(normal[0]) > Math.abs(normal[2]) ? point[2] : point[0]) / uvScale;
  mesh.addQuad(
    ...([a, b, c, d].map((corner) => mesh.addVertex(...(corner as Vec3), ...(normal as Vec3), 18, color, acrossU(corner), corner[1] / uvScale, alpha)) as QuadCorners),
  );
  return mesh;
};

/** Ладожский вокзал: эстакада, арки, башни и навесы */
export function addLadozhskyStation(mesh: MeshBuilder) {
  const ironGreen = [40, 58, 52];
  const roofGrey = [62, 68, 70];
  const stoneColor = [172, 158, 142];
  const brickColor = [140, 98, 84];
  const heading = -32.3;
  const hallLength = 84;
  const stationX = 6975;
  const stationY = -796;
  const placeStation = () => mesh.at(stationX, stationY, heading);
  placeStation();
  mesh
    .box(hallLength / 2, 8.6, 0, hallLength + 4, 1.5, 32, 15, [150, 146, 138])
    .box(hallLength / 2, 7.2, 0, hallLength, 1.4, 3, 15, [128, 124, 118]);
  for (const columnX of [2, 16, 45, 74, 83]) {
    for (const columnZ of [-13, 0, 13]) {
      mesh.box(columnX, 0, columnZ, 1.5, 8.6, 1.5, 15, [158, 154, 146]).solid(columnX, columnZ, 1.5, 1.5);
    }
  }
  for (const side of [1, -1]) {
    const facadeZ = side * 13.5;
    const facadeNormal = [0, 0, side];
    for (let i = 0; i < 4; i++) {
      const x = i * 28;
      mesh.box(x, 10.1, side * 12.4, 5.4, 5.9, 3, 2, stoneColor);
      for (let band = 0; band < 4; band++) {
        mesh.box(x, 10.9 + band * 1.35, side * 12.45, 5.5, 0.4, 3, 15, [120, 84, 74]);
      }
      mesh
        .lathe(
          x,
          10.1,
          side * 13.6,
          [
            [3.3, 0],
            [3.3, 4.9],
          ],
          18,
          windowGlass,
          {
            segments: 14,
          },
        )
        .lathe(
          x,
          15,
          side * 13.6,
          [
            [3.6, 0],
            [3.6, 0.55],
            [0.1, 0.7],
          ],
          17,
          ironGreen,
          {
            segments: 14,
          },
        )
        .lathe(
          x,
          16,
          side * 10.4,
          [
            [2, 0],
            [2, 8.2],
            [2.25, 8.2],
            [2.25, 8.8],
            [1.7, 8.8],
            [1.7, 8.3],
            [0.01, 8.3],
          ],
          9,
          [128, 134, 138],
          {
            segments: 16,
          },
        );
    }
    for (let bay = 0; bay < 3; bay++) {
      const bayX = bay * 28 + 14;
      const halfSpan = 12.9;
      const eaveY = 15.6;
      const apexY = 22.9;
      addGlazedQuad(
        mesh,
        [
          [bayX - halfSpan, 10.1, facadeZ],
          [bayX + halfSpan, 10.1, facadeZ],
          [bayX + halfSpan, eaveY, facadeZ],
          [bayX - halfSpan, eaveY, facadeZ],
        ],
        facadeNormal,
        1.9,
      );
      addGlazedQuad(
        mesh,
        [
          [bayX - halfSpan, eaveY, facadeZ],
          [bayX + halfSpan, eaveY, facadeZ],
          [bayX, apexY, facadeZ],
          [bayX, apexY, facadeZ],
        ],
        facadeNormal,
        1.9,
      );
      for (const mirror of [1, -1]) {
        mesh.bar(
          bayX + mirror * (halfSpan + 0.9),
          eaveY - 0.5,
          facadeZ + side * 0.5,
          bayX,
          apexY + 0.1,
          facadeZ + side * 0.5,
          0.34,
          17,
          ironGreen,
        );
      }
      mesh
        .box(bayX, eaveY - 0.2, facadeZ + side * 0.3, 2 * halfSpan, 0.45, 0.5, 17, ironGreen)
        .box(bayX, 12.6, facadeZ + side * 0.25, 2 * halfSpan, 0.22, 0.35, 17, ironGreen);
      for (const [radius, thickness] of [
        [10.4, 0.32],
        [8.9, 0.16],
      ]) {
        let previous = null;
        for (let k = 0; k <= 16; k++) {
          const angle = (Math.PI * k) / 16;
          const point = [bayX + Math.cos(angle) * radius, 11.6 + Math.sin(angle) * radius];
          if (previous) {
            mesh.bar(previous[0], previous[1], facadeZ + side * 0.55, point[0], point[1], facadeZ + side * 0.55, thickness, 17, ironGreen);
          }
          previous = point;
        }
      }
      for (const offsetX of [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6]) {
        mesh.box(bayX + offsetX, 10.1, facadeZ + side * 0.2, 0.14, apexY - 10.3 - Math.abs(offsetX) * 0.57, 0.16, 17, ironGreen);
      }
    }
  }
  for (let bay = 0; bay < 3; bay++) {
    const bayX = bay * 28 + 14;
    for (const slope of [1, -1]) {
      mesh
        .face(
          [
            [bayX + slope * 14.2, 15, 14.8],
            [bayX + slope * 14.2, 15, -14.8],
            [bayX, 23.2, -14.8],
            [bayX, 23.2, 14.8],
          ],
          [slope, 1, 0],
          3,
          roofGrey,
        )
        .face(
          [
            [bayX + slope * 14.2, 14.8, 14.8],
            [bayX + slope * 14.2, 14.8, -14.8],
            [bayX, 23, -14.8],
            [bayX, 23, 14.8],
          ],
          [-slope, -1, 0],
          9,
          [150, 152, 150],
        );
    }
  }
  mesh
    .box(hallLength / 2, 10.1, -17.2, 74, 0.35, 3.4, 15, [150, 146, 138])
    .box(hallLength / 2, 13.2, -16.9, 72, 0.5, 4, 17, ironGreen)
    .box(hallLength / 2, 13.8, -18.7, 24, 1.7, 0.15, 15, [36, 44, 42]);
  addStrokeText(mesh, 'САНКТ-ПЕТЕРБУРГ', hallLength / 2, 14, -18.85, 1.25, 1.55, 0.12, 19, [70, 235, 140], -1);
  for (const endX of [-3, hallLength + 3]) {
    mesh.box(endX, 10.1, 0, 8, 5, 20, 22, brickColor).box(endX, 15.1, 0, 8.4, 0.5, 20.4, 15, stoneColor);
  }
  for (const towerX of [-12.8, hallLength + 15]) {
    placeStation();
    mesh.lathe(
      towerX,
      0,
      0,
      [
        [14.7, 0],
        [14.7, 9.9],
        [14, 10.1],
        [14, 23],
        [14.35, 23.1],
        [14.35, 23.9],
        [13.5, 23.9],
        [13.5, 22.9],
        [0.01, 22.9],
      ],
      22,
      brickColor,
      {
        segments: 40,
        hard: 1,
      },
    );
    for (let ring = 0; ring < 11; ring++) {
      mesh.lathe(
        towerX,
        1.2 + ring * 2.1,
        0,
        [
          [ring < 4 ? 14.78 : 14.09, 0],
          [ring < 4 ? 14.78 : 14.09, 0.42],
        ],
        15,
        stoneColor,
        {
          segments: 40,
        },
      );
    }
    mesh.round(towerX, 0, 14.8);
    const towerSpot = mesh.w(towerX, 0);
    const towerWorldX = towerSpot[0];
    const towerWorldY = -towerSpot[1];
    for (let row = 0; row < 5; row++) {
      placeAlongArc(mesh, towerWorldX, towerWorldY, 14.02, 0, (Math.PI * 2 * 21) / 22, 22, (windowMesh) =>
        windowMesh
          .box(0, 11.6 + row * 2.3, 0, 1.35, 1.25, 0.14, 18, [44, 52, 58], 191)
          .box(0, 11.5 + row * 2.3, 0.02, 1.6, 0.16, 0.22, 15, stoneColor),
      );
    }
    placeAlongArc(mesh, towerWorldX, towerWorldY, 14.75, 0, (Math.PI * 2 * 15) / 16, 16, (windowMesh) =>
      windowMesh.lathe(
        0,
        7.6,
        0,
        [
          [0.95, -0.06],
          [0.95, 0.06],
          [0.01, 0.07],
        ],
        18,
        [44, 52, 58],
        {
          segments: 12,
        },
      ),
    );
    addArcLettering(
      mesh,
      'ЛАДОЖСКИЙ ВОКЗАЛ',
      towerWorldX,
      towerWorldY,
      13.6,
      (towerX < 0 ? 22 : 42) * DEG_TO_RAD,
      0.108,
      24.4,
      1.9,
      0.13,
      19,
      [226, 230, 232],
    );
  }
  {
    const concourseOutline = [
      [7035.5, -714],
      [7103, -757.6],
      [7094.5, -771.2],
      [7098, -773],
      [7063.8, -827],
      [7057, -831.5],
      [6989, -786.5],
    ];
    const cornerCount = concourseOutline.length;
    const concourseCenter = [7050, -775];
    mesh.at(0, 0);
    const centerVertex = mesh.addVertex(concourseCenter[0], 10, -concourseCenter[1], 0, 1, 0, 42, [96, 96, 98], 0, 0);
    const ringVertices = concourseOutline.map(([px, py]) => mesh.addVertex(px, 10, -py, 0, 1, 0, 42, [96, 96, 98], px, py));
    for (let i = 0; i < cornerCount; i++) {
      mesh.indices.push(
        centerVertex,
        ringVertices[i],
        ringVertices[(i + 1) % cornerCount],
        centerVertex,
        ringVertices[(i + 1) % cornerCount],
        ringVertices[i],
      );
    }
    for (let i = 0; i < cornerCount; i++) {
      const [ax, ay] = concourseOutline[i];
      const [bx, by] = concourseOutline[(i + 1) % cornerCount];
      const wallLength = vectorLength(bx - ax, by - ay);
      if (!(wallLength < 9 || i == 5)) {
        mesh
          .at((ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax) / DEG_TO_RAD)
          .box(0, 8.3, 0, wallLength, 2, 0.6, 15, [196, 194, 186])
          .box(0, 0, 1.6, wallLength, 8.4, 0.3, 18, [36, 42, 46])
          .rail(
            [
              [-wallLength / 2, 0],
              [wallLength / 2, 0],
            ],
            10.3,
            1.1,
            ironGreen,
          );
        for (let i = 0, columns = Math.round(wallLength / 5.6); i <= columns; i++) {
          mesh.box(-wallLength / 2 + (wallLength * i) / columns, 0, 0, 0.9, 8.4, 0.9, 15, [204, 202, 194]);
        }
        mesh.solid(0, 1.6, wallLength, 0.4);
      }
    }
  }
  mesh.at(6931, -768, 57.9);
  for (const [z0, z1, x0, x1, floorY] of [
    [-35.5, -11.8, -33, 37, 4.5],
    [-11.4, 16, -28, 28, 3.6],
  ]) {
    const midZ = (z0 + z1) / 2;
    const halfDepth = (z1 - z0) / 2;
    const midX = (x0 + x1) / 2;
    const glassColor = [58, 72, 78];
    mesh.box(midX, floorY, midZ, x1 - x0, 0.7, z1 - z0, 15, [120, 118, 114]);
    for (let i = 0; i <= 6; i++) {
      for (const columnZ of [z0 + 0.6, z1 - 0.6]) {
        mesh.box(x0 + ((x1 - x0) * i) / 6, 0, columnZ, 0.7, floorY, 0.7, 15, [128, 126, 120]);
      }
    }
    for (const side of [1, -1]) {
      const faceZ = midZ + side * halfDepth;
      addGlazedQuad(
        mesh,
        [
          [x0, floorY + 0.7, faceZ],
          [x1, floorY + 0.7, faceZ],
          [x1, 10.4, faceZ],
          [x0, 10.4, faceZ],
        ],
        [0, 0, side],
        1.7,
        glassColor,
      );
      for (let i = 0; i <= 10; i++) {
        mesh.box(x0 + ((x1 - x0) * i) / 10, floorY + 0.7, faceZ + side * 0.1, 0.25, 10.4 - floorY - 0.7, 0.25, 17, ironGreen);
      }
      mesh.face(
        [
          [x0 - 0.8, 10, faceZ + side * 0.9],
          [x1 + 0.8, 10, faceZ + side * 0.9],
          [x1 + 0.8, 16.6, midZ],
          [x0 - 0.8, 16.6, midZ],
        ],
        [0, 1, side],
        3,
        [74, 82, 88],
      );
      const gableX = side > 0 ? x1 : x0;
      addGlazedQuad(
        mesh,
        [
          [gableX, floorY + 0.7, midZ - halfDepth],
          [gableX, floorY + 0.7, midZ + halfDepth],
          [gableX, 10.4, midZ + halfDepth],
          [gableX, 10.4, midZ - halfDepth],
        ],
        [side, 0, 0],
        1.7,
        glassColor,
      );
      addGlazedQuad(
        mesh,
        [
          [gableX, 10.4, midZ - halfDepth],
          [gableX, 10.4, midZ + halfDepth],
          [gableX, 16.4, midZ],
          [gableX, 16.4, midZ],
        ],
        [side, 0, 0],
        1.7,
        glassColor,
      );
      mesh.bar(gableX + side * 0.1, 12.2, midZ - 1.9, gableX + side * 0.1, 12.2, midZ + 1.9, 0.1, 17, ironGreen);
      let previous = null;
      for (let k = 0; k <= 14; k++) {
        const angle = (k / 7) * Math.PI;
        const point = [12.2 + Math.sin(angle) * 2.1, midZ + Math.cos(angle) * 2.1];
        if (previous) {
          mesh.bar(gableX + side * 0.15, previous[0], previous[1], gableX + side * 0.15, point[0], point[1], 0.2, 9, [196, 200, 200]);
        }
        previous = point;
      }
      for (const side2 of [1, -1]) {
        mesh.bar(gableX + side * 0.3, 10.2, midZ + side2 * halfDepth, gableX + side * 0.3, 16.5, midZ, 0.22, 17, ironGreen);
      }
    }
    mesh.solid(midX, midZ, x1 - x0, 0.5);
  }
}

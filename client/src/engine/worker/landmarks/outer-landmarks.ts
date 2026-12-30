import { packedGroundAreasPacked } from './outer-landmarks.data.ts';
import { createVlqReader, getFountains } from '../../shared/city/fountains.ts';
import { addStrokeText } from './city-landmarks/kit.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { DEG_TO_RAD } from '../../shared/people/pose.ts';
import { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import { addLadozhskyStation } from './outer-landmarks/add-ladozhsky-station.ts';
import { addSeaTerminal } from './outer-landmarks/add-sea-terminal.ts';
import { addNationalLibrary } from './outer-landmarks/add-national-library.ts';
import { addSevkabelPort } from './outer-landmarks/add-sevkabel-port.ts';
import { flowerbeds, shrubBeds, treeRows } from '../../shared/city/tree-rows.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { ExtendedStreetKit } from '../props/sidewalk-furniture/extend-street-kit.ts';

const packedGroundAreas = packedGroundAreasPacked;

export const decodeGroundAreas = () => {
  const areas = [];
  const read = createVlqReader(packedGroundAreas);
  let x = 0;
  let y = 0;
  for (; !read.end();) {
    const header = read();
    const points = [];
    for (let i = 0; i < header >> 2; i++) {
      x += read();
      y += read();
      points.push(x * 0.8, y * 0.8);
    }
    areas.push({
      outline: points,
      layer: (header >> 1) & 1,
      isHole: header & 1,
    });
  }
  return areas;
};

/** павильон метро Кировский завод с колоннадой */
function addKirovskyZavodPavilion(mesh: MeshBuilder) {
  const columnGreen = [82, 112, 98];
  const darkGreen = [58, 84, 74];
  const creamColor = [214, 206, 176];
  mesh.at(-2989.4, -6408.55, 63.9);
  mesh
    .box(0, 0, -14.6, 25.6, 10.4, 23.4, 2, creamColor)
    .box(0, 0, -14.6, 26, 1, 23.8, 16, darkGreen)
    .box(-3, 0, -43, 46, 9.4, 23, 2, creamColor)
    .box(-3, 9.4, -43, 47, 0.5, 24, 15, columnGreen)
    .box(0, 4.9, -14.6, 25.9, 0.5, 23.7, 15, columnGreen)
    .solid(0, -14.6, 25.6, 23.4)
    .solid(-3, -43, 46, 23);
  mesh
    .box(0, 0, -1.6, 20.6, 0.45, 4.2, 16, [128, 122, 116])
    .box(0, 8.7, -1.5, 20.4, 1.5, 4, 15, darkGreen)
    .box(0, 10.2, -1.4, 22, 0.4, 5.2, 15, creamColor)
    .box(0, 10.4, -14, 27.4, 0.45, 25.2, 15, creamColor)
    .box(0, 10.8, -14, 20, 1.2, 18, 15, creamColor)
    .box(0, 12, -14, 21, 0.35, 19, 15, columnGreen);
  for (let i = 0; i < 7; i++) {
    const columnX = (i - 3) * 2.95;
    mesh
      .lathe(
        columnX,
        0.45,
        -0.4,
        [
          [0.72, 0],
          [0.72, 0.25],
          [0.6, 0.35],
          [0.54, 7.4],
          [0.6, 7.45],
          [0.6, 7.6],
          [0.8, 7.8],
          [0.8, 8.25],
        ],
        15,
        columnGreen,
        {
          segments: 16,
        },
      )
      .solid(columnX, -0.4, 1.2, 1.2);
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 2.95;
    mesh.box(x, 0.5, -2.8, 1.7, 3.6, 0.15, 18, [40, 48, 50], 191).box(x, 5.7, -2.8, 1.7, 2.6, 0.15, 18, [40, 48, 50], 191);
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      for (const windowY of [1.2, 5.8]) {
        mesh.box(side * 12.85, windowY, -6 - i * 4.2, 0.15, 2.8, 1.8, 18, [40, 48, 50], 191);
      }
    }
  }
  for (const pylonX of [14.6, 20.4]) {
    mesh
      .box(pylonX, 0, -3, 1.7, 6, 1.7, 2, columnGreen)
      .box(pylonX, 6, -3, 2.1, 0.4, 2.1, 15, darkGreen)
      .lathe(
        pylonX,
        6.4,
        -3,
        [
          [1.1, 0],
          [0.05, 1.3],
        ],
        15,
        columnGreen,
        {
          segments: 4,
        },
      )
      .solid(pylonX, -3, 1.7, 1.7);
  }
  for (let i = 0; i < 13; i++) {
    mesh.bar(15.7 + i * 0.32, 0.2, -3, 15.7 + i * 0.32, 3.6, -3, 0.03, 17, darkGreen);
  }
  mesh.solid(17.5, -3, 4, 0.3);
}

/** фасад с колоннадой на Васильевском, какое здание не ясно */
function addVasilievskyColonnade(mesh: MeshBuilder) {
  const whiteColor = [232, 230, 222];
  const yellowColor = [222, 196, 146];
  mesh.at(-3588.85, -762.95, 119.5);
  mesh
    .box(0, 0, 0.12, 26.6, 2.1, 0.5, 16, [128, 92, 84])
    .box(0, 8.1, 0.35, 27.4, 0.55, 1.2, 15, whiteColor)
    .box(0, 18.2, 0.5, 27.4, 1.5, 1.5, 15, whiteColor)
    .box(0, 19.7, 0.7, 28.4, 0.5, 2, 15, whiteColor)
    .box(0, 20.2, -0.6, 26.5, 2, 2.4, 15, yellowColor)
    .box(0, 22.2, -0.5, 27.2, 0.4, 3, 15, whiteColor);
  for (let i = 0; i < 8; i++) {
    const columnX = (i - 3.5) * 3.55;
    mesh.lathe(
      columnX,
      8.65,
      0.5,
      [
        [0.78, 0],
        [0.78, 0.35],
        [0.62, 0.5],
        [0.54, 8.7],
        [0.62, 8.8],
        [0.62, 8.95],
        [0.8, 9.2],
        [0.8, 9.55],
      ],
      15,
      whiteColor,
      {
        segments: 14,
      },
    );
    if (i < 7) {
      for (let i = 0; i < 5; i++) {
        mesh.box(columnX + 0.9 + i * 0.44, 8.65, 0.8, 0.16, 0.9, 0.16, 15, whiteColor);
      }
    }
    if (i < 7) {
      mesh.box(columnX + 1.775, 9.5, 0.8, 2.3, 0.14, 0.3, 15, whiteColor);
    }
  }
  mesh.box(0, 0, 1, 11, 0.9, 2.6, 16, [128, 92, 84]).box(0, 5.4, 0.9, 10.6, 1.6, 1.7, 15, whiteColor);
  for (const pedestalX of [-4.7, -1.65, 1.65, 4.7]) {
    mesh.box(pedestalX, 0.9, 0.9, 1.2, 4.5, 1.5, 15, whiteColor);
  }
  for (const doorX of [-3.2, 0, 3.2]) {
    mesh.box(doorX, 0.9, 0.3, 1.8, 4.4, 0.2, 18, [40, 46, 50]);
  }
  mesh.solid(0, 1, 11, 2.6);
}

/** дома на ножках: корпуса на опорах */
function addStiltHouses(mesh: MeshBuilder) {
  const concreteColor = [178, 172, 160];
  const darkConcrete = [118, 116, 110];
  mesh.at(-4764.2, 1109, -16.8);
  for (const [fromX, toX, backZ, frontZ] of [
    [-140.4, -1.4, -14, 0.4],
    [-326.2, -187.2, -12.4, 2.2],
    [-512, -373.1, -10.6, 4],
    [-5.2, 48.7, -26, -13.1],
    [-193.6, -179.1, -40, -11.3],
    [-187.2, -165.6, -32, -14.2],
    [-159.9, -139.6, -32.4, -14.3],
    [-147.8, -132.5, -40.4, -11.8],
    [-379.4, -364.9, -38.1, -9.4],
    [-372.7, -351.5, -30.2, -12.3],
    [-345.7, -325.4, -30.6, -12.5],
    [-333.5, -318.3, -38.6, -9.9],
    [-565.3, -550.7, -36.5, -7.8],
    [-558.8, -537.3, -28.4, -10.6],
    [-531.5, -511.3, -28.8, -10.8],
    [-519.4, -504.1, -36.8, -8.2],
  ]) {
    const blockLength = toX - fromX;
    const midX = (fromX + toX) / 2;
    const isLong = blockLength > 100;
    const setback = isLong ? 3.6 : 2.4;
    const coreZ = (backZ + frontZ - (isLong ? 1.2 : 0)) / 2;
    const coreDepth = frontZ - backZ - setback * 2 + (isLong ? 1.2 : 0);
    mesh
      .box(midX, 0, coreZ, blockLength - 3, 6.5, coreDepth, 2, darkConcrete)
      .box(midX, 6.1, (backZ + frontZ) / 2, blockLength - 0.8, 0.5, frontZ - backZ - 0.8, 15, concreteColor)
      .solid(midX, coreZ, blockLength - 3, coreDepth);
    if (isLong) {
      for (let i = 0; i < 34; i++) {
        mesh.box(fromX + 4 + i * 4, 0.9, frontZ - setback - 0.1, 2.7, 3.6, 0.12, 18, [40, 46, 50], i % 3 ? 191 : 240);
      }
    }
    const bays = Math.max(2, Math.round(blockLength / 6));
    for (let i = 0; i <= bays; i++) {
      for (const legZ of isLong ? [frontZ - 1.3] : [frontZ - 1, backZ + 1]) {
        const legX = fromX + 1.4 + ((blockLength - 2.8) * i) / bays;
        mesh.beam(legX, 0, legZ, legX, 6.2, legZ, 0.45, 0.55, 0.65, 0.95, 15, concreteColor).solid(legX, legZ, 1, 1.2);
      }
    }
  }
}

/** четыре башни Александро-Невской лавры с куполами */
function addLavraTowers(mesh: MeshBuilder) {
  const whiteColor = [236, 230, 218];
  const salmonColor = [214, 136, 112];
  for (const [x, y, baseHeight, radius, hasSquareBase, wallColor] of [
    [3879.5, -1951.5, 11, 3.1, 1, salmonColor],
    [3965.5, -2164.5, 11, 3.1, 1, salmonColor],
    [4061, -1834, 14.5, 4.4, 0, [204, 112, 92]],
    [4160, -2114, 12, 3.9, 0, salmonColor],
  ] satisfies [x: number, y: number, baseHeight: number, radius: number, hasSquareBase: number, wallColor: number[]][]) {
    mesh.at(x, y, -66.3);
    let topY = baseHeight;
    if (hasSquareBase) {
      mesh
        .box(0, 0, 0, 14.6, baseHeight + 3.6, 14.6, 15, wallColor)
        .box(0, baseHeight + 3, 0, 15.4, 0.7, 15.4, 15, whiteColor)
        .lathe(
          0,
          baseHeight + 3.7,
          0,
          [
            [10.8, 0],
            [4.6, 3],
          ],
          3,
          [168, 84, 80],
          {
            segments: 4,
            flat: 1,
            startAngle: Math.PI / 4,
          },
        );
      topY += 5.6;
    } else {
      mesh
        .box(0, topY, 0, radius * 2.3, 3, radius * 2.3, 15, wallColor)
        .box(0, topY + 2.6, 0, radius * 2.4, 0.5, radius * 2.4, 15, whiteColor);
      topY += 3;
    }
    const drumHeight = radius * 2;
    mesh
      .lathe(
        0,
        topY,
        0,
        [
          [radius, 0],
          [radius, drumHeight],
        ],
        15,
        wallColor,
        {
          segments: 8,
          hard: 1,
        },
      )
      .lathe(
        0,
        topY,
        0,
        [
          [radius * 1.05, 0],
          [radius * 1.05, 0.6],
        ],
        15,
        whiteColor,
        {
          segments: 8,
        },
      )
      .lathe(
        0,
        topY + drumHeight - 0.7,
        0,
        [
          [radius * 1.04, 0],
          [radius * 1.14, 0.4],
          [radius * 1.14, 0.8],
        ],
        15,
        whiteColor,
        {
          segments: 8,
        },
      );
    for (let i = 0; i < 8; i++) {
      const midAngle = ((i + 0.5) * Math.PI) / 4;
      const cos = Math.cos(midAngle);
      const sin = Math.sin(midAngle);
      const cornerAngle = (i * Math.PI) / 4;
      const faceRadius = radius * 0.945;
      const halfWindow = radius * 0.2;
      const facePoint = (across: number, pointY: number, outset: number) => [
        cos * (faceRadius + outset) - sin * across,
        pointY,
        sin * (faceRadius + outset) + cos * across,
      ];
      mesh
        .face(
          [
            facePoint(-halfWindow * 1.5, topY + drumHeight * 0.2, 0.04),
            facePoint(halfWindow * 1.5, topY + drumHeight * 0.2, 0.04),
            facePoint(halfWindow * 1.5, topY + drumHeight * 0.8, 0.04),
            facePoint(-halfWindow * 1.5, topY + drumHeight * 0.8, 0.04),
          ],
          [cos, 0, sin],
          15,
          whiteColor,
        )
        .face(
          [
            facePoint(-halfWindow, topY + drumHeight * 0.26, 0.08),
            facePoint(halfWindow, topY + drumHeight * 0.26, 0.08),
            facePoint(halfWindow, topY + drumHeight * 0.74, 0.08),
            facePoint(-halfWindow, topY + drumHeight * 0.74, 0.08),
          ],
          [cos, 0, sin],
          18,
          [46, 50, 58],
        );
      mesh.bar(
        Math.cos(cornerAngle) * radius,
        topY,
        Math.sin(cornerAngle) * radius,
        Math.cos(cornerAngle) * radius,
        topY + drumHeight,
        Math.sin(cornerAngle) * radius,
        radius * 0.09,
        15,
        whiteColor,
      );
    }
    topY += drumHeight;
    mesh
      .dome(0, topY, 0, radius * 1.05, radius * 0.95, 3, [72, 72, 76], {
        segments: 16,
      })
      .lathe(
        0,
        topY + radius * 0.85,
        0,
        [
          [radius * 0.36, 0],
          [radius * 0.36, radius * 0.8],
          [radius * 0.5, radius * 0.86],
          [radius * 0.44, radius * 1.02],
        ],
        15,
        whiteColor,
        {
          segments: 8,
        },
      )
      .onion(0, topY + radius * 1.85, 0, radius * 0.4, radius * 1.15, 11, [255, 190, 70]);
  }
}

/** Ледовый дворец: овальный корпус, мачта и вывеска */
function addIcePalace(mesh: MeshBuilder) {
  const metalColor = [182, 188, 192];
  const glassColor = [40, 52, 62];
  const ovalOptions = {
    segments: 72,
    scaleX: 1.56,
    scaleZ: 1.02,
  };
  mesh
    .at(8481, -1949, -26.1)
    .lathe(
      0,
      0,
      0,
      [
        [46, 0],
        [46, 6],
      ],
      15,
      [150, 148, 144],
      ovalOptions,
    )
    .lathe(
      0,
      6,
      0,
      [
        [48, 0],
        [49.4, 11],
      ],
      18,
      glassColor,
      ovalOptions,
    );
  for (let band = 0; band < 4; band++) {
    mesh.lathe(
      0,
      7.6 + band * 2.5,
      0,
      [
        [48.4 + band * 0.32, 0],
        [48.5 + band * 0.32, 0.75],
      ],
      17,
      metalColor,
      ovalOptions,
    );
  }
  mesh.lathe(
    0,
    16.8,
    0,
    [
      [49.6, 0],
      [52, 6.6],
      [51.6, 6.9],
      [47.5, 5.4],
    ],
    17,
    metalColor,
    ovalOptions,
  );
  for (let rib = 0; rib < 5; rib++) {
    mesh.lathe(
      0,
      17.8 + rib * 1.05,
      0,
      [
        [50.05 + rib * 0.38, 0],
        [50.1 + rib * 0.38, 0.14],
      ],
      17,
      [128, 134, 140],
      ovalOptions,
    );
  }
  mesh.lathe(
    0,
    22.1,
    0,
    [
      [48, 0],
      [34, 1.4],
      [16, 2.1],
      [0.01, 2.3],
    ],
    3,
    [78, 82, 88],
    ovalOptions,
  );
  for (const hatchX of [-34, -6, 22]) {
    mesh.box(hatchX, 22.8, -30, 1.2, 4.6, 2.4, 17, metalColor);
  }
  for (const [legX, legZ] of [
    [62, 24],
    [62, 26.4],
    [64.4, 24],
    [64.4, 26.4],
  ]) {
    mesh.bar(legX, 0, legZ, 63.2, 42, 25.2, 0.12, 17, metalColor);
  }
  for (let rungY = 4; rungY < 42; rungY += 3.6) {
    const halfSize = 1.2 * (1 - rungY / 42) + 0.05;
    mesh.box(63.2, rungY, 25.2, 2 * halfSize, 0.12, 2 * halfSize, 17, metalColor);
  }
  mesh
    .box(-31.5, 0.3, 65.55, 104, 3.3, 0.2, 18, glassColor)
    .box(-31.5, 3.6, 65.7, 106, 0.5, 0.7, 17, metalColor)
    .box(-31.5, 6, 65, 106, 0.9, 0.25, 15, [176, 150, 136]);
  addStrokeText(mesh, 'ЛЕДОВЫЙ ДВОРЕЦ', -31, 6.9, 65.2, 2.2, 1.6, 0.15, 19, [232, 70, 54]);
  mesh.solid(0, 0, 104, 82).solid(0, 0, 136, 46);
}

/** чаши фонтанов и прудов с водой и бортиками */
function addFountainBasins(mesh: MeshBuilder) {
  const stoneColor = [156, 148, 140];
  const waterColor = [96, 122, 134];
  for (const fountain of getFountains()) {
    const { x, y, r: radius, outline } = fountain;
    if (!outline) {
      mesh
        .at(x, y)
        .lathe(
          0,
          0,
          0,
          [
            [radius + 0.45, 0],
            [radius + 0.45, 0.5],
            [radius + 0.3, 0.62],
            [radius + 0.05, 0.62],
            [radius - 0.05, 0.3],
          ],
          16,
          stoneColor,
          {
            segments: radius > 4 ? 28 : 18,
          },
        )
        .lathe(
          0,
          0.42,
          0,
          [
            [radius - 0.02, 0],
            [0.01, 0.02],
          ],
          18,
          waterColor,
          {
            segments: radius > 4 ? 28 : 18,
          },
        )
        .lathe(
          0,
          0.3,
          0,
          [
            [0.5, 0],
            [0.34, 0.5],
            [0.2, 0.9],
            [0.05, 1],
          ],
          16,
          stoneColor,
          {
            segments: 10,
          },
        )
        .solid(0, 0, radius * 1.6, radius * 1.6);
      continue;
    }
    const cornerCount = outline.length;
    const centerVertex = (mesh.at(x, y), mesh.addVertex(0, 0.42, 0, 0, 1, 0, 18, waterColor, 0, 0));
    const ringVertices = outline.map(([px, py]) => mesh.addVertex(px, 0.42, -py, 0, 1, 0, 18, waterColor, px, py));
    for (let i = 0; i < cornerCount; i++) {
      mesh.indices.push(centerVertex, ringVertices[i], ringVertices[(i + 1) % cornerCount]);
    }
    for (let i = 0; i < cornerCount; i++) {
      const [ax, ay] = outline[i];
      const [bx, by] = outline[(i + 1) % cornerCount];
      const edgeLength = vectorLength(bx - ax, by - ay);
      mesh
        .at(x + (ax + bx) / 2, y + (ay + by) / 2, Math.atan2(by - ay, bx - ax) * 57.29578)
        .box(0, 0, 0, edgeLength + 0.4, 0.55, 0.42, 16, stoneColor);
      mesh.solids.push([x + ax, y + ay, x + bx, y + by]);
    }
  }
}

/** участок ЗСД: точки x, y, высоты и ширина дороги */
export type DiameterSection = [points: number[], heights: number[], deckWidth: number];

/** ЗСД: боковые балки, панели и фонарные дуги */
function addWesternDiameterDetails(mesh: MeshBuilder, sections: DiameterSection[]) {
  const steelColor = [190, 194, 194];
  const panelColor = [198, 188, 164];
  const stripeColor = [164, 154, 132];
  for (const [points, heights, deckWidth] of sections) {
    let lampPhase = 9;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (segmentLength < 0.5) {
        continue;
      }
      const startHeight = heights[i / 2];
      const endHeight = heights[i / 2 + 1];
      const dirX = dx / segmentLength;
      const dirY = dy / segmentLength;
      const sideOffset = deckWidth / 2 + 0.25;
      const midX = points[i] + dx / 2 + dirY * sideOffset;
      const midY = points[i + 1] + dy / 2 - dirX * sideOffset;
      const heading = Math.atan2(dy, dx) / DEG_TO_RAD;
      mesh.at(midX, midY, heading);
      const halfLength = segmentLength / 2 + 0.05;
      const addSidePanel = (fromY: number, toY: number, color: number[], depth: number) => {
        for (const face of [1, -1]) {
          const z = depth + face * 0.05;
          mesh.face(
            [
              [-halfLength, startHeight + fromY, z],
              [halfLength, endHeight + fromY, z],
              [halfLength, endHeight + toY, z],
              [-halfLength, startHeight + toY, z],
            ],
            [0, 0, face],
            17,
            color,
          );
        }
      };
      if ((startHeight > 2.5 || endHeight > 2.5) && (points[i + 1] < -3300 || points[i + 1] > 4300)) {
        addSidePanel(0.5, 1.7, panelColor, -1.72);
        addSidePanel(1.62, 1.8, stripeColor, -1.8);
        addSidePanel(1.75, 2.9, panelColor, -1.66);
      }
      for (let along = 36 - lampPhase; along < segmentLength; along += 36) {
        const t = along / segmentLength;
        const deckY = startHeight + (endHeight - startHeight) * t + 0.5;
        const lampX = along - segmentLength / 2;
        let previous: number[] | null = null;
        for (let k = 0; k <= 5; k++) {
          const t = k / 5;
          const point = [deckY + 9.4 * (1 - (1 - t) ** 1.6), -4.8 * t ** 2.3];
          if (previous) {
            const thickness = 0.18 - 0.017 * k;
            const sideQuad = (dy: number, dz: number) => [
              [lampX - thickness, previous![0] + dy, previous![1] + dz],
              [lampX + thickness, previous![0] + dy, previous![1] + dz],
              [lampX + thickness, point[0] + dy, point[1] + dz],
              [lampX - thickness, point[0] + dy, point[1] + dz],
            ];
            const endCap = [
              [lampX, previous[0] - 0.12, previous[1] - 0.18],
              [lampX, previous[0] + 0.12, previous[1] + 0.18],
              [lampX, point[0] + 0.12, point[1] + 0.18],
              [lampX, point[0] - 0.12, point[1] - 0.18],
            ];
            mesh.face(sideQuad(0.12, 0.18), [0, 0.4, 1], 17, steelColor).face(sideQuad(-0.12, -0.18), [0, -0.4, -1], 17, steelColor);
            for (const side of [1, -1]) {
              mesh.face(
                endCap.map((corner) => [lampX + side * thickness, corner[1], corner[2]]),
                [side, 0, 0],
                17,
                steelColor,
              );
            }
          }
          previous = point;
        }
        mesh.box(lampX, deckY + 9.28, -5.1, 0.3, 0.1, 0.9, 19, [255, 216, 158]);
      }
      lampPhase = (lampPhase + segmentLength) % 36;
    }
  }
}

const createDiscardingMesh = () => {
  const mesh = new MeshBuilder();
  mesh.at = (...args) => {
    mesh.vertexCount = 0;
    return MeshBuilder.prototype.at.apply(mesh, args);
  };
  return mesh;
};

export const buildLandmarkShells = () => {
  const mesh = new MeshBuilder();
  addLadozhskyStation(mesh);
  addSeaTerminal(mesh);
  addNationalLibrary(mesh);
  addSevkabelPort(mesh, createDiscardingMesh());
  addKirovskyZavodPavilion(mesh);
  addVasilievskyColonnade(mesh);
  addStiltHouses(mesh);
  addIcePalace(mesh);
  addLavraTowers(mesh);
  return mesh;
};

export const buildLandmarkGround = () => {
  const mesh = new MeshBuilder();
  addSevkabelPort(createDiscardingMesh(), mesh);
  addFountainBasins(mesh);
  return mesh;
};

export const buildWesternDiameterMesh = (sections: DiameterSection[] = []) => {
  const mesh = new MeshBuilder();
  addWesternDiameterDetails(mesh, sections);
  return mesh;
};

const squareGroveRects = [
  [356, -9788, 383, -9766],
  [430, -9786, 466, -9757],
  [427, -9602, 452, -9574],
  [352, -9603, 376, -9575],
];

const pickTreeSeed = (isConifer: Flag, random: number) => {
  for (let i = 0; i < 999; i++) {
    const seed = (random + i * 0.00437) % 1;
    const shade = (seed * 91.7) % 1;
    if ((seed * 13.7) % 1 < 0.76 && (isConifer ? shade > 0.965 && shade < 0.995 : shade < 0.3)) {
      return seed;
    }
  }
  return 0.5;
};

/** деревья, ряды и кусты Московской площади в плитке */
export function plantMoscowSquare(plants: number[], tileX: number, tileY: number, tileSize: number, isFree: (x: number, y: number) => unknown, hashAt: (x: number, y: number) => number) {
  const isInTile = (x: number, y: number) => x >= tileX && x < tileX + tileSize && y >= tileY && y < tileY + tileSize;
  for (const [x0, y0, x1, y1] of squareGroveRects) {
    if (!(x1 < tileX || x0 > tileX + tileSize || y1 < tileY || y0 > tileY + tileSize)) {
      for (let i = plants.length - 4; i >= 0; i -= 4) {
        if (plants[i] + tileX > x0 - 1 && plants[i] + tileX < x1 + 1 && tileY - plants[i + 1] > y0 - 1 && tileY - plants[i + 1] < y1 + 1) {
          plants.splice(i, 4);
        }
      }
      for (let gridY = y0 + 2; gridY < y1; gridY += 5.6) {
        for (let gridX = x0 + 2; gridX < x1; gridX += 5.6) {
          const noise = hashAt(Math.round(gridX), Math.round(gridY));
          const treeX = gridX + (noise - 0.5) * 3;
          const treeY = gridY + (((noise * 37) % 1) - 0.5) * 3;
          if ((noise * 17) % 1 > 0.16 && isInTile(treeX, treeY) && isFree(treeX - tileX, treeY - tileY)) {
            plants.push(treeX - tileX, -(treeY - tileY), 11 + noise * 7, pickTreeSeed(1, noise));
          }
        }
      }
    }
  }
  for (const [ax, ay, bx, by, kind] of treeRows) {
    const count = Math.round(vectorLength(bx - ax, by - ay) / 5.6);
    for (let i = 0; i <= count; i++) {
      const rowX = ax + ((bx - ax) * i) / count;
      const rowY = ay + ((by - ay) * i) / count;
      const noise = hashAt(Math.round(rowX), Math.round(rowY));
      if (isInTile(rowX, rowY)) {
        for (let j = plants.length - 4; j >= 0; j -= 4) {
          if (vectorLength(plants[j] + tileX - rowX, tileY - plants[j + 1] - rowY) < 3.2) {
            plants.splice(j, 4);
          }
        }
        plants.push(
          rowX - tileX,
          -(rowY - tileY),
          kind == 1 ? 12 + noise * 5 : kind ? 9 + noise * 5 : 5.6 + noise * 0.8,
          pickTreeSeed(kind == 1, noise),
        );
      }
    }
  }
  for (const [bedX, bedY, halfWidth, halfLength] of shrubBeds) {
    if (isInTile(bedX, bedY)) {
      for (let offsetY = -halfLength; offsetY <= halfLength + 0.01; offsetY += 1.1) {
        for (const offsetX of [-halfWidth, 0, halfWidth]) {
          const noise = hashAt(Math.round((bedX + offsetX) * 9), Math.round((bedY + offsetY) * 9));
          const bushX = bedX + offsetX * 0.9 + (noise - 0.5) * 0.4;
          const bushY = bedY + offsetY;
          if (isInTile(bushX, bushY)) {
            plants.push(
              bushX - tileX,
              -(bushY - tileY),
              1.5 + noise * 0.35 - (offsetX && Math.abs(offsetY) > halfLength - 0.2 ? 0.25 : 0),
              pickTreeSeed(0, noise),
            );
          }
        }
      }
    }
  }
}

type FlowerbedKind = 'bowl' | 'ball';

type DrawFlowerbed = (x: number, y: number, z: number, yaw: number, seed: number) => void;

export function placeSquareFlowerbeds(flora: Pick<ExtendedStreetKit, 'carpet'> & Record<FlowerbedKind, DrawFlowerbed>, tileX: number, tileY: number, tileSize: number) {
  for (const [kind, x, y, angle = 0, carpetLength, carpetWidth] of flowerbeds) {
    if (x >= tileX && x < tileX + tileSize && y >= tileY && y < tileY + tileSize) {
      if (kind == 'carpet') {
        flora.carpet(x - tileX, y - tileY, 0.16, (angle * Math.PI) / 180, carpetLength!, carpetWidth!);
      } else {
        flora[kind as FlowerbedKind](x - tileX, y - tileY, 0.16, 0, Math.abs(x * 7.31 + y * 3.17) % 1);
      }
    }
  }
}

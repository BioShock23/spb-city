import { addColumn, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon } from '../../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../../shared/geometry/lettering.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** павильон метро «Площадь Восстания» с ротондой и шпилем */
export function addVosstaniyaStation(mesh: MeshBuilder) {
  const facadeCream = [220, 202, 150];
  const roofGrey = [150, 154, 152];
  const ironBlack = [34, 36, 38];
  const centerX = 2490.8;
  const centerY = -830.8;
  const facadeStyle = {
    wallHeight: 9.2,
    depth: 0.35,
    wallColor: facadeCream,
    w: facadeCream,
    floorRows: [],
    plinth: [0.9, [150, 138, 120]],
    belt: [
      [7.3, 0.3, 0.15],
      [8.1, 0.35, 0.5],
      [8.45, 0.75, 0.85],
    ],
  } satisfies FacadeSpec;
  const eastArc = [
    [2509.2, -841.2],
    [2512.2, -833.8],
    [2512, -825.8],
    [2508.6, -818.6],
    [2504.8, -815.2],
  ];
  const westArc = [
    [2488, -811.4],
    [2480.4, -815.2],
    [2475.8, -820.8],
    [2473.6, -827.6],
    [2473.8, -835],
    [2476.8, -841.6],
    [2479.4, -844],
  ];
  buildFacade(mesh, [[2496.2, -849.6], [2503.6, -846.8], ...eastArc], facadeStyle);
  buildFacade(mesh, westArc, facadeStyle);
  for (const [cornerA, cornerB, cornerC, cornerD] of [
    [
      [2479.4, -844],
      [2477, -853.4],
      [2494, -857.8],
      [2496.2, -849.6],
    ],
    [
      [2504.8, -815.2],
      [2506.6, -808.4],
      [2489.4, -804],
      [2488, -811.4],
    ],
  ]) {
    for (const [start, end, bayCount] of [
      [cornerA, cornerB, 2],
      [cornerB, cornerC, 4],
      [cornerC, cornerD, 2],
    ] satisfies [start: number[], end: number[], bayCount: number][]) {
      buildFacade(mesh, [start, end], facadeStyle);
      const wallLength = alignToEdge(mesh, start, end);
      const bayWidth = (wallLength - 0.9) / bayCount;
      for (let i = 0; i <= bayCount; i++) {
        const x = -wallLength / 2 + 0.45 + i * bayWidth;
        addColumn(mesh, x - (i == bayCount ? 0.5 : i ? 0.42 : -0.1), 0.9, 0.55, 0.36, 6.4, facadeCream, facadeCream, 8);
        if (i && i < bayCount) {
          addColumn(mesh, x + 0.42, 0.9, 0.55, 0.36, 6.4, facadeCream, facadeCream, 8);
        }
        if (i < bayCount) {
          addWindow(mesh, x + bayWidth / 2, 1.1, 1.9, 3.7, 0.35, {
            r: 0.95,
            frameColor: facadeCream,
            frameWidth: 0.26,
            uv: [2, 4],
          });
        }
      }
    }
  }
  for (const [turn, faceDistance] of [
    [81.4, 22.1],
    [-100.8, 18],
  ]) {
    mesh
      .at(centerX, centerY, turn)
      .box(0, 0, faceDistance - 0.4, 8.6, 8, 1.4, 15, facadeCream)
      .box(0, 7.3, faceDistance + 0.2, 9.2, 1.2, 2.2, 15, facadeCream)
      .box(0, 0, faceDistance + 0.6, 9, 0.12, 2.4, 2, [150, 138, 120]);
    for (const columnX of [-3.8, -1.35, 1.35, 3.8]) {
      mesh.col(columnX, 0.12, faceDistance + 0.85, 0.36, 7.2, 15, facadeCream);
    }
    for (const doorX of [-2.55, 0, 2.55]) {
      addFlatPolygon(mesh, archOutline(doorX, 0.12, 1.7, 4.6, 0.85), faceDistance + 0.34, [104, 70, 44]);
      addWindow(mesh, doorX, 2.7, 1.3, 1.8, faceDistance + 0.32, {
        r: 0.65,
        frameColor: facadeCream,
        frameWidth: 0.1,
        uv: [2, 2],
      });
    }
    addInscription(mesh, 'ПЛОЩАДЬ ВОССТАНИЯ', [0, 7.58, faceDistance + 1.34], [1, 0, 0], [0, 0, 1], 0.6, 17, ironBlack);
    addInscription(mesh, 'М', [0, 8.6, faceDistance + 1], [1, 0, 0], [0, 0, 1], 1.2, 19, [70, 130, 255]);
  }
  mesh
    .at(centerX, centerY, 0)
    .solid(0, 0, 40, 13)
    .solid(0, 0, 13, 40)
    .solid(0, 0, 33, 27)
    .solid(0, 0, 27, 33)
    .lathe(
      0,
      9.1,
      0,
      [
        [20.9, 0],
        [11, 0.35],
      ],
      3,
      roofGrey,
      {
        segments: 24,
      },
    );
  for (const [x, y] of [
    [2486.6, -849.4],
    [2497.4, -811.6],
  ]) {
    mesh.at(x, y, -14.5).box(0, 9, 0, 17.6, 0.2, 13, 3, roofGrey).solid(0, 0, 17.4, 13);
  }
  mesh
    .at(centerX, centerY, 0)
    .lathe(
      0,
      9.2,
      0,
      [
        [11.3, 0],
        [11.3, 2.3],
        [11.7, 2.45],
        [11.7, 2.9],
        [9, 2.9],
      ],
      15,
      facadeCream,
      {
        segments: 32,
      },
    )
    .lathe(
      0,
      12.1,
      0,
      [
        [8.6, 0],
        [8.6, 4.6],
      ],
      15,
      facadeCream,
      {
        segments: 32,
      },
    );
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10;
    const windowAngle = angle + Math.PI / 20;
    mesh.col(Math.cos(angle) * 10.5, 12.1, Math.sin(angle) * 10.5, 0.4, 4.5, 15, facadeCream);
    if (i & 1) {
      mesh.lathe(
        0,
        12.3,
        0,
        [
          [8.66, 0],
          [8.66, 2.7],
        ],
        18,
        [70, 84, 92],
        {
          segments: 2,
          startAngle: windowAngle - 0.07,
          arc: 0.14,
        },
      );
    }
    mesh.bar(
      Math.cos(angle) * 10.9,
      12.95,
      Math.sin(angle) * 10.9,
      Math.cos(angle + Math.PI / 10) * 10.9,
      12.95,
      Math.sin(angle + Math.PI / 10) * 10.9,
      0.05,
      17,
      ironBlack,
    );
  }
  mesh
    .lathe(
      0,
      16.6,
      0,
      [
        [8.5, 0],
        [11, 0],
        [11.1, 0.8],
        [11.9, 1.2],
        [11.9, 1.6],
        [11, 1.75],
        [10.8, 2.3],
        [2.6, 3],
      ],
      15,
      facadeCream,
      {
        segments: 32,
      },
    )
    .lathe(
      0,
      19.4,
      0,
      [
        [2.3, 0],
        [1.9, 0.5],
        [1, 0.9],
        [0.75, 1.5],
      ],
      15,
      facadeCream,
      {
        segments: 14,
      },
    )
    .lathe(
      0,
      20.9,
      0,
      [
        [0.5, 0],
        [0.38, 0.5],
        [0.28, 0.7],
        [0.05, 8],
      ],
      17,
      [176, 180, 182],
      {
        segments: 8,
      },
    );
  return mesh;
}

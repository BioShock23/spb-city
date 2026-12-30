import {
  addLampCandelabrum,
  addPilasters,
  addRailingPanel,
  darkGlassColor,
  graniteRed,
  stuccoWhite,
  wroughtIronColor,
} from './central-buildings/kit.ts';
import { alignToEdge } from './famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../shared/geometry/lettering.ts';
import { addBalustrade, addPediment, addWindow, archOutline } from './facade-kit/kit.ts';
import { addPortico } from './facade-kit.ts';
import { buildFacade } from './facade-kit/build-facade.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { addRoofFigure } from '../../shared/landmarks/statues.ts';
import { addSenateAndSynod } from './central-buildings/add-senate-and-synod.ts';
import { addStroganovPalace } from './central-buildings/add-stroganov-palace.ts';
import { addColonnadedBuilding } from './central-buildings/add-colonnaded-building.ts';
import { addCornerTowerBuilding } from './central-buildings/add-corner-tower-building.ts';
import { addNationalLibrary } from './central-buildings/add-national-library.ts';
import { addDltStore } from './central-buildings/add-dlt-store.ts';
import { addArcadedCornerHouse } from './central-buildings/add-arcaded-corner-house.ts';
import { addLionPorticoPalace } from './central-buildings/add-lion-portico-palace.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from './facade-kit/build-facade.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

/** большой серый ребристый купол с фонарём, здание не ясно */
function addGreyDome(mesh: MeshBuilder) {
  const domeGrey = [104, 116, 126];
  const ribDark = [70, 78, 84];
  mesh.at(18.4, -148.4, 0).lathe(
    0,
    16.6,
    0,
    [
      [14.1, 0],
      [14.1, 5.6],
      [14.7, 5.9],
      [14.7, 6.5],
      [13.2, 6.7],
      [12.9, 7.3],
      [12.6, 7.3],
    ],
    15,
    stuccoWhite,
    {
      segments: 32,
    },
  );
  const domeProfile = [];
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * 1.32;
    domeProfile.push([Math.cos(angle) * 12.6, Math.sin(angle) * 9.2]);
  }
  mesh.lathe(0, 23.9, 0, domeProfile, 17, domeGrey, {
    segments: 32,
  });
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    for (let j = 0; j < 8; j++) {
      mesh.bar(
        Math.cos(angle) * (domeProfile[j][0] + 0.05),
        23.9 + domeProfile[j][1],
        Math.sin(angle) * (domeProfile[j][0] + 0.05),
        Math.cos(angle) * (domeProfile[j + 1][0] + 0.05),
        23.9 + domeProfile[j + 1][1],
        Math.sin(angle) * (domeProfile[j + 1][0] + 0.05),
        i & 1 ? 0.09 : 0.2,
        17,
        ribDark,
      );
    }
  }
  mesh
    .lathe(
      0,
      32.8,
      0,
      [
        [3.3, 0],
        [3.6, 0.2],
        [3.6, 0.45],
        [1.1, 0.6],
        [0.8, 1.6],
        [0.3, 2.2],
        [0.1, 2.4],
        [0.05, 5.2],
      ],
      17,
      ribDark,
      {
        segments: 12,
      },
    )
    .lathe(
      0,
      34.1,
      0,
      [
        [3.5, 0],
        [3.5, 0.07],
      ],
      23,
      ribDark,
      {
        segments: 16,
        hard: 1,
      },
    );
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    mesh.bar(Math.cos(angle) * 3.5, 33.2, Math.sin(angle) * 3.5, Math.cos(angle) * 3.5, 34.2, Math.sin(angle) * 3.5, 0.04, 23, ribDark);
  }
  return mesh;
}

/** памятник Николаю первому с фонарями и оградой */
function addNicholasMonument(mesh: MeshBuilder) {
  const bronze = [78, 82, 72];
  const porphyry = [104, 42, 34];
  mesh
    .at(-410.5, -774, 120)
    .lathe(
      0,
      0,
      0,
      [
        [5.6, 0],
        [5.6, 0.4],
        [5, 0.4],
        [5, 0.8],
        [4.5, 0.9],
      ],
      2,
      [126, 110, 104],
      {
        segments: 20,
      },
    )
    .lathe(
      0,
      0.9,
      0,
      [
        [4.3, 0],
        [4.3, 0.6],
        [3.8, 0.9],
        [3.6, 1.1],
        [3.6, 3.5],
        [4, 3.8],
        [4.1, 4.1],
        [3.6, 4.4],
      ],
      16,
      porphyry,
      {
        segments: 20,
      },
    )
    .lathe(
      0,
      5.3,
      0,
      [
        [3.2, 0],
        [2.9, 0.4],
        [2.75, 0.7],
        [2.65, 2.9],
        [3, 3.2],
        [3.2, 3.5],
        [3.2, 3.8],
        [0, 3.85],
      ],
      15,
      [190, 184, 178],
      {
        segments: 20,
      },
    );
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const diagonal = angle + Math.PI / 4;
    mesh
      .lathe(
        0,
        2.35,
        0,
        [
          [3.68, 0],
          [3.68, 1.75],
        ],
        23,
        bronze,
        {
          segments: 4,
          startAngle: angle - 0.42,
          arc: 0.84,
        },
      )
      .lathe(
        0,
        6.2,
        0,
        [
          [2.95, 0],
          [3.1, 0.5],
          [2.95, 1.5],
          [2.8, 1.6],
        ],
        23,
        bronze,
        {
          segments: 3,
          startAngle: angle - 0.3,
          arc: 0.6,
        },
      );
    mesh.hero(Math.cos(diagonal) * 3.35, 6.5, Math.sin(diagonal) * 3.35, 1.45, diagonal, 23, bronze, {
      robe: 1,
      seat: 1,
    });
  }
  mesh.horse(-0.2, 9.15, 0, 2, 0.55, 23, bronze).hero(-0.75, 12.66, 0, 1.85, 0, 23, bronze, {
    seat: 1,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    addLampCandelabrum(mesh, Math.cos(angle) * 7.2, Math.sin(angle) * 7.2, 5.1, [[4.3, 0.75, 4, 0.4]], [40, 42, 42], 0.95);
  }
  for (let i = 0; i < 16; i++) {
    mesh.at(-410.5, -774, 120 + i * 22.5);
    addRailingPanel(mesh, -1.75, 1.75, 0.1, 8.75, 1.15);
    mesh.box(1.75, 0, 8.75, 0.12, 1.4, 0.12, 17, wroughtIronColor);
  }
  return mesh.at(-410.5, -774, 120).round(0, 0, 8.9);
}

/** гостиница «Астория»: тяги, красные козырьки, вывеска */
function addAstoriaHotel(mesh: MeshBuilder) {
  const trimStone = [150, 134, 120];
  const corners = [
    [-400, -638.2],
    [-400.6, -699.4],
    [-393.6, -703.8],
    [-389.8, -707.2],
    [-338.4, -684.2],
  ];
  for (let i = 0; i < 4; i++) {
    const wallLength = alignToEdge(mesh, corners[i], corners[i + 1]);
    const awningCount = Math.max(1, Math.round(wallLength / 3.7));
    const awningStep = wallLength / awningCount;
    addWallSlab(mesh, 0, 5.1, wallLength, 0.5, 0.03, 0.45, trimStone);
    addWallSlab(mesh, 0, 20.6, wallLength + 0.6, 0.45, 0.03, 1, trimStone);
    if (i != 1) {
      for (let j = 0; j < awningCount; j++) {
        mesh.lathe(
          (j + 0.5) * awningStep - wallLength / 2,
          2.7,
          0.1,
          [
            [1.36, 0],
            [1.3, 0.5],
            [1, 1],
            [0.5, 1.32],
            [0, 1.42],
          ],
          15,
          [176, 24, 32],
          {
            segments: 7,
            startAngle: 0,
            arc: Math.PI,
          },
        );
      }
      if (wallLength > 20) {
        addInscription(
          mesh,
          'АСТОРИЯ',
          [i ? -wallLength / 2 + 13 : wallLength / 2 - 13, 24.9, -1],
          [1, 0, 0],
          [0, 0, 1],
          1.7,
          19,
          [232, 232, 226],
        );
      }
    }
  }
  return mesh;
}

/** жёлтое здание с тремя портиками и аркадой */
function addTriplePorticoBuilding(mesh: MeshBuilder) {
  const facadeYellow = [232, 204, 128];
  const trimWhite = [240, 236, 224];
  const porticoStart = [738.2, 467];
  const porticoEnd = [685, 607];
  const facadeStyle = {
    wallHeight: 14.2,
    depth: 0.35,
    wallColor: facadeYellow,
    w: trimWhite,
    bayWidth: 4.1,
    plinth: [0.8, graniteRed],
    floorRows: [
      [1.3, 1.3, 2.2],
      [5.5, 1.3, 2.8, 0, 'b'],
      [10.1, 1.2, 1.5],
    ],
    belt: [
      [4.5, 0.3, 0.2],
      [12.7, 0.35, 0.3],
      [13.4, 0.35, 0.8],
      [13.75, 0.3, 1.05],
    ],
  } satisfies FacadeSpec;
  const porticoStyle = {
    z: 0.35,
    out: 1.5,
    tympanumColor: facadeYellow,
    trimColor: trimWhite,
    step: 0,
    back: 4,
  };
  buildFacade(mesh, [[676.8, 443.8], porticoStart], facadeStyle);
  buildFacade(mesh, [porticoStart, porticoEnd], facadeStyle);
  alignToEdge(mesh, porticoStart, porticoEnd);
  for (const [centerX, porticoWidth, columnCount] of [
    [0, 36, 12],
    [-55, 18, 6],
    [55, 18, 6],
  ]) {
    addWallSlab(mesh, centerX, 0, porticoWidth + 1, 4.6, 0.3, 2.4, facadeYellow);
    for (let i = 0; i < columnCount - 1; i++) {
      addFlatPolygon(
        mesh,
        archOutline(centerX - porticoWidth / 2 + 0.5 + ((porticoWidth - 1) * (i + 0.5)) / (columnCount - 1), 0.9, 1.7, 3.1, 0.85),
        2.42,
        [70, 66, 60],
      );
    }
    addPortico(
      mesh,
      centerX,
      porticoWidth,
      columnCount,
      4.6,
      7.6,
      0.46,
      columnCount > 6
        ? {
            ...porticoStyle,
            g: 0,
          }
        : porticoStyle,
    );
  }
  mesh.box(0, 14.4, -1, 34, 2.8, 5, 15, facadeYellow);
  addWallSlab(mesh, 0, 17.2, 35, 0.4, -3.8, 1.9, trimWhite);
  for (let i = 0; i < 9; i++) {
    addMedallion(mesh, -14 + i * 3.5, 15.8, 1.1, 0.8, 1.55, [196, 190, 170], 0.2, 7);
  }
  return mesh;
}

/** длинный ряд красных фасадов с белыми пилястрами и фронтонами */
function addRedBrickRow(mesh: MeshBuilder) {
  const brickRed = [178, 62, 44];
  const trimWhite = [238, 234, 226];
  const outline = [
    -831.8, 115, -816.2, 123.8, -823.4, 136.6, -822, 137.4, -828.2, 148.6, -829.6, 147.8, -840.4, 166.8, -839, 167.6, -845.2, 179, -846.8,
    178, -856.6, 195.6, -855, 196.4, -861.2, 207.2, -862.8, 206.4, -872.6, 223.8, -871, 224.6, -876.8, 235, -878.4, 234.2, -888.6, 252.2,
    -887, 253, -892.8, 263.6, -894.4, 262.8, -904.4, 280.4, -902.8, 281.2, -908.8, 292, -910.4, 291.2, -920.2, 308.6, -918.6, 309.4, -924.8,
    320.6, -926.4, 319.6, -936, 336.4, -934.4, 337.4, -940.4, 348, -942, 347.2, -951.6, 364.4, -950.2, 365.4, -956.2, 376.4, -958, 375.6,
    -967.8, 392.8, -966, 393.8, -971.8, 404, -973.6, 403, -983.6, 420.8, -982, 422, -988.2, 433.2, -990, 432.2, -999.4, 448.8, -997.6,
    449.8, -1004, 461.2, -1005.8, 460.2, -1010.8, 469,
  ];
  for (let i = 0; i < outline.length - 3; i += 2) {
    const start = [outline[i], outline[i + 1]];
    const end = [outline[i + 2], outline[i + 3]];
    const wallLength = vectorLength(end[0] - start[0], end[1] - start[1]);
    if (wallLength < 5) {
      continue;
    }
    const facade = buildFacade(mesh, [start, end], {
      wallHeight: 14,
      depth: 0.3,
      wallColor: brickRed,
      w: trimWhite,
      bayWidth: 3.7,
      plinth: [0.7, graniteRed],
      startMargin: 0.7,
      endMargin: 0.7,
      floorRows: [
        [1.2, 1.3, 2.5, 0.65],
        [5.6, 1.4, 2.7],
        [9.8, 1.4, 2.3],
      ],
      windowFrameWidth: 0.36,
      uv: [4, 6],
      belt: [
        [4.6, 0.4, 0.25],
        [13, 0.4, 0.35],
        [13.4, 0.4, 0.7],
      ],
    });
    addPilasters(mesh, facade, 1.1, 5, 8, 0.3, trimWhite);
    if (wallLength < 14 && i) {
      alignToEdge(mesh, start, end);
      addPediment(mesh, 0, 13.8, 9, 3, -1.5, 0.7, trimWhite, 1);
      const arcSteps = 8;
      const arch = [];
      for (let j = 0; j <= arcSteps; j++) {
        const angle = (Math.PI * j) / arcSteps;
        arch.push([Math.cos(angle) * 3.5, 14.2 + Math.sin(angle) * 2.1]);
      }
      addFlatPolygon(mesh, arch, 0.74, brickRed);
      addMedallion(mesh, 0, 15.2, 0.6, 0.6, 0.76, trimWhite, 0.15, 7);
    }
  }
  return mesh;
}

/** двухъярусная мансардная крыша над прямоугольником */
const addMansardRoof = (mesh: MeshBuilder, roofWidth: number, roofDepth: number, eaveY: number, lowerHeight: number, lowerInset: number, upperHeight: number, upperInset: number, color: number[]) => {
  const ringAt = (inset: number, y: number) => [
    [-roofWidth / 2 + inset, y, roofDepth / 2 - inset],
    [roofWidth / 2 - inset, y, roofDepth / 2 - inset],
    [roofWidth / 2 - inset, y, -roofDepth / 2 + inset],
    [-roofWidth / 2 + inset, y, -roofDepth / 2 + inset],
  ];
  const eaveRing = ringAt(-0.5, eaveY);
  const breakRing = ringAt(lowerInset, eaveY + lowerHeight);
  const ridgeRing = ringAt(upperInset, eaveY + lowerHeight + upperHeight);
  const slopeNormals = [
    [0, 0.4, 0.9],
    [0.9, 0.4, 0],
    [0, 0.4, -0.9],
    [-0.9, 0.4, 0],
  ];
  for (const [lower, upper] of [
    [eaveRing, breakRing],
    [breakRing, ridgeRing],
  ]) {
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      mesh.face([lower[i], lower[next], upper[next], upper[i]], slopeNormals[i], 3, color);
    }
  }
  mesh.face([ridgeRing[0], ridgeRing[1], ridgeRing[2], ridgeRing[3]], [0, 1, 0], 3, color);
};

/** жёлтый дом с пилястрами, мансардой и портиком */
function addYellowMansardBuilding(mesh: MeshBuilder) {
  const facadeOchre = [226, 166, 58];
  const trimWhite = [240, 234, 216];
  const roofSlate = [62, 74, 74];
  const outline = [
    [-1152, -14],
    [-1139.2, -36.8],
    [-1128, -30.4],
    [-1119.8, -45.2],
    [-1113.2, -41.6],
    [-1114.6, -39.2],
    [-1093.2, -27],
    [-1091.8, -29.4],
    [-1084.8, -25.4],
    [-1092.6, -11.6],
    [-1081.6, -5.4],
    [-1095, 19],
  ];
  for (let i = 0; i < outline.length - 1; i++) {
    if (vectorLength(outline[i + 1][0] - outline[i][0], outline[i + 1][1] - outline[i][1]) < 4) {
      continue;
    }
    const facade = buildFacade(mesh, [outline[i], outline[i + 1]], {
      wallHeight: 14.6,
      depth: 0.3,
      wallColor: facadeOchre,
      w: trimWhite,
      bayWidth: 3,
      plinth: [0.6, graniteRed],
      startMargin: 0.7,
      endMargin: 0.7,
      floorRows: [
        [1.1, 1.3, 2.2],
        [5, 1.3, 2.3],
        [8.8, 1.3, 2.3],
        [12.1, 1.2, 1.4],
      ],
      windowFrameWidth: 0.2,
      uv: [4, 5],
      belt: [
        [4.1, 0.3, 0.25],
        [7.9, 0.3, 0.25],
        [11.4, 0.25, 0.2],
        [14, 0.6, 0.6],
      ],
    });
    addPilasters(mesh, facade, 0.6, 0.6, 13.4, 0.3, trimWhite);
    if (i == 3 || i == 7) {
      alignToEdge(mesh, outline[i], outline[i + 1]);
      addWallSlab(mesh, 0, 14.6, 5.6, 3.4, -1, 0.3, facadeOchre);
      addPediment(mesh, 0, 18, 6.4, 1.8, -1.2, 0.6, trimWhite, 1);
      addMedallion(mesh, 0, 16.4, 1.1, 1.1, 0.32, [70, 110, 150], 0.15, 9);
      for (const side of [1, -1]) {
        addWallSlab(mesh, side * 2.5, 14.6, 0.5, 3.4, 0.3, 0.5, trimWhite);
      }
      mesh.lathe(
        0,
        19.7,
        0,
        [
          [0.5, 0],
          [0.7, 0.5],
          [0.95, 1.2],
          [0.6, 1.5],
          [0.12, 1.9],
          [0.06, 2.6],
        ],
        23,
        [60, 56, 48],
        {
          segments: 8,
        },
      );
    }
  }
  mesh.at(-1106.3, -28.3, 29.5);
  addMansardRoof(mesh, 40, 16.5, 14.6, 4.4, 2.2, 1.6, 6, roofSlate);
  for (const chimneyX of [-13, 0, 13]) {
    mesh.box(chimneyX, 19, 0, 1.3, 3, 1.3, 15, facadeOchre);
  }
  alignToEdge(mesh, outline[5], outline[6]);
  addPortico(mesh, 0, 15, 6, 0.2, 3.7, 0.42, {
    z: 0.3,
    out: 2.4,
    g: 0,
    entablatureHeight: 0.7,
    tympanumColor: facadeOchre,
    trimColor: trimWhite,
    step: 0,
  });
  mesh.box(0, 4.6, 1.6, 15.6, 0.25, 3, 15, trimWhite);
  addRailingPanel(mesh, -7.6, 7.6, 4.8, 3, 1);
  return mesh;
}

/** серое гранитное здание с колонками и балконами */
function addGraniteBuilding(mesh: MeshBuilder) {
  const graniteGrey = [116, 116, 117];
  const graniteLight = [134, 134, 134];
  const facadeStyle = {
    wallHeight: 27,
    depth: 0.4,
    wallColor: graniteGrey,
    w: graniteLight,
    bayWidth: 4.05,
    plinth: [1, [92, 92, 94]],
    windowSegments: 5,
    floorRows: [
      [1.1, 2.8, 5.6, 1.4],
      [8.4, 2.3, 3.6, 1.15],
      [13.6, 1.8, 2.9, 0.9],
      [17.9, 1.8, 2.9, 0.9],
      [22.6, 1.5, 2],
    ],
    belt: [
      [7.2, 0.55, 0.35],
      [12.6, 0.4, 0.3],
      [17, 0.3, 0.2],
      [21.6, 0.35, 0.35],
      [25.4, 0.5, 0.6],
      [25.9, 0.5, 1.2],
    ],
  } satisfies FacadeSpec;
  const portalStart = [-58.2, -287.6];
  const portalEnd = [-53, -269.4];
  const longFacade = buildFacade(mesh, [portalEnd, [-108.8, -256.8]], facadeStyle);
  for (let i = 1; i < longFacade.at.length; i++) {
    longFacade.go((longFacade.at[i] + longFacade.at[i - 1]) / 2);
    mesh.lathe(
      0,
      1,
      0.62,
      [
        [0.42, 0],
        [0.3, 0.3],
        [0.3, 4],
        [0.5, 4.5],
      ],
      16,
      graniteLight,
      {
        segments: 8,
      },
    );
  }
  buildFacade(mesh, [portalStart, portalEnd], {
    ...facadeStyle,
    bayWidth: 5.6,
  });
  alignToEdge(mesh, portalStart, portalEnd);
  for (let i = 0; i < 3; i++) {
    const balconyX = (i - 1) * 5.6;
    mesh.box(balconyX, 7.9, 1.1, 3.4, 0.3, 1.6, 15, graniteLight);
    addBalustrade(mesh, balconyX - 1.6, balconyX + 1.6, 8.2, 1.7, graniteLight, 0.9, 0.5);
  }
  return mesh;
}

/** жёлтые корпуса с пилястрами и оранжевый корпус с портиком */
function addOchreRowAndArcade(mesh: MeshBuilder) {
  const facadeYellow = [236, 200, 124];
  const trimWhite = [242, 238, 226];
  const facadeStyle = {
    wallHeight: 17.6,
    depth: 0.35,
    wallColor: facadeYellow,
    w: trimWhite,
    bayWidth: 3.9,
    plinth: [0.8, graniteRed],
    floorRows: [
      [1.3, 1.6, 3, 0.8],
      [6.3, 1.4, 3.2, 0, 'b'],
      [11, 1.2, 1.7],
      [15.2, 1.2, 1.5],
    ],
    belt: [
      [5.1, 0.4, 0.25],
      [13.4, 0.35, 0.35],
      [13.9, 0.4, 1],
      [17.2, 0.4, 0.5],
    ],
  } satisfies FacadeSpec;
  for (const [start, end] of [
    [
      [915, -287],
      [880.6, -279],
    ],
    [
      [879.2, -283.4],
      [873.2, -309.4],
    ],
    [
      [873.6, -309.4],
      [860, -365.8],
    ],
  ]) {
    addPilasters(mesh, buildFacade(mesh, [start, end], facadeStyle), 0.75, 5.6, 7.8, 0.35, trimWhite);
  }
  alignToEdge(mesh, [-1462.4, -687], [-1488.2, -699.2]);
  const facadeOrange = [232, 152, 66];
  addWallSlab(mesh, 0, 0, 27.6, 5, 0, 2.6, facadeOrange);
  for (let i = 0; i < 7; i++) {
    addFlatPolygon(mesh, archOutline((i - 3) * 3.8, 0.9, 1.6, 3.2, 0.8), 2.63, [70, 60, 50]);
  }
  addPortico(mesh, 0, 27, 12, 5, 8.6, 0.44, {
    z: 0.1,
    out: 2,
    g: 4.4,
    tympanumColor: facadeOrange,
    trimColor: trimWhite,
    step: 0,
    back: 5,
  });
  return mesh;
}

/** низкое здание с портиком и конными статуями у входа */
function addEquestrianPorticoHall(mesh: MeshBuilder) {
  const facadeCream = [226, 218, 194];
  const trimWhite = [242, 240, 230];
  const facadeStyle = {
    wallHeight: 10.6,
    depth: 0.35,
    wallColor: facadeCream,
    w: trimWhite,
    bayWidth: 5.6,
    plinth: [1, graniteRed],
    floorRows: [[2.3, 2.2, 4.6, 1.1]],
    belt: [
      [8.4, 0.3, 0.2],
      [9.4, 0.4, 0.5],
      [9.8, 0.5, 1],
    ],
  } satisfies FacadeSpec;
  const porticoStart = [-676.4, -542.6];
  const porticoEnd = [-693, -514.8];
  buildFacade(
    mesh,
    [
      [-812.2, -586.4],
      [-796.2, -613.2],
      [-742.6, -581.2],
    ],
    facadeStyle,
  );
  buildFacade(mesh, [[-725.8, -575.2], porticoStart], facadeStyle);
  buildFacade(mesh, [porticoEnd, [-812.2, -586.4]], facadeStyle);
  buildFacade(mesh, [porticoStart, porticoEnd], {
    ...facadeStyle,
    floorRows: [],
  });
  alignToEdge(mesh, porticoStart, porticoEnd);
  mesh.box(0, 0, 2.4, 33, 1, 5.2, 2, graniteRed);
  addPortico(mesh, 0, 31.5, 8, 1, 7.6, 0.62, {
    z: 0.35,
    out: 4,
    g: 4.4,
    tympanumColor: facadeCream,
    trimColor: trimWhite,
    step: 0,
    back: 18,
    hasRelief: 0,
  });
  addFlatPolygon(mesh, archOutline(0, 1, 2.6, 4.6), 0.42, [90, 66, 48]);
  for (const [statueX, statueY] of [
    [0, 16],
    [-15, 11.6],
    [15, 11.6],
  ]) {
    mesh.box(statueX, statueY - 0.4, 4.2, 1.4, 0.8, 1.4, 15, trimWhite);
    addRoofFigure(mesh, statueX, statueY + 0.4, 4.2, 1.25, 15, [222, 220, 210], statueX ? 1 : 0);
  }
  for (const side of [1, -1]) {
    mesh.box(side * 12.6, 0, 6.6, 2.6, 1.6, 1.8, 2, [134, 124, 118]);
    mesh.horse(side * 12.6, 1.6, 6.6, 0.85, 0, 15, [226, 224, 214]);
    mesh.hero(side * 12.6 + side * 0.9, 1.6, 6.9, 1.1, 0, 15, [226, 224, 214]);
  }
  return mesh;
}

/** далёкая восьмигранная башня с арками, колоннами и шпилем */
function addOctagonTower(mesh: MeshBuilder) {
  const towerStone = [128, 125, 118];
  const trimStone = [150, 146, 138];
  const roofDark = [74, 78, 80];
  mesh
    .at(1494.9, -1407.3, 0)
    .lathe(
      0,
      21,
      0,
      [
        [4.7, 0],
        [4.7, 1.2],
        [5.2, 1.4],
        [5.2, 1.9],
        [4.4, 2.1],
        [4.4, 8],
        [5, 8.4],
        [5, 9],
        [3.6, 9.6],
        [3.6, 15],
        [4.2, 15.4],
        [4.2, 16],
        [3, 16.4],
        [3, 18.4],
        [3.3, 18.6],
        [3.3, 19],
      ],
      15,
      towerStone,
      {
        segments: 16,
      },
    )
    .lathe(
      0,
      40,
      0,
      [
        [3.2, 0],
        [2.9, 1.2],
        [2, 2.5],
        [0.8, 3.2],
        [0.5, 3.4],
        [0.5, 4.4],
        [0.2, 4.7],
        [0.04, 8],
      ],
      3,
      roofDark,
      {
        segments: 16,
      },
    );
  for (let i = 0; i < 8; i++) {
    mesh.at(1494.9, -1407.3, -32 + i * 45);
    addWindow(mesh, 0, 24, 1.5, 3.8, 4.4, {
      r: 0.75,
      frameColor: trimStone,
      frameWidth: 0.2,
      uv: [2, 4],
    });
    addWindow(mesh, 0, 31.6, 1.2, 3.4, 3.62, {
      r: 0.6,
      frameColor: trimStone,
      frameWidth: 0.18,
      uv: [2, 4],
    });
  }
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * Math.PI) / 4 - (32 * Math.PI) / 180;
    mesh.at(1494.9, -1407.3, 0);
    mesh
      .lathe(
        Math.cos(angle) * 4.5,
        23.2,
        Math.sin(angle) * 4.5,
        [
          [0.36, 0],
          [0.3, 0.4],
          [0.27, 5],
          [0.42, 5.6],
        ],
        15,
        trimStone,
        {
          segments: 7,
        },
      )
      .lathe(
        Math.cos(angle) * 3.7,
        30.7,
        Math.sin(angle) * 3.7,
        [
          [0.3, 0],
          [0.24, 0.4],
          [0.22, 4.6],
          [0.36, 5.1],
        ],
        15,
        trimStone,
        {
          segments: 7,
        },
      );
  }
  return mesh;
}

/** изогнутая низкая галерея и Зимний стадион */
function addWinterStadium(mesh: MeshBuilder) {
  const galleryYellow = [234, 200, 116];
  const trimWhite = [242, 238, 224];
  const galleryPath = [
    [665, 406.8],
    [662, 410],
    [658.2, 411.6],
    [653.8, 412.2],
    [621, 393.8],
    [618.8, 389],
    [619.2, 383.2],
    [621.2, 378.8],
    [624.8, 376],
    [659.4, 359.6],
    [664.8, 358.8],
    [669.8, 361],
    [672.6, 363.8],
    [674.2, 367.8],
    [673.8, 372],
    [665, 406.8],
  ];
  const galleryLength = galleryPath.reduce(
    (sum, point, i) => (i ? sum + vectorLength(point[0] - galleryPath[i - 1][0], point[1] - galleryPath[i - 1][1]) : 0),
    0,
  );
  const bayWidth = galleryLength / 29;
  const gallery = buildFacade(mesh, galleryPath, {
    wallHeight: 7.2,
    depth: 0.4,
    wallColor: galleryYellow,
    w: trimWhite,
    bayWidth,
    startMargin: 0,
    endMargin: 0,
    plinth: [0.7, graniteRed],
    floorRows: [[1.2, 3.1, 4, 1.5]],
    windowSegments: 6,
    belt: [
      [5.9, 0.25, 0.2],
      [6.4, 0.35, 0.6],
      [6.75, 0.45, 0.95],
    ],
  });
  for (let i = 0; i < 29; i++) {
    gallery.go(i * bayWidth);
    addWallSlab(mesh, 0, 0.7, 0.7, 5.2, 0.4, 0.62, trimWhite);
  }
  const stadiumYellow = [234, 206, 136];
  const stadiumFront: [from: Vec2, to: Vec2] = [
    [1315.2, -323.8],
    [1355, -310],
  ];
  const stadiumStyle = {
    wallHeight: 9.6,
    depth: 0.35,
    wallColor: stadiumYellow,
    w: trimWhite,
    bayWidth: 6,
    plinth: [0.9, graniteRed],
    floorRows: [[1.6, 2.6, 4.4, 1.3]],
    belt: [
      [7.6, 0.3, 0.25],
      [8.7, 0.4, 0.6],
      [9.1, 0.5, 1],
    ],
  } satisfies FacadeSpec;
  buildFacade(mesh, [[1290, -251], stadiumFront[0]], stadiumStyle);
  buildFacade(mesh, stadiumFront, {
    ...stadiumStyle,
    floorRows: [],
  });
  buildFacade(mesh, [stadiumFront[1], [1329.8, -237]], stadiumStyle);
  alignToEdge(mesh, ...stadiumFront);
  addWallSlab(mesh, 0, 9.6, 30, 2.6, -2, 0.6, stadiumYellow);
  addWallSlab(mesh, 0, 12.2, 31, 0.4, -2, 0.9, trimWhite);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 5.8;
    addWindow(mesh, x, 0.4, 3.2, 6.4, 0.36, {
      r: 1.6,
      frameColor: trimWhite,
      frameWidth: 0.3,
      uv: [3, 5],
      segments: 6,
    });
    addFlatPolygon(mesh, archOutline(x, 0.4, 3, 4.2), 0.6, [126, 110, 92]);
    addMedallion(mesh, x, 10.9, 0.9, 0.85, 0.62, [224, 222, 214], 0.25, 8);
  }
  addInscription(mesh, 'ЗИМНИЙ СТАДИОН', [0, 12.9, 0.3], [1, 0, 0], [0, 0, 1], 1.6, 17, [196, 192, 176]);
  return mesh;
}

/** жёлтый дом с шестью колоннами и круглыми окнами */
function addColumnedCornerHouse(mesh: MeshBuilder) {
  const facadeYellow = [238, 203, 118];
  const trimWhite = [245, 242, 232];
  const porticoStart = [-924.2, -1027];
  const porticoEnd = [-965.2, -1066];
  const facadeStyle = {
    wallHeight: 15.7,
    depth: 0.35,
    wallColor: facadeYellow,
    w: trimWhite,
    bayWidth: 4.05,
    plinth: [0.8, graniteRed],
    floorRows: [
      [1.3, 1.5, 2.5],
      [5.6, 1.5, 3.4],
      [13, 1.2, 1.5],
    ],
    belt: [
      [10.2, 1.7, 0.12],
      [11.9, 0.4, 0.8],
      [15.2, 0.45, 0.7],
    ],
  } satisfies FacadeSpec;
  const addRoundWindow = (x: number, z: number) => addFlatPolygon(mesh, archOutline(x, 10.6, 0.95, 0.95), z, facadeYellow);
  const facade = buildFacade(mesh, [porticoStart, porticoEnd, [-988.4, -1089.6]], facadeStyle);
  for (let offset = 1.2; offset < facade.totalLength - 1; offset += 1.9) {
    if (Math.abs(offset - 34.78) > 11.6) {
      facade.go(offset);
      addRoundWindow(0, 0.5);
    }
  }
  facade.go(34.78);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 4.045;
    mesh
      .box(x, 0, 1.7, 1.9, 0.8, 1.9, 2, graniteRed)
      .lathe(
        x,
        0.8,
        1.7,
        [
          [0.8, 0],
          [0.8, 0.25],
          [0.72, 0.3],
          [0.7, 3.4],
          [0.58, 8.7],
          [0.62, 8.8],
          [0.86, 9.1],
        ],
        15,
        trimWhite,
        {
          segments: 12,
        },
      )
      .box(x, 9.9, 1.7, 1.8, 0.3, 1.8, 15, trimWhite);
  }
  addWallSlab(mesh, 0, 10.2, 22, 1.7, 0.35, 2.5, trimWhite, 15, 5);
  addWallSlab(mesh, 0, 11.9, 23, 0.45, 0.35, 3.1, trimWhite);
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 1.9;
    addRoundWindow(x, 2.53);
    addMedallion(mesh, x, 11.07, 2.54, 0.4, 0.4, trimWhite, 0.05, 8);
  }
  addWallSlab(mesh, 0, 0.2, 2.6, 3.6, 0.35, 2.6, [74, 54, 40]);
  addFlatPolygon(mesh, archOutline(0, 3.8, 2.6, 1.1, 0.55), 2.6, [60, 46, 36]);
  addFlatPolygon(mesh, archOutline(0, 0.4, 1.7, 3), 2.63, darkGlassColor, 18, [2, 3]);
  addWallSlab(mesh, 0, 12.3, 22, 3.7, -1, 0.9, facadeYellow);
  addWallSlab(mesh, 0, 16, 22.8, 0.5, -1, 1.3, trimWhite);
  addWallSlab(mesh, 0, 16.5, 11, 2.2, -1, 0.8, facadeYellow);
  addWallSlab(mesh, 0, 18.7, 11.8, 0.4, -1, 1.2, trimWhite);
  addMedallion(mesh, 0, 17.6, 0.9, 0.85, 0.84, trimWhite, 0.25, 8);
  for (const side of [1, -1]) {
    addWallSlab(mesh, side * 1.7, 16.9, 1, 1.3, 0.8, 1, trimWhite);
  }
  for (let i = 0; i < 5; i++) {
    addWindow(mesh, (i - 2) * 4.045, 13, 1.3, 1.8, 0.93, {
      frameColor: trimWhite,
      frameWidth: 0.2,
      uv: [2, 3],
    });
  }
  return mesh;
}

/** охристое здание с пилястрами и тремя арками входа */
function addArchPortalBuilding(mesh: MeshBuilder) {
  const sandstone = [178, 140, 92];
  const sandstoneDark = [160, 124, 80];
  const start = [232.8, 500.2];
  const end = [194.6, 476.4];
  const facadeStyle = {
    wallHeight: 20.4,
    depth: 0.4,
    wallColor: sandstone,
    w: sandstoneDark,
    bayWidth: 3.75,
    plinth: [1.1, [120, 96, 80]],
    floorRows: [
      [1.9, 1.6, 3, 0.8],
      [7.6, 1.7, 3.5, 0.85],
      [13.6, 1.6, 3.1, 0.8],
    ],
    belt: [
      [6.3, 0.45, 0.35],
      [12.4, 0.45, 0.35],
      [18.3, 0.4, 0.4],
      [18.9, 0.5, 0.9],
      [19.6, 0.7, 1.3],
    ],
  } satisfies FacadeSpec;
  const facade = buildFacade(mesh, [start, end], facadeStyle);
  for (let i = 1; i < facade.at.length; i++) {
    facade.go((facade.at[i] + facade.at[i - 1]) / 2);
    for (const [y, height] of [
      [1.1, 5.2],
      [6.75, 5.6],
      [12.85, 5.4],
    ]) {
      addWallSlab(mesh, 0, y, 1.5, height, 0.4, 0.55, sandstone, 2);
    }
  }
  alignToEdge(mesh, start, end);
  const porchDepth = 3.4;
  addWallSlab(mesh, 0, 0, 13.4, 5.9, 0.4, porchDepth, sandstone);
  addWallSlab(mesh, 0, 5.9, 14, 0.5, 0.4, porchDepth + 0.3, sandstoneDark);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 4.2;
    addFlatPolygon(mesh, archOutline(x, 0.1, 2.8, 5, 1.4), porchDepth + 0.03, [66, 50, 38]);
    addFlatPolygon(mesh, archOutline(x, 0.1, 2, 3.9, 1), porchDepth + 0.05, [92, 62, 40]);
    if (i < 2) {
      mesh.lathe(
        x + 2.1,
        0.2,
        porchDepth + 0.5,
        [
          [0.42, 0],
          [0.3, 0.3],
          [0.27, 3],
          [0.42, 3.5],
        ],
        16,
        [120, 84, 74],
        {
          segments: 8,
        },
      );
    }
  }
  addBalustrade(mesh, -6.6, 6.6, 6.4, porchDepth, sandstoneDark, 0.9, 0.6);
  return mesh;
}

export const addCentralLandmarks = (mesh: MeshBuilder) => {
  addSenateAndSynod(mesh);
  addStroganovPalace(mesh);
  addColonnadedBuilding(mesh);
  addGreyDome(mesh);
  addCornerTowerBuilding(mesh);
  addNicholasMonument(mesh);
  addAstoriaHotel(mesh);
  addNationalLibrary(mesh);
  addDltStore(mesh);
  addArcadedCornerHouse(mesh);
  addTriplePorticoBuilding(mesh);
  addRedBrickRow(mesh);
  addYellowMansardBuilding(mesh);
  addGraniteBuilding(mesh);
  addOchreRowAndArcade(mesh);
  addLionPorticoPalace(mesh);
  addEquestrianPorticoHall(mesh);
  addOctagonTower(mesh);
  addWinterStadium(mesh);
  addColumnedCornerHouse(mesh);
  addArchPortalBuilding(mesh);
};

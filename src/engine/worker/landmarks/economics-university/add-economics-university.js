import {
  BANK_ORIGIN,
  RAILING_INNER_ARC,
  RAILING_OUTER_ARC,
  addArchedDoor,
  addDentils,
  addFanGate,
  addFlatStrip,
  addGriffinEmblem,
  addIronArc,
  addIronRailing,
  bankGranite,
  bankOchre,
  bankPlinth,
  bankRoof,
  bankToWorld,
  bankWhite,
  bankYellow,
  emblemGold,
  letteringBronze,
  oakBrown,
  wroughtIron,
} from '../arches-and-bank.js';
import { SKEWED_AXIS_DEGREES } from '../../../shared/landmarks/skewed-axis.js';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.js';
import { buildFacade } from '../facade-kit/build-facade.js';
import { addInscription } from '../../../shared/geometry/lettering.js';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.js';
import { withPlacement } from '../../../shared/landmarks/statues/kit.js';
import { vectorLength } from '../../../shared/math/vector-length.js';

/** комплекс экономического университета: корпуса, двор, бюст Кваренги, ограда */
export function addEconomicsUniversity(mesh) {
  const useCampusFrame = (turn = 0) => mesh.at(BANK_ORIGIN[0], BANK_ORIGIN[1], SKEWED_AXIS_DEGREES + turn);
  const placeCampus = (x, z, turn = 0) => mesh.at(...bankToWorld(x, z), SKEWED_AXIS_DEGREES + turn);
  const toWorldPath = (path) => path.map((spot) => bankToWorld(...spot));
  const countSolids = () => mesh.solids.length;
  const addRustication = (facade, depth, fromY, toY, step) => {
    for (let y = fromY; y < toY; y += step) {
      facade.strip(depth - 0.1, depth + 0.03, y, y + 0.05, bankOchre, 15, 4);
    }
  };
  const wingStyle = {
    wallHeight: 11.6,
    wallColor: bankYellow,
    bayWidth: 5.4,
    windowSegments: 6,
    plinth: [0.9, bankPlinth],
    floorRows: [
      [1.6, 1.3, 1.9],
      [4.7, 3, 1.5, 1.5],
      [8.2, 1.25, 1.7],
    ],
    belt: [
      [7.2, 0.4, 0.28],
      [10.4, 0.25, 0.12],
      [11.05, 0.55, 0.6],
    ],
  };
  const sideWingStyle = {
    ...wingStyle,
    bayWidth: 5.8,
    floorRows: [
      [1.4, 1.5, 2.5],
      [4.9, 2.4, 1.2, 1.2],
      [8.2, 1.25, 1.7],
    ],
  };
  for (const courtPath of [
    [[92.8, 1], ...RAILING_OUTER_ARC.slice(0, 8), [19.5, -149.9]],
    [[-17.5, -149.85], ...RAILING_OUTER_ARC.slice(11), [-91.3, -10.3], [-91.5, 0.8]],
  ]) {
    const courtFacade = buildFacade(mesh, toWorldPath(courtPath), wingStyle);
    addRustication(courtFacade, 0.4, 1.4, 7, 0.62);
  }
  buildFacade(
    mesh,
    toWorldPath([
      [61.6, -53.4],
      [61, 0.8],
    ]),
    sideWingStyle,
  );
  buildFacade(
    mesh,
    toWorldPath([
      [-59.9, 0.9],
      [-60, -53.7],
    ]),
    sideWingStyle,
  );
  buildFacade(
    mesh,
    toWorldPath([[-21.8, -65.1], [-21.6, -70.2], ...RAILING_INNER_ARC, [54, -61.4], [54.1, -69], [26.2, -69.8], [26.3, -65.5]]),
    sideWingStyle,
  );
  {
    const castRayToWall = (wallPath, angle) => {
      const apseCenter = [1.05, -61.8];
      const rayX = Math.cos(angle);
      const rayZ = -Math.sin(angle);
      for (let i = 0; i < wallPath.length - 1; i++) {
        const segmentStart = wallPath[i];
        const segmentDelta = [wallPath[i + 1][0] - segmentStart[0], wallPath[i + 1][1] - segmentStart[1]];
        const cross = rayX * segmentDelta[1] - rayZ * segmentDelta[0];
        const offsetX = segmentStart[0] - apseCenter[0];
        const offsetZ = segmentStart[1] - apseCenter[1];
        const distance = (offsetX * segmentDelta[1] - offsetZ * segmentDelta[0]) / cross;
        const segmentShare = (offsetX * rayZ - offsetZ * rayX) / cross;
        if (distance > 0 && segmentShare >= -0.001 && segmentShare <= 1.001) {
          return distance;
        }
      }
      return 0;
    };
    const roofSections = [
      [93.6, 0.9, 60.3, 0.9],
      [93.7, -61.8, 60.3, -61.8],
    ];
    for (let i = 1; i < 24; i++) {
      const angle = (i / 24) * Math.PI;
      const outerRadius = castRayToWall(RAILING_OUTER_ARC, angle) + 1;
      const innerRadius = castRayToWall(RAILING_INNER_ARC, angle) - 1;
      if (innerRadius > 0) {
        roofSections.push([
          1.05 + Math.cos(angle) * outerRadius,
          -61.8 - Math.sin(angle) * outerRadius,
          1.05 + Math.cos(angle) * innerRadius,
          -61.8 - Math.sin(angle) * innerRadius,
        ]);
      }
    }
    roofSections.push([-91.7, -61.8, -59.2, -61.8], [-92.1, 0.9, -59.2, 0.9]);
    useCampusFrame();
    for (let i = 0; i < roofSections.length - 1; i++) {
      const section = roofSections[i];
      const nextSection = roofSections[i + 1];
      const ridgePoint = (eaves) => [(eaves[0] + eaves[2]) / 2, 16.6, (eaves[1] + eaves[3]) / 2];
      mesh
        .face(
          [[section[0], 11.6, section[1]], [nextSection[0], 11.6, nextSection[1]], ridgePoint(nextSection), ridgePoint(section)],
          [0, 1, 0],
          3,
          bankRoof,
        )
        .face(
          [[section[2], 11.6, section[3]], [nextSection[2], 11.6, nextSection[3]], ridgePoint(nextSection), ridgePoint(section)],
          [0, 1, 0],
          3,
          bankRoof,
        );
      if (i && i % 3 == 1) {
        const ridge = ridgePoint(section);
        mesh
          .box(ridge[0] * 0.94, 14.6, ridge[2] + (ridge[2] < -62 ? 3 : 0), 1.7, 3.6, 1.1, 15, bankYellow)
          .box(ridge[0] * 0.94, 18.2, ridge[2] + (ridge[2] < -62 ? 3 : 0), 1.95, 0.2, 1.35, 15, bankWhite);
      }
    }
  }
  placeCampus(-94.2, -5.3).box(0, 0, 0, 5.4, 5.6, 9.8, 15, bankYellow).box(0, 5.6, 0, 6, 0.35, 10.4, 15, bankWhite);
  addWindow(mesh, 0, 1.4, 1.3, 2, 4.9, {});
  {
    const centerStyle = {
      wallHeight: 15.4,
      wallColor: bankYellow,
      back: 13,
      roof: bankRoof,
      plinth: [0.9, bankPlinth],
      belt: [
        [8.35, 0.3, 0.16],
        [8.65, 0.35, 0.55],
        [13.6, 0.22, 0.12],
        [14.85, 0.55, 0.65],
      ],
    };
    const upperFloors = [
      [6.1, 1.25, 1.35],
      [9.9, 1.4, 2.6, 0, 't'],
    ];
    const addPortalWing = (wingStart, wingEnd, signText) => {
      const facade = buildFacade(mesh, toWorldPath([wingStart, wingEnd]), {
        ...centerStyle,
        bayWidth: 3.6,
        floorRows: [[1.6, 1.25, 2.6], ...upperFloors],
        hasBalustrade: 1,
      });
      addRustication(facade, 0.4, 1.5, 8.2, 0.62);
      addRustication(facade, 0.4, 9.4, 13.4, 0.42);
      facade.go(facade.totalLength / 2);
      addDentils(mesh, -facade.totalLength / 2, facade.totalLength / 2, 8.42, 0.55);
      addDentils(mesh, -facade.totalLength / 2, facade.totalLength / 2, 14.6, 0.5);
      addInscription(mesh, signText, [0, 13.98, 0.46], [1, 0, 0], [0, 0, 1], 0.62, 15, letteringBronze);
    };
    addPortalWing([19.5, -149.9], [8.2, -151.5], 'ГОСУДАРСТВЕННЫЙ');
    addPortalWing([-6.2, -151.5], [-17.5, -149.9], 'УНИВЕРСИТЕТ');
    const middleFacade = buildFacade(
      mesh,
      toWorldPath([
        [8.3, -151.9],
        [-6.3, -151.9],
      ]),
      {
        ...centerStyle,
        bayWidth: 4.7,
        floorRows: upperFloors,
        startMargin: 0.2,
        endMargin: 0.2,
      },
    );
    addRustication(middleFacade, 0.4, 1.5, 8.2, 0.62);
    addRustication(middleFacade, 0.4, 9.4, 13.4, 0.42);
    placeCampus(1, -151.9, 180);
    addDentils(mesh, -7.3, 7.3, 8.42, 0.55);
    addDentils(mesh, -7.3, 7.3, 14.6, 0.5);
    for (const columnX of [-6.75, -2.85, -1.95, 1.95, 2.85, 6.75]) {
      addColumn(mesh, columnX, 9, 0.75, 0.34, 4.6, bankWhite, bankWhite, 8);
    }
    addWallSlab(mesh, 0, 13.6, 14.6, 0.92, 0.4, 1.15, bankWhite);
    for (const side of [-1, 1]) {
      addWindow(mesh, side * 2.35, 5.9, 0.8, 1.6, 0.4, {
        r: 0.4,
      });
      addWallSlab(mesh, side * 2.35, 5.8, 0.82, 1.8, 0.4, 0.62, bankWhite);
      addPediment(mesh, side * 2.35, 7.75, 1.3, 0.35, 0.4, 0.7, bankWhite);
    }
    addInscription(mesh, 'ЭКОНОМИЧЕСКИЙ', [0, 14.06, 1.17], [1, 0, 0], [0, 0, 1], 0.62, 15, letteringBronze);
    addPediment(mesh, 0, 15.4, 15.9, 3.1, -0.6, 1.15, bankWhite);
    addFlatPolygon(
      mesh,
      [
        [-6.6, 15.72],
        [6.6, 15.72],
        [0, 18.05],
      ],
      1.19,
      bankYellow,
    );
    addGriffinEmblem(mesh, 0, 15.95, 1.24, 1.5, emblemGold);
    mesh.box(0, 15.4, -1.6, 14.8, 2.7, 1.8, 15, bankYellow).box(0, 18.1, -1.6, 15.2, 0.25, 2.2, 15, bankWhite);
    for (const windowX of [-4.4, 0, 4.4]) {
      addArchedDoor(mesh, windowX, 0.75, 2, 4.1, 0.4);
    }
    mesh.box(0, 0, 1.3, 14, 0.35, 2.6, 2, bankPlinth).box(0, 0.35, 0.9, 13, 0.35, 1.6, 2, bankPlinth);
    mesh.box(0, 5.25, 1.6, 12.6, 0.12, 2.6, 23, wroughtIron);
    for (let i = 0; i <= 20; i++) {
      addWallSlab(mesh, -6.2 + i * 0.62, 5, 0.3, 0.27, 2.85, 2.9, wroughtIron, 23, 0);
    }
    for (const bracketX of [-6, -2.2, 2.2, 6]) {
      mesh
        .bar(bracketX, 5.25, 2.6, bracketX, 3.9, 0.45, 0.05, 23, wroughtIron)
        .bar(bracketX, 3.2, 0.5, bracketX, 5.2, 0.5, 0.05, 23, wroughtIron);
    }
    for (const side of [-1, 1]) {
      mesh
        .bar(side * 2.2, 5, 1.6, side * 2.2, 4.75, 1.6, 0.02, 23, wroughtIron)
        .ball(side * 2.2, 4.6, 1.6, 0.17, 0.2, 0.17, 19, [255, 226, 170], 8);
    }
  }
  for (const [fromX, toX] of [
    [25, 61.2],
    [-60.1, -21.9],
  ]) {
    const wingWidth = toX - fromX;
    const centerX = (fromX + toX) / 2;
    const bayCount = 9;
    const bayWidth = wingWidth / bayCount;
    placeCampus(centerX, -53.5);
    mesh.box(0, 0, -8.1, wingWidth, 10.6, 16.2, 15, bankYellow);
    addWallSlab(mesh, 0, 0, wingWidth, 0.8, 0, 0.35, bankPlinth, 2);
    addWallSlab(mesh, 0, 7.5, wingWidth, 0.7, 0, 0.5, bankWhite);
    addWallSlab(mesh, 0, 10, wingWidth, 0.6, 0, 0.75, bankWhite);
    addDentils(mesh, -wingWidth / 2, wingWidth / 2, 9.78, 0.1);
    for (let i = 0; i <= bayCount; i++) {
      addColumn(
        mesh,
        Math.max(-wingWidth / 2 + 0.5, Math.min(wingWidth / 2 - 0.5, -wingWidth / 2 + i * bayWidth)),
        0.8,
        0.3,
        0.4,
        6.7,
        bankWhite,
        bankWhite,
        8,
      );
    }
    for (let i = 0; i < bayCount; i++) {
      const bayX = -wingWidth / 2 + (i + 0.5) * bayWidth;
      addWindow(mesh, bayX, 1.3, 2.1, 4.9, 0, {
        r: 1.05,
        uv: [3, 7],
        segments: 6,
      });
      addWallSlab(mesh, bayX, 8.45, 2.4, 1.1, 0, 0.1, bankWhite, 15, 0);
      addMedallion(mesh, bayX, 9, 0.1, 0.8, 0.38, bankWhite, 0.12, 8);
    }
    for (const side of [1, -1]) {
      mesh.face(
        [
          [-wingWidth / 2 - 3, 10.6, -8.1 + side * 8.9],
          [wingWidth / 2 + 3, 10.6, -8.1 + side * 8.9],
          [wingWidth / 2 + 3, 14.4, -8.1],
          [-wingWidth / 2 - 3, 14.4, -8.1],
        ],
        [0, 1, 0],
        3,
        bankRoof,
      );
    }
  }
  {
    useCampusFrame();
    mesh
      .box(1.6, 0, -54.75, 46.8, 17.2, 20.7, 15, bankYellow)
      .box(2.15, 0, -66.4, 21.3, 17.2, 2.8, 15, bankYellow)
      .box(1.6, 0, -54.75, 47.2, 0.9, 21.1, 2, bankPlinth)
      .box(1.6, 6, -54.75, 47.3, 0.5, 21.2, 15, bankWhite)
      .box(1.6, 15.3, -54.75, 47.1, 0.22, 21, 15, bankWhite)
      .box(1.6, 16.45, -54.75, 48.4, 0.75, 22.3, 15, bankWhite)
      .box(2.15, 16.45, -66.6, 22.9, 0.75, 3.4, 15, bankWhite);
    {
      const roofPoint = (x, y, z) => [1.6 + x, y, -54.75 + z];
      for (const side of [1, -1]) {
        mesh
          .face(
            [
              roofPoint(-24.2, 17.2, side * 11.15),
              roofPoint(24.2, 17.2, side * 11.15),
              roofPoint(13.5, 21.2, 0),
              roofPoint(-13.5, 21.2, 0),
            ],
            [0, 1, 0],
            3,
            bankRoof,
          )
          .face(
            [
              roofPoint(side * 24.2, 17.2, -11.15),
              roofPoint(side * 24.2, 17.2, 11.15),
              roofPoint(side * 13.5, 21.2, 0),
              roofPoint(side * 13.5, 21.2, 0),
            ],
            [side * 0.4, 1, 0],
            3,
            bankRoof,
          );
      }
      for (const chimneyX of [-15, -6, 6, 15]) {
        mesh
          .box(1.6 + chimneyX, 18.6, -54.75 - 3.4, 1.8, 3.2, 1.1, 15, bankYellow)
          .box(1.6 + chimneyX, 21.8, -54.75 - 3.4, 2.05, 0.2, 1.35, 15, bankWhite);
      }
    }
    const addWindowStack = (x, wallZ) => {
      addWindow(mesh, x, 1.6, 1.35, 2.2, wallZ, {
        sill: 1,
      });
      addWindow(mesh, x, 4.6, 1.7, 0.85, wallZ, {
        r: 0.85,
        segments: 6,
      });
      addWindow(mesh, x, 7.7, 1.4, 2.7, wallZ, {
        uv: [2, 5],
        sill: 1,
      });
      addWallSlab(mesh, x, 10.75, 2.3, 0.18, wallZ, wallZ + 0.34, bankWhite);
      addPediment(mesh, x, 10.93, 2.4, 0.6, wallZ, wallZ + 0.3, bankWhite);
      addWindow(mesh, x, 12.5, 1.35, 2.1, wallZ, {
        sill: 1,
      });
    };
    for (const side of [-1, 1]) {
      for (const offset of [10.95, 15.4, 19.85]) {
        addWindowStack(1.6 + side * offset, -44.4);
      }
      addDentils(mesh, side > 0 ? 1.6 + 8.7 : 1.6 - 23.4, side > 0 ? 1.6 + 23.4 : 1.6 - 8.7, 16.2, -44.4);
      for (let y = 1.4; y < 5.9; y += 0.6) {
        addWallSlab(mesh, 1.6 + side * 16.2, y, 14.6, 0.05, -44.4, -44.4 + 0.03, bankOchre, 15, 0);
      }
    }
    for (let i = -2; i < 3; i++) {
      const x = 1.6 + i * 3.48;
      addWindow(mesh, x, 7.4, 1.4, 2.9, -44.4, {
        uv: [2, 5],
      });
      addWallSlab(mesh, x, 10.65, 2.3, 0.18, -44.4, -44.4 + 0.34, bankWhite);
      addPediment(mesh, x, 10.83, 2.4, 0.6, -44.4, -44.4 + 0.3, bankWhite);
      addWindow(mesh, x, 12.4, 1.35, 2.1, -44.4, {});
      if (Math.abs(i) < 2) {
        addArchedDoor(mesh, x, 0.5, 1.9, 3.9, -44.4);
      }
      const solidCount = countSolids();
      mesh.arch(x, 0, -40.35, 3.48, 6, 1, i && i % 2 == 0 ? 1.7 : 2.3, i % 2 == 0 && i ? 4.1 : 4.5, 15, bankYellow, {
        trimColor: i % 2 == 0 && i ? bankWhite : bankOchre,
      });
      mesh.solids.length = solidCount;
      if (i % 2 == 0 && i) {
        addWindow(mesh, x, 1.3, 1.5, 2.7, -40.6, {
          r: 0.75,
          segments: 8,
        });
      }
      addMedallion(mesh, x, 5.25, -39.8, 0.24, 0.3, bankWhite, 0.24, 8);
    }
    for (const side of [-1, 1]) {
      mesh.box(1.6 + side * 8.5, 0, -42.6, 0.45, 6, 3.7, 15, bankYellow);
      addWallSlab(mesh, 1.6 + side * 8.35, 6.45, 0.7, 8.6, -44.4, -44.4 + 0.3, bankWhite);
    }
    for (let y = 1.4; y < 4.4; y += 0.6) {
      for (let i = 0; i < 6; i++) {
        addWallSlab(mesh, 1.6 - 8.7 + i * 3.48, y, i % 5 ? 1 : 0.6, 0.05, -39.86, -39.82, bankOchre, 15, 0);
      }
    }
    mesh
      .box(1.6, 0, -40.4, 17.9, 0.5, 1.5, 2, bankPlinth)
      .box(1.6, 0, -39.3, 11.6, 0.18, 2, 2, bankPlinth)
      .box(1.6, 6, -42.1, 18, 0.45, 4.9, 15, bankWhite);
    for (let i = 0; i < 6; i++) {
      const columnX = -6.5 + i * 3.24;
      mesh.shaft(columnX, 6.45, -40.5, 0.5, 8.6, 15, bankWhite, {
        cap: 1.25,
      });
      if (i < 5) {
        addBalustrade(mesh, columnX + 0.6, columnX + 2.64, 6.45, -40.45, bankWhite, 0.95, 0.3);
      }
    }
    mesh
      .box(1.6, 15.05, -42.3, 17.9, 1.4, 4.7, 15, bankYellow)
      .box(1.6, 15.05, -42.3, 18.1, 0.3, 4.9, 15, bankWhite)
      .box(1.6, 16.45, -42.3, 19.3, 0.75, 6.2, 15, bankWhite);
    addDentils(mesh, 1.6 - 8.9, 1.6 + 8.9, 16.2, -39.95);
    addInscription(
      mesh,
      'ГОСУДАРСТВЕННЫЙ  ЭКОНОМИЧЕСКИЙ  УНИВЕРСИТЕТ',
      [1.6, 15.58, -39.9],
      [1, 0, 0],
      [0, 0, 1],
      0.46,
      15,
      letteringBronze,
    );
    addPediment(mesh, 1.6, 17.2, 19.7, 3.7, -52, -39.05, bankWhite);
    addFlatPolygon(
      mesh,
      [
        [1.6 - 8.1, 17.2 + 0.4],
        [1.6 + 8.1, 17.2 + 0.4],
        [1.6, 17.2 + 3.15],
      ],
      -39,
      bankYellow,
    );
    addGriffinEmblem(mesh, 1.6, 17.2 + 0.65, -38.95, 1.7, emblemGold);
    for (const side of [1, -1]) {
      mesh.face(
        [
          [1.6 + side * 9.9, 17.2 + 0.05, -39.15],
          [1.6 + side * 9.9, 17.2 + 0.05, -51],
          [1.6, 17.2 + 3.76, -51],
          [1.6, 17.2 + 3.76, -39.15],
        ],
        [0, 1, 0],
        3,
        bankRoof,
      );
    }
    for (let i = -9; i < 10; i++) {
      if (i) {
        addWallSlab(mesh, 1.6 + i * 0.95, 17.2 + 3.5 - Math.abs(i) * 0.357 - 0.32, 0.4, 0.22, -39.05, -38.8, bankWhite, 15, 5);
      }
    }
    for (const [statueX, statueY] of [
      [1.6 - 9.1, 17.2],
      [1.6, 17.2 + 3.5],
      [1.6 + 9.1, 17.2],
    ]) {
      mesh.box(statueX, statueY, -40, 1, 0.7, 1, 15, bankWhite);
      mesh.man(statueX, statueY + 0.7, -40, 1.35, 15, bankWhite);
    }
    useCampusFrame(180);
    for (const windowX of [-22.2, -17.6, 7.6 - 1.6 * 0 + 3.8, 16.1]) {
      addWindowStack(windowX, windowX < -13 || windowX > 9 ? 65.1 : 67.8);
    }
    for (const windowX of [-10.2, -6, -1.8, 2.4, 6.2]) {
      addWindowStack(windowX, 67.8);
    }
    for (const side of [-1, 1]) {
      placeCampus(1.6 + side * 23.4, -49, side * 90);
      for (const windowX of [-2.2, 2.2]) {
        addWindowStack(windowX, 0);
      }
    }
  }
  for (const pavilionX of [76.9, -75.7]) {
    placeCampus(pavilionX, 0.9);
    const halfWidth = 15.85;
    for (const side of [-1, 1]) {
      addWallSlab(mesh, side * 10.8, 0, 10.1, 9.5, -2.6, 0.35, bankYellow);
      addWallSlab(mesh, side * 10.8, 0, 10.1, 1, -2.6, 0.55, bankPlinth, 2);
      for (let y = 1.6; y < 6; y += 0.62) {
        addWallSlab(mesh, side * 10.8, y, 10, 0.05, 0.3, 0.38, bankOchre, 15, 0);
      }
      addWallSlab(mesh, side * 10.8, 6, 10.1, 0.2, 0.35, 0.5, bankWhite);
      for (const pilasterX of [6.7, 10.45, 14.9]) {
        addWallSlab(mesh, side * pilasterX, 1, 1.75, 7.9, 0.35, 0.72, bankWhite);
        addWallSlab(mesh, side * pilasterX, 8.9, 2.05, 0.6, 0.35, 0.9, bankWhite);
      }
      for (const windowX of [8.55, 12.65]) {
        addWindow(mesh, side * windowX, 1.6, 1.5, 3.6, 0.35, {
          uv: [2, 6],
          sill: 1,
        });
        addWallSlab(mesh, side * windowX, 5.35, 0.5, 0.6, 0.35, 0.6, bankWhite);
        addWallSlab(mesh, side * windowX, 6.6, 1.6, 1.8, 0.35, 0.42, bankWhite);
        addWallSlab(mesh, side * windowX, 6.75, 1.3, 1.5, 0.35, 0.46, bankYellow);
      }
      mesh.col(side * 2.1, 0.6, -0.4, 0.62, 8.9, 15, bankWhite);
      addBalustrade(mesh, Math.min(side * 2.8, side * 5.7), Math.max(side * 2.8, side * 5.7), 0.6, -0.4, bankWhite, 1.1, 0.4);
      for (let i = 0; i < 4; i++) {
        const swagX = side * (6.6 + i * 2.55);
        addMedallion(mesh, swagX, 10.25, 0.62, 0.28, 0.36, bankWhite, 0.2, 8);
        mesh.tube(
          [
            [swagX + 0.3, 10.45, 0.66, 0.07],
            [swagX + 0.8, 10.05, 0.72, 0.13],
            [swagX + 1.28, 9.92, 0.74, 0.17],
            [swagX + 1.76, 10.05, 0.72, 0.13],
            [swagX + 2.26, 10.45, 0.66, 0.07],
          ],
          15,
          bankWhite,
          {
            segments: 5,
            sub: 1,
          },
        );
      }
    }
    addWallSlab(mesh, 0, 0, 11.5, 9.5, -2.7, -2.6, bankYellow, 15, 0);
    addWallSlab(mesh, 0, 0, 11.6, 0.6, -2.6, 0.6, bankPlinth, 2, 2);
    addWindow(mesh, 0, 0.6, 2, 3.4, -2.6, {});
    addWallSlab(mesh, 0, 0.6, 1.8, 2.6, -2.6, -2.38, oakBrown);
    for (const side of [-1, 1]) {
      addWindow(mesh, side * 3.9, 1.8, 1.4, 2.8, -2.6, {
        sill: 1,
      });
    }
    for (const windowX of [-3.9, 0, 3.9]) {
      addWindow(mesh, windowX, 6.4, 1.3, 1.7, -2.6, {});
    }
    addWallSlab(mesh, 0, 9.5, 2 * halfWidth, 1.5, -2.6, 0.62, bankWhite, 15, 5);
    addDentils(mesh, -halfWidth, halfWidth, 10.86, 0.62);
    addWallSlab(mesh, 0, 11.08, 2 * halfWidth + 1.4, 0.52, -2, 1.35, bankWhite);
    addPediment(mesh, 0, 11.6, 2 * halfWidth + 1.8, 5.1, -3, 1.35, bankWhite);
    addFlatPolygon(
      mesh,
      [
        [-halfWidth + 1.2, 11.98],
        [halfWidth - 1.2, 11.98],
        [0, 16.15],
      ],
      1.39,
      bankYellow,
    );
    for (const side of [1, -1]) {
      mesh.face(
        [
          [side * (halfWidth + 0.95), 11.65, 1.25],
          [side * (halfWidth + 0.95), 11.65, -3],
          [0, 16.76, -3],
          [0, 16.76, 1.25],
        ],
        [0, 1, 0],
        3,
        bankRoof,
      );
    }
    for (let i = -15; i < 16; i++) {
      if (i) {
        addWallSlab(mesh, i * 1.02, 16.05 - Math.abs(i) * 0.304, 0.45, 0.22, 1.36, 1.62, bankWhite, 15, 5);
      }
    }
  }
  useCampusFrame();
  for (const side of [-1, 1]) {
    const fenceEnd = side > 0 ? 60.7 : -59.9;
    const spanCount = 15;
    const fenceStart = side * 4.75;
    const spanStep = (fenceEnd - fenceStart) / spanCount;
    for (let i = 0; i < spanCount; i++) {
      const x = fenceStart + i * spanStep;
      const nextX = x + spanStep;
      const left = Math.min(x, nextX) + (i || side < 0 ? 0.3 : 0);
      const right = Math.max(x, nextX) - (i || side > 0 ? 0.3 : 0);
      addIronRailing(mesh, left, right, 0.42, 2.35, 0);
      if (i) {
        mesh
          .box(x, 0, 0, 0.85, 0.5, 0.85, 2, bankPlinth)
          .lathe(
            x,
            0.5,
            0,
            [
              [0.33, 0],
              [0.3, 0.2],
              [0.27, 2.35],
              [0.34, 2.45],
              [0.42, 2.55],
              [0.42, 2.75],
              [0.2, 2.8],
              [0.12, 2.95],
            ],
            2,
            bankPlinth,
            {
              segments: 10,
            },
          )
          .ball(x, 3.72, 0, 0.27, 0.27, 0.27, 2, bankPlinth, 10);
      }
    }
    mesh.box((fenceStart + fenceEnd) / 2, 0, 0, Math.abs(fenceEnd - fenceStart), 0.42, 0.5, 2, bankPlinth);
    for (const share of [0.25, 0.75]) {
      mesh.solid(fenceStart + (fenceEnd - fenceStart) * share, 0, Math.abs(fenceEnd - fenceStart) / 2, 0.5);
    }
    const pierX = side * 3.25;
    mesh
      .box(pierX, 0, 0, 3.1, 0.6, 1.7, 2, bankPlinth)
      .box(pierX, 0.6, 0, 2.5, 2.9, 1.1, 2, bankPlinth)
      .box(pierX, 3.5, 0, 3, 0.75, 1.6, 2, bankPlinth)
      .box(pierX, 4.25, 0, 3.6, 0.22, 2.2, 2, bankPlinth)
      .box(pierX, 4.47, 0, 2.8, 0.3, 1.5, 2, bankPlinth)
      .solid(pierX, 0, 3.1, 1.7);
    for (const turn of [0, 180]) {
      withPlacement(mesh, pierX, 0, (turn * Math.PI) / 180, () => {
        addFlatPolygon(mesh, archOutline(0, 1, 1, 2, 0.5, 8), 0.57, [98, 95, 90], 2);
        for (const columnX of [-1.02, 1.02]) {
          mesh.lathe(
            columnX,
            0.6,
            0.58,
            [
              [0.3, 0],
              [0.27, 0.12],
              [0.23, 2.5],
              [0.3, 2.65],
              [0.33, 2.9],
            ],
            2,
            bankPlinth,
            {
              segments: 10,
            },
          );
        }
        for (let i = 0; i < 9; i++) {
          addWallSlab(mesh, -1.44 + i * 0.36, 4.03, 0.18, 0.22, 0.78, 1.02, bankPlinth, 2, 5);
        }
      });
    }
    withPlacement(mesh, side * 1.68, -0.2, side > 0 ? -Math.PI / 2 - 0.25 : Math.PI / 2 + 0.25, () =>
      addIronRailing(mesh, side > 0 ? -1.6 : 0, side > 0 ? 0 : 1.6, 0.1, 2.6, 0, 0.2),
    );
  }
  mesh
    .box(0.6, 0, -27.9, 2.2, 0.14, 2.2, 2, bankPlinth)
    .box(0.6, 0.14, -27.9, 0.72, 2.5, 0.62, 2, [186, 180, 170])
    .solid(0.6, -27.9, 0.9, 0.8);
  {
    const bustColor = [58, 55, 52];
    const addBustPart = (rings, sides = 14) =>
      mesh.tube(
        rings.map(([x, y, z, rx, rz]) => [0.6 + x * 1.2, 2.64 + y * 1.2, -27.9 + z * 1.2, (rz ?? rx) * 1.2, rx * 1.2]),
        23,
        bustColor,
        {
          segments: sides,
          sub: 3,
          referenceAxis: [0, 0, 1],
        },
      );
    addBustPart(
      [
        [0, 0.02, 0, 0.2, 0.13],
        [0, 0.1, 0, 0.27, 0.16],
        [0, 0.24, 0, 0.31, 0.17],
        [0, 0.33, -0.01, 0.25, 0.14],
        [0, 0.39, -0.01, 0.13, 0.11],
        [0, 0.47, 0.01, 0.088, 0.095],
        [0, 0.56, 0.02, 0.088, 0.1],
      ],
      18,
    );
    addBustPart(
      [
        [0, 0.52, 0.05, 0.055, 0.07],
        [0, 0.58, 0.055, 0.095, 0.115],
        [0, 0.68, 0.045, 0.118, 0.14],
        [0, 0.78, 0.03, 0.122, 0.145],
        [0, 0.87, 0.01, 0.1, 0.12],
        [0, 0.92, 0, 0.05, 0.06],
      ],
      16,
    );
    addBustPart(
      [
        [0, 0.745, 0.165, 0.014, 0.014],
        [0, 0.7, 0.185, 0.02, 0.02],
        [0, 0.665, 0.198, 0.026, 0.022],
        [0, 0.65, 0.18, 0.02, 0.014],
      ],
      7,
    );
    addBustPart(
      [
        [0, 0.6, 0.165, 0.045, 0.014],
        [0, 0.612, 0.17, 0.045, 0.014],
      ],
      7,
    );
    addBustPart(
      [
        [0, 0.555, 0.15, 0.045, 0.03],
        [0, 0.575, 0.155, 0.04, 0.025],
      ],
      7,
    );
    for (const side of [-1, 1]) {
      addBustPart(
        [
          [side * 0.05, 0.752, 0.165, 0.035, 0.018],
          [side * 0.05, 0.77, 0.166, 0.035, 0.016],
        ],
        7,
      );
      addBustPart(
        [
          [side * 0.12, 0.65, 0.03, 0.014, 0.028],
          [side * 0.128, 0.71, 0.02, 0.018, 0.034],
          [side * 0.12, 0.755, 0.02, 0.012, 0.024],
        ],
        7,
      );
      addBustPart(
        [
          [side * 0.1, 0.62, -0.05, 0.03, 0.06],
          [side * 0.115, 0.74, -0.05, 0.035, 0.08],
          [side * 0.09, 0.86, -0.03, 0.03, 0.06],
        ],
        8,
      );
    }
  }
  addInscription(mesh, 'КВАРЕНГИ', [0.6, 2.2, -27.57], [1, 0, 0], [0, 0, 1], 0.1, 23, [70, 66, 60]);
  for (const [lampX, lampZ] of [
    [-6.4, -9],
    [7.6, -9],
    [-6.4, -33],
    [7.6, -33],
  ]) {
    mesh
      .lathe(
        lampX,
        0,
        lampZ,
        [
          [0.16, 0],
          [0.12, 0.4],
          [0.05, 0.6],
          [0.045, 3.1],
          [0.13, 3.2],
        ],
        23,
        wroughtIron,
        {
          segments: 7,
        },
      )
      .lathe(
        lampX,
        3.2,
        lampZ,
        [
          [0.13, 0],
          [0.2, 0.42],
        ],
        19,
        [255, 220, 160],
        {
          segments: 6,
          flat: 1,
        },
      )
      .lathe(
        lampX,
        3.62,
        lampZ,
        [
          [0.26, 0],
          [0.08, 0.2],
          [0.01, 0.34],
        ],
        23,
        wroughtIron,
        {
          segments: 6,
        },
      );
  }
  {
    placeCampus(1, -169.8, 180);
    const gateHalfWidth = 8.75;
    const unusedPair = [[...Array(7).keys()], 2.5];
    mesh
      .box(0, 4.05, -0.35, 2 * gateHalfWidth + 0.5, 0.65, 0.75, 15, [228, 204, 148])
      .box(0, 4.7, -0.35, 2 * gateHalfWidth + 0.9, 0.3, 1.2, 15, bankWhite)
      .box(0, 5, -0.35, 2 * gateHalfWidth, 0.65, 0.6, 15, [228, 204, 148])
      .box(0, 5.65, -0.35, 7.6, 0.5, 0.62, 15, [228, 204, 148])
      .box(0, 6.15, -0.35, 7.9, 0.1, 0.8, 3, bankRoof);
    for (const side of [-1, 1]) {
      mesh.box(side * 6.35, 5.65, -0.35, 4.9, 0.08, 0.75, 3, bankRoof);
    }
    addInscription(
      mesh,
      'САНКТ-ПЕТЕРБУРГСКИЙ ГОСУДАРСТВЕННЫЙ ЭКОНОМИЧЕСКИЙ УНИВЕРСИТЕТ',
      [0, 4.21, 0.05],
      [1, 0, 0],
      [0, 0, 1],
      0.335,
      15,
      [150, 112, 62],
    );
    addGriffinEmblem(mesh, 0, 5.02, 0, 0.95, [190, 120, 50]);
    for (let i = 0; i < 8; i++) {
      mesh.lathe(
        -gateHalfWidth + i * 2.5,
        0.45,
        -0.35,
        [
          [0.4, 0],
          [0.38, 0.1],
          [0.36, 1.4],
          [0.31, 3.15],
          [0.33, 3.2],
          [0.46, 3.4],
          [0.46, 3.6],
        ],
        16,
        bankGranite,
        {
          segments: 14,
        },
      );
    }
    for (let i = 0; i < 7; i++) {
      const spanX = -gateHalfWidth + 1.25 + i * 2.5;
      if (i != 3) {
        mesh.box(spanX, 0, -0.35, 2.5, 0.45, 0.95, 2, bankPlinth).solid(spanX, -0.35, 2.5, 0.95);
        addIronRailing(mesh, spanX - 0.9, spanX + 0.9, 0.5, 2.65, -0.35, 0.2);
        for (let i = 0; i < 5; i++) {
          addIronArc(mesh, spanX - 0.72 + i * 0.36, 0.92, -0.33, 0.16, 0, 2 * Math.PI, 6, 0.03);
        }
      }
    }
    for (const side of [-1, 1]) {
      mesh.box(side * 1.05, 0, -0.35, 0.4, 0.45, 0.95, 2, bankPlinth);
    }
    addFlatStrip(mesh, [-0.9, 3.2, -0.35], [0.9, 3.2], 0.06);
    for (const side of [-1, 1]) {
      withPlacement(mesh, side * 0.88, -0.7, side > 0 ? -Math.PI / 2 - 0.2 : Math.PI / 2 + 0.2, () =>
        addIronRailing(mesh, side > 0 ? -0.85 : 0, side > 0 ? 0 : 0.85, 0.08, 3, 0, 0.17),
      );
    }
    [
      [
        [-7.9, -169.8],
        [-16, -171.4],
        [-25.5, -173.6],
        [-34, -174.9],
        [-46, -176.9],
        [-58.1, -178.5],
      ],
      [
        [9.9, -169.8],
        [16.5, -169.9],
        [22.2, -170.7],
        [25.9, -172.1],
        [27.8, -173.1],
        [32.7, -176.5],
        [50.6, -191.1],
      ],
    ].forEach((fencePath, sideIndex) => {
      const lengths = [0];
      for (let i = 1; i < fencePath.length; i++) {
        lengths.push(lengths[i - 1] + vectorLength(fencePath[i][0] - fencePath[i - 1][0], fencePath[i][1] - fencePath[i - 1][1]));
      }
      const pointAt = (distance) => {
        let i = 0;
        for (; i < fencePath.length - 2 && distance > lengths[i + 1];) {
          i++;
        }
        const t = (distance - lengths[i]) / (lengths[i + 1] - lengths[i]);
        return [
          fencePath[i][0] + (fencePath[i + 1][0] - fencePath[i][0]) * t,
          fencePath[i][1] + (fencePath[i + 1][1] - fencePath[i][1]) * t,
        ];
      };
      const archWidth = 4.6;
      const pierWidth = 1.9;
      const firstArchCenter = sideIndex ? 16.6 : 17.95;
      const firstArchStart = firstArchCenter - archWidth / 2 - 2 * (archWidth + pierWidth);
      const totalLength = lengths[lengths.length - 1];
      const placeOnFence = (from, to, build) => {
        const start = pointAt(from);
        const end = pointAt(to);
        const spanLength = vectorLength(end[0] - start[0], end[1] - start[1]);
        const heading = (Math.atan2(-(end[1] - start[1]), end[0] - start[0]) * 180) / Math.PI;
        placeCampus((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, sideIndex ? heading + 180 : heading);
        build(spanLength);
      };
      const addBlindWall = (from, to) =>
        placeOnFence(from, to, (spanLength) => {
          mesh
            .box(0, 0, -0.35, spanLength + 0.04, 0.95, 0.86, 15, bankYellow)
            .box(0, 0.95, -0.35, spanLength + 0.04, 3.4, 0.8, 15, bankWhite)
            .box(0, 4.35, -0.35, spanLength + 0.25, 0.3, 1.15, 15, bankWhite)
            .box(0, 4.65, -0.35, spanLength + 0.25, 0.08, 1.3, 3, bankRoof)
            .solid(0, -0.35, spanLength, 0.8);
        });
      addBlindWall(0, firstArchStart);
      for (let i = 0; ; i++) {
        const archStart = firstArchStart + i * (archWidth + pierWidth);
        const archEnd = archStart + archWidth;
        if (archEnd + 0.6 > totalLength) {
          addBlindWall(archStart, totalLength);
          break;
        }
        placeOnFence(archStart, archEnd, (spanLength) => {
          const solidCount = countSolids();
          const isGate = i == 2;
          mesh.arch(0, 0, -0.35, spanLength + 0.04, 4.35, 0.5, 3.9, 2.9, 15, bankYellow, {
            trimColor: bankWhite,
          });
          if (!isGate) {
            mesh.solids.length = solidCount;
            mesh.solid(0, -0.35, spanLength, 0.6);
            mesh.box(0, 0, -0.35, 3.9, 0.34, 0.62, 2, bankPlinth);
            addFanGate(mesh, 0, -0.35, 1.95);
          } else {
            for (const side of [-1, 1]) {
              withPlacement(mesh, side * 1.9, -0.6, side > 0 ? -Math.PI / 2 - 0.15 : Math.PI / 2 + 0.15, () =>
                addIronRailing(mesh, side > 0 ? -1.8 : 0, side > 0 ? 0 : 1.8, 0.1, 1.9, 0, 0.2),
              );
            }
          }
          addWallSlab(mesh, 0, 2.95, 0.5, 1.4, -0.1, 0.1, bankWhite);
          for (const side of [1, -1]) {
            for (const y of [1, 1.6, 2.2, 2.8, 3.4]) {
              addWallSlab(mesh, side * (spanLength / 2 - 0.1), y, y < 2.3 ? 0.2 : 0.8, 0.05, -0.1, -0.06, bankOchre, 15, 0);
            }
          }
          mesh.box(0, 4.35, -0.35, spanLength + 0.1, 0.3, 1.1, 15, bankWhite).box(0, 4.65, -0.35, spanLength + 0.1, 0.08, 1.3, 3, bankRoof);
        });
        addBlindWall(archEnd, Math.min(archEnd + pierWidth, totalLength));
        if (archEnd + pierWidth >= totalLength) {
          break;
        }
      }
    });
  }
}

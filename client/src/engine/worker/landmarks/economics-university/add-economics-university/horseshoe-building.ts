import { RAILING_INNER_ARC, RAILING_OUTER_ARC, bankPlinth, bankRoof, bankWhite, bankYellow } from '../../arches-and-bank.ts';
import { addWindow } from '../../facade-kit/kit.ts';
import { buildFacade } from '../../facade-kit/build-facade.ts';
import { addRustication, placeCampus, toWorldPath, useCampusFrame } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../../facade-kit/build-facade.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';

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
} satisfies FacadeSpec;
const sideWingStyle = {
  ...wingStyle,
  bayWidth: 5.8,
  floorRows: [
    [1.4, 1.5, 2.5],
    [4.9, 2.4, 1.2, 1.2],
    [8.2, 1.25, 1.7],
  ],
} satisfies FacadeSpec;

/** фасады подковы: снаружи, по торцам и со двора */
const addHorseshoeFacades = (mesh: MeshBuilder) => {
  for (const courtPath of [
    [[92.8, 1], ...RAILING_OUTER_ARC.slice(0, 8), [19.5, -149.9]],
    [[-17.5, -149.85], ...RAILING_OUTER_ARC.slice(11), [-91.3, -10.3], [-91.5, 0.8]],
  ] as Vec2[][]) {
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
};

/** расстояние от центра подковы до стены по лучу под этим углом */
const castRayToWall = (wallPath: number[][], angle: number) => {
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

/** сечения крыши по дуге: наружный и внутренний край */
const horseshoeRoofSections = () => {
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
  return roofSections;
};

/** крыша подковы с трубами */
const addHorseshoeRoof = (mesh: MeshBuilder) => {
  const roofSections = horseshoeRoofSections();
  useCampusFrame(mesh);
  for (let i = 0; i < roofSections.length - 1; i++) {
    const section = roofSections[i];
    const nextSection = roofSections[i + 1];
    const ridgePoint = (eaves: number[]) => [(eaves[0] + eaves[2]) / 2, 16.6, (eaves[1] + eaves[3]) / 2];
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
};

/** корпус подковой с пристройкой у ворот */
export const addHorseshoeBuilding = (mesh: MeshBuilder) => {
  addHorseshoeFacades(mesh);
  addHorseshoeRoof(mesh);
  placeCampus(mesh, -94.2, -5.3).box(0, 0, 0, 5.4, 5.6, 9.8, 15, bankYellow).box(0, 5.6, 0, 6, 0.35, 10.4, 15, bankWhite);
  addWindow(mesh, 0, 1.4, 1.3, 2, 4.9, {});
};

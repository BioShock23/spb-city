import { gripLibrary, namedPoses } from './pose-library.js';
import { DEGREE } from '../places/scene-kit.js';
import { cross } from '../../shared/math/vec3.js';

const { L_: mirrorGripToLeft, mv: shiftGrip, tel: phoneGripAt } = gripLibrary;

/** хваты кистей, жесты и крепление предмета в руку */
export const handPoses = {
  ...gripLibrary,
  L: mirrorGripToLeft,
  EAR: phoneGripAt([-0.108, 1.605, 0.088], [0.4, 1.6, 0], [-0.45, -1, 0.45], -42),
  FACE: {
    g: [0, 1.675, 0.125],
    f: [0.55, 0.8, -0.1],
    n: [0.05, 0.1, -1],
    e: [-0.5, -1, 0.3],
  },
  HEAD: {
    g: [-0.095, 1.765, 0.035],
    f: [0.45, 0.72, -0.5],
    n: [0.85, -0.5, -0.1],
    e: [-1, 0.1, 0.35],
  },
  CHEEK: {
    g: [-0.088, 1.635, 0.055],
    f: [0.12, 0.95, -0.25],
    n: [1, -0.1, -0.25],
    e: [-0.55, -1, 0.35],
  },
  EARC: {
    g: [-0.1, 1.675, 0],
    f: [0.1, 0.75, -0.65],
    n: [1, 0, 0.05],
    e: [-1, -0.35, 0.3],
  },
  MOUTH: {
    g: [-0.055, 1.6, 0.15],
    f: [0.55, 0.8, 0.12],
    n: [0.65, -0.1, -0.7],
    e: [-0.7, -1, 0.2],
  },
  CHIN: {
    g: [-0.012, 1.575, 0.12],
    f: [0.5, 0.72, -0.2],
    n: [0.2, 0.35, -1],
    e: [-0.25, -1, 0.25],
  },
  SAL: {
    g: [-0.085, 1.735, 0.085],
    f: [0.8, 0.5, 0.05],
    n: [0.15, -0.55, -0.65],
    e: [-1, 0.1, 0.15],
  },
  VISOR: {
    g: [-0.045, 1.745, 0.125],
    f: [0.95, 0.1, 0.05],
    n: [0, -1, -0.15],
    e: [-1, -0.1, 0.2],
  },
  WAVE: {
    g: [-0.36, 1.7, 0.2],
    f: [-0.1, 1, 0.05],
    n: [0.15, 0.05, 1],
    e: [-0.7, -1, -0.2],
  },
  SHRUG: {
    g: [-0.33, 1.13, 0.24],
    f: [-0.62, 0.1, 0.78],
    n: [0.15, 1, 0.1],
    e: [-0.35, -1, -0.35],
  },
  GIVE: {
    g: [-0.1, 1.14, 0.46],
    f: [0.05, 0.1, 1],
    n: [0.25, 1, -0.1],
    e: [-0.45, -1, -0.2],
  },
  SHOW: {
    g: [-0.33, 1.3, 0.5],
    f: [-0.35, 0.1, 1],
    n: [0.75, 0.45, 0],
    e: [-0.5, -1, -0.1],
  },
  STOP: {
    g: [-0.14, 1.38, 0.52],
    f: [0, 1, 0.12],
    n: [0.05, -0.05, 1],
    e: [-0.6, -1, -0.1],
  },
  HEART: {
    g: [0.015, 1.32, 0.155],
    f: [0.92, 0.3, -0.12],
    n: [0.1, 0, -1],
    e: [-0.7, -1, 0.1],
  },
  HIP: {
    g: [-0.17, 1.005, 0.075],
    f: [0.55, -0.62, 0.45],
    n: [0.75, 0.1, -0.55],
    e: [-1, 0.05, -0.45],
  },
  BACK: {
    g: [-0.02, 0.985, -0.165],
    f: [0.85, -0.45, -0.1],
    n: [0.05, 0, 1],
    e: [-1, -0.1, -0.6],
  },
  BELLY: {
    g: [-0.03, 1.09, 0.165],
    f: [0.92, 0.05, -0.15],
    n: [0, -0.05, -1],
    e: [-0.8, -0.8, -0.1],
  },
  CLAPR: {
    g: [-0.012, 1.24, 0.3],
    f: [0.1, 0.75, 0.65],
    n: [1, 0.05, -0.05],
    e: [-0.7, -1, -0.2],
  },
  FIST: {
    g: [-0.36, 1.78, 0.1],
    f: [-0.05, 0.35, -0.9],
    n: [0.95, 0, -0.1],
    e: [-1, -0.3, 0.2],
  },
  UPR: {
    g: [-0.3, 2.02, 0.06],
    f: [-0.08, 1, 0.02],
    n: [0.25, 0, 1],
    e: [-1, -0.2, 0.1],
  },
  grip(isRight, position, axis, palmNormal, elbow, extra) {
    return {
      g: position,
      f: isRight ? cross(axis, palmNormal) : cross(palmNormal, axis),
      n: palmNormal,
      e: elbow || [isRight ? 0.6 : -0.6, -1, -0.3],
      ...extra,
    };
  },
  loc(man, point, isDirection) {
    const yaw = man.a * man.k * DEGREE;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const dx = point[0] - (isDirection ? 0 : man.x);
    const dy = point[1] - (isDirection ? 0 : man.y);
    const dz = point[2] - (isDirection ? 0 : man.z);
    const manScale = isDirection ? 1 : man.h;
    return [(dx * cos + dz * sin) / manScale, dy / manScale, (dz * cos - dx * sin) / manScale];
  },
  to(man, point, fingers, palmNormal, elbow, extra) {
    return {
      root: 1,
      g: handPoses.loc(man, point),
      f: fingers,
      n: palmNormal,
      e: elbow,
      ...extra,
    };
  },
  hold(man, isRight, point, axis, palmNormal, elbow, extra) {
    return handPoses.grip(isRight, handPoses.loc(man, point), handPoses.loc(man, axis, 1), palmNormal, elbow, {
      root: 1,
      ...extra,
    });
  },
  inH(scene, man, isLeft, placement, buildMesh) {
    return scene.mesh(
      {
        ...placement,
        bone: {
          i: man.k0 + (isLeft ? 13 : 14),
        },
        x: (isLeft ? 0.206 : -0.206) + (placement.x || 0),
        y: 0.815 + (placement.y || 0),
        z: 0.018 + (placement.z || 0),
      },
      buildMesh,
    );
  },
};

/** поза из базовой, хватов двух рук и правок */
export const composePose = (base, rightGrip, leftGrip, overrides) => {
  const pose = {
    ...(typeof base == 'string' ? namedPoses[base] : base),
  };
  delete pose.iR;
  delete pose.iL;
  if (typeof base == 'string' || base.iR || base.iL) {
    const basePose = typeof base == 'string' ? namedPoses[base] : base;
    if (!rightGrip && basePose.iR) {
      pose.iR = basePose.iR;
    }
    if (!leftGrip && basePose.iL) {
      pose.iL = basePose.iL;
    }
  }
  if (rightGrip) {
    pose.iR = rightGrip.a
      ? {
          ...rightGrip,
          a: undefined,
        }
      : rightGrip;
  }
  if (leftGrip) {
    pose.iL = leftGrip.a
      ? {
          ...leftGrip,
          a: undefined,
        }
      : leftGrip;
  }
  return overrides
    ? {
        ...pose,
        ...overrides,
      }
    : pose;
};

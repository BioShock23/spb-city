import { gripLibrary, namedPoses } from './pose-library.ts';
import { DEGREE } from '../places/scene-kit.ts';
import { cross } from '../../shared/math/vec3.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Grip, Pose, PoseName } from './pose-library.ts';
import type { PosedPerson } from './figure.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { DrawProp } from '../../shared/geometry/prop-shape.ts';
import type { MeshSpec, Stage } from '../places/scene-engine/stage.ts';

const { mirrorGrip: mirrorGripToLeft, shiftGrip, phoneGripAt } = gripLibrary;

/** хваты кистей, жесты и крепление предмета в руку */
export const handPoses = {
  ...gripLibrary,
  toLeftHand: mirrorGripToLeft,
  phoneAtEar: phoneGripAt([-0.108, 1.605, 0.088], [0.4, 1.6, 0], [-0.45, -1, 0.45], -42),
  handOnFace: {
    handPoint: [0, 1.675, 0.125],
    fingerDirection: [0.55, 0.8, -0.1],
    palmNormal: [0.05, 0.1, -1],
    elbowDirection: [-0.5, -1, 0.3],
  },
  handOnHead: {
    handPoint: [-0.095, 1.765, 0.035],
    fingerDirection: [0.45, 0.72, -0.5],
    palmNormal: [0.85, -0.5, -0.1],
    elbowDirection: [-1, 0.1, 0.35],
  },
  handOnCheek: {
    handPoint: [-0.088, 1.635, 0.055],
    fingerDirection: [0.12, 0.95, -0.25],
    palmNormal: [1, -0.1, -0.25],
    elbowDirection: [-0.55, -1, 0.35],
  },
  handOverEar: {
    handPoint: [-0.1, 1.675, 0],
    fingerDirection: [0.1, 0.75, -0.65],
    palmNormal: [1, 0, 0.05],
    elbowDirection: [-1, -0.35, 0.3],
  },
  handAtMouth: {
    handPoint: [-0.055, 1.6, 0.15],
    fingerDirection: [0.55, 0.8, 0.12],
    palmNormal: [0.65, -0.1, -0.7],
    elbowDirection: [-0.7, -1, 0.2],
  },
  handOnChin: {
    handPoint: [-0.012, 1.575, 0.12],
    fingerDirection: [0.5, 0.72, -0.2],
    palmNormal: [0.2, 0.35, -1],
    elbowDirection: [-0.25, -1, 0.25],
  },
  saluteHand: {
    handPoint: [-0.085, 1.735, 0.085],
    fingerDirection: [0.8, 0.5, 0.05],
    palmNormal: [0.15, -0.55, -0.65],
    elbowDirection: [-1, 0.1, 0.15],
  },
  shadeEyes: {
    handPoint: [-0.045, 1.745, 0.125],
    fingerDirection: [0.95, 0.1, 0.05],
    palmNormal: [0, -1, -0.15],
    elbowDirection: [-1, -0.1, 0.2],
  },
  waveHand: {
    handPoint: [-0.36, 1.7, 0.2],
    fingerDirection: [-0.1, 1, 0.05],
    palmNormal: [0.15, 0.05, 1],
    elbowDirection: [-0.7, -1, -0.2],
  },
  shrugHand: {
    handPoint: [-0.33, 1.13, 0.24],
    fingerDirection: [-0.62, 0.1, 0.78],
    palmNormal: [0.15, 1, 0.1],
    elbowDirection: [-0.35, -1, -0.35],
  },
  giveHand: {
    handPoint: [-0.1, 1.14, 0.46],
    fingerDirection: [0.05, 0.1, 1],
    palmNormal: [0.25, 1, -0.1],
    elbowDirection: [-0.45, -1, -0.2],
  },
  showHand: {
    handPoint: [-0.33, 1.3, 0.5],
    fingerDirection: [-0.35, 0.1, 1],
    palmNormal: [0.75, 0.45, 0],
    elbowDirection: [-0.5, -1, -0.1],
  },
  stopHand: {
    handPoint: [-0.14, 1.38, 0.52],
    fingerDirection: [0, 1, 0.12],
    palmNormal: [0.05, -0.05, 1],
    elbowDirection: [-0.6, -1, -0.1],
  },
  handOnHeart: {
    handPoint: [0.015, 1.32, 0.155],
    fingerDirection: [0.92, 0.3, -0.12],
    palmNormal: [0.1, 0, -1],
    elbowDirection: [-0.7, -1, 0.1],
  },
  handOnHip: {
    handPoint: [-0.17, 1.005, 0.075],
    fingerDirection: [0.55, -0.62, 0.45],
    palmNormal: [0.75, 0.1, -0.55],
    elbowDirection: [-1, 0.05, -0.45],
  },
  handBehindBack: {
    handPoint: [-0.02, 0.985, -0.165],
    fingerDirection: [0.85, -0.45, -0.1],
    palmNormal: [0.05, 0, 1],
    elbowDirection: [-1, -0.1, -0.6],
  },
  handOnBelly: {
    handPoint: [-0.03, 1.09, 0.165],
    fingerDirection: [0.92, 0.05, -0.15],
    palmNormal: [0, -0.05, -1],
    elbowDirection: [-0.8, -0.8, -0.1],
  },
  clapHand: {
    handPoint: [-0.012, 1.24, 0.3],
    fingerDirection: [0.1, 0.75, 0.65],
    palmNormal: [1, 0.05, -0.05],
    elbowDirection: [-0.7, -1, -0.2],
  },
  raisedFist: {
    handPoint: [-0.36, 1.78, 0.1],
    fingerDirection: [-0.05, 0.35, -0.9],
    palmNormal: [0.95, 0, -0.1],
    elbowDirection: [-1, -0.3, 0.2],
  },
  raisedHand: {
    handPoint: [-0.3, 2.02, 0.06],
    fingerDirection: [-0.08, 1, 0.02],
    palmNormal: [0.25, 0, 1],
    elbowDirection: [-1, -0.2, 0.1],
  },
  grip(isRight: Flag, position: number[], axis: number[], palmNormal: number[], elbow?: number[] | 0 | null, extra?: Partial<Grip>): Grip {
    return {
      handPoint: position,
      fingerDirection: isRight ? cross(axis, palmNormal) : cross(palmNormal, axis),
      palmNormal,
      elbowDirection: elbow || [isRight ? 0.6 : -0.6, -1, -0.3],
      ...extra,
    };
  },
  toManLocal(man: PosedPerson, point: number[], isDirection?: Flag): Vec3 {
    const yaw = man.a * man.yawSign * DEGREE;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const dx = point[0] - (isDirection ? 0 : man.x);
    const dy = point[1] - (isDirection ? 0 : man.y);
    const dz = point[2] - (isDirection ? 0 : man.z);
    const manScale = isDirection ? 1 : man.heightScale;
    return [(dx * cos + dz * sin) / manScale, dy / manScale, (dz * cos - dx * sin) / manScale];
  },
  to(man: PosedPerson, point: number[], fingers: number[], palmNormal: number[], elbow?: number[], extra?: Partial<Grip>): Grip {
    return {
      root: 1,
      handPoint: handPoses.toManLocal(man, point),
      fingerDirection: fingers,
      palmNormal,
      elbowDirection: elbow,
      ...extra,
    };
  },
  hold(
    man: PosedPerson,
    isRight: Flag,
    point: number[],
    axis: number[],
    palmNormal: number[],
    elbow?: number[] | null,
    extra?: Partial<Grip>,
  ): Grip {
    return handPoses.grip(isRight, handPoses.toManLocal(man, point), handPoses.toManLocal(man, axis, 1), palmNormal, elbow, {
      root: 1,
      ...extra,
    });
  },
  attachToHand(scene: Stage, man: PosedPerson, isLeft: Flag, placement: MeshSpec, buildMesh: DrawProp) {
    return scene.mesh(
      {
        ...placement,
        bone: {
          boneIndex: man.firstBone + (isLeft ? 13 : 14),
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
export const composePose = (base: PoseName | Pose, rightGrip?: Grip | 0 | null, leftGrip?: Grip | 0 | null, overrides?: Pose): Pose => {
  const pose: Pose = {
    ...(typeof base == 'string' ? namedPoses[base] : base),
  };
  delete pose.rightGrip;
  delete pose.leftGrip;
  if (typeof base == 'string' || base.rightGrip || base.leftGrip) {
    const basePose = typeof base == 'string' ? namedPoses[base] : base;
    if (!rightGrip && basePose.rightGrip) {
      pose.rightGrip = basePose.rightGrip;
    }
    if (!leftGrip && basePose.leftGrip) {
      pose.leftGrip = basePose.leftGrip;
    }
  }
  if (rightGrip) {
    pose.rightGrip = rightGrip.a
      ? {
          ...rightGrip,
          a: undefined,
        }
      : rightGrip;
  }
  if (leftGrip) {
    pose.leftGrip = leftGrip.a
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

import { vectorLength } from '../../shared/math/vector-length.ts';
import { cross } from '../../shared/math/vec3.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { Flag } from '../../shared/math/scalar.ts';

/** хват кисти: где ладонь, куда пальцы и куда смотрит ладонь; в метрах от стоп человека ростом 1,84 */
export interface Grip {
  handPoint: number[];
  fingerDirection: number[];
  palmNormal: number[];
  elbowDirection?: number[];
  /** точки отсчитаны от стоп, а не от груди */
  root?: Flag;
  /** точки отсчитаны от таза, а не от груди */
  hip?: Flag;
  /** насколько рука дотянута до хвата, от 0 до 1 */
  w?: number;
  /** углы руки, для которых хват задуман: другая рука его отменяет */
  a?: number[];
}

/** поза человека: углы в градусах, чего нет, берётся из нейтральной */
export interface Pose {
  tilt?: number;
  roll?: number;
  /** сдвиг тела по высоте */
  dy?: number;
  torso?: number[];
  head?: number[];
  leftArm?: number[];
  rightArm?: number[];
  leftElbow?: number;
  rightElbow?: number;
  leftLeg?: number[];
  rightLeg?: number[];
  leftKnee?: number;
  rightKnee?: number;
  leftFoot?: number;
  rightFoot?: number;
  pelvisYaw?: number;
  pelvisRoll?: number;
  pelvisShift?: number;
  /** ноги не ставятся на землю */
  free?: Flag;
  leftGrip?: Grip;
  rightGrip?: Grip;
}

type BodyAngles = 'torso' | 'head' | 'leftArm' | 'rightArm' | 'leftElbow' | 'rightElbow' | 'leftLeg' | 'rightLeg' | 'leftKnee' | 'rightKnee';

type NeutralPose = Required<Pick<Pose, BodyAngles | 'tilt' | 'roll' | 'dy'>>;

/** поза, где заданы все углы тела */
export type CompletePose = Pose & NeutralPose;

type StepAngles = 'leftFoot' | 'rightFoot' | 'pelvisYaw' | 'pelvisRoll' | 'pelvisShift';

/** поза шага: углы тела, стопы и таз заданы */
export type WalkPose = Pose & Required<Pick<Pose, BodyAngles | StepAngles>>;

export type PoseName =
  | 'stand'
  | 'relax'
  | 'belt'
  | 'pockets'
  | 'crossed'
  | 'phone'
  | 'stars'
  | 'stars2'
  | 'up'
  | 'reach'
  | 'wave'
  | 'point'
  | 'axe'
  | 'guard'
  | 'punch'
  | 'bag'
  | 'squat'
  | 'sit'
  | 'prone'
  | 'lie'
  | 'cuffed'
  | 'kneel'
  | 'hands';

const neutralPose: NeutralPose = {
  tilt: 0,
  roll: 0,
  dy: 0,
  torso: [0, 0, 0],
  head: [0, 0, 0],
  leftArm: [4, 6, 0],
  rightArm: [4, 6, 0],
  leftElbow: 12,
  rightElbow: 12,
  leftLeg: [0, 2],
  rightLeg: [0, 2],
  leftKnee: 2,
  rightKnee: 2,
};

/** именованные позы: стоит, расслаблен, за пояс и другие */
export const namedPoses: Record<PoseName, Pose> = {
  stand: {},
  relax: {
    leftArm: [0, 7, 0],
    rightArm: [0, 7, 0],
    leftElbow: 18,
    rightElbow: 14,
    leftLeg: [4, 5],
    rightLeg: [-3, 4],
    torso: [2, 0, 1],
  },
  belt: {
    leftArm: [14, 8, 0],
    rightArm: [14, 8, 0],
    leftElbow: 78,
    rightElbow: 78,
    leftLeg: [0, 7],
    rightLeg: [0, 7],
  },
  pockets: {
    leftArm: [-8, 12, 0],
    rightArm: [-8, 12, 0],
    leftElbow: 38,
    rightElbow: 38,
    torso: [4, 0, 0],
  },
  crossed: {
    leftArm: [34, -6, 0],
    rightArm: [38, -6, 0],
    leftElbow: 108,
    rightElbow: 104,
    torso: [-3, 0, 0],
  },
  phone: {
    leftArm: [8, 6, 0],
    rightArm: [34, 0, 0],
    rightElbow: 112,
    head: [24, 0, 0],
    torso: [5, 0, 0],
  },
  stars: {
    tilt: -9,
    torso: [-42, 0, 3],
    head: [-52, 10, 8],
    leftArm: [-62, 16, 0],
    rightArm: [-74, 10, 0],
    leftElbow: 6,
    rightElbow: 14,
    leftLeg: [34, 5],
    rightLeg: [30, 4],
    leftKnee: 56,
    rightKnee: 50,
  },
  stars2: {
    tilt: -4,
    torso: [62, 0, 10],
    head: [30, 0, 14],
    leftArm: [52, 4, 0],
    rightArm: [60, 8, 0],
    leftElbow: 8,
    rightElbow: 4,
    leftLeg: [18, 3],
    rightLeg: [10, 5],
    leftKnee: 34,
    rightKnee: 26,
  },
  up: {
    leftArm: [4, 6, 0],
    rightArm: [4, 6, 0],
    head: [-34, 0, 0],
    torso: [-8, 0, 0],
  },
  reach: {
    leftArm: [158, 16, 0],
    rightArm: [165, 14, 0],
    leftElbow: 14,
    rightElbow: 10,
    head: [-38, 0, 0],
    torso: [-8, 0, 0],
  },
  wave: {
    rightArm: [150, 24, 0],
    rightElbow: 30,
  },
  point: {
    rightArm: [86, 6, 0],
    rightElbow: 4,
  },
  axe: {
    rightArm: [64, 16, 0],
    rightElbow: 92,
    torso: [14, -8, 0],
    head: [6, 18, 0],
    leftLeg: [16, 3],
    rightLeg: [-12, 3],
    leftKnee: 16,
    rightKnee: 20,
  },
  guard: {
    leftArm: [46, 4, 0],
    rightArm: [52, 6, 0],
    leftElbow: 118,
    rightElbow: 122,
    torso: [14, 12, 0],
    leftLeg: [20, 8],
    rightLeg: [-16, 8],
    leftKnee: 18,
    rightKnee: 26,
  },
  punch: {
    leftArm: [40, 4, 0],
    rightArm: [92, -6, 0],
    leftElbow: 120,
    rightElbow: 4,
    torso: [18, -30, 0],
    leftLeg: [28, 6],
    rightLeg: [-24, 6],
    leftKnee: 28,
    rightKnee: 14,
  },
  bag: {
    torso: [34, 0, 0],
    leftArm: [40, 4, 0],
    rightArm: [40, 4, 0],
    leftElbow: 14,
    rightElbow: 14,
    leftKnee: 24,
    rightKnee: 24,
    leftLeg: [14, 5],
    rightLeg: [10, 5],
  },
  squat: {
    leftLeg: [100, 16],
    rightLeg: [100, 16],
    leftKnee: 138,
    rightKnee: 138,
    torso: [24, 0, 0],
    leftArm: [56, 6, 0],
    rightArm: [56, 6, 0],
    leftElbow: 40,
    rightElbow: 40,
  },
  sit: {
    leftLeg: [84, 5],
    rightLeg: [84, 5],
    leftKnee: 86,
    rightKnee: 86,
    torso: [4, 0, 0],
    leftArm: [26, 6, 0],
    rightArm: [26, 6, 0],
    leftElbow: 52,
    rightElbow: 52,
    free: 1,
    dy: -0.42,
  },
  prone: {
    tilt: 90,
    dy: 0.12,
    head: [-20, 50, 0],
    leftArm: [-30, 12, 0],
    rightArm: [-30, 12, 0],
    leftElbow: 70,
    rightElbow: 70,
    free: 1,
  },
  lie: {
    tilt: -90,
    dy: 0.12,
    leftArm: [0, 24, 0],
    rightArm: [0, 40, 0],
    free: 1,
  },
  cuffed: {
    torso: [52, 0, 0],
    head: [20, 0, 0],
    leftArm: [-52, 8, 0],
    rightArm: [-52, 8, 0],
    leftElbow: 40,
    rightElbow: 40,
    leftLeg: [8, 4],
    rightLeg: [-6, 4],
    leftKnee: 16,
    rightKnee: 14,
  },
  kneel: {
    leftLeg: [10, 4],
    rightLeg: [10, 4],
    leftKnee: 118,
    rightKnee: 118,
    leftArm: [60, 2, 0],
    rightArm: [60, 2, 0],
    leftElbow: 46,
    rightElbow: 46,
    torso: [22, 0, 0],
  },
  hands: {
    leftArm: [168, 22, 0],
    rightArm: [168, 22, 0],
    leftElbow: 16,
    rightElbow: 16,
  },
};

const mirrorGrip = (grip: Grip): Grip => ({
  ...grip,
  a: undefined,
  handPoint: [-grip.handPoint[0], grip.handPoint[1], grip.handPoint[2]],
  fingerDirection: [-grip.fingerDirection[0], grip.fingerDirection[1], grip.fingerDirection[2]],
  palmNormal: [-grip.palmNormal[0], grip.palmNormal[1], grip.palmNormal[2]],
  elbowDirection: grip.elbowDirection && [-grip.elbowDirection[0], grip.elbowDirection[1], grip.elbowDirection[2]],
});

const shiftGrip = (grip: Grip, dx = 0, dy = 0, dz = 0): Grip => ({
  ...grip,
  handPoint: [grip.handPoint[0] + dx, grip.handPoint[1] + dy, grip.handPoint[2] + dz],
});

const normalizePoseVector = (vector: number[]) => {
  const magnitude = vectorLength(...(vector as Vec3));
  return vector.map((component: number) => component / magnitude);
};

const makeFacingGrip = (position: number[], target: number[], elbow: number[], twist = 0): Grip => {
  const normal = normalizePoseVector(target.map((component, i) => component - position[i]));
  const sideAxis = normalizePoseVector(cross([0, 1, 0], normal));
  const upAxis = cross(normal, sideAxis);
  const angle = ((45 + twist) * Math.PI) / 180;
  return {
    handPoint: position,
    palmNormal: normal,
    fingerDirection: upAxis.map((component, i) => component * Math.cos(angle) - sideAxis[i] * Math.sin(angle)),
    elbowDirection: elbow,
  };
};

const eyePosition = [0, 1.44, 0.02];

const phoneReadGrip = makeFacingGrip([-0.055, 1.25, 0.315], eyePosition, [-0.55, -1, -0.25]);

const phoneTwoHandGrip = makeFacingGrip([-0.03, 1.27, 0.3], eyePosition, [-0.6, -1, -0.2]);

const phoneThumbGrip = {
  handPoint: [0.025, 1.222, 0.272],
  fingerDirection: [-0.85, 0.45, 0.25],
  palmNormal: [-0.1, 0.55, -0.8],
  elbowDirection: [0.6, -1, -0.2],
};

const cameraGrip = makeFacingGrip([-0.02, 1.6, 0.4], [0, 1.66, 0], [-0.7, -1, 0.1]);

const cameraLeftGrip = {
  handPoint: [0.055, 1.555, 0.385],
  fingerDirection: [-0.8, 0.55, 0.05],
  palmNormal: [-0.15, 0.15, -1],
  elbowDirection: [0.7, -1, 0.1],
};

const pocketOuterGrip = {
  handPoint: [-0.138, 0.862, 0.03],
  fingerDirection: [0.32, -0.92, 0.02],
  palmNormal: [1, 0.3, 0.1],
  elbowDirection: [-0.75, -0.35, -1],
};

const jacketPocketGrip = {
  handPoint: [-0.08, 0.995, 0.048],
  fingerDirection: [0.75, -0.55, -0.08],
  palmNormal: [0.08, 0.05, -1],
  elbowDirection: [-0.75, -0.45, -1],
};

const strapHoldGrip = {
  handPoint: [-0.128, 1.285, 0.178],
  fingerDirection: [0.8, 0.6, -0.02],
  palmNormal: [0.1, -0.08, -1],
  elbowDirection: [-0.35, -1, -0.05],
};

const pramBarGrip = {
  root: 1,
  handPoint: [-0.15, 1.005, 0.382],
  fingerDirection: [0.1, -0.34, 1],
  palmNormal: [0, -1, -0.34],
  elbowDirection: [-0.7, -1, -0.5],
};

const umbrellaGrip = {
  handPoint: [-0.15, 1.185, 0.235],
  fingerDirection: [0.42, -0.18, 0.9],
  palmNormal: [0.9, 0.1, -0.42],
  elbowDirection: [-0.5, -1, -0.5],
};

const lapGrip = {
  root: 1,
  handPoint: [-0.135, 0.655, 0.335],
  fingerDirection: [0.22, -0.16, 1],
  palmNormal: [0, -1, -0.16],
  elbowDirection: [-0.8, -0.4, -0.6],
};

const kneeGrip = {
  root: 1,
  handPoint: [-0.045, 0.64, 0.47],
  fingerDirection: [0.62, -0.45, 0.66],
  palmNormal: [0.35, -0.6, -0.7],
  elbowDirection: [-1, -0.35, -0.2],
};

const crossedRightGrip = {
  handPoint: [0.105, 1.225, 0.19],
  fingerDirection: [0.92, 0.2, -0.34],
  palmNormal: [-0.3, -0.05, -0.95],
  elbowDirection: [-0.75, -1, 0.3],
};

const crossedLeftGrip = {
  handPoint: [-0.115, 1.265, 0.165],
  fingerDirection: [-0.9, 0.05, -0.42],
  palmNormal: [0.4, 0.1, -0.9],
  elbowDirection: [0.75, -1, 0.28],
};

const makeHandleGrip = (x: number, y: number): Grip => ({
  root: 1,
  handPoint: [x, y, 0.03],
  fingerDirection: [-0.12, -1, 0.1],
  palmNormal: [-1, 0.12, 0],
  elbowDirection: [-0.3, -0.3, -1],
});

export const gripLibrary = {
  mirrorGrip,
  shiftGrip,
  phoneGripAt: makeFacingGrip,
  eyePoint: eyePosition,
  phoneReadGrip,
  phoneTwoHandGrip,
  phoneThumbGrip,
  cameraGripRight: cameraGrip,
  cameraGripLeft: cameraLeftGrip,
  pocketGrip: pocketOuterGrip,
  jacketPocketGrip,
  strapGrip: strapHoldGrip,
  pramBarGrip,
  umbrellaGrip,
  lapGrip,
  kneeGrip,
  crossedArmRight: crossedRightGrip,
  crossedArmLeft: crossedLeftGrip,
  makeHandleGrip,
};

{
  const attachGrips = (poseName: PoseName, rightGrip: Grip, leftGrip?: Grip) => {
    const pose = namedPoses[poseName];
    const sittingFlags =
      poseName == 'sit'
        ? {
            root: 0,
            hip: 1,
          }
        : {};
    if (rightGrip) {
      pose.rightArm = [...pose.rightArm!];
      pose.rightGrip = {
        ...rightGrip,
        ...sittingFlags,
        a: pose.rightArm,
      };
    }
    if (leftGrip) {
      pose.leftArm = [...pose.leftArm!];
      pose.leftGrip = {
        ...leftGrip,
        ...sittingFlags,
        a: pose.leftArm,
      };
    }
  };
  attachGrips('phone', phoneReadGrip);
  attachGrips('pockets', jacketPocketGrip, mirrorGrip(jacketPocketGrip));
  attachGrips('crossed', crossedRightGrip, crossedLeftGrip);
  const sittingGrip = shiftGrip(lapGrip, 0, 0.4, 0);
  attachGrips('sit', sittingGrip, mirrorGrip(sittingGrip));
  const beltGrip = {
    handPoint: [-0.165, 1.03, 0.12],
    fingerDirection: [0.72, -0.62, 0.12],
    palmNormal: [0.35, 0.25, -0.9],
    elbowDirection: [-0.9, -0.5, -0.35],
  };
  attachGrips('belt', beltGrip, mirrorGrip(beltGrip));
}

const extraPoseKeys = ['leftFoot', 'rightFoot', 'pelvisYaw', 'pelvisRoll', 'pelvisShift'] as const;

export const completePose = (pose: Pose): CompletePose => {
  const completed = {} as CompletePose;
  for (const key in neutralPose) {
    (completed as unknown as Record<string, unknown>)[key] = pose[key as keyof NeutralPose] ?? neutralPose[key as keyof NeutralPose];
  }
  for (const key of extraPoseKeys) {
    if (pose[key]) {
      completed[key] = pose[key];
    }
  }
  completed.free = pose.free;
  for (const side of ['left', 'right'] as const) {
    const grip = pose[(side + 'Grip') as 'leftGrip'];
    if (grip && (!grip.a || grip.a === pose[(side + 'Arm') as 'leftArm'])) {
      completed[(side + 'Grip') as 'leftGrip'] = grip;
    }
  }
  return completed;
};

/** плавная смесь двух поз вместе с хватами */
export const blendPoses = (fromPose: Pose, toPose: Pose, t: number): CompletePose => {
  fromPose = completePose(fromPose);
  toPose = completePose(toPose);
  const blended = {
    free: t < 0.5 ? fromPose.free : toPose.free,
  } as CompletePose;
  for (const key in neutralPose) {
    (blended as unknown as Record<string, unknown>)[key] = Array.isArray(neutralPose[key as keyof NeutralPose])
      ? neutralPose[key as 'torso'].map((component, i) => lerp(fromPose[key as 'torso']![i] ?? 0, toPose[key as 'torso']![i] ?? 0, t))
      : lerp(fromPose[key as 'tilt']!, toPose[key as 'tilt']!, t);
  }
  for (const key of extraPoseKeys) {
    if (fromPose[key] || toPose[key]) {
      blended[key] = lerp(fromPose[key] || 0, toPose[key] || 0, t);
    }
  }
  for (const gripKey of ['leftGrip', 'rightGrip'] as const) {
    const fromGrip = fromPose[gripKey];
    const toGrip = toPose[gripKey];
    if (!fromGrip && !toGrip) {
      continue;
    }
    const armKey = gripKey == 'leftGrip' ? 'leftArm' : 'rightArm';
    const fromWeight = fromGrip ? (fromGrip.w ?? 1) * (1 - t) : 0;
    const toWeight = toGrip ? (toGrip.w ?? 1) * t : 0;
    const totalWeight = fromWeight + toWeight;
    if (totalWeight < 0.01) {
      continue;
    }
    const gripT = toWeight / totalWeight;
    const grip: Grip =
      fromGrip && toGrip && !fromGrip.root == !toGrip.root && !fromGrip.hip == !toGrip.hip
        ? {
            handPoint: fromGrip.handPoint.map((component, i) => lerp(component, toGrip.handPoint[i], gripT)),
            fingerDirection: fromGrip.fingerDirection.map((component, i) => lerp(component, toGrip.fingerDirection[i], gripT)),
            palmNormal: fromGrip.palmNormal.map((component, i) => lerp(component, toGrip.palmNormal[i], gripT)),
            elbowDirection: (fromGrip.elbowDirection || [gripKey == 'leftGrip' ? 0.35 : -0.35, -1, -0.35]).map((component, i) =>
              lerp(component, (toGrip.elbowDirection || [gripKey == 'leftGrip' ? 0.35 : -0.35, -1, -0.35])[i], gripT),
            ),
            root: fromGrip.root,
            hip: fromGrip.hip,
          }
        : {
            ...(fromWeight > toWeight ? fromGrip : toGrip)!,
          };
    grip.w = totalWeight;
    grip.a = blended[armKey];
    blended[gripKey] = grip;
  }
  return blended;
};

const sampleCycle = (keys: number[], phase: number) => {
  phase = (((phase % 1) + 1) % 1) * 10;
  const index = phase | 0;
  const t = phase - index;
  const p0 = keys[(index + 9) % 10];
  const p1 = keys[index];
  const p2 = keys[(index + 1) % 10];
  const p3 = keys[(index + 2) % 10];
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
};

const walkHipCycle = [27, 25, 16, 6, -4, -13, -9, 8, 24, 29];

const walkKneeCycle = [4, 15, 14, 7, 5, 10, 36, 60, 50, 18];

const walkFootCycle = [18, 3, 0, 0, -2, -14, -42, -30, -4, 12];

/** поза ходьбы по фазе шага */
export const makeWalkPose = (phase: number, stride = 1, basePose?: Pose | 0 | '' | null): WalkPose => {
  const sinPhase = Math.sin(phase * 6.2832);
  const cosPhase = Math.cos(phase * 6.2832);
  const base = basePose ? completePose(basePose) : null;
  const legPhase = phase - 0.25;
  const amount = Math.min(stride, 1.2);
  const getHip = (phaseAt: number) => [sampleCycle(walkHipCycle, phaseAt) * stride, 1.5];
  const getKnee = (phaseAt: number) => 4 + sampleCycle(walkKneeCycle, phaseAt) * amount;
  const getFoot = (phaseAt: number) => sampleCycle(walkFootCycle, phaseAt) * amount;
  return {
    ...(base || {}),
    leftLeg: getHip(legPhase),
    rightLeg: getHip(legPhase + 0.5),
    leftKnee: getKnee(legPhase),
    rightKnee: getKnee(legPhase + 0.5),
    leftFoot: getFoot(legPhase),
    rightFoot: getFoot(legPhase + 0.5),
    pelvisYaw: -5 * sinPhase * amount,
    pelvisRoll: 2.5 * cosPhase * amount,
    pelvisShift: -0.012 * cosPhase * amount,
    torso: base
      ? [base.torso[0], base.torso[1] + 3 * sinPhase * amount, base.torso[2]]
      : [4, 7 * sinPhase * amount, -1 * cosPhase * amount],
    head: base ? base.head : [0, -2 * sinPhase * amount, 0],
    leftArm: base ? base.leftArm : [-24 * sinPhase * stride, 6, 0],
    rightArm: base ? base.rightArm : [24 * sinPhase * stride, 6, 0],
    leftElbow: base ? base.leftElbow : 16 + 10 * stride + 8 * Math.max(0, -sinPhase) * amount,
    rightElbow: base ? base.rightElbow : 16 + 10 * stride + 8 * Math.max(0, sinPhase) * amount,
  };
};

export const walkCycleLength = 1.5;

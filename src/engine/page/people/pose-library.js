import { vectorLength } from '../../shared/math/vector-length.js';
import { cross } from '../../shared/math/vec3.js';
import { lerp } from '../../shared/math/scalar.js';

const neutralPose = {
  tilt: 0,
  roll: 0,
  dy: 0,
  tor: [0, 0, 0],
  head: [0, 0, 0],
  aL: [4, 6, 0],
  aR: [4, 6, 0],
  eL: 12,
  eR: 12,
  lL: [0, 2],
  lR: [0, 2],
  kL: 2,
  kR: 2,
};

/** именованные позы: стоит, расслаблен, за пояс и другие */
export const namedPoses = {
  stand: {},
  relax: {
    aL: [0, 7, 0],
    aR: [0, 7, 0],
    eL: 18,
    eR: 14,
    lL: [4, 5],
    lR: [-3, 4],
    tor: [2, 0, 1],
  },
  belt: {
    aL: [14, 8, 0],
    aR: [14, 8, 0],
    eL: 78,
    eR: 78,
    lL: [0, 7],
    lR: [0, 7],
  },
  pockets: {
    aL: [-8, 12, 0],
    aR: [-8, 12, 0],
    eL: 38,
    eR: 38,
    tor: [4, 0, 0],
  },
  crossed: {
    aL: [34, -6, 0],
    aR: [38, -6, 0],
    eL: 108,
    eR: 104,
    tor: [-3, 0, 0],
  },
  phone: {
    aL: [8, 6, 0],
    aR: [34, 0, 0],
    eR: 112,
    head: [24, 0, 0],
    tor: [5, 0, 0],
  },
  stars: {
    tilt: -9,
    tor: [-42, 0, 3],
    head: [-52, 10, 8],
    aL: [-62, 16, 0],
    aR: [-74, 10, 0],
    eL: 6,
    eR: 14,
    lL: [34, 5],
    lR: [30, 4],
    kL: 56,
    kR: 50,
  },
  stars2: {
    tilt: -4,
    tor: [62, 0, 10],
    head: [30, 0, 14],
    aL: [52, 4, 0],
    aR: [60, 8, 0],
    eL: 8,
    eR: 4,
    lL: [18, 3],
    lR: [10, 5],
    kL: 34,
    kR: 26,
  },
  up: {
    aL: [4, 6, 0],
    aR: [4, 6, 0],
    head: [-34, 0, 0],
    tor: [-8, 0, 0],
  },
  reach: {
    aL: [158, 16, 0],
    aR: [165, 14, 0],
    eL: 14,
    eR: 10,
    head: [-38, 0, 0],
    tor: [-8, 0, 0],
  },
  wave: {
    aR: [150, 24, 0],
    eR: 30,
  },
  point: {
    aR: [86, 6, 0],
    eR: 4,
  },
  axe: {
    aR: [64, 16, 0],
    eR: 92,
    tor: [14, -8, 0],
    head: [6, 18, 0],
    lL: [16, 3],
    lR: [-12, 3],
    kL: 16,
    kR: 20,
  },
  guard: {
    aL: [46, 4, 0],
    aR: [52, 6, 0],
    eL: 118,
    eR: 122,
    tor: [14, 12, 0],
    lL: [20, 8],
    lR: [-16, 8],
    kL: 18,
    kR: 26,
  },
  punch: {
    aL: [40, 4, 0],
    aR: [92, -6, 0],
    eL: 120,
    eR: 4,
    tor: [18, -30, 0],
    lL: [28, 6],
    lR: [-24, 6],
    kL: 28,
    kR: 14,
  },
  bag: {
    tor: [34, 0, 0],
    aL: [40, 4, 0],
    aR: [40, 4, 0],
    eL: 14,
    eR: 14,
    kL: 24,
    kR: 24,
    lL: [14, 5],
    lR: [10, 5],
  },
  squat: {
    lL: [100, 16],
    lR: [100, 16],
    kL: 138,
    kR: 138,
    tor: [24, 0, 0],
    aL: [56, 6, 0],
    aR: [56, 6, 0],
    eL: 40,
    eR: 40,
  },
  sit: {
    lL: [84, 5],
    lR: [84, 5],
    kL: 86,
    kR: 86,
    tor: [4, 0, 0],
    aL: [26, 6, 0],
    aR: [26, 6, 0],
    eL: 52,
    eR: 52,
    free: 1,
    dy: -0.42,
  },
  prone: {
    tilt: 90,
    dy: 0.12,
    head: [-20, 50, 0],
    aL: [-30, 12, 0],
    aR: [-30, 12, 0],
    eL: 70,
    eR: 70,
    free: 1,
  },
  lie: {
    tilt: -90,
    dy: 0.12,
    aL: [0, 24, 0],
    aR: [0, 40, 0],
    free: 1,
  },
  cuffed: {
    tor: [52, 0, 0],
    head: [20, 0, 0],
    aL: [-52, 8, 0],
    aR: [-52, 8, 0],
    eL: 40,
    eR: 40,
    lL: [8, 4],
    lR: [-6, 4],
    kL: 16,
    kR: 14,
  },
  kneel: {
    lL: [10, 4],
    lR: [10, 4],
    kL: 118,
    kR: 118,
    aL: [60, 2, 0],
    aR: [60, 2, 0],
    eL: 46,
    eR: 46,
    tor: [22, 0, 0],
  },
  hands: {
    aL: [168, 22, 0],
    aR: [168, 22, 0],
    eL: 16,
    eR: 16,
  },
};

const mirrorGrip = (grip) => ({
  ...grip,
  a: undefined,
  g: [-grip.g[0], grip.g[1], grip.g[2]],
  f: [-grip.f[0], grip.f[1], grip.f[2]],
  n: [-grip.n[0], grip.n[1], grip.n[2]],
  e: grip.e && [-grip.e[0], grip.e[1], grip.e[2]],
});

const shiftGrip = (grip, dx = 0, dy = 0, dz = 0) => ({
  ...grip,
  g: [grip.g[0] + dx, grip.g[1] + dy, grip.g[2] + dz],
});

const normalizePoseVector = (vector) => {
  const magnitude = vectorLength(...vector);
  return vector.map((component) => component / magnitude);
};

const makeFacingGrip = (position, target, elbow, twist = 0) => {
  const normal = normalizePoseVector(target.map((component, i) => component - position[i]));
  const sideAxis = normalizePoseVector(cross([0, 1, 0], normal));
  const upAxis = cross(normal, sideAxis);
  const angle = ((45 + twist) * Math.PI) / 180;
  return {
    g: position,
    n: normal,
    f: upAxis.map((component, i) => component * Math.cos(angle) - sideAxis[i] * Math.sin(angle)),
    e: elbow,
  };
};

const eyePosition = [0, 1.44, 0.02];

const phoneReadGrip = makeFacingGrip([-0.055, 1.25, 0.315], eyePosition, [-0.55, -1, -0.25]);

const phoneTwoHandGrip = makeFacingGrip([-0.03, 1.27, 0.3], eyePosition, [-0.6, -1, -0.2]);

const phoneThumbGrip = {
  g: [0.025, 1.222, 0.272],
  f: [-0.85, 0.45, 0.25],
  n: [-0.1, 0.55, -0.8],
  e: [0.6, -1, -0.2],
};

const cameraGrip = makeFacingGrip([-0.02, 1.6, 0.4], [0, 1.66, 0], [-0.7, -1, 0.1]);

const cameraLeftGrip = {
  g: [0.055, 1.555, 0.385],
  f: [-0.8, 0.55, 0.05],
  n: [-0.15, 0.15, -1],
  e: [0.7, -1, 0.1],
};

const pocketOuterGrip = {
  g: [-0.138, 0.862, 0.03],
  f: [0.32, -0.92, 0.02],
  n: [1, 0.3, 0.1],
  e: [-0.75, -0.35, -1],
};

const jacketPocketGrip = {
  g: [-0.08, 0.995, 0.048],
  f: [0.75, -0.55, -0.08],
  n: [0.08, 0.05, -1],
  e: [-0.75, -0.45, -1],
};

const strapHoldGrip = {
  g: [-0.128, 1.285, 0.178],
  f: [0.8, 0.6, -0.02],
  n: [0.1, -0.08, -1],
  e: [-0.35, -1, -0.05],
};

const pramBarGrip = {
  root: 1,
  g: [-0.15, 1.005, 0.382],
  f: [0.1, -0.34, 1],
  n: [0, -1, -0.34],
  e: [-0.7, -1, -0.5],
};

const umbrellaGrip = {
  g: [-0.15, 1.185, 0.235],
  f: [0.42, -0.18, 0.9],
  n: [0.9, 0.1, -0.42],
  e: [-0.5, -1, -0.5],
};

const lapGrip = {
  root: 1,
  g: [-0.135, 0.655, 0.335],
  f: [0.22, -0.16, 1],
  n: [0, -1, -0.16],
  e: [-0.8, -0.4, -0.6],
};

const kneeGrip = {
  root: 1,
  g: [-0.045, 0.64, 0.47],
  f: [0.62, -0.45, 0.66],
  n: [0.35, -0.6, -0.7],
  e: [-1, -0.35, -0.2],
};

const crossedRightGrip = {
  g: [0.105, 1.225, 0.19],
  f: [0.92, 0.2, -0.34],
  n: [-0.3, -0.05, -0.95],
  e: [-0.75, -1, 0.3],
};

const crossedLeftGrip = {
  g: [-0.115, 1.265, 0.165],
  f: [-0.9, 0.05, -0.42],
  n: [0.4, 0.1, -0.9],
  e: [0.75, -1, 0.28],
};

const makeHandleGrip = (x, y) => ({
  root: 1,
  g: [x, y, 0.03],
  f: [-0.12, -1, 0.1],
  n: [-1, 0.12, 0],
  e: [-0.3, -0.3, -1],
});

export const gripLibrary = {
  L_: mirrorGrip,
  mv: shiftGrip,
  tel: makeFacingGrip,
  EYE: eyePosition,
  PHR: phoneReadGrip,
  PHT: phoneTwoHandGrip,
  THL: phoneThumbGrip,
  CAM: cameraGrip,
  CAML: cameraLeftGrip,
  POK: pocketOuterGrip,
  PKJ: jacketPocketGrip,
  STP: strapHoldGrip,
  PRB: pramBarGrip,
  UMB: umbrellaGrip,
  LAP: lapGrip,
  KNE: kneeGrip,
  CRR: crossedRightGrip,
  CRL: crossedLeftGrip,
  HLD: makeHandleGrip,
};

{
  const attachGrips = (poseName, rightGrip, leftGrip) => {
    const pose = namedPoses[poseName];
    const sittingFlags =
      poseName == 'sit'
        ? {
            root: 0,
            hip: 1,
          }
        : {};
    if (rightGrip) {
      pose.aR = [...pose.aR];
      pose.iR = {
        ...rightGrip,
        ...sittingFlags,
        a: pose.aR,
      };
    }
    if (leftGrip) {
      pose.aL = [...pose.aL];
      pose.iL = {
        ...leftGrip,
        ...sittingFlags,
        a: pose.aL,
      };
    }
  };
  attachGrips('phone', phoneReadGrip);
  attachGrips('pockets', jacketPocketGrip, mirrorGrip(jacketPocketGrip));
  attachGrips('crossed', crossedRightGrip, crossedLeftGrip);
  const sittingGrip = shiftGrip(lapGrip, 0, 0.4, 0);
  attachGrips('sit', sittingGrip, mirrorGrip(sittingGrip));
  const beltGrip = {
    g: [-0.165, 1.03, 0.12],
    f: [0.72, -0.62, 0.12],
    n: [0.35, 0.25, -0.9],
    e: [-0.9, -0.5, -0.35],
  };
  attachGrips('belt', beltGrip, mirrorGrip(beltGrip));
}

const extraPoseKeys = ['fL', 'fR', 'py', 'pr', 'px'];

export const completePose = (pose) => {
  const completed = {};
  for (const key in neutralPose) {
    completed[key] = pose[key] ?? neutralPose[key];
  }
  for (const key of extraPoseKeys) {
    if (pose[key]) {
      completed[key] = pose[key];
    }
  }
  completed.free = pose.free;
  for (const side of ['L', 'R']) {
    const grip = pose['i' + side];
    if (grip && (!grip.a || grip.a === pose['a' + side])) {
      completed['i' + side] = grip;
    }
  }
  return completed;
};

/** плавная смесь двух поз вместе с хватами */
export const blendPoses = (fromPose, toPose, t) => {
  fromPose = completePose(fromPose);
  toPose = completePose(toPose);
  const blended = {
    free: t < 0.5 ? fromPose.free : toPose.free,
  };
  for (const key in neutralPose) {
    blended[key] = Array.isArray(neutralPose[key])
      ? neutralPose[key].map((component, i) => lerp(fromPose[key][i] ?? 0, toPose[key][i] ?? 0, t))
      : lerp(fromPose[key], toPose[key], t);
  }
  for (const key of extraPoseKeys) {
    if (fromPose[key] || toPose[key]) {
      blended[key] = lerp(fromPose[key] || 0, toPose[key] || 0, t);
    }
  }
  for (const gripKey of ['iL', 'iR']) {
    const fromGrip = fromPose[gripKey];
    const toGrip = toPose[gripKey];
    if (!fromGrip && !toGrip) {
      continue;
    }
    const armKey = 'a' + gripKey[1];
    const fromWeight = fromGrip ? (fromGrip.w ?? 1) * (1 - t) : 0;
    const toWeight = toGrip ? (toGrip.w ?? 1) * t : 0;
    const totalWeight = fromWeight + toWeight;
    if (totalWeight < 0.01) {
      continue;
    }
    const gripT = toWeight / totalWeight;
    const grip =
      fromGrip && toGrip && !fromGrip.root == !toGrip.root && !fromGrip.hip == !toGrip.hip
        ? {
            g: fromGrip.g.map((component, i) => lerp(component, toGrip.g[i], gripT)),
            f: fromGrip.f.map((component, i) => lerp(component, toGrip.f[i], gripT)),
            n: fromGrip.n.map((component, i) => lerp(component, toGrip.n[i], gripT)),
            e: (fromGrip.e || [gripKey == 'iL' ? 0.35 : -0.35, -1, -0.35]).map((component, i) =>
              lerp(component, (toGrip.e || [gripKey == 'iL' ? 0.35 : -0.35, -1, -0.35])[i], gripT),
            ),
            root: fromGrip.root,
            hip: fromGrip.hip,
          }
        : {
            ...(fromWeight > toWeight ? fromGrip : toGrip),
          };
    grip.w = totalWeight;
    grip.a = blended[armKey];
    blended[gripKey] = grip;
  }
  return blended;
};

const sampleCycle = (keys, phase) => {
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
export const makeWalkPose = (phase, stride = 1, basePose) => {
  const sinPhase = Math.sin(phase * 6.2832);
  const cosPhase = Math.cos(phase * 6.2832);
  const base = basePose ? completePose(basePose) : null;
  const legPhase = phase - 0.25;
  const amount = Math.min(stride, 1.2);
  const getHip = (phaseAt) => [sampleCycle(walkHipCycle, phaseAt) * stride, 1.5];
  const getKnee = (phaseAt) => 4 + sampleCycle(walkKneeCycle, phaseAt) * amount;
  const getFoot = (phaseAt) => sampleCycle(walkFootCycle, phaseAt) * amount;
  return {
    ...(base || {}),
    lL: getHip(legPhase),
    lR: getHip(legPhase + 0.5),
    kL: getKnee(legPhase),
    kR: getKnee(legPhase + 0.5),
    fL: getFoot(legPhase),
    fR: getFoot(legPhase + 0.5),
    py: -5 * sinPhase * amount,
    pr: 2.5 * cosPhase * amount,
    px: -0.012 * cosPhase * amount,
    tor: base ? [base.tor[0], base.tor[1] + 3 * sinPhase * amount, base.tor[2]] : [4, 7 * sinPhase * amount, -1 * cosPhase * amount],
    head: base ? base.head : [0, -2 * sinPhase * amount, 0],
    aL: base ? base.aL : [-24 * sinPhase * stride, 6, 0],
    aR: base ? base.aR : [24 * sinPhase * stride, 6, 0],
    eL: base ? base.eL : 16 + 10 * stride + 8 * Math.max(0, -sinPhase) * amount,
    eR: base ? base.eR : 16 + 10 * stride + 8 * Math.max(0, sinPhase) * amount,
  };
};

export const walkCycleLength = 1.5;

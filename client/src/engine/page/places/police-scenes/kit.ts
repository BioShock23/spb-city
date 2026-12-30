import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { createThoughtSign, mirrorHandPose, setBoneToHand, shiftHandPose } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp, wrapDegrees } from '../../../shared/math/scalar.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { MeshSpec, Stage } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { PoseName } from '../../people/pose-library.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

const RADIANS_PER_DEGREE = Math.PI / 180;

const POLICE_JACKET_COLOR = '#1b2743';

const POLICE_PANTS_COLOR = '#141a2b';

export const headingDegrees = (dx: number, dz: number) => Math.atan2(-dx, dz) / RADIANS_PER_DEGREE;

export const hiddenPlacement = {
  scale: 0.0001,
  y: -3,
};

export const posedWith = (base: PoseName | Pose, overrides: Pose): Pose => ({
  ...(typeof base == 'string' ? namedPoses[base] : base),
  ...overrides,
});

const resolvePose = (pose: PoseName | Pose) => (typeof pose == 'string' ? namedPoses[pose] : pose);

export const runPose = (phase: number) => {
  const sine = Math.sin(phase * 6.2832);
  const cosine = Math.cos(phase * 6.2832);
  return {
    leftLeg: [46 * sine + 10, 2],
    rightLeg: [-46 * sine + 10, 2],
    leftKnee: 18 + 68 * Math.max(0, cosine),
    rightKnee: 18 + 68 * Math.max(0, -cosine),
    torso: [17, 9 * sine, 0],
    head: [-8, 0, 0],
    leftArm: [-52 * sine, 9, 0],
    rightArm: [52 * sine, 9, 0],
    leftElbow: 92,
    rightElbow: 92,
  };
};

const stopHandTarget = shiftHandPose(handPoses.stopHand, -0.1, 0.04, -0.16);

const restrainHandTarget = {
  handPoint: [-0.21, 1.27, 0.52],
  fingerDirection: [0.25, 0.1, 1],
  palmNormal: [1, -0.2, -0.25],
  elbowDirection: [-0.6, -1, -0.1],
};

const escortHandTarget = {
  handPoint: [-0.13, 1.1, 0.44],
  fingerDirection: [0.2, -0.25, 1],
  palmNormal: [0.35, -1, -0.2],
  elbowDirection: [-0.6, -1, -0.3],
};

export const phoneScrollPose = {
  torso: [6, 0, 0],
  head: [26, 0, 0],
  leftArm: [6, 7, 0],
  rightGrip: handPoses.phoneReadGrip,
  leftElbow: 14,
  leftLeg: [3, 5],
  rightLeg: [-3, 5],
};

export const photographPose = {
  torso: [24, 0, 0],
  head: [22, 0, 0],
  rightGrip: handPoses.cameraGripRight,
  leftGrip: handPoses.cameraGripLeft,
  leftKnee: 14,
  rightKnee: 14,
  leftLeg: [14, 5],
  rightLeg: [2, 5],
};

export const squatDigPose = (time: number) =>
  posedWith('squat', {
    leftArm: [52 + 14 * Math.sin(time * 9), 2, 0],
    rightArm: [52 - 14 * Math.sin(time * 9), 2, 0],
    leftElbow: 22,
    rightElbow: 22,
    torso: [36, 0, 0],
    head: [14, 0, 0],
  });

export const squatLookAroundPose = (time: number) =>
  posedWith('squat', {
    head: [-14, 62 * Math.sin(time * 2.6), 0],
    torso: [16, 14 * Math.sin(time * 2.6), 0],
  });

export const handsUpStopPose = {
  torso: [-14, 0, 0],
  head: [-10, 0, 0],
  rightGrip: stopHandTarget,
  leftGrip: mirrorHandPose(stopHandTarget),
  leftLeg: [-6, 9],
  rightLeg: [12, 9],
  rightKnee: 16,
};

export const grabPose = {
  torso: [16, 0, 0],
  rightGrip: restrainHandTarget,
  leftGrip: mirrorHandPose(restrainHandTarget),
  leftLeg: [22, 8],
  rightLeg: [-16, 8],
  leftKnee: 20,
  rightKnee: 14,
};

export const escortPose = {
  torso: [8, 0, 0],
  rightGrip: escortHandTarget,
  leftGrip: mirrorHandPose(escortHandTarget),
};

export const sipCoffeePose = (time: number) =>
  blendPoses(
    posedWith('relax', {
      rightGrip: handPoses.holdCup,
    }),
    posedWith('relax', {
      rightGrip: handPoses.sipCup,
      head: [-6, 0, 0],
    }),
    smoothStepPose(Math.sin(time * 0.7), 0.3, 0.8),
  );

export const yawnStretchPose = (time: number) => {
  const stretch = smoothStepPose(Math.sin(time * 0.45), 0.55, 0.85);
  return blendPoses(
    namedPoses.belt,
    {
      leftArm: [158, 34, 0],
      rightGrip: shiftHandPose(handPoses.handAtMouth, 0.02, 0, 0.01),
      leftElbow: 50,
      torso: [-12, 0, 0],
      head: [-20, 0, 0],
      leftLeg: [0, 7],
      rightLeg: [0, 7],
    },
    stretch,
  );
};

/** 0: на ходу поза не нужна */
type StepPose = PoseName | Pose | 0 | ((time: number) => Pose);

/** точка расписания: когда, где, курс, поза на месте, как идти к следующей и сколько секунд менять позу */
export type RouteStep = [
  time: number,
  x: number,
  z: number,
  heading?: number | null,
  pose?: StepPose,
  walk?: 'run' | 'walk' | PoseName | Pose | 0 | null,
  blend?: number,
];

/** ведёт человека по расписанию точек с позами и плавными переходами */
export function playRouteActor(person: PosedPerson, route: RouteStep[], time: number) {
  let index = 0;
  for (; index < route.length - 1 && time >= route[index + 1][0];) {
    index++;
  }
  const yawAt = (i: number) => {
    for (; i > 0 && route[i][3] == null && !isMoving(i); i--) {}
    return route[i][3] ?? (isMoving(i) ? headingDegrees(route[i + 1][1] - route[i][1], route[i + 1][2] - route[i][2]) : 0);
  };
  const isMoving = (i: number) => i < route.length - 1 && vectorLength(route[i + 1][1] - route[i][1], route[i + 1][2] - route[i][2]) > 0.4;
  const poseAt = (i: number, at: number): Pose => {
    const key = route[i];
    const nextKey = route[i + 1];
    if (!isMoving(i)) {
      return typeof key[4] == 'function' ? key[4](at - key[0]) : resolvePose(key[4] as Pose);
    }
    const walked = vectorLength(nextKey[1] - key[1], nextKey[2] - key[2]) * Math.min(1, (at - key[0]) / (nextKey[0] - key[0]));
    return key[5] == 'run'
      ? runPose(walked / 2.3)
      : makeWalkPose(walked / walkCycleLength, 1, key[5] && key[5] != 'walk' ? resolvePose(key[5]) : undefined);
  };
  const key = route[index];
  const nextKey = route[index + 1];
  const progress = isMoving(index) ? Math.min(1, (time - key[0]) / (nextKey[0] - key[0])) : 0;
  const blend = index ? smoothStepPose(time, key[0], key[0] + (key[6] || 0.4)) : 1;
  let yaw = yawAt(index);
  if (blend < 1) {
    const previousYaw = yawAt(index - 1);
    yaw = previousYaw + wrapDegrees(yaw - previousYaw) * blend;
  }
  let x = lerp(key[1], nextKey ? nextKey[1] : 0, progress);
  let z = lerp(key[2], nextKey ? nextKey[2] : 0, progress);
  if (blend < 1 && !isMoving(index - 1) && !isMoving(index)) {
    x = lerp(route[index - 1][1], x, blend);
    z = lerp(route[index - 1][2], z, blend);
  }
  person.at(progress ? x : isMoving(index) ? key[1] : x, progress ? z : isMoving(index) ? key[2] : z, yaw);
  person.pose(blend < 1 ? blendPoses(poseAt(index - 1, key[0]), poseAt(index, time), blend) : poseAt(index, time));
  person.isOnPhone = phonePoses.has((blend < 0.5 ? route[index - 1] : key)[4]);
  return person;
}

export function poseFacingPlayer(stage: Stage, man: PosedPerson, pose: PoseName | Pose, amount = 1, maxTurn = 72) {
  const [x, z] = stage.at(stage.player.x, stage.player.y);
  const bearing = wrapDegrees(headingDegrees(x - man.x, z - man.z) - man.a);
  pose = resolvePose(pose);
  const turn = Math.max(-maxTurn, Math.min(maxTurn, bearing)) * (Math.abs(bearing) > 150 ? 0 : amount);
  const headRot = pose.head || [0, 0, 0];
  const torsoRot = pose.torso || [0, 0, 0];
  return man.pose({
    ...pose,
    head: [headRot[0], headRot[1] + turn * 0.75, headRot[2]],
    torso: [torsoRot[0], torsoRot[1] + turn * 0.25, torsoRot[2]],
  });
}

const officerBodies = [
  {
    height: 1.82,
    fat: 0.35,
  },
  {
    height: 1.7,
    skin: '#e0b592',
  },
  {
    height: 1.76,
    hair: '#6a4a2a',
    beard: 0,
  },
  {
    height: 1.68,
    isFemale: 1,
    hair: '#7a5530',
  },
  {
    height: 1.9,
  },
];

/** создаёт полицейского в жилете с надписью и поясом */
export function buildOfficer(stage: Stage, look?: PersonSpec, variant = 0) {
  const officer = stage.man({
    top: POLICE_JACKET_COLOR,
    pants: POLICE_PANTS_COLOR,
    belt: '#0b0c0f',
    hat: 'police',
    hatc: '#1a2440',
    shoes: '#0c0d10',
    vest: '#1f2c4c',
    stripe: '#b9bec6',
    ...officerBodies[variant % 5],
    ...look,
  });
  const labelTexture =
    stage.policeLabel ||
    (stage.policeLabel = stage.paintTexture(256, 64, (painter, width, height) => {
      painter.fillStyle = '#e9edf2';
      painter.font = '800 46px Arial';
      painter.textAlign = 'center';
      painter.fillText('ПОЛИЦИЯ', width / 2, 48, width - 8);
    }));
  stage.panel(
    {
      y: 1.27,
      z: -0.152 - isHeavyOfficer(variant) * 0.03,
      a: 180,
      bone: {
        boneIndex: officer.firstBone + 1,
      },
    },
    0.34,
    0.085,
    labelTexture,
  );
  stage.mesh(
    {
      man: officer,
      hold: 'hip',
    },
    (beltMesh) => {
      beltMesh.box(-0.2, -0.06, 0.02, 0.05, 0.17, 0.1, [0.012, 0.012, 0.014, 0.1]);
      beltMesh.cylinder(
        0.2,
        -0.2,
        -0.03,
        [
          [0.016, 0],
          [0.016, 0.3],
        ],
        [0.012, 0.012, 0.014, 0.1],
        6,
      );
    },
  );
  return officer;
}

const isHeavyOfficer = (variant: number) => (officerBodies[variant % 5].fat ? 1 : 0);

const phonePoses = new Set<unknown>([phoneScrollPose, photographPose]);

export const buildCourier = (stage: Stage, look: PersonSpec = {}) =>
  stage.man({
    height: 1.75,
    top: '#2a2b2f',
    pants: '#3b3d42',
    shoes: '#c9c9c6',
    hat: 'hood',
    hatc: '#222327',
    skin: '#dcb394',
    ...look,
  });

export const buildHandPhone = (stage: Stage, man: PosedPerson) => {
  const phone = stage.bone(hiddenPlacement);
  stage.mesh(
    {
      bone: phone,
    },
    (phoneMesh: PropShape) => {
      phoneMesh.box(0, -0.065, 0, 0.008, 0.145, 0.07, [0.01, 0.01, 0.012, 0.1]);
      phoneMesh.box(0.0045, -0.058, 0, 0.002, 0.13, 0.062, [0.45, 0.6, 0.8, 0.8]);
    },
  );
  return (isShown?: Flag) => {
    if (isShown ?? man.isOnPhone) {
      setBoneToHand(phone, man, 'R', {
        x: 0.004,
        pitch: 45,
      });
    } else {
      phone.set(hiddenPlacement);
    }
  };
};

export const LEAF_DARK = [0.035, 0.1, 0.04, 0];

export const LEAF_LIGHT = [0.05, 0.135, 0.05, 0];

const addFirTier = (mesh: PropShape, x: number, y: number, z: number, radius: number, treeHeight: number, color: number[], segments = 9) => {
  mesh.cylinder(
    x,
    y,
    z,
    [
      [radius * 0.55, 0.1 * treeHeight],
      [radius, 0],
      [radius * 0.5, treeHeight * 0.42],
      [0.02, treeHeight],
    ],
    color,
    segments,
  );
};

export const addFirTree = (mesh: PropShape, treeHeight: number, radius = 1) => {
  mesh.cylinder(
    0,
    0,
    0,
    [
      [0.09, 0],
      [0.05, treeHeight * 0.6],
    ],
    [0.09, 0.06, 0.04, 0],
    6,
  );
  const tierCount = 6;
  for (let i = 0; i < tierCount; i++) {
    const y = 0.3 + ((treeHeight - 0.5) * i) / tierCount;
    addFirTier(
      mesh,
      0,
      y,
      0,
      radius * (1 - i / (tierCount + 0.6)),
      ((treeHeight - 0.3) / tierCount) * 1.8,
      i % 2 ? LEAF_DARK : LEAF_LIGHT,
      10,
    );
  }
};

export const addStashPacket = (stage: Stage, placement: MeshSpec) =>
  stage.mesh(placement, (mesh: PropShape) => {
    mesh.box(0, 0, 0, 0.13, 0.055, 0.075, [0.02, 0.11, 0.5, 0.1]);
    mesh.box(0.02, -0.002, 0, 0.03, 0.06, 0.08, [0.03, 0.17, 0.62, 0.1]);
  });

export const addTorusRing = (mesh: PropShape, x: number, y: number, z: number, color: number[], radius = 0.36) => {
  const profile = [];
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * 6.2832;
    profile.push([radius - 0.11 + Math.cos(angle) * 0.11, 0.11 + Math.sin(angle) * 0.1]);
  }
  mesh.cylinder(x, y, z, profile, color, 14);
};

export const VAN_BODY_COLOR = [0.6, 0.61, 0.62, 0.1];

export const VAN_STRIPE_COLOR = [0.012, 0.075, 0.36, 0.1];

export const VAN_GLASS_COLOR = [0, 0, 0, 0.3];

export const TYRE_COLOR = [0.02, 0.02, 0.022, 0];

/** колёса с дисками по осям машины */
export const addVanWheels = (mesh: PropShape, halfTrack: number, axles: number[], radius: number) => {
  for (const side of [1, -1]) {
    for (const z of axles) {
      const tyreIds = [];
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 6.2832;
        tyreIds.push(
          mesh.addVertex([side * halfTrack, radius + Math.sin(angle) * radius, z + Math.cos(angle) * radius], [side, 0, 0], TYRE_COLOR),
        );
      }
      for (let i = 2; i < 12; i++) {
        mesh.indices.push(tyreIds[0], tyreIds[i - 1], tyreIds[i]);
      }
      const hubIds = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * 6.2832;
        hubIds.push(
          mesh.addVertex(
            [side * (halfTrack + 0.01), radius + Math.sin(angle) * radius * 0.5, z + Math.cos(angle) * radius * 0.5],
            [side, 0, 0],
            [0.5, 0.5, 0.5, 0.1],
          ),
        );
      }
      for (let i = 2; i < 8; i++) {
        mesh.indices.push(hubIds[0], hubIds[i - 1], hubIds[i]);
      }
    }
  }
};

/** модель полицейского уазика буханки */
const addBobikVan = (mesh: PropShape) => {
  const section = (z: number, halfWidth: number, bottomY: number, topY: number, rounding = 0.2) => [
    [halfWidth - 0.05, bottomY, z],
    [halfWidth, bottomY + 0.12, z],
    [halfWidth, topY - rounding * 1.6, z],
    [halfWidth - 0.06, topY - rounding * 0.7, z],
    [halfWidth - rounding, topY - 0.04, z],
    [halfWidth * 0.4, topY, z],
    [-halfWidth * 0.4, topY, z],
    [-halfWidth + rounding, topY - 0.04, z],
    [-halfWidth + 0.06, topY - rounding * 0.7, z],
    [-halfWidth, topY - rounding * 1.6, z],
    [-halfWidth, bottomY + 0.12, z],
    [-halfWidth + 0.05, bottomY, z],
  ];
  mesh.loft(
    [
      section(-2.18, 0.86, 0.5, 2.02),
      section(-2.1, 0.95, 0.44, 2.1),
      section(1.3, 0.95, 0.42, 2.1),
      section(1.75, 0.93, 0.42, 2.02),
      section(2, 0.88, 0.44, 1.62),
      section(2.14, 0.8, 0.5, 1.3),
    ],
    VAN_BODY_COLOR,
    1,
  );
  for (const side of [1, -1]) {
    mesh.box(side * 0.952, 0.98, -0.2, 0.012, 0.24, 3.7, VAN_STRIPE_COLOR);
    for (const [z, width] of [
      [-1.55, 0.8],
      [-0.6, 0.8],
      [0.35, 0.75],
      [1.2, 0.62],
    ]) {
      mesh.box(side * 0.945, 1.4, z, 0.02, 0.4, width, VAN_GLASS_COLOR, 0.94);
    }
    mesh.cylinder(
      side * 0.6,
      0.86,
      2.08,
      [
        [0.11, 0],
        [0.11, 0.001],
      ],
      TYRE_COLOR,
      8,
    );
    mesh.box(side * 0.6, 0.82, 2.12, 0.2, 0.18, 0.05, [1, 0.95, 0.8, 0.9]);
    mesh.box(side * 0.75, 0.95, -2.2, 0.1, 0.22, 0.03, [0.9, 0.05, 0.03, 0.9]);
    mesh.box(side * 0.4, 1.42, -2.19, 0.6, 0.38, 0.02, VAN_GLASS_COLOR);
  }
  mesh.loft(
    [
      [
        [-0.7, 1.36, 2.1],
        [0.7, 1.36, 2.1],
        [0.72, 1.38, 2.05],
        [-0.72, 1.38, 2.05],
      ],
      [
        [-0.6, 1.76, 1.98],
        [0.6, 1.76, 1.98],
        [0.6, 1.76, 1.9],
        [-0.6, 1.76, 1.9],
      ],
    ],
    VAN_GLASS_COLOR,
    1,
  );
  mesh.box(0, 0.44, 2.16, 1.7, 0.14, 0.1, [0.1, 0.1, 0.11, 0]);
  mesh.box(0, 0.42, -2.24, 1.7, 0.12, 0.08, [0.1, 0.1, 0.11, 0]);
  addVanWheels(mesh, 0.9, [-1.25, 1.2], 0.37);
};

/** полицейская машина с мигалками, возвращает управление ими */
export function addPoliceCar(stage: Stage, kind: string, placement: Placement) {
  try {
    stage.put(kind, placement);
  } catch {
    if (kind == 'bobik') {
      stage.mesh(placement, addBobikVan);
    } else {
      stage.put('cars', {
        ...placement,
        variant: 0,
        tint: '#d3d6da',
      });
      stage.mesh(placement, (stripeMesh: PropShape) => {
        for (const side of [1, -1]) {
          stripeMesh.box(side * 0.9, 0.66, 0, 0.012, 0.16, 3.4, VAN_STRIPE_COLOR);
        }
      });
    }
  }
  const barHeight = kind == 'bobik' ? 1.985 : 1.505;
  const barZ = kind == 'bobik' ? 0.95 : -0.3;
  const beacons = [0, 1].map((unusedElement) => stage.bone(hiddenPlacement));
  const parked = placement;
  stage.mesh(placement, (baseMesh) => baseMesh.box(0, barHeight - 0.02, barZ, 1.05, 0.04, 0.24, TYRE_COLOR));
  beacons.forEach((beacon, i) =>
    stage.mesh(
      {
        bone: beacon,
      },
      (lampMesh: PropShape) =>
        lampMesh.box(
          i ? -0.26 : 0.26,
          barHeight + 0.02,
          barZ,
          0.46,
          0.12,
          0.2,
          i ? [1, 0.03, 0.02, 0.95] : [0.03, 0.16, 1, 0.95],
          0.8,
          0.95,
        ),
    ),
  );
  stage.mesh(placement, (lensMesh: PropShape) => {
    for (const side of [1, -1]) {
      lensMesh.box(
        side * 0.26,
        barHeight + 0.02,
        barZ,
        0.44,
        0.1,
        0.18,
        side > 0 ? [0.02, 0.06, 0.3, 0.1] : [0.3, 0.02, 0.02, 0.1],
        0.8,
        0.95,
      );
    }
  });
  return (flashTime: number | false) =>
    beacons.forEach((beacon, i) => beacon.set(flashTime === false || Math.floor((flashTime * 5) % 4) % 2 != i ? hiddenPlacement : parked));
}

export const buildPatrolChat = (stage: Stage, lines?: string[] | 0 | null) => {
  if (!lines) {
    return () => {};
  }
  const bubbles = lines.map((line: string) =>
    createThoughtSign(
      stage,
      line,
      0.7 +
        0.16 *
          Math.max(
            ...line
              .split(
                `
`,
              )
              .map((part) => part.length),
          ),
    ),
  );
  const windowAmount = (time: number, from: number, to: number) => smoothStepPose(time, from, from + 0.25) * (1 - smoothStepPose(time, to - 0.25, to));
  return (time: number, first: PosedPerson, second: PosedPerson) => {
    const cycle = time < 1 ? -1 : (time - 1) % 17;
    (
      [
        [first, 2.2, 5.6],
        [second, 6, 10],
      ] as [PosedPerson, number, number][]
    ).forEach(([speaker, from, to], i) => {
      const head = speaker.head();
      bubbles[i].show(head.x + (i ? 0.15 : -0.15), head.y + 0.22, head.z + 0.1, windowAmount(cycle, from, to));
    });
  };
};

/** тайники: диван, дерево, покрышка с клумбой */
export const hideoutProps = {
  sofa(stage: Stage) {
    stage.mesh(
      {
        x: 0,
        z: -1.1,
      },
      (sofaMesh: PropShape) => {
        const darkBrown = [0.16, 0.05, 0.035, 0];
        const cushionColor = [0.22, 0.075, 0.05, 0];
        sofaMesh.box(0, 0.12, 0, 2, 0.3, 0.85, darkBrown);
        sofaMesh.box(-0.48, 0.42, 0.05, 0.92, 0.14, 0.74, cushionColor);
        sofaMesh.box(0.48, 0.42, 0.05, 0.92, 0.14, 0.74, cushionColor);
        sofaMesh.box(0, 0.3, -0.4, 2, 0.62, 0.2, darkBrown);
        for (const side of [1, -1]) {
          sofaMesh.box(side * 1.06, 0.1, 0, 0.18, 0.56, 0.85, darkBrown);
        }
      },
    );
    stage.mesh(
      {
        x: 1.9,
        z: -1.25,
        a: 12,
      },
      (stoveMesh: PropShape) => {
        stoveMesh.box(0, 0, 0, 0.62, 0.85, 0.6, [0.5, 0.5, 0.47, 0.1]);
        stoveMesh.box(0, 0.5, 0.31, 0.5, 0.24, 0.02, [0.03, 0.03, 0.03, 0.3]);
        for (let i = 0; i < 4; i++) {
          stoveMesh.cylinder(
            -0.2 + i * 0.13,
            0.78,
            0.31,
            [
              [0.02, 0],
              [0.02, 0.03],
            ],
            TYRE_COLOR,
            6,
          );
        }
      },
    );
    stage.mesh(
      {
        x: -2,
        z: -1.2,
        roll: 0,
      },
      (tyresMesh: PropShape) => {
        addTorusRing(tyresMesh, 0, 0, 0, TYRE_COLOR);
        addTorusRing(tyresMesh, 0.06, 0.2, 0.03, TYRE_COLOR);
      },
    );
    return [0.1, -0.55];
  },
  tree(stage: Stage) {
    stage.mesh(
      {
        x: 0,
        z: -1.1,
      },
      (treeMesh: PropShape) => addFirTree(treeMesh, 3.4, 1.15),
    );
    return [0.1, -0.35];
  },
  tyre(stage: Stage) {
    stage.mesh(
      {
        x: 0,
        z: -1.05,
      },
      (flowerbedMesh) => {
        addTorusRing(flowerbedMesh, 0, 0, 0, [0.7, 0.7, 0.66, 0], 0.46);
        flowerbedMesh.cylinder(
          0,
          0.05,
          0,
          [
            [0.36, 0],
            [0.3, 0.1],
            [0.02, 0.14],
          ],
          [0.05, 0.035, 0.025, 0],
          9,
        );
        for (let i = 0; i < 7; i++) {
          const angle = i * 2.4;
          const radius = 0.08 + i * 0.028;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          flowerbedMesh.cylinder(
            x,
            0.14,
            z,
            [
              [0.008, 0],
              [0.008, 0.24 + (i % 3) * 0.05],
            ],
            LEAF_LIGHT,
            4,
          );
          flowerbedMesh.cylinder(
            x,
            0.36 + (i % 3) * 0.05,
            z,
            [
              [0.01, 0],
              [0.055, 0.03],
              [0.02, 0.06],
            ],
            [
              [0.6, 0.03, 0.03, 0],
              [0.65, 0.45, 0.02, 0],
              [0.5, 0.5, 0.52, 0],
            ][i % 3],
            6,
          );
        }
      },
    );
    stage.mesh(
      {
        x: 1.4,
        z: -1.3,
      },
      (blueTyreMesh) => addTorusRing(blueTyreMesh, 0, 0, 0, [0.03, 0.12, 0.4, 0], 0.42),
    );
    stage.mesh(
      {
        x: -1.4,
        z: -1.3,
      },
      (redTyreMesh: PropShape) => addTorusRing(redTyreMesh, 0, 0, 0, [0.5, 0.08, 0.05, 0], 0.42),
    );
    return [0.05, -0.42];
  },
};

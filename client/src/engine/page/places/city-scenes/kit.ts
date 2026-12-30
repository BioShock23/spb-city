import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, linearColor } from '../scene-kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { PoseName } from '../../people/pose-library.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const cityScenesState = {
  sceneFrameDt: 0.016,
};

export const hashNoise = (seed: number, salt = 1) => fract(Math.sin(seed * 127.1 + salt * 311.7) * 43758.5);

export const addSceneProp = (scene: Stage, buildMesh: DrawProp, initialPose: Placement = HIDDEN_PLACE) => {
  const bone = scene.bone(initialPose);
  scene.mesh(
    {
      bone,
    },
    buildMesh,
  );
  return bone;
};

export const headingFromDelta = (dx: number, dz: number) => Math.atan2(dx, dz) / DEGREE;

interface WalkOptions {
  /** идёт спиной вперёд */
  back?: Flag;
  /** false: на неровной земле высоту не трогать */
  y?: boolean;
  strideLength?: number;
  strideAmount?: number;
  /** поза рук и корпуса на ходу */
  carry?: PoseName | Pose | 0;
}

/** ведёт человека по маршруту с шагом, возвращает идёт ли */
export const walkRoute = (man: PosedPerson, time: number, route: number[][], idlePose: PoseName | Pose = 'relax', options: WalkOptions = {}) => {
  let travelled = 0;
  let isMoving = false;
  let heading = man.smoothHeading ?? route[0][3] ?? 0;
  let x = route[0][1];
  let z = route[0][2];
  let stopPoint = route[0];
  for (let i = 0; i < route.length - 1; i++) {
    const from = route[i];
    const to = route[i + 1];
    const segmentLength = vectorLength(to[1] - from[1], to[2] - from[2]);
    if (time <= from[0]) {
      break;
    }
    stopPoint = to;
    if (time < to[0]) {
      const t = (time - from[0]) / (to[0] - from[0]);
      x = lerp(from[1], to[1], t);
      z = lerp(from[2], to[2], t);
      travelled += segmentLength * t;
      if (segmentLength > 0.02) {
        isMoving = true;
        heading = headingFromDelta(to[1] - from[1], to[2] - from[2]) + (options.back ? 180 : 0);
      } else {
        heading = from[3] ?? heading;
      }
      stopPoint = from;
      break;
    }
    travelled += segmentLength;
    x = to[1];
    z = to[2];
  }
  if (!isMoving) {
    heading = stopPoint[3] ?? heading;
  }
  man.smoothHeading =
    man.smoothHeading === undefined || time < 0.05
      ? heading
      : lerpDegrees(man.smoothHeading, heading, Math.min(1, cityScenesState.sceneFrameDt * 9));
  man.at(x, z, man.smoothHeading);
  if (options.y !== false) {
    man.y = man.groundY ?? man.y;
  }
  man.pose(
    isMoving
      ? makeWalkPose(
          travelled / walkCycleLength / (options.strideLength || 1),
          options.strideAmount || 1,
          options.carry && (typeof options.carry == 'string' ? namedPoses[options.carry] : options.carry),
        )
      : idlePose,
  );
  return isMoving;
};

export const addStretchRod = (scene: Stage, color: number[], radius = 0.02, sides = 6) => {
  const bone = addSceneProp(scene, (painter: PropShape) =>
    painter.cylinder(
      0,
      0,
      0,
      [
        [radius, 0],
        [radius, 1],
      ],
      color,
      sides,
    ),
  );
  return {
    b: bone,
    set(from?: number[] | 0 | null, to?: number[]) {
      if (!from) {
        return bone.set(HIDDEN_PLACE);
      }
      const dx = to![0] - from[0];
      const dy = to![1] - from[1];
      const dz = to![2] - from[2];
      const span = vectorLength(dx, dy, dz) || 0.001;
      bone.set({
        x: from[0],
        y: from[1],
        z: from[2],
        a: -Math.atan2(dx, dz) / DEGREE,
        pitch: Math.acos(clampUnit(dy / span, -1, 1)) / DEGREE,
        scale: [1, span, 1],
      });
    },
  };
};

export const shrugPose = composePose('relax', handPoses.shrugHand, handPoses.toLeftHand(handPoses.shrugHand), {
  head: [0, 0, 10],
});

export const headClutchPose = composePose('relax', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead), {
  head: [-8, 0, 0],
  torso: [-6, 0, 0],
});

export const cheekClutchPose = composePose('relax', handPoses.handOnCheek, handPoses.toLeftHand(handPoses.handOnCheek), {
  head: [-6, 0, 6],
  torso: [-4, 0, 0],
});

export const coverEarsPose = composePose('relax', handPoses.handOverEar, handPoses.toLeftHand(handPoses.handOverEar), {
  torso: [16, 0, 0],
  head: [14, 0, 0],
  leftKnee: 20,
  rightKnee: 20,
  leftLeg: [12, 6],
  rightLeg: [8, 6],
});

export const cameraPose = (tilt = 0) =>
  composePose(
    'relax',
    handPoses.shiftGrip(handPoses.cameraGripRight, 0, tilt, 0),
    handPoses.shiftGrip(handPoses.cameraGripLeft, 0, tilt, 0),
    {
      head: [-tilt * 90, 0, 0],
    },
  );

export const clapPose = (phase: number, overrides?: Pose) => {
  const gap = 0.05 * (1 + Math.sin(phase));
  return composePose(
    'relax',
    handPoses.shiftGrip(handPoses.clapHand, -gap, 0, 0),
    handPoses.toLeftHand(handPoses.shiftGrip(handPoses.clapHand, -gap, 0, 0)),
    overrides,
  );
};

export const rightGripAt = (x: number, y: number, z: number, extra?: number[]) => handPoses.grip(0, [x, y, z], [0, 1, 0], [1, 0, -0.25], extra);

export const newspaperGrip = {
  hip: 1,
  handPoint: [-0.375, 1.19, 0.36],
  fingerDirection: [0.93, 0.25, 0.1],
  palmNormal: [0, 0.25, -1],
  elbowDirection: [-0.5, -1, -0.1],
};

export const manLocalToWorld = (man: PosedPerson, x: number, y: number, z: number) => {
  const yaw = man.a * man.yawSign * DEGREE;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const manScale = man.heightScale;
  return {
    x: man.x + (x * cos - z * sin) * manScale,
    y: man.y + y * manScale,
    z: man.z + (x * sin + z * cos) * manScale,
  };
};

export const holdBetweenHands = (man: PosedPerson, prop: Bone, tilt = 0) => {
  const leftHand = man.hand('L');
  const rightHand = man.hand('R');
  prop.set({
    x: (leftHand.x + rightHand.x) / 2,
    y: (leftHand.y + rightHand.y) / 2 - 0.25,
    z: (leftHand.z + rightHand.z) / 2 + 0.05,
    pitch: -14,
    roll: tilt,
  });
};

export const PAINT_WHITE = linearColor('#ffffff');

export const IRON_BLACK = linearColor('#17181a');

export const STEEL_GREY = linearColor('#aeb4b9', 0.1);

export const addPropSet = (scene: Stage, count: number, buildMesh: (shape: PropShape, index: number) => void) =>
  Array.from(
    {
      length: count,
    },
    (unused, i) => addSceneProp(scene, (painter: PropShape) => buildMesh(painter, i)),
  );

export const addPuddle = (painter: PropShape, radiusX: number, radiusZ: number, color = linearColor('#3c5a68', 0.1)) => {
  const rings = [];
  for (const [ringScale, y] of [
    [1.06, 0],
    [1, 0.02],
    [0, 0.022],
  ]) {
    const ring = [];
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * 2 * Math.PI;
      const wobble = 1 + 0.1 * Math.sin(angle * 3 + 1) + 0.06 * Math.sin(angle * 5);
      ring.push([Math.cos(angle) * radiusX * wobble * ringScale, y, Math.sin(angle) * radiusZ * wobble * ringScale]);
    }
    rings.push(ring);
  }
  painter.loft(rings, color);
};

export const addOpenUmbrella = (painter: PropShape, color = '#c8281e', altColor = color) => {
  painter.cylinder(
    0,
    -0.1,
    0,
    [
      [0.014, 0],
      [0.014, 1.1],
    ],
    IRON_BLACK,
    5,
  );
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const nextAngle = angle + Math.PI / 4;
    const panelColor = linearColor(i % 2 ? color : altColor);
    painter.loft(
      [
        [
          [0, 1.02, 0],
          [0, 1.02, 0],
          [0, 1.02, 0],
        ],
        [
          [0, 1.02, 0],
          [Math.cos(angle) * 0.38, 0.93, Math.sin(angle) * 0.38],
          [Math.cos(nextAngle) * 0.38, 0.93, Math.sin(nextAngle) * 0.38],
        ],
        [
          [0, 1, 0],
          [Math.cos(angle) * 0.68, 0.72, Math.sin(angle) * 0.68],
          [Math.cos(nextAngle) * 0.68, 0.72, Math.sin(nextAngle) * 0.68],
        ],
      ],
      panelColor,
    );
  }
};

/** фигурка утки с головой и клювом */
export const addDuck = (painter: PropShape, bodyColor = '#7a5a3a', headColor = '#1f6b3a', sizeScale = 1) => {
  const plumage = linearColor(bodyColor);
  painter.loft(
    [
      [-0.24, 0.16, 0.02],
      [-0.15, 0.13, 0.07],
      [0, 0.12, 0.11],
      [0.13, 0.13, 0.08],
      [0.19, 0.15, 0.02],
    ].map(([z, y, radius]) => {
      const ring = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * 2 * Math.PI;
        ring.push([Math.cos(angle) * radius * sizeScale, (y + Math.sin(angle) * radius * 0.8) * sizeScale, z * sizeScale]);
      }
      return ring;
    }),
    plumage,
    1,
  );
  addTubePath(
    painter,
    [
      [0, 0.15 * sizeScale, 0.12 * sizeScale],
      [0, 0.29 * sizeScale, 0.16 * sizeScale],
    ],
    0.035 * sizeScale,
    linearColor(headColor),
    6,
  );
  addSphereShape(painter, 0, 0.32 * sizeScale, 0.18 * sizeScale, 0.055 * sizeScale, linearColor(headColor), 8);
  painter.box(0, 0.295 * sizeScale, 0.25 * sizeScale, 0.05 * sizeScale, 0.02 * sizeScale, 0.08 * sizeScale, linearColor('#e8a21e'));
};

import { Euler, Matrix4 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { HIDDEN_PLACE, addSphereShape, linearColor, rampUpDown } from './scene-kit.ts';
import { handPoses } from '../people/hand-poses.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { Bone, Stage } from './scene-engine/stage.ts';
import type { CitySound } from '../audio/city-sound.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Grip } from '../people/pose-library.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Pose } from '../people/pose-library.ts';

export const relaxPose = namedPoses.relax;

export const getShowWindow = (time: number, from: number, until: number) => rampUpDown(time, from, from + 0.25, until - 0.25, until);

export const placeBone = (bone: Bone, x: number, y: number, z: number, heading = 0, pitch = 0, roll = 0, scale = 1) =>
  bone.set({
    x,
    y,
    z,
    a: -heading,
    pitch,
    roll,
    scale,
  });

export const hideBone = (bone: Bone) => bone.set(HIDDEN_PLACE);

export const createPropBone = (stage: Stage, buildMesh: DrawProp) => {
  const bone = stage.bone(HIDDEN_PLACE);
  stage.mesh(
    {
      bone,
    },
    buildMesh,
  );
  return bone;
};

export const hideMan = (man: PosedPerson) => man.at(0, -60, 0, -30).pose(relaxPose);

export const placeMan = (man: PosedPerson, x: number, z: number, heading: number, y = 0) => man.at(x, z, heading, y);

export const lerpHeading = (from: number, to: number, t: number) => from + (((to - from + 540) % 360) - 180) * t;

interface RouteGait {
  /** поза рук и корпуса на ходу */
  carry?: Pose | 0;
  strideAmount?: number;
  y?: number;
  /** идёт спиной вперёд */
  back?: Flag;
}

/** ведёт человечка по точкам маршрута с расписанием */
export const walkRoute = (
  man: PosedPerson,
  time: number,
  route: number[][],
  standPose: Pose = relaxPose,
  { carry: carryPose, strideAmount: stride = 1, y: height = 0, back: isBackward }: RouteGait = {},
) => {
  let walked = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const [startTime, startX, startZ] = route[i];
    const [endTime, endX, endZ] = route[i + 1];
    const span = vectorLength(endX - startX, endZ - startZ);
    if (time <= startTime) {
      break;
    }
    if (time < endTime && span > 0.02) {
      const t = (time - startTime) / (endTime - startTime);
      man.at(
        lerp(startX, endX, t),
        lerp(startZ, endZ, t),
        (Math.atan2(endX - startX, endZ - startZ) / Math.PI) * 180 + (isBackward ? 180 : 0),
        height,
      );
      man.pose(makeWalkPose((walked + span * t) / walkCycleLength, stride, carryPose));
      return true;
    }
    walked += span;
  }
  let stop = route[0];
  for (const waypoint of route) {
    if (time >= waypoint[0]) {
      stop = waypoint;
    }
  }
  man.at(stop[1], stop[2], stop[3] ?? man.a, height);
  man.pose(standPose);
  return false;
};

export const withNearbyAudio = (scene: Stage, play: (sound: CitySound) => void) => {
  try {
    const audio = globalThis.__spb?.citySound;
    if (audio?.on && vectorLength(scene.player.x - scene.description.x, scene.player.y - scene.description.y) < 45) {
      play(audio);
    }
  } catch {}
};

export const createCueTrigger = () => {
  let fired: Record<string, number> = {};
  let lastTime = -1;
  return (time: number, cueId: number | string, cueTime: number, play: () => void) => {
    if (time < lastTime) {
      fired = {};
    }
    lastTime = time;
    if (time >= cueTime && !fired[cueId]) {
      fired[cueId] = 1;
      if (time < cueTime + 0.6) {
        play();
      }
    }
  };
};

export const warpLoopTime = (time: number, startPhase: number, introSpeed: number, normalFrom: number, period: number) => {
  if (time < 0) {
    return startPhase;
  }
  const introDuration = (normalFrom - startPhase) / introSpeed;
  time %= introDuration + period - normalFrom + startPhase;
  const phase = time < introDuration ? startPhase + time * introSpeed : normalFrom + time - introDuration;
  return phase < period ? phase : phase - period;
};

export const createPuffCloud = (stage: Stage, count: number, color = '#b9b3a6', gloss = 0.34, segments = 8) =>
  Array.from(
    {
      length: count,
    },
    () => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
          air: 1,
        },
        (mesh: PropShape) => {
          for (const [x, y, z, radius] of count < 20
            ? [
                [0, 0.1, 0, 0.8],
                [0.45, -0.1, 0.1, 0.55],
                [-0.45, -0.05, -0.1, 0.58],
              ]
            : [
                [0, 0.1, 0, 0.72],
                [0.55, -0.12, 0.1, 0.5],
                [-0.52, -0.05, 0.18, 0.54],
                [0.15, 0.5, -0.1, 0.46],
              ]) {
            addSphereShape(mesh, x, y, z, radius, linearColor(color, gloss), segments);
          }
        },
      );
      return bone;
    },
  );

export const addGroundSlab = (stage: Stage, width: number, depth: number, color = '#55565a', x = 0, z = 0) =>
  stage.mesh(
    {
      x,
      z,
    },
    (mesh: PropShape) => mesh.box(0, -0.2, 0, width, 0.23, depth, linearColor(color)),
  );

export const addDisc = (mesh: PropShape, x: number, y: number, z: number, radius: number, color: number[], scaleX = 1, scaleZ = 1, segments = 28) =>
  mesh.cylinder(
    x,
    y,
    z,
    [
      [radius, 0],
      [0, 0.003],
    ],
    color,
    segments,
    scaleX,
    scaleZ,
  );

export const throwBone = (bone: Bone, origin: number[], velocity: number[], time: number, scale = 1, gravity = 9.8) => {
  const y = origin[1] + velocity[1] * time - (gravity * time * time) / 2;
  if (time < 0 || y < 0) {
    hideBone(bone);
  } else {
    bone.set({
      x: origin[0] + velocity[0] * time,
      y,
      z: origin[2] + velocity[2] * time,
      scale,
    });
  }
};

export const mirrorGrip = handPoses.toLeftHand;

export const bothHands = (rightGrip: Grip) => ({
  rightGrip,
  leftGrip: mirrorGrip(rightGrip),
});

export const handsOnHead = bothHands(handPoses.handOnHead);

export const shrugHands = bothHands(handPoses.shrugHand);

export const handsOnHips = bothHands(handPoses.handOnHip);

export const carryHands = {
  rightGrip: handPoses.crossedArmRight,
  leftGrip: handPoses.crossedArmLeft,
};

export const bellyHands = {
  rightGrip: handPoses.handOnBelly,
  leftGrip: mirrorGrip({
    ...handPoses.handOnBelly,
    handPoint: [-0.02, 1.13, 0.18],
  }),
};

export const makeClapPose = (phase: number) =>
  bothHands({
    ...handPoses.clapHand,
    handPoint: [-0.015 - 0.13 * Math.abs(phase), 1.24, 0.3],
  });

export const makeWaveGrip = (swing: number) => ({
  ...handPoses.waveHand,
  handPoint: [-0.36 + 0.07 * swing, 1.7, 0.2],
  fingerDirection: [-0.1 + 0.4 * swing, 1, 0.05],
});

export const makeCarryBoxPose = (width: number, gripY = 1.08, gripZ = 0.38) =>
  bothHands({
    handPoint: [-width / 2 - 0.02, gripY, gripZ],
    fingerDirection: [0.12, 0.12, 1],
    palmNormal: [0.92, 0.4, 0],
    elbowDirection: [-0.6, -1, -0.4],
  });

export const makeHoldTrayPose = (gripY = 1.1, gripZ = 0.4) =>
  bothHands({
    handPoint: [-0.13, gripY, gripZ],
    fingerDirection: [0.12, 0.05, 1],
    palmNormal: [0.1, 1, 0],
    elbowDirection: [-0.6, -1, -0.3],
  });

const attachMatrix = new Matrix4();

export const attachToHand = (bone: Bone, man: PosedPerson, isLeft: number, pitch = 90, offsetX = 0, offsetY = 0, offsetZ = 0, yaw = 0) =>
  bone.set(
    man.boneMatrices[isLeft ? 13 : 14]
      .clone()
      .multiply(attachMatrix.makeTranslation((isLeft ? 0.206 : -0.206) + offsetX, 0.815 + offsetY, 0.018 + offsetZ))
      .multiply(attachMatrix.makeRotationFromEuler(new Euler((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ'))),
  );

export const attachToHead = (bone: Bone, man: PosedPerson, offsetX: number, offsetY: number, offsetZ: number, pitch = 0, roll = 0, scale = 1) =>
  bone.set(
    man.boneMatrices[1]
      .clone()
      .multiply(attachMatrix.makeTranslation(offsetX, offsetY, offsetZ))
      .multiply(attachMatrix.makeRotationFromEuler(new Euler((pitch * Math.PI) / 180, 0, (roll * Math.PI) / 180)))
      .multiply(attachMatrix.makeScale(scale, scale, scale)),
  );

const manToWorld = (man: PosedPerson, localX: number, localY: number, localZ: number) => {
  const headingRad = (man.a * man.yawSign * Math.PI) / 180;
  const cos = Math.cos(headingRad);
  const sin = Math.sin(headingRad);
  const bodyScale = man.heightScale;
  return [man.x + (localX * cos - localZ * sin) * bodyScale, man.y + localY * bodyScale, man.z + (localX * sin + localZ * cos) * bodyScale];
};

const trailingOffset = [0.27, 0.52];

export const makeTrailingHandleGrip = (man: PosedPerson, isLeft: number, handleY: number, handleZ: number, propScale = 0.88) => {
  const grip = {
    root: 1,
    handPoint: [-trailingOffset[0], (handleY * propScale) / man.heightScale, -(trailingOffset[1] - handleZ * propScale) / man.heightScale],
    fingerDirection: [0.05, -1, -0.25],
    palmNormal: [0.15, 0.25, -1],
    elbowDirection: [-0.6, 0.1, -1],
  };
  return isLeft ? mirrorGrip(grip) : grip;
};

export const placeTrailingProp = (bone: Bone, man: PosedPerson, isLeft: number, scale = 0.88, lift = 0) => {
  const position = manToWorld(man, (isLeft ? 1 : -1) * trailingOffset[0], 0, -trailingOffset[1] / man.heightScale);
  bone.set({
    x: position[0],
    y: man.y + lift,
    z: position[2],
    a: -man.a + 180,
    pitch: 0,
    scale,
  });
};

export const lerpGrip = (from: Grip, to: Grip, t: number): Grip => {
  const grip = {
    ...from,
    a: undefined,
  };
  for (const key of ['handPoint', 'fingerDirection', 'palmNormal', 'elbowDirection'] as const) {
    grip[key] = from[key]!.map((coordinate, i) => lerp(coordinate, to[key]![i], t));
  }
  return grip;
};

export const getHandsMidpoint = (man: PosedPerson, lift = 0) => {
  const leftHand = man.hand('L');
  const rightHand = man.hand('R');
  return [(leftHand.x + rightHand.x) / 2, (leftHand.y + rightHand.y) / 2 + lift, (leftHand.z + rightHand.z) / 2];
};

export const makeGuitarPose = (strum = 0) => ({
  rightGrip: {
    handPoint: [-0.03, 1.09 + 0.045 * strum, 0.255],
    fingerDirection: [0.85, -0.35, -0.1],
    palmNormal: [0.1, 0.1, -1],
    elbowDirection: [-1, -0.6, -0.2],
  },
  leftGrip: handPoses.grip(1, [0.55, 1.285, 0.215], [1, 0.36, 0], [0, 1, -0.1], [0.6, -1, -0.2]),
});

export const paperWhite = linearColor('#eceae4');

export const inkBlack = linearColor('#17181b');

export const metalGrey = linearColor('#8f969c', 0.1);

export const woodBrown = linearColor('#8a6a42');

export const darkGrey = linearColor('#3a3b3e');

import { Euler, Matrix4, Vector3 } from 'three';
import { deviceModeFlags, gs } from '../ui/graphics-settings.ts';
import { bodyColorSlot } from './mesh-builder.ts';
import { buildPersonMesh } from './body.ts';
import { DEG_TO_RAD } from '../../shared/people/pose.ts';
import { toLinearRgb } from './pose.ts';
import { completePose, namedPoses } from './pose-library.ts';
import { POSE_BONE_COUNT, jointPositions, solveArmReach } from './arm-reach.ts';
import { clamp } from '../../shared/math/scalar.ts';
import type { ColorLike } from './pose.ts';
import type { BodyLook, HairStyle, Wear } from './body/outfit.ts';
import type { CompletePose, Pose, PoseName } from './pose-library.ts';
import type { SkinMeshBuilder } from './mesh-builder.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

/** человек, каким его описывает сценка: сложение, одежда, вещи и цвета */
export interface PersonLook extends BodyLook {
  height?: number;
  skin?: ColorLike;
  top?: ColorLike;
  pants?: ColorLike;
  hair?: ColorLike;
  shoes?: ColorLike;
  hatc?: ColorLike;
  accessoryColor?: ColorLike;
  vest?: ColorLike | 0;
  stripe?: ColorLike | 0;
  belt?: ColorLike | 0;
  glove?: ColorLike | 0;
  band?: ColorLike;
  /** чулки или голые ноги */
  legs?: ColorLike;
  /** 1 до колена, 2 длинная */
  skirt?: Flag;
  skirtc?: ColorLike;
  /** 0: футболка или голые руки */
  sleeve?: number;
  /** упрощённая сетка для тех, кто далеко */
  lite?: Flag;
  x?: number;
}

/** где и как человек стоит */
export interface PersonPlace {
  x?: number;
  y?: number;
  z?: number;
  a?: number;
  /** -1: курс считается в обратную сторону */
  yawSign?: number;
  height?: number;
  isFemale?: Flag;
  pose?: PoseName | Pose;
}

const defaultSkinColor = '#d8a888';

const defaultHairColor = '#3a2a1e';

const isSameColor = (a?: ColorLike, b?: ColorLike) => a && b && String(a).toLowerCase() == String(b).toLowerCase();

const hashString = (text: string) => {
  let hash = 7;
  for (const character of text) {
    hash = (hash * 31 + character.charCodeAt(0)) % 9973;
  }
  return hash / 9973;
};

/** по описанию человека собрать сетку, палитру и зерно */
export function makePersonModel(person: PersonLook): [SkinMeshBuilder, (number[] | undefined)[], number] {
  const isFemale = person.isFemale ? 1 : 0;
  const skinColor = person.skin || defaultSkinColor;
  const topColor = person.top || '#33415c';
  const pantsColor = person.pants || '#23262e';
  const seed =
    person.seed ??
    hashString((topColor as string) + pantsColor + (person.hair || '') + skinColor + (person.hatc || '') + (person.x || 0) + (person.height || 0));
  const rollSeed = (factor: number) => (seed * factor) % 1;
  const isShirtless = isSameColor(topColor, skinColor);
  const wear: Wear =
    person.wear ||
    (isShirtless
      ? 'skin'
      : person.coat
        ? 'coat'
        : person.vest
          ? 'zip'
          : person.sleeve === 0
            ? 'tee'
            : isFemale
              ? rollSeed(13) < 0.45
                ? 'knit'
                : rollSeed(13) < 0.75
                  ? 'zip'
                  : 'shirt'
              : rollSeed(13) < 0.4
                ? 'zip'
                : rollSeed(13) < 0.7
                  ? 'knit'
                  : rollSeed(13) < 0.85
                    ? 'plaid'
                    : 'tee');
  const mesh = buildPersonMesh(
    {
      isFemale,
      wear,
      fat: person.fat || 0,
      coat: person.coat || 0,
      bare: person.sleeve === 0,
      sleeveLength: wear == 'tee' && person.sleeve !== 0 && !person.vest ? 2 : undefined,
      hood: wear == 'zip' && !person.vest && rollSeed(7) > 0.5,
      skirt: person.skirt || 0,
      skirtc: ((person.skirtc && !isSameColor(person.skirtc, topColor)) || (person.skirt && isShirtless)) as Flag,
      pskin: isSameColor(pantsColor, skinColor) as Flag,
      legsc: person.legs,
      legFit: person.legFit || (isFemale && rollSeed(17) < 0.5 ? 'slim' : 'reg'),
      shorts: person.shorts,
      beard: person.beard ? 1 : 0,
      must: person.must,
      bald: person.bald,
      style:
        person.style ||
        (person.bald
          ? 'bald'
          : isFemale
            ? person.long
              ? 'long'
              : rollSeed(23) < 0.4
                ? 'bob'
                : rollSeed(23) < 0.75
                  ? 'tail'
                  : 'knot'
            : ['short', 'side', 'short', 'top', 'curly'][(rollSeed(23) * 5) | 0] as HairStyle),
      long: person.long,
      hat: person.hat && person.hat != 'none' ? person.hat : 0,
      hatc: person.hatc,
      belt: person.belt && !person.skirt,
      vest: person.vest,
      stripe: person.stripe,
      glove: person.glove,
      glasses: person.glasses,
      scarf: person.scarf,
      pack: person.pack,
      phones: person.phones,
      bag: person.bag,
      camera: person.camera,
      box: person.box,
      stick: person.stick,
      umbrella: person.umbrella,
      phone: person.phone,
      rightHandPose: person.rightHandPose,
      leftHandPose: person.leftHandPose,
      shoe: person.shoe || (person.coat ? 'shoe' : 'sneak'),
      opts: 0,
    },
    person.lite || gs.mat < 1 || deviceModeFlags.lite() ? 0 : 1,
  );
  const palette: (ColorLike | undefined)[] = [];
  palette[bodyColorSlot.skin] = skinColor;
  palette[bodyColorSlot.top] = topColor;
  palette[bodyColorSlot.pants] = pantsColor;
  palette[bodyColorSlot.hair] = person.hair || defaultHairColor;
  palette[bodyColorSlot.shoes] = person.shoes || '#17181a';
  palette[bodyColorSlot.hat] = person.hatc || person.hair || defaultHairColor;
  palette[bodyColorSlot.accessory] = person.accessoryColor || '#7a2230';
  palette[bodyColorSlot.dark] = '#141416';
  palette[bodyColorSlot.light] = '#dcdcd6';
  palette[bodyColorSlot.vest] = person.vest || topColor;
  palette[bodyColorSlot.stripe] = person.stripe || '#e8e8e0';
  palette[bodyColorSlot.belt] = person.skirt ? person.skirtc || topColor : person.belt || topColor;
  palette[bodyColorSlot.legs] = person.legs || skinColor;
  palette[bodyColorSlot.glove] = person.glove || skinColor;
  palette[bodyColorSlot.band] = person.band || '#8c1c1c';
  return [mesh, palette.map((color) => (color && toLinearRgb(color)) as number[] | undefined), seed * 0.98 + isFemale * 2];
}

const rotationScratch = new Matrix4();

const translationScratch = new Matrix4();

export const eulerScratch = new Euler();

export const pointScratch = new Vector3();

const rotateAroundPivot = (matrix: Matrix4, pivot: number[], pitch: number, yawAngle: number, rollAngle: number) =>
  matrix
    .multiply(translationScratch.makeTranslation(pivot[0], pivot[1], pivot[2]))
    .multiply(
      rotationScratch.makeRotationFromEuler(eulerScratch.set(pitch * DEG_TO_RAD, yawAngle * DEG_TO_RAD, rollAngle * DEG_TO_RAD, 'YXZ')),
    )
    .multiply(translationScratch.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));

const bodyWorldMatrix = new Matrix4();

const hipToChestMatrix = new Matrix4();

export type HandSide = 'L' | 'R';

export const handGripPoints: Record<HandSide, Vec3> = {
  L: [0.226, 0.83, 0.03],
  R: [-0.226, 0.83, 0.03],
};

const footSolePoints = [
  [0.1, 0, -0.07],
  [0.1, 0, 0.18],
];

/** куда человек пишет матрицы своих костей */
export interface Skeleton {
  set(boneIndex: number, matrix: Matrix4): void;
}

/** человек в мире: место, поза, кости, положение рук */
export class PosedPerson {
  declare b: Skeleton;
  declare x: number;
  declare y: number;
  declare z: number;
  /** курс в градусах */
  declare a: number;
  declare yawSign: number;
  declare heightScale: number;
  declare currentPose: CompletePose;
  declare boneMatrices: Matrix4[];
  /** на сколько рука не дотянулась до хвата */
  declare miss: number;
  /** номер первой кости на площадке сценки */
  declare firstBone: number;
  /** прошлое место для сглаживания: пишет обработка кадра */
  declare motionTrack?: number[];
  /** три поля ниже ведут сами сценки */
  declare smoothHeading?: number;
  declare groundY?: number;
  declare isOnPhone?: boolean;
  constructor(skeleton: Skeleton, options: PersonPlace) {
    this.b = skeleton;
    this.x = options.x || 0;
    this.z = options.z || 0;
    this.y = options.y || 0;
    this.a = options.a || 0;
    this.yawSign = options.yawSign || 1;
    this.heightScale = (options.height || (options.isFemale ? 1.66 : 1.77)) / 1.84;
    this.pose(options.pose || namedPoses.relax);
  }
  at(x: number, z: number, heading?: number, y?: number) {
    this.x = x;
    this.z = z;
    if (heading !== undefined) {
      this.a = heading;
    }
    if (y !== undefined) {
      this.y = y;
    }
    return this;
  }
  pose(pose: PoseName | Pose): this;
  pose(pose: CompletePose) {
    pose = completePose(typeof pose == 'string' ? namedPoses[pose] : pose);
    this.currentPose = pose;
    const bones = this.boneMatrices || (this.boneMatrices = [...Array(POSE_BONE_COUNT)].map(() => new Matrix4()));
    const rootMatrix = bones[0]
      .makeTranslation(this.x, this.y + pose.dy * this.heightScale, this.z)
      .multiply(rotationScratch.makeRotationY(-this.a * this.yawSign * DEG_TO_RAD))
      .multiply(translationScratch.makeScale(this.heightScale, this.heightScale, this.heightScale));
    rotateAroundPivot(rootMatrix, [0, 0, 0], pose.tilt, 0, pose.roll);
    const hipTwist = pose.pelvisYaw || 0;
    const hipRoll = pose.pelvisRoll || 0;
    if (pose.pelvisShift) {
      rootMatrix.multiply(translationScratch.makeTranslation(pose.pelvisShift, 0, 0));
    }
    if (hipTwist || hipRoll) {
      rotateAroundPivot(rootMatrix, jointPositions.hip, 0, hipTwist, hipRoll);
    }
    rotateAroundPivot(bones[1].copy(rootMatrix), jointPositions.waist, pose.torso[0], -pose.torso[1] - hipTwist, pose.torso[2] - hipRoll);
    rotateAroundPivot(bones[2].copy(bones[1]), jointPositions.neck, pose.head[0], -pose.head[1], pose.head[2]);
    for (const [boneIndex, sideName, armAngles, elbowBend] of [
      [3, 'left', pose.leftArm, pose.leftElbow],
      [5, 'right', pose.rightArm, pose.rightElbow],
    ] as [number, 'left' | 'right', number[], number][]) {
      const sideSign = sideName == 'left' ? 1 : -1;
      rotateAroundPivot(
        bones[boneIndex].copy(bones[1]),
        jointPositions[(sideName + 'Shoulder') as 'leftShoulder'],
        -armAngles[0],
        armAngles[2] * sideSign,
        armAngles[1] * sideSign,
      );
      rotateAroundPivot(bones[boneIndex + 1].copy(bones[boneIndex]), jointPositions[(sideName + 'Elbow') as 'leftElbow'], -elbowBend, 0, 0);
    }
    for (const [boneIndex, sideName, legAngles, kneeBend] of [
      [7, 'left', pose.leftLeg, pose.leftKnee],
      [9, 'right', pose.rightLeg, pose.rightKnee],
    ] as [number, 'left' | 'right', number[], number][]) {
      const sideSign = sideName == 'left' ? 1 : -1;
      rotateAroundPivot(
        bones[boneIndex].copy(rootMatrix),
        jointPositions[(sideName + 'Hip') as 'leftHip'],
        -legAngles[0],
        -hipTwist,
        legAngles[1] * sideSign - hipRoll,
      );
      rotateAroundPivot(bones[boneIndex + 1].copy(bones[boneIndex]), jointPositions[(sideName + 'Knee') as 'leftKnee'], kneeBend, 0, 0);
      const footPitch = pose[(sideName + 'Foot') as 'leftFoot'] ?? 0;
      rotateAroundPivot(
        bones[sideSign > 0 ? 11 : 12].copy(bones[boneIndex + 1]),
        jointPositions[(sideName + 'Ankle') as 'leftAnkle'],
        clamp(legAngles[0] - kneeBend - (pose.free ? 0 : pose.tilt) - footPitch, -38, 42),
        0,
        0,
      );
    }
    if (!pose.free) {
      let lowestY = 1000000000;
      const point = pointScratch;
      for (const [footBone, sideSign] of [
        [11, 1],
        [12, -1],
      ]) {
        for (const solePoint of footSolePoints) {
          lowestY = Math.min(lowestY, point.set(solePoint[0] * sideSign, solePoint[1], solePoint[2]).applyMatrix4(bones[footBone]).y);
        }
        lowestY = Math.min(lowestY, point.set(0.095 * sideSign, 0.5, 0.06).applyMatrix4(bones[sideSign > 0 ? 8 : 10]).y - 0.02);
      }
      const groundShift = this.y + pose.dy * this.heightScale - lowestY;
      for (const bone of bones) {
        bone.elements[13] += groundShift;
      }
    }
    bones[13].copy(bones[4]);
    bones[14].copy(bones[6]);
    if (pose.leftGrip || pose.rightGrip) {
      const bodyWorld = bodyWorldMatrix
        .makeTranslation(this.x, this.y, this.z)
        .multiply(rotationScratch.makeRotationY(-this.a * this.yawSign * DEG_TO_RAD))
        .multiply(translationScratch.makeScale(this.heightScale, this.heightScale, this.heightScale));
      const chestSpace = bodyWorld.invert().multiply(bones[1]);
      const hipSpace = hipToChestMatrix.copy(bones[0]).invert().multiply(bones[1]);
      this.miss = 0;
      if (pose.leftGrip) {
        this.miss = solveArmReach(bones, 3, pose.leftGrip, 1, pose.leftGrip.hip ? hipSpace : chestSpace, pose.leftGrip.w ?? 1);
      }
      if (pose.rightGrip) {
        this.miss = Math.max(
          this.miss,
          solveArmReach(bones, 5, pose.rightGrip, -1, pose.rightGrip.hip ? hipSpace : chestSpace, pose.rightGrip.w ?? 1),
        );
      }
    }
    for (let i = 0; i < POSE_BONE_COUNT; i++) {
      this.b.set(i, bones[i]);
    }
    return this;
  }
  hand(side: HandSide = 'R') {
    return new Vector3(...handGripPoints[side]).applyMatrix4(this.boneMatrices[side == 'L' ? 13 : 14]);
  }
  head() {
    return new Vector3(0, 1.7, 0).applyMatrix4(this.boneMatrices[2]);
  }
}

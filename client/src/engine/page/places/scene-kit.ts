import { testScene } from './scene-kit/test.ts';
import { toLinearRgb } from '../people/pose.ts';
import { smoothStepPose } from '../people/pose-math.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { gripLibrary, makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { makeHandPose, normalizeVector, rejectFromAxis } from './scene-kit/kit.ts';
import { clampUnit, fract, lerp, lerpDegrees } from '../../shared/math/scalar.ts';
import { cross } from '../../shared/math/vec3.ts';
import type { Bone, Stage } from './scene-engine/stage.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Grip, Pose, PoseName } from '../people/pose-library.ts';
import type { PaintContext } from './scene-engine/texture-atlas.ts';
import type { Placement } from './scene-engine/mesh-buffers.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';
import type { MeshSpec, PanelSpec } from './scene-engine/stage.ts';
import type { ColorLike } from '../people/pose.ts';

/** скрытая проба: все позы, полицейский и табличка */
export const testScenes = [testScene];

export const linearColor = (color: ColorLike, material = 0) => [...toLinearRgb(color), material];

export const DEGREE = Math.PI / 180;

export const HIDDEN_PLACE = {
  scale: 0.0001,
};

export const loopTime = (time: number, period: number) => (time < 0 ? -1 : time % period);

export const isWinterScene = (kit: Stage) => {
  const season = kit.time();
  return season == 'winter' || season == 'frost';
};

export const rampUpDown = (time: number, inStart: number, inEnd: number, outStart: number, outEnd: number) =>
  smoothStepPose(time, inStart, inEnd) * (1 - smoothStepPose(time, outStart, outEnd));

export const ellipseRing = (y: number, x: number, z: number, radiusX: number, radiusZ = radiusX, segments = 10) => {
  const ring = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * 2 * Math.PI;
    ring.push([x + Math.cos(angle) * radiusX, y, z + Math.sin(angle) * radiusZ]);
  }
  return ring;
};

export const addSphereShape = (builder: PropShape, x: number, y: number, z: number, radius: number, color: number[], segments = 10, heightScale = 1, scaleX = 1, scaleZ = 1) => {
  const rows = Math.max(4, (segments * 0.6) | 0);
  const profile = [];
  for (let row = 0; row <= rows; row++) {
    const angle = -Math.PI / 2 + (Math.PI * row) / rows;
    profile.push([Math.cos(angle) * radius, Math.sin(angle) * radius * heightScale]);
  }
  builder.cylinder(x, y, z, profile, color, segments, scaleX, scaleZ);
};

/** труба переменной толщины вдоль точек */
export const addTubePath = (builder: PropShape, points: number[][], radii: number | number[], color: number[], sides = 6) => {
  const rings = points.map((point: number[], i: number) => {
    const previous = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const delta = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
    const deltaLength = vectorLength(...(delta as Vec3)) || 1;
    const tangent = delta.map((component) => component / deltaLength);
    const helper = Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let side = [
      tangent[1] * helper[2] - tangent[2] * helper[1],
      tangent[2] * helper[0] - tangent[0] * helper[2],
      tangent[0] * helper[1] - tangent[1] * helper[0],
    ];
    const sideLength = vectorLength(...(side as Vec3));
    side = side.map((component2) => component2 / sideLength);
    const binormal = [
      tangent[1] * side[2] - tangent[2] * side[1],
      tangent[2] * side[0] - tangent[0] * side[2],
      tangent[0] * side[1] - tangent[1] * side[0],
    ];
    const radius = Array.isArray(radii) ? radii[i] : radii;
    const ring = [];
    for (let corner = 0; corner < sides; corner++) {
      const angle = (corner / sides) * 2 * Math.PI;
      const u = Math.cos(angle) * radius;
      const v = Math.sin(angle) * radius;
      ring.push([
        point[0] + side[0] * u + binormal[0] * v,
        point[1] + side[1] * u + binormal[1] * v,
        point[2] + side[2] * u + binormal[2] * v,
      ]);
    }
    return ring;
  });
  builder.loft(rings, color, 1);
};

const fitSignFont = (ctx: PaintContext, lines: string[], maxWidth: number, height: number, weight = '800') => {
  let fontSize = (height / lines.length) * 0.84;
  ctx.font = weight + ' 100px "Arial Narrow",Arial,sans-serif';
  {
    const widest = Math.max(...lines.map((line: string) => ctx.measureText(line).width)) / 100;
    if (fontSize > 8 && widest * fontSize >= maxWidth) {
      fontSize -= 2 * Math.min(Math.ceil((fontSize - 8) / 2), Math.floor((fontSize - maxWidth / widest) / 2) + 1);
    }
  }
  ctx.font = weight + ' ' + fontSize + 'px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return fontSize;
};

const fillRoundRect = (ctx: PaintContext, x: number, y: number, width: number, height: number, radius: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
};

interface SignStyle {
  /** null: прозрачная, без подложки */
  background?: string | null;
  textColor?: string;
  /** рамка */
  edge?: string;
  pixelsPerMeter?: number;
  /** толщина букв: '700' */
  font?: string;
}

/** табличка с текстом на панели */
export const addSignPanel = (
  kit: Stage,
  placement: PanelSpec,
  width: number,
  height: number,
  text: string,
  { background = '#f4f2ea', textColor = '#17181a', edge: edgeColor, pixelsPerMeter = 150, font: fontWeight }: SignStyle = {},
) => {
  const lines = text.split(`
`);
  const density = Math.min(pixelsPerMeter, 1000 / width);
  const texture = kit.paintTexture((width * density) | 0, (height * density) | 0, (ctx: PaintContext, canvasWidth: number, canvasHeight: number) => {
    if (background) {
      ctx.fillStyle = edgeColor || background;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = background;
      const border = edgeColor ? canvasHeight * 0.05 : 0;
      ctx.fillRect(border, border, canvasWidth - 2 * border, canvasHeight - 2 * border);
    }
    ctx.fillStyle = textColor;
    const fontSize = fitSignFont(ctx, lines, canvasWidth * 0.9, canvasHeight * 0.92, fontWeight);
    lines.forEach((line, lineIndex: number) =>
      ctx.fillText(line, canvasWidth / 2, canvasHeight / 2 + (lineIndex - (lines.length - 1) / 2) * fontSize * 1.1 + fontSize * 0.04),
    );
  });
  kit.panel(placement, width, height, texture);
  return kit;
};

export const yawToPlayer = (kit: Stage, x: number, z: number) => {
  const [playerX, playerZ] = kit.at(kit.player.x, kit.player.y);
  return Math.atan2(x - playerX, playerZ - z) / DEGREE;
};

/** реплика над персонажем: show ставит её на время */
export type SpeechSign = ReturnType<typeof createThoughtSign>;

/** комиксная реплика с чёрной рамкой над персонажем */
export const createThoughtSign = (kit: Stage, text: string, width = 2.3, height?: number) => {
  const lines = text.split(`
`);
  height = height || 0.36 * lines.length + 0.42;
  const density = Math.min(170, 1000 / width);
  const bone = kit.bone(HIDDEN_PLACE);
  const texture = kit.paintTexture((width * density) | 0, (height * density) | 0, (ctx: PaintContext, canvasWidth: number, canvasHeight: number) => {
    const tailHeight = 0.2 * density;
    ctx.fillStyle = '#17181a';
    fillRoundRect(ctx, 0, 0, canvasWidth, canvasHeight - tailHeight, 0.2 * density);
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.4, canvasHeight - tailHeight - 2);
    ctx.lineTo(canvasWidth * 0.46, canvasHeight);
    ctx.lineTo(canvasWidth * 0.58, canvasHeight - tailHeight - 2);
    ctx.fill();
    const border = 0.035 * density;
    ctx.fillStyle = '#fff';
    fillRoundRect(ctx, border, border, canvasWidth - 2 * border, canvasHeight - tailHeight - 2 * border, 0.17 * density);
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.4 + border * 1.6, canvasHeight - tailHeight - border - 1);
    ctx.lineTo(canvasWidth * 0.465, canvasHeight - border * 2.4);
    ctx.lineTo(canvasWidth * 0.58 - border * 1.6, canvasHeight - tailHeight - border - 1);
    ctx.fill();
    ctx.fillStyle = '#17181a';
    const fontSize = fitSignFont(ctx, lines, canvasWidth * 0.86, canvasHeight - tailHeight - 0.16 * density);
    lines.forEach((line, lineIndex: number) =>
      ctx.fillText(
        line,
        canvasWidth / 2,
        (canvasHeight - tailHeight) / 2 + (lineIndex - (lines.length - 1) / 2) * fontSize * 1.12 + fontSize * 0.05,
      ),
    );
  });
  kit.panel(
    {
      bone,
      glow: 2,
    },
    width,
    height,
    texture,
  );
  const bubbleState = {
    b: bone,
  };
  return {
    b: bone,
    show(speaker: number, time: number, from: number, until: number) {
      const placement = kit.placeBubble(bubbleState, speaker, time, from, until, width, height);
      if (!placement) {
        bone.set(HIDDEN_PLACE);
        return;
      }
      placement.a = yawToPlayer(kit, placement.x, placement.z);
      bone.set(placement);
    },
  };
};

/** ведёт человека по ломаной на пройденное расстояние */
export const walkAlongPath = (actor: PosedPerson, path: number[][], distance: number, basePose?: Pose | 0 | null, stride = 1) => {
  let i = 0;
  for (; i < path.length - 1; i++) {
    const dx = path[i + 1][0] - path[i][0];
    const dz = path[i + 1][1] - path[i][1];
    const segmentLength = vectorLength(dx, dz);
    if (distance <= segmentLength || i == path.length - 2) {
      const share = clampUnit(distance / segmentLength);
      const isDone = distance >= segmentLength;
      actor.at(path[i][0] + dx * share, path[i][1] + dz * share, Math.atan2(dx, dz) / DEGREE);
      if (!isDone) {
        actor.pose(makeWalkPose(distance / walkCycleLength, stride, basePose));
      }
      return isDone;
    }
    distance -= segmentLength;
  }
  return true;
};

export const pathLength = (path: number[][]) => {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += vectorLength(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  }
  return total;
};

export const tossInArc = (bone: Bone, from: number[], to: number[], t: number, arcHeight = 1, extra: Placement = {}) => {
  if (t <= 0 || t >= 1) {
    bone.set(HIDDEN_PLACE);
    return;
  }
  bone.set({
    x: lerp(from[0], to[0], t),
    y: lerp(from[1], to[1], t) + 4 * arcHeight * t * (1 - t),
    z: lerp(from[2], to[2], t),
    ...extra,
  });
};

export const attachToManBone = (bone: Bone, man: PosedPerson, boneIndex: number, isShown: Flag = 1) =>
  bone.set(isShown ? man.boneMatrices[boneIndex].clone() : HIDDEN_PLACE);

const HAND_DEGREE = Math.PI / 180;

export const mirrorHandPose = gripLibrary.mirrorGrip;

export const shiftHandPose = gripLibrary.shiftGrip;

export const poseWithHands = (basePose: PoseName | Pose, rightHand?: Grip | 0 | null, leftHand?: Grip | 0 | null, extra?: Pose): Pose => {
  const base = typeof basePose == 'string' ? namedPoses[basePose] : basePose;
  const pose: Pose = {
    ...base,
    ...extra,
  };
  for (const [side, hand] of [
    ['right', rightHand],
    ['left', leftHand],
  ] as [string, Grip | undefined][]) {
    if (hand) {
      pose[(side + 'Grip') as 'rightGrip'] = {
        ...hand,
        a: undefined,
      };
    }
  }
  return pose;
};

export const worldToActorSpace = (actor: PosedPerson, point: number[], isDirection?: Flag) => {
  const yaw = actor.a * actor.yawSign * HAND_DEGREE;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const x = point[0] - (isDirection ? 0 : actor.x);
  const y = point[1] - (isDirection ? 0 : actor.y);
  const z = point[2] - (isDirection ? 0 : actor.z);
  const scale = isDirection ? 1 : actor.heightScale;
  return [(x * cos + z * sin) / scale, y / scale, (z * cos - x * sin) / scale];
};

export const actorToWorldSpace = (actor: PosedPerson, point: number[]) => {
  const yaw = actor.a * actor.yawSign * HAND_DEGREE;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const x = point[0] * actor.heightScale;
  const z = point[2] * actor.heightScale;
  return [actor.x + x * cos - z * sin, actor.y + point[1] * actor.heightScale, actor.z + x * sin + z * cos];
};

export const handAtWorldPoint = (actor: PosedPerson, point: number[], fingers: number[], palmNormal: number[], elbow?: number[], extra?: Partial<Grip>): Grip => ({
  root: 1,
  handPoint: worldToActorSpace(actor, point),
  fingerDirection: fingers,
  palmNormal,
  elbowDirection: elbow,
  ...extra,
});

export const attachMeshToHand = (kit: Stage, man: PosedPerson, side: string, buildShape: DrawProp, options: MeshSpec = {}) =>
  kit.mesh(
    {
      ...options,
      bone: {
        boneIndex: man.firstBone + (side == 'L' ? 13 : 14),
      },
      x: (side == 'L' ? 0.206 : -0.206) + (options.x || 0),
      y: 0.815 + (options.y || 0),
      z: 0.018 + (options.z || 0),
      pitch: 90 + (options.pitch || 0),
    },
    buildShape,
  );

const handOffsetMatrix = new Matrix4();

const handTurnMatrix = new Matrix4();

const placementMatrix = new Matrix4();

const composePosition = new Vector3();

const composeRotation = new Quaternion();

const composeScale = new Vector3();

const composeEuler = new Euler();

const composePlacement = (matrix: Matrix4, placement: Placement) =>
  matrix.compose(
    composePosition.set(placement.x || 0, placement.y || 0, placement.z || 0),
    composeRotation.setFromEuler(
      composeEuler.set((placement.pitch || 0) * HAND_DEGREE, -(placement.a || 0) * HAND_DEGREE, (placement.roll || 0) * HAND_DEGREE, 'YXZ'),
    ),
    Array.isArray(placement.scale) ? composeScale.set(...(placement.scale as Vec3)) : composeScale.setScalar(placement.scale || 1),
  );

const boneMatrix = (bone: Bone) => bone.matrix || (bone.matrix = new Matrix4());

export const setBoneToHand = (bone: Bone, man: PosedPerson, side: string, offset: Placement = {}) =>
  bone.set(
    boneMatrix(bone)
      .copy(man.boneMatrices[side == 'L' ? 13 : 14])
      .multiply(handOffsetMatrix.makeTranslation(side == 'L' ? 0.206 : -0.206, 0.815, 0.018))
      .multiply(handTurnMatrix.makeRotationX(Math.PI / 2))
      .multiply(composePlacement(placementMatrix, offset)),
  );

const makeActorMatrix = (matrix: Matrix4, actor: PosedPerson) =>
  matrix
    .makeTranslation(actor.x, actor.y, actor.z)
    .multiply(handOffsetMatrix.makeRotationY(-actor.a * actor.yawSign * HAND_DEGREE))
    .multiply(handOffsetMatrix.makeScale(actor.heightScale, actor.heightScale, actor.heightScale));

export const setBoneOnActor = (bone: Bone, actor: PosedPerson, placement: Placement) =>
  bone.set(makeActorMatrix(boneMatrix(bone), actor).multiply(composePlacement(placementMatrix, placement)));

export const setBoneOnTorso = (bone: Bone, man: PosedPerson, placement: Placement) =>
  bone.set(boneMatrix(bone).copy(man.boneMatrices[1]).multiply(composePlacement(placementMatrix, placement)));

export const runningPose = (phase: number, extra?: Pose): Pose => {
  const swing = Math.sin(phase * 2 * Math.PI);
  return {
    leftArm: [8 - 46 * swing, 8, 0],
    rightArm: [8 + 46 * swing, 8, 0],
    leftElbow: 84,
    rightElbow: 84,
    torso: [12, 8 * swing, 0],
    ...extra,
  };
};

interface ShaftGrip {
  /** -1: большой палец смотрит назад по стержню */
  up?: number;
  palmNormal?: number[];
  elbowDirection?: number[];
}

export type Shaft = ReturnType<typeof createShaft>;

/** стержень в руках: точки хвата и матрица */
export const createShaft = (origin: number[], direction: number[], hint = [0, 0, 1]) => {
  direction = normalizeVector(direction);
  const forwardAxis = rejectFromAxis(hint, direction);
  const sideAxis = cross(direction, forwardAxis);
  return {
    origin,
    direction,
    x: sideAxis,
    z: forwardAxis,
    at: (pointAt: number) => [origin[0] + direction[0] * pointAt, origin[1] + direction[1] * pointAt, origin[2] + direction[2] * pointAt],
    gripRight: (distance: number, options: ShaftGrip = {}) =>
      makeHandPose(
        'R',
        [origin[0] + direction[0] * distance, origin[1] + direction[1] * distance, origin[2] + direction[2] * distance],
        options.up == -1 ? direction.map((c: number) => -c) : direction,
        options.palmNormal,
        options.elbowDirection,
        {
          root: 1,
        },
      ),
    gripLeft: (distanceLeft: number, optionsLeft: ShaftGrip = {}) =>
      makeHandPose(
        'L',
        [origin[0] + direction[0] * distanceLeft, origin[1] + direction[1] * distanceLeft, origin[2] + direction[2] * distanceLeft],
        optionsLeft.up == -1 ? direction.map((c2: number) => -c2) : direction,
        optionsLeft.palmNormal,
        optionsLeft.elbowDirection,
        {
          root: 1,
        },
      ),
    set(bone: Bone, actor: PosedPerson, thickness = 1) {
      return bone.set(
        makeActorMatrix(boneMatrix(bone), actor).multiply(
          placementMatrix.set(
            sideAxis[0] * thickness,
            direction[0] * thickness,
            forwardAxis[0] * thickness,
            origin[0],
            sideAxis[1] * thickness,
            direction[1] * thickness,
            forwardAxis[1] * thickness,
            origin[1],
            sideAxis[2] * thickness,
            direction[2] * thickness,
            forwardAxis[2] * thickness,
            origin[2],
            0,
            0,
            0,
            1,
          ),
        ),
      );
    },
  };
};

export const slantedShaft = (mirror: number) => createShaft([0.24 * mirror, 0.39, 0.6], [-0.2 * mirror, 1, -0.32]);

export const slantedShaftHands = (mirror: number) => {
  const shaft = slantedShaft(mirror);
  return [shaft.gripRight(1.02), shaft.gripLeft(0.56)];
};

export const tiltedShaft = (tilt: number, y = 1, z = 0.36) =>
  createShaft([-0.03, y, z], [0, Math.cos(tilt * HAND_DEGREE), -Math.sin(tilt * HAND_DEGREE)]);

export const RADIANS_PER_DEGREE = Math.PI / 180;

export const sceneHash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5);

export const placementToMatrix = (placement: Placement = {}) =>
  new Matrix4().compose(
    new Vector3(placement.x || 0, placement.y || 0, placement.z || 0),
    new Quaternion().setFromEuler(
      new Euler(
        (placement.pitch || 0) * RADIANS_PER_DEGREE,
        -(placement.a || 0) * RADIANS_PER_DEGREE,
        (placement.roll || 0) * RADIANS_PER_DEGREE,
        'YXZ',
      ),
    ),
    new Vector3(...(Array.isArray(placement.scale) ? placement.scale : [placement.scale || 1, placement.scale || 1, placement.scale || 1])),
  );

export const BELOW_GROUND = {
  y: -9,
  scale: 0.0001,
};

export const headingDegrees = (dx: number, dz: number) => Math.atan2(-dx, dz) / RADIANS_PER_DEGREE;

/** положение, курс и путь по ключам времени */
/** место на пути: точка, курс, пройденное */
export type TrackPoint = ReturnType<typeof sampleTrack>;

export const sampleTrack = (keys: number[][], time: number) => {
  let travelled = 0;
  let i = 0;
  for (; i < keys.length - 2 && time > keys[i + 1][0]; i++) {
    travelled += vectorLength(keys[i + 1][1] - keys[i][1], keys[i + 1][2] - keys[i][2]);
  }
  const current = keys[i];
  const next = keys[i + 1];
  const share = Math.min(1, Math.max(0, (time - current[0]) / (next[0] - current[0])));
  const segmentLength = vectorLength(next[1] - current[1], next[2] - current[2]);
  let movingIndex = i;
  for (
    ;
    movingIndex >= 0 &&
    vectorLength(keys[movingIndex + 1][1] - keys[movingIndex][1], keys[movingIndex + 1][2] - keys[movingIndex][2]) < 0.05;
  ) {
    movingIndex--;
  }
  if (movingIndex < 0) {
    movingIndex = i;
  }
  const headingOf = (index: number) => headingDegrees(keys[index + 1][1] - keys[index][1], keys[index + 1][2] - keys[index][2]);
  let heading = headingOf(movingIndex);
  if (movingIndex > 0 && movingIndex == i) {
    let previousIndex = movingIndex - 1;
    for (
      ;
      previousIndex > 0 &&
      vectorLength(keys[previousIndex + 1][1] - keys[previousIndex][1], keys[previousIndex + 1][2] - keys[previousIndex][2]) < 0.05;
    ) {
      previousIndex--;
    }
    heading = lerpDegrees(headingOf(previousIndex), heading, smoothStepPose(time, current[0], current[0] + 0.5));
  }
  return {
    x: lerp(current[1], next[1], share),
    z: lerp(current[2], next[2], share),
    a: heading,
    travelled: travelled + segmentLength * share,
    isMoving: segmentLength > 0.05 && share < 1 && share > 0,
  };
};

export const paintDots = (ctx: PaintContext, x: number, y: number, radius: number, color: string, count = 60) => {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const angle = sceneHash(i, x) * 6.28;
    const distance = radius * Math.sqrt(sceneHash(i, y));
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 1 + sceneHash(i, 3) * 2.2, 0, 7);
    ctx.fill();
  }
};

export const paintShape = (ctx: PaintContext, color: string, ...points: number[][]) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach((point, i) => (i ? (point.length > 2 ? ctx.quadraticCurveTo(...(point as [number, number, number, number])) : ctx.lineTo(...(point as Vec2))) : ctx.moveTo(...(point as Vec2))));
  ctx.closePath();
  ctx.fill();
};

/** белое облачко речи с текстом */
export const createSpeechBubble = (kit: Stage, text: string, width = 2) => {
  const lines = text.split('|');
  const canvasWidth = Math.round(width * 170);
  const canvasHeight = lines.length * 50 + 52;
  const texture = kit.paintTexture(canvasWidth, canvasHeight, (ctx: PaintContext, w: number, h: number) => {
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.roundRect(3, 3, w - 6, h - 32, 24);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 20, h - 32);
    ctx.lineTo(w / 2 + 20, h - 32);
    ctx.lineTo(w / 2 - 6, h - 2);
    ctx.fill();
    ctx.fillStyle = '#1b1d22';
    ctx.font = '800 38px Arial,sans-serif';
    ctx.textAlign = 'center';
    lines.forEach((line, lineIndex: number) => ctx.fillText(line, w / 2, 50 + lineIndex * 50));
  });
  const bone = kit.bone(BELOW_GROUND);
  kit.panel(
    {
      bone,
      glow: 2,
    },
    width,
    (width * canvasHeight) / canvasWidth,
    texture,
  );
  const bubbleState = {};
  return (speaker: number, time: number, from: number, until: number) => {
    const placement = kit.placeBubble(bubbleState, speaker, time, from, until, width, (width * canvasHeight) / canvasWidth);
    if (!placement) {
      bone.set(BELOW_GROUND);
      return;
    }
    placement.a = yawToPlayer(kit, placement.x, placement.z);
    bone.set(placement);
  };
};

export const fadeWindow = (time: number, start: number, end: number) => smoothStepPose(time, start, start + 0.25) * (1 - smoothStepPose(time, end - 0.2, end));

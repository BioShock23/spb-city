import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { addBigWave, waveHeight } from '../water/waves.ts';
import { blendPoses } from '../people/pose-library.ts';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor } from './scene-kit.ts';
import { composePose, handPoses } from '../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../shared/math/scalar.ts';
import type { Bone, Stage } from './scene-engine/stage.ts';
import type { CitySound } from '../audio/city-sound.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Grip } from '../people/pose-library.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { Placement } from './scene-engine/mesh-buffers.ts';
import type { PersonSpec } from './scene-engine/stage.ts';

export const hashBySeed = (seed: number, salt = 1) => fract(Math.sin(seed * 127.1 + salt * 311.7) * 43758.5);

export const poseMatrix = (pose: Placement = {}) =>
  new Matrix4().compose(
    new Vector3(pose.x || 0, pose.y || 0, pose.z || 0),
    new Quaternion().setFromEuler(new Euler((pose.pitch || 0) * DEGREE, -(pose.a || 0) * DEGREE, (pose.roll || 0) * DEGREE, 'YXZ')),
    new Vector3(...(Array.isArray(pose.scale) ? pose.scale : [pose.scale || 1, pose.scale || 1, pose.scale || 1])),
  );

export const addPaintedBone = (stage: Stage, paint: DrawProp, pose = HIDDEN_PLACE) => {
  const bone = stage.bone(pose);
  stage.mesh(
    {
      bone,
    },
    paint,
  );
  return bone;
};

export const addAirBone = (stage: Stage, paint: DrawProp, pose = HIDDEN_PLACE) => {
  const bone = stage.bone(pose);
  stage.mesh(
    {
      bone,
      air: 1,
    },
    paint,
  );
  return bone;
};

export const setBoneFade = (scene: Stage, bone: Bone, opacity: number) => {
  scene.mats[bone.boneIndex].elements[3] = 1 - clampUnit(opacity);
};

export const headingDegrees = (dx: number, dz: number) => Math.atan2(-dx, dz) / DEGREE;

export const lerpPoint = (fromPoint: number[], toPoint: number[], t: number) => fromPoint.map((coord: number, axis: number) => lerp(coord, toPoint[axis], t));

export const lerpColor = (fromColor: number[], toColor: number[], t: number) => fromColor.map((channel: number, channelIndex: number) => lerp(channel, toColor[channelIndex], t));

export const ellipseRing = (center: number[], axisA: number[], axisB: number[], segments = 12) => {
  const ring = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * 2 * Math.PI;
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    ring.push([
      center[0] + axisA[0] * cosine + axisB[0] * sine,
      center[1] + axisA[1] * cosine + axisB[1] * sine,
      center[2] + axisA[2] * cosine + axisB[2] * sine,
    ]);
  }
  return ring;
};

/** цвет точки по доле длины, углу вокруг и самой точке */
type ColorAt = (along: number, angle: number, point: number[]) => number[];

/** натягивает поверхность на кольца точек с нормалями */
export const loftRings = (builder: PropShape, rings: number[][][], colorAt: ColorAt) => {
  const ringCount = rings.length;
  const sideCount = rings[0].length;
  const ringCenters = rings.map((ringPoints: number[][]) =>
    ringPoints.reduce(
      (sum: number[], point: number[]) => [sum[0] + point[0] / sideCount, sum[1] + point[1] / sideCount, sum[2] + point[2] / sideCount],
      [0, 0, 0],
    ),
  );
  const indices = [];
  for (let ringIndex = 0; ringIndex < ringCount; ringIndex++) {
    for (let side = 0; side < sideCount; side++) {
      const vertexPos = rings[ringIndex][side];
      const nextRingPos = rings[Math.min(ringCount - 1, ringIndex + 1)][side];
      const prevRingPos = rings[Math.max(0, ringIndex - 1)][side];
      const nextSidePos = rings[ringIndex][(side + 1) % sideCount];
      const prevSidePos = rings[ringIndex][(side + sideCount - 1) % sideCount];
      const alongDir = [nextRingPos[0] - prevRingPos[0], nextRingPos[1] - prevRingPos[1], nextRingPos[2] - prevRingPos[2]];
      const aroundDir = [nextSidePos[0] - prevSidePos[0], nextSidePos[1] - prevSidePos[1], nextSidePos[2] - prevSidePos[2]];
      let normal = [
        alongDir[1] * aroundDir[2] - alongDir[2] * aroundDir[1],
        alongDir[2] * aroundDir[0] - alongDir[0] * aroundDir[2],
        alongDir[0] * aroundDir[1] - alongDir[1] * aroundDir[0],
      ];
      const normalLength = vectorLength(...(normal as Vec3)) || 1;
      const outwardSign =
        normal[0] * (vertexPos[0] - ringCenters[ringIndex][0]) +
          normal[1] * (vertexPos[1] - ringCenters[ringIndex][1]) +
          normal[2] * (vertexPos[2] - ringCenters[ringIndex][2]) <
        0
          ? -1
          : 1;
      normal = normal.map((component) => (component / normalLength) * outwardSign);
      indices.push(builder.addVertex(vertexPos, normal, colorAt(ringIndex / (ringCount - 1), (side / sideCount) * 2 * Math.PI, vertexPos)));
    }
  }
  for (let stripIndex = 0; stripIndex < ringCount - 1; stripIndex++) {
    for (let faceIndex = 0; faceIndex < sideCount; faceIndex++) {
      const nextSide = (faceIndex + 1) % sideCount;
      const a = indices[stripIndex * sideCount + faceIndex];
      const b = indices[stripIndex * sideCount + nextSide];
      const c = indices[stripIndex * sideCount + sideCount + nextSide];
      const d = indices[stripIndex * sideCount + sideCount + faceIndex];
      builder.indices.push(a, b, c, a, c, d);
    }
  }
};

/** труба по точкам с цветом из функции */
export const addTaperedTube = (builder: PropShape, path: number[][], radius: number | number[], colorAt: ColorAt, segments = 10) => {
  const rings = path.map((point: number[], i: number) => {
    const prevPoint = path[Math.max(0, i - 1)];
    const nextPoint = path[Math.min(path.length - 1, i + 1)];
    const tangent = [nextPoint[0] - prevPoint[0], nextPoint[1] - prevPoint[1], nextPoint[2] - prevPoint[2]];
    const tangentLength = vectorLength(...(tangent as Vec3)) || 1;
    const direction = tangent.map((component) => component / tangentLength);
    const upAxis = Math.abs(direction[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let sideAxis = [
      direction[1] * upAxis[2] - direction[2] * upAxis[1],
      direction[2] * upAxis[0] - direction[0] * upAxis[2],
      direction[0] * upAxis[1] - direction[1] * upAxis[0],
    ];
    const sideLength = vectorLength(...(sideAxis as Vec3)) || 1;
    sideAxis = sideAxis.map((sideComponent) => sideComponent / sideLength);
    const crossAxis = [
      direction[1] * sideAxis[2] - direction[2] * sideAxis[1],
      direction[2] * sideAxis[0] - direction[0] * sideAxis[2],
      direction[0] * sideAxis[1] - direction[1] * sideAxis[0],
    ];
    const pointRadius = Array.isArray(radius) ? radius[i] : radius;
    return ellipseRing(
      point,
      sideAxis.map((scaledSide) => scaledSide * pointRadius),
      crossAxis.map((scaledCross) => scaledCross * pointRadius),
      segments,
    );
  });
  loftRings(builder, rings, colorAt);
};

/** цепочка костей для гибких тел: щупальца, хоботы, шея */
/** гибкая рука, шея или щупальце */
export type BoneChain = ReturnType<typeof createBoneChain>;

export const createBoneChain = (scene: Stage, segmentCount: number, segmentLength: number) => {
  const bones: Bone[] = [];
  for (let i = 0; i <= segmentCount; i++) {
    bones.push(scene.bone(HIDDEN_PLACE));
  }
  const tangent = new Vector3();
  const sideAxis = new Vector3();
  const binormal = new Vector3();
  return {
    bones,
    skin: (vertexPos: number[]) => {
      const chainPosition = Math.min(segmentCount, Math.max(0, vertexPos[1] / segmentLength));
      const boneIndex = Math.min(segmentCount - 1, Math.floor(chainPosition));
      return [bones[boneIndex].boneIndex, bones[boneIndex + 1].boneIndex, chainPosition - boneIndex];
    },
    off() {
      for (const bone of bones) {
        bone.set(HIDDEN_PLACE);
      }
    },
    set(path: number[][], sideHint = [0, 0, 1], thickness: number | number[] = 1) {
      for (let jointIndex = 0; jointIndex <= segmentCount; jointIndex++) {
        const prevPoint = path[Math.max(0, jointIndex - 1)];
        const nextPoint = path[Math.min(segmentCount, jointIndex + 1)];
        const jointPoint = path[jointIndex];
        tangent.set(nextPoint[0] - prevPoint[0], nextPoint[1] - prevPoint[1], nextPoint[2] - prevPoint[2]).normalize();
        sideAxis
          .set(...(sideHint as Vec3))
          .addScaledVector(tangent, -tangent.dot(sideAxis))
          .normalize();
        binormal.crossVectors(sideAxis, tangent);
        const jointThickness = Array.isArray(thickness) ? thickness[jointIndex] : thickness;
        bones[jointIndex].set(
          new Matrix4().set(
            sideAxis.x * jointThickness,
            tangent.x,
            binormal.x * jointThickness,
            jointPoint[0] - tangent.x * jointIndex * segmentLength,
            sideAxis.y * jointThickness,
            tangent.y,
            binormal.y * jointThickness,
            jointPoint[1] - tangent.y * jointIndex * segmentLength,
            sideAxis.z * jointThickness,
            tangent.z,
            binormal.z * jointThickness,
            jointPoint[2] - tangent.z * jointIndex * segmentLength,
            0,
            0,
            0,
            1,
          ),
        );
      }
    },
  };
};

export const SPLASH_COLOR = [0.78, 0.86, 0.9];

/** стенка брызг из колец с прозрачностью */
export const addSplashRings = (builder: PropShape, profile: number[][], segments = 40) => {
  const rings = profile.map(([radius, opacity, height = 0]) => {
    const ring = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      ring.push(
        builder.addVertex(
          [Math.cos(angle) * radius, height, Math.sin(angle) * radius],
          [0, 1, 0],
          [SPLASH_COLOR[0] + 8, SPLASH_COLOR[1], SPLASH_COLOR[2], opacity],
        ),
      );
    }
    return ring;
  });
  for (let ringIndex = 0; ringIndex < profile.length - 1; ringIndex++) {
    for (let side = 0; side < segments; side++) {
      const nextSide = (side + 1) % segments;
      builder.indices.push(
        rings[ringIndex][side],
        rings[ringIndex][nextSide],
        rings[ringIndex + 1][nextSide],
        rings[ringIndex][side],
        rings[ringIndex + 1][nextSide],
        rings[ringIndex + 1][side],
      );
    }
  }
};

/** большой всплеск: столб, капли и расходящиеся круги */
export const createBigSplash = (scene: Stage, baseRadius = 6, baseHeight = 8, dropCount = 150) => {
  const columnBone = addAirBone(scene, (columnBuilder: PropShape) => {
    for (const [radiusScale, heightScale] of [
      [1, 1],
      [0.62, 0.72],
    ]) {
      loftRings(
        columnBuilder,
        [
          [0, 0.62],
          [0.3, 0.74],
          [0.62, 0.92],
          [1, 1.22],
        ].map(([ringY, ringRadius], level) => {
          const ring = [];
          for (let i = 0; i < 22; i++) {
            const angle = (i / 22) * 2 * Math.PI;
            const jag = 0.72 + 0.5 * hashBySeed(i, radiusScale * 9 + 1);
            ring.push([
              Math.cos(angle) * ringRadius * radiusScale,
              ringY * heightScale * (level > 1 ? jag : 1),
              Math.sin(angle) * ringRadius * radiusScale,
            ]);
          }
          return ring;
        }),
        (point: number) => [SPLASH_COLOR[0] + 4, SPLASH_COLOR[1], SPLASH_COLOR[2], 0.8 * (1 - point * point)],
      );
    }
  });
  const dropsBone = addPaintedBone(scene, (dropsBuilder: PropShape) => {
    for (let dropIndex = 0; dropIndex < dropCount; dropIndex++) {
      const dropAngle = hashBySeed(dropIndex, 2) * 2 * Math.PI;
      const dropSpread = 0.12 + 0.34 * hashBySeed(dropIndex, 3);
      const dropHeight = 0.55 + 0.5 * hashBySeed(dropIndex, 4);
      const dropSize = 0.0035 + 0.006 * hashBySeed(dropIndex, 5) ** 2;
      dropsBuilder.cylinder(
        Math.cos(dropAngle) * dropSpread,
        dropHeight,
        Math.sin(dropAngle) * dropSpread,
        [
          [0, -dropSize * 2],
          [dropSize, 0],
          [0, dropSize * 2],
        ],
        [...SPLASH_COLOR, 0.05],
        5,
      );
    }
  });
  const waveBones = [0, 1].map(() =>
    addAirBone(scene, (waveBuilder: PropShape) =>
      addSplashRings(waveBuilder, [
        [0.7, 0],
        [0.84, 0.4, 0.45],
        [0.92, 0.9, 1],
        [0.97, 0.6, 0.5],
        [1.02, 0],
      ]),
    ),
  );
  return {
    at(splashX: number, splashZ: number, age: number, sizeScale = 1) {
      if (!(age > 0 && age < 7)) {
        for (const hiddenBone of [columnBone, dropsBone, ...waveBones]) {
          hiddenBone.set(HIDDEN_PLACE);
        }
        return;
      }
      const fullHeight = baseHeight * sizeScale;
      const fullRadius = baseRadius * sizeScale;
      const launchSpeed = Math.sqrt(19.6 * fullHeight);
      const riseDuration = Math.sqrt(fullHeight) * 0.62;
      if (age < riseDuration) {
        const riseShare = age / riseDuration;
        columnBone.set({
          x: splashX,
          y: 0,
          z: splashZ,
          scale: [
            fullRadius * (0.55 + 0.75 * riseShare),
            Math.max(0.01, fullHeight * 0.62 * Math.sin(Math.PI * Math.pow(riseShare, 0.7))),
            fullRadius * (0.55 + 0.75 * riseShare),
          ],
        });
        setBoneFade(scene, columnBone, 1.25 - riseShare);
      } else {
        columnBone.set(HIDDEN_PLACE);
      }
      const fallDrop = -4.9 * age * age;
      dropsBone.set(
        launchSpeed * age * 1.05 + fallDrop > 0
          ? {
              x: splashX,
              y: fallDrop,
              z: splashZ,
              scale: Math.max(0.01, launchSpeed * age),
            }
          : HIDDEN_PLACE,
      );
      waveBones.forEach((waveBone, waveIndex) => {
        const waveAge = age - waveIndex * 0.7;
        if (waveAge <= 0) {
          return waveBone.set(HIDDEN_PLACE);
        }
        if (waveAge > 4.5) {
          return waveBone.set(HIDDEN_PLACE);
        }
        waveBone.set({
          x: splashX,
          y: 0.12 + 0.1 * waveIndex,
          z: splashZ,
          scale: [
            fullRadius * (0.8 + waveAge * 1.25),
            (waveIndex ? 0.6 : 1.1) * Math.min(1.7, fullRadius * 0.13) * (1 - waveAge / 4.5) * Math.min(1, waveAge * 3),
            fullRadius * (0.8 + waveAge * 1.25),
          ],
        });
        setBoneFade(scene, waveBone, (1 - waveAge / 4.5) * 0.55);
      });
    },
  };
};

/** брызги и волна по кругу, если игрок рядом */
export const splashAt = (scene: Stage, localX: number, localZ: number, strength = 2, radius = 5, waveForce = 1, burstCount = 6) => {
  try {
    const game = globalThis.__spb;
    const [worldX, worldZ] = scene.world(localX, localZ);
    if (vectorLength(scene.player.x - worldX, scene.player.y - worldZ) > 700) {
      return;
    }
    for (let i = 0; i < burstCount; i++) {
      const angle = (i / burstCount) * 2 * Math.PI + hashBySeed(localX + i);
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      game!.waterSpray!.burst(
        worldX + cosine * radius,
        worldZ + sine * radius,
        scene.description.z! + 0.1,
        strength,
        cosine * 0.9,
        sine * 0.9,
      );
      if (waveForce > 0) {
        game!.waterEffects!.splash(worldX + cosine * radius * 0.9, worldZ + sine * radius * 0.9, Math.min(1.6, strength * 0.6));
      }
    }
    if (waveForce > 0) {
      addBigWave(worldX, worldZ, waveForce);
    }
  } catch {}
};

/** матрица предмета, качающегося на волнах */
export const floatOnWaves = (scene: Stage, localX: number, localZ: number, yaw = 0, halfLength = 3, waveScale = 1.5) => {
  const waveAt = (offsetX: number, offsetZ: number) => waveHeight(...scene.world(localX + offsetX, localZ + offsetZ)) * waveScale;
  const yawRadians = yaw * DEGREE;
  const cosine = Math.cos(yawRadians);
  const sine = Math.sin(yawRadians);
  const bowHeight = waveAt(cosine * halfLength, sine * halfLength);
  const sternHeight = waveAt(-cosine * halfLength, -sine * halfLength);
  const leftHeight = waveAt(-sine * 1.4, cosine * 1.4);
  const rightHeight = waveAt(sine * 1.4, -cosine * 1.4);
  return poseMatrix({
    x: localX,
    y: (bowHeight + sternHeight + leftHeight + rightHeight) / 4,
    z: localZ,
    a: yaw,
  }).multiply(
    poseMatrix({
      roll: clampUnit(Math.atan2(bowHeight - sternHeight, 2 * halfLength) / DEGREE, -32, 32),
      pitch: clampUnit((-Math.atan2(leftHeight - rightHeight, 2.8) / DEGREE) * 0.5, -24, 24),
    }),
  );
};

/** байдарка с гребцом, качающаяся на волнах */
export const createKayaker = (scene: Stage, kayakX: number, kayakZ: number, kayakYaw: number, hullColor: string, paddlerOptions: PersonSpec = {}) => {
  const hullBone = scene.bone();
  scene.mesh(
    {
      bone: hullBone,
    },
    (builder: PropShape) => {
      builder.loft(
        [
          [-2.9, 0.7, 0.95],
          [-2.2, 1.05, 0.78],
          [0, 1.25, 0.72],
          [1.9, 0.9, 0.86],
          [3.2, 0.07, 1.25],
        ].map(([sectionZ, halfWidth, deckHeight]) => [
          [sectionZ, -0.35, -halfWidth * 0.5],
          [sectionZ, deckHeight, -halfWidth],
          [sectionZ, deckHeight, halfWidth],
          [sectionZ, -0.35, halfWidth * 0.5],
        ]),
        linearColor(hullColor, 0.1),
        1,
      );
      builder.box(-0.7, 0.35, 0, 0.45, 0.1, 2, linearColor('#e8e0c8'));
      for (const side of [-1, 1]) {
        addTubePath(
          builder,
          [
            [-1.42, 0.92, side * 0.2],
            [-1.05, 0.84, side * 1.08],
            [-0.3, 0.35, side * 2.5],
            [0.2, -0.1, side * 3.6],
          ],
          [0.045, 0.05, 0.07, 0.09],
          linearColor('#c39a63'),
          4,
        );
      }
    },
  );
  const paddler = scene.man({
    lite: 1,
    height: 2.2,
    solid: false,
    ...paddlerOptions,
  });
  return {
    tick(time: number) {
      const hullMatrix = floatOnWaves(scene, kayakX, kayakZ, kayakYaw, 2.8, 1.7);
      hullBone.set(hullMatrix);
      const seatPoint = new Vector3(-0.7, 0.45, 0).applyMatrix4(hullMatrix);
      paddler.at(seatPoint.x, seatPoint.z, kayakYaw + 90, seatPoint.y - 0.42 * paddler.heightScale);
      const paddleGrip = (handSide: number) => {
        const gripPoint = new Vector3(-1.33, 0.955, handSide * 0.3).applyMatrix4(hullMatrix);
        return [gripPoint.x, gripPoint.y, gripPoint.z];
      };
      paddler.pose(
        blendPoses(
          {
            ...composePose(
              'sit',
              handPoses.to(paddler, paddleGrip(1), [0.25, -0.35, 0.9], [0, -1, -0.35], [-0.9, -0.6, -0.2]),
              handPoses.to(paddler, paddleGrip(-1), [-0.25, -0.35, 0.9], [0, -1, -0.35], [0.9, -0.6, -0.2]),
            ),
            torso: [12, 0, 0],
          },
          {
            ...composePose('sit', handPoses.raisedHand, handPoses.toLeftHand(handPoses.raisedHand)),
            head: [-24, 0, 0],
          },
          time,
        ),
      );
    },
  };
};

export const addSoftPuff = (builder: PropShape, x: number, y: number, z: number, radius: number, color: number[], segments = 10, squash = 1) =>
  addSphereShape(builder, x, y, z, radius, [color[0] + 4, color[1], color[2], color[3]], segments, squash);

export const createFoamRing = (scene: Stage, radius: number, opacity = 0.8) => {
  const ringBone = addAirBone(scene, (builder: PropShape) =>
    addSplashRings(
      builder,
      [
        [0, opacity * 0.35],
        [radius * 0.55, opacity * 0.5],
        [radius * 0.8, opacity],
        [radius, 0],
      ],
      24,
    ),
  );
  return {
    b: ringBone,
    at(x: number, z: number, strength: number, waterY = 0.12, stretch = 1) {
      if (strength < 0.02) {
        return ringBone.set(HIDDEN_PLACE);
      }
      ringBone.set({
        x,
        y: waterY,
        z,
        scale: [stretch * (0.6 + 0.4 * strength), 1, 0.6 + 0.4 * strength],
        a: 0,
      });
      setBoneFade(scene, ringBone, strength);
    },
  };
};

const scratchMatrix = new Matrix4();

export const attachToHand = (bone: Bone, figure: PosedPerson, isRightHand = 0, scale = 1 / figure.heightScale, twist = 0) => {
  const matrix = figure.boneMatrices[isRightHand ? 13 : 14]
    .clone()
    .multiply(scratchMatrix.makeTranslation(isRightHand ? 0.206 : -0.206, 0.815, 0.018))
    .multiply(scratchMatrix.makeRotationX(Math.PI / 2));
  if (twist) {
    matrix.multiply(scratchMatrix.makeRotationY(twist * DEGREE));
  }
  if (scale != 1) {
    matrix.multiply(scratchMatrix.makeScale(scale, scale, scale));
  }
  bone.set(matrix);
  return matrix;
};

export const gripOnShaft = (handIndex: number, gripPoint: number[], shaftAxis: number[], palmDirection: number[], elbowHint?: number[] | 0 | null, curl?: Partial<Grip>) => {
  const projection =
    (shaftAxis[0] * palmDirection[0] + shaftAxis[1] * palmDirection[1] + shaftAxis[2] * palmDirection[2]) /
    (shaftAxis[0] * shaftAxis[0] + shaftAxis[1] * shaftAxis[1] + shaftAxis[2] * shaftAxis[2]);
  return handPoses.grip(
    handIndex,
    gripPoint,
    shaftAxis,
    palmDirection.map((component: number, axisIndex: number) => component - shaftAxis[axisIndex] * projection),
    elbowHint,
    curl,
  );
};

export const twoHandGrip = (firstPoint: number[], shaftAxis: number[], spacing: number, firstPalm = [0.8, -0.3, -0.5], secondPalm = [-0.8, 0.2, -0.5], curl?: Partial<Grip>): [Grip, Grip] => {
  const axisLength = vectorLength(vectorLength(shaftAxis[0], shaftAxis[1]), shaftAxis[2]);
  return [
    gripOnShaft(0, firstPoint, shaftAxis, firstPalm, 0, curl),
    gripOnShaft(
      1,
      firstPoint.map((coord: number, axisIndex: number) => coord + (shaftAxis[axisIndex] / axisLength) * spacing),
      shaftAxis,
      secondPalm,
      0,
      curl,
    ),
  ];
};

export const createFishingLine = (scene: Stage) =>
  addPaintedBone(scene, (builder: PropShape) =>
    builder.cylinder(
      0,
      0,
      0,
      [
        [0.012, 0],
        [0.012, 1],
      ],
      [0.95, 0.95, 0.95, 0],
      3,
    ),
  );

const scratchPoint = new Vector3();

export const stretchLine = (lineBone: Bone, rodMatrix: Matrix4, rodLength: number, waterY: number, target?: number[]) => {
  scratchPoint.set(0, rodLength, 0).applyMatrix4(rodMatrix);
  const tipX = scratchPoint.x;
  const tipY = scratchPoint.y;
  const tipZ = scratchPoint.z;
  const dx = target ? target[0] - tipX : 0;
  const dy = (target ? target[1] : waterY) - tipY;
  const dz = target ? target[2] - tipZ : 0;
  const lineLength = vectorLength(vectorLength(dx, dy), dz) || 0.01;
  lineBone.set({
    x: tipX,
    y: tipY,
    z: tipZ,
    a: -Math.atan2(dx, dz) / DEGREE,
    pitch: Math.acos(clampUnit(dy / lineLength, -1, 1)) / DEGREE,
    scale: [1, lineLength, 1],
  });
};

export const createSpeechSign = (scene: Stage, text: string, worldWidth: number, worldHeight: number) => {
  const widthScale = worldWidth / 2.9;
  const sign = createThoughtSign(scene, text, 2.9, worldHeight && worldHeight / widthScale);
  return {
    show(x: number, y: number, z: number, visibility: number) {
      if (visibility < 0.02) {
        return sign.show(0, 0, 0, 0);
      }
      const [playerX, playerZ] = scene.at(scene.player.x, scene.player.y);
      const distance = vectorLength(playerX - x, playerZ - z);
      sign.show(x, y, z, visibility * widthScale * Math.min(3.2, Math.max(1, distance / 70)));
    },
  };
};

const isPlayerWithin = (scene: Stage, distance: number) =>
  vectorLength(scene.player.x - scene.description.x, scene.player.y - scene.description.y) < distance;

export const playSceneSound = (scene: Stage, distance: number, play: (sound: CitySound) => void) => {
  try {
    const sounds = globalThis.__spb?.citySound;
    if (sounds?.on && isPlayerWithin(scene, distance)) {
      play(sounds);
    }
  } catch {}
};

export const createOnceTrigger = () => {
  const fired: Record<string, number> = {};
  return (time: number, key: number | string, moment: number, action: () => void) => {
    if (time < moment) {
      fired[key] = 0;
    } else if (!fired[key]) {
      fired[key] = 1;
      if (time < moment + 0.6) {
        action();
      }
    }
  };
};

export const viewpointToward = (fromX: number, fromZ: number, targetX: number, targetZ: number, pitch = 0) => [
  fromX,
  fromZ,
  Math.atan2(targetX - fromX, targetZ - fromZ) / DEGREE,
  pitch,
];

export const EYE_BLACK = [0.01, 0.01, 0.014, 0.1];

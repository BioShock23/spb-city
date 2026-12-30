// @ts-nocheck
import {
  EYE_BLACK,
  addAirBone,
  addPaintedBone,
  addTaperedTube,
  createBoneChain,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  hashBySeed,
  lerpColor,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown, yawToPlayer } from '../scene-kit.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const katspireScene: Scene = {
  id: 'katspire',
  title: 'Кот поймал кораблик',
  words: 'адмиралтейство шпиль гигантский огромный рыжий кот золотой кораблик',
  x: -399,
  y: -176,
  yaw: 43,
  z: 0,
  see: 1500,
  near: 700,
  r: 230,
  size: 60,
  lastShadowCascade: 2,
  refl: 1,
  from: viewpointToward(-322, -94, -396, -176, 29),
  note: 'Кораблику на шпиле Адмиралтейства три века. Его чинили, золотили, снимали. Лапой пробуют впервые',
  build(scene) {
    const once = createOnceTrigger();
    const gingerColor = linearColor('#d9772a').slice(0, 3);
    const stripeColor = linearColor('#8f3f12').slice(0, 3);
    const creamColor = linearColor('#f3e3c8').slice(0, 3);
    const innerEarColor = [0.75, 0.3, 0.28, 0.1];
    const shipGold = [0.95, 0.62, 0.16, 0.12];
    const stripeAmount = (position: number, phase: number) => clampUnit((Math.sin(position * 1.05 + phase) - 0.35) * 3);
    const torsoBone = scene.bone();
    scene.mesh(
      {
        bone: torsoBone,
      },
      (builder) => {
        const torsoProfile = [
          [12.6, 34.5, 3.6, 3.4],
          [13.4, 37, 5.2, 5],
          [13.3, 40.5, 5.9, 5.8],
          [12.2, 45, 5.5, 5.4],
          [10.6, 49.5, 4.9, 4.9],
          [8.9, 54, 4.6, 4.7],
          [7.3, 58, 4.3, 4.7],
          [6.2, 61, 3.5, 3.8],
          [5.6, 63.4, 2.7, 2.9],
        ];
        const rings = [];
        for (let ringIndex = 0; ringIndex <= 26; ringIndex++) {
          const profilePos = (ringIndex / 26) * (torsoProfile.length - 1);
          const segment = Math.min(torsoProfile.length - 2, profilePos | 0);
          const blend = profilePos - segment;
          const section = torsoProfile[segment].map((coord, coordIndex) => lerp(coord, torsoProfile[segment + 1][coordIndex], blend));
          rings.push(ellipseRing([section[0], section[1], 0], [section[2] * 0.95, section[2] * 0.28, 0], [0, 0, section[3]], 20));
        }
        loftRings(builder, rings, (share, angle: number, point: number[]) => {
          const chestShare = clampUnit((-Math.cos(angle) - 0.35) * 3);
          return [
            ...lerpColor(
              lerpColor(gingerColor, stripeColor, Math.cos(angle) > -0.3 ? stripeAmount(point[1], 0) * 0.9 : 0),
              creamColor,
              chestShare,
            ),
            0.02,
          ];
        });
        for (const legSide of [-1, 1]) {
          loftRings(
            builder,
            [
              [9.5, 42.5, 2.2],
              [11, 41.6, 3.7],
              [11.6, 39.2, 4],
              [10.6, 36.6, 3],
              [9.2, 35, 1.9],
            ].map(([ringY, ringZ, ringRadius]) =>
              ellipseRing([ringY, ringZ, legSide * 4.2], [ringRadius, 0, 0], [0, ringRadius * 0.25, ringRadius * 0.8], 14),
            ),
            (thighShare, thighAngle, thighPoint: number[]) => [
              ...lerpColor(gingerColor, stripeColor, stripeAmount(thighPoint[1] * 1.3, 1) * 0.8),
              0.02,
            ],
          );
          loftRings(
            builder,
            [
              [11.6, 34.6, 1.2],
              [10, 34.7, 1.75],
              [7.6, 34.6, 1.7],
              [6.6, 34.4, 0.9],
            ].map(([footY, footZ, footRadius]) =>
              ellipseRing([footY, footZ, legSide * 4.7], [0, footRadius * 0.8, 0], [0, 0, footRadius], 12),
            ),
            () => [...creamColor, 0.02],
          );
        }
      },
    );
    const buildForeleg = () => (legBuilder: PropShape) => {
      addTaperedTube(
        legBuilder,
        [
          [0, 0, 0],
          [-1.6, 1.2, 0.4],
          [-3.6, 2.8, 0.8],
          [-5.6, 4, 0.6],
          [-7.2, 4.7, 0],
        ],
        [2.3, 2.2, 1.9, 1.65, 1.6],
        (share: number, angle, point: number[]) => [
          ...(share > 0.72 ? creamColor : lerpColor(gingerColor, stripeColor, clampUnit((Math.sin(point[0] * 2.1) - 0.2) * 3) * 0.8)),
          0.02,
        ],
        14,
      );
      addSphereShape(legBuilder, -7.9, 4.9, 0, 1.75, [...creamColor, 0.02], 12);
      for (const toeOffset of [-0.9, 0, 0.9]) {
        addSphereShape(legBuilder, -9.1, 4.8, toeOffset, 0.75, [...creamColor, 0.02], 8);
      }
    };
    const leftPaw = addPaintedBone(scene, buildForeleg());
    const rightPaw = addPaintedBone(scene, buildForeleg());
    const headBone = scene.bone();
    scene.mesh(
      {
        bone: headBone,
      },
      (headBuilder) => {
        loftRings(
          headBuilder,
          [
            [4.1, 0.6, 1.1],
            [3.5, 0.5, 2.7],
            [1.8, 0.3, 4.1],
            [-0.2, 0.1, 4.6],
            [-2, -0.2, 4.2],
            [-3.4, -0.7, 3],
            [-4.3, -1.1, 1.7],
            [-4.7, -1.2, 0.5],
          ].map(([headY, headHeight, headWidth]) => ellipseRing([headY, headHeight, 0], [0, headWidth * 0.86, 0], [0, 0, headWidth], 20)),
          (share, angle, point: number[]) => [
            ...lerpColor(
              lerpColor(
                gingerColor,
                stripeColor,
                point[1] > 1.4 && point[0] > -2.6
                  ? clampUnit((Math.sin(point[2] * 2.6) - 0.1) * 3) * 0.85
                  : point[0] > 0.4
                    ? stripeAmount(point[0] * 2.2, 2) * 0.7
                    : 0,
              ),
              creamColor,
              clampUnit((-point[1] - 0.6) * 1.2) * clampUnit(-point[0] - 0.6),
            ),
            0.02,
          ],
        );
        for (const earSide of [-1, 1]) {
          addSphereShape(headBuilder, -4.3, -1.6, earSide * 1, 1.15, [...creamColor, 0.02], 12);
          loftRings(
            headBuilder,
            [
              ellipseRing([0.4, 2.9, earSide * 2.7], [0, 0, 1.55], [0.75, 0, 0], 8),
              ellipseRing([0.2, 4.7, earSide * 3.1], [0, 0, 0.95], [0.5, 0, 0], 8),
              ellipseRing([0, 6.6, earSide * 3.4], [0, 0, 0.06], [0.04, 0, 0], 8),
            ],
            () => [...gingerColor, 0.02],
          );
          loftRings(
            headBuilder,
            [
              ellipseRing([-0.42, 3.3, earSide * 2.75], [0, 0, 0.95], [0.2, 0, 0], 6),
              ellipseRing([-0.3, 5.6, earSide * 3.2], [0, 0, 0.06], [0.04, 0, 0], 6),
            ],
            () => innerEarColor,
          );
          for (let whisker = 0; whisker < 3; whisker++) {
            addTubePath(
              headBuilder,
              [
                [-4.6, -1.4 + whisker * 0.25, earSide * 1.6],
                [-5, -1.7 + whisker * 0.6, earSide * 4.2],
                [-4.4, -2.2 + whisker * 0.9, earSide * 6.2],
              ],
              [0.07, 0.06, 0.02],
              [0.95, 0.95, 0.9, 0],
              4,
            );
          }
        }
        addSphereShape(headBuilder, -5.3, -0.7, 0, 0.55, innerEarColor, 8, 0.8, 1, 1.3);
      },
    );
    const eyes = [-1, 1].map((eyeSide) => {
      const eyeBone = scene.bone();
      const pupilBone = scene.bone();
      scene.mesh(
        {
          bone: eyeBone,
        },
        (eyeBuilder) => addSphereShape(eyeBuilder, 0, 0, 0, 1.15, [0.95, 0.72, 0.1, 0.7], 14, 1, 0.55, 1),
      );
      scene.mesh(
        {
          bone: pupilBone,
        },
        (pupilBuilder) => addSphereShape(pupilBuilder, 0, 0, 0, 0.7, EYE_BLACK, 12, 1.35, 0.5, 0.75),
      );
      return {
        g: eyeSide,
        eyeBone,
        pupilBone,
      };
    });
    const noseBone = addPaintedBone(scene, (noseBuilder) =>
      addSphereShape(noseBuilder, 0, 0, 0, 1, [0.35, 0.05, 0.06, 0], 12, 1, 0.5, 1.1),
    );
    const TAIL_BONES = 9;
    const TAIL_SEGMENT = 3.1;
    const tail = createBoneChain(scene, TAIL_BONES, TAIL_SEGMENT);
    scene.mesh(
      {
        skin: tail.skin,
      },
      (tailBuilder) =>
        addTaperedTube(
          tailBuilder,
          [...Array(19)].map((unusedPoint, pointIndex) => [0, (pointIndex * TAIL_BONES * TAIL_SEGMENT) / 18, 0]),
          [...Array(19)].map((unusedRadius, radiusIndex) => (radiusIndex > 17 ? 0.7 : 1.75 - 0.03 * radiusIndex)),
          (share: number, angle, point: number[]) => [
            ...(share > 0.86 ? creamColor : lerpColor(gingerColor, stripeColor, clampUnit((Math.sin(point[1] * 1.5) - 0.1) * 3) * 0.9)),
            0.02,
          ],
          12,
        ),
    );
    const shipBone = addPaintedBone(scene, (shipBuilder) => {
      loftRings(
        shipBuilder,
        [
          [-3.1, 0.9, 0.1],
          [-2.6, 0.1, 0.7],
          [-1, -0.45, 1.15],
          [1, -0.45, 1.15],
          [2.6, 0.2, 0.7],
          [3.5, 1.1, 0.08],
        ].map(([hullX, hullY, hullHalfWidth]) => ellipseRing([hullX, hullY + 0.35, 0], [0, 0.55, 0], [0, 0, hullHalfWidth], 10)),
        () => shipGold,
      );
      for (const [mastX, mastHeight, sailWidth] of [
        [-1.5, 4.1, 1.5],
        [0.6, 5, 1.75],
        [2.1, 3.7, 1.1],
      ]) {
        shipBuilder.cylinder(
          mastX,
          0.4,
          0,
          [
            [0.11, 0],
            [0.07, mastHeight],
          ],
          shipGold,
          5,
        );
        for (const [sailY, sailScale] of [
          [1.2, 1],
          [2.7, 0.72],
        ]) {
          if (sailY < mastHeight - 0.6) {
            loftRings(
              shipBuilder,
              [
                ellipseRing([mastX + 0.1, sailY, 0], [0.12, 0, 0], [0, 0, sailWidth * sailScale * 1.1], 8),
                ellipseRing([mastX + 0.62, sailY + 0.7, 0], [0.14, 0, 0], [0, 0, sailWidth * sailScale], 8),
                ellipseRing([mastX + 0.15, sailY + 1.35, 0], [0.1, 0, 0], [0, 0, sailWidth * sailScale * 0.8], 8),
              ],
              () => [1, 0.78, 0.35, 0.12],
            );
          }
        }
      }
    });
    const sparklesBone = addAirBone(scene, (sparklesBuilder) => {
      for (let sparkIndex = 0; sparkIndex < 14; sparkIndex++) {
        const sparkAngle = hashBySeed(sparkIndex, 1) * 6.28;
        const sparkRadius = 3 + 3 * hashBySeed(sparkIndex, 2);
        const sparkHeight = -2 + 7 * hashBySeed(sparkIndex, 3);
        const sparkSize = 0.5 + 0.5 * hashBySeed(sparkIndex, 4);
        for (const [halfWidth, halfHeight] of [
          [sparkSize * 0.12, sparkSize],
          [sparkSize, sparkSize * 0.12],
        ]) {
          const quad = [
            [-halfWidth, 0],
            [0, -halfHeight],
            [halfWidth, 0],
            [0, halfHeight],
          ].map(([cornerX, cornerY]) =>
            sparklesBuilder.addVertex(
              [
                Math.cos(sparkAngle) * sparkRadius - Math.sin(sparkAngle) * cornerX,
                sparkHeight + cornerY,
                Math.sin(sparkAngle) * sparkRadius + Math.cos(sparkAngle) * cornerX,
              ],
              [0, 1, 0],
              [1, 0.85, 0.4, 1.95],
            ),
          );
          sparklesBuilder.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
        }
      }
    });
    const mineSign = createSpeechSign(scene, 'МОЁ', 9, 4);
    const snoreSigns = [0, 1, 2].map(() => {
      const snoreBone = scene.bone(HIDDEN_PLACE);
      const snoreTexture = scene.paintTexture(96, 96, (context, canvasSize: number) => {
        context.fillStyle = '#fff';
        context.font = '900 88px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.lineWidth = 10;
        context.strokeStyle = '#17181a';
        context.strokeText('Z', canvasSize / 2, canvasSize / 2 + 4);
        context.fillText('Z', canvasSize / 2, canvasSize / 2 + 4);
      });
      scene.panel(
        {
          bone: snoreBone,
          glow: 2,
        },
        2.6,
        2.6,
        snoreTexture,
      );
      return snoreBone;
    });
    let shipSpin = 0;
    let spinSpeed = 0;
    const unusedSpin = 0;
    return {
      loop: 1,
      tick(time: number, deltaTime: number) {
        const cycle = time < 0 ? 17 : time % 27;
        const unusedSound = (scene.sfx, 0);
        const breath = 0.5 + 0.5 * Math.sin((time < 0 ? 0 : time) * 1.6);
        const sleepiness = rampUpDown(cycle, 13.2, 15, 24.6, 26.4);
        const shiver = rampUpDown(cycle, 1, 1.4, 2.5, 2.8);
        const pawSwipe = (swipeStart: number) =>
          cycle > swipeStart && cycle < swipeStart + 1 ? Math.sin(Math.PI * Math.pow(clampUnit((cycle - swipeStart) / 0.85), 0.6)) : 0;
        const swipe = Math.max(pawSwipe(3), pawSwipe(5.1), pawSwipe(7));
        const yawn = rampUpDown(cycle, 10.2, 11.2, 12.2, 13.2);
        for (const chimeTime of [3.32, 5.42, 7.32]) {
          once(cycle, 'h' + chimeTime, chimeTime, () => {
            spinSpeed = (spinSpeed < 0 ? -1 : 1) * (420 + hashBySeed(chimeTime) * 200);
            playSceneSound(scene, 320, (sounds) => sounds.sub1('chime'));
          });
        }
        deltaTime = Math.min(0.1, deltaTime || 0);
        spinSpeed *= Math.exp(-deltaTime * 0.75);
        if (Math.abs(spinSpeed) < 30 && cycle > 12) {
          spinSpeed *= Math.exp(-deltaTime * 3);
        }
        shipSpin += spinSpeed * deltaTime;
        shipBone.set({
          x: 0,
          y: 71.1,
          z: 0,
          a: shipSpin,
          roll: 3 * Math.sin(shipSpin * DEGREE),
        });
        const spinShare = clampUnit((Math.abs(spinSpeed) - 60) / 200);
        sparklesBone.set(
          spinShare > 0.02
            ? {
                x: 0,
                y: 71,
                z: 0,
                a: shipSpin * 0.4,
              }
            : HIDDEN_PLACE,
        );
        setBoneFade(scene, sparklesBone, spinShare);
        const shake = shiver * Math.sin(cycle * 22) * 0.9;
        const chestScale = 1 + 0.018 * breath;
        torsoBone.set({
          x: 0,
          y: 34 * (1 - chestScale),
          z: shake * 0.5,
          scale: [1, chestScale, 1 + 0.02 * breath],
          roll: 0,
        });
        leftPaw.set({
          x: 7.2,
          y: 56.5,
          z: 3.4,
          roll: -6,
          pitch: -4,
          a: -22,
        });
        const pawAngle = lerp(8, lerp(-10, -78, swipe), 1 - sleepiness);
        rightPaw.set({
          x: 6.4,
          y: 59 + swipe * 1.5,
          z: -3.2,
          roll: pawAngle + (sleepiness > 0.5 ? 0 : 4 * Math.sin(cycle * 2) * (1 - swipe)),
          a: 18 * (1 - swipe) + 6,
        });
        const headY = 65.4 + 0.3 * breath - sleepiness * 4.2;
        const headZ = 7.2 + swipe * 0.8 - sleepiness * 1.2;
        const headPitch = lerp(24, -6, sleepiness) + yawn * 16;
        const headMatrix = poseMatrix({
          x: headZ,
          y: headY,
          z: -sleepiness * 1.2,
          roll: -headPitch,
          pitch: sleepiness * 20 + (cycle > 8.4 && cycle < 10 ? 16 * Math.sin((cycle - 8.4) * 3.9) : 0),
        });
        headBone.set(headMatrix);
        const eyeOpen = (1 - sleepiness) * (1 - yawn) * (fract(cycle * 0.31) > 0.95 ? 0.1 : 1);
        const pupilWidth = cycle > 1 && cycle < 8.4 ? 1.15 : 0.8;
        for (const { g: eyeSide, eyeBone, pupilBone } of eyes) {
          eyeBone.set(
            headMatrix.clone().multiply(
              poseMatrix({
                x: -3.15,
                y: 0.75,
                z: eyeSide * 1.95,
                a: eyeSide * -18,
                scale: [1, Math.max(0.12, eyeOpen), 1],
              }),
            ),
          );
          pupilBone.set(
            eyeOpen < 0.3
              ? HIDDEN_PLACE
              : headMatrix.clone().multiply(
                  poseMatrix({
                    x: -3.45,
                    y: 0.75,
                    z: eyeSide * 2.02,
                    a: eyeSide * -18,
                    scale: [1, eyeOpen, pupilWidth],
                  }),
                ),
          );
        }
        noseBone.set(
          yawn > 0.03
            ? headMatrix.clone().multiply(
                poseMatrix({
                  x: -4.4,
                  y: -2 - yawn * 0.6,
                  z: 0,
                  scale: [1.3, 0.3 + 2.1 * yawn, 1.4],
                }),
              )
            : HIDDEN_PLACE,
        );
        const tailPath = [];
        const wagStrength = sleepiness > 0.5 ? 0.5 : 1 + shiver * 1.4;
        const wagTime = time < 0 ? 0 : time;
        for (let jointIndex = 0; jointIndex <= TAIL_BONES; jointIndex++) {
          const jointShare = jointIndex / TAIL_BONES;
          tailPath.push([
            15.6 + 3.2 * Math.sin(jointShare * 2.4) + 1.4 * jointShare * Math.sin(wagTime * 1.1 - jointIndex * 0.5) * wagStrength,
            37.5 - jointShare * 24 + 5.5 * Math.pow(jointShare, 4) * (1 + 0.5 * Math.sin(wagTime * 1.7)),
            6.5 * jointShare * jointShare * Math.sin(wagTime * 1.35 - jointIndex * 0.38) * wagStrength,
          ]);
        }
        tail.set(tailPath, [0, 0, 1]);
        mineSign.show(3, 75.6, 0, rampUpDown(cycle, 7.9, 8.2, 10, 10.4));
        snoreSigns.forEach((snoreBone, snoreIndex) => {
          const snorePhase = fract((cycle + snoreIndex * 1.1) / 3.3);
          snoreBone.set(
            sleepiness > 0.6
              ? {
                  x: 9 + snorePhase * 4,
                  y: 70 + snorePhase * 9,
                  z: -3 - snorePhase * 2,
                  scale: 0.4 + snorePhase * 0.9,
                  a: yawToPlayer(scene, 9, -3),
                }
              : HIDDEN_PLACE,
          );
        });
      },
    };
  },
};

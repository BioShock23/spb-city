import {
  EYE_BLACK,
  SPLASH_COLOR,
  addAirBone,
  addPaintedBone,
  createBigSplash,
  createBoneChain,
  createFoamRing,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  hashBySeed,
  lerpColor,
  lerpPoint,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { Vector3 } from 'three';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { BoneChain } from '../giant-scene-kit.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

export const neptunScene: Scene = {
  id: 'neptun',
  win: 0,
  title: 'Нептун и закрытая дамба',
  words: 'нептун дамба наводнение залив шлагбаум стадион волна трезубец',
  x: -5735,
  y: 3365,
  yaw: 0,
  z: -2.2,
  see: 1400,
  near: 620,
  r: 260,
  size: 120,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(-5731, 3490, -5735, 3365, 9),
  note: 'Дамба закрывается от наводнений с 2011 года. Кто-то ведь приходит, а ему закрыто',
  build(scene) {
    const once = createOnceTrigger();
    const skinColor = [0.36, 0.58, 0.55];
    const shadowColor = [0.2, 0.4, 0.4];
    const beardColor = [0.72, 0.82, 0.78];
    const goldColor = linearColor('#d9a52a', 0.13);
    const scaleShade = (point: number[]) => 0.86 + 0.2 * ((Math.floor(point[1] * 1.1) + Math.floor(Math.atan2(point[2], point[0]) * 3.4)) % 2);
    const bodyBone = scene.bone();
    const headBone = scene.bone();
    scene.mesh(
      {
        bone: bodyBone,
      },
      (bodyBuilder) => {
        loftRings(
          bodyBuilder,
          [
            [-14, 9, 7.4],
            [-6, 8.4, 6.6],
            [0, 7.8, 5.8],
            [5, 7.9, 5.5],
            [10, 9.3, 5.9],
            [14, 10.2, 5.8],
            [17.4, 8.6, 4.8],
            [19.6, 4.4, 3.6],
            [21.6, 2.7, 2.7],
            [23.5, 2.5, 2.6],
          ].map(([torsoY, torsoWidth, torsoDepth]) => ellipseRing([0, torsoY, 0], [torsoWidth, 0, 0], [0, 0, torsoDepth], 24)),
          (share, angle: number, point: number[]) => {
            const front = Math.sin(angle);
            const chestShade =
              front > 0 && point[1] > 9 && point[1] < 14
                ? 0.12 * clampUnit(Math.abs(point[0]) / 3) * clampUnit((13.4 - point[1]) * 0.6)
                : 0;
            return point[1] < 2.6
              ? [...skinColor.map((unusedChannel, channelIndex) => [0.1, 0.42, 0.4][channelIndex] * scaleShade(point) * 1.15), 0.13]
              : [
                  ...lerpColor(
                    skinColor,
                    shadowColor,
                    clampUnit(
                      0.35 * (point[1] < 8 ? Math.abs(Math.sin(point[1] * 1.5)) * 0.5 : 0) +
                        (Math.abs(point[0]) < 0.5 && front > 0 ? 0.5 : 0) +
                        chestShade * 3,
                    ),
                  ),
                  0.05,
                ];
          },
        );
        for (let dripIndex = 0; dripIndex < 26; dripIndex++) {
          const dripAngle = (dripIndex / 26) * 2 * Math.PI;
          const dripX = Math.cos(dripAngle) * 8.3;
          const dripZ = Math.sin(dripAngle) * 6.4;
          const dripLength = 3 + 3 * hashBySeed(dripIndex);
          addTubePath(
            bodyBuilder,
            [
              [dripX, 3.4, dripZ],
              [dripX * 1.06, 1.6, dripZ * 1.06],
              [dripX * 1.05 + Math.sin(dripIndex), 3 - dripLength, dripZ * 1.05],
            ],
            [0.55, 0.5, 0.12],
            [0.08, 0.26 + 0.1 * hashBySeed(dripIndex, 3), 0.1, 0.05],
            5,
          );
        }
      },
    );
    scene.mesh(
      {
        bone: headBone,
      },
      (headBuilder) => {
        loftRings(
          headBuilder,
          [
            [-1, 2.6, 2.7],
            [0.6, 3.2, 3.5],
            [2.6, 3.5, 3.9],
            [4.8, 3.4, 3.7],
            [6.4, 2.8, 3],
            [7.4, 1.4, 1.5],
            [7.7, 0.1, 0.1],
          ].map(([headY, headWidth, headDepth]) => ellipseRing([0, headY, 0], [headWidth, 0, 0], [0, 0, headDepth], 20)),
          () => [...skinColor, 0.05],
        );
        for (const faceSide of [-1, 1]) {
          addSphereShape(headBuilder, faceSide * 1.35, 3.9, 3.35, 0.78, [0.95, 0.95, 0.88, 0.1], 10, 0.7);
          addSphereShape(headBuilder, faceSide * 1.3, 3.9, 3.95, 0.36, EYE_BLACK, 8);
          addTubePath(
            headBuilder,
            [
              [faceSide * 0.5, 4.95, 3.75],
              [faceSide * 1.5, 5.3, 3.6],
              [faceSide * 2.6, 4.8, 2.9],
            ],
            [0.3, 0.45, 0.2],
            [...beardColor, 0],
            6,
          );
          addTubePath(
            headBuilder,
            [
              [faceSide * 0.2, 1.75, 3.95],
              [faceSide * 1.7, 1.5, 3.9],
              [faceSide * 3.1, 0.6, 3.1],
            ],
            [0.5, 0.55, 0.12],
            [...beardColor, 0],
            7,
          );
        }
        loftRings(
          headBuilder,
          [
            [4.3, 0.35, 3.5],
            [3, 0.6, 4.3],
            [2.2, 0.85, 4.2],
            [1.9, 0.3, 3.7],
          ].map(([noseY, noseSize, noseZ]) => ellipseRing([0, noseY, noseZ], [noseSize, 0, 0], [0, 0, noseSize], 8)),
          () => [...lerpColor(skinColor, [0.8, 0.35, 0.3], 0.25), 0.05],
        );
        for (let beardIndex = 0; beardIndex < 17; beardIndex++) {
          const beardAngle = (beardIndex / 16 - 0.5) * Math.PI * 1.15;
          const beardX = Math.sin(beardAngle) * 3.4;
          const beardZ = Math.cos(beardAngle) * 3.5;
          const beardLength = 9 - 4.6 * Math.abs(beardIndex / 8 - 1) + hashBySeed(beardIndex) * 1.4;
          addTubePath(
            headBuilder,
            [
              [beardX * 0.95, 1.3, beardZ],
              [beardX * 1.1, -1.5, beardZ + 1.1],
              [beardX * 0.95 + 0.5 * Math.sin(beardIndex * 2), -beardLength * 0.6, beardZ + 1.2],
              [beardX * 0.6 + 0.8 * Math.sin(beardIndex * 2.3), -beardLength, beardZ + 0.6],
            ],
            [0.85, 0.95, 0.7, 0.12],
            [...lerpColor(beardColor, [0.5, 0.68, 0.64], hashBySeed(beardIndex, 2)), 0],
            6,
          );
        }
        for (let hairIndex = 0; hairIndex < 13; hairIndex++) {
          const hairAngle = Math.PI * 0.62 + (hairIndex / 12) * Math.PI * 0.76 * 2 * 0.98 - 0.2;
          const hairX = Math.cos(hairAngle + Math.PI / 2) * 3.5;
          const hairZ = Math.sin(hairAngle + Math.PI / 2) * 3.5;
          if (!(hairZ > 1.8)) {
            addTubePath(
              headBuilder,
              [
                [hairX * 0.8, 6.3, hairZ * 0.8],
                [hairX * 1.08, 3.6, hairZ * 1.08],
                [hairX * 1.2, 0, hairZ * 1.25],
                [hairX * 1.25, -3.6, hairZ * 1.4],
              ],
              [0.7, 1, 0.95, 0.15],
              [...lerpColor(beardColor, [0.5, 0.68, 0.64], hashBySeed(hairIndex, 4)), 0],
              6,
            );
          }
        }
      },
    );
    const crownBone = addPaintedBone(scene, (crownBuilder) => {
      crownBuilder.loft(
        [
          [0, 3.35, 3.5],
          [1.1, 3.5, 3.65],
          [1.1, 3.2, 3.35],
          [0, 3.1, 3.2],
        ].map(([crownY, crownWidth, crownDepth]) => ellipseRing([0, crownY, 0], [crownWidth, 0, 0], [0, 0, crownDepth], 20)),
        goldColor,
        0,
      );
      for (let spikeIndex = 0; spikeIndex < 9; spikeIndex++) {
        const spikeAngle = (spikeIndex / 9) * 2 * Math.PI;
        crownBuilder.cylinder(
          Math.cos(spikeAngle) * 3.35,
          0.9,
          Math.sin(spikeAngle) * 3.5,
          [
            [0.62, 0],
            [0.05, 2.5],
          ],
          goldColor,
          5,
        );
        addSphereShape(
          crownBuilder,
          Math.cos(spikeAngle) * 3.3,
          3.5,
          Math.sin(spikeAngle) * 3.45,
          0.34,
          spikeIndex % 2 ? [0.8, 0.1, 0.15, 0.7] : [0.1, 0.5, 0.9, 0.7],
          7,
        );
      }
    });
    const ARM_BONES = 8;
    const ARM_SEGMENT = 2.1;
    const arms = [0, 1].map(() => {
      const armChain = createBoneChain(scene, ARM_BONES, ARM_SEGMENT);
      scene.mesh(
        {
          skin: armChain.skin,
        },
        (armBuilder) => {
          loftRings(
            armBuilder,
            [
              [0, 2.9],
              [2, 2.7],
              [4.5, 2.1],
              [7.6, 1.75],
              [9.6, 1.95],
              [12.4, 1.4],
              [14.2, 1.25],
              [15.2, 1.9],
              [16.8, 1.7],
              [17.4, 0.4],
            ].map(([armY, armRadius]) => ellipseRing([0, armY, 0], [armRadius, 0, 0], [0, 0, armRadius * 0.92], 12)),
            (share, angle, point: number[]) => [...lerpColor(skinColor, shadowColor, point[1] > 8 && point[1] < 9.6 ? 0.3 : 0), 0.05],
          );
          loftRings(
            armBuilder,
            [
              [12.2, 1.6],
              [12.5, 1.85],
              [13.4, 1.85],
              [13.7, 1.6],
            ].map(([braceletY, braceletRadius]) => ellipseRing([0, braceletY, 0], [braceletRadius, 0, 0], [0, 0, braceletRadius], 12)),
            () => goldColor,
          );
          for (let fingerIndex = 0; fingerIndex < 4; fingerIndex++) {
            addTubePath(
              armBuilder,
              [
                [(fingerIndex - 1.5) * 0.75, 16.4, 0.4],
                [(fingerIndex - 1.5) * 0.85, 18.2, 0.6],
                [(fingerIndex - 1.5) * 0.8, 19.1, 1.3],
              ],
              [0.5, 0.45, 0.3],
              [...skinColor, 0.05],
              6,
            );
          }
        },
      );
      return armChain;
    });
    const tridentBone = addPaintedBone(scene, (tridentBuilder) => {
      tridentBuilder.cylinder(
        0,
        -17,
        0,
        [
          [0.5, 0],
          [0.42, 32],
        ],
        goldColor,
        8,
      );
      tridentBuilder.box(0, 14.8, 0, 6.6, 0.8, 0.8, goldColor);
      for (const prongX of [-3, 0, 3]) {
        tridentBuilder.cylinder(
          prongX,
          15,
          0,
          [
            [0.42, 0],
            [0.34, prongX ? 4.4 : 6],
          ],
          goldColor,
          7,
        );
        tridentBuilder.cylinder(
          prongX,
          prongX ? 19.2 : 20.8,
          0,
          [
            [0.95, 0],
            [0.02, 2.4],
          ],
          goldColor,
          6,
        );
      }
    });
    const waveBone = scene.bone(HIDDEN_PLACE);
    scene.mesh(
      {
        bone: waveBone,
      },
      (waveBuilder) => {
        const waveRings = [];
        for (let waveIndex = 0; waveIndex <= 24; waveIndex++) {
          const across = (waveIndex / 24) * 2 - 1;
          const swell = Math.pow(1 - across * across, 0.8);
          const depthScale = 0.75 + 0.25 * swell;
          waveRings.push(
            [
              [0, -0.4, 9 * depthScale],
              [0, 0.3 * swell, 6 * depthScale],
              [0, 0.62 * swell, 3.6 * depthScale],
              [0, 0.9 * swell, 3.2 * depthScale],
              [0, 1 * swell, 4.6 * depthScale],
              [0, 0.97 * swell, 5.6 * depthScale],
              [0, 1.08 * swell, 3.9 * depthScale],
              [0, 1.04 * swell, 1.2 * depthScale],
              [0, 0.7 * swell, -3 * depthScale],
              [0, 0.25 * swell, -8 * depthScale],
              [0, -0.4, -13 * depthScale],
            ].map(([waveX, waveY, waveZ]) => [across, waveY + 0.04 * Math.sin(waveIndex * 1.7) * swell, waveZ]),
          );
        }
        loftRings(waveBuilder, waveRings, (share, angle, point: number[]) => [
          ...lerpColor([0.025, 0.12, 0.15], [0.16, 0.42, 0.44], clampUnit(point[1] * 1.1 - 0.2)),
          0.14,
        ]);
      },
    );
    const foamCrest = addAirBone(scene, (crestBuilder) => {
      for (let crestIndex = 0; crestIndex < 34; crestIndex++) {
        const across = ((crestIndex / 33) * 2 - 1) * 0.96;
        const swell = Math.pow(1 - across * across, 0.8);
        crestBuilder.cylinder(
          across,
          0.86 * swell + 0.05 * hashBySeed(crestIndex),
          4.5 * (0.75 + 0.25 * swell),
          [
            [0, 0],
            [0.045, 0.05 * swell + 0.01],
            [0.04, 0.16 * swell + 0.01],
            [0, 0.22 * swell + 0.02],
          ],
          [...SPLASH_COLOR, 0.75],
          6,
          1,
          34,
        );
      }
    });
    const foamRing = createFoamRing(scene, 19);
    const bigSplash = createBigSplash(scene, 17, 20, 120);
    const gateBone = scene.bone();
    scene.mesh(
      {
        bone: gateBone,
      },
      (gateBuilder) => {
        gateBuilder.box(0, -0.6, 0, 15, 1.6, 8, linearColor('#6b6f74'));
        for (let stripeIndex = 0; stripeIndex < 8; stripeIndex++) {
          gateBuilder.box(-6.6 + stripeIndex * 1.88, -0.1, 4.02, 1, 1, 0.1, linearColor(stripeIndex % 2 ? '#f2c21c' : '#15161a'));
        }
        gateBuilder.box(-4.2, 1, -1, 4.6, 5, 4.4, linearColor('#e9e4d6'));
        gateBuilder.box(-4.2, 6, -1, 5.4, 0.4, 5.2, linearColor('#c4121a'));
        gateBuilder.box(-4.2, 3.2, 1.24, 3.2, 1.8, 0.1, [0.03, 0.05, 0.07, 0.3]);
        gateBuilder.box(-1.86, 3.2, -1, 0.1, 1.8, 2.6, [0.03, 0.05, 0.07, 0.3]);
        gateBuilder.box(0.6, 1, 1.6, 1.1, 2.6, 1.1, linearColor('#c4121a'));
        for (const lampSide of [-1, 1]) {
          addSphereShape(gateBuilder, -4.2 + lampSide * 1.7, 6.8, -1, 0.35, [1, 0.25, 0.1, 0.95], 8);
        }
      },
    );
    const barrierBone = addPaintedBone(scene, (barrierBuilder) => {
      for (let segmentIndex = 0; segmentIndex < 10; segmentIndex++) {
        barrierBuilder.box(1.2 + segmentIndex * 2.2, -0.3, 0, 2.2, 0.6, 0.4, linearColor(segmentIndex % 2 ? '#ffffff' : '#c4121a'));
      }
    });
    for (const signSide of [1, -1]) {
      addSignPanel(
        scene,
        {
          bone: gateBone,
          x: -4.2,
          y: 6.5,
          z: signSide > 0 ? 1.5 : 1.42,
          a: signSide > 0 ? 0 : 180,
        },
        9.6,
        2.6,
        `\u0414\u0410\u041C\u0411\u0410
\u0417\u0410\u041A\u0420\u042B\u0422\u0410`,
        {
          background: '#c4121a',
          textColor: '#fff',
          pixelsPerMeter: 50,
        },
      );
    }
    const guard = scene.man({
      top: '#2b3f6b',
      pants: '#1a2338',
      hat: 'police',
      hatc: '#1a2338',
      fat: 0.8,
      height: 4,
      coat: 1,
      phone: 1,
      solid: false,
    });
    const openUpSign = createSpeechSign(scene, 'ОТКРЫВАЙ!', 9, 3);
    const closedSign = createSpeechSign(
      scene,
      `\u041C\u0415\u0421\u0422 \u041D\u0415\u0422.
\u041F\u0420\u0418\u0425\u041E\u0414\u0418\u0422\u0415 \u041E\u0421\u0415\u041D\u042C\u042E`,
      9,
      3.4,
    );
    const againSign = createSpeechSign(scene, 'ОПЯТЬ?..', 7, 2.8);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? -1 : time % 36;
        const emerge = smoothStepPose(cycle, 0.6, 4.6) * (1 - smoothStepPose(cycle, 26.5, 31));
        const waveRise = smoothStepPose(cycle, 1.2, 5.5) * (1 - smoothStepPose(cycle, 14.2, 15.1));
        const sulk = smoothStepPose(cycle, 15.6, 17) * (1 - smoothStepPose(cycle, 30.5, 31));
        const bodyY = lerp(-31, -2.6, emerge) + 0.35 * Math.sin(clock * 0.9) * emerge;
        const shout = smoothStepPose(cycle, 9, 10) * (1 - smoothStepPose(cycle, 13.6, 14.2));
        const knock = cycle > 5.4 && cycle < 8.4 ? Math.pow(Math.abs(Math.sin((cycle - 5.4) * Math.PI)), 3) : 0;
        const bodyMatrix = poseMatrix({
          x: 0,
          y: bodyY,
          z: -11,
          pitch: 4 + shout * 7 + sulk * 3 + knock * 2,
          a: 3 * Math.sin(clock * 0.4),
        });
        bodyBone.set(bodyMatrix);
        const headMatrix = bodyMatrix.clone().multiply(
          poseMatrix({
            y: 22.6,
            z: 0.6,
            pitch: shout * 14 + sulk * 26 - emerge * 4,
            a: cycle > 10 && cycle < 13 ? 14 * Math.sin((cycle - 10) * 2.1) : 0,
            roll: sulk * 7,
          }),
        );
        headBone.set(headMatrix);
        const sinceWave = cycle - 14.5;
        const crownFloats = cycle > 30.2;
        crownBone.set(
          crownFloats
            ? {
                x: 4 + 1.2 * (cycle - 30.2),
                y: -0.5 + 0.4 * Math.sin(clock * 2),
                z: -2,
                roll: 16 + 5 * Math.sin(clock * 1.6),
                a: cycle * 20,
              }
            : cycle < 0.6
              ? HIDDEN_PLACE
              : headMatrix.clone().multiply(
                  poseMatrix({
                    y: 5.9,
                    roll: sinceWave > 0 ? 11 : 0,
                    x: sinceWave > 0 ? 0.6 : 0,
                  }),
                ),
        );
        const onBody = (localX: number, localY: number, localZ: number) => {
          const bodyPoint = new Vector3(localX, localY, localZ).applyMatrix4(bodyMatrix);
          return [bodyPoint.x, bodyPoint.y, bodyPoint.z];
        };
        const bendArm = (armChain: BoneChain, startPoint: number[], endPoint: number[], elbowPoint: number[], sideHint: number[]) => {
          const spine = [];
          for (let jointIndex = 0; jointIndex <= ARM_BONES; jointIndex++) {
            const share = jointIndex / ARM_BONES;
            const rest = 1 - share;
            spine.push([
              rest * rest * startPoint[0] + 2 * rest * share * elbowPoint[0] + share * share * endPoint[0],
              rest * rest * startPoint[1] + 2 * rest * share * elbowPoint[1] + share * share * endPoint[1],
              rest * rest * startPoint[2] + 2 * rest * share * elbowPoint[2] + share * share * endPoint[2],
            ]);
          }
          armChain.set(spine, sideHint);
        };
        if (cycle < 0 || emerge < 0.01) {
          for (const armChain of arms) {
            armChain.off();
          }
          tridentBone.set(HIDDEN_PLACE);
          if (!crownFloats) {
            headBone.set(HIDDEN_PLACE);
            bodyBone.set(HIDDEN_PLACE);
          }
        } else {
          const fistY = bodyY + 16 - knock * 3 + sinceWave * 0;
          const tridentPos = [-14.5, lerp(fistY + 6 * (1 - shout) * (1 - sulk), bodyY + 13, sulk), -4];
          bendArm(arms[0], onBody(-8.4, 15.6, 0), [tridentPos[0], tridentPos[1] - 1, tridentPos[2]], onBody(-16, 9, 2), [0, 0, 1]);
          tridentBone.set({
            x: tridentPos[0],
            y: tridentPos[1] + 3 - knock * 3,
            z: tridentPos[2] + 1.6,
            roll: 4 - sulk * 12,
            pitch: shout * 4,
          });
          const scratch = rampUpDown(cycle, 10, 10.8, 13, 13.6);
          const restHand = onBody(10, 4, 6);
          const knockHand = [9, 5 + 4 * (1 - knock), 8];
          const scratchHand = [
            headMatrix.elements[12] + 4.4 + 0.6 * Math.sin(cycle * 9) * scratch,
            headMatrix.elements[13] + 5.5,
            headMatrix.elements[14] + 1,
          ];
          let freeHand = lerpPoint(restHand, knockHand, rampUpDown(cycle, 4.8, 5.4, 8.4, 9));
          freeHand = lerpPoint(freeHand, scratchHand, Math.max(scratch, sulk * 0));
          bendArm(arms[1], onBody(8.4, 15.6, 0), freeHand, onBody(16.5, 8 + 4 * scratch, 3), [0, 0, 1]);
        }
        const waveZ = -24 - (1 - waveRise) * 9 + ((cycle > 14.2) as boolean, 0);
        const unusedSplash = sinceWave > -0.5 && sinceWave < 0.4;
        waveBone.set(
          waveRise > 0.02
            ? {
                x: 0,
                y: -0.4,
                z: waveZ + smoothStepPose(cycle, 13.6, 14.7) * 12,
                scale: [62, 24 * waveRise, 1.45],
              }
            : HIDDEN_PLACE,
        );
        foamCrest.set(
          waveRise > 0.05
            ? {
                x: 0,
                y: -0.4,
                z: waveZ + smoothStepPose(cycle, 13.6, 14.7) * 12,
                scale: [62, 24 * waveRise, 1.45],
              }
            : HIDDEN_PLACE,
        );
        setBoneFade(scene, foamCrest, waveRise);
        bigSplash.at(0, -10, sinceWave);
        foamRing.at(0, -11, emerge * (0.8 + 0.2 * Math.sin(clock * 2)));
        once(cycle, 'k1', 5.9, () => playSceneSound(scene, 560, (knockSounds1) => knockSounds1.bump(1)));
        once(cycle, 'k2', 6.9, () => playSceneSound(scene, 560, (knockSounds2) => knockSounds2.bump(1)));
        once(cycle, 'k3', 7.9, () => playSceneSound(scene, 560, (knockSounds3) => knockSounds3.bump(1)));
        once(cycle, 'w', 14.5, () => {
          splashAt(scene, 0, -6, 16, 16, 3, 14);
          playSceneSound(scene, 600, (waveSounds) => {
            waveSounds.boom(20);
            waveSounds.boom(60);
          });
        });
        once(cycle, 'r', 1.4, () => {
          splashAt(scene, 0, -11, 12, 9, 2.4, 9);
          playSceneSound(scene, 600, (riseSounds) => riseSounds.boom(60));
        });
        once(cycle, 's', 27.6, () => splashAt(scene, 0, -11, 8, 9, 1.4, 8));
        const gateBob =
          0.25 * Math.sin(clock * 1.2) +
          0.35 * knock * Math.sin(cycle * 12) +
          (sinceWave > 0 && sinceWave < 5 ? 1.3 * Math.exp(-sinceWave * 0.7) * Math.sin(sinceWave * 4) : 0);
        const gateMatrix = poseMatrix({
          x: 9,
          y: gateBob,
          z: 15,
          a: -8,
          roll: gateBob * 3,
        });
        gateBone.set(gateMatrix);
        const barrierShake = knock > 0.5 ? 0.6 * Math.sin(cycle * 30) : 0;
        barrierBone.set(
          gateMatrix.clone().multiply(
            poseMatrix({
              x: 0.6,
              y: 3.7,
              z: 1.6,
              roll: lerp(0, 3, 0) + barrierShake,
            }),
          ),
        );
        const guardPoint = new Vector3(-0.9, 1, 2.6).applyMatrix4(gateMatrix);
        const guardWaves = rampUpDown(cycle, 9, 9.6, 14, 14.6);
        guard.at(guardPoint.x, guardPoint.z, -172 + (cycle > 14.4 && cycle < 17 ? 172 : 0), guardPoint.y).pose(
          cycle > 14.4 && cycle < 17
            ? composePose('squat', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead))
            : blendPoses(
                blendPoses(
                  {
                    ...composePose('relax', 0, handPoses.toLeftHand(handPoses.jacketPocketGrip)),
                    head: [-30 * emerge, 0, 0],
                  },
                  {
                    ...composePose('relax', handPoses.handOnHip, {
                      ...handPoses.toLeftHand(handPoses.stopHand),
                      handPoint: [0.16 + 0.05 * Math.sin(cycle * 7), 1.44, 0.5],
                    }),
                    head: [-34, 8 * Math.sin(cycle * 7), 0],
                  },
                  guardWaves,
                ),
                {
                  ...namedPoses.phone,
                },
                smoothStepPose(cycle, 19, 20) * (1 - smoothStepPose(cycle, 34, 35.5)),
              ),
        );
        const signAnchor: Vec3 = [headMatrix.elements[12], headMatrix.elements[13] + 15, headMatrix.elements[14]];
        openUpSign.show(...signAnchor, rampUpDown(cycle, 5, 5.4, 8.4, 8.8));
        closedSign.show(guardPoint.x + 2, guardPoint.y + 7.2, guardPoint.z, rampUpDown(cycle, 9.2, 9.6, 13.8, 14.2));
        againSign.show(...signAnchor, rampUpDown(cycle, 18, 18.5, 23, 23.6));
      },
    };
  },
};

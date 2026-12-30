import {
  addAirBone,
  addPaintedBone,
  addSoftPuff,
  addTaperedTube,
  attachToHand,
  createBoneChain,
  createOnceTrigger,
  createSpeechSign,
  gripOnShaft,
  hashBySeed,
  lerpColor,
  lerpPoint,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  twoHandGrip,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { Vector3 } from 'three';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { BoneChain } from '../giant-scene-kit.ts';

export const snegovikScene: Scene = {
  id: 'snegovik',
  win: 1,
  title: 'Снеговик размером с дом',
  words: 'снеговик великан нева лёд дворник лопата зима чих',
  x: -60,
  y: 414,
  yaw: 176,
  z: -2.2,
  see: 1200,
  seeg: 440,
  near: 420,
  r: 190,
  size: 70,
  lastShadowCascade: 1,
  from: viewpointToward(-52, 341, -60, 414, 13),
  note: 'По нормативу снег убирают за сутки. Про снег с глазами в нормативе ничего нет',
  build(scene) {
    const once = createOnceTrigger();
    const snowColor = [0.86, 0.9, 0.96];
    const snowShadow = [0.62, 0.72, 0.86];
    const coalColor = linearColor('#17181a', 0.05);
    const bodyBone = scene.bone();
    const headBone = scene.bone();
    const addSnowball = (builder: PropShape, centerY: number, radius: number, seed: number) =>
      loftRings(
        builder,
        [...Array(13)].map((unusedRing, ringIndex) => {
          const latitude = -Math.PI / 2 + (Math.PI * ringIndex) / 12;
          const ring = [];
          for (let i = 0; i < 26; i++) {
            const angle = (i / 26) * 2 * Math.PI;
            const lumpRadius = radius * (1 + 0.025 * Math.sin(angle * 5 + ringIndex + seed) + 0.02 * Math.sin(angle * 11 + ringIndex * 2));
            ring.push([
              Math.cos(angle) * Math.cos(latitude) * lumpRadius,
              centerY + Math.sin(latitude) * lumpRadius * 0.92,
              Math.sin(angle) * Math.cos(latitude) * lumpRadius,
            ]);
          }
          return ring;
        }),
        (share, angle, point: number[]) => [
          ...lerpColor(
            snowShadow,
            snowColor,
            clampUnit(0.45 + ((point[1] - centerY) / radius) * 0.5 + 0.12 * Math.sin(point[0] * 2 + point[2] * 3)),
          ),
          0,
        ],
      );
    scene.mesh(
      {
        bone: bodyBone,
      },
      (bodyBuilder) => {
        addSnowball(bodyBuilder, 8.2, 9.6, 1);
        addSnowball(bodyBuilder, 20.2, 7, 2);
        for (let buttonIndex = 0; buttonIndex < 4; buttonIndex++) {
          addSphereShape(bodyBuilder, 0, 14.6 + buttonIndex * 2.9, [6, 7.05, 6.9, 6.1][buttonIndex], 0.75, coalColor, 9);
        }
        addTaperedTube(
          bodyBuilder,
          [...Array(17)].map((unusedPoint, pointIndex) => {
            const angle = (pointIndex / 16) * 2 * Math.PI;
            return [Math.cos(angle) * 4.7, 25.8 + 0.4 * Math.sin(angle), Math.sin(angle) * 4.7];
          }),
          1.25,
          (share: number) => linearColor(Math.floor(share * 17) % 2 ? '#c4121a' : '#f4f2ea'),
          8,
        );
        addTaperedTube(
          bodyBuilder,
          [
            [2.6, 25.5, 4.6],
            [3.4, 21, 7],
            [3.9, 16.5, 7.4],
          ],
          [1.2, 1.35, 1.5],
          (share: number) => linearColor(Math.floor(share * 6) % 2 ? '#c4121a' : '#f4f2ea'),
          8,
        );
      },
    );
    scene.mesh(
      {
        bone: headBone,
      },
      (headBuilder) => {
        addSnowball(headBuilder, 4.6, 5, 3);
        for (const eyeSide of [-1, 1]) {
          addSphereShape(headBuilder, eyeSide * 1.75, 6, 4.35, 0.72, coalColor, 10);
        }
        addTaperedTube(
          headBuilder,
          [
            [0, 4.7, 4.4],
            [0, 4.8, 6.4],
            [0.2, 4.5, 9.4],
            [0.1, 4.3, 10.4],
          ],
          [0.95, 0.75, 0.35, 0.05],
          (share) => linearColor('#ee6c1a'),
          9,
        );
        for (let mouthIndex = 0; mouthIndex < 7; mouthIndex++) {
          const mouthAngle = (mouthIndex - 3) * 0.24;
          addSphereShape(
            headBuilder,
            Math.sin(mouthAngle) * 3.4,
            2.9 + 0.9 * (1 - Math.cos(mouthAngle * 1.6)) * 2.2,
            Math.cos(mouthAngle) * 4.45,
            0.34,
            coalColor,
            7,
          );
        }
        headBuilder.cylinder(
          0,
          8.6,
          -0.2,
          [
            [3.7, 0],
            [3.9, 0.4],
            [2.9, 5.2],
            [0, 5.2],
          ],
          linearColor('#7f8a92', 0.15),
          20,
        );
        headBuilder.cylinder(
          0,
          10,
          -0.2,
          [
            [3.72, 0],
            [3.6, 0.7],
          ],
          linearColor('#2f5bb7', 0.1),
          20,
        );
        addTubePath(
          headBuilder,
          [
            [-3.6, 9.4, 0],
            [-3.4, 7, 3.4],
            [0, 5.9, 4.9],
          ].map(([handleX, handleY, handleZ]) => [handleX, handleY + 1.6, handleZ - 1.4]),
          0.12,
          linearColor('#555555'),
          4,
        );
      },
    );
    const arms = [0, 1].map((armIndex) => {
      const armChain = createBoneChain(scene, 5, 2.9);
      scene.mesh(
        {
          skin: armChain.skin,
        },
        (armBuilder) => {
          const branchColor = linearColor('#4a3320');
          addTaperedTube(
            armBuilder,
            [
              [0, 0, 0],
              [0.2, 4, 0],
              [-0.1, 8, 0],
              [0.1, 11.6, 0],
              [0, 14.5, 0],
            ],
            [0.75, 0.62, 0.5, 0.42, 0.12],
            () => branchColor,
            7,
          );
          for (const [twigX, twigZ, twigY] of [
            [1.8, 0.2, 14.2],
            [-1.7, 0.3, 13.8],
            [0.3, 1.7, 13.9],
          ]) {
            addTaperedTube(
              armBuilder,
              [
                [0, 11.3, 0],
                [twigX * 0.6, 12.6, twigZ * 0.6],
                [twigX, twigY, twigZ],
              ],
              [0.36, 0.28, 0.06],
              () => branchColor,
              5,
            );
          }
        },
      );
      return armChain;
    });
    const janitor = scene.man({
      top: '#e8701a',
      vest: '#ffd21c',
      stripe: '#eee',
      hat: 'beanie',
      hatc: '#2f5bb7',
      fat: 0.8,
      height: 3,
      yawSign: 1,
      solid: false,
    });
    const shovelBone = addPaintedBone(scene, (shovelBuilder) => {
      shovelBuilder.cylinder(
        0,
        -0.7,
        0,
        [
          [0.022, 0],
          [0.022, 1.5],
        ],
        linearColor('#c39a63'),
        5,
      );
      shovelBuilder.box(0, -1.15, 0.04, 0.42, 0.5, 0.03, linearColor('#2f5bb7', 0.1));
    });
    const shovelPose = (swing: number) => {
      const mix = (from: number, to: number) => lerp(from, to, swing);
      return composePose(
        'relax',
        ...twoHandGrip(
          [mix(-0.14, -0.22), mix(1.18, 1.1), mix(0.31, 0.25)],
          [mix(-0.22, -0.66), mix(0.78, 0.1), mix(-0.58, -0.74)],
          -0.24,
          [0.2, -0.7, -0.6],
          [-0.2, 0.8, 0.5],
        ),
        {
          torso: [mix(34, 8), mix(0, 20), 0],
          dy: mix(-0.08, 0),
          leftKnee: mix(26, 10),
          rightKnee: mix(22, 4),
          leftLeg: [mix(22, 14), 5],
          rightLeg: [mix(-2, -10), 5],
        },
      );
    };
    const leanGrip = gripOnShaft(0, [-0.34, 1.2, 0.2], [0, 1, -0.08], [1, 0, 0.1]);
    const tossedSnow = [...Array(7)].map((unusedClod, clodIndex) =>
      addPaintedBone(scene, (clodBuilder) =>
        addSphereShape(clodBuilder, 0, 0, 0, 0.13 + 0.05 * hashBySeed(clodIndex), [...snowColor, 0], 6),
      ),
    );
    const snowHeap = addPaintedBone(scene, (heapBuilder) =>
      loftRings(
        heapBuilder,
        [
          [0, 1],
          [0.35, 0.86],
          [0.75, 0.5],
          [1, 0.1],
        ].map(([heapY, heapRadius]) => {
          const ring = [];
          for (let i = 0; i < 18; i++) {
            const angle = (i / 18) * 2 * Math.PI;
            ring.push([
              Math.cos(angle) * heapRadius * (1 + 0.1 * Math.sin(angle * 4)),
              heapY,
              Math.sin(angle) * heapRadius * (1 + 0.1 * Math.cos(angle * 3)),
            ]);
          }
          return ring;
        }),
        (share, angle, point: number[]) => [...lerpColor(snowShadow, snowColor, 0.4 + 0.6 * point[1]), 0],
      ),
    );
    const sneezeClods = [...Array(20)].map((unusedSneeze, sneezeIndex) =>
      addPaintedBone(scene, (sneezeBuilder) =>
        addSphereShape(sneezeBuilder, 0, 0, 0, 0.4 + 0.5 * hashBySeed(sneezeIndex), [...snowColor, 0], 7),
      ),
    );
    const snowClouds = [...Array(9)].map(() =>
      addAirBone(scene, (cloudBuilder) => {
        addSoftPuff(cloudBuilder, 0, 0, 0, 1.2, [0.9, 0.93, 0.98, 0.62], 12);
        addSoftPuff(cloudBuilder, 0.6, 0.2, 0.4, 0.85, [0.9, 0.93, 0.98, 0.58], 10);
      }),
    );
    const cleanUpSign = createSpeechSign(
      scene,
      `\u0423\u0411\u0420\u0410\u0422\u042C
\u0414\u041E \u0423\u0422\u0420\u0410?!`,
      7,
      2.6,
    );
    const inhaleSign = createSpeechSign(scene, 'А-А-А...', 10, 3.6);
    const sneezeSign = createSpeechSign(scene, 'АПЧХИ!', 12, 4.4);
    const blessYouSign = createSpeechSign(
      scene,
      `\u0411\u0423\u0414\u042C\u0422\u0415
\u0417\u0414\u041E\u0420\u041E\u0412\u042B`,
      7,
      2.6,
    );
    const JANITOR_X = 6;
    const JANITOR_Z = 27;
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? 0 : time % 34;
        const lookDown = smoothStepPose(cycle, 4.5, 6) * (1 - smoothStepPose(cycle, 8.6, 9.4));
        const inhale = smoothStepPose(cycle, 9.4, 11.6) * (1 - smoothStepPose(cycle, 11.75, 11.95));
        const sinceSneeze = cycle - 11.8;
        const recoil = sinceSneeze > 0 ? Math.exp(-sinceSneeze * 2.2) : 0;
        const bodyMatrix = poseMatrix({
          pitch: -inhale * 7 + (sinceSneeze > 0 ? recoil * 16 * Math.cos(sinceSneeze * 5) : 0),
          roll: 1.2 * Math.sin(clock * 0.7),
        });
        bodyBone.set(bodyMatrix);
        const headReturn = smoothStepPose(cycle, 20, 22.6);
        const seatedHead = bodyMatrix.clone().multiply(
          poseMatrix({
            y: 25.6,
            pitch: lookDown * 20 - inhale * 20,
            a: lookDown * -8 + 7 * Math.sin(clock * 0.5) * (1 - lookDown),
            roll: 3 * Math.sin(clock * 0.9) * (1 - lookDown),
          }),
        );
        let headMatrix = seatedHead;
        if (sinceSneeze > 0 && cycle < 23) {
          const flightTime = sinceSneeze;
          const flightX = -1 + -11 * (1 - Math.exp(-flightTime * 0.9));
          const flightZ = 6 + 19 * (1 - Math.exp(-flightTime * 1.2));
          const neckHeight = 25.6;
          const fallTime = Math.sqrt((neckHeight - 0.2) / 4.9 + 0.35);
          const fallY =
            flightTime < fallTime
              ? neckHeight + 3.4 * flightTime - 4.9 * flightTime * flightTime * 1.08
              : Math.abs(Math.sin((flightTime - fallTime) * 3.2)) * 5 * Math.exp(-(flightTime - fallTime) * 1.5);
          const headBaseY = Math.max(0, fallY) + 0.3;
          const rollShare = Math.min(1, flightTime / 3.4);
          const rollAngle = 360 * smoothStepPose(rollShare, 0, 1);
          const rolledMatrix = poseMatrix({
            x: flightX,
            y: headBaseY + 4.6,
            z: flightZ,
            pitch: rollAngle,
            roll: -14 * rollShare,
          }).multiply(
            poseMatrix({
              y: -4.6,
            }),
          );
          if (headReturn > 0) {
            const seatedElements = seatedHead.elements;
            const rolledElements = rolledMatrix.elements;
            const returnPoint = [
              lerp(rolledElements[12], seatedElements[12], headReturn),
              lerp(rolledElements[13], seatedElements[13], headReturn) + 9 * Math.sin(Math.PI * headReturn),
              lerp(rolledElements[14], seatedElements[14], headReturn) + 7 * Math.sin(Math.PI * headReturn),
            ];
            headMatrix = poseMatrix({
              x: returnPoint[0],
              y: returnPoint[1],
              z: returnPoint[2],
              roll: -14 * (1 - headReturn) + (cycle > 22.3 ? 10 * Math.sin((cycle - 22.3) * 8) : 0),
            });
          } else {
            headMatrix = rolledMatrix;
          }
        }
        headBone.set(headMatrix);
        once(time < 0 ? -1 : cycle, 's', 11.8, () =>
          playSceneSound(scene, 380, (sneezeSounds) => {
            sneezeSounds.boom(80);
            sneezeSounds.bump(1);
          }),
        );
        once(time < 0 ? -1 : cycle, 'h', 14.1, () => {
          splashAt(scene, headMatrix.elements[12], headMatrix.elements[14], 5, 4, 0, 6);
          playSceneSound(scene, 380, (landingSounds) => landingSounds.bump(1));
        });
        const onBody = (localX: number, localY: number, localZ: number) => {
          const bodyPoint = new Vector3(localX, localY, localZ).applyMatrix4(bodyMatrix);
          return [bodyPoint.x, bodyPoint.y, bodyPoint.z];
        };
        const headGrip = [headMatrix.elements[12], headMatrix.elements[13] + 4, headMatrix.elements[14]];
        const carrying = cycle > 17.6 ? smoothStepPose(cycle, 18.4, 20) * (1 - smoothStepPose(cycle, 23.2, 24.6)) : 0;
        const bendArm = (armChain: BoneChain, side: number) => {
          const shoulder = onBody(side * 6.4, 21.5, 0);
          const handPoint = lerpPoint(
            lerpPoint(onBody(side * 16, 27 + 2 * Math.sin(clock * 1.1 + side), 3), onBody(side * 3, 29, 7), inhale),
            [headGrip[0] + side * 5.4, headGrip[1], headGrip[2]],
            carrying,
          );
          const elbowPoint = onBody(side * 13, 20, 3);
          const spine = [];
          for (let jointIndex = 0; jointIndex <= 5; jointIndex++) {
            const share = jointIndex / 5;
            spine.push(lerpPoint(lerpPoint(shoulder, elbowPoint, share), lerpPoint(elbowPoint, handPoint, share), share));
          }
          armChain.set(spine);
        };
        bendArm(arms[0], -1);
        bendArm(arms[1], 1);
        const isStartled = sinceSneeze > 0.35 && cycle < 18;
        const calmDown = smoothStepPose(cycle, 17.4, 18.6);
        const isShovelling = cycle < 4.4 || cycle > 27 ? 1 : 0;
        const shovelPhase = fract(cycle * 0.7);
        const heapAmount = sinceSneeze > 0.3 ? smoothStepPose(sinceSneeze, 0.3, 0.8) * (1 - smoothStepPose(cycle, 29, 33)) : 0;
        janitor
          .at(JANITOR_X, JANITOR_Z, isShovelling ? 200 : 190, isStartled ? -1.5 * (1 - calmDown) : sinceSneeze > 0.35 ? 0 * calmDown : 0)
          .pose(
            isShovelling
              ? shovelPose(smoothStepPose(shovelPhase < 0.5 ? shovelPhase * 2 : 2 - shovelPhase * 2, 0, 1))
              : composePose(
                  'relax',
                  leanGrip,
                  sinceSneeze > 0.35
                    ? handPoses.toLeftHand(cycle > 21 ? handPoses.handOnHip : handPoses.handOnHead)
                    : handPoses.toLeftHand(handPoses.shadeEyes),
                  {
                    head:
                      sinceSneeze > 0.35 ? [-30 * (cycle > 21 ? 1 : 0), 14 * Math.sin(cycle * 6) * (cycle < 21 ? 1 : 0), 0] : [-44, 0, 0],
                  },
                ),
          );
        attachToHand(shovelBone, janitor, 0, 1, 180);
        tossedSnow.forEach((clod, clodIndex) => {
          const clodTime = shovelPhase - 0.42 - clodIndex * 0.015;
          clod.set(
            isShovelling && clodTime > 0 && clodTime < 0.5
              ? {
                  x: JANITOR_X - 0.3 - clodTime * 7,
                  y: 0.9 + clodTime * 7 - clodTime * clodTime * 16,
                  z: JANITOR_Z - 0.4 - clodTime * 3 * (hashBySeed(clodIndex) - 0.3),
                }
              : HIDDEN_PLACE,
          );
        });
        snowHeap.set(
          heapAmount > 0.02
            ? {
                x: JANITOR_X,
                y: -0.3,
                z: JANITOR_Z,
                scale: [5.6, 1.55 * heapAmount, 4.6],
              }
            : HIDDEN_PLACE,
        );
        sneezeClods.forEach((sneezeClod, sneezeClodIndex) => {
          const clodAge = sinceSneeze - 0.05 - hashBySeed(sneezeClodIndex) * 0.4;
          if (clodAge < 0 || clodAge > 7) {
            return sneezeClod.set(HIDDEN_PLACE);
          }
          const throwAngle = (hashBySeed(sneezeClodIndex, 2) - 0.5) * 1.5;
          const throwSpeed = 9 + 13 * hashBySeed(sneezeClodIndex, 3);
          const clodX = JANITOR_X * 0.4 + Math.sin(throwAngle) * throwSpeed * Math.min(clodAge, 2.2);
          const clodZ = 9 + Math.cos(throwAngle) * throwSpeed * Math.min(clodAge, 2) * 0.8;
          const clodY = 22 + 3 * clodAge - 4.9 * clodAge * clodAge;
          sneezeClod.set({
            x: clodX,
            y: Math.max(0.25, clodY),
            z: clodZ,
            scale: clodAge > 5 ? 1 - (clodAge - 5) / 2.1 : 1,
          });
        });
        snowClouds.forEach((snowCloud, cloudIndex) => {
          const cloudAge = sinceSneeze - cloudIndex * 0.05;
          if (cloudAge < 0 || cloudAge > 4) {
            return snowCloud.set(HIDDEN_PLACE);
          }
          const cloudSpread = 1 - Math.exp(-cloudAge * 1.5);
          const cloudAngle = (cloudIndex - 4) * 0.2;
          snowCloud.set({
            x: Math.sin(cloudAngle) * 30 * cloudSpread,
            y: 29 - 19 * cloudSpread + 3 * Math.sin(cloudIndex),
            z: 7 + Math.cos(cloudAngle) * 30 * cloudSpread,
            scale: 2 + 6 * cloudSpread,
          });
          setBoneFade(scene, snowCloud, (1 - cloudAge / 4) * 1.1);
        });
        const janitorHead = janitor.head();
        cleanUpSign.show(janitorHead.x, janitorHead.y + 0.35, janitorHead.z, rampUpDown(cycle, 2.6, 3, 6.6, 7));
        blessYouSign.show(janitorHead.x, janitorHead.y + 0.35, janitorHead.z, rampUpDown(cycle, 24.6, 25, 28.6, 29));
        inhaleSign.show(
          headMatrix.elements[12],
          headMatrix.elements[13] + 15,
          headMatrix.elements[14],
          rampUpDown(cycle, 9.6, 10, 11.5, 11.7),
        );
        sneezeSign.show(
          headMatrix.elements[12],
          Math.max(24, headMatrix.elements[13] + 15),
          headMatrix.elements[14],
          rampUpDown(cycle, 11.8, 11.9, 13.6, 14),
        );
      },
    };
  },
};

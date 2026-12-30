import {
  BELOW_GROUND,
  RADIANS_PER_DEGREE,
  createSpeechBubble,
  fadeWindow,
  headingDegrees,
  mirrorHandPose,
  poseWithHands,
  sampleTrack,
  sceneHash,
  shiftHandPose,
  worldToActorSpace,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка: двое топят в реке подозрительный длинный мешок */
export const sackCarriersScene: Scene = {
  id: 'sack',
  title: 'Двое и мешок',
  words: 'мешок речка оккервиль кудрово ковёр',
  x: 10985,
  y: -2997.7,
  yaw: 180,
  near: 40,
  r: 32,
  clear: 8,
  from: [10987.4, -3002.1, 338, -6],
  note: 'Говорят, ковёр. Старый, до помойки не донесли. Почему такой длинный и почему оглядываются, уточнять как-то неловко.',
  build(stage) {
    const thinMan = stage.man({
      top: '#22242b',
      pants: '#1d2230',
      hat: 'beanie',
      hatc: '#101216',
      glove: '#b9a37a',
    });
    const fatMan = stage.man({
      top: '#3d4630',
      pants: '#23262e',
      fat: 0.55,
      hat: 'cap',
      hatc: '#2a2d36',
      glove: '#b9a37a',
      beard: 1,
    });
    const waterLevel = -2.35;
    const unusedDepth = -4.2;
    const sack = stage.bone();
    stage.mesh(
      {
        bone: sack,
      },
      (sackMesh) => {
        const plasticColor = [0.012, 0.012, 0.014, 0.1];
        const crossSection = (along: number, halfHeight: number, halfDepth: number) => {
          const ring = [];
          for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * 6.2832;
            ring.push([along, Math.cos(angle) * halfHeight - 0.02 * Math.abs(along), Math.sin(angle) * halfDepth]);
          }
          return ring;
        };
        sackMesh.loft(
          [
            crossSection(-1.12, 0.03, 0.05),
            crossSection(-1, 0.1, 0.13),
            crossSection(-0.7, 0.2, 0.25),
            crossSection(-0.3, 0.17, 0.2),
            crossSection(0.15, 0.21, 0.27),
            crossSection(0.55, 0.19, 0.24),
            crossSection(0.8, 0.13, 0.15),
            crossSection(0.98, 0.16, 0.17),
            crossSection(1.12, 0.05, 0.06),
          ],
          plasticColor,
          1,
        );
        for (const tapeAt of [-0.5, 0.36]) {
          sackMesh.loft([crossSection(tapeAt - 0.035, 0.205, 0.255), crossSection(tapeAt + 0.035, 0.205, 0.255)], [0.5, 0.5, 0.52, 0.1]);
        }
      },
    );
    const ripples = [0, 1, 2, 3].map(() => {
      const ripple = stage.bone(BELOW_GROUND);
      stage.mesh(
        {
          bone: ripple,
        },
        (rippleMesh) =>
          rippleMesh.cylinder(
            0,
            0,
            0,
            [
              [0.84, 0],
              [0.92, 0.05],
              [1, 0],
            ],
            [0.62, 0.72, 0.76, 0.1],
            28,
          ),
      );
      return ripple;
    });
    const splashes = Array.from(
      {
        length: 46,
      },
      () => {
        const drop = stage.bone(BELOW_GROUND);
        stage.mesh(
          {
            bone: drop,
          },
          (dropMesh) =>
            dropMesh.cylinder(
              0,
              -0.06,
              0,
              [
                [0.01, 0],
                [0.045, 0.05],
                [0.01, 0.15],
              ],
              [0.72, 0.8, 0.84, 0.1],
              5,
            ),
        );
        return drop;
      },
    );
    const carryRoute = [
      [0, 4.6, 1.6],
      [4.6, 0, -2.4],
      [5.4, 0, -2.4],
    ];
    const carryEnd = 9.4;
    const throwEnd = carryEnd + 0.95;
    const thinExit = [
      [0, -1.1, -2.4],
      [throwEnd + 3.6, -1.1, -2.4],
      [throwEnd + 6.6, -3.1, -0.6],
      [throwEnd + 7, -3.1, -0.6],
    ];
    const fatExit = [
      [0, 1.1, -2.4],
      [throwEnd + 4.1, 1.1, -2.4],
      [throwEnd + 7.1, -1.7, -0.1],
      [throwEnd + 7.6, -1.7, -0.1],
    ];
    const surfacedBubble = createSpeechBubble(stage, 'Всплыл…', 1.7);
    const carpetBubble = createSpeechBubble(stage, 'Ковры так|не делают', 2.1);
    const strangerBubble = createSpeechBubble(stage, 'Мы его|не знаем', 2);
    const resurfaceAmount = (time: number) => {
      const cycle = time < throwEnd + 9 ? -1 : (time - throwEnd - 9) % 15;
      return cycle < 0 ? 0 : smoothStepPose(cycle, 0, 1.4) * (1 - smoothStepPose(cycle, 8, 11));
    };
    const carryPose = {
      torso: [24, 0, 0],
      leftArm: [34, 2, 0],
      rightArm: [34, 2, 0],
      leftElbow: 14,
      rightElbow: 14,
      leftKnee: 16,
      rightKnee: 16,
      leftLeg: [10, 6],
      rightLeg: [4, 6],
    };
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        for (const ripple of ripples) {
          ripple.set(BELOW_GROUND);
        }
        for (const drop of splashes) {
          drop.set(BELOW_GROUND);
        }
        if (elapsed < carryEnd + 0.02) {
          const carrier = sampleTrack(carryRoute, elapsed);
          const settle = smoothStepPose(elapsed, 4.6, 5.4);
          const waitTime = elapsed > 5.4 ? elapsed - 5.4 : 0;
          const glanceAmount = Math.min(1, waitTime / 2.6) * (elapsed > 5.4 ? 1 : 0);
          const sway = -Math.sin(((waitTime * Math.PI * 2) / 1.6) * 0.96) * glanceAmount;
          const sackYaw = lerpDegrees(carrier.a + 90, 0, settle);
          const axisX = Math.cos(sackYaw * RADIANS_PER_DEGREE);
          const axisZ = Math.sin(sackYaw * RADIANS_PER_DEGREE);
          const sackZ = carrier.z + sway * 0.85;
          const sackHeight = 0.62 + Math.abs(sway) * 0.3;
          sack.set({
            x: carrier.x,
            y: sackHeight,
            z: sackZ,
            a: sackYaw,
            roll: carrier.isMoving ? 3 * Math.sin(elapsed * 6) : 0,
            pitch: -sway * 30,
          });
          for (const [man, end] of [
            [thinMan, -1],
            [fatMan, 1],
          ] as [PosedPerson, number][]) {
            const manX = carrier.x + end * axisX * 1.34;
            const manZ = carrier.z + end * axisZ * 1.34;
            const sideYaw = lerp(carrier.a, end < 0 ? -90 : 90, settle);
            man.at(manX, manZ, carrier.isMoving ? carrier.a : lerpDegrees(carrier.a, end < 0 ? -90 : 90, settle));
            const swing = (end < 0 ? -1 : 1) * sway;
            const gripLocal = worldToActorSpace(man, [carrier.x + end * axisX * 1, sackHeight, sackZ + end * axisZ * 1]);
            const isBehind = gripLocal[2] < 0;
            const gripAt = (sideScale: number) => ({
              root: 1,
              handPoint: [gripLocal[0] * sideScale - 0.13, gripLocal[1], gripLocal[2]],
              fingerDirection: [0.15, -1, isBehind ? -0.4 : 0.5],
              palmNormal: [1, 0.1, 0],
              elbowDirection: [-0.6, -0.3, isBehind ? -0.6 : -1],
            });
            man.pose(
              poseWithHands(
                carrier.isMoving
                  ? makeWalkPose(elapsed * 0.95 + (end > 0 ? 0.5 : 0), 0.7, {
                      ...carryPose,
                      torso: [end < 0 ? 14 : 22, 0, 0],
                    })
                  : {
                      ...carryPose,
                      torso: [24, -swing * 16, swing * 14],
                    },
                gripAt(1),
                mirrorHandPose(gripAt(-1)),
              ),
            );
          }
        } else {
          const throwTime = elapsed - carryEnd;
          const flight = Math.min(1, throwTime / 0.95);
          const flightZ = lerp(-3.2, -7.6, flight);
          const flightY = lerp(0.9, waterLevel, flight) + 4 * 1.35 * flight * (1 - flight);
          const sinking = smoothStepPose(elapsed, throwEnd + 0.9, throwEnd + 4.2);
          const resurface = resurfaceAmount(elapsed);
          const cycle = elapsed < throwEnd + 9 ? -1 : (elapsed - throwEnd - 9) % 15;
          if (flight < 1) {
            sack.set({
              x: 0,
              y: flightY,
              z: flightZ,
              pitch: -flight * 200,
              roll: flight * 16,
              a: flight * 24,
            });
          } else {
            sack.set({
              x: lerp(0.1 + 0.25 * Math.min(5, elapsed - throwEnd) * 0.3, -1.2 + 0.3 * Math.sin(elapsed * 0.5), resurface),
              y:
                waterLevel -
                0.02 +
                0.12 * Math.sin((elapsed - throwEnd) * 3) * Math.max(resurface, 1 - sinking) -
                sinking * 0.62 * (1 - resurface) +
                0.16 * resurface,
              z: -7.6 - 0.12 * Math.min(5, elapsed - throwEnd),
              pitch: -200,
              a: 24 + 6 * Math.min(4, elapsed - throwEnd),
              roll: lerp(16 * (1 - sinking) + 34 * sinking, 6 + 5 * Math.sin(elapsed * 1.7), resurface),
            });
          }
          surfacedBubble(-1.7, 2, -0.1, fadeWindow(cycle, 1.6, 3.8));
          carpetBubble(-3.1, 2, -0.6, fadeWindow(cycle, 3.9, 6.4));
          strangerBubble(-1.7, 2, -0.1, fadeWindow(cycle, 6.6, 9));
          if (elapsed > throwEnd) {
            const splashTime = elapsed - throwEnd;
            ripples.forEach((ripple, i) => {
              const age = cycle > 0 ? cycle - i * 0.7 : splashTime - i * 0.55;
              if (age > 0 && age < 5) {
                ripple.set({
                  x: 0,
                  y: waterLevel + 0.02,
                  z: -7.6,
                  scale: [0.4 + age * 1.5, 0.9 * (1 - age / 5), 0.4 + age * 1.5],
                });
              }
            });
            splashes.forEach((drop, i) => {
              const angle = sceneHash(i, 1) * 6.28;
              const speed = 0.6 + sceneHash(i, 2) * 1.9;
              const lift = 5 + sceneHash(i, 3) * 4.5;
              const height = waterLevel + lift * splashTime - 4.9 * splashTime * splashTime;
              if (height > waterLevel) {
                drop.set({
                  x: Math.cos(angle) * speed * splashTime,
                  y: height,
                  z: -7.6 + Math.sin(angle) * speed * splashTime,
                  scale: 0.6 + sceneHash(i, 4) * 1.3,
                });
              }
            });
          }
          const clapping =
            smoothStepPose(elapsed, throwEnd + 0.9, throwEnd + 1.3) * (1 - smoothStepPose(elapsed, throwEnd + 3.1, throwEnd + 3.6));
          const lookWindow = (start: number) =>
            smoothStepPose(elapsed, start, start + 0.4) * (1 - smoothStepPose(elapsed, start + 1.3, start + 1.8));
          for (const [man, route, side, delay] of [
            [thinMan, thinExit, -1, 0],
            [fatMan, fatExit, 1, 0.5],
          ] as [PosedPerson, number[][], number, number][]) {
            const at = sampleTrack(route, elapsed);
            const hasArrived = elapsed > route[2][0];
            const glance = Math.max(lookWindow(throwEnd + 6 + delay * 2), lookWindow(throwEnd + 9 + delay * 2));
            const clapPose = poseWithHands(
              {
                ...namedPoses.relax,
                torso: [8, 0, 0],
                head: [14, 0, 0],
              },
              shiftHandPose(handPoses.clapHand, 0, -0.09 + 0.03 * Math.sin(elapsed * 13), 0),
              mirrorHandPose(shiftHandPose(handPoses.clapHand, 0, -0.09 - 0.03 * Math.sin(elapsed * 13), 0)),
            );
            const throwPose = {
              torso: [18, 0, 0],
              leftArm: [96, 8, 0],
              rightArm: [96, 8, 0],
              leftElbow: 6,
              rightElbow: 6,
              leftLeg: [22, 6],
              rightLeg: [-16, 6],
              leftKnee: 22,
              rightKnee: 8,
            };
            if (at.isMoving) {
              man.at(at.x, at.z, at.a).pose({
                ...makeWalkPose(at.travelled / walkCycleLength, 1.05, {
                  ...namedPoses.pockets,
                  head: [4, glance * 78 * (side < 0 ? -1 : 1), 0],
                  torso: [6, glance * 24 * (side < 0 ? -1 : 1), 0],
                }),
              });
            } else if (hasArrived) {
              man.at(at.x, at.z, lerpDegrees(side < 0 ? -40 : 40, side < 0 ? -160 : 170, resurface)).pose(
                blendPoses(
                  {
                    ...(side < 0 ? namedPoses.pockets : namedPoses.crossed),
                    head: [side < 0 ? -24 : -6, 12 * Math.sin(elapsed * 0.6), 0],
                  },
                  cycle > 6.4
                    ? {
                        ...namedPoses.pockets,
                        head: [-26, 60 * Math.sin(elapsed * 1.4), 0],
                      }
                    : poseWithHands(
                        {
                          ...namedPoses.relax,
                          torso: [14, 0, 0],
                          head: [4, 0, 0],
                        },
                        handPoses.shrugHand,
                        mirrorHandPose(handPoses.shrugHand),
                      ),
                  resurface,
                ),
              );
            } else {
              man
                .at(
                  at.x,
                  at.z,
                  lerpDegrees(
                    lerpDegrees(side < 0 ? -90 : 90, 180, smoothStepPose(elapsed, carryEnd, carryEnd + 0.4)),
                    headingDegrees(-7, 7),
                    smoothStepPose(elapsed, throwEnd + 3.4, throwEnd + 4) * 0,
                  ),
                )
                .pose(
                  blendPoses(
                    blendPoses(
                      blendPoses(carryPose, throwPose, 1 - smoothStepPose(elapsed, carryEnd + 0.3, carryEnd + 1.1)),
                      namedPoses.relax,
                      smoothStepPose(elapsed, carryEnd + 0.5, carryEnd + 1.3),
                    ),
                    clapPose,
                    clapping,
                  ),
                );
            }
          }
        }
      },
    };
  },
};

import { Matrix4 } from 'three';
import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { addPropSet, addSceneProp, cityScenesState, hashNoise, headClutchPose, manLocalToWorld, shrugPose } from './kit.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { fract, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

/** взмах топора: где держит и куда смотрит топор */
interface ChopState {
  gripPoint: number[];
  axeDirection: number[];
  axeAngle: number;
}

const translationMatrix = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z);

export const pritolokaScene: Scene = {
  id: 'pritoloka',
  title: 'Пётр и притолока',
  words: ['домик петра', 'пётр первый', 'дверь', 'петровская набережная', 'лоб', 'топор'],
  x: 845.3,
  y: 1576.3,
  yaw: 160,
  cameraView: [-1.5, 6.1, 0.45, 0.9, 4],
  clear: 6,
  near: 26,
  note: 'Домик Петра, 1703 год, построен за три дня. Рост хозяина 2 метра 4 сантиметра, двери — как успели.',
  build(scene) {
    const logRed = linearColor('#8c3c28');
    const logDark = linearColor('#5f281a');
    const plankWood = linearColor('#a8713c');
    scene.mesh(
      {
        z: 0.5,
      },
      (painter) => {
        for (let i = 0; i < 14; i++) {
          for (const side of [-1, 1]) {
            if (i < 11) {
              painter.loft(
                [-1, 1].map((logEnd) =>
                  ellipseRing(0, 0, 0, 0.115, 0.115, 8).map(([x, y, z]) => [side * 1.4 + logEnd * 0.92, 0.13 + i * 0.21 + x, z]),
                ),
                i % 2 ? logRed : logDark,
                1,
              );
            }
          }
        }
        for (const side of [-1, 1]) {
          for (let i = 0; i < 11; i++) {
            painter.box(side * 2.25, 0.02 + i * 0.21, -0.45, 0.2, 0.2, 0.9, i % 2 ? logDark : logRed);
          }
        }
        painter.box(0, 0, -0.72, 1.1, 2.4, 0.06, [1, 0.7, 0.34, 0.95]);
        for (const side of [-1, 1]) {
          painter.box(side * 0.52, 0, -0.3, 0.06, 2.35, 0.8, linearColor('#c88a4c'));
          painter.box(side * 0.92, 0, 1.25, 0.11, 2.55, 0.12, linearColor('#a8713c'));
          painter.box(side * 0.92, 2.5, 0.6, 0.1, 0.1, 1.5, linearColor('#a8713c'));
        }
        painter.box(0, 0, 0.1, 1.1, 0.03, 1.3, linearColor('#b98a58'));
      },
    );
    const lintelAndRoof = addSceneProp(scene, (painter) => {
      for (let i = 0; i < 4; i++) {
        painter.loft(
          [-1, 1].map((logEnd) => ellipseRing(0, 0, 0, 0.115, 0.115, 8).map(([x, y, z]) => [logEnd * 2.33, 2.05 + i * 0.21 + x, 0.5 + z])),
          i % 2 ? logDark : logRed,
          1,
        );
      }
      for (const side of [-1, 1]) {
        painter.loft(
          [
            [
              [0, 3.55, -0.6],
              [0, 3.68, -0.6],
              [side * 2.75, 2.62, -0.6],
              [side * 2.75, 2.5, -0.6],
            ],
            [
              [0, 3.55, 0.95],
              [0, 3.68, 0.95],
              [side * 2.75, 2.62, 0.95],
              [side * 2.75, 2.5, 0.95],
            ],
          ],
          linearColor('#6a4a30'),
          1,
        );
      }
      painter.loft(
        [
          [
            [-2.3, 2.7, 0.42],
            [2.3, 2.7, 0.42],
            [0, 3.55, 0.42],
          ],
          [
            [-2.3, 2.7, 0.52],
            [2.3, 2.7, 0.52],
            [0, 3.55, 0.52],
          ],
        ],
        plankWood,
        1,
      );
      addSignPlate(painter);
    });
    function addSignPlate(painter: PropShape) {
      painter.box(0, 2.85, 0.53, 0.5, 0.4, 0.03, linearColor('#f4f2ea'));
    }
    const liftedBoard = addSceneProp(scene, (painter) => {
      painter.box(0, 0, 0, 2.1, 0.13, 0.2, linearColor('#efc48a'));
      for (let i = 0; i < 3; i++) {
        painter.box(-0.2 + i * 0.14, 0.02, 0.101, 0.06, 0.09, 0.005, linearColor('#6a4220'));
      }
    });
    const sawnBeam = addSceneProp(scene, (painter) => painter.box(0, 0, 0, 1.35, 0.22, 0.26, linearColor('#c08a4c')));
    const peter = scene.man({
      x: 0,
      z: -0.1,
      height: 2.06,
      top: '#2f5a3a',
      coat: 1,
      pants: '#c8b48a',
      belt: '#d8a13a',
      shoes: '#17130f',
      long: 1,
      hair: '#1a120c',
    });
    scene.mesh(
      {
        man: peter,
        hold: 'head',
      },
      (painter) => {
        painter.box(0, -0.075, 0.1, 0.07, 0.014, 0.012, [0.03, 0.02, 0.015, 0]);
        painter.cylinder(
          0,
          -0.12,
          -0.07,
          [
            [0.07, -0.12],
            [0.1, 0.04],
            [0.09, 0.16],
          ],
          linearColor('#1a120c'),
          8,
        );
      },
    );
    scene.mesh(
      {
        man: peter,
        hold: 'hip',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.05, 0.05, 0.15, 0.03, 0.34, 0.02, linearColor('#d8a13a', 0.1));
        }
      },
    );
    scene.mesh(
      {
        man: peter,
        hold: 'back',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.1, -0.35, 0.27, 0.05, 0.42, 0.02, linearColor('#c8281e'));
        }
      },
    );
    const tricorn = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.1, 0.12],
          [0, 0.15],
        ],
        linearColor('#17130f'),
        10,
      );
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3 + Math.PI / 6;
        const nextAngle = angle + (2 * Math.PI) / 3;
        painter.loft(
          [
            [
              [Math.cos(angle) * 0.27, 0, Math.sin(angle) * 0.27],
              [Math.cos(angle) * 0.27, 0.16, Math.sin(angle) * 0.27],
            ],
            [
              [(Math.cos(angle) + Math.cos(nextAngle)) * 0.11, 0, (Math.sin(angle) + Math.sin(nextAngle)) * 0.11],
              [(Math.cos(angle) + Math.cos(nextAngle)) * 0.11, 0.17, (Math.sin(angle) + Math.sin(nextAngle)) * 0.11],
            ],
            [
              [Math.cos(nextAngle) * 0.27, 0, Math.sin(nextAngle) * 0.27],
              [Math.cos(nextAngle) * 0.27, 0.16, Math.sin(nextAngle) * 0.27],
            ],
          ].map((face) => [
            ...face,
            [face[1][0] * 0.93, face[1][1], face[1][2] * 0.93],
            [face[0][0] * 0.93, face[0][1], face[0][2] * 0.93],
          ]),
          linearColor('#17130f'),
        );
      }
    });
    const axe = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.2,
        0,
        [
          [0.022, 0],
          [0.022, 0.95],
        ],
        plankWood,
        6,
      );
      painter.box(0, 0.62, 0.1, 0.03, 0.22, 0.24, linearColor('#aeb4b9', 0.1), 1, 1);
    });
    const carpenter = scene.man({
      x: 2.5,
      z: 1.6,
      a: -120,
      height: 1.6,
      top: '#8a5a3a',
      pants: '#4a3a2a',
      hair: '#8a5a2a',
      beard: 1,
      fat: 0.4,
      hat: 'cap',
      hatc: '#5a3a22',
    });
    const dizzyStars = addPropSet(scene, 7, (painter) => {
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 4;
        painter.box(0, 0, 0, 0.03, 0.03, 0.001, [1, 0.85, 0.2, 0.95]);
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, 0],
            [-Math.cos(angle) * 0.13, -Math.sin(angle) * 0.13, 0],
          ],
          [0.012, 0.012],
          [1, 0.85, 0.2, 0.95],
          4,
        );
      }
    });
    const woodChips = addPropSet(scene, 14, (painter, i: number) =>
      painter.box(0, -0.03, 0, 0.16, 0.05, 0.03, linearColor(i % 2 ? '#d8a86a' : '#b5442e')),
    );
    const foreheadBump = addSceneProp(scene, (painter) => addSphereShape(painter, 0, 0, 0, 0.075, linearColor('#e05a5a'), 8));
    const foundedBubble = createThoughtSign(scene, 'Город заложен!', 2.3);
    const boomBubble = createThoughtSign(scene, 'БУМ', 1.3);
    const whoBuiltBubble = createThoughtSign(scene, 'Кто строил?!', 2.1);
    const threeDaysBubble = createThoughtSign(scene, 'За три дня же…', 2.3);
    const europeBubble = createThoughtSign(
      scene,
      `\u0412\u043E\u0442 \u0442\u0435\u043F\u0435\u0440\u044C
\u0432 \u0415\u0432\u0440\u043E\u043F\u0443!`,
      2,
    );
    const blueprintBubble = createThoughtSign(scene, 'Чертёж был выше', 2.6);
    const firstHitTime = 2.6;
    const beamFallTime = 16.6;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 25);
        const time = Math.max(0, sceneTime);
        const impactShake = (hitTime: number) => (time > hitTime ? Math.exp(-(time - hitTime) * 5) * Math.sin((time - hitTime) * 34) : 0);
        const lintelShake = impactShake(firstHitTime) + impactShake(5.4);
        lintelAndRoof.set({
          x: 0,
          y: 0.42 + 0.03 * Math.abs(lintelShake),
          z: 0,
          roll: 0.9 * lintelShake,
        });
        const peterX = 0;
        let peterZ = 0.1;
        let peterHeading = 0;
        let pose = namedPoses.relax;
        const unusedOne = 1;
        let chopState: ChopState | 0 = 0;
        const dazedPose = {
          ...namedPoses.relax,
          rightGrip: handPoses.handOnHead,
          torso: [-8, 0, 6 * Math.sin(time * 3)],
          head: [-10, 0, 10 * Math.sin(time * 3)],
        };
        if (time < firstHitTime) {
          const approach = smoothStepPose(time, 1.2, firstHitTime);
          peterZ = lerp(0.1, 1.36, approach);
          pose =
            time > 1.2
              ? makeWalkPose(time * 1.1, 0.7, {
                  ...namedPoses.relax,
                  head: [-8, 0, 0],
                  torso: [-4, 0, 0],
                })
              : {
                  ...namedPoses.relax,
                  head: [-8, 0, 0],
                };
        } else if (time < 4.4) {
          peterZ = 1.36 - 0.5 * smoothStepPose(time, firstHitTime, 3);
          pose = {
            ...dazedPose,
            tilt: -40 * rampUpDown(time, firstHitTime, firstHitTime + 0.12, firstHitTime + 0.3, firstHitTime + 1),
          };
        } else if (time < 5.4) {
          const stepUp = smoothStepPose(time, 4.4, 5.4);
          peterZ = lerp(0.86, 1.4, stepUp);
          pose = {
            ...makeWalkPose(time * 1.1, 0.6),
            torso: [lerp(38, 8, smoothStepPose(time, 4.8, 5.35)), 0, 0],
            head: [-14, 0, 0],
          };
        } else if (time < 7.6) {
          peterZ = 1.4 - 0.5 * smoothStepPose(time, 5.4, 5.8);
          pose = {
            ...dazedPose,
            tilt: -40 * rampUpDown(time, 5.4, 5.52, 5.7, 6.4),
          };
        } else if (time < 9.4) {
          const walkToAxe = smoothStepPose(time, 7.6, 9.2);
          peterZ = lerp(0.9, 2.42, walkToAxe);
          peterHeading = lerpDegrees(0, 180, smoothStepPose(time, 8.8, 9.4));
          pose = {
            ...makeWalkPose(time * 1.2, 0.8),
            torso: [52, 0, 0],
            head: [-30, 0, 0],
          };
        } else if (time < 14.4) {
          peterZ = 2.42;
          peterHeading = 180;
          const chopPhase = fract((time - 9.4) * 1.25);
          const swing = chopPhase < 0.55 ? smoothStepPose(chopPhase, 0, 0.55) : 1 - smoothStepPose(chopPhase, 0.55, 0.75);
          const axeAngle = lerp(78, -40, swing) * DEGREE;
          const axeDir = [0, Math.cos(axeAngle), Math.sin(axeAngle)];
          const gripPoint = [0, lerp(1.38, 1.68, swing), lerp(0.34, 0.16, swing)];
          chopState = {
            gripPoint,
            axeDirection: axeDir,
            axeAngle,
          };
          pose = {
            ...namedPoses.relax,
            leftGrip: handPoses.grip(1, gripPoint, axeDir, [-1, 0, 0], 0, {
              root: 1,
            }),
            rightGrip: handPoses.grip(0, [0, gripPoint[1] + 0.24 * axeDir[1], gripPoint[2] + 0.24 * axeDir[2]], axeDir, [1, 0, 0], 0, {
              root: 1,
            }),
            torso: [lerp(18, -12, swing), 0, 0],
            leftLeg: [14, 8],
            rightLeg: [-10, 8],
            leftKnee: 10,
            head: [-20, 0, 0],
          };
        } else if (time < 15.2) {
          peterZ = 2.42;
          peterHeading = lerpDegrees(180, 360, smoothStepPose(time, 14.4, 15.1));
          pose = {
            ...namedPoses.belt,
          };
        } else if (time < 18.6) {
          peterZ = 2.42;
          peterHeading = 0;
          const sinceBeamFall = time - beamFallTime;
          pose =
            sinceBeamFall < 0
              ? {
                  ...namedPoses.belt,
                  head: [-10, 0, 0],
                  torso: [-6, 0, 0],
                }
              : {
                  ...namedPoses.stand,
                  leftKnee: 60 * Math.exp(-sinceBeamFall * 2) + 6,
                  rightKnee: 60 * Math.exp(-sinceBeamFall * 2) + 6,
                  leftLeg: [34 * Math.exp(-sinceBeamFall * 2), 4],
                  rightLeg: [34 * Math.exp(-sinceBeamFall * 2), 4],
                  leftArm: [10, 20, 0],
                  rightArm: [10, 20, 0],
                  head: [14, 0, 8 * Math.sin(time * 4)],
                };
        } else {
          const walkBack = smoothStepPose(time, 21.6, 24.4);
          peterZ = lerp(2.42, 0.1, walkBack);
          peterHeading = time > 21.6 && time < 24.4 ? 180 : time >= 24.4 ? lerpDegrees(180, 0, smoothStepPose(time, 24.4, 25)) : 0;
          pose =
            time > 21.6 && time < 24.4
              ? {
                  ...makeWalkPose(time * 1.1, 0.8),
                  torso: [50, 0, 0],
                  head: [-20, 0, 0],
                }
              : time < 21.6
                ? dazedPose
                : namedPoses.relax;
        }
        peter.at(peterX, peterZ + peter.z * 0, peterHeading).pose(pose);
        const isBoardUp = time > 14 && time < 24.6;
        liftedBoard.set(
          isBoardUp
            ? {
                x: 0,
                y: 2.42,
                z: 1.75,
              }
            : time > 9.4 && time <= 14
              ? {
                  x: 0,
                  y: 1.94 + 0.012 * Math.sin(time * 40) * (fract((time - 9.4) * 1.25) < 0.2 ? 1 : 0),
                  z: 1.75,
                }
              : {
                  x: 0,
                  y: 1.94 + 0.05 * Math.abs(lintelShake),
                  z: 1.75,
                },
        );
        {
          const sinceCut = time - 15.9;
          const unusedLength = 2.35;
          sawnBeam.set(
            sinceCut < 0
              ? time > 14
                ? {
                    x: 0,
                    y: 2.66,
                    z: 1.95,
                  }
                : HIDDEN_PLACE
              : sinceCut < 0.7
                ? {
                    x: 0,
                    y: 2.58 - 0.9 * sinceCut * sinceCut * 0 + -0 + -4.9 * sinceCut * sinceCut * 0.12,
                    z: 1.95 + (0.47 * sinceCut) / 0.7,
                    roll: 3 * sinceCut,
                  }
                : time < 21.4
                  ? (() => {
                      const fallAge = time - beamFallTime;
                      const y = Math.max(0.13, 2.28 + 1.2 * fallAge - 4.9 * fallAge * fallAge);
                      return {
                        x: 0.75 * Math.min(fallAge, 0.95),
                        y: fallAge < 0 ? 2.5 : y,
                        z: 2.42 + 0.5 * Math.min(fallAge, 0.95),
                        roll: -60 * Math.min(fallAge, 0.95) * 0 + 8 * (y > 0.14 ? 1 : 0),
                        a: 20 * Math.min(fallAge, 1),
                      };
                    })()
                  : HIDDEN_PLACE,
          );
        }
        const headMatrix = peter.boneMatrices[2];
        const sinceHit = time - firstHitTime;
        const unusedPick = (first: unknown, second: unknown) => first;
        if (time < firstHitTime || time > 23) {
          tricorn.set(headMatrix.clone().multiply(translationMatrix(0, 1.78, 0)));
        } else if (sinceHit < 0.95) {
          tricorn.set({
            x: 0.7 * sinceHit,
            y: 2.05 + 3.2 * sinceHit - 4.9 * sinceHit * sinceHit,
            z: 1.47 + 1 * sinceHit,
            roll: -300 * sinceHit,
            pitch: 200 * sinceHit,
          });
        } else {
          tricorn.set({
            x: 0.66,
            y: 0.03,
            z: 2.42,
            a: 30,
          });
        }
        foreheadBump.set(
          time > firstHitTime && time < 24 ? headMatrix.clone().multiply(translationMatrix(0.02, 1.79, 0.07)) : HIDDEN_PLACE,
        );
        axe.set(
          chopState
            ? {
                ...manLocalToWorld(
                  peter,
                  0,
                  chopState.gripPoint[1] + 0.06 * chopState.axeDirection[1],
                  chopState.gripPoint[2] + 0.06 * chopState.axeDirection[2],
                ),
                a: 180,
                pitch: chopState.axeAngle / DEGREE,
              }
            : time < 9.2 || time > 23
              ? {
                  x: 1.35,
                  y: 0.25,
                  z: 1,
                  roll: 12,
                }
              : {
                  x: 1.35,
                  y: 0.1,
                  z: 1.3,
                  roll: 86,
                },
        );
        woodChips.forEach((chip, i) => {
          const strokeIndex = Math.floor(i / 3.5);
          const bornTime = 9.4 + (0.72 + strokeIndex) * 0.8 + hashNoise(i) * 0.05;
          const age = time - bornTime;
          const speedY = 1.4 + hashNoise(i, 2) * 2;
          const y = 1.95 + speedY * age - 4.9 * age * age;
          const speedX = (hashNoise(i, 3) - 0.5) * 3;
          chip.set(
            age > 0 && time < 21
              ? {
                  x: speedX * Math.min(age, 0.95),
                  y: Math.max(0.03, y),
                  z: 1.87 + (0.4 + hashNoise(i, 4)) * Math.min(age, 0.95),
                  roll: y > 0.03 ? age * 600 : i * 40,
                  scale: 1.3,
                }
              : HIDDEN_PLACE,
          );
        });
        const isDazed = Math.max(time > firstHitTime && time < 7.4 ? 1 : 0, time > beamFallTime && time < 20.6 ? 1 : 0);
        const headPos = peter.head();
        dizzyStars.forEach((star, i) => {
          const angle = time * 3 + (i / 7) * 2 * Math.PI;
          star.set(
            isDazed
              ? {
                  x: headPos.x + Math.cos(angle) * 0.42,
                  y: headPos.y + 0.32 + 0.05 * Math.sin(angle * 2),
                  z: headPos.z + Math.sin(angle) * 0.42,
                  roll: time * 200,
                  a: time * 90,
                }
              : HIDDEN_PLACE,
          );
        });
        carpenter.at(2.9, 1.9, -115).pose(
          (time > firstHitTime && time < 4.2) || (time > 5.4 && time < 6.8) || (time > beamFallTime && time < 18.6)
            ? {
                ...headClutchPose,
                torso: [8, 0, 0],
              }
            : time > 7 && time < 9.4
              ? {
                  ...shrugPose,
                  torso: [10, 0, 0],
                }
              : time > 19 && time < 22
                ? shrugPose
                : {
                    ...namedPoses.pockets,
                    head: [-10, 0, 0],
                  },
        );
        foundedBubble.show(-0.1, 2.7, 1.6, rampUpDown(time, 0.4, 0.6, 2.2, 2.4));
        boomBubble.show(
          1.3,
          2.35,
          1.8,
          1.5 *
            Math.max(
              rampUpDown(time, firstHitTime, firstHitTime + 0.1, 3.5, 3.7),
              rampUpDown(time, 5.4, 5.5, 6.3, 6.5),
              rampUpDown(time, beamFallTime, beamFallTime + 0.1, 17.6, 17.8),
            ),
        );
        whoBuiltBubble.show(-0.1, 2.7, 1.9, rampUpDown(time, 6.6, 6.8, 8.4, 8.6));
        threeDaysBubble.show(2.8, 2, 2, rampUpDown(time, 8, 8.3, 10.8, 11.1));
        europeBubble.show(-0.1, 2.75, 2.5, rampUpDown(time, 14.7, 14.9, 16.3, 16.5));
        blueprintBubble.show(2.8, 2, 2, rampUpDown(time, 19, 19.3, 22, 22.3));
      },
    };
  },
};

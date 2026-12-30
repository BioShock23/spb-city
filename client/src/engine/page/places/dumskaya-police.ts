import { smoothStepPose } from '../people/pose-math.ts';
import { blendPoses, gripLibrary, makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { createThoughtSign, linearColor, rampUpDown } from './scene-kit.ts';
import { addPoliceCar, buildOfficer } from './police-scenes/kit.ts';
import { DUMSKAYA_OPPOSITE_YAW, dumskayaPoint, dumskayaScenes, headingTo, isPlayerWithin, pingPong, randomLook } from './dumskaya.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { SpeechSign } from './scene-kit.ts';

const policeVanScenes: [number, string, string, string[]][] = [
  [
    -62,
    'Пройдите по линии',
    'Шутка старая, линия одна, а вариантов каждый раз три.',
    [
      `\u041F\u0440\u043E\u0439\u0434\u0438\u0442\u0435
\u043F\u043E \u043B\u0438\u043D\u0438\u0438`,
      `\u041F\u043E \u043A\u0430\u043A\u043E\u0439
\u0438\u0437 \u0442\u0440\u0451\u0445?`,
    ],
  ],
  [
    -10,
    'Это не бар',
    'Бобик на Думской принимают за бар примерно раз в час.',
    [
      `\u0410 \u044D\u0442\u043E\u0442 \u0431\u0430\u0440
\u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442?`,
      'Это бобик',
      'А наливают?',
    ],
  ],
  [
    33,
    'Смена до шести',
    'У бара напротив график такой же.',
    [
      `\u0414\u043E \u0448\u0435\u0441\u0442\u0438
\u0441\u0442\u043E\u0438\u043C?`,
      'Как и они',
    ],
  ],
  [
    66,
    'Расходимся',
    'Сходиться здесь умеют лучше.',
    [
      `\u0413\u0440\u0430\u0436\u0434\u0430\u043D\u0435,
\u0440\u0430\u0441\u0445\u043E\u0434\u0438\u043C\u0441\u044F!`,
      `\u041C\u044B \u0442\u043E\u043B\u044C\u043A\u043E
\u0441\u043E\u0448\u043B\u0438\u0441\u044C`,
    ],
  ],
];

policeVanScenes.forEach(([along, title, noteText, phrases], sceneIndex) =>
  dumskayaScenes.push({
    id: 'dbobik' + sceneIndex,
    title,
    words: ['думская', 'полиция', 'бобик', 'уазик', 'ппс', 'менты'],
    ...dumskayaPoint(along, 6.05),
    yaw: DUMSKAYA_OPPOSITE_YAW,
    cameraView: sceneIndex == 1 ? [-3.2, 4.6, 0, 1, 2] : [0.6, 7, 0, 1, 2],
    clear: 3.6,
    see: 190,
    near: 34,
    r: 12,
    size: 12,
    len: 18,
    loop: 1,
    hidden: sceneIndex ? 1 : 0,
    note: noteText,
    build(scene) {
      const flashVanLights = addPoliceCar(scene, 'bobik', {
        x: 0,
        z: 0,
        a: sceneIndex % 2 ? -90 : 90,
      });
      for (const solidX of [-1.5, 0, 1.5]) {
        scene.solid(solidX, 0, 1);
      }
      const officer = buildOfficer(
        scene,
        {
          x: -1.1,
          z: 1.75,
        },
        sceneIndex,
      );
      const partnerOfficer = buildOfficer(
        scene,
        {
          x: 1.2,
          z: 1.65,
        },
        sceneIndex + 1,
      );
      const civilian =
        sceneIndex == 0 || sceneIndex == 1
          ? scene.man({
              ...randomLook(sceneIndex + 4, 0),
              x: 0.2,
              z: 2.2,
            })
          : null;
      const speeches = phrases.map((phrase: string) =>
        createThoughtSign(
          scene,
          phrase,
          Math.min(
            2.2,
            0.8 +
              0.15 *
                Math.max(
                  ...phrase
                    .split(
                      `
`,
                    )
                    .map((line) => line.length),
                ),
          ),
        ),
      );
      if (sceneIndex == 2) {
        scene.mesh(
          {
            man: officer,
            hold: 'R',
          },
          (painter) => {
            painter.cylinder(
              0.02,
              -0.05,
              0,
              [
                [0.03, 0],
                [0.04, 0.13],
                [0.042, 0.13],
              ],
              linearColor('#f0e8d8'),
              10,
            );
            painter.cylinder(
              0.02,
              0.08,
              0,
              [
                [0.043, 0],
                [0.04, 0.015],
              ],
              linearColor('#3a2214'),
              10,
            );
          },
        );
      }
      if (sceneIndex == 3) {
        scene.mesh(
          {
            man: officer,
            hold: 'R',
          },
          (painter) => {
            painter.box(0.02, -0.05, 0, 0.05, 0.12, 0.05, linearColor('#2a2c30', 0.1));
            const rings = [];
            for (const [z, radius] of [
              [-0.1, 0.03],
              [0, 0.045],
              [0.2, 0.13],
            ]) {
              const ring = [];
              for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * 2 * Math.PI;
                ring.push([0.02 + Math.cos(angle) * radius, 0.11 + Math.sin(angle) * radius, z]);
              }
              rings.push(ring);
            }
            painter.loft(rings, linearColor('#e8e8ea', 0.1), 1);
          },
        );
      }
      if (sceneIndex == 0) {
        scene.mesh(
          {
            z: 2.62,
          },
          (painter) => painter.box(0, 0.006, 0, 5, 0.004, 0.07, linearColor('#f4f2ea')),
        );
      }
      let sceneTime = sceneIndex * 5;
      return {
        tick(time: number, dt) {
          if (time < 0 && !isPlayerWithin(scene, 100) && sceneTime > sceneIndex * 5) {
            return;
          }
          sceneTime += dt || 0;
          flashVanLights(sceneIndex == 3 || sceneIndex == 1 || (sceneIndex == 0 && sceneTime % 14 < 5) ? sceneTime * 0.6 : false);
          const cycleTime = sceneTime % 14;
          const sayAbove = (speaker: PosedPerson, speech: SpeechSign, from: number, to: number) => {
            const headPos = speaker.head();
            speech.show(
              headPos.x,
              headPos.y + 0.3,
              headPos.z + 0.1,
              isPlayerWithin(scene, 16) ? rampUpDown(cycleTime, from, from + 0.25, to - 0.25, to) : 0,
            );
          };
          if (sceneIndex == 0) {
            const [civilianX, direction] = pingPong(sceneTime * 0.55, -1.9, 2.1);
            const civilianZ = 2.62 + 0.26 * Math.sin(sceneTime * 1.5);
            civilian!.at(civilianX, civilianZ, direction * 90 + 18 * Math.sin(sceneTime * 1.2)).pose({
              ...makeWalkPose((civilianX * direction) / walkCycleLength, 0.6),
              leftArm: [0, 72 + 10 * Math.sin(sceneTime * 2), 0],
              rightArm: [0, 72 - 10 * Math.sin(sceneTime * 2), 0],
              leftElbow: 8,
              rightElbow: 8,
              roll: 9 * Math.sin(sceneTime * 1.7),
              head: [26, 10 * Math.sin(sceneTime), 8 * Math.sin(sceneTime * 1.7)],
              torso: [6, 0, 8 * Math.sin(sceneTime * 1.7 + 1)],
            });
            officer.at(-1.3, 1.55, headingTo(-1.3, 1.55, civilianX, civilianZ)).pose(namedPoses.belt);
            partnerOfficer.at(1.4, 1.5, headingTo(1.4, 1.5, civilianX, civilianZ)).pose({
              ...namedPoses.relax,
              torso: [8, 0, 0],
              head: [14, 0, 0],
              leftGrip: gripLibrary.mirrorGrip({
                handPoint: [-0.02, 1.18, 0.26],
                fingerDirection: [0.8, 0.1, 0.5],
                palmNormal: [-0.2, 1, -0.2],
                elbowDirection: [-0.6, -1, -0.2],
              }),
              rightArm: [36, -6, 0],
              rightElbow: 84,
            });
            sayAbove(officer, speeches[0], 1, 4);
            sayAbove(civilian!, speeches[1], 4.6, 8);
          }
          if (sceneIndex == 1) {
            const handRaise = rampUpDown(cycleTime, 0.4, 0.8, 2, 2.4);
            civilian!.at(0.15, 1.62, 180 - 150 * smoothStepPose(cycleTime, 3, 3.6) * (1 - smoothStepPose(cycleTime, 12.6, 13.4))).pose({
              ...namedPoses.relax,
              roll: 5 * Math.sin(sceneTime * 1.4),
              head: [0, 0, 8 * Math.sin(sceneTime * 1.1)],
              rightArm: [82 * handRaise, 4, 0],
              rightElbow: 60 * handRaise + 12 + 14 * handRaise * Math.max(0, Math.sin(sceneTime * 16)),
            });
            officer.at(-1.25, 1.75, 58).pose(
              blendPoses(
                namedPoses.belt,
                {
                  ...namedPoses.belt,
                  head: [0, 0, 0],
                  torso: [4, 0, 0],
                },
                0.5,
              ),
            );
            partnerOfficer.at(1.75, 1.8, -62).pose({
              ...namedPoses.crossed,
              head: [0, 18 * Math.sin(sceneTime * 5) * rampUpDown(cycleTime, 8.6, 8.9, 10, 10.3), 0],
            });
            sayAbove(civilian!, speeches[0], 1.6, 4.6);
            sayAbove(officer, speeches[1], 5, 7.4);
            sayAbove(civilian!, speeches[2], 7.9, 11);
          }
          if (sceneIndex == 2) {
            const cupRaise = rampUpDown(cycleTime, 8.6, 9.3, 10.4, 11);
            officer.at(-1.1, 1.55, 14).pose({
              ...namedPoses.relax,
              torso: [-3 * cupRaise, 0, 0],
              head: [-10 * cupRaise, 10 * Math.sin(sceneTime * 0.6), 0],
              rightGrip: {
                handPoint: [lerp(-0.17, -0.05, cupRaise), lerp(1.16, 1.49, cupRaise), lerp(0.27, 0.19, cupRaise)],
                fingerDirection: [0.65, 0.05, 0.75],
                palmNormal: [0.75, 0, -0.65],
                elbowDirection: [-0.8, -1, 0],
              },
            });
            partnerOfficer.at(0.7, 1.62, -22).pose({
              ...namedPoses.crossed,
              head: [2, 22 * Math.sin(sceneTime * 0.5), 0],
            });
            sayAbove(officer, speeches[0], 1, 4);
            sayAbove(partnerOfficer, speeches[1], 4.6, 7.4);
          }
          if (sceneIndex == 3) {
            const announcing = rampUpDown(cycleTime, 0.6, 1.1, 5, 5.6);
            officer.at(-0.9, 1.75, 16 * Math.sin(sceneTime * 0.7)).pose({
              ...namedPoses.relax,
              torso: [-3 * announcing, 0, 0],
              leftArm: [12, 16, 0],
              leftElbow: 74,
              rightGrip: {
                handPoint: [lerp(-0.2, -0.05, announcing), lerp(1.1, 1.42, announcing), lerp(0.24, 0.23, announcing)],
                fingerDirection: [0.75, 0.1, 0.6],
                palmNormal: [0.6, 0, -0.8],
                elbowDirection: [-0.9, -1, 0.1],
              },
            });
            partnerOfficer.at(1, 1.62, -10).pose({
              ...namedPoses.belt,
              head: [0, 26 * Math.sin(sceneTime * 0.6), 0],
            });
            sayAbove(officer, speeches[0], 1, 5);
            sayAbove(partnerOfficer, speeches[1], 0, 0);
            const headPos = partnerOfficer.head();
            speeches[1].show(
              headPos.x + 1.7,
              headPos.y + 0.1,
              headPos.z + 1.6,
              isPlayerWithin(scene, 16) ? rampUpDown(cycleTime, 6, 6.3, 9, 9.3) : 0,
            );
          }
        },
      };
    },
  }),
);

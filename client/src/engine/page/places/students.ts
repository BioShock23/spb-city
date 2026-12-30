import { vectorLength } from '../../shared/math/vector-length.ts';
import { smoothStepPose } from '../people/pose-math.ts';
import { blendPoses, gripLibrary, makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { DEGREE, HIDDEN_PLACE, addTubePath, createThoughtSign, linearColor, rampUpDown } from './scene-kit.ts';
import { prepareScenes } from './scene-props.ts';
import { DUMSKAYA_YAW, dodgePlayerZ, dumskayaPoint, dumskayaScenes, isPlayerWithin, pingPong, randomLook, skinTones } from './dumskaya.ts';
import { createBalloon } from './balloon-seller.ts';
import { lerp, wrapDegrees } from '../../shared/math/scalar.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Dodger } from './dumskaya.ts';

dumskayaScenes.push({
  id: 'finek',
  title: 'Тем временем экономисты',
  words: ['спбгэу', 'финэк', 'студенты', 'экономический университет', 'пары', 'думская'],
  ...dumskayaPoint(-20, 3.4),
  yaw: DUMSKAYA_YAW,
  cameraView: [-3, 5.6, -1, 0, 2],
  clear: 3.4,
  see: 190,
  near: 60,
  r: 20,
  size: 85,
  len: 30,
  loop: 1,
  note: 'Университет экономики — за углом. Дорога на пары идёт через Думскую, и это тоже экзамен.',
  build(scene) {
    const students = [
      {
        top: '#23304a',
        pants: '#c8bfa8',
        glasses: 1,
      },
      {
        isFemale: 1,
        long: 1,
        top: '#f0ece0',
        pants: '#23304a',
        hair: '#5a3a1e',
      },
      {
        top: '#e9e4d8',
        pants: '#33415c',
      },
      {
        isFemale: 1,
        top: '#7a8aa8',
        skirt: 2,
        hair: '#2a1a12',
        glasses: 1,
      },
      {
        top: '#5a6f5a',
        pants: '#2b2d33',
      },
      {
        isFemale: 1,
        long: 1,
        top: '#8a2f3a',
        pants: '#22252c',
        hair: '#c8a060',
      },
      {
        top: '#3a4a6a',
        pants: '#1d1f24',
        glasses: 1,
      },
      {
        isFemale: 1,
        top: '#e8dcc0',
        pants: '#4a4d55',
        hair: '#1a1614',
      },
    ].map((look, index): StudentWalker => {
      const group = index >> 1;
      const isReversed = group > 1 ? 1 : 0;
      const isEven = index % 2 == 0;
      const man = scene.man({
        skin: skinTones[(index + 1) % 4],
        height: look.isFemale ? 1.65 : 1.78,
        pack: isEven ? 1 : 0,
        bag: isEven ? 0 : 1,
        shoes: '#3a2a1e',
        ...look,
        solid: false,
      });
      scene.solid(() => [man.x, man.z, 0.3]);
      if (index % 4 == 1 || index % 4 == 2) {
        scene.mesh(
          {
            man,
            hold: 'L',
          },
          (painter) => {
            const coverColor = linearColor(['#2f5bb7', '#c8323c', '#3a7a4a', '#e0a030'][group]);
            painter.box(-0.06, -0.02, 0, 0.028, 0.3, 0.22, coverColor);
            painter.box(-0.06, -0.015, 0, 0.022, 0.29, 0.21, linearColor('#fbfaf4'));
          },
        );
      }
      return {
        man,
        g: group,
        index,
        back: isReversed,
        gaitPhase: (index % 2) * 0.5,
        heading: isReversed ? 90 : -90,
        x: null,
      };
    });
    const speeches = [
      createThoughtSign(
        scene,
        `\u041F\u0435\u0440\u0432\u0430\u044F \u043F\u0430\u0440\u0430 \u2014
\u044D\u0442\u0438\u043A\u0430`,
        1.9,
      ),
      createThoughtSign(
        scene,
        `\u0418\u0434\u0451\u043C \u0440\u043E\u0432\u043D\u043E.
\u041D\u0430 \u0448\u0430\u0440\u0438\u043A\u0438
\u043D\u0435 \u0441\u043C\u043E\u0442\u0440\u0438\u043C`,
        2.1,
      ),
      createThoughtSign(
        scene,
        `\u0421\u043F\u0440\u043E\u0441 \u0442\u0443\u0442 \u0432\u044B\u0441\u043E\u043A\u0438\u0439.
\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u2014
\u0441\u043E\u043C\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0435`,
        2.6,
      ),
      createThoughtSign(
        scene,
        `\u0421\u0434\u0430\u043B\u0438!
\u0414\u043E\u043C\u043E\u0439, \u0432 \u0442\u0438\u0448\u0438\u043D\u0443`,
        2.1,
      ),
    ];
    const bookGrip = gripLibrary.mirrorGrip({
      handPoint: [0.02, 1.16, 0.215],
      fingerDirection: [0.8, 0.25, 0.55],
      palmNormal: [-0.1, 0.1, -1],
      elbowDirection: [-0.7, -1, -0.1],
    });
    let walkTime = 0;
    return {
      tick(time: number, dt: number) {
        dt = dt || 0;
        if (time < 0 && !isPlayerWithin(scene, 150) && walkTime > 0) {
          return;
        }
        walkTime += dt;
        const [playerX, playerZ] = scene.at(scene.player.x, scene.player.y);
        for (const student of students) {
          const groupOffset = [0, 14, 70, 120][student.g];
          const [travel, direction] = pingPong(1.32 * walkTime + groupOffset + (student.index % 2) * 0.12, -76, 82);
          const x = -travel;
          const laneOffset = (student.index % 2 ? 0.62 : 0) + ((direction > 0) as boolean, -0.02);
          student.heading += wrapDegrees(-direction * 90 - student.heading) * Math.min(1, dt * 3);
          const moved = student.x === null ? 0 : Math.abs(x - student.x);
          student.x = x;
          student.gaitPhase += moved / walkCycleLength;
          const walkPose = makeWalkPose(student.gaitPhase, 0.92);
          const glance = student.g != 1 ? rampUpDown((walkTime + student.index * 3) % 13, 3, 3.6, 7, 7.6) : 0;
          const dodgeLane = playerZ + 3.4 > 2.3 ? 3.97 : 3.35;
          student.man
            .at(x, laneOffset - 0.05 + dodgePlayerZ(student, x, dodgeLane, playerX, playerZ + 3.4, dt) - dodgeLane, student.heading)
            .pose({
              ...walkPose,
              head: [-1, (student.index % 2 ? 1 : -1) * 24 * glance, 0],
              ...(student.index % 4 == 1 || student.index % 4 == 2
                ? {
                    leftGrip: bookGrip,
                  }
                : {}),
              ...(student.index % 4 == 0
                ? {
                    rightGrip: gripLibrary.strapGrip,
                  }
                : {}),
            });
        }
        [
          [0, 0, 1, 5],
          [3, 1, 2, 7],
          [5, 2, 1, 6],
          [6, 3, 3, 7],
        ].forEach(([studentIndex, speechIndex, from, to], slot) => {
          const headPos = students[studentIndex].man.head();
          const distance = vectorLength(headPos.x - playerX, headPos.z - playerZ);
          speeches[speechIndex].show(
            headPos.x,
            headPos.y + 0.3,
            headPos.z + 0.1,
            distance < 16 && distance > 3.4 ? rampUpDown((walkTime + slot * 2) % 12, from, from + 0.25, to - 0.25, to) : 0,
          );
        });
      },
    };
  },
});

interface StudentWalker extends Dodger {
  man: PosedPerson;
  /** номер пары */
  g: number;
  index: number;
  back: number;
  gaitPhase: number;
  heading: number;
  /** прошлое место, null до первого шага */
  x: number | null;
}

const UNIVERSITY_ORIGIN = [632.7, -912.6, 40.27 * DEGREE];

const universityPoint = (along: number, across: number) => ({
  x: UNIVERSITY_ORIGIN[0] + along * Math.cos(UNIVERSITY_ORIGIN[2]) + across * Math.sin(UNIVERSITY_ORIGIN[2]),
  y: UNIVERSITY_ORIGIN[1] + along * Math.sin(UNIVERSITY_ORIGIN[2]) - across * Math.cos(UNIVERSITY_ORIGIN[2]),
});

dumskayaScenes.push({
  id: 'finek2',
  title: 'Летучие активы',
  words: ['спбгэу', 'финэк', 'университет', 'студенты', 'курсовая', 'экономика', 'шарик'],
  ...universityPoint(-3.4, -157.2),
  yaw: 319.73,
  cameraView: [0.4, 6.4, -0.4, -0.6, 2],
  clear: 8,
  see: 190,
  near: 34,
  r: 14,
  size: 12,
  len: 30,
  note: 'До Думской отсюда три минуты пешком. Некоторые проходят их дважды за утро.',
  build(scene) {
    const professor = scene.man({
      top: '#4a4238',
      pants: '#2b2622',
      coat: 0,
      hair: '#b8b4ac',
      beard: 1,
      glasses: 1,
      height: 1.76,
      x: -0.5,
      z: -0.7,
      a: 55,
      old: 1,
    });
    const lateStudent = scene.man({
      ...randomLook(3, 0),
      x: 9,
      z: 0.2,
      rightHandPose: 1,
      solid: false,
    });
    const students = [
      {
        top: '#23304a',
        pants: '#c8bfa8',
        glasses: 1,
        x: -2.9,
        z: 0.35,
        a: 75,
      },
      {
        isFemale: 1,
        long: 1,
        top: '#f0ece0',
        pants: '#23304a',
        hair: '#5a3a1e',
        x: -1.95,
        z: 0.75,
        a: -95,
      },
      {
        isFemale: 1,
        top: '#7a8aa8',
        skirt: 2,
        hair: '#2a1a12',
        x: -2.5,
        z: -0.55,
        a: 35,
      },
    ].map((look, index) =>
      scene.man({
        skin: skinTones[index],
        height: look.isFemale ? 1.66 : 1.79,
        pack: index == 0 ? 1 : 0,
        bag: index == 1 ? 1 : 0,
        shoes: '#3a2a1e',
        ...look,
      }),
    );
    scene.mesh(
      {
        man: professor,
        hold: 'L',
      },
      (painter) => {
        painter.box(-0.07, -0.03, 0, 0.02, 0.32, 0.24, linearColor('#5a1f1c'));
        painter.box(-0.084, -0.02, 0, 0.01, 0.29, 0.21, linearColor('#fbfaf4'));
      },
    );
    students.forEach((student, index) =>
      scene.mesh(
        {
          man: student,
          hold: 'L',
        },
        (painter) => {
          painter.box(-0.06, -0.02, 0, 0.028, 0.3, 0.22, linearColor(['#2f5bb7', '#c8323c', '#3a7a4a'][index]));
          painter.box(-0.076, -0.015, 0, 0.008, 0.28, 0.2, linearColor('#fbfaf4'));
        },
      ),
    );
    scene.mesh(
      {
        x: -3.3,
        z: -0.35,
        a: 20,
      },
      (painter) =>
        ['#2f5bb7', '#8a2f3a', '#e0a030', '#3a7a4a', '#4a3a6a'].forEach((coverColor, bookIndex) => {
          painter.box((bookIndex % 2) * 0.03, bookIndex * 0.055, 0, 0.3, 0.05, 0.22, linearColor(coverColor));
          painter.box((bookIndex % 2) * 0.03 + 0.006, bookIndex * 0.055 + 0.007, 0.004, 0.294, 0.036, 0.22, linearColor('#f4f0e4'));
        }),
    );
    const balloon = createBalloon(scene, '#ff4f7a');
    const stringBone = scene.bone(HIDDEN_PLACE);
    scene.mesh(
      {
        bone: stringBone,
      },
      (painter) =>
        addTubePath(
          painter,
          [
            [0, 0, 0],
            [0.02, 0.35, 0],
            [0, 0.72, 0],
          ],
          0.004,
          linearColor('#d8d4c8'),
          4,
        ),
    );
    const speeches = ([
      [
        `\u0418\u043D\u0444\u043B\u044F\u0446\u0438\u044F \u2014 \u044D\u0442\u043E
\u043A\u043E\u0433\u0434\u0430 \u0448\u0430\u0440\u0438\u043A
\u0434\u043E\u0440\u043E\u0436\u0430\u0435\u0442`,
        2.4,
      ],
      [
        `\u042D\u0442\u043E \u0447\u0442\u043E
\u0432 \u0440\u0443\u043A\u0435?`,
        1.6,
      ],
      [
        `\u041A\u0443\u0440\u0441\u043E\u0432\u0430\u044F!
\u041F\u043E \u043B\u0435\u0442\u0443\u0447\u0438\u043C
\u0430\u043A\u0442\u0438\u0432\u0430\u043C`,
        2.1,
      ],
      [
        `\u0421\u0430\u0434\u0438\u0441\u044C. \u041F\u044F\u0442\u044C.
\u0421\u0442\u043E\u044F\u0442\u044C \u0432\u0441\u0451 \u0440\u0430\u0432\u043D\u043E
\u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442\u0441\u044F`,
        2.7,
      ],
      [
        `\u041C\u044B \u0436\u0435 \u0433\u043E\u0432\u043E\u0440\u0438\u043B\u0438:
\u0443\u0447\u0438\u0442\u044C\u0441\u044F \u043D\u0430\u0434\u043E
\u043D\u0430 \u0414\u0443\u043C\u0441\u043A\u043E\u0439`,
        2.5,
      ],
    ] as [string, number][]).map((phrase) => createThoughtSign(scene, ...phrase));
    const bookGrip = gripLibrary.mirrorGrip({
      handPoint: [-0.02, 1.2, 0.27],
      fingerDirection: [0.8, 0.25, 0.5],
      palmNormal: [-0.2, 0.35, -0.9],
      elbowDirection: [-0.7, -1, -0.2],
    });
    let walkPhase = 0;
    let previousX = 9;
    return {
      reset() {
        walkPhase = 0;
        previousX = 9;
      },
      tick(time: number, dt) {
        const cycleTime = time < 0 ? 0 : time % 30;
        const approach = smoothStepPose(cycleTime, 3.5, 10.5);
        const x = lerp(9, 0.95, approach);
        const sitting = smoothStepPose(cycleTime, 19.6, 20.8) * (1 - smoothStepPose(cycleTime, 28.6, 29.6));
        const isWalking = cycleTime > 3.4 && cycleTime < 10.4;
        walkPhase += Math.abs(x - previousX) / walkCycleLength;
        previousX = x;
        const z = 0.15 + 0.3 * Math.sin(cycleTime * 1.5) * (1 - approach);
        const walkPose = makeWalkPose(walkPhase, 0.85);
        lateStudent.at(x, z, -90 - 14 * Math.sin(cycleTime * 1.2) * (1 - approach) - 20 * approach).pose(
          blendPoses(
            {
              ...(isWalking ? walkPose : namedPoses.relax),
              roll: 7 * Math.sin(cycleTime * 1.8),
              torso: [8 + 5 * Math.sin(cycleTime * 1.1), 0, 7 * Math.sin(cycleTime * 1.5)],
              head: [8, 10 * Math.sin(cycleTime * 0.9), 9 * Math.sin(cycleTime * 1.3)],
              leftArm: [8, 24 + 10 * Math.sin(cycleTime * 1.8), 0],
              leftElbow: 22,
              rightGrip: {
                handPoint: [-0.2, 1.18, 0.34],
                fingerDirection: [0.2, 0.35, 1],
                palmNormal: [1, 0, 0],
                elbowDirection: [-0.7, -1, -0.2],
              },
            },
            {
              ...namedPoses.relax,
              leftLeg: [88, 14],
              rightLeg: [96, 10],
              leftKnee: 8,
              rightKnee: 30,
              free: 1,
              dy: -0.8,
              torso: [-6, 0, 5 * Math.sin(cycleTime)],
              head: [4, 10 * Math.sin(cycleTime * 0.7), 12],
              leftArm: [-28, 14, 0],
              leftElbow: 6,
              rightGrip: {
                handPoint: [-0.24, 1.2, 0.3],
                fingerDirection: [0.2, 0.35, 1],
                palmNormal: [1, 0, 0],
                elbowDirection: [-0.7, -1, -0.2],
              },
            },
            sitting,
          ),
        );
        const hand = lateStudent.hand('R');
        stringBone.set({
          x: hand.x,
          y: hand.y,
          z: hand.z,
          roll: 5 * Math.sin(cycleTime * 1.7),
        });
        balloon.set({
          x: hand.x - 0.06 * Math.sin(cycleTime * 1.7),
          y: hand.y + 0.72,
          z: hand.z,
          roll: 5 * Math.sin(cycleTime * 1.7),
        });
        const attention = rampUpDown(cycleTime, 8, 9, 28, 29);
        professor.pose({
          ...namedPoses.relax,
          head: [-2 + 10 * sitting * attention, lerp(-38, 28, attention) + 4 * Math.sin(cycleTime), 0],
          torso: [3, lerp(-10, 10, attention), 0],
          leftGrip: gripLibrary.mirrorGrip({
            handPoint: [0.02, 1.16, 0.23],
            fingerDirection: [0.75, 0.2, 0.55],
            palmNormal: [-0.1, 0.1, -1],
            elbowDirection: [-0.7, -1, -0.1],
          }),
          rightArm: [12 + 38 * rampUpDown(cycleTime, 11, 11.5, 13.4, 14), 10, 0],
          rightElbow: 20 + 60 * rampUpDown(cycleTime, 11, 11.5, 13.4, 14),
        });
        students.forEach((student, studentIndex) => {
          const laughing = rampUpDown(cycleTime, 22.6, 23, 27.5, 28.2) * (studentIndex < 2 ? 1 : 0.5);
          student.at(student.x, student.z, lerp([75, -95, 35][studentIndex], 80, attention * 0.75)).pose({
            ...namedPoses.relax,
            leftGrip: bookGrip,
            head: [
              lerp(24, 2, attention) + 5 * laughing * Math.sin(cycleTime * 14),
              6 * Math.sin(cycleTime * 0.6 + studentIndex),
              4 * laughing,
            ],
            torso: [4 + 4 * laughing * Math.sin(cycleTime * 14), 0, 0],
          });
        });
        const sayAbove = (speaker: PosedPerson, phraseIndex: number, from: number, to: number) => {
          const headPos = speaker.head();
          speeches[phraseIndex].show(headPos.x, headPos.y + 0.3, headPos.z + 0.1, rampUpDown(cycleTime, from, from + 0.25, to - 0.25, to));
        };
        sayAbove(students[0], 0, 0.6, 4.6);
        sayAbove(professor, 1, 10.9, 13.6);
        sayAbove(lateStudent, 2, 13.9, 18);
        sayAbove(professor, 3, 18.6, 23);
        sayAbove(students[1], 4, 23.4, 28);
      },
    };
  },
});

export const dumskayaPeopleScenes = prepareScenes(dumskayaScenes);

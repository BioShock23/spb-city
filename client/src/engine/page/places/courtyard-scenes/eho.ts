import { addHouseFacade, createWindowNeighbor } from './kit.ts';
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
import { clampNonNegative } from '../roadside-gags/kit.ts';
import { stowMan } from '../roadside-gags.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { SpeechSign } from '../scene-kit.ts';

export const ehoScene: Scene = {
  id: 'eho',
  title: 'Двор-колодец: «Лёха!»',
  words: ['эхо', 'двор-колодец', 'лёха', 'колодец', 'окна', 'кузнечный переулок'],
  x: 1740.6,
  y: -1081.8,
  yaw: -86.4,
  cameraView: [0, 9, 0, -2, 7],
  size: 22,
  clear: 8,
  note: 'Позвать одного Лёху в питерском дворе невозможно. Проверено эхом.',
  build(stage) {
    const floorHeights = [4, 6.7];
    const windowColumns = [-3.6, -1.8, 0, 1.8, 3.6];
    const windows: number[][] = [];
    for (const floorY of floorHeights) {
      for (const columnX of windowColumns) {
        windows.push([columnX, floorY, 0.95, 1.45]);
      }
    }
    for (const columnX of [-3.6, -1.8, 1.8, 3.6]) {
      windows.push([columnX, 1.25, 0.95, 1.45]);
    }
    addHouseFacade(stage, -4.42, 9.4, 9.2, '#c98a72', windows);
    stage.mesh(
      {
        z: -4.42,
      },
      (painter) => {
        painter.box(0, 0, 0.1, 1.5, 2.75, 0.06, linearColor('#efe7d6'));
        painter.box(0, 0, 0.14, 1.16, 2.45, 0.06, [0.01, 0.01, 0.012, 0]);
      },
    );
    for (const side of [-1, 1]) {
      stage.mesh(
        {
          x: side * 5.75,
          z: -2.75,
          a: side * 62,
        },
        (painter) => {
          painter.box(0, 0, 0, 3.7, 9.2, 0.16, linearColor('#b87a64'));
          painter.box(0, 0, 0.05, 3.76, 0.7, 0.2, linearColor('#8d8578'));
          painter.box(0, 9.2, 0.06, 3.9, 0.22, 0.5, linearColor('#efe7d6'));
          for (const floorY of [1.25, 4, 6.7]) {
            for (const windowX of [-0.95, 0.95]) {
              painter.box(windowX, floorY, 0.075, 1.14, 1.6, 0.05, linearColor('#efe7d6'));
              painter.box(windowX, floorY + 0.1, 0.09, 0.9, 1.4, 0.03, [0.03, 0.04, 0.05, 0.3]);
              painter.box(windowX, floorY + 0.1, 0.115, 0.05, 1.4, 0.03, linearColor('#efe7d6'));
              painter.box(windowX, floorY - 0.06, 0.14, 1.3, 0.08, 0.2, linearColor('#efe7d6'));
            }
          }
        },
      );
    }
    const windowPanes = windows.map(([windowX, windowY]) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.box(windowX, windowY + 0.1, -4.42 + 0.12, 0.95, 1.45, 0.02, [0.95, 0.43, 0.05, 0.95]);
          painter.box(windowX, windowY + 0.1, -4.42 + 0.14, 0.05, 1.45, 0.02, linearColor('#efe7d6'));
        },
      );
      return bone;
    });
    const neighborWindows = [1, 3, 5, 9, 7, 10, 13];
    const neighbors = neighborWindows.map((windowIndex, i) => createWindowNeighbor(stage, i));
    const boy = stage.man({
      x: 0,
      z: 1.4,
      a: 180,
      top: '#f2c81e',
      wear: 'zip',
      pants: '#2f5bb7',
      hat: 'cap',
      hatc: '#c8302a',
      hair: '#8a4a1c',
    });
    const ballBone = stage.bone();
    stage.mesh(
      {
        bone: ballBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0, 0, 0.2, linearColor('#f4f4f0'), 12);
        for (let i = 0; i < 6; i++) {
          const angle = i * 2.4;
          const y = -0.13 + i * 0.052;
          const radius = Math.sqrt(0.04 - y * y);
          addSphereShape(painter, Math.cos(angle) * radius * 0.86, y, Math.sin(angle) * radius * 0.86, 0.055, linearColor('#17181a'), 6);
        }
      },
    );
    const echoArcs = [0, 1, 2].map((i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const points = [];
          for (let k = 0; k <= 10; k++) {
            const angle = (-50 + k * 10) * DEGREE;
            points.push([Math.cos(angle) * (0.7 + i * 0.35), Math.sin(angle) * (0.7 + i * 0.35), 0]);
          }
          addTubePath(painter, points, 0.04, linearColor('#ffd21a', 2), 4);
        },
      );
      return bone;
    });
    const echoRing = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: echoRing,
      },
      (painter) => {
        const ring = ellipseRing(0, 0, 0, 0.6, 0.6, 20).map(([x, , z]) => [x, z, 0]);
        ring.forEach((point, i) => addTubePath(painter, [point, ring[(i + 1) % 20]], 0.045, linearColor('#ffd21a', 2), 4));
      },
    );
    const lyokhas = ([
      [
        '#e0467a',
        1,
        1.62,
        {
          long: 1,
          hair: '#c8a050',
          skirt: 1,
        },
      ],
      [
        '#3a7a4a',
        0,
        1.9,
        {
          beard: 1,
          fat: 1,
        },
      ],
      [
        '#e8502a',
        0,
        1.2,
        {
          hat: 'cap',
          hatc: '#2f5bb7',
        },
      ],
      [
        '#8a8f98',
        0,
        1.66,
        {
          hat: 'kepka',
          must: 1,
          beard: 1,
          hair: '#dddddd',
        },
      ],
      [
        '#f4f4f0',
        0,
        1.76,
        {
          shorts: 1,
          wear: 'tee',
          hair: '#3a2414',
        },
      ],
    ] as [string, number, number, PersonSpec][]).map(([topColor, isWoman, height, extras], i) => ({
      x: [-3.4, -2, 2, 3.3, -1][i],
      z: [-0.2, -1, -0.9, 0, -1.9][i],
      man: stage.man({
        x: 0,
        z: -5,
        a: 0,
        isFemale: isWoman,
        height,
        top: topColor,
        pants: '#33415c',
        ...extras,
        solid: false,
      }),
    }));
    const echoWords = [
      [2, 2.4],
      [1.5, 1.7],
      [1.1, 1.3],
      [0.8, 1],
    ].map(([wordScale, unused], i): [number, SpeechSign] => [wordScale, createThoughtSign(stage, ['ЛЁХА!', 'ЛЁХА!', 'Лёха…', 'ёха…'][i], 1.9)]);
    const whichBubble = createThoughtSign(stage, 'Какой Лёха?', 2.4);
    const oopsBubble = createThoughtSign(stage, 'Ой', 1.2);
    const goOutBubble = createThoughtSign(stage, 'Гулять!', 1.8);
    const answerBubbles = ['Я!', 'Я!', 'Щас!', 'Я Лёха!'].map((text, i) => createThoughtSign(stage, text, [1.1, 1.1, 1.4, 1.9][i]));
    const chorusBubble = createThoughtSign(stage, 'И Я-Я-Я!', 2.2);
    const echoPath = [
      [0.5, 2.3, 1.2],
      [4.6, 4.2, -2.2],
      [-4.6, 5.4, -2.2],
      [2.2, 6.4, -3.4],
      [-0.6, 7, -3.4],
    ];
    const echoTimes = [1.7, 2.6, 3.6, 4.6, 5.5];
    return {
      tick(time: number) {
        time = loopTime(time, 32);
        const clock = clampNonNegative(time);
        echoWords.forEach(([wordScale, bubble], i) => {
          const startTime = echoTimes[i];
          const endTime = echoTimes[i + 1];
          const t = clampUnit((clock - startTime) / (endTime - startTime));
          const from = echoPath[i];
          const to = echoPath[i + 1];
          bubble.show(
            lerp(from[0], to[0], t),
            lerp(from[1], to[1], t) + 0.4 * Math.sin(t * Math.PI),
            lerp(from[2], to[2], t),
            clock > startTime - 0.5 * ((i == 0) as unknown as number) && clock < endTime + (i == 3 ? 0.3 : 0)
              ? wordScale *
                  0.85 *
                  (i == 0 ? smoothStepPose(clock, startTime - 0.5, startTime) : 1) *
                  (i == 3 ? 1 - smoothStepPose(clock, endTime - 0.2, endTime + 0.3) : 1)
              : 0,
          );
        });
        const ringIndex = [2.6, 3.6, 4.6].findIndex((ringTime) => clock > ringTime && clock < ringTime + 0.7);
        const ringShare = ringIndex < 0 ? 0 : (clock - [2.6, 3.6, 4.6][ringIndex]) / 0.7;
        echoRing.set(
          ringIndex >= 0
            ? {
                x: echoPath[ringIndex + 1][0],
                y: echoPath[ringIndex + 1][1] + 0.3,
                z: echoPath[ringIndex + 1][2] + 0.2,
                scale: (0.6 + 2 * ringShare) * (1 - smoothStepPose(ringShare, 0.6, 1)),
                a: ringIndex == 0 ? -40 : ringIndex == 1 ? 40 : 0,
              }
            : HIDDEN_PLACE,
        );
        const leg = echoTimes.findIndex((legTime, i) => i < 4 && clock > legTime && clock < echoTimes[i + 1]);
        echoArcs.forEach((arc, i) => {
          if (leg < 0) {
            return arc.set(HIDDEN_PLACE);
          }
          const from = echoPath[leg];
          const to = echoPath[leg + 1];
          const t = clampUnit((clock - echoTimes[leg]) / (echoTimes[leg + 1] - echoTimes[leg]) - 0.1);
          const arcScale = [1, 0.8, 0.6, 0.45][leg];
          arc.set({
            x: lerp(from[0], to[0], t),
            y: lerp(from[1], to[1], t) + 0.1,
            z: lerp(from[2], to[2], t) - 0.1,
            roll: Math.atan2(to[1] - from[1], to[0] - from[0]) / DEGREE + 180,
            scale: arcScale,
          });
        });
        const isWindowLit = (windowIndex: number) => {
          const wakeTime = 10.6 + ((windowIndex * 5) % 7) * 0.3;
          return (clock > wakeTime && clock < 28.6 + ((windowIndex * 3) % 5) * 0.4) || (windowIndex == 6 && clock > 7.4);
        };
        windowPanes.forEach((pane, i) => pane.set(isWindowLit(i) ? {} : HIDDEN_PLACE));
        neighbors.forEach((neighbor, i) => {
          const windowIndex = neighborWindows[i];
          const [windowX, windowY] = windows[windowIndex];
          const leanTime = 11 + i * 0.28;
          const leanOut = rampUpDown(clock, leanTime, leanTime + 0.3, 17 + i * 0.2, 17.4 + i * 0.2);
          neighbor.set(
            leanOut > 0.02
              ? {
                  x: windowX + 0.05,
                  y: windowY + 0.42 + 0.05 * Math.sin(clock * 9 + i),
                  z: -4.42 + lerp(-0.2, 0.36, leanOut),
                  pitch: 16,
                  roll: 8 * Math.sin(clock * 7 + i * 2),
                  scale: 1.2,
                }
              : HIDDEN_PLACE,
          );
        });
        const isShouting = (clock > 1 && clock < 2.4) || (clock > 9 && clock < 10.6);
        boy.pose(
          isShouting
            ? composePose(
                {
                  ...namedPoses.relax,
                  torso: [-14, 0, 0],
                  head: [-8, 0, 0],
                },
                handPoses.handAtMouth,
                handPoses.toLeftHand(handPoses.handAtMouth),
              )
            : clock > 6.6 && clock < 9
              ? {
                  ...namedPoses.relax,
                  torso: [-10, 0, 0],
                  head: [-40, 30 * Math.sin(clock * 2.4), 0],
                  leftArm: [20, 30, 0],
                  rightArm: [20, 30, 0],
                  leftLeg: [14, 8],
                }
              : clock > 11 && clock < 17.6
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [-26, 34 * Math.sin(clock * 2.6), 0],
                    },
                    handPoses.shrugHand,
                    handPoses.toLeftHand(handPoses.shrugHand),
                  )
                : clock > 18 && clock < 25
                  ? {
                      ...namedPoses.belt,
                      head: [0, 20 * Math.sin(clock * 1.5), 0],
                    }
                  : {
                      ...namedPoses.relax,
                      head: [clock < 1 ? -10 : -20, 0, 0],
                    },
        );
        lyokhas.forEach(({ x: spotX, z: spotZ, man }, i) => {
          const comeTime = 16.4 + i * 0.55;
          const come = smoothStepPose(clock, comeTime, comeTime + 2);
          const leave = smoothStepPose(clock, 28.2 + i * 0.3, 30 + i * 0.3);
          const presence = come * (1 - leave);
          const isMoving = (come > 0 && come < 1) || (leave > 0 && leave < 1);
          const walkX = lerp(0, spotX, Math.max(0, (presence - 0.2) / 0.8));
          const walkZ = lerp(-4.75, spotZ, presence);
          man.at(
            walkX,
            walkZ,
            isMoving ? Math.atan2((spotX - 0) * (leave > 0 ? -1 : 1), (spotZ + 4.7) * (leave > 0 ? -1 : 1)) / DEGREE : spotX > 0 ? -70 : 70,
          );
          man.y = 0;
          if (presence <= 0) {
            return stowMan(man);
          }
          const kick =
            clock > 21.4 && clock < 27.8
              ? rampUpDown(
                  clock,
                  21.4 + ((i * 2) % 5) * 1.1,
                  21.6 + ((i * 2) % 5) * 1.1,
                  21.8 + ((i * 2) % 5) * 1.1,
                  22.2 + ((i * 2) % 5) * 1.1,
                )
              : 0;
          man.pose(
            isMoving
              ? makeWalkPose(clock * 2.4 + i * 0.3, 1.1)
              : {
                  ...namedPoses.relax,
                  rightLeg: [70 * kick - 4, 6],
                  rightKnee: 20 * kick,
                  leftArm: [12 + 30 * kick, 13 + 16 * kick, 0],
                  rightArm: [12, 13 + 12 * kick, 0],
                  leftElbow: 44,
                  rightElbow: 44,
                  torso: [-8 * kick, 0, 0],
                  dy: 0,
                },
          );
          if (!isMoving) {
            man.y = Math.abs(Math.sin(clock * 5 + i)) * 0.05;
          }
        });
        const unusedOrder = [0, 3, 1, 4, 2];
        const passPhase = (clock - 21.6) / 1.1;
        const passIndex = Math.floor(passPhase);
        const passShare = passPhase - passIndex;
        const receiver = (index: number) => lyokhas[((((index % 5) + 5) % 5) * 2) % 5];
        const passer = receiver(passIndex);
        const catcher = receiver(passIndex + 1);
        if (clock > 21.6 && clock < 27.6) {
          ballBone.set({
            x: lerp(passer.x, catcher.x, passShare),
            y: 0.2 + 3 * passShare * (1 - passShare),
            z: lerp(passer.z, catcher.z, passShare) + 0.5,
            pitch: clock * 400,
          });
        } else {
          ballBone.set({
            x: 0.8,
            y: 0.2,
            z: 1.7,
            pitch: 0,
          });
        }
        whichBubble.show(-0.3, 6.1, -4.42 + 1.6, 1.8 * rampUpDown(clock, 7, 7.3, 8.9, 9.2));
        oopsBubble.show(0.4, 2.2, 1.6, 1.3 * rampUpDown(clock, 7.8, 8, 9, 9.2));
        goOutBubble.show(0.5, 2.3, 1.6, 1.5 * rampUpDown(clock, 9.2, 9.5, 10.8, 11));
        answerBubbles.forEach((bubble, i) => {
          const windowIndex = neighborWindows[[0, 1, 2, 5][i]];
          bubble.show(
            windows[windowIndex][0] + 0.3,
            Math.min(7.2, windows[windowIndex][1] + 1.25),
            -4.42 + 1,
            1.25 * rampUpDown(clock, 11.4 + i * 0.6, 11.6 + i * 0.6, 15.4 + i * 0.3, 15.7 + i * 0.3),
          );
        });
        chorusBubble.show(0, 6.1, -4.42 + 1.6, 1.8 * rampUpDown(clock, 23.4, 23.7, 26.6, 27));
      },
    };
  },
};

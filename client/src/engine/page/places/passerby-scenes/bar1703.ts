import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneOnActor,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { headingDegrees, lerpAngle } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Grip } from '../../people/pose-library.ts';

export const bar1703Scene: Scene = {
  id: 'bar1703',
  title: 'Спор в рифму у «1703»',
  words: ['1703', 'бар', 'баттл', 'рэп', 'рифма', 'лиговский', 'спор', 'стихи'],
  x: 2557.5,
  y: -1547.7,
  yaw: 113,
  cameraView: [0.1, 7.6, 0.05, -1, 3],
  clear: 6.5,
  near: 42,
  r: 26,
  lit: 1.3,
  note: 'Лиговский, 50, двор бара «1703». Когда-то спор в рифму отсюда слышала вся страна.',
  build(scene) {
    const woodBrown = linearColor('#5a3a26');
    const darkIron = linearColor('#2a2d31', 0.1);
    scene.mesh(
      {
        x: 3.72,
        z: -1.2,
        a: 90,
      },
      (painter) => {
        painter.box(0, 0, 0, 1.5, 2.75, 0.1, darkIron);
        painter.box(0, 0.1, 0.05, 1.14, 2.4, 0.05, woodBrown);
        painter.box(0, 1.25, 0.08, 0.7, 0.9, 0.02, [1, 0.72, 0.34, 0.7]);
        painter.box(0.42, 1.05, 0.1, 0.04, 0.34, 0.05, linearColor('#c9a14a', 0.1));
        painter.box(0, 0, 0.45, 1.9, 0.13, 0.8, linearColor('#77736d'));
      },
    );
    addSignPanel(
      scene,
      {
        x: 3.72 - 0.07,
        y: 2.95,
        z: -1.2,
        a: 90,
        glow: 0.7,
      },
      2.6,
      0.7,
      'БАР 1703',
      {
        background: '#17181a',
        textColor: '#f2be2c',
      },
    );
    scene.mesh(
      {
        x: 3.72,
        z: 0.1,
      },
      (painter) => {
        addTubePath(
          painter,
          [
            [0, 3.75, 0],
            [-1.55, 3.75, 0],
          ],
          0.025,
          darkIron,
          6,
        );
        for (const chainX of [-0.35, -1.4]) {
          addTubePath(
            painter,
            [
              [chainX, 3.75, 0],
              [chainX, 3.62, 0],
            ],
            0.012,
            darkIron,
            4,
          );
        }
        painter.box(-0.88, 2.95, 0, 1.36, 0.68, 0.1, darkIron);
      },
    );
    addSignPanel(
      scene,
      {
        x: 3.72 - 0.88,
        y: 2.98,
        z: 0.158,
        glow: 0.7,
      },
      1.3,
      0.62,
      '1703',
      {
        background: '#17181a',
        textColor: '#f2be2c',
        edge: '#f2be2c',
      },
    );
    addSignPanel(
      scene,
      {
        x: 3.72 - 0.88,
        y: 2.98,
        z: 0.042,
        a: 180,
        glow: 0.7,
      },
      1.3,
      0.62,
      '1703',
      {
        background: '#17181a',
        textColor: '#f2be2c',
        edge: '#f2be2c',
      },
    );
    scene.mesh(
      {
        x: 3.72,
        z: -2.7,
      },
      (painter) => {
        addTubePath(
          painter,
          [
            [0, 3.4, 0],
            [-0.3, 3.65, 0],
            [-0.75, 3.6, 0],
          ],
          0.022,
          darkIron,
          6,
        );
        painter.cylinder(
          -0.75,
          3.32,
          0,
          [
            [0.2, 0],
            [0.15, 0.18],
            [0.05, 0.27],
            [0, 0.28],
          ],
          darkIron,
          12,
        );
        addSphereShape(painter, -0.75, 3.32, 0, 0.1, [1, 0.8, 0.45, 0.7], 8);
      },
    );
    scene.mesh(
      {
        x: -3.3,
        z: -2.2,
      },
      (painter) => {
        for (const [crateX, crateZ, crateTop] of [
          [0, 0, 0.62],
          [0.62, 0.1, 0.62],
          [0.28, 0.02, 1.24],
        ]) {
          painter.box(crateX * 0.95, crateTop - 0.62, crateZ, 0.56, 0.6, 0.5, linearColor(crateTop > 1 ? '#8a6a42' : '#7a5a36'));
        }
      },
    );
    scene.solid(-3, -2.1, 0.55);
    const poet = scene.man({
      x: -1.25,
      z: 0.1,
      a: 62,
      top: '#2b2f38',
      wear: 'coat',
      coat: 1,
      pants: '#1b1c20',
      shoes: '#17181a',
      hair: '#3a2a1e',
      style: 'part',
      glasses: 1,
      rightHandPose: 3,
      height: 1.84,
    });
    const rapper = scene.man({
      x: 1.25,
      z: 0.1,
      a: -62,
      top: '#c8303a',
      wear: 'zip',
      pants: '#23262e',
      shoes: '#f2f2ee',
      hair: '#c8a050',
      style: 'curly',
      height: 1.74,
    });
    const judge = scene.man({
      x: 0,
      z: -1.5,
      a: 0,
      top: '#e8e6de',
      wear: 'shirt',
      vest: '#23262e',
      pants: '#33363c',
      hair: '#8a8680',
      style: 'side',
      must: 1,
      rightHandPose: 1,
      lite: 1,
      height: 1.72,
    });
    scene.mesh(
      {
        man: rapper,
        hold: 'hip',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.182, -0.72, 0, 0.008, 0.66, 0.03, linearColor('#f2f2ee'));
        }
      },
    );
    const bookBone = scene.bone();
    scene.mesh(
      {
        bone: bookBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.loft(
            [[-0.13], [0.13]].map(([pageZ]) => [
              [0, 0, pageZ],
              [side * 0.17, 0.045, pageZ],
              [side * 0.17, 0.055, pageZ],
              [0, 0.025, pageZ],
            ]),
            linearColor('#efe8d6'),
          );
          painter.loft(
            [[-0.14], [0.14]].map(([coverZ]) => [
              [0, -0.014, coverZ],
              [side * 0.18, 0.033, coverZ],
              [side * 0.18, 0.045, coverZ],
              [0, 0, coverZ],
            ]),
            linearColor('#7a2230'),
          );
          for (let textLine = 0; textLine < 5; textLine++) {
            painter.box(side * 0.09, 0.043, -0.09 + textLine * 0.045, 0.11, 0.004, 0.008, linearColor('#8a8272'));
          }
        }
      },
    );
    const watchBone = scene.bone();
    scene.mesh(
      {
        bone: watchBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0.02,
          0,
          [
            [0, -0.012],
            [0.048, -0.012],
            [0.048, 0.012],
            [0, 0.012],
          ],
          linearColor('#c4c9cd', 0.1),
          16,
        );
        painter.cylinder(
          0,
          0.034,
          0,
          [
            [0, 0],
            [0.038, 0],
          ],
          linearColor('#ffffff'),
          14,
        );
      },
    );
    const spectators = ([
      [-2.6, -1.5, 48, '#3d5a80', 0],
      [-1.75, -2.5, 28, '#6a4a7a', 1],
      [-0.7, -3, 10, '#4a5a3a', 0],
      [0.75, -3, -10, '#b0763a', 1],
      [1.75, -2.5, -28, '#33415c', 0],
      [2.65, -1.6, -48, '#8a3a3a', 0],
    ] as [number, number, number, string, number][]).map(([x, z, heading, topColor, isWoman], spectatorIndex) =>
      scene.man({
        x,
        z,
        a: heading,
        isFemale: isWoman,
        top: topColor,
        pants: ['#23262e', '#3f5a80', '#2a2a2e'][spectatorIndex % 3],
        hat: (['beanie', 'none', 'cap', 'none', 'none', 'hood'] as const)[spectatorIndex],
        hatc: spectatorIndex == 5 ? topColor : '#22252e',
        long: isWoman,
        hair: ['#3a2414', '#a8743a', '#2a1a10', '#5a2f1a', '#2a1a10', '#3a2a1e'][spectatorIndex],
        lite: 1,
        height: isWoman ? 1.66 : 1.74 + 0.03 * (spectatorIndex % 4),
      }),
    );
    const waiter = scene.man({
      x: 3.72 - 0.6,
      z: -1.2,
      a: -90,
      top: '#4a7a5a',
      wear: 'knit',
      pants: '#5a4a3a',
      hair: '#8a5a2a',
      beard: 1,
      fat: 0.5,
      height: 1.78,
    });
    const trayBone = scene.bone(HIDDEN_PLACE);
    const cupBones = [0, 1, 2].map(() => scene.bone(HIDDEN_PLACE));
    const steamBones = cupBones.map(() => scene.bone(HIDDEN_PLACE));
    scene.mesh(
      {
        bone: trayBone,
      },
      (painter) =>
        painter.cylinder(
          0,
          -0.012,
          0,
          [
            [0, 0],
            [0.21, 0],
            [0.23, 0.03],
            [0.215, 0.03],
            [0.2, 0.012],
            [0, 0.012],
          ],
          linearColor('#c0a060', 0.1),
          20,
        ),
    );
    cupBones.forEach((cup) =>
      scene.mesh(
        {
          bone: cup,
        },
        (painter) => {
          painter.cylinder(
            0,
            -0.05,
            0,
            [
              [0.03, 0],
              [0.034, 0.055],
              [0.034, 0.06],
              [0.03, 0.012],
            ],
            linearColor('#b8bcc0', 0.1),
            12,
          );
          painter.cylinder(
            0,
            0,
            0,
            [
              [0.029, 0],
              [0.031, 0.05],
              [0, 0.05],
            ],
            linearColor('#a8481a', 0.1),
            12,
          );
        },
      ),
    );
    steamBones.forEach((steam) =>
      scene.mesh(
        {
          bone: steam,
          air: 1,
        },
        (painter) => {
          for (let puff = 0; puff < 3; puff++) {
            addSphereShape(
              painter,
              0.015 * Math.sin(puff * 2),
              0.05 + puff * 0.055,
              0,
              0.022 + 0.008 * puff,
              [5, 1, 1, 0.16 - 0.04 * puff],
              7,
            );
          }
        },
      ),
    );
    const chapterSpeech = createThoughtSign(
      scene,
      `\u0413\u043B\u0430\u0432\u0430 \u0432\u0442\u043E\u0440\u0430\u044F,
\u0430\u0431\u0437\u0430\u0446 \u0448\u0435\u0441\u0442\u043E\u0439!`,
      2.6,
    );
    const noBookSpeech = createThoughtSign(
      scene,
      `\u0410 \u044F \u0431\u0435\u0437 \u043A\u043D\u0438\u0436\u043A\u0438,
\u0437\u0430\u0442\u043E \u043F\u0440\u043E\u0441\u0442\u043E\u0439!`,
      2.6,
    );
    const cheerSpeech = createThoughtSign(scene, 'У-у-у!', 1.4);
    const greeksSpeech = createThoughtSign(
      scene,
      `\u0426\u0438\u0442\u0438\u0440\u0443\u044E \u0433\u0440\u0435\u043A\u043E\u0432:
\u0442\u0430\u043C \u0432\u0441\u0451 \u043F\u0440\u043E \u043C\u0435\u043D\u044F!`,
      2.8,
    );
    const kupchinoSpeech = createThoughtSign(
      scene,
      `\u0410 \u044F \u0438\u0437 \u041A\u0443\u043F\u0447\u0438\u043D\u043E.
\u0417\u0434\u043E\u0440\u043E\u0432\u043E, \u0440\u043E\u0434\u043D\u044F!`,
      2.8,
    );
    const timeSpeech = createThoughtSign(scene, 'Время!', 1.5);
    const teaSpeech = createThoughtSign(
      scene,
      `\u0427\u0430\u0439 \u0441\u0442\u044B\u043D\u0435\u0442.
\u041D\u0438\u0447\u044C\u044F?`,
      2.2,
    );
    const drawSpeech = createThoughtSign(scene, 'Ничья.', 1.5);
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 33;
        const timeWindow = (from: number, to: number) => rampUpDown(cycleTime, from, from + 0.3, to - 0.3, to);
        const poetTurn = clampUnit(timeWindow(1, 4.4) + timeWindow(9.6, 12.9));
        const rapperTurn = clampUnit(timeWindow(4.6, 8) + timeWindow(13, 16.4));
        const crowdHype = clampUnit(timeWindow(7.6, 9.8) + timeWindow(15.8, 17.6));
        const isTeaTime = cycleTime > 22.6 && cycleTime < 29.4;
        const truce = smoothStepPose(cycleTime, 22.2, 22.9) * (1 - smoothStepPose(cycleTime, 29, 29.6));
        const sipWeight = (sipShift: number) => rampUpDown((cycleTime + sipShift) % 2.6, 0.6, 1, 1.6, 2);
        poet.at(-1.25 + 0.12 * poetTurn, 0.1, lerp(62, 48, truce)).pose(
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [2 + 5 * poetTurn, 0, 0],
                head: [poetTurn ? 14 * Math.sin(cycleTime * 1.3) * (1 - rapperTurn) : 0, 0, 0],
              },
              poetTurn > 0.4
                ? {
                    handPoint: [-0.24, 1.6 + 0.05 * Math.sin(cycleTime * 7), 0.26],
                    fingerDirection: [0.05, 1, 0.12],
                    palmNormal: [0.7, 0, 0.6],
                    elbowDirection: [-0.7, -1, 0.1],
                  }
                : {
                    handPoint: [0, 1.2, 0.36],
                    fingerDirection: [0.75, -0.2, 0.6],
                    palmNormal: [0, -1, 0],
                    elbowDirection: [-0.6, -1, -0.2],
                  },
              mirrorHandPose({
                handPoint: [-0.13, 1.12, 0.33],
                fingerDirection: [0.35, 0.05, 1],
                palmNormal: [0.1, 1, 0],
                elbowDirection: [-0.4, -1, -0.3],
              }),
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [-6 * sipWeight(0.3), 0, 0],
              },
              blendGrip(handPoses.holdCup, handPoses.sipCup, sipWeight(0.3)),
              mirrorHandPose({
                handPoint: [-0.13, 1.12, 0.33],
                fingerDirection: [0.35, 0.05, 1],
                palmNormal: [0.1, 1, 0],
                elbowDirection: [-0.4, -1, -0.3],
              }),
            ),
            truce,
          ),
        );
        setBoneOnActor(bookBone, poet, {
          x: 0.13,
          y: 1.15,
          z: 0.35,
          pitch: -14,
        });
        {
          const beat = cycleTime * 6.2;
          const energy = rapperTurn;
          const swing = 0.35 + 0.65 * energy;
          rapper.at(1.25 - 0.12 * rapperTurn + 0.05 * Math.sin(beat / 2) * (1 - truce), 0.1, lerp(-62, -48, truce)).pose(
            blendPoses(
              {
                ...namedPoses.relax,
                torso: [6 * energy + 4 * Math.sin(beat) * swing, 14 * Math.sin(beat / 2) * swing, 6 * Math.sin(beat / 2) * swing],
                head: [4 * Math.sin(beat), 0, -8 * Math.sin(beat / 2) * swing],
                leftLeg: [8 + 8 * Math.sin(beat / 2) * swing, 8],
                rightLeg: [8 - 8 * Math.sin(beat / 2) * swing, 8],
                leftKnee: 16 + 14 * Math.sin(beat / 2) * swing,
                rightKnee: 16 - 14 * Math.sin(beat / 2) * swing,
                leftArm: [lerp(14, 62 + 22 * Math.sin(beat), energy), lerp(10, 26, energy), 0],
                rightArm: [lerp(14, 70 - 24 * Math.sin(beat), energy), lerp(10, 24, energy), 0],
                leftElbow: lerp(30, 64, energy),
                rightElbow: lerp(30, 58, energy),
              },
              poseWithHands(
                {
                  ...namedPoses.relax,
                  head: [-6 * sipWeight(1.5), 0, 0],
                },
                blendGrip(handPoses.holdCup, handPoses.sipCup, sipWeight(1.5)),
              ),
              truce,
            ),
          );
        }
        const judgeCall = timeWindow(15.9, 18);
        judge.at(0, -1.5, 0).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [judgeCall > 0.3 || truce > 0.5 ? 0 : 18, judgeCall < 0.3 ? 16 * (rapperTurn - poetTurn) : 0, 0],
            },
            judgeCall > 0.4
              ? {
                  handPoint: [-0.2, 1.86, 0.1],
                  fingerDirection: [0, 1, 0],
                  palmNormal: [0.3, 0, 1],
                  elbowDirection: [-1, 0.2, 0],
                }
              : makeHandPose('R', [-0.06, 1.27, 0.31], [0.1, 0.6, -0.8], [0.75, 0, -0.6], [-0.5, -1, -0.2]),
            judgeCall > 0.4 ? mirrorHandPose(handPoses.stopHand) : mirrorHandPose(handPoses.handOnHip),
          ),
        );
        setBoneToHand(watchBone, judge, 'R', {
          y: 0.045,
        });
        spectators.forEach((spectator, spectatorIndex) => {
          const hype = clampUnit(crowdHype * 1.4 - 0.08 * spectatorIndex);
          const hop = Math.abs(Math.sin(cycleTime * 8 + spectatorIndex * 1.3)) * 0.07 * hype;
          spectator.at(spectator.x, spectator.z, spectator.a, hop);
          spectator.pose(
            blendPoses(
              {
                ...(spectatorIndex % 2 ? namedPoses.crossed : namedPoses.pockets),
                head: [
                  0,
                  20 * (rapperTurn - poetTurn) * (spectatorIndex < 3 ? 0.6 : -0.6) * -1 + 6 * Math.sin(cycleTime * 0.7 + spectatorIndex),
                  0,
                ],
              },
              {
                ...namedPoses.hands,
                leftArm: [150 + 14 * Math.sin(cycleTime * 8 + spectatorIndex), 24, 0],
                rightArm: [150 - 14 * Math.sin(cycleTime * 8 + spectatorIndex), 24, 0],
              },
              hype,
            ),
          );
        });
        {
          const waiterOut = smoothStepPose(cycleTime, 18.2, 21);
          const waiterBack = smoothStepPose(cycleTime, 29.8, 32.2);
          const waiterAway = waiterOut * (1 - waiterBack);
          const isWalking = (cycleTime > 18.2 && cycleTime < 21) || (cycleTime > 29.8 && cycleTime < 32.2);
          const waiterX = lerp(3.72 - 0.6, 0, waiterAway);
          const waiterZ = lerp(-1.2, -0.5, waiterAway);
          waiter.at(
            waiterX,
            waiterZ,
            isWalking
              ? waiterBack
                ? headingDegrees(1, -0.23)
                : headingDegrees(-1, 0.23)
              : waiterAway > 0.5
                ? lerpAngle(headingDegrees(-1, 0.23), 0, smoothStepPose(cycleTime, 21, 21.7))
                : -90,
          );
          waiter.pose(
            poseWithHands(
              {
                ...(isWalking ? makeWalkPose(cycleTime * 1.05, 0.8) : namedPoses.relax),
                torso: [waiterAway > 0.9 ? 6 : 2, 0, 0],
              },
              {
                handPoint: [-0.17, 1.1, 0.36],
                fingerDirection: [0.3, 0.05, 1],
                palmNormal: [0.1, 1, 0],
                elbowDirection: [-0.6, -1, -0.3],
              },
              mirrorHandPose({
                handPoint: [-0.17, 1.1, 0.36],
                fingerDirection: [0.3, 0.05, 1],
                palmNormal: [0.1, 1, 0],
                elbowDirection: [-0.6, -1, -0.3],
              }),
            ),
          );
          setBoneOnActor(trayBone, waiter, {
            y: 1.15,
            z: 0.42,
          });
          cupBones.forEach((cup, cupIndex) => {
            const isInHand = isTeaTime && cupIndex < 2 && truce > 0.5;
            if (isInHand) {
              setBoneToHand(cup, cupIndex ? rapper : poet, 'R', {
                y: 0,
                scale: 1.1,
              });
            } else {
              setBoneOnActor(cup, waiter, {
                x: [0.1, -0.1, 0][cupIndex],
                y: 1.215,
                z: [0.44, 0.44, 0.33][cupIndex],
                scale: 1.05,
              });
            }
            const hand = isInHand ? (cupIndex ? rapper : poet).hand('R') : null;
            if (isInHand) {
              steamBones[cupIndex].set({
                x: hand!.x,
                y: hand!.y + 0.06,
                z: hand!.z,
                scale: 1 + 0.12 * Math.sin(cycleTime * 4 + cupIndex),
              });
            } else {
              setBoneOnActor(steamBones[cupIndex], waiter, {
                x: [0.1, -0.1, 0][cupIndex],
                y: 1.26 + 0.01 * Math.sin(cycleTime * 4 + cupIndex),
                z: [0.44, 0.44, 0.33][cupIndex],
                scale: 1 + 0.12 * Math.sin(cycleTime * 4 + cupIndex),
              });
            }
          });
        }
        chapterSpeech.show(-1.2, 2.25, 0.2, timeWindow(1.1, 4.3));
        noBookSpeech.show(1.2, 2.15, 0.2, timeWindow(4.7, 7.9));
        cheerSpeech.show(0, 2.3, -2.8, timeWindow(8, 9.6));
        greeksSpeech.show(-1.2, 2.25, 0.2, timeWindow(9.7, 12.8));
        kupchinoSpeech.show(1.2, 2.15, 0.2, timeWindow(13.1, 16.2));
        timeSpeech.show(0, 2.3, -1.4, timeWindow(16.3, 18.2));
        teaSpeech.show(0, 2.2, -0.4, timeWindow(20.4, 23.6));
        drawSpeech.show(-0.4, 2.25, 0.1, timeWindow(25, 27.4));
      },
    };
  },
};

const blendGrip = (fromGrip: Grip, toGrip: Grip, t: number) => {
  const blend: Grip & { a?: undefined } = {
    ...fromGrip,
    a: undefined,
  };
  for (const key of ['handPoint', 'fingerDirection', 'palmNormal', 'elbowDirection'] as const) {
    blend[key] = fromGrip[key]!.map((component: number, axis: number) => lerp(component, toGrip[key]![axis], t));
  }
  return blend;
};

// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, clampNonNegative, createStretchRod } from '../roadside-gags/kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const fontanScene: Scene = {
  id: 'fontan',
  title: 'Прорвало трубу — открыли фонтан',
  words: ['фонтан', 'труба', 'прорвало', 'авария', 'ленточка', 'водоканал', 'лиговский'],
  x: 2306,
  y: -522,
  yaw: 180,
  cameraView: [0, 12.4, 0, 0, 8],
  size: 30,
  clear: 12,
  near: 60,
  r: 34,
  note: 'Чинить дольше, чем открывать. Струя пять метров, вход свободный.',
  build(stage) {
    const waterBlue = [0.42, 0.72, 0.92, 0.1];
    const foamWhite = [0.78, 0.92, 1, 0.1];
    const darkSteel = linearColor('#1c1e22');
    const asphaltGrey = linearColor('#3a3c42');
    stage.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0.012,
        0,
        [
          [1.7, 0],
          [0, 0.004],
        ],
        [0.1, 0.2, 0.27, 0.3],
        24,
        1.3,
        1,
      );
      for (let i = 0; i < 13; i++) {
        const angle = (i / 13) * TAU;
        const radius = 1.5 + 0.25 * (i % 3);
        painter.box(
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius * 0.85,
          0.62,
          0.16 + 0.12 * (i % 3),
          0.42,
          asphaltGrey,
          0.75,
          0.7,
        );
      }
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.42, 0],
          [0.42, 0.22],
          [0.34, 0.24],
          [0.34, 0],
        ],
        linearColor('#a8722e', 0.1),
        14,
      );
      addTubePath(
        painter,
        [
          [-1.2, 0.22, 0.7],
          [-4.6, 0.22, 0.7],
        ],
        0.16,
        linearColor('#a8722e', 0.1),
        9,
      );
      painter.cylinder(
        -4.2,
        0.3,
        0.7,
        [
          [0.1, 0],
          [0.07, 0.55],
        ],
        linearColor('#8d949a', 0.1),
        8,
      );
    });
    const jetColumns = [0, 1, 2].map((layer) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const profile = [];
          for (let i = 0; i <= 8; i++) {
            profile.push([[0.3, 0.24, 0.17][layer] * (1 + 0.18 * Math.sin(i * 2.1 + layer * 2)), i / 8]);
          }
          painter.cylinder(0, 0, 0, profile, layer == 1 ? foamWhite : waterBlue, 9);
        },
      );
      return bone;
    });
    const jetCrownBone = stage.bone();
    stage.mesh(
      {
        bone: jetCrownBone,
      },
      (painter) => {
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * TAU;
          addSphereShape(
            painter,
            Math.cos(angle) * 0.42,
            -0.1 + 0.06 * (i % 2),
            Math.sin(angle) * 0.42,
            0.22,
            i % 2 ? waterBlue : foamWhite,
            7,
            0.8,
          );
        }
      },
    );
    const dropCount = 54;
    const drops = [...Array(dropCount)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) =>
          painter.cylinder(
            0,
            -0.12,
            0,
            [
              [0, 0],
              [0.07, 0.07],
              [0.045, 0.2],
              [0, 0.34],
            ],
            i % 2 ? waterBlue : foamWhite,
            5,
          ),
      );
      return bone;
    });
    const ripples = [...Array(8)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const ring = ellipseRing(0, 0, 0, 0.5, 0.5, 14);
          ring.forEach((point, i) => addTubePath(painter, [point, ring[(i + 1) % 14]], 0.025, foamWhite, 4));
        },
      );
      return bone;
    });
    const manholeBone = stage.bone();
    stage.mesh(
      {
        bone: manholeBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.06,
          0,
          [
            [0.52, 0],
            [0.52, 0.08],
            [0.46, 0.1],
            [0, 0.1],
          ],
          linearColor('#4a4e55', 0.1),
          18,
        );
        for (let i = 0; i < 4; i++) {
          painter.box(0, 0.04, -0.27 + i * 0.18, 0.7, 0.015, 0.05, darkSteel);
        }
      },
    );
    const valveWheelBone = stage.bone();
    stage.mesh(
      {
        bone: valveWheelBone,
      },
      (painter) => {
        const ring = ellipseRing(0, 0, 0, 0.36, 0.36, 14);
        ring.forEach((point, i) => addTubePath(painter, [point, ring[(i + 1) % 14]], 0.035, linearColor('#d8231a', 0.1), 5));
        for (const angle of [0, Math.PI / 2]) {
          addTubePath(
            painter,
            [
              [-Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35],
              [Math.cos(angle) * 0.35, 0, Math.sin(angle) * 0.35],
            ],
            0.025,
            linearColor('#d8231a', 0.1),
            5,
          );
        }
      },
    );
    const liftedWorker = stage.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#ff6a13',
      vest: '#c8d400',
      stripe: '#f4f4e8',
      pants: '#33415c',
      hat: 'helmet',
      hatc: '#ffffff',
      beard: 1,
      solid: false,
    });
    const valveMan = stage.man({
      x: -4.2,
      z: 1.35,
      a: 180,
      top: '#2f6fb0',
      pants: '#33415c',
      hat: 'kepka',
      fat: 0.5,
      must: 1,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const official = stage.man({
      x: 3.1,
      z: 1.7,
      a: -100,
      top: '#33415c',
      wear: 'suit',
      pants: '#23262e',
      hair: '#8a8f98',
      fat: 0.8,
      glasses: 1,
      rightHandPose: 1,
    });
    const womanOfficial = stage.man({
      x: 1.2,
      z: 2.2,
      a: -20,
      isFemale: 1,
      top: '#e0467a',
      skirt: 1,
      pants: '#e0467a',
      long: 1,
      hair: '#c8a050',
    });
    const bathers = [
      stage.man({
        rightHandPose: 1,
        x: -1.9,
        z: 1.5,
        a: 20,
        top: '#d8a888',
        shorts: 1,
        pants: '#2f9fd0',
        hat: 'none',
        hair: '#f4f4f0',
        fat: 0.8,
      }),
      stage.man({
        rightHandPose: 1,
        x: 4.6,
        z: 0.4,
        a: -90,
        isFemale: 1,
        top: '#f2c81e',
        pants: '#2f7f86',
        hat: 'panama',
        hatc: '#f4f4f0',
      }),
      stage.man({
        x: -3,
        z: -1.4,
        a: 70,
        height: 1.25,
        top: '#7ad03a',
        pants: '#2f5bb7',
        hat: 'cap',
        hatc: '#e8502a',
      }),
    ];
    stage.mesh(
      {
        man: bathers[0],
        hold: 'head',
      },
      (painter) => {
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * TAU;
          addSphereShape(painter, Math.cos(angle) * 0.1, 0.12 + 0.04 * (i % 3), Math.sin(angle) * 0.1, 0.085, linearColor('#ffffff'), 7);
        }
      },
    );
    handPoses.attachToHand(stage, bathers[0], 0, {}, (painter) => {
      addTubePath(
        painter,
        [
          [0, 0, -0.13],
          [0, 0, 0.12],
        ],
        0.02,
        linearColor('#c8955a'),
        6,
      );
      painter.box(-0.015, -0.05, 0.22, 0.04, 0.1, 0.24, linearColor('#c8955a'));
      painter.box(0.03, -0.045, 0.22, 0.05, 0.09, 0.22, linearColor('#f4eeda'));
    });
    handPoses.attachToHand(
      stage,
      bathers[1],
      0,
      {
        pitch: 90,
        z: 0.1,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.1,
          0,
          [
            [0.014, 0],
            [0.014, 1],
          ],
          darkSteel,
          5,
        );
        painter.cylinder(
          0,
          0.72,
          0,
          [
            [0.75, 0],
            [0.62, 0.16],
            [0.34, 0.28],
            [0, 0.34],
          ],
          linearColor('#e0304a'),
          10,
        );
      },
    );
    stage.mesh({}, (painter) => {
      for (const postX of [1.1, 3.7]) {
        painter.cylinder(
          postX,
          0,
          1.15,
          [
            [0.2, 0],
            [0.2, 0.03],
            [0.03, 0.05],
            [0.03, 1],
            [0.06, 1.04],
            [0, 1.1],
          ],
          linearColor('#d8b04a', 0.1),
          10,
        );
      }
    });
    const drawRibbons = [0, 1].map((i) => createStretchRod(stage, 0.05, linearColor('#d8231a', 0.1), 6));
    const bowBone = stage.bone();
    stage.mesh(
      {
        bone: bowBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.17, 0, 0, 0.15, linearColor('#d8231a', 0.1), 8, 0.7, 1, 0.5);
        }
      },
    );
    handPoses.attachToHand(stage, official, 0, {}, (painter) => {
      for (const side of [-1, 1]) {
        addTubePath(
          painter,
          [
            [0, -0.17, 0],
            [0, -0.8, side * 0.09],
          ],
          [0.03, 0.012],
          linearColor('#c9ced3', 0.1),
          6,
        );
        const loop = ellipseRing(0, 0, 0, 0.075, 0.055, 10).map(([x, , z]) => [0, z * 1.2, x + side * -0.085]);
        loop.forEach((point, i) => addTubePath(painter, [point, loop[(i + 1) % 10]], 0.018, linearColor('#17181a'), 5));
        addTubePath(
          painter,
          [
            [0, -0.05, side * -0.07],
            [0, -0.18, 0],
          ],
          0.02,
          linearColor('#17181a'),
          5,
        );
      }
    });
    const signBone = stage.bone();
    stage.mesh(
      {
        x: -3.4,
        z: -2.6,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.2, 0, -0.06, 0.1, 2.5, 0.1, darkSteel);
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: signBone,
        y: -0.55,
        z: 0.02,
      },
      2.8,
      1.1,
      'АВАРИЯ',
      {
        background: '#d8231a',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    addSignPanel(
      stage,
      {
        bone: signBone,
        y: -0.55,
        z: -0.02,
        a: 180,
      },
      2.8,
      1.1,
      'ФОНТАН ОТКРЫТ',
      {
        background: '#2f6fd0',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const dripBubble = createThoughtSign(stage, 'Тут капает', 2);
    const mumBubble = createThoughtSign(stage, 'Мама-а-а!', 2);
    const cutRibbonBubble = createThoughtSign(stage, 'Режь ленточку!', 2.4);
    const declareBubble = createThoughtSign(
      stage,
      `\u041E\u0431\u044A\u044F\u0432\u043B\u044F\u044E
\u0444\u043E\u043D\u0442\u0430\u043D!`,
      2.1,
    );
    const shutOffBubble = createThoughtSign(stage, 'Перекрыл!', 2);
    const bringBackBubble = createThoughtSign(stage, 'Верни-и-и!', 2);
    const hotWaterBubble = createThoughtSign(stage, 'Горячую бы!', 2.1);
    stage.solid(0, 0, 1.9);
    return {
      tick(time: number) {
        time = loopTime(time, 31);
        const clock = clampNonNegative(time);
        const burst = (elapsed: number) => (elapsed < 0 ? 0 : 4.6 * (1 - Math.exp(-elapsed * 3.4) * Math.cos(elapsed * 5)));
        const shutOff = smoothStepPose(clock, 20, 21.2);
        const jetHeight = clock < 21.6 ? burst(clock - 3) * (1 - shutOff * 0.93) : 0.32 + burst(clock - 23.6) * (clock > 23.6 ? 1 : 0);
        const finalShut = smoothStepPose(clock, 28.6, 30.2);
        const height = Math.max(0.02, jetHeight * (1 - finalShut));
        const wobble = height > 0.6 ? 0.09 * Math.sin(clock * 23) + 0.06 * Math.sin(clock * 37) : 0;
        const isGushing = height > 0.5;
        jetColumns.forEach((column, i) =>
          column.set(
            height > 0.1
              ? {
                  x: 0.03 * Math.sin(clock * 31 + i * 2),
                  z: 0.03 * Math.sin(clock * 27 + i),
                  y: 0.1,
                  a: clock * (200 + i * 90),
                  scale: [1 + 0.12 * Math.sin(clock * 21 + i * 2), height + wobble, 1 + 0.12 * Math.sin(clock * 19 + i)],
                }
              : HIDDEN_PLACE,
          ),
        );
        jetCrownBone.set(
          height > 0.4
            ? {
                y: height + wobble,
                a: clock * 220,
                scale: 0.9 + 0.15 * Math.sin(clock * 17),
              }
            : HIDDEN_PLACE,
        );
        const sway = isGushing ? 0.1 * Math.sin(clock * 2.3) : 0;
        manholeBone.set({
          x: sway,
          y: height + wobble + 0.2,
          roll: isGushing ? 9 * Math.sin(clock * 2.3 + 1) : 0,
          a: isGushing ? clock * 40 : 0,
        });
        liftedWorker.at(sway, 0, isGushing ? 20 * Math.sin(clock * 0.8) : 0, height + wobble + 0.26);
        liftedWorker.y = height + wobble + 0.26;
        liftedWorker.pose(
          clock < 3
            ? composePose(
                {
                  ...namedPoses.squat,
                  head: [30, 0, 0],
                },
                {
                  root: 1,
                  handPoint: [-0.03 + 0.03 * Math.sin(clock * 6), 0.24, 0.5],
                  fingerDirection: [0.1, -0.8, 0.6],
                  palmNormal: [0.2, -0.6, -0.7],
                  elbowDirection: [-0.8, -0.2, -0.4],
                },
                handPoses.toLeftHand({
                  root: 1,
                  handPoint: [-0.2, 0.6, 0.36],
                  fingerDirection: [0.2, -0.3, 1],
                  palmNormal: [0.1, -1, -0.3],
                  elbowDirection: [-1, -0.2, -0.4],
                }),
              )
            : isGushing
              ? {
                  leftArm: [20, 88 + 22 * Math.sin(clock * 5), 0],
                  rightArm: [20, 88 - 22 * Math.sin(clock * 5), 0],
                  leftElbow: 8,
                  rightElbow: 8,
                  leftLeg: [16 + 10 * Math.sin(clock * 5), 14],
                  rightLeg: [-8 - 10 * Math.sin(clock * 5), 14],
                  leftKnee: 26,
                  rightKnee: 26,
                  torso: [8 * Math.sin(clock * 4), 0, 12 * Math.sin(clock * 2.3)],
                  head: [10, 0, 0],
                }
              : {
                  ...namedPoses.belt,
                  head: [8, 0, 0],
                },
        );
        drops.forEach((drop, i) => {
          const period = 0.55 + Math.sqrt((2 * Math.max(0.3, height)) / 9.8);
          const t = (clock / period + i * i * 0.137) % 1;
          const age = t * period;
          const angle = i * 2.4;
          const spread = 0.7 + 1.7 * ((i * 0.37) % 1);
          const y = height + 0.1 + 2.2 * age - 4.9 * age * age;
          drop.set(
            isGushing && y > 0.05
              ? {
                  x: Math.cos(angle) * (0.3 + spread * age),
                  y,
                  z: Math.sin(angle) * (0.3 + spread * age),
                  scale: 1.75,
                  roll: Math.cos(angle) * -40 * t,
                  pitch: Math.sin(angle) * 40 * t,
                }
              : HIDDEN_PLACE,
          );
        });
        ripples.forEach((ripple, i) => {
          const t = (clock * 1.4 + i / 8) % 1;
          const angle = i * 2.4;
          ripple.set(
            isGushing
              ? {
                  x: Math.cos(angle) * 1.5,
                  y: 0.06,
                  z: Math.sin(angle) * 1.3,
                  scale: 0.25 + t * 1.1,
                }
              : HIDDEN_PLACE,
          );
        });
        const makeWheelGrip = (angle: number, side: number) => {
          const cos = Math.cos(angle * DEGREE);
          const sin = Math.sin(angle * DEGREE);
          return handPoses.grip(
            side,
            [0.36 * sin, 0.9, 0.65 - 0.36 * cos],
            [cos * (side ? -1 : 1), 0, sin * (side ? -1 : 1)],
            [0, -1, 0],
            [side ? 1 : -1, 0.1, -0.4],
            {
              root: 1,
            },
          );
        };
        const wheelTurn = smoothStepPose(clock, 18.6, 20.6) - smoothStepPose(clock, 22.6, 24);
        valveWheelBone.set({
          x: -4.2,
          y: 0.9,
          z: 0.7,
          a: wheelTurn * 500,
        });
        valveMan.pose(
          clock > 18.2 && clock < 24.2
            ? {
                ...namedPoses.relax,
                torso: [26, 8 * Math.sin(clock * 7), 0],
                head: [14, 0, 0],
                rightGrip: makeWheelGrip(-58 + 20 * Math.sin(clock * 7), 0),
                leftGrip: makeWheelGrip(58 + 20 * Math.sin(clock * 7), 1),
              }
            : {
                ...namedPoses.belt,
                head: [-20 * (isGushing ? 1 : 0), 30, 0],
              },
        );
        const isCutting = clock > 10.6 && clock < 30.2;
        const sinceCut = clock - 10.6;
        const cutShare = isCutting ? Math.min(1, sinceCut * sinceCut * 3) : 0;
        if (isCutting) {
          drawRibbons[0]([1.1, 1, 1.15], [lerp(2.4, 1.25, cutShare), lerp(0.9, 0.06, cutShare), 1.25]);
          drawRibbons[1]([lerp(2.4, 3.55, cutShare), lerp(0.9, 0.06, cutShare), 1.25], [3.7, 1, 1.15]);
          bowBone.set({
            x: 2.4,
            y: lerp(0.92, 0.1, cutShare),
            z: 1.35,
          });
        } else {
          drawRibbons[0]([1.1, 1, 1.15], [2.4, 0.9, 1.2]);
          drawRibbons[1]([2.4, 0.9, 1.2], [3.7, 1, 1.15]);
          bowBone.set({
            x: 2.4,
            y: 0.92,
            z: 1.25,
          });
        }
        official.at(lerp(3.1, 2.75, smoothStepPose(clock, 8.6, 9.6)), 1.95, clock > 12 && clock < 18 ? -10 : -150).pose(
          clock > 8.8 && clock < 11
            ? composePose(
                {
                  ...namedPoses.relax,
                  torso: [12, 0, 0],
                  head: [12, 0, 0],
                },
                handPoses.grip(0, [-0.12, 1.06, 0.34], [0, 1, 0], [1, 0, 0], [-0.6, -1, -0.5]),
                handPoses.toLeftHand(handPoses.handBehindBack),
              )
            : clock > 11 && clock < 17
              ? composePose(
                  {
                    ...namedPoses.relax,
                    head: [-12, 0, 0],
                  },
                  0,
                  handPoses.toLeftHand({
                    ...handPoses.showHand,
                    handPoint: [-0.42, 1.5, 0.4],
                    fingerDirection: [-0.6, 0.35, 0.7],
                  }),
                )
              : {
                  ...namedPoses.relax,
                  head: [isGushing ? -24 : 0, 0, 0],
                },
        );
        womanOfficial.pose(
          (clock > 11 && clock < 17.8) || clock > 25
            ? composePose(
                {
                  ...namedPoses.relax,
                  head: [-10, 0, 0],
                },
                handPoses.shiftGrip(handPoses.clapHand, -0.09 * Math.abs(Math.sin(clock * 9))),
                handPoses.toLeftHand(handPoses.shiftGrip(handPoses.clapHand, -0.09 * Math.abs(Math.sin(clock * 9)))),
              )
            : clock > 20.4 && clock < 23.4
              ? composePose('relax', handPoses.shrugHand, handPoses.toLeftHand(handPoses.shrugHand))
              : {
                  ...namedPoses.relax,
                  head: [isGushing ? -26 : 0, 20, 0],
                },
        );
        bathers[0].at(lerp(-3.4, -1.95, smoothStepPose(clock, 12, 13.4)), 1.5, 20).pose({
          ...(clock > 12 && clock < 13.4 ? makeWalkPose(clock * 1.6, 0.6) : namedPoses.relax),
          rightGrip: handPoses.grip(
            0,
            [-0.03 + 0.1 * Math.sin(clock * 9), 1.12 + 0.04 * Math.cos(clock * 9), 0.315],
            [0.1, 1, -0.12],
            [0, -0.12, -1],
            [-1, -0.5, 0.1],
          ),
          head: [clock > 20.6 && clock < 23.6 ? 10 : -8, 14 * Math.sin(clock * 3), 0],
        });
        bathers[1].pose(
          composePose(
            {
              ...namedPoses.relax,
              head: [-20, 0, 0],
            },
            handPoses.grip(0, [-0.18, 1.22, 0.25], [0.04, 1, -0.03], [0.9, 0, -0.4], [-0.6, -1, -0.4]),
          ),
        );
        bathers[2].pose(
          isGushing
            ? {
                leftArm: [160, 20, 0],
                rightArm: [160, 20, 0],
                leftElbow: 14,
                rightElbow: 14,
                free: 1,
                head: [-14, 0, 0],
              }
            : namedPoses.relax,
        );
        bathers[2].y = isGushing ? Math.abs(Math.sin(clock * 7)) * 0.28 : 0;
        const signFlip = smoothStepPose(clock, 9.4, 10.2) * (1 - smoothStepPose(clock, 29.8, 30.8));
        signBone.set({
          x: -3.4,
          y: 2,
          z: -2.5,
          a: 180 * signFlip,
        });
        dripBubble.show(0.4, 1.9, 0.6, 1.3 * rampUpDown(clock, 0.7, 1, 2.6, 2.8));
        mumBubble.show(0.5, height + 2.35, 0.6, 1.45 * rampUpDown(clock, 3.4, 3.6, 6.6, 7));
        cutRibbonBubble.show(3, 2.25, 2, 1.3 * rampUpDown(clock, 8, 8.3, 10.4, 10.7));
        declareBubble.show(2.75, 2.25, 2, 1.35 * rampUpDown(clock, 11.4, 11.7, 14.4, 14.7));
        hotWaterBubble.show(-1.9, 2.2, 1.7, 1.25 * rampUpDown(clock, 15, 15.3, 18, 18.3));
        shutOffBubble.show(-4, 2.1, 1.5, 1.3 * rampUpDown(clock, 20.6, 20.9, 22.6, 22.9));
        bringBackBubble.show(0.6, height + 2.4, 0.6, 1.4 * rampUpDown(clock, 24.2, 24.5, 27.4, 27.8));
      },
    };
  },
};

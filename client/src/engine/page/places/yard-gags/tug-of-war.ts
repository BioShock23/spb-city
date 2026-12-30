// @ts-nocheck
import { addSignPanel, addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  createCueTrigger,
  createPropBone,
  darkGrey,
  getShowWindow,
  handsOnHead,
  handsOnHips,
  hideBone,
  hideMan,
  inkBlack,
  makeTrailingHandleGrip,
  metalGrey,
  mirrorGrip,
  placeBone,
  placeTrailingProp,
  relaxPose,
  shrugHands,
  throwBone,
  walkRoute,
  withNearbyAudio,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка «Парнас против Купчино»: бабушка растаскивает канат */
export const tugOfWarGag: Scene = {
  id: 'kanat',
  title: 'Парнас против Купчино',
  words: 'канат перетягивание купчино парнас бабушка грязь',
  x: 4437,
  y: -12022,
  yaw: 154,
  pad: [4.3, 3.2, 0, 0.1, 1],
  clear: 14,
  near: 36,
  r: 34,
  see: 300,
  size: 32,
  cameraView: [0.6, 11, 0.6, 0, 2],
  note: 'Два конца синей ветки метро наконец встретились. Победила та, кому просто надо было пройти',
  build(stage) {
    const wetMud = linearColor('#5a4028', 0.056);
    const mudEdge = linearColor('#6b4c30');
    stage.mesh({}, (painter) => {
      const paintPuddle = (radius: number, y: number, color: number[]) => {
        const outline = [];
        for (let i = 0; i < 36; i++) {
          const angle = (i / 36) * 2 * Math.PI;
          const wavyRadius = radius * (1 + 0.08 * Math.sin(angle * 3) + 0.06 * Math.sin(angle * 5 + 1));
          outline.push([Math.cos(angle) * wavyRadius * 1.9, y, 0.1 + Math.sin(angle) * wavyRadius * 1.35]);
        }
        painter.loft([outline, outline.map((point) => [0, y + 0.002, 0.1])], color);
      };
      paintPuddle(1.14, 0.03, mudEdge);
      paintPuddle(1, 0.045, wetMud);
    });
    const ropeBone = createPropBone(stage, (painter) => {
      addTubePath(
        painter,
        [
          [-6.4, 0, 0],
          [6.4, 0, 0],
        ],
        0.035,
        linearColor('#c9ab74'),
        7,
      );
      for (let i = 0; i < 32; i++) {
        painter.box(-6.2 + i * 0.4, -0.038, 0, 0.05, 0.076, 0.078, linearColor('#a88850'));
      }
      painter.box(0, -0.34, 0, 0.2, 0.34, 0.02, linearColor('#d8301f'));
    });
    for (const [x, label, color] of [
      [-6.6, 'ПАРНАС', '#2f6fb5'],
      [6.6, 'КУПЧИНО', '#c4392a'],
    ] as [number, string, string][]) {
      addSignPanel(
        stage,
        {
          x,
          y: 2.1,
          z: -2.6,
        },
        2.6,
        0.62,
        label,
        {
          background: color,
          textColor: '#fff',
        },
      );
      stage.mesh(
        {
          x,
          z: -2.66,
        },
        (painter) => {
          for (const side of [-1, 1]) {
            painter.box(side * 1.1, 0, 0, 0.08, 2.75, 0.06, darkGrey);
          }
        },
      );
    }
    const makePuller = (topColor: string, manHeight: number, isFemale: number, fat: number, variant: number, extras = {}) =>
      stage.man({
        lite: 1,
        rightHandPose: 1,
        leftHandPose: 1,
        top: topColor,
        height: manHeight,
        isFemale,
        fat,
        long: isFemale,
        pants: ['#23262e', '#33415c', '#4a4038', '#2b3a55'][variant],
        beard: !isFemale && variant % 2,
        hair: ['#3a2a1e', '#d9b45a', '#c4562a', '#23262e'][variant],
        solid: false,
        ...extras,
      });
    const northBuilds = [
      [1.8, 0, 0.5],
      [1.68, 1, 0],
      [1.84, 0, 0.9],
      [1.76, 0, 0],
    ];
    const northTeam = northBuilds.map(([manHeight, isFemale, fat], i) =>
      makePuller(i % 2 ? '#4f9fe8' : '#2f6fb5', manHeight, isFemale, fat, i),
    );
    const muddyTeam = northBuilds.map(([manHeight, isFemale, fat], i) =>
      makePuller('#5a4028', manHeight, isFemale, fat, i, {
        pants: '#4a3420',
        skin: '#7a5a40',
        hair: '#4a3420',
      }),
    );
    const southTeam = [
      [1.82, 0, 0.6],
      [1.7, 1, 0.3],
      [1.78, 0, 0],
      [1.86, 0, 1],
    ].map(([manHeight, isFemale, fat], i) => makePuller(i % 2 ? '#e0604a' : '#c4392a', manHeight, isFemale, fat, i));
    const granny = stage.man({
      isFemale: 1,
      height: 1.5,
      top: '#6a4a7a',
      coat: 2,
      hat: 'hood',
      hatc: '#f2be2c',
      fat: 0.5,
      skirt: 2,
      skirtc: '#6a4a7a',
      solid: false,
    });
    const shoppingTrolley = createPropBone(stage, (painter) => {
      painter.box(0, 0.12, 0, 0.36, 0.5, 0.26, linearColor('#2f6f4f'));
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.2,
          0,
          0,
          [
            [0.09, 0],
            [0.09, 0.02],
          ],
          inkBlack,
          8,
        );
      }
      addTubePath(
        painter,
        [
          [0, 0.6, -0.1],
          [0, 1, -0.24],
        ],
        0.015,
        metalGrey,
        5,
      );
    });
    const referee = stage.man({
      x: -0.2,
      z: -2.3,
      a: 0,
      top: '#f4f2ea',
      pants: '#17181b',
      hat: 'cap',
      hatc: '#17181b',
      height: 1.76,
    });
    const mudSplashes = Array.from(
      {
        length: 26,
      },
      () => createPropBone(stage, (painter) => addSphereShape(painter, 0, 0, 0, 0.055, linearColor('#6b4c30'), 6)),
    );
    const heaveBubble = createThoughtSign(stage, 'И — раз!', 1.9);
    const holdSouthBubble = createThoughtSign(stage, 'Юг, держись!', 2.1);
    const blockedRoadBubble = createThoughtSign(
      stage,
      `\u0414\u043E\u0440\u043E\u0433\u0443
\u043F\u0435\u0440\u0435\u0433\u043E\u0440\u043E\u0434\u0438\u043B\u0438!`,
      2.4,
    );
    const thanksBubble = createThoughtSign(
      stage,
      `\u0421\u043F\u0430\u0441\u0438\u0431\u043E,
\u043C\u0438\u043B\u044B\u0435`,
      2,
    );
    const drawBubble = createThoughtSign(
      stage,
      `\u041D\u0438\u0447\u044C\u044F. \u0412\u0441\u0435
\u043D\u0430 \u0441\u0442\u0438\u0440\u043A\u0443`,
      2.3,
    );
    const fireCue = createCueTrigger();
    const ropeGrips = (man: PosedPerson, direction: number, firstOffset: number, secondOffset: number) => ({
      rightGrip: handPoses.hold(man, 0, [man.x + direction * firstOffset, 1.03, 0], [direction, 0, 0], [0.85, 0.5, 0]),
      leftGrip: handPoses.hold(man, 1, [man.x + direction * secondOffset, 1.03, 0], [direction, 0, 0], [-0.85, 0.5, 0]),
    });
    const bellyGrip = {
      ...handPoses.handOnBelly,
      handPoint: [-0.09, 1.1, 0.175],
    };
    const pullPose = (man: PosedPerson, direction: number, strain: number, order: number, time: number) => ({
      ...relaxPose,
      ...ropeGrips(man, direction, -0.42, -0.18),
      tilt: -24 - 6 * strain,
      torso: [-6 - 6 * strain, 0, 0],
      leftLeg: [42 + 8 * strain, 8],
      rightLeg: [14, 8],
      leftKnee: 20 + 16 * strain,
      rightKnee: 30,
      head: [-8 + 6 * strain, 0, 8 * Math.sin(time * 3 + order)],
    });
    const cheerPose = {
      ...relaxPose,
      leftArm: [165, 26, 0],
      rightArm: [165, 26, 0],
      leftElbow: 16,
      rightElbow: 16,
    };
    const ropeShiftAt = (time: number) =>
      time < 11.6
        ? -1.15 * smoothStepPose(time, 2, 10.6) +
          0.24 * Math.sin(time * 2.7) * smoothStepPose(time, 0.6, 2) * (1 - smoothStepPose(time, 10.6, 11.6))
        : time < 17
          ? -1.15 + 5.75 * Math.pow(smoothStepPose(time, 12.4, 16.2), 1.25)
          : time < 27.5
            ? 4.6
            : 4.6 * (1 - smoothStepPose(time, 28.4, 33.4));
    const trolleyGrip = makeTrailingHandleGrip(granny, 0, 1, 0.24, 1);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 35;
        const ropeShift = ropeShiftAt(clock);
        const strain = clampUnit(0.5 + 0.7 * Math.sin(clock * 5.4));
        const isGrannyDragging = clock > 12.4 && clock < 17;
        const isRopeHeld = clock < 17.2;
        const ropeY = isRopeHeld ? 1.03 : lerp(1.03, 0.05, smoothStepPose(clock, 17.2, 17.7));
        if (isRopeHeld || clock > 33.6) {
          placeBone(
            ropeBone,
            ropeShift,
            clock > 33.6 ? lerp(0.05, 1.03, smoothStepPose(clock, 33.6, 34.6)) : 1.03 + 0.012 * Math.sin(clock * 31),
            0,
          );
        } else {
          placeBone(ropeBone, ropeShift, ropeY, 0);
        }
        northTeam.forEach((puller, i) => {
          const baseX = -1.95 - 0.92 * i;
          const x = baseX + ropeShift;
          const muddyPuller = muddyTeam[i];
          const fallen = smoothStepPose(x, -1.75, -1.15);
          const isMuddy = clock > 12 && clock < 34 && (x > -0.7 || clock > 17);
          const member = isMuddy ? muddyPuller : puller;
          hideMan(isMuddy ? puller : muddyPuller);
          if (clock < 17.2) {
            const fall = isGrannyDragging ? fallen : 0;
            member.at(x - 0.55 * fall, 0 + 0.16 * (i % 2 ? 1 : -1) * (1 - fall), 90, lerp(0, 0.02, fall)).pose(
              fall > 0.02
                ? blendPoses(
                    isGrannyDragging
                      ? {
                          ...makeWalkPose(clock * 2.2 + i * 0.3, 1),
                          torso: [24, 0, 0],
                          ...ropeGrips(member, 1, 0.52, 0.74),
                        }
                      : pullPose(member, 1, strain, i, clock),
                    {
                      ...namedPoses.prone,
                      leftArm: [172, 8, 0],
                      rightArm: [172, 8, 0],
                      leftElbow: 6,
                      rightElbow: 6,
                      head: [-34, 0, 0],
                      leftLeg: [4 + 8 * Math.sin(clock * 13 + i), 10],
                      rightLeg: [4 - 8 * Math.sin(clock * 13 + i), 10],
                    },
                    fall,
                  )
                : isGrannyDragging
                  ? {
                      ...makeWalkPose(clock * 2.2 + i * 0.3, 1),
                      torso: [24, 0, 0],
                      ...ropeGrips(member, 1, 0.52, 0.74),
                    }
                  : pullPose(member, 1, strain, i, clock),
            );
            return;
          }
          const draggedX = baseX + 4.6;
          const isInMud = draggedX > -1.6;
          if (clock < 28) {
            const riseUp = smoothStepPose(clock, 18.6 + i * 0.35, 19.6 + i * 0.35);
            member.at(draggedX - 0.55 * (isInMud ? 1 - riseUp : 0), 0.16 * (i % 2 ? 1 : -1) * riseUp, lerp(90, 20, riseUp), 0).pose(
              isInMud
                ? blendPoses(
                    {
                      ...namedPoses.prone,
                      leftArm: [172, 8, 0],
                      rightArm: [172, 8, 0],
                      head: [-34, 0, 0],
                    },
                    {
                      ...relaxPose,
                      rightGrip: {
                        ...bellyGrip,
                        handPoint: [-0.09, 1.12 + 0.12 * Math.sin(clock * 8 + i), 0.175],
                      },
                      leftGrip: mirrorGrip({
                        ...bellyGrip,
                        handPoint: [-0.09, 1.12 - 0.12 * Math.sin(clock * 8 + i), 0.175],
                      }),
                      head: [14, 14 * Math.sin(clock * 7), 0],
                    },
                    riseUp,
                  )
                : relaxPose,
            );
          } else {
            walkRoute(
              member,
              clock,
              [
                [28, draggedX, 0.16 * (i % 2 ? 1 : -1)],
                [33.4, baseX, 0.16 * (i % 2 ? 1 : -1), 90],
              ],
              clock > 33.4 ? blendPoses(relaxPose, pullPose(member, 1, 0, i, clock), smoothStepPose(clock, 34, 35)) : relaxPose,
            );
          }
        });
        southTeam.forEach((puller, i) => {
          const baseX = 1.95 + 0.92 * i;
          const x = baseX + ropeShift;
          const z = 0.16 * (i % 2 ? -1 : 1);
          if (clock < 17.2) {
            puller.at(x, z, -90, 0).pose(
              isGrannyDragging
                ? {
                    ...makeWalkPose(-clock * 2.4 + i * 0.3, 1.1),
                    tilt: -10,
                    ...ropeGrips(puller, -1, 0.02, 0.26),
                  }
                : pullPose(puller, -1, 1 - strain, i, clock),
            );
          } else if (clock < 28) {
            puller
              .at(baseX + 4.6, z, clock < 18 ? -90 : -40, 0.34 * Math.abs(Math.sin(clock * 6 + i)) * (clock > 18 && clock < 24 ? 1 : 0))
              .pose(
                clock > 18 && clock < 24
                  ? {
                      ...cheerPose,
                      free: 1,
                    }
                  : relaxPose,
              );
          } else {
            walkRoute(
              puller,
              clock,
              [
                [28, baseX + 4.6, z],
                [33.4, baseX, z, -90],
              ],
              clock > 33.4 ? blendPoses(relaxPose, pullPose(puller, -1, 0, i, clock), smoothStepPose(clock, 34, 35)) : relaxPose,
            );
          }
        });
        const grannyX = 5.75 + ropeShift;
        if (clock > 6.4 && clock < 24) {
          if (clock >= 11.8 && clock < 17.2) {
            granny.at(grannyX, 0.45, 90, 0).pose({
              ...makeWalkPose(clock > 12.4 ? clock * 1.5 : 0, clock > 12.4 ? 0.8 : 0),
              rightGrip: trolleyGrip,
              leftGrip: handPoses.hold(granny, 1, [granny.x - 0.12, 1.03, 0], [1, 0, 0], [-0.6, 0, -0.8]),
              torso: [14, 0, 0],
            });
          } else {
            walkRoute(
              granny,
              clock,
              clock < 12
                ? [
                    [6.4, 10.6, 1.2],
                    [10.2, 4.95, 1.2, 215],
                    [11, 4.95, 1.2, 215],
                    [11.8, 4.6, 0.45, 90],
                  ]
                : [
                    [17.2, 5.75 + 4.6, 0.45, 180],
                    [19.6, 10.35, 0.45, 200],
                    [23.6, 11.4, 6.2],
                  ],
              clock > 10 && clock < 11
                ? {
                    ...relaxPose,
                    leftGrip: mirrorGrip(handPoses.handOnHip),
                    rightGrip: trolleyGrip,
                    head: [0, 20 * Math.sin(clock * 8), 0],
                  }
                : {
                    ...relaxPose,
                    rightGrip: trolleyGrip,
                  },
              {
                carry: {
                  ...relaxPose,
                  rightGrip: trolleyGrip,
                },
              },
            );
          }
        } else {
          hideMan(granny);
        }
        if (granny.y > -1) {
          placeTrailingProp(shoppingTrolley, granny, 0, 1);
        } else {
          hideBone(shoppingTrolley);
        }
        fireCue(clock, 'm', 14, () => withNearbyAudio(stage, (sound) => sound.bump(0.8)));
        mudSplashes.forEach((splash, i) => {
          const t = ((clock * 1.15 + i / 26) % 1) * 0.95;
          const angle = i * 2.4;
          if (clock > 13.4 && clock < 17.4) {
            throwBone(
              splash,
              [-0.3 + 0.5 * Math.sin(i), 0.05, 0.1],
              [1.6 + 1.6 * Math.cos(angle), 2.6 + (i % 5) * 0.6, 1.9 * Math.sin(angle)],
              t,
              0.7 + 0.5 * (i % 3),
            );
          } else {
            hideBone(splash);
          }
        });
        referee.pose(
          clock < 1.6
            ? {
                ...relaxPose,
                rightArm: [165, 10, 0],
                rightElbow: 6,
              }
            : clock < 12
              ? {
                  ...relaxPose,
                  ...handsOnHips,
                  torso: [10, 0, 0],
                  head: [0, 16 * Math.sin(clock * 2.7), 0],
                }
              : clock < 18
                ? {
                    ...relaxPose,
                    ...handsOnHead,
                  }
                : {
                    ...relaxPose,
                    ...shrugHands,
                    head: [0, 20 * Math.sin(clock * 3), 0],
                  },
        );
        heaveBubble.show(-0.2, 2.1, -2.1, getShowWindow(clock, 0.4, 2.6));
        holdSouthBubble.show(3.4 + ropeShift, 2.15, 0.4, getShowWindow(clock, 5.4, 8.8));
        blockedRoadBubble.show(4.95, 1.9, 1.4, getShowWindow(clock, 9.8, 12.4));
        thanksBubble.show(8.4, 2.35, 0.8, getShowWindow(clock, 17.2, 20.6));
        drawBubble.show(-0.2, 2.1, -2.1, getShowWindow(clock, 21.4, 26.4));
      },
    };
  },
};

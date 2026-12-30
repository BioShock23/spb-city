// @ts-nocheck
import { addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import { bothHands, darkGrey, getShowWindow, handsOnHips, makeWaveGrip, placeMan, relaxPose, walkRoute, woodBrown } from '../gag-kit.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка «Папы на детской площадке» катаются с горки */
export const dadsSlideGag: Scene = {
  id: 'papy',
  title: 'Папы на детской площадке',
  words: 'горка отцы дети двор площадка',
  x: 2865,
  y: -11508,
  yaw: 166,
  clear: 11,
  near: 45,
  r: 30,
  cameraView: [0.4, 8.3, 0.1, 0, 3],
  note: 'Дети хотят домой уже второй час. Осталось уговорить отцов',
  build(stage) {
    const slideRed = linearColor('#d8452f', 0.1);
    const slideYellow = linearColor('#f2be2c', 0.1);
    const frameBlue = linearColor('#2f6fb5', 0.1);
    const slideTopX = -1.7;
    const slideEndX = 2.1;
    const slideEndY = 0.42;
    const slideTopY = 2.1;
    stage.mesh({}, (ground) => {
      ground.box(0, -0.2, 0.2, 9.4, 0.23, 5.4, linearColor('#c08a5a'));
      for (const side of [-1, 1]) {
        addTubePath(
          ground,
          [
            [slideTopX, slideTopY + 0.32, side * 0.56],
            [slideEndX - 0.5, slideEndY + 0.42, side * 0.56],
            [slideEndX + 0.8, slideEndY + 0.2, side * 0.56],
          ],
          0.05,
          slideYellow,
        );
        for (const postX of [-2.7, -1.75]) {
          ground.box(postX, 0, side * 0.6, 0.1, slideTopY + 1.05, 0.1, frameBlue);
        }
        ground.box(-2.22, slideTopY + 0.95, side * 0.6, 1.05, 0.08, 0.08, frameBlue);
        ground.box(slideEndX, 0, side * 0.45, 0.08, slideEndY, 0.08, frameBlue);
        addTubePath(
          ground,
          [
            [-3.5, 0, side * 0.42],
            [-2.74, slideTopY, side * 0.42],
          ],
          0.045,
          slideYellow,
        );
      }
      ground.loft(
        [
          [slideTopX, slideTopY],
          [slideEndX - 0.45, slideEndY + 0.1],
          [slideEndX, slideEndY],
          [slideEndX + 0.85, slideEndY - 0.02],
        ].map(([x, y]) => [
          [x, y, -0.55],
          [x, y, 0.55],
          [x - 0.03, y - 0.07, 0.55],
          [x - 0.03, y - 0.07, -0.55],
        ]),
        slideRed,
        1,
      );
      ground.box(-2.2, slideTopY - 0.08, 0, 1.05, 0.08, 1.25, frameBlue);
      for (let rung = 1; rung < 7; rung++) {
        ground.box(-3.5 + (0.76 * rung) / 7, (slideTopY * rung) / 7 - 0.03, 0, 0.1, 0.06, 0.84, slideYellow);
      }
      ground.loft(
        [
          [-2.95, 2],
          [-2.2, 0],
          [-1.45, 2],
        ].map(([x], i) => [
          [x, i == 1 ? 3.75 : 3.1, -0.8],
          [x, i == 1 ? 3.75 : 3.1, 0.8],
          [x, i == 1 ? 3.67 : 3.02, 0.8],
          [x, i == 1 ? 3.67 : 3.02, -0.8],
        ]),
        slideRed,
        1,
      );
      ground.box(-3.5, 0.42, 2.55, 1.7, 0.07, 0.42, woodBrown);
      for (const side of [-1, 1]) {
        ground.box(-3.5 + side * 0.7, 0, 2.55, 0.08, 0.42, 0.36, darkGrey);
      }
      for (const [i, color] of [
        [0, '#7a4fb0'],
        [1, '#2f8f6a'],
      ] as [number, string][]) {
        ground.box(-3.95 + i * 0.55, 0.49, 2.55, 0.32, 0.42, 0.22, linearColor(color));
        ground.box(-3.95 + i * 0.55, 0.55, 2.68, 0.22, 0.2, 0.08, linearColor('#f2be2c'));
      }
    });
    const dads = ([
      ['#2f5b87', '#2b3040', 0.9],
      ['#c96a1f', '#3a4a3a', 0.5],
      ['#3a3f4a', '#5a4a3a', 0.75],
    ] as [string, string, number][]).map(([topColor, pants, fat], i) =>
      stage.man({
        top: topColor,
        pants,
        fat,
        height: 1.86 - 0.05 * i,
        hat: i == 1 ? 'cap' : 0,
        hatc: '#8c1c1c',
        beard: i != 1,
        solid: false,
      }),
    );
    const daughter = stage.man({
      x: 3.7,
      z: 2.1,
      a: -55,
      height: 1.22,
      isFemale: 1,
      top: '#e0508a',
      pants: '#4a3a6a',
      long: 1,
      hair: '#7a4a22',
    });
    const son = stage.man({
      x: -2.35,
      z: 2.7,
      a: -60,
      height: 1.12,
      top: '#3aa0c8',
      pants: '#2b3040',
      hat: 'beanie',
      hatc: '#f2be2c',
    });
    const goHomeBubble = createThoughtSign(
      stage,
      `\u041F\u0430\u043F, \u043F\u043E\u0448\u043B\u0438
\u0434\u043E\u043C\u043E\u0439!`,
      2.1,
    );
    const onceMoreBubble = createThoughtSign(stage, 'Ещё разок!', 2);
    const trainBubble = createThoughtSign(stage, 'Паровозиком!', 2.3);
    const kindergartenBubble = createThoughtSign(stage, 'Детский сад…', 2.2);
    const getSlidePoint = (progress: number) => {
      const x = lerp(slideTopX - 0.2, slideEndX + 0.7, progress);
      return [
        x,
        x < slideTopX
          ? slideTopY
          : x < slideEndX - 0.45
            ? lerp(slideTopY, slideEndY + 0.1, (x - slideTopX) / (slideEndX - 0.45 - slideTopX))
            : slideEndY + 0.03,
      ];
    };
    const slidingPose = {
      ...namedPoses.sit,
      tilt: -16,
      leftLeg: [92, 12],
      rightLeg: [92, 12],
      leftKnee: 14,
      rightKnee: 14,
      leftArm: [150, 34, 0],
      rightArm: [150, 34, 0],
      leftElbow: 22,
      rightElbow: 22,
      free: 1,
    };
    const cheerPose = {
      ...relaxPose,
      leftArm: [165, 26, 0],
      rightArm: [165, 26, 0],
      leftElbow: 16,
      rightElbow: 16,
    };
    const waistGrip = {
      root: 1,
      handPoint: [-0.53, 0.7, 0.03],
      fingerDirection: [-0.05, -0.4, 1],
      palmNormal: [0.35, -1, -0.4],
      elbowDirection: [-1, 0.2, -0.6],
    };
    const trainPose = {
      ...slidingPose,
      ...bothHands(waistGrip),
    };
    const animateDad = (dad: PosedPerson, dadIndex: number, t: number, waitTime: number, slideFrom: number, slideTo: number) => {
      const unusedDuration = 3 + waitTime + 0.7;
      if (t < 0) {
        placeMan(dad, -3.75 - 0.75 * dadIndex * 0.6, 0.55 + 0.1 * dadIndex, 75).pose({
          ...relaxPose,
          rightArm: [20 * Math.abs(Math.sin(t * 5 + dadIndex)), 20, 0],
        });
        return;
      }
      if (t < 1.3) {
        const climb = t / 1.3;
        placeMan(dad, lerp(-3.62, -2.75, climb), 0, 90, slideTopY * climb).pose({
          ...makeWalkPose(t * 2.2, 0.9),
          leftArm: [120 + 30 * Math.sin(t * 14), 6, 0],
          rightArm: [120 - 30 * Math.sin(t * 14), 6, 0],
          torso: [18, 0, 0],
        });
        return;
      }
      if (t < 1.8) {
        const sitDown = smoothStepPose(t, 1.3, 1.8);
        placeMan(
          dad,
          lerp(-2.7, getSlidePoint(slideFrom)[0], sitDown),
          0,
          90,
          lerp(slideTopY, getSlidePoint(slideFrom)[1] - 0.45, sitDown),
        ).pose(blendPoses(relaxPose, slideFrom || waitTime ? trainPose : slidingPose, sitDown));
        return;
      }
      if (t < 1.8 + waitTime) {
        const point = getSlidePoint(slideFrom);
        placeMan(dad, point[0] + 0.03 * Math.sin(t * 7), 0, 90, point[1] - 0.45).pose({
          ...trainPose,
          torso: [4, 6 * Math.sin(t * 5), 4 * Math.sin(t * 5)],
        });
        return;
      }
      const sinceStart = t - 1.8 - waitTime;
      if (sinceStart < 1.15) {
        const eased = Math.min(1, sinceStart * sinceStart * 0.8 + sinceStart * 0.1);
        const progress = lerp(slideFrom, slideTo, eased);
        const point = getSlidePoint(progress);
        const bump = progress > 0.4 && progress < 0.8 ? 0.05 * Math.abs(Math.sin(sinceStart * 20)) : 0;
        placeMan(dad, point[0], 0, 90, point[1] - 0.45 + bump).pose(slidingPose);
        return;
      }
      if (sinceStart < 1.9) {
        const t = (sinceStart - 1.15) / 0.75;
        const endPoint = getSlidePoint(slideTo);
        placeMan(
          dad,
          endPoint[0] + 0.55 * t + (waitTime ? 0.2 * (2 - dadIndex) : 0),
          0,
          lerp(90, 30, t),
          0.35 * 4 * t * (1 - t) * 0.6,
        ).pose(
          blendPoses(
            {
              ...namedPoses.squat,
            },
            cheerPose,
            smoothStepPose(t, 0, 0.5),
          ),
        );
        return;
      }
      const sinceStanding = sinceStart - 1.9;
      const exitX = getSlidePoint(slideTo)[0] + 0.55 + (waitTime ? 0.2 * (2 - dadIndex) : 0);
      walkRoute(
        dad,
        sinceStanding,
        [
          [0, exitX, 0],
          [0.5, exitX + 0.2, 1.35],
          [2.3, -3.7 - 0.45 * dadIndex, 1.45],
          [2.9, -3.75 - 0.45 * dadIndex, 0.55 + 0.1 * dadIndex, 75],
        ],
        relaxPose,
        {
          strideAmount: 1.35,
        },
      );
    };
    return {
      tick(clock: number) {
        const time = clock < 0 ? 0 : clock % 25;
        dads.forEach((dad, i) => {
          const startTime = 0.2 + i * 2.1;
          const secondStart = startTime + 6.3;
          const leaveStart = 13.6 + i * 0.75;
          animateDad(
            dad,
            i,
            time < secondStart - 0.15
              ? time - startTime
              : time < leaveStart - 0.3 && time < secondStart + 7
                ? time - secondStart
                : time - leaveStart,
            time < leaveStart - 0.3 ? 0 : 16.6 - leaveStart - 1.3,
            time < leaveStart - 0.3 ? 0 : 0.34 - 0.17 * i,
            time < leaveStart - 0.3 ? 1 : 1 - 0.12 * i,
          );
        });
        const waving = getShowWindow(time, 2.4, 6);
        daughter.pose(
          time < 18.6
            ? {
                ...relaxPose,
                ...handsOnHips,
                ...(waving > 0.4
                  ? {
                      rightGrip: makeWaveGrip(Math.sin(time * 7)),
                    }
                  : {}),
                head: [-14, 20 * Math.sin(time * 1.6), 0],
              }
            : {
                ...relaxPose,
                rightGrip: {
                  ...handPoses.handOnFace,
                  w: smoothStepPose(time, 18.6, 19.1),
                },
                head: [lerp(0, 20, smoothStepPose(time, 18.7, 19.2)), 0, 0],
              },
        );
        son.pose({
          ...namedPoses.pockets,
          head: [-6, 16 * Math.sin(time * 0.9), 0],
          leftKnee: 2 + 4 * Math.abs(Math.sin(time * 6)),
          rightKnee: 2,
        });
        goHomeBubble.show(3.5, 1.5, 2.1, getShowWindow(time, 1.6, 5));
        onceMoreBubble.show(1.4, 2.9, 0.4, getShowWindow(time, 5.2, 8));
        trainBubble.show(-0.6, 3.95, 0.6, getShowWindow(time, 14.6, 17.6));
        kindergartenBubble.show(3.4, 1.5, 2.1, getShowWindow(time, 19, 23));
      },
    };
  },
};

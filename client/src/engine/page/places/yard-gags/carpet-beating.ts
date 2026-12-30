// @ts-nocheck
import { HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  attachToHand,
  bothHands,
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  hideMan,
  mirrorGrip,
  paperWhite,
  placeBone,
  placeMan,
  relaxPose,
  walkRoute,
  warpLoopTime,
  withNearbyAudio,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Выбивание ковра»: пыль переносит цвет на выбивальщика */
export const carpetBeatingGag: Scene = {
  id: 'kover',
  title: 'Выбивание ковра',
  words: 'ковёр пыль выбивалка бельё соседка двор',
  x: -3027,
  y: -7912,
  yaw: 81,
  clear: 9,
  near: 26,
  r: 28,
  cameraView: [0.2, 7.4, 0.7, 0, 2],
  note: 'Пыль в ковре старше хозяина. Зато теперь весь двор знает, какого он цвета',
  build(stage) {
    const railGrey = linearColor('#6f7a80', 0.1);
    const paintCarpet = (ctx: OffscreenCanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) => {
      ctx.fillStyle = '#a5161c';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      const strokeBorder = (inset: number, color: string, lineWidth = 8) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(inset, inset, canvasWidth - 2 * inset, canvasHeight - 2 * inset);
      };
      strokeBorder(6, '#1b1f4a', 12);
      strokeBorder(20, '#f0d9a0', 5);
      strokeBorder(32, '#1f6a5a', 10);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? '#f0d9a0' : '#e0913a';
        for (const rowY of [32, canvasHeight - 32]) {
          ctx.beginPath();
          ctx.arc(32 + (i * (canvasWidth - 64)) / 8, rowY, 5, 0, 7);
          ctx.fill();
        }
      }
      ctx.translate(canvasWidth / 2, canvasHeight / 2);
      for (const [medallionRadius, color] of [
        [80, '#1b1f4a'],
        [62, '#e0913a'],
        [46, '#f0d9a0'],
        [30, '#1f6a5a'],
        [14, '#a5161c'],
      ] as [number, string][]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let k = 0; k < 16; k++) {
          const angle = (k / 16) * 6.283;
          const pointRadius = medallionRadius * (k % 2 ? 0.72 : 1);
          ctx.lineTo(Math.cos(angle) * pointRadius * 1.2, Math.sin(angle) * pointRadius);
        }
        ctx.fill();
      }
    };
    const cleanCarpetTexture = stage.paintTexture(300, 230, paintCarpet);
    const dustyCarpetTexture = stage.paintTexture(300, 230, (ctx, canvasWidth: number, canvasHeight: number) => {
      ctx.save();
      paintCarpet(ctx, canvasWidth, canvasHeight);
      ctx.restore();
      ctx.fillStyle = 'rgba(196,180,146,.5)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    });
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(0.4 + side * 1.6, 0, -0.6, 0.09, 2.35, 0.09, railGrey);
      }
      addTubePath(
        painter,
        [
          [-1.35, 2.32, -0.6],
          [2.15, 2.32, -0.6],
        ],
        0.05,
        railGrey,
      );
      for (const postX of [3.1, 6.3]) {
        painter.box(postX, 0, -2.1, 0.09, 2.3, 0.09, railGrey);
      }
      addTubePath(
        painter,
        [
          [3.1, 2.22, -2.1],
          [6.3, 2.22, -2.1],
        ],
        0.014,
        paperWhite,
      );
    });
    const carpetBones = [stage.bone(HIDDEN_PLACE), stage.bone(HIDDEN_PLACE)];
    carpetBones.forEach((bone, i) => {
      stage.mesh(
        {
          bone,
        },
        (painter) => painter.box(0, -2.05, 0, 2.7, 2.05, 0.05, linearColor('#6a5a4a')),
      );
      stage.panel(
        {
          bone,
          y: -2.05,
          z: 0.03,
        },
        2.7,
        2.05,
        i ? cleanCarpetTexture : dustyCarpetTexture,
      );
    });
    const laundrySets = ['#f4f4f0', '#b3a37c'].map((color) =>
      createPropBone(stage, (painter) => {
        const cloth = linearColor(color);
        painter.box(3.75, 1.15, -2.1, 0.9, 1.05, 0.02, cloth);
        painter.box(4.95, 1, -2.1, 1.1, 1.2, 0.02, cloth);
        painter.box(5.95, 1.5, -2.1, 0.42, 0.7, 0.02, cloth);
        for (const side of [-1, 1]) {
          painter.box(5.95 + side * 0.27, 1.95, -2.1, 0.18, 0.22, 0.02, cloth);
        }
      }),
    );
    const makeBeaterMan = (topColor: string, pantsColor: string, skinColor: string, hairColor: string) =>
      stage.man({
        top: topColor,
        pants: pantsColor,
        skin: skinColor,
        hair: hairColor,
        rightHandPose: 1,
        shoes: topColor == pantsColor ? topColor : '#d8a23a',
        sleeve: 0,
        fat: 0.5,
        height: 1.78,
        solid: false,
      });
    const freshBeater = makeBeaterMan('#eceae4', '#2b4a7a', '#d8a888', '#3a2a1e');
    const dustyBeater = makeBeaterMan('#c9bd9c', '#b8ab8a', '#d8ccaa', '#c9bd9c');
    const laundryWoman = stage.man({
      rightHandPose: 0,
      isFemale: 1,
      height: 1.64,
      top: '#3a8f8a',
      skirt: 1,
      skirtc: '#f2be2c',
      hair: '#c4562a',
      solid: false,
    });
    const carpetBeater = createPropBone(stage, (painter) => {
      const wickerColor = linearColor('#c9983a');
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.018, 0],
          [0.018, 0.55],
        ],
        wickerColor,
        6,
      );
      addTubePath(
        painter,
        [
          [0, 0.55, 0],
          [-0.13, 0.68, 0],
          [-0.1, 0.86, 0],
          [0, 0.92, 0],
          [0.1, 0.86, 0],
          [0.13, 0.68, 0],
          [0, 0.55, 0],
        ],
        0.022,
        wickerColor,
      );
    });
    const dustPuffs = createPuffCloud(stage, 36, '#efe4c8', 0.2, 12);
    const beatQuickBubble = createThoughtSign(
      stage,
      `\u0421\u0435\u0439\u0447\u0430\u0441 \u0431\u044B\u0441\u0442\u0440\u043E
\u043F\u043E\u0441\u0442\u0443\u0447\u0443!`,
      2.4,
    );
    const justWashedBubble = createThoughtSign(
      stage,
      `\u042F \u0442\u043E\u043B\u044C\u043A\u043E
\u043F\u043E\u0441\u0442\u0438\u0440\u0430\u043B\u0430!`,
      2.4,
    );
    const itsRedBubble = createThoughtSign(stage, 'О! Он красный', 2.3);
    const laundryBasin = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.2, 0],
          [0.27, 0.26],
          [0.25, 0.26],
          [0.19, 0.03],
          [0, 0.03],
        ],
        linearColor('#4a90c0', 0.1),
        12,
      );
      for (let i = 0; i < 5; i++) {
        addSphereShape(painter, 0.1 * Math.cos(i * 1.3), 0.27, 0.1 * Math.sin(i * 1.3), 0.1, paperWhite, 6);
      }
    });
    const fireCue = createCueTrigger();
    const hitTimes = Array.from(
      {
        length: 12,
      },
      (unused, i) => 3 + i * 0.62,
    );
    const strikeGrip = handPoses.grip(0, [-0.12, 1.34, 0.46], [0.1, 0.62, 0.78], [1, 0.05, -0.1], [-1, 0.1, -0.4]);
    const windupGrip = handPoses.grip(0, [-0.36, 1.62, 0], [-0.1, 0.75, -0.65], [0.9, 0.1, 0.3], [-1, -0.2, 0.2]);
    const loweredGrip = handPoses.grip(0, [-0.25, 0.86, 0.08], [0.05, -0.25, 0.95], [1, 0, 0]);
    const basinGrip = {
      handPoint: [-0.25, 1.16, 0.34],
      fingerDirection: [0.32, 0.1, 1],
      palmNormal: [0.9, 0.45, 0],
      elbowDirection: [-0.6, -1, -0.3],
    };
    return {
      tick(time: number) {
        const clock = warpLoopTime(time, 2.1, 1.35, 10.6, 29);
        const isDusty = clock < 10.6 || clock > 28.4;
        const isDustyBeaterShown = clock > 10.4 && clock < 26.6;
        let carpetSwing = 0;
        let windup = 0;
        for (const hitTime of hitTimes) {
          const sinceHit = clock - hitTime;
          if (sinceHit > 0 && sinceHit < 0.62) {
            carpetSwing += -20 * Math.exp(-sinceHit * 4) * Math.sin(sinceHit * 11);
          }
          if (sinceHit > -0.42 && sinceHit <= 0) {
            windup = smoothStepPose(sinceHit, -0.42, -0.12) * (1 - smoothStepPose(sinceHit, -0.12, 0));
          }
        }
        hitTimes.forEach((hitTime, i) => fireCue(clock, 'h' + i, hitTime, () => withNearbyAudio(stage, (sound) => sound.bump(0.5))));
        placeBone(carpetBones[isDusty ? 0 : 1], 0.4, 2.34, -0.56, 0, carpetSwing);
        hideBone(carpetBones[isDusty ? 1 : 0]);
        const beaterMan = isDustyBeaterShown ? dustyBeater : freshBeater;
        hideMan(isDustyBeaterShown ? freshBeater : dustyBeater);
        if (clock < 21.6) {
          placeMan(beaterMan, -0.7, 0.75, clock > 11.6 ? lerp(150, 25, smoothStepPose(clock, 11.6, 12.4)) : 150);
          beaterMan.pose(
            clock < 11
              ? blendPoses(
                  {
                    ...relaxPose,
                    rightGrip: strikeGrip,
                    torso: [14, 26, 0],
                  },
                  {
                    ...relaxPose,
                    rightGrip: windupGrip,
                    torso: [-8, -24, 0],
                  },
                  clock < 2.4 ? 0 : windup,
                )
              : clock < 16
                ? {
                    ...relaxPose,
                    torso: [30 * getShowWindow(clock, 11.4, 13) * Math.abs(Math.sin(clock * 7)), 0, 0],
                    leftGrip: mirrorGrip({
                      ...handPoses.handOnHeart,
                      handPoint: [0, 1.26 + 0.1 * Math.sin(clock * 14), 0.165],
                      w: getShowWindow(clock, 11.4, 13),
                    }),
                    rightGrip: loweredGrip,
                  }
                : {
                    ...relaxPose,
                    rightGrip: loweredGrip,
                    head: [0, 0, 0],
                  },
          );
        } else {
          walkRoute(
            beaterMan,
            clock,
            [
              [21.6, -0.7, 0.75],
              [24.4, -9.5, 2.4],
              [26.4, -9.5, 2.4],
              [28.6, -0.7, 0.75, 150],
            ],
            relaxPose,
            {
              strideAmount: 1.5,
            },
          );
        }
        const rightHand = beaterMan.hand('R');
        if (clock < 21.6 || clock > 28.4) {
          attachToHand(carpetBeater, beaterMan, 0, clock < 11 ? 122 : 100, 0, 0, -0.05);
        } else {
          hideBone(carpetBeater);
        }
        walkRoute(
          laundryWoman,
          clock,
          [
            [0, 9.5, -0.6, -90],
            [11.8, 9.5, -0.6],
            [14.8, 4.6, -0.9, 150],
            [16.6, 4.6, -0.9, -88],
            [20.6, 4.6, -0.9, -70],
            [21.9, 0.8, 1.1],
            [24.6, -8.6, 2.6],
            [25.2, -8.6, 2.6],
            [28.8, 9.5, 3.2],
          ],
          clock < 16
            ? {
                ...relaxPose,
                ...bothHands(basinGrip),
              }
            : clock < 21
              ? {
                  ...relaxPose,
                  leftGrip: mirrorGrip(handPoses.handOnHip),
                  rightGrip: {
                    ...handPoses.raisedFist,
                    handPoint: [-0.36, 1.72 + 0.07 * Math.sin(clock * 9), 0.18 + 0.06 * Math.sin(clock * 9)],
                  },
                  head: [-8, 0, 0],
                }
              : relaxPose,
          {
            strideAmount: clock > 20 ? 1.5 : 1,
            carry:
              clock < 16
                ? {
                    ...relaxPose,
                    ...bothHands(basinGrip),
                  }
                : clock < 25
                  ? {
                      ...relaxPose,
                      rightGrip: handPoses.grip(
                        0,
                        [-0.36, 1.66 + 0.06 * Math.sin(clock * 14), 0.14],
                        [-0.05, 0.9, 0.2 + 0.4 * Math.sin(clock * 14)],
                        [1, 0, 0.1],
                        [-1, -0.3, 0.1],
                      ),
                    }
                  : 0,
          },
        );
        const leftHand = laundryWoman.hand('L');
        const rightHand2 = laundryWoman.hand('R');
        if (clock < 16) {
          placeBone(laundryBasin, (leftHand.x + rightHand2.x) / 2, leftHand.y - 0.17, (leftHand.z + rightHand2.z) / 2);
        } else {
          placeBone(laundryBasin, 4.9, 0, -0.35);
        }
        if (clock > 21.6 && clock < 25) {
          attachToHand(carpetBeater, laundryWoman, 0, 110, 0, 0, -0.05);
        }
        placeBone(laundrySets[isDustyBeaterShown ? 1 : 0], 0, 0, 0);
        hideBone(laundrySets[isDustyBeaterShown ? 0 : 1]);
        dustPuffs.forEach((puff, i) => {
          const hitTime = hitTimes[i % 12];
          const age = clock - hitTime;
          const wave = (i / 12) | 0;
          const lifetime = 1.7 + (i % 12) * 0.3;
          if (age < 0 || age > lifetime || clock > 21) {
            return hideBone(puff);
          }
          const t = age / lifetime;
          const puffSize = (0.34 + 0.06 * (i % 12)) * (0.35 + 1.3 * Math.sqrt(t)) * (1 - Math.pow(t, 3));
          const angle = i * 2.4;
          placeBone(
            puff,
            0.4 + Math.cos(angle) * 1.1 * (0.5 + 1 * t) + (wave - 1) * 0.6 + t * 2.2,
            0.95 + 0.6 * Math.sin(angle * 1.7 + wave) + 1.2 * t,
            -0.2 + (0.3 + 0.4 * wave) * (1 - Math.exp(-age * 2)) * 1.1,
            0,
            0,
            0,
            puffSize * 0.8,
          );
        });
        beatQuickBubble.show(-0.9, 2.05, 0.9, getShowWindow(clock, 2.2, 5.2));
        itsRedBubble.show(-0.8, 2.05, 0.9, getShowWindow(clock, 13.2, 16.3));
        justWashedBubble.show(4.4, 1.95, -0.6, getShowWindow(clock, 16.6, 21.4));
      },
    };
  },
};

import {
  DEGREE,
  HIDDEN_PLACE,
  actorToWorldSpace,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { HatKind } from '../../people/body/outfit.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Passerby extends PosedPerson {
  /** x и z, где стоит у карты */
  homePosition?: number[];
}

const armsUpPose = {
  leftArm: [165, 18, 0],
  rightArm: [165, 18, 0],
  leftElbow: 12,
  rightElbow: 12,
  head: [-14, 0, 0],
};

export const gdeermScene: Scene = {
  id: 'gdeerm',
  title: 'Подскажите, где Эрмитаж?',
  words: ['эрмитаж', 'турист', 'зимний дворец', 'дворцовая', 'карта', 'как пройти'],
  x: -51,
  y: 76.8,
  yaw: 145,
  cameraView: [0.3, 7.6, 0.1, -1, 4],
  clear: 9,
  size: 40,
  note: 'Фасад Зимнего — двести с лишним метров. Не заметить его можно только с картой в руках.',
  build(stage) {
    const tourist = stage.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#e8502a',
      pants: '#d8c8a0',
      shoes: '#f0f0f0',
      hat: 'cap',
      hatc: '#ffffff',
      rightHandPose: 1,
      leftHandPose: 1,
      height: 1.76,
    });
    stage.mesh(
      {
        man: tourist,
        hold: 'back',
      },
      (backpack) => {
        backpack.box(0, -0.25, -0.14, 0.4, 0.56, 0.26, linearColor('#1f7fd0'));
        backpack.box(0, 0.32, -0.14, 0.44, 0.14, 0.2, linearColor('#8a8f99'));
      },
    );
    const mapBone = stage.bone();
    const mapTexture = stage.paintTexture(420, 280, (ctx, width, height) => {
      ctx.fillStyle = '#e8e2cc';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#9fc4e0';
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(0, 60);
      ctx.bezierCurveTo(120, 10, 240, 110, 420, 50);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 9;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(20 + i * 62, 100);
        ctx.lineTo(60 + i * 52, 280);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 120 + i * 30);
        ctx.lineTo(420, 110 + i * 32);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0202a';
      ctx.beginPath();
      ctx.arc(210, 130, 20, 0, 7);
      ctx.fill();
      ctx.font = '900 44px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('ЭРМИТАЖ', 210, 205);
    });
    stage.panel(
      {
        bone: mapBone,
        z: 0.004,
        two: 1,
        color: '#c4c0b4',
      },
      1.32,
      0.88,
      mapTexture,
    );
    const passersby = ([
      ['#3a5a8a', 1, -3.2, 0.5, 'none'],
      ['#8a3a5a', 0, 3, 0.7, 'cap'],
      ['#3f7f4a', 1, -2.1, -1.5, 'beanie'],
      ['#4a4f58', 0, 2.3, -1.4, 'none'],
      ['#c8a030', 0, -0.7, -2.4, 'cap'],
    ] as [string, number, number, number, HatKind][]).map(([topColor, isFemale, x, z, hat], i) => {
      const passerby: Passerby = stage.man({
        x,
        z,
        a: Math.atan2(-x, -z) / DEGREE,
        isFemale,
        top: topColor,
        coat: i % 2,
        pants: '#23262e',
        hat,
        hatc: '#23262e',
        long: isFemale,
        beard: i == 3,
        rightHandPose: i == 4 ? 0 : 3,
        height: 1.66 + 0.04 * i,
      });
      passerby.homePosition = [x, z];
      return passerby;
    });
    const mapHoldPose = makeHandPose('R', [-0.535, 1.17, 0.4], [0, 1, -0.1], [1, 0, 0.1], [-0.9, -0.8, -0.1]);
    const redSignBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: redSignBone,
      },
      (sign) => {
        sign.cylinder(
          0,
          0,
          -0.04,
          [
            [0.05, 0],
            [0.05, 1.2],
          ],
          linearColor('#8d9094', 0.1),
          8,
        );
        const signRed = linearColor('#e0202a', 2);
        sign.box(-0.25, 1.2, 0, 1.9, 0.62, 0.05, signRed);
      },
    );
    const arrows: Bone[] = [];
    for (let i = 0; i < 5; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (arrow) => {
          const arrowYellow = linearColor('#ffd21a', 2);
          arrow.box(0, 0.5, 0, 0.36, 0.9, 0.1, arrowYellow);
          arrow.loft(
            [
              [
                [-0.55, 0.5, -0.05],
                [0.55, 0.5, -0.05],
                [0.55, 0.5, 0.05],
                [-0.55, 0.5, 0.05],
              ],
              [
                [-0.02, -0.15, -0.05],
                [0.02, -0.15, -0.05],
                [0.02, -0.15, 0.05],
                [-0.02, -0.15, 0.05],
              ],
            ],
            arrowYellow,
            1,
          );
        },
      );
      arrows.push(bone);
    }
    const askBubble = createThoughtSign(
      stage,
      `\u041F\u0440\u043E\u0441\u0442\u0438\u0442\u0435,
\u0433\u0434\u0435 \u042D\u0440\u043C\u0438\u0442\u0430\u0436?`,
      2.6,
    );
    const thereBubble = createThoughtSign(stage, 'ВОТ!!!', 1.6);
    const cantSeeBubble = createThoughtSign(stage, 'Где? Не вижу', 2.4);
    const wowBubble = createThoughtSign(stage, 'О-о-о!', 1.5);
    const metroBubble = createThoughtSign(stage, 'А метро где?', 2.4);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const spinHeading =
          [
            [3.4, 5.2],
            [6.6, 8.2],
            [9.4, 10.6],
          ].reduce((turned, [startTime, endTime]) => turned + 360 * smoothStepPose(time, startTime, endTime), 0) +
          smoothStepPose(time, 16.2, 17.4) * 180 +
          180 * smoothStepPose(time, 24.8, 26);
        const unusedRamp = smoothStepPose(time, 17.4, 18);
        const mapDropped = smoothStepPose(time, 17.6, 18.3) * (1 - smoothStepPose(time, 24.6, 25.4));
        const unusedZero = 0;
        const excitement = rampUpDown(time, 18.2, 18.6, 20.8, 21.4);
        tourist.at(0, 0, spinHeading, excitement * 0.25 * Math.abs(Math.sin(time * 7))).pose(
          blendPoses(
            {
              rightGrip: mapHoldPose,
              leftGrip: mirrorHandPose(mapHoldPose),
              head: [20, 10 * Math.sin(time * 2), 0],
              ...(time > 3.4 && time < 10.6 && ![5.4, 8.4].some((pauseAt) => time > pauseAt && time < pauseAt + 1)
                ? {
                    leftLeg: [14 * Math.sin(time * 9), 4],
                    rightLeg: [-14 * Math.sin(time * 9), 4],
                    leftKnee: 14,
                    rightKnee: 14,
                  }
                : {}),
            },
            {
              ...armsUpPose,
              leftArm: [140, 40, 0],
              rightArm: [140, 40, 0],
              head: [-28, 0, 0],
            },
            mapDropped,
          ),
        );
        const [x, y, z] = actorToWorldSpace(tourist, [0, 0.84, 0.36]);
        mapBone.set(
          mapDropped < 0.02
            ? {
                x,
                y,
                z,
                a: -tourist.a + 180,
                pitch: 14,
                scale: 0.78,
              }
            : {
                x: lerp(x, 0.9, mapDropped),
                y: Math.max(0.03, lerp(y, 0.03, mapDropped * mapDropped)),
                z: lerp(z, 0.9, mapDropped),
                a: -spinHeading + 180 + mapDropped * 120,
                pitch: lerp(14, -88, mapDropped),
                scale: 0.78,
              },
        );
        passersby.forEach((passerby, i) => {
          const [homeX, homeZ] = passerby.homePosition!;
          const pointing = Math.max(
            rampUpDown(time, 2.4 + i * 0.12, 2.8 + i * 0.12, 5.6, 6),
            rampUpDown(time, 6.2 + i * 0.1, 6.5 + i * 0.1, 8.8, 9.2),
            rampUpDown(time, 9.4, 9.7, 15.6, 16.2),
          );
          const stepClose = i == 4 ? rampUpDown(time, 14.6, 15.4, 17.6, 18.4) : 0;
          const facepalm = rampUpDown(time, 21.4, 21.8, 24.4, 25);
          const bounce = time > 9.4 && time < 15.6 ? Math.abs(Math.sin(time * 8 + i)) : 0;
          const faceTourist = Math.atan2(-homeX, -homeZ) / DEGREE;
          passerby.at(
            lerp(homeX, -0.05, stepClose),
            lerp(homeZ, -0.62, stepClose),
            lerp(pointing > 0.5 && i != 4 ? 180 + homeX * 3 : faceTourist, 0, stepClose),
            0,
          );
          passerby.pose(
            stepClose > 0 && stepClose < 1
              ? makeWalkPose(time * 1.6, 0.8)
              : blendPoses(
                  blendPoses(
                    {
                      ...namedPoses.relax,
                      head: [0, 8 * Math.sin(time + i), 0],
                    },
                    {
                      rightArm: [112 + 18 * bounce, 10, 0],
                      rightElbow: 4,
                      leftArm: [6, 10, 0],
                      leftElbow: 8,
                      torso: [-6 + 6 * bounce, 0, 0],
                      head: [-10, 0, 0],
                      leftKnee: 14 * bounce,
                      rightKnee: 14 * bounce,
                    },
                    pointing * (1 - stepClose),
                  ),
                  stepClose >= 1
                    ? {
                        rightGrip: handPoses.stopHand,
                        leftGrip: mirrorHandPose(handPoses.stopHand),
                      }
                    : {
                        tilt: 0,
                        torso: [34, 0, 0],
                        head: [34, 0, 0],
                        leftArm: [150, -10, 0],
                        rightArm: [10, 6, 0],
                        leftElbow: 120,
                      },
                  Math.max(stepClose >= 1 ? 1 : 0, facepalm),
                ),
          );
        });
        arrows.forEach((arrow, i) => {
          const shown = rampUpDown(time, 9.6 + i * 0.15, 9.9 + i * 0.15, 17, 17.4);
          arrow.set(
            shown > 0.01
              ? {
                  x: -4.4 + i * 2.2,
                  y: 4 - 0.35 * Math.abs(Math.sin(time * 4 + i * 0.6)),
                  z: -3.4,
                  scale: shown * 1.25,
                }
              : HIDDEN_PLACE,
          );
        });
        askBubble.show(0.2, 2.2, 0.7, rampUpDown(time, 0.8, 1.1, 3.2, 3.5));
        thereBubble.show(
          passersby[1].x - 0.1,
          2.2,
          1,
          Math.max(rampUpDown(time, 2.8, 3, 5.4, 5.7), rampUpDown(time, 6.5, 6.7, 8.6, 8.9), 1.4 * rampUpDown(time, 9.8, 10, 15.2, 15.5)),
        );
        cantSeeBubble.show(-0.1, 2.2, 0.8, Math.max(rampUpDown(time, 5.6, 5.8, 7.6, 7.9), rampUpDown(time, 11, 11.3, 14.2, 14.5)));
        wowBubble.show(0.2, 2.5, 0.5, rampUpDown(time, 18.2, 18.4, 20.6, 20.9) * 1.3);
        metroBubble.show(0.2, 2.25, 0.6, rampUpDown(time, 21, 21.3, 24.4, 24.8));
      },
    };
  },
};

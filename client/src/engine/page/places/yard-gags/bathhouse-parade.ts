import {
  attachToHand,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  hideMan,
  mirrorGrip,
  placeBone,
  relaxPose,
  woodBrown,
} from '../gag-kit.ts';
import { HIDDEN_PLACE, addSphereShape, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import { createCat } from '../scene-props.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';

/** сценка «Парад в баню»: горячую воду отключили, двор марширует */
export const bathhouseParadeGag: Scene = {
  id: 'banya',
  title: 'Парад в баню',
  words: 'горячая вода отключили тазы баня веник парад лето',
  x: 5540,
  y: 10539,
  yaw: 116,
  clear: 12,
  near: 50,
  r: 32,
  size: 34,
  cameraView: [0, 9.2, 0, 0, 3],
  note: 'Каждое лето горячую воду отключают, и двор вспоминает, что он коллектив',
  build(stage) {
    const batherLooks: [string, string, number, number][] = [
      ['#c4392a', '#e6d8b8', 0, 0.4],
      ['#2f6fb5', '#f2be2c', 1, 0],
      ['#6a8f3a', '#e6d8b8', 0, 0.9],
      ['#e0508a', '#ffffff', 1, 0.3],
      ['#7a4fb0', '#e6d8b8', 1, 0],
      ['#d88a2a', '#33415c', 0, 0],
      ['#2f8f8a', '#e6d8b8', 0, 0.5],
      ['#8c3a5a', '#d8c8b0', 1, 0.5],
    ];
    const steamedSkin = '#e2a48c';
    const paradeLeader = stage.man({
      rightHandPose: 1,
      top: '#f0eee6',
      pants: '#2b4a7a',
      shoes: '#d8a23a',
      sleeve: 0,
      fat: 0.8,
      bald: 1,
      beard: 1,
      hair: '#e6e4de',
      skin: steamedSkin,
      height: 1.8,
      solid: false,
    });
    const marchers = batherLooks.map(([topColor, beltColor, isFemale, fat], i) =>
      stage.man({
        lite: 1,
        rightHandPose: 1,
        top: topColor,
        coat: isFemale ? 2 : 1,
        belt: beltColor,
        pants: steamedSkin,
        shoes: i % 2 ? '#2f8fc4' : '#f2be2c',
        skin: steamedSkin,
        isFemale,
        fat,
        height: (isFemale ? 1.64 : 1.78) - (i == 5 ? 0.35 : 0),
        hair: ['#3a2a1e', '#c4562a', '#23262e', '#d9b45a', '#b9b6b0', '#7a4a22', '#3a2a1e', '#e6e4de'][i],
        solid: false,
      }),
    );
    const basinColors = ['#e8e6e0', '#4a90c0', '#c9d2d4', '#e0508a', '#f2be2c', '#6fb04a', '#d8452f', '#4a90c0'];
    const basins = basinColors.map((color) =>
      createPropBone(stage, (painter) => {
        painter.cylinder(
          0,
          -0.1,
          0,
          [
            [0, 0],
            [0.2, 0],
            [0.3, 0.2],
            [0.32, 0.21],
            [0.28, 0.2],
            [0.19, 0.03],
            [0, 0.03],
          ],
          linearColor(color, 0.12),
          16,
        );
      }),
    );
    const bathBrooms = batherLooks.map((look, i) =>
      createPropBone(stage, (painter) => {
        if (i % 3 == 2) {
          painter.cylinder(
            0,
            -0.05,
            0,
            [
              [0.02, 0],
              [0.02, 0.3],
            ],
            woodBrown,
            5,
          );
          addSphereShape(painter, 0, 0.42, 0, 0.1, linearColor('#f2be2c'), 8, 1.4);
        } else {
          painter.cylinder(
            0,
            -0.12,
            0,
            [
              [0.03, 0],
              [0.03, 0.22],
            ],
            woodBrown,
            5,
          );
          painter.cylinder(
            0,
            0.1,
            0,
            [
              [0.03, 0],
              [0.13, 0.2],
              [0.15, 0.38],
              [0.05, 0.5],
            ],
            linearColor('#5e7a35'),
            8,
          );
        }
      }),
    );
    const towelTurbans = batherLooks.map((look, i) =>
      createPropBone(stage, (painter) => {
        const towelColor = linearColor(i % 2 ? '#f4f2ea' : '#8fc4de');
        painter.loft(
          [
            ellipseRing(0, 0, 0, 0.115, 0.13),
            ellipseRing(0.1, 0, 0, 0.14, 0.15),
            ellipseRing(0.2, 0, -0.02, 0.1, 0.11),
            ellipseRing(0.26, 0, -0.04, 0.03, 0.03),
          ],
          towelColor,
          1,
        );
      }),
    );
    const banners = [0, 1].map((side) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.cylinder(
            0,
            -1,
            0,
            [
              [0.025, 0],
              [0.025, 3],
            ],
            woodBrown,
            6,
          );
          painter.box(0, 1.25, 0, 2.5, 0.74, 0.02, linearColor(side ? '#e8f4f6' : '#2a7f9a'));
        },
      );
      const bannerTexture = stage.paintTexture(500, 148, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = side ? '#e8f4f6' : '#2a7f9a';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = side ? '#20427a' : '#fff';
        ctx.textAlign = 'center';
        ctx.font = '800 58px Arial,sans-serif';
        (side ? ['С ЛЁГКИМ', 'ПАРОМ!'] : ['ГОРЯЧЕЙ ВОДЫ', 'НЕТ']).forEach((line, i) =>
          ctx.fillText(line, canvasWidth / 2, 62 + i * 62, canvasWidth - 20),
        );
      });
      stage.panel(
        {
          bone,
          y: 1.25,
          z: 0.02,
          two: 1,
        },
        2.5,
        0.74,
        bannerTexture,
      );
      return bone;
    });
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 0,
        a: 90,
      },
      '#8a8f96',
      {
        stand: 1,
      },
    );
    const catBasin = createPropBone(stage, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0, 0],
          [0.1, 0],
          [0.15, 0.1],
          [0.1, 0.02],
          [0, 0.02],
        ],
        linearColor('#d8452f', 0.1),
        12,
      ),
    );
    const steam = createPuffCloud(stage, 24, '#f2f5f6');
    const leftLeftBubble = createThoughtSign(
      stage,
      `\u041B\u0435\u0432\u043E\u0439! \u041B\u0435\u0432\u043E\u0439!
\u041C\u043E\u0447\u0430\u043B\u043A\u0443 \u043D\u0435 \u0442\u0435\u0440\u044F\u0442\u044C!`,
      3,
    );
    const singBubble = createThoughtSign(
      stage,
      `\u0420\u0430\u0437-\u0434\u0432\u0430!
\u0417\u0430\u043F\u0435\u0432\u0430\u0439!`,
      2.2,
    );
    const niceBubble = createThoughtSign(stage, 'Хорошо-о-о…', 2.3);
    const makeMarchPose = (stepPhase: number, vigor: number, extraPose?: Pose) => {
      const swing = Math.sin(stepPhase * 2 * Math.PI);
      const leftLift = Math.max(0, swing);
      const rightLift = Math.max(0, -swing);
      return {
        ...relaxPose,
        leftLeg: [lerp(26 * swing, 66 * leftLift - 16 * rightLift, vigor), 2],
        rightLeg: [lerp(-26 * swing, 66 * rightLift - 16 * leftLift, vigor), 2],
        leftKnee: lerp(12, 3, vigor),
        rightKnee: lerp(12, 3, vigor),
        torso: [-3 * vigor, 0, 0],
        head: [-6 * vigor, 0, 0],
        ...extraPose,
      };
    };
    const basinGrip = mirrorGrip({
      handPoint: [-0.25, 1.1, 0.44],
      fingerDirection: [0.25, 0.05, 1],
      palmNormal: [0, 1, 0],
      elbowDirection: [-0.8, -1, -0.3],
    });
    const makePoleGrip = (handY: number) => handPoses.grip(0, [-0.3, handY, 0.3], [0, 1, 0], [1, 0, 0.1]);
    const broomShoulderGrip = handPoses.grip(0, [-0.31, 1.26, 0.22], [-0.05, 0.9, -0.3], [1, 0, 0.15]);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 32;
        const isReturning = clock > 15.4;
        const legClock = isReturning ? clock - 15.4 : clock;
        const direction = isReturning ? -1 : 1;
        const isSinging = !isReturning && legClock > 5.6 && legClock < 9.4;
        const distance = isReturning
          ? legClock * 1.75
          : legClock < 5.6
            ? legClock * 2.35
            : legClock < 9.4
              ? 13.16
              : 13.16 + (legClock - 9.4) * 2.35;
        const paradeX = direction * (-12.6 + distance);
        const heading = 90 * direction;
        const stepPhase = isSinging ? Math.round(13.16 / 1.6) : distance / (isReturning ? 1.5 : 1.6);
        const beat = Math.abs(Math.sin(legClock * Math.PI * 2.05));
        if (Math.abs(paradeX) > 30) {
          hideMan(paradeLeader);
        } else {
          paradeLeader.at(
            paradeX,
            0,
            isSinging
              ? lerp(heading, 180 - 90 * direction - 90, smoothStepPose(legClock, 5.6, 6) * (1 - smoothStepPose(legClock, 8.9, 9.4)))
              : heading,
            0,
          );
        }
        const leaderPose = isSinging
          ? {
              ...relaxPose,
              leftGrip: mirrorGrip(handPoses.handOnHip),
              rightGrip: makePoleGrip(1.42 + 0.06 * Math.sin(legClock * 13)),
            }
          : makeMarchPose(stepPhase, isReturning ? 0.2 : 1, {
              rightGrip: makePoleGrip(1.2),
              leftArm: [isReturning ? 20 : 30 * Math.sin(stepPhase * 2 * Math.PI), 6, 0],
            });
        paradeLeader.pose(leaderPose);
        const rightHand = paradeLeader.hand('R');
        placeBone(
          banners[isReturning ? 1 : 0],
          rightHand.x,
          rightHand.y + (isSinging ? 0.45 : 0.35),
          rightHand.z,
          0,
          0,
          isSinging ? 4 * Math.sin(legClock * 13) : 2 * Math.sin(stepPhase * 6.28),
        );
        hideBone(banners[isReturning ? 0 : 1]);
        marchers.forEach((marcher, i) => {
          const x = paradeX - direction * (1.5 + 1.25 * (i >> 1));
          const z = i % 2 ? 0.75 : -0.75;
          marcher
            .at(
              x,
              z,
              isSinging ? lerp(heading, 0, smoothStepPose(legClock, 5.7, 6.1) * (1 - smoothStepPose(legClock, 8.9, 9.3))) : heading,
              0,
            )
            .pose(
              isSinging
                ? {
                    ...relaxPose,
                    leftGrip: basinGrip,
                    rightGrip: handPoses.grip(
                      0,
                      [-0.15, 1.36 + 0.15 * beat, 0.38],
                      [0.75, -0.1 + 0.6 * beat, 0.5],
                      [0.1, -1, 0.3],
                      [-1, -0.3, -0.2],
                    ),
                    head: [8 * beat, 0, 0],
                    leftKnee: 12 * beat,
                    rightKnee: 12 * beat,
                  }
                : makeMarchPose(stepPhase, isReturning ? 0.15 : 1, {
                    leftGrip: basinGrip,
                    rightGrip: isReturning
                      ? handPoses.grip(0, [-0.27, 0.86, 0.06 + 0.12 * Math.sin(stepPhase * 6.28)], [0, -0.45, 0.9], [1, 0, 0])
                      : {
                          ...broomShoulderGrip,
                          handPoint: [-0.31, 1.26 + 0.04 * Math.sin(stepPhase * 6.28), 0.22],
                        },
                  }),
            );
          const leftHand = marcher.hand('L');
          const rightHand = marcher.hand('R');
          placeBone(basins[i], leftHand.x, leftHand.y + 0.125 * marcher.heightScale, leftHand.z, marcher.a, 0);
          attachToHand(bathBrooms[i], marcher, 0, isReturning ? 120 : isSinging ? 105 : 90);
          const head = marcher.head();
          if (isReturning) {
            placeBone(towelTurbans[i], head.x, head.y + 0.05, head.z, marcher.a);
          } else {
            hideBone(towelTurbans[i]);
          }
        });
        const catX = paradeX - direction * 6.9;
        cat.set(
          {
            x: catX,
            z: 0.1,
            a: heading,
            y: isSinging ? 0 : 0.03 * Math.abs(Math.sin(stepPhase * 12)),
          },
          isSinging ? 40 * Math.sin(legClock * 2) : 0,
          12 * Math.sin(legClock * 6),
        );
        placeBone(catBasin, catX, 0.62, 0.1, heading);
        steam.forEach((puff, i) => {
          if (!isReturning || Math.abs(paradeX) > 30) {
            return hideBone(puff);
          }
          const t = (clock * 0.55 + i * 0.37) % 1;
          const marcherIndex = i % 8;
          placeBone(
            puff,
            paradeX - direction * (1.5 + 1.25 * (marcherIndex >> 1)) + direction * -0.5 * t,
            1.75 * (marcherIndex == 5 ? 0.8 : 1) + 1.1 * t,
            (marcherIndex % 2 ? 0.75 : -0.75) + 0.15 * Math.sin(i * 3 + clock),
            0,
            0,
            0,
            (0.08 + 0.17 * t) * (1 - t * t),
          );
        });
        leftLeftBubble.show(paradeX - 3.6, 2.75, 0.9, getShowWindow(clock, 1.4, 5.4));
        singBubble.show(paradeX - 3.4, 2.75, 0.9, getShowWindow(clock, 6, 9));
        niceBubble.show(paradeX - direction * 2.2, 2.45, 0.9, getShowWindow(clock, 19, 24.4));
      },
    };
  },
};

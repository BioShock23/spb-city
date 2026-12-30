// @ts-nocheck
import { addSignPanel, addSphereShape, addTubePath, createThoughtSign, linearColor, rampUpDown } from '../scene-kit.ts';
import {
  bothHands,
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  hideMan,
  inkBlack,
  lerpHeading,
  makeTrailingHandleGrip,
  metalGrey,
  placeBone,
  placeMan,
  placeTrailingProp,
  relaxPose,
  walkRoute,
  withNearbyAudio,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Шкаф застрял в парадной»: шкаф стал тамбуром */
export const stuckWardrobeGag: Scene = {
  id: 'shkaf',
  title: 'Шкаф застрял в парадной',
  words: 'шкаф грузчики парадная дверь переезд лифт',
  x: -3532.26,
  y: -10634.32,
  yaw: -134,
  clear: 7,
  near: 30,
  r: 28,
  cameraView: [-0.8, 8.6, 0, -1, 2],
  note: 'Заносили на один вечер. Теперь это тамбур: две створки, вешалка и зеркало',
  build(stage) {
    const wallStone = linearColor('#b9b4a8');
    const darkWood = linearColor('#6b3a1c', 0.12);
    const lightWood = linearColor('#8a5028', 0.12);
    const shadowBrown = linearColor('#3a2010');
    const doorwayZ = -2.4;
    stage.mesh(
      {
        z: doorwayZ,
      },
      (painter) => {
        painter.box(-1.55, 0, -0.1, 1.5, 3.1, 1.1, wallStone);
        painter.box(1.55, 0, -0.1, 1.5, 3.1, 1.1, wallStone);
        painter.box(0, 2.62, -0.1, 1.7, 0.48, 1.1, wallStone);
        painter.box(0, 3.1, 0.35, 5, 0.16, 2.3, linearColor('#7c7a74'));
        painter.box(0, 0, 0.95, 4.6, 0.14, 1.7, linearColor('#8f8c84'));
        painter.box(0, 0, -0.55, 1.62, 2.62, 0.05, shadowBrown);
        for (const side of [-1, 1]) {
          painter.box(side * 2.2, 0.14, 1.3, 0.08, 2.96, 0.08, metalGrey);
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 1.55,
        y: 2.2,
        z: doorwayZ + 0.47,
      },
      0.8,
      0.34,
      `\u041F\u0430\u0440\u0430\u0434\u043D\u0430\u044F 4
\u043A\u0432. 109\u2013144`,
      {
        background: '#20427a',
        textColor: '#fff',
      },
    );
    addSignPanel(
      stage,
      {
        x: -1.55,
        y: 1.35,
        z: doorwayZ + 0.47,
      },
      0.62,
      0.5,
      `\u0428\u041A\u0410\u0424
\u0417\u0410\u041A\u0420\u042B\u0412\u0410\u0422\u042C
\u0417\u0410 \u0421\u041E\u0411\u041E\u0419!`,
      {
        background: '#fff',
        textColor: '#c4121a',
      },
    );
    stage.solid(-1.6, doorwayZ, 1);
    stage.solid(1.6, doorwayZ, 1);
    const wardrobeBone = stage.bone();
    stage.mesh(
      {
        bone: wardrobeBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.84, 0, 0, 0.06, 2.42, 0.95, darkWood);
        }
        painter.box(0, 2.38, 0, 1.78, 0.1, 1, darkWood);
        painter.box(0, 0, 0, 1.7, 0.1, 0.95, darkWood);
        painter.box(0, 2.48, 0.42, 1.5, 0.16, 0.1, lightWood);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.8, 2.56, 0.42, 0.08, lightWood, 8);
        }
        addTubePath(
          painter,
          [
            [-0.8, 2.12, 0],
            [0.8, 2.12, 0],
          ],
          0.02,
          metalGrey,
        );
        for (const [hangerX, coatColor] of [
          [-0.62, '#2f5b87'],
          [-0.48, '#7a2f3a'],
          [0.55, '#c9b48a'],
          [0.68, '#33415c'],
        ] as [number, string][]) {
          painter.box(hangerX, 1.1, 0, 0.08, 0.98, 0.5, linearColor(coatColor));
          painter.box(hangerX, 2.06, 0, 0.02, 0.06, 0.02, metalGrey);
        }
      },
    );
    const wardrobeDoors = [1, -1].map((side) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.box(side * 0.41, 0.12, 0, 0.82, 2.24, 0.045, lightWood);
          painter.box(side * 0.41, 0.3, 0.03, 0.6, 0.7, 0.02, darkWood);
          painter.box(side * 0.41, 1.15, 0.03, 0.6, 1.05, 0.02, side > 0 ? linearColor('#9fc0cc', 0.3) : darkWood);
          painter.box(side * 0.74, 1, 0.05, 0.03, 0.2, 0.05, linearColor('#d9b45a', 0.12));
        },
      );
      return bone;
    });
    const movers = ([
      [-2.75, '#2f6f9a', 0.3],
      [2.6, '#2f6f9a', 0.7],
    ] as [number, string, number][]).map(([x, topColor, fat], i) =>
      stage.man({
        x,
        z: -0.1,
        top: topColor,
        pants: '#2f6f9a',
        vest: '#24506f',
        hat: 'cap',
        hatc: '#c4291f',
        fat,
        height: 1.84,
        beard: i,
        solid: false,
      }),
    );
    const granny = stage.man({
      isFemale: 1,
      height: 1.54,
      top: '#7a5a8a',
      coat: 2,
      hat: 'hood',
      hatc: '#e6d8c0',
      solid: false,
    });
    const skier = stage.man({
      rightHandPose: 1,
      top: '#5a3a22',
      coat: 1,
      pants: '#22242c',
      hat: 'beanie',
      hatc: '#e8e6e0',
      solid: false,
    });
    const shoppingTrolley = createPropBone(stage, (painter) => {
      const trolleyGreen = linearColor('#2f7f5a');
      painter.box(0, 0.14, 0, 0.36, 0.55, 0.26, trolleyGreen);
      addTubePath(
        painter,
        [
          [-0.14, 0.6, -0.12],
          [-0.14, 0.98, -0.34],
          [0.14, 0.98, -0.34],
          [0.14, 0.6, -0.12],
        ],
        0.016,
        metalGrey,
      );
      for (const side of [-1, 1]) {
        painter.loft(
          [side * 0.2 - 0.02, side * 0.2 + 0.02].map((x) =>
            Array.from(
              {
                length: 10,
              },
              (unused, i) => [x, 0.1 + Math.sin(i * 0.628) * 0.1, -0.08 + Math.cos(i * 0.628) * 0.1],
            ),
          ),
          inkBlack,
          1,
        );
      }
    });
    const skis = createPropBone(stage, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.07, 0, 0, 0.07, 1.75, 0.025, linearColor('#c4291f', 0.1));
        painter.box(side * 0.07, 1.7, 0.03, 0.06, 0.14, 0.03, linearColor('#c4291f', 0.1));
      }
    });
    const heaveBubble = createThoughtSign(stage, 'И — раз!', 1.8);
    const youngPeopleBubble = createThoughtSign(
      stage,
      `\u041C\u043E\u043B\u043E\u0434\u044B\u0435 \u043B\u044E\u0434\u0438,
\u044F \u0434\u043E\u043C\u043E\u0439`,
      2.4,
    );
    const skisInsideBubble = createThoughtSign(
      stage,
      `\u0422\u0430\u043C \u0435\u0449\u0451 \u043B\u044B\u0436\u0438,
\u043D\u0435 \u0441\u043F\u043E\u0442\u043A\u043D\u0438\u0441\u044C`,
      2.4,
    );
    const leaveItBubble = createThoughtSign(
      stage,
      `\u041C\u043E\u0436\u0435\u0442, \u0442\u0430\u043A
\u0438 \u043E\u0441\u0442\u0430\u0432\u0438\u043C?`,
      2.2,
    );
    const fireCue = createCueTrigger();
    const dustPuffs = createPuffCloud(stage, 8);
    const trolleyGrip = makeTrailingHandleGrip(granny, 1, 0.98, 0.34);
    const skiGrip = handPoses.grip(0, [-0.27, 1.2, 0.24], [0, 1, 0], [1, 0, 0.2]);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 31;
        let shake = 0;
        for (const [i, heaveTime] of [2.1, 3.5, 4.9].entries()) {
          const sinceHeave = clock - heaveTime;
          if (sinceHeave > 0 && sinceHeave < 0.8) {
            shake += Math.exp(-sinceHeave * 6) * Math.sin(sinceHeave * 30) * (3 + i);
          }
          fireCue(clock, 'k' + i, heaveTime, () => withNearbyAudio(stage, (sound) => sound.bump(0.8)));
        }
        const wardrobePoint = [0, 0.14, doorwayZ + 0.55 + 0.02 * shake];
        placeBone(wardrobeBone, wardrobePoint[0], wardrobePoint[1], wardrobePoint[2], 0, 0, 4 + shake * 0.5);
        const doorOpen = Math.max(rampUpDown(clock, 8.4, 9, 10.6, 11.3), rampUpDown(clock, 16.2, 16.8, 18.6, 19.3));
        const doorAngle = doorOpen * 105;
        const wardrobeTilt = ((4 + shake * 0.5) * Math.PI) / 180;
        wardrobeDoors.forEach((door, i) => {
          const side = i ? -1 : 1;
          const hingeX = -side * 0.83;
          const hingeY = 0.02;
          placeBone(
            door,
            hingeX * Math.cos(wardrobeTilt) - hingeY * Math.sin(wardrobeTilt),
            0.14 + hingeX * Math.sin(wardrobeTilt) + hingeY * Math.cos(wardrobeTilt),
            wardrobePoint[2] + 0.49,
            -side * doorAngle * -1 * -1,
            0,
            4 + shake * 0.5,
          );
        });
        dustPuffs.forEach((puff, i) => {
          const age = clock - [2.1, 3.5, 4.9][i % 3];
          if (age < 0 || age > 0.8) {
            hideBone(puff);
          } else {
            placeBone(
              puff,
              (i % 2 ? 1 : -1) * (0.95 + 0.5 * age),
              2.55 + 0.5 * age - 0.8 * age * age,
              doorwayZ + 0.7 + 0.25 * (i % 4) * age,
              0,
              0,
              0,
              (0.08 + 0.25 * age) * (1 - age),
            );
          }
        });
        movers.forEach((mover, i) => {
          const side = i ? -1 : 1;
          let push = 0;
          let isStepping = 0;
          for (const heaveTime of [2.1, 3.5, 4.9]) {
            push = Math.max(
              push,
              smoothStepPose(clock, heaveTime - 0.45, heaveTime) * (1 - smoothStepPose(clock, heaveTime + 0.15, heaveTime + 0.8)),
            );
            if (clock > heaveTime - 0.5 && clock < heaveTime + 0.8) {
              isStepping = 1;
            }
          }
          const moverX = lerp(side * -2.45, side * -0.45, push);
          const moverZ = lerp(0.35, -0.85, push);
          if (clock < 6.2) {
            placeMan(mover, moverX, moverZ, lerpHeading(side * 110, side * 165, push), 0).pose({
              ...makeWalkPose(isStepping ? clock * 2.4 : 0, isStepping ? 0.9 : 0.05),
              torso: [8 + 18 * push, 0, 0],
              ...bothHands({
                root: 1,
                handPoint: [-0.21, 1.26, lerp(0.34, 0.5, push)],
                fingerDirection: [0.05, 1, 0.15],
                palmNormal: [0.05, -0.1, 1],
                elbowDirection: [-0.9, -0.7, -0.2],
                w: clampUnit(push * 3),
              }),
            });
          } else {
            walkRoute(
              mover,
              clock,
              [
                [6.2, side * -2.45, 0.35],
                [7.2, side * -2.9, 0.5, side * 62],
                [29.8, side * -2.9, 0.5, side * 62],
                [30.6, side * -2.45, 0.35, side * 110],
              ],
              clock > 22 && i == 0
                ? {
                    ...relaxPose,
                    rightGrip: handPoses.handOnChin,
                    leftGrip: handPoses.crossedArmLeft,
                    head: [0, -20, 0],
                  }
                : {
                    ...namedPoses.crossed,
                    head: [0, side * (clock > 8.6 && clock < 19 ? 30 : -10) * 1, clock > 9 && clock < 20 ? 8 : 0],
                  },
            );
          }
        });
        if (clock < 11.4) {
          walkRoute(
            granny,
            clock,
            [
              [0, -7.4, 2.6, 90],
              [2.6, -7.4, 2.6],
              [6.6, -0.6, 1.2],
              [7.2, -0.2, 0.4, 180],
              [9.1, -0.2, 0.4, 180],
              [11.2, 0, doorwayZ + 0.4],
            ],
            {
              ...relaxPose,
              leftGrip: trolleyGrip,
              ...(clock > 7.6 && clock < 9.2
                ? {
                    rightGrip: {
                      ...handPoses.stopHand,
                      handPoint: [-0.12, 1.32, 0.5],
                      w: rampUpDown(clock, 7.6, 8.2, 8.8, 9.2),
                    },
                  }
                : {}),
            },
            {
              y: 0,
              carry: {
                ...relaxPose,
                leftGrip: trolleyGrip,
              },
            },
          );
        } else {
          hideMan(granny);
        }
        if (granny.y > -1) {
          granny.y = clock > 9.8 ? 0.2 : 0;
        }
        const leftHand = granny.hand('L');
        if (clock < 11.3) {
          placeTrailingProp(shoppingTrolley, granny, 1);
        } else {
          hideBone(shoppingTrolley);
        }
        if (clock > 16.4 && clock < 30.4) {
          walkRoute(
            skier,
            clock,
            [
              [16.4, 0, doorwayZ + 0.1],
              [18.6, 0.2, 0.5],
              [20, 0.5, 1.2, -30],
              [23, 0.5, 1.2, -30],
              [28.4, 8.4, 2.7, 90],
              [31, 8.4, 2.7],
            ],
            {
              ...relaxPose,
              rightGrip: skiGrip,
            },
            {
              carry: {
                ...relaxPose,
                rightGrip: skiGrip,
              },
            },
          );
        } else {
          hideMan(skier);
        }
        const rightHand = skier.hand('R');
        if (skier.y > -1) {
          placeBone(skis, rightHand.x, rightHand.y - 1.1, rightHand.z, skier.a, 0, 0);
        } else {
          hideBone(skis);
        }
        heaveBubble.show(-1.8, 2.25, 0.6, getShowWindow(clock, 0.7, 2.6));
        youngPeopleBubble.show(-0.2, 1.95, 1, getShowWindow(clock, 6.9, 9.4));
        leaveItBubble.show(-2.6, 2.15, 0.8, getShowWindow(clock, 12.2, 15.6));
        skisInsideBubble.show(0.6, 2.15, 1.4, getShowWindow(clock, 20, 23.2));
      },
    };
  },
};

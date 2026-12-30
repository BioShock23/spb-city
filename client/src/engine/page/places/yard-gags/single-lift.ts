import { HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  bellyHands,
  bothHands,
  carryHands,
  createCueTrigger,
  createPropBone,
  getHandsMidpoint,
  getShowWindow,
  hideBone,
  inkBlack,
  makeCarryBoxPose,
  metalGrey,
  mirrorGrip,
  placeBone,
  relaxPose,
  walkRoute,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка «Один лифт на человейник»: перегруз, толстяк и котёнок */
export const singleLiftGag: Scene = {
  id: 'liftm',
  title: 'Один лифт на человейник',
  words: 'лифт перегруз человейник мурино очередь котёнок',
  x: 6763.49,
  y: 12652.23,
  yaw: 95.2,
  clear: 9,
  near: 50,
  r: 32,
  see: 280,
  cameraView: [-1.3, 10, -0.8, 0, 11],
  note: 'Двадцать пять этажей, один лифт. Худеть начинают прямо в кабине',
  build(stage) {
    const frameSteel = linearColor('#5c6470', 0.08);
    const lightSteel = linearColor('#c8ccd0');
    const cabinBeige = linearColor('#e9dfc8');
    const shaftZ = -1;
    const shaftWidth = 2.7;
    const shaftDepth = 1.5;
    const shaftHeight = 9.4;
    stage.mesh(
      {
        z: shaftZ,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          for (const z of [-shaftDepth / 2, shaftDepth / 2]) {
            painter.box((side * shaftWidth) / 2, 0, z, 0.14, shaftHeight, 0.14, frameSteel);
          }
        }
        for (let y = 0; y < shaftHeight; y += 3.1) {
          for (const side of [-1, 1]) {
            painter.box((side * shaftWidth) / 2, y + 2.95, 0, 0.1, 0.12, shaftDepth, frameSteel);
          }
        }
        for (const y of [3, 6.1]) {
          painter.box(0, y, shaftDepth / 2, shaftWidth, 0.14, 0.12, frameSteel);
        }
        painter.box(0, 0, -shaftDepth / 2, shaftWidth, shaftHeight, 0.06, linearColor('#3a4048'));
        painter.box(0, shaftHeight - 2.9, 0, shaftWidth + 0.3, 3.2, shaftDepth + 0.3, linearColor('#d8452f'));
        painter.box(0, shaftHeight + 0.3, 0, shaftWidth + 0.5, 0.14, shaftDepth + 0.5, frameSteel);
        painter.box(0, -0.02, 0.2, shaftWidth + 0.6, 0.1, shaftDepth + 0.9, linearColor('#8a8c90'));
      },
    );
    stage.panel(
      {
        x: 0,
        y: shaftHeight - 2.4,
        z: shaftZ + shaftDepth / 2 + 0.17,
      },
      2.7,
      1.9,
      stage.paintTexture(330, 232, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#d8452f';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '900 92px Arial,sans-serif';
        ctx.fillText('ЛИФТ', canvasWidth / 2, 100);
        ctx.font = '800 38px Arial,sans-serif';
        ctx.fillText('один на', canvasWidth / 2, 155);
        ctx.fillText('1 200 квартир', canvasWidth / 2, 202, canvasWidth - 20);
      }),
    );
    for (const x of [-1, 0, 1]) {
      stage.solid(x, shaftZ - 0.3, 0.85);
    }
    const cabinBone = createPropBone(stage, (painter) => {
      painter.box(0, 0, 0, shaftWidth - 0.3, 0.1, shaftDepth - 0.2, frameSteel);
      painter.box(0, 2.45, 0, shaftWidth - 0.3, 0.12, shaftDepth - 0.2, frameSteel);
      painter.box(0, 0.1, -shaftDepth / 2 + 0.16, shaftWidth - 0.3, 2.35, 0.04, cabinBeige);
      for (const side of [-1, 1]) {
        painter.box(side * (shaftWidth / 2 - 0.17), 0.1, 0, 0.05, 2.35, shaftDepth - 0.25, metalGrey);
      }
      addTubePath(
        painter,
        [
          [0, 2.5, 0],
          [0, 9, 0],
        ],
        0.03,
        inkBlack,
      );
    });
    const liftDoors = [-1, 1].map((side) =>
      createPropBone(stage, (painter) => {
        painter.box(side * 0.6, 0.1, 0, 1.18, 2.35, 0.03, linearColor('#9fb8c4', 0.3));
        painter.box(side * 0.04, 0.1, 0, 0.06, 2.35, 0.05, metalGrey);
        painter.box(side * 1.17, 0.1, 0, 0.05, 2.35, 0.05, metalGrey);
      }),
    );
    const signBones = [
      ['#8c1c14', 'ПЕРЕГРУЗ', '#fff'],
      ['#1f6b3a', 'ПОЕХАЛИ', '#fff'],
    ].map(([background, label, foreground], i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => painter.box(0, 0, -0.05, 2.5, 0.52, 0.08, inkBlack),
      );
      stage.panel(
        {
          bone,
          y: 0.03,
          glow: 0.7,
        },
        2.4,
        0.46,
        stage.paintTexture(300, 58, (ctx, canvasWidth: number, canvasHeight) => {
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
          ctx.fillStyle = foreground;
          ctx.textAlign = 'center';
          ctx.font = '900 48px Arial,sans-serif';
          ctx.fillText(label, canvasWidth / 2, 46);
        }),
      );
      return bone;
    });
    const passengers = ([
      [-0.86, -0.28, '#2f6fb5', 0, 0.5],
      [-0.3, -0.36, '#c4392a', 1, 0],
      [0.3, -0.34, '#33415c', 0, 0],
      [0.86, -0.26, '#6a8f3a', 1, 0.5],
      [-0.55, 0.16, '#7a4fb0', 1, 0],
      [0.6, 0.18, '#c98f3a', 0, 0.2],
    ] as [number, number, string, number, number][]).map(([x, z, topColor, isFemale, fat], i): [PosedPerson, number, number] => [
      stage.man({
        lite: 1,
        phone: i % 3 == 0 ? 1 : 0,
        top: topColor,
        isFemale,
        fat,
        pants: ['#23262e', '#2b3a55', '#4a4038'][i % 3],
        hair: ['#3a2a1e', '#c4562a', '#23262e', '#e6e4de', '#7a4a22', '#5a3a22'][i],
        long: i == 4,
        coat: i == 2 ? 1 : 0,
        height: (isFemale ? 1.64 : 1.76) + 0.03 * (i % 3),
        beard: i == 2,
        solid: false,
      }),
      x,
      z,
    ]);
    const fatMan = stage.man({
      top: '#e8e4d8',
      pants: '#5a4a3a',
      fat: 1.1,
      height: 1.82,
      bald: 1,
      beard: 1,
      hair: '#3a2a1e',
      solid: false,
    });
    const queuers = ([
      [-2.9, 0.7, 95, '#c96a1f', 0],
      [-3.75, 1, 88, '#2f8f8a', 1],
      [-4.6, 0.75, 92, '#7a2f3a', 0],
      [-5.5, 1.05, 85, '#33415c', 1],
      [-6.4, 0.8, 90, '#f2be2c', 0],
    ] as [number, number, number, string, number][]).map(([x, z, heading, topColor, isFemale], i) =>
      stage.man({
        x,
        z,
        a: heading,
        top: topColor,
        isFemale,
        lite: i > 1,
        height: isFemale ? 1.63 : 1.78,
        coat: i == 3 ? 2 : 0,
        hat: i == 4 ? 'beanie' : 0,
        hatc: '#1c2030',
      }),
    );
    const pottedTree = createPropBone(stage, (painter) => {
      painter.cylinder(
        0.12,
        -0.15,
        0.14,
        [
          [0.12, 0],
          [0.17, 0.24],
          [0, 0.24],
        ],
        linearColor('#b9653a'),
        10,
      );
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4;
        const branchHeight = 0.5 + 0.09 * i;
        addTubePath(
          painter,
          [
            [0.12, 0.05, 0.14],
            [0.12 + Math.cos(angle) * 0.1, branchHeight * 0.6, 0.14 + Math.sin(angle) * 0.1],
            [0.12 + Math.cos(angle) * 0.26, branchHeight, 0.14 + Math.sin(angle) * 0.26],
          ],
          0.012,
          linearColor('#5a4030'),
          4,
        );
        addSphereShape(
          painter,
          0.12 + Math.cos(angle) * 0.26,
          branchHeight,
          0.14 + Math.sin(angle) * 0.26,
          0.13,
          linearColor(i % 2 ? '#3f7a30' : '#5fa544'),
          6,
          0.5,
        );
      }
    });
    stage.mesh(
      {
        x: -5.05,
        z: 0.15,
      },
      (painter) => {
        painter.box(0, 0.12, 0, 0.62, 1.75, 0.6, linearColor('#f0f2f3', 0.14));
        painter.box(0, 1.28, 0.305, 0.6, 0.02, 0.01, inkBlack);
        painter.box(0.24, 0.75, 0.32, 0.03, 0.4, 0.03, metalGrey);
        painter.box(0, 0.04, 0, 0.75, 0.06, 0.7, woodBrown);
      },
    );
    stage.solid(-5.05, 0.15, 0.45);
    const groceryBag = createPropBone(stage, (painter) => {
      painter.box(0, 0, 0, 0.34, 0.42, 0.2, linearColor('#e8b83a'));
      for (const x of [-0.08, 0.02, 0.1]) {
        addSphereShape(painter, x, 0.45, 0, 0.07, linearColor(x < 0 ? '#d8301f' : '#5fa544'), 6);
      }
      addTubePath(
        painter,
        [
          [-0.1, 0.42, 0],
          [-0.1, 0.6, 0],
          [0.1, 0.6, 0],
          [0.1, 0.42, 0],
        ],
        0.012,
        linearColor('#e8b83a'),
      );
    });
    const kitten = createCat(
      stage,
      {
        x: 0,
        z: -60,
        scale: 0.62,
      },
      '#8a8f96',
    );
    const losingWeightBubble = createThoughtSign(stage, 'Я худею!', 1.9);
    const someoneExitBubble = createThoughtSign(
      stage,
      `\u0412\u044B\u0439\u0434\u0438\u0442\u0435
\u043A\u0442\u043E-\u043D\u0438\u0431\u0443\u0434\u044C!`,
      2.3,
    );
    const withoutBagBubble = createThoughtSign(stage, 'А без пакета?', 2.4);
    const soThatsWhoBubble = createThoughtSign(stage, 'Так вот кто!', 2.2);
    const downAgainBubble = createThoughtSign(stage, 'Опять внизу…', 2.3);
    const fireCue = createCueTrigger();
    const carryBoxPose = makeCarryBoxPose(0.33, 1.1, 0.34);
    const bellyClutchPose = bothHands({
      handPoint: [-0.13, 1.1, 0.33],
      fingerDirection: [0.85, 0.05, 0.35],
      palmNormal: [0.3, -0.05, -1],
      elbowDirection: [-1, -0.6, -0.1],
    });
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 34;
        const cabinY = 0.08 + 6.6 * (smoothStepPose(clock, 21.4, 25.6) - smoothStepPose(clock, 28.6, 32.4));
        const doorOpen = 1 - smoothStepPose(clock, 19.4, 20.6) + smoothStepPose(clock, 32.6, 33.4);
        const isOverloaded = (clock > 4.6 && clock < 8.1) || (clock > 9.9 && clock < 16.6);
        const shake = isOverloaded ? 0.012 * Math.sin(clock * 50) : 0;
        const sag = isOverloaded ? -0.05 : 0;
        fireCue(clock, 'g', 4.6, () => withNearbyAudio(stage, (sound) => sound.sub1('chime')));
        placeBone(cabinBone, shake, cabinY + sag, shaftZ);
        liftDoors.forEach((door, i) => {
          const side = i ? 1 : -1;
          door.set({
            x: side * (0.02 + 0 * doorOpen),
            y: cabinY + sag,
            z: shaftZ + shaftDepth / 2 - 0.08 - 0.03 * i,
            scale: [1 - 0.86 * doorOpen, 1, 1],
          });
          if (doorOpen > 0.02) {
            door.set({
              x: side * (1.02 * doorOpen + 0.02),
              y: cabinY + sag,
              z: shaftZ + shaftDepth / 2 - 0.08,
              scale: [1 - 0.86 * doorOpen, 1, 1],
            });
          }
        });
        const isSignBlinking = isOverloaded && (clock * 3) % 1 < 0.62;
        const isGoing = clock > 16.8 && clock < 21.4;
        if (isSignBlinking) {
          placeBone(signBones[0], 0, 3.22, shaftZ + shaftDepth / 2 + 0.12);
        } else {
          hideBone(signBones[0]);
        }
        if (isGoing) {
          placeBone(signBones[1], 0, 3.22, shaftZ + shaftDepth / 2 + 0.12);
        } else {
          hideBone(signBones[1]);
        }
        const squeeze = smoothStepPose(clock, 2.2, 4.4) - smoothStepPose(clock, 7.2, 8.4) + smoothStepPose(clock, 8.9, 10) + 0;
        const isTurning = isOverloaded && clock < 14.6;
        const lookAtKitten = getShowWindow(clock, 14.2, 18.4);
        passengers.forEach(([passenger, x, z], i) => {
          const squeezeScale = 1 - 0.16 * clampUnit(squeeze) * (z > 0 ? 1 : 0.4);
          passenger
            .at(
              x * squeezeScale,
              shaftZ + z - 0.1 * clampUnit(squeeze),
              isTurning ? lerp(0, x < 0 ? 30 : -30, smoothStepPose(clock, 4.9, 5.5) * (1 - smoothStepPose(clock, 14, 14.6))) : 0,
              cabinY + sag + 0.1,
            )
            .pose({
              ...relaxPose,
              free: 1,
              head: [
                isTurning ? -6 : clock > 16 && clock < 18.6 ? 26 : 0,
                lookAtKitten > 0.2 ? (x < 0 ? 24 : -24) : 8 * Math.sin(clock * 0.7 + i),
                0,
              ],
              ...[
                namedPoses.phone,
                carryHands,
                {},
                namedPoses.phone,
                {
                  leftGrip: handPoses.crossedArmLeft,
                  rightGrip: handPoses.handOnChin,
                },
                bellyHands,
              ][i],
              torso: [2, 0, 4 * Math.sin(clock * 1.1 + i) * clampUnit(squeeze)],
            });
        });
        const cabinStandZ = shaftZ + 0.52;
        if (clock < 20.6 || clock > 33.6) {
          const route = [
            [0, -1.5, 1.35, 100],
            [1.2, -1.5, 1.35, 100],
            [2.4, 0, 0.75],
            [4.4, 0, cabinStandZ, 0],
          ];
          if (clock < 4.5) {
            walkRoute(fatMan, clock, route, {
              ...relaxPose,
            });
          } else if (clock < 8.9) {
            walkRoute(
              fatMan,
              clock,
              [
                [4.5, 0, cabinStandZ, 0],
                [7.2, 0, cabinStandZ, 0],
                [8.4, 0.55, 0.75, 20],
              ],
              {
                ...relaxPose,
                leftGrip: mirrorGrip(handPoses.shrugHand),
                head: [0, clock < 7 ? 24 * Math.sin(clock * 1.8) : 0, 0],
              },
              {},
            );
          } else {
            walkRoute(
              fatMan,
              clock,
              [
                [8.9, 0.55, 0.75],
                [10, 0, cabinStandZ, 0],
              ],
              {
                ...relaxPose,
                ...bellyClutchPose,
                torso: [-10, 0, 0],
                head: [lookAtKitten > 0.2 ? 30 : -10, 0, 0],
              },
            );
          }
          fatMan.y = 0;
          const floorY = fatMan.z < shaftZ + 0.62 && clock > 2.4 ? cabinY + sag + 0.1 : 0.06;
          fatMan
            .at(fatMan.x, fatMan.z, clock > 2.4 && clock < 4.4 ? lerp(180, 0, smoothStepPose(clock, 3, 3.6)) : fatMan.a, floorY)
            .pose(fatMan.currentPose);
        } else {
          fatMan.at(0, cabinStandZ - 0.05, 0, cabinY + 0.1).pose({
            ...relaxPose,
            ...bellyClutchPose,
          });
        }
        const rightHand = fatMan.hand('R');
        if (clock < 8.3) {
          placeBone(groceryBag, rightHand.x, rightHand.y - 0.55, rightHand.z, fatMan.a);
        } else {
          placeBone(groceryBag, 1.55, 0.06, 0.55, 20);
        }
        const kittenExit = smoothStepPose(clock, 14.6, 16.6);
        if (clock < 14.2) {
          kitten.set({
            x: 0,
            y: -20,
            z: -60,
            scale: 0.62,
          });
        } else {
          kitten.set(
            {
              x: lerp(0.25, 1.15, kittenExit),
              y:
                lerp(cabinY + 0.1, 0.06, smoothStepPose(clock, 15.4, 15.7)) +
                0.05 * Math.abs(Math.sin(clock * 12)) * (kittenExit < 1 && kittenExit > 0 ? 1 : 0),
              z: lerp(cabinStandZ + 0.25, 0.95, kittenExit),
              a: kittenExit < 1 ? 40 : lerp(40, 0, smoothStepPose(clock, 16.6, 17)),
              scale: 0.55,
            },
            0,
            14 * Math.sin(clock * 4),
            clock > 21 ? 20 : 0,
          );
        }
        queuers.forEach((queuer, i) => {
          const isLiftAway = clock > 21.6 && clock < 26;
          queuer.pose({
            ...relaxPose,
            ...(i == 0
              ? carryBoxPose
              : i % 2
                ? carryHands
                : i == 2
                  ? {
                      leftGrip: mirrorGrip(handPoses.handOnHip),
                    }
                  : {}),
            head: [isLiftAway ? -34 : -4, isOverloaded ? 0 : 10 * Math.sin(clock * 0.6 + i * 2), 0],
            leftKnee: 2 + 2 * Math.abs(Math.sin(clock * 0.8 + i)),
          });
          if (!i) {
            const handsMiddle = getHandsMidpoint(queuer, -0.02);
            placeBone(
              pottedTree,
              handsMiddle[0] - 0.12 * Math.cos((queuer.a * Math.PI) / 180) - 0.14 * Math.sin((queuer.a * Math.PI) / 180),
              handsMiddle[1],
              handsMiddle[2] + 0.12 * Math.sin((queuer.a * Math.PI) / 180) - 0.14 * Math.cos((queuer.a * Math.PI) / 180),
              queuer.a,
            );
          }
        });
        losingWeightBubble.show(0.1, 2.3, 0.7, getShowWindow(clock, 2.6, 4.6));
        someoneExitBubble.show(-0.6, 2.35, 0.35, getShowWindow(clock, 5.2, 7.6));
        withoutBagBubble.show(0.4, 2.3, 0.7, getShowWindow(clock, 10.2, 13));
        soThatsWhoBubble.show(-0.3, 2.35, 0.5, getShowWindow(clock, 15.2, 18.6));
        downAgainBubble.show(0, 2.75, 0.3, getShowWindow(clock, 31.2, 33.8));
      },
    };
  },
};

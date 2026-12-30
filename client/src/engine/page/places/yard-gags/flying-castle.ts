import { addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  hideMan,
  inkBlack,
  metalGrey,
  placeBone,
  relaxPose,
  walkRoute,
  warpLoopTime,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** сценка «Надувной замок улетел»: бабушка тянет верёвку */
export const flyingCastleGag: Scene = {
  id: 'zamok',
  title: 'Надувной замок улетел',
  words: 'батут замок надувной бабушка верёвка полёт',
  x: 2724,
  y: -11690,
  yaw: 168,
  clear: 14,
  near: 34,
  r: 36,
  see: 340,
  size: 34,
  cameraView: [0.3, 12.5, 0.2, 0, 13],
  note: 'Три режима: детский, взрослый и «бабушка, лови»',
  build(stage) {
    const inflatableColors = ['#d8452f', '#f2be2c', '#2f6fb5', '#3aa04a'].map((color) => linearColor(color, 0.08));
    const inflatableWhite = linearColor('#f4f2ea', 0.08);
    const castleBone = createPropBone(stage, (painter) => {
      const paintTube = (from: number[], to: number[], radius: number, color: number[]) => {
        addTubePath(painter, [from, to], radius, color, 10);
        addSphereShape(painter, ...(from as Vec3), radius, color, 8);
        addSphereShape(painter, ...(to as Vec3), radius, color, 8);
      };
      for (let i = 0; i < 6; i++) {
        paintTube([-2.4, 0.36, -1.75 + i * 0.7], [2.4, 0.36, -1.75 + i * 0.7], 0.37, inflatableColors[i % 2 ? 1 : 0]);
      }
      for (let i = 0; i < 4; i++) {
        paintTube([-2.1, 0.95 + i * 0.5, -1.75], [2.1, 0.95 + i * 0.5, -1.75], 0.28, i % 2 ? inflatableWhite : inflatableColors[2]);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          paintTube(
            [side * 2.35, 0.95 + i * 0.5, -1.5],
            [side * 2.35, 0.95 + i * 0.5, 1.5],
            0.27,
            i % 2 ? inflatableWhite : inflatableColors[2],
          );
        }
        for (const z of [-1.75, 1.8]) {
          const towerHeight = z < 0 ? 3 : 2.4;
          for (let i = 0; i < 4; i++) {
            addSphereShape(painter, side * 2.35, 0.9 + (i * (towerHeight - 0.9)) / 3.2, z, 0.5, inflatableColors[i % 2 ? 1 : 3], 10, 0.75);
          }
          painter.cylinder(
            side * 2.35,
            towerHeight - 0.05,
            z,
            [
              [0.62, 0],
              [0.5, 0.18],
              [0, 1],
            ],
            inflatableColors[0],
            12,
          );
          addSphereShape(painter, side * 2.35, towerHeight + 1, z, 0.1, inflatableColors[1], 6);
        }
      }
      const archPath = [];
      for (let i = 0; i <= 12; i++) {
        const angle = (i / 12) * Math.PI;
        archPath.push([-Math.cos(angle) * 1.9, 2.1 + Math.sin(angle) * 1.15, 1.85]);
      }
      addTubePath(painter, archPath, 0.26, inflatableColors[1], 9);
    });
    stage.panel(
      {
        bone: castleBone,
        x: 0,
        y: 3.02,
        z: 2.14,
      },
      1.9,
      0.52,
      stage.paintTexture(300, 82, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#2f6fb5';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '900 60px Arial,sans-serif';
        ctx.fillText('ЗАМОК', canvasWidth / 2, 62);
      }),
    );
    const compressor = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.34, 0],
          [0.34, 0.7],
          [0.2, 0.78],
          [0, 0.78],
        ],
        linearColor('#3a3f4a', 0.1),
        14,
      );
      painter.box(0, 0.25, 0.32, 0.4, 0.3, 0.06, linearColor('#f2be2c'));
    });
    const airHose = createPropBone(stage, (painter) =>
      addTubePath(
        painter,
        [
          [0, 0.4, 0],
          [-0.5, 0.2, 0.1],
          [-1.1, 0.35, 0],
        ],
        0.16,
        linearColor('#c4c8cc'),
        8,
      ),
    );
    const anchors = [
      [-3.4, 2.7],
      [3.4, 2.7],
      [-3.4, -2.4],
      [3.4, -2.4],
    ].map(([x, z]): [number, number, Bone, Bone] => [
      x,
      z,
      createPropBone(stage, (painter) =>
        painter.cylinder(
          0,
          -0.12,
          0,
          [
            [0.035, 0],
            [0.05, 0.4],
            [0.09, 0.42],
            [0, 0.46],
          ],
          woodBrown,
          7,
        ),
      ),
      createPropBone(stage, (painter) => painter.box(0, -0.5, 0, 0.035, 1, 0.035, linearColor('#e9e4d2'))),
    ]);
    const handRope = createPropBone(stage, (painter) => painter.box(0, -0.5, 0, 0.04, 1, 0.04, linearColor('#e9e4d2')));
    const jumpers = ([
      ['#e0508a', 1.18, 1],
      ['#3aa0c8', 1.25, 0],
      ['#7a8f3a', 1.8, 0],
      ['#c96a1f', 1.3, 1],
    ] as [string, number, number][]).map(([topColor, manHeight, isFemale], i) =>
      stage.man({
        lite: 1,
        top: topColor,
        height: manHeight,
        isFemale,
        long: isFemale,
        fat: i == 2 ? 0.6 : 0,
        beard: i == 2,
        pants: ['#4a3a6a', '#2b3040', '#5a4a3a', '#33415c'][i],
        solid: false,
      }),
    );
    const attendant = stage.man({
      top: '#d8e000',
      vest: '#c96a1f',
      pants: '#33415c',
      hat: 'cap',
      hatc: '#2f6fb5',
      height: 1.78,
      solid: false,
    });
    const granny = stage.man({
      isFemale: 1,
      height: 1.52,
      top: '#6a4a7a',
      coat: 2,
      hat: 'hood',
      hatc: '#e6d8c0',
      fat: 0.5,
      skirt: 2,
      skirtc: '#6a4a7a',
      solid: false,
    });
    const shoppingTrolley = createPropBone(stage, (painter) => {
      painter.box(0, 0.12, 0, 0.36, 0.5, 0.26, linearColor('#7a2f3a'));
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
      addSphereShape(painter, 0, 0.68, 0.02, 0.12, linearColor('#5fa544'), 7);
    });
    const awl = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.012, 0],
          [0.012, 0.34],
          [0.05, 0.36],
          [0, 0.44],
        ],
        metalGrey,
        6,
      );
    });
    stage.solid(0, 0, 2.2);
    stage.solid(-1.6, 0, 1.5);
    stage.solid(1.6, 0, 1.5);
    const harderBubble = createThoughtSign(stage, 'Дядь, посильнее!', 2.3);
    const maximumBubble = createThoughtSign(stage, 'Максимум!', 2);
    const mommyBubble = createThoughtSign(stage, 'Мама-а-а!', 2);
    const dinnerBubble = createThoughtSign(stage, 'Витя, ужин!', 2.2);
    const descendingBubble = createThoughtSign(
      stage,
      `\u041C\u044B \u0443\u0436\u0435
\u0441\u043F\u0443\u0441\u043A\u0430\u0435\u043C\u0441\u044F\u2026`,
      2.3,
    );
    const airPuffs = createPuffCloud(stage, 16, '#e8ecf0');
    const fireCue = createCueTrigger();
    const stretchRope = (bone: Bone, from: number[], to: number[]) => {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const dz = to[2] - from[2];
      const ropeLength = vectorLength(dx, dy, dz) || 0.01;
      const flatLength = vectorLength(dx, dz);
      bone.set({
        x: (from[0] + to[0]) / 2,
        y: (from[1] + to[1]) / 2,
        z: (from[2] + to[2]) / 2,
        a: (-Math.atan2(dx, dz) / Math.PI) * 180,
        pitch: (Math.atan2(flatLength, dy) / Math.PI) * 180,
        scale: [1, ropeLength, 1],
      });
    };
    return {
      tick(time: number) {
        const clock = warpLoopTime(time, 4.6, 1, 9, 36);
        const riseHeight = smoothStepPose(clock, 9.2, 13.5) * 4.4;
        const descend = smoothStepPose(clock, 20.6, 25);
        const altitude = riseHeight * (1 - descend) + 0.18 * Math.sin(clock * 1.9) * smoothStepPose(clock, 10, 13) * (1 - descend);
        const inflate = smoothStepPose(clock, 6.4, 8.6);
        const deflate = smoothStepPose(clock, 26.4, 28.6) * (1 - smoothStepPose(clock, 30.4, 34.6));
        const widthScale = 1 + 0.13 * inflate * (1 - smoothStepPose(clock, 26, 27)) + 0.12 * deflate;
        const heightScale =
          (1 + 0.16 * inflate * (1 - smoothStepPose(clock, 26, 27))) * (1 - 0.8 * deflate) * (1 + 0.02 * Math.sin(clock * 8));
        const airborne = clampUnit(altitude / 2);
        const roll = 5 * Math.sin(clock * 1.3) * airborne;
        const pitch = 3 * Math.sin(clock * 1.7 + 1) * airborne;
        const driftX = 0.9 * Math.sin(clock * 0.55 - 2) * airborne;
        castleBone.set({
          x: driftX,
          y: altitude,
          z: 0,
          pitch,
          roll,
          scale: [widthScale, heightScale, widthScale],
        });
        const castlePoint = (x: number, y: number, z: number) => {
          const c = Math.cos((roll * Math.PI) / 180);
          const s = Math.sin((roll * Math.PI) / 180);
          const scaledX = x * widthScale;
          const scaledY = y * heightScale;
          return [driftX + scaledX * c - scaledY * s, altitude + scaledY * c + scaledX * s, z * widthScale];
        };
        anchors.forEach(([x, z, stake, rope], i) => {
          const breakTime = 7.6 + i * 0.42;
          const sinceBreak = clock - breakTime;
          if (sinceBreak < 0 || clock > 34.8) {
            placeBone(stake, x, 0, z, 0, 0, x > 0 ? -18 : 18);
            stretchRope(rope, [x, 0.25, z], castlePoint(Math.sign(x) * 2.4, 0.7, Math.sign(z) * 1.8));
          } else {
            const flightTime = Math.min(sinceBreak, 1.05);
            stake.set({
              x: x + Math.sign(x) * 1.5 * flightTime,
              y: Math.max(0.05, 0.1 + 5 * flightTime - 4.9 * flightTime * flightTime),
              z: z + 0.5 * flightTime * Math.sign(z),
              pitch: sinceBreak < 1.05 ? sinceBreak * 600 : 90,
              a: 40 * i,
            });
            const corner = castlePoint(Math.sign(x) * 2.4, 0.7, Math.sign(z) * 1.8);
            stretchRope(
              rope,
              [corner[0] + 0.12 * Math.sin(clock * 5 + i), Math.max(0.05, corner[1] - 1.3), corner[2] + 0.1 * Math.cos(clock * 4 + i)],
              corner,
            );
          }
        });
        placeBone(compressor, 3.9, 0.02, 1, -90, 0, 0, 1 + 0.03 * Math.sin(clock * 40) * (clock > 6.2 && clock < 26 ? 1 : 0.3));
        if (altitude < 0.5) {
          placeBone(airHose, 3.7, 0, 0.9, 0);
        } else {
          placeBone(airHose, 3.7, 0, 0.9, 0, 0, -26);
        }
        jumpers.forEach((jumper, i) => {
          const jumpHeight = [0.62, 0.5, 0.4, 0.7][i] * (1 + 0.7 * inflate) * (1 - deflate);
          const jumpPeriod = Math.sqrt((8 * Math.max(0.02, jumpHeight)) / 9.8);
          const jumpPhase = ((clock + i * 0.23) / jumpPeriod) % 1;
          const jumpLift = 4 * jumpHeight * jumpPhase * (1 - jumpPhase);
          const standPoint = castlePoint([-1.35, -0.4, 0.55, 1.45][i], 0.74, [0.2, -0.7, 0.35, -0.5][i]);
          if (deflate > 0.4) {
            jumper.at(standPoint[0], standPoint[2], 20 * (i - 1.5), Math.max(0.03, standPoint[1] - 0.42)).pose({
              ...namedPoses.sit,
              free: 1,
              head: [clock > 29 ? -20 : 10, 0, 0],
            });
          } else {
            jumper
              .at(
                standPoint[0],
                standPoint[2],
                airborne > 0.5 ? 20 * Math.sin(clock + i * 2) : clock * 40 * (i % 2 ? 1 : -1),
                standPoint[1] + jumpLift,
              )
              .pose({
                ...relaxPose,
                free: 1,
                leftArm: [150 * Math.sin(jumpPhase * Math.PI) + 10, 34, 0],
                rightArm: [150 * Math.sin(jumpPhase * Math.PI) + 10, 34, 0],
                leftElbow: 20,
                rightElbow: 20,
                leftLeg: [26 * Math.sin(jumpPhase * Math.PI), 10],
                rightLeg: [10 * Math.sin(jumpPhase * Math.PI), 10],
                leftKnee: 34 * (1 - Math.sin(jumpPhase * Math.PI)) + 8,
                rightKnee: 34 * (1 - Math.sin(jumpPhase * Math.PI)) + 16,
                head: [airborne > 0.5 ? 22 : -10, 0, 0],
              });
          }
        });
        const ropeEnd = castlePoint(1.2, 0.5, 2);
        const isHanging = clock > 9.4 && clock < 25.2;
        const grabRope = smoothStepPose(clock, 8.7, 9.4);
        if (!isHanging) {
          walkRoute(
            attendant,
            clock,
            [
              [0, 3.4, 1.7, 150],
              [7.4, 3.4, 1.7, 150],
              [9.3, 1.5, 2.5, 190],
              [25.2, 1.7, 2.5, 150],
              [27, 3.4, 1.7, 150],
            ],
            clock > 5 && clock < 7
              ? {
                  ...relaxPose,
                  torso: [24, 0, 0],
                  rightArm: [70, 0, 30 * Math.sin(clock * 9)],
                  rightElbow: 30,
                }
              : clock > 25.2 && clock < 26
                ? {
                    ...relaxPose,
                    leftKnee: 20,
                    rightKnee: 20,
                  }
                : relaxPose,
          );
        } else {
          const feetY = Math.max(1.95, ropeEnd[1] - 1.1);
          const hangX = ropeEnd[0] + 0.25 * Math.sin(clock * 2.4);
          const hangHeight = Math.max(0, feetY - 2);
          attendant.at(hangX, ropeEnd[2] + 0.35, 190 + 20 * Math.sin(clock * 0.8), hangHeight).pose({
            ...relaxPose,
            free: 1,
            leftArm: [172, 6, 0],
            rightArm: [172, 6, 0],
            leftElbow: 6,
            rightElbow: 6,
            ...(hangHeight > 0.1
              ? {
                  leftLeg: [34 * Math.sin(clock * 7), 8],
                  rightLeg: [-34 * Math.sin(clock * 7), 8],
                  leftKnee: 30,
                  rightKnee: 30,
                }
              : {
                  leftLeg: [14, 6],
                  rightLeg: [-10, 6],
                }),
            head: [hangHeight > 0.1 ? 20 : -20, 0, 0],
            roll: 7 * Math.sin(clock * 2.4),
          });
        }
        const rightHand = attendant.hand('R');
        if (isHanging || (clock > 8.6 && clock < 9.4)) {
          stretchRope(handRope, [rightHand.x, Math.max(0.1, rightHand.y - 0.25), rightHand.z], ropeEnd);
        } else {
          stretchRope(handRope, [ropeEnd[0] + 0.1, Math.max(0.06, 0.06), ropeEnd[2] + 0.35], ropeEnd);
        }
        const trolleySideX = driftX + 1.2 * widthScale + 0.25;
        const pulling = smoothStepPose(clock, 19.4, 20.4);
        if (clock > 13 && clock < 35) {
          walkRoute(
            granny,
            clock,
            [
              [13.4, 8.6, 3.2],
              [18.4, 1.75, 3.2, 200],
              [25.4, 1.75, 3, 200],
              [26.2, 1.3, 2.75, 190],
              [28.6, 1.3, 2.75, 190],
              [34.6, 8.6, 3.4],
            ],
            clock > 18.4 && clock < 25.2
              ? {
                  ...relaxPose,
                  leftArm: [lerp(160, 96, descend) * pulling + 10, -6, 0],
                  rightArm: [lerp(160, 96, descend) * pulling + 10, -6, 0],
                  leftElbow: 14,
                  rightElbow: 14 + 10 * Math.sin(clock * 6) * pulling,
                  head: [lerp(-34, 0, descend), 0, 0],
                  torso: [-8 * pulling, 0, 0],
                  leftLeg: [16, 6],
                  rightLeg: [-12, 6],
                }
              : clock > 26 && clock < 28.6
                ? {
                    ...relaxPose,
                    rightArm: [86, 0, 0],
                    rightElbow: 10 + 20 * (1 - smoothStepPose(clock, 26, 26.4)),
                  }
                : relaxPose,
          );
        } else {
          hideMan(granny);
        }
        const trolleyX = clock < 18.4 && granny.y > -1 ? granny.x + 0.5 : clock < 28.6 ? 2.35 : granny.x - 0.45;
        if (granny.y > -1) {
          placeBone(shoppingTrolley, trolleyX, 0.03, 3.5, clock < 18.4 ? -90 : 90, clock < 18.4 || clock > 28.6 ? -14 : 0);
        } else {
          hideBone(shoppingTrolley);
        }
        const grannyHand = granny.hand('R');
        if (clock > 25.6 && clock < 28.4) {
          placeBone(awl, grannyHand.x, grannyHand.y, grannyHand.z, granny.a, 80);
        } else {
          hideBone(awl);
        }
        fireCue(clock, 'p', 26.5, () => withNearbyAudio(stage, (sound) => sound.boom(3)));
        airPuffs.forEach((puff, i) => {
          const t = ((clock - 26.5) * 1.5 + i / 16) % 1;
          if (clock > 26.6 && clock < 29) {
            placeBone(
              puff,
              1.2 + 2.4 * t * (1 + 0.3 * (i % 3)),
              0.6 + 0.5 * t + 0.2 * (i % 4) * t,
              2.4 + 1.8 * t,
              0,
              0,
              0,
              (0.08 + 0.3 * t) * (1 - t * t),
            );
          } else {
            hideBone(puff);
          }
        });
        harderBubble.show(-0.9, 2, 2.5, getShowWindow(clock, 1.4, 4.8));
        maximumBubble.show(4.6, 2.1, 2.6, getShowWindow(clock, 5.2, 8.2));
        mommyBubble.show(driftX - 0.6, altitude + 2, 2.4, getShowWindow(clock, 12.6, 17));
        dinnerBubble.show(2.2, 1.95, 3.4, getShowWindow(clock, 17, 20.6));
        descendingBubble.show(driftX - 0.8, altitude + 2.1, 2.4, getShowWindow(clock, 21, 25));
      },
    };
  },
};

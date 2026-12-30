import { addSignPanel, addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  inkBlack,
  makeCarryBoxPose,
  paperWhite,
  placeBone,
  placeMan,
  relaxPose,
} from '../gag-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** сценка «Ворона против квадрокоптера»: ворона забирает пульт */
export const crowVersusDroneGag: Scene = {
  id: 'dron',
  title: 'Ворона против квадрокоптера',
  words: 'дрон квадрокоптер ворона закат пульт',
  x: 730,
  y: 12314,
  yaw: 163,
  clear: 17,
  near: 28,
  r: 34,
  see: 260,
  cameraView: [-0.2, 8, -0.1, 0, 12],
  note: 'Хотелось снять закат. Теперь закат снимает ворона',
  build(stage) {
    const crowBlack = linearColor('#16171c', 0.08);
    const wingBlack = linearColor('#0f1014', 0.08);
    const droneWhite = linearColor('#e8eaec', 0.12);
    const ledRed = [1, 0.06, 0.03, 0.95];
    const pilot = stage.man({
      top: '#3f8f5a',
      pants: '#c9b48a',
      hair: '#7a4a22',
      beard: 1,
      shoes: '#f0f0ee',
      height: 1.8,
      solid: false,
    });
    const filmingGirl = stage.man({
      phone: 1,
      x: 3.6,
      z: -1,
      a: -40,
      isFemale: 1,
      long: 1,
      top: '#e0508a',
      pants: '#2b3a55',
      hair: '#d9b45a',
    });
    stage.mesh(
      {
        x: -3.3,
        z: -0.9,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.07, 0],
            [0.05, 3.1],
          ],
          linearColor('#6f7a80'),
          8,
        );
        painter.box(0, 3.05, 0, 1.3, 0.07, 0.09, linearColor('#6f7a80'));
        painter.box(0, 2.2, 0.06, 0.55, 0.42, 0.03, linearColor('#20427a'));
      },
    );
    addSignPanel(
      stage,
      {
        x: -3.3,
        y: 2.22,
        z: -0.82,
      },
      0.52,
      0.38,
      `\u0412\u041E\u0420\u041E\u041D\u042B
\u041D\u0410\u0428\u0418`,
      {
        background: '#20427a',
        textColor: '#fff',
      },
    );
    stage.solid(-3.3, -0.9, 0.2);
    const droneBone = createPropBone(stage, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.17, droneWhite, 10, 0.55, 1, 1.5);
      painter.box(0, -0.13, 0.13, 0.1, 0.08, 0.1, inkBlack);
      addSphereShape(painter, 0, -0.1, 0.19, 0.035, linearColor('#3a6a9a', 0.1), 6);
      for (const sideX of [-1, 1]) {
        for (const sideZ of [-1, 1]) {
          addTubePath(
            painter,
            [
              [sideX * 0.1, 0, sideZ * 0.12],
              [sideX * 0.36, 0.04, sideZ * 0.36],
            ],
            0.028,
            droneWhite,
            5,
          );
          painter.cylinder(
            sideX * 0.36,
            0.02,
            sideZ * 0.36,
            [
              [0.045, 0],
              [0.045, 0.08],
            ],
            inkBlack,
            8,
          );
          painter.box(sideX * 0.13, -0.24, sideZ * 0.14, 0.02, 0.2, 0.02, inkBlack);
        }
      }
      painter.box(0, 0.02, -0.26, 0.05, 0.04, 0.03, ledRed);
    });
    const propellers = [0, 1, 2, 3].map((i) =>
      createPropBone(stage, (painter) => {
        painter.box(0, 0, 0, 0.44, 0.012, 0.035, linearColor('#3a3c42'));
        painter.box(0, 0.002, 0, 0.035, 0.012, 0.44, linearColor('#3a3c42'));
      }),
    );
    const crowBody = createPropBone(stage, (painter) => {
      painter.loft(
        [
          [-0.42, 0.015, 0.02],
          [-0.28, 0.06, 0.04],
          [-0.1, 0.12, 0.11],
          [0.08, 0.12, 0.12],
          [0.2, 0.07, 0.08],
        ].map(([z, radiusX, radiusY]) => ellipseRing(0, 0, 0, radiusX, radiusY, 10).map((point) => [point[0], point[2] - z * 0.25, z])),
        crowBlack,
        1,
      );
      painter.loft(
        [
          [
            [-0.05, 0.09, -0.36],
            [0.05, 0.09, -0.36],
            [0.05, 0.1, -0.36],
            [-0.05, 0.1, -0.36],
          ],
          [
            [-0.1, 0.14, -0.62],
            [0.1, 0.14, -0.62],
            [0.1, 0.15, -0.62],
            [-0.1, 0.15, -0.62],
          ],
        ],
        wingBlack,
        1,
      );
      for (const side of [-1, 1]) {
        addTubePath(
          painter,
          [
            [side * 0.05, -0.08, 0.02],
            [side * 0.05, -0.24, 0.05],
          ],
          0.012,
          linearColor('#3a3a3c'),
          4,
        );
        painter.box(side * 0.05, -0.25, 0.08, 0.06, 0.015, 0.12, linearColor('#3a3a3c'));
      }
    });
    const crowHead = createPropBone(stage, (painter) => {
      addSphereShape(painter, 0, 0.04, 0.04, 0.095, crowBlack, 10);
      painter.loft(
        [
          [
            [-0.03, 0.02, 0.11],
            [0.03, 0.02, 0.11],
            [0.03, 0.07, 0.11],
            [-0.03, 0.07, 0.11],
          ],
          [
            [-0.006, 0, 0.3],
            [0.006, 0, 0.3],
            [0.006, 0.02, 0.3],
            [-0.006, 0.02, 0.3],
          ],
        ],
        linearColor('#3a3a3e', 0.12),
        1,
      );
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.075, 0.075, 0.075, 0.024, paperWhite, 6);
        addSphereShape(painter, side * 0.09, 0.075, 0.085, 0.013, inkBlack, 5);
      }
    });
    const crowWings = [1, -1].map((side) =>
      createPropBone(stage, (painter) => {
        painter.loft(
          [
            [0, 0.14, 0.02],
            [0.28, 0.2, 0.015],
            [0.52, 0.16, 0.01],
            [0.74, 0.04, 0.004],
          ].map(([span, chord, thickness], i) => [
            [side * span, -thickness, chord * 0.8 - 0.04 * i],
            [side * span, thickness, chord * 0.8 - 0.04 * i],
            [side * span, thickness, -chord - 0.05 * i],
            [side * span, -thickness, -chord - 0.05 * i],
          ]),
          wingBlack,
          1,
        );
      }),
    );
    const remote = createPropBone(stage, (painter) => {
      painter.box(0, -0.05, 0, 0.32, 0.1, 0.19, linearColor('#2b2d33', 0.08));
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.09,
          0.05,
          0,
          [
            [0.012, 0],
            [0.012, 0.05],
            [0.028, 0.06],
            [0, 0.07],
          ],
          inkBlack,
          6,
        );
        addTubePath(
          painter,
          [
            [side * 0.12, 0, -0.09],
            [side * 0.14, 0.16, -0.13],
          ],
          0.01,
          inkBlack,
          4,
        );
      }
      painter.box(0, 0.052, -0.01, 0.07, 0.006, 0.05, [0.1, 0.6, 1, 0.95]);
    });
    const dustPuffs = createPuffCloud(stage, 8, '#6b6f76');
    const feathers = Array.from(
      {
        length: 8,
      },
      () => createPropBone(stage, (painter) => painter.box(0, 0, 0, 0.05, 0.008, 0.2, wingBlack)),
    );
    const whatSunsetBubble = createThoughtSign(stage, 'Какой закат!', 2.2);
    const shooCreditBubble = createThoughtSign(stage, 'Кыш! Он в кредит!', 2.7);
    const cawBubble = createThoughtSign(stage, 'КАР-Р!', 1.7);
    const giveRemoteBubble = createThoughtSign(stage, 'Отдай пульт!', 2.2);
    const onAirBubble = createThoughtSign(stage, 'Мы в эфире!', 2.1);
    const placeCrow = (crowPos: number[], heading: number, pitch: number, wingAngle: number | null, headTurn = 0, headTilt = 0) => {
      placeBone(crowBody, ...(crowPos as Vec3), heading, pitch, 0, 1.7);
      const headingRad = (heading * Math.PI) / 180;
      const crowPoint = (x: number, y: number, z: number) => {
        x *= 1.7;
        y *= 1.7;
        z *= 1.7;
        const cosPitch = Math.cos((-pitch * Math.PI) / 180);
        const sinPitch = Math.sin((-pitch * Math.PI) / 180);
        const pitchedY = y * cosPitch + z * sinPitch;
        const pitchedZ = z * cosPitch - y * sinPitch;
        return [
          crowPos[0] + x * Math.cos(headingRad) + pitchedZ * Math.sin(headingRad),
          crowPos[1] + pitchedY,
          crowPos[2] + pitchedZ * Math.cos(headingRad) - x * Math.sin(headingRad),
        ];
      };
      placeBone(crowHead, ...(crowPoint(0, 0.05, 0.2) as Vec3), heading + headTurn, headTilt, 0, 1.7);
      crowWings.forEach((wing, i) => {
        const side = i ? -1 : 1;
        if (wingAngle === null) {
          placeBone(wing, ...(crowPoint(side * 0.1, 0.06, 0.06) as Vec3), heading + side * 76, 6, side * -14, 1.7);
        } else {
          placeBone(wing, ...(crowPoint(side * 0.08, 0.06, 0.04) as Vec3), heading, pitch * 0.5, side * wingAngle, 1.7);
        }
      });
    };
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 36;
        const flap = 58 * Math.sin(clock * 19);
        let dronePos: number[] | null;
        let droneLean = [4 * Math.sin(clock * 1.7), 4 * Math.cos(clock * 1.3)];
        let droneHeading = 0;
        const chaseElapsed = clock - 15.6;
        if (clock < 7.2) {
          dronePos = [
            1.5 + 0.12 * Math.sin(clock * 1.3),
            lerp(0.4, 3.4, smoothStepPose(clock, 0.4, 2.2)) + 0.06 * Math.sin(clock * 2.1),
            -0.6,
          ];
          droneHeading = -150;
        } else if (clock < 11.6) {
          const t = clock - 7.2;
          const calm = 1 - smoothStepPose(clock, 10.6, 11.6);
          dronePos = [1.5 + 0.7 * Math.sin(t * 3.1) * calm, 3.35 + 0.4 * Math.sin(t * 5.3) * calm, -0.6 + 0.4 * Math.sin(t * 4.1) * calm];
          droneLean = [28 * Math.sin(t * 7) * calm, 30 * Math.sin(t * 9) * calm];
          droneHeading = -150 + t * 130 * calm;
        } else if (clock < 15.6) {
          dronePos = [lerp(1.5, 1.2, smoothStepPose(clock, 13, 15.6)), 3.35 - 0.5 * smoothStepPose(clock, 13, 15.6), -0.6];
          droneHeading = clock * 20;
        } else {
          dronePos = null;
        }
        const circlePoint = (angle: number) => [0.75 + 2.35 * Math.sin(angle), 0.75 + 1.15 * Math.cos(angle)];
        const isChasing = clock > 16.2 && clock < 30;
        const chaseAngle = (clock - 16.2) * 0.98 + 0.35;
        if (!dronePos) {
          const droneAngle = clock < 29.6 ? chaseAngle - 0.72 : 12.762;
          const point = circlePoint(droneAngle);
          const escape = smoothStepPose(clock, 15.6, 16.9);
          const landing = smoothStepPose(clock, 29.6, 32.6);
          const flightPos = [
            lerp(1.2, point[0], escape),
            lerp(2.85, 2.15, escape) + 0.12 * Math.sin(clock * 6),
            lerp(-0.6, point[1], escape),
          ];
          dronePos = [
            lerp(flightPos[0], 1.5, landing),
            lerp(flightPos[1], 0.4, smoothStepPose(clock, 31, 34.6)),
            lerp(flightPos[2], -0.6, landing),
          ];
          droneHeading =
            clock < 29.6
              ? (Math.atan2(circlePoint(droneAngle + 0.05)[0] - point[0], circlePoint(droneAngle + 0.05)[1] - point[1]) / Math.PI) * 180
              : -150;
          droneLean = clock < 29.6 ? [22, 6 * Math.sin(clock * 5)] : [3, 2];
        }
        placeBone(droneBone, ...(dronePos as Vec3), droneHeading, droneLean[0], droneLean[1], 1.6);
        propellers.forEach((propeller, i) => {
          const armX = i & 1 ? 0.58 : -0.58;
          const armZ = i & 2 ? 0.58 : -0.58;
          const headingRad = (droneHeading * Math.PI) / 180;
          const offsetX = armX * Math.cos(headingRad) + armZ * Math.sin(headingRad);
          const offsetZ = armZ * Math.cos(headingRad) - armX * Math.sin(headingRad);
          propeller.set({
            x: dronePos[0] + offsetX,
            y: dronePos[1] + 0.18 - Math.sin((droneLean[0] * Math.PI) / 180) * armZ - Math.sin((-droneLean[1] * Math.PI) / 180) * armX,
            z: dronePos[2] + offsetZ,
            a: clock * 1700 * (i % 3 ? 1 : -1),
            scale: 1.6,
          });
        });
        const holdRemotePose = {
          ...relaxPose,
          ...makeCarryBoxPose(0.3, 1.15, 0.35),
        };
        if (clock < 12.6) {
          placeMan(pilot, -0.4, 0.5, lerp(20, 60, smoothStepPose(clock, 7, 7.6))).pose({
            ...holdRemotePose,
            head: [-22, 14 * Math.sin(clock * 0.7), 0],
            ...(clock > 7.6 && clock < 11
              ? {
                  torso: [6 * Math.sin(clock * 9), 10 * Math.sin(clock * 7), 0],
                  leftLeg: [14, 6],
                  leftKnee: 20,
                }
              : {}),
          });
        } else if (clock < 16.2) {
          placeMan(
            pilot,
            lerp(-0.4, 1.55, smoothStepPose(clock, 14.6, 16.2)),
            lerp(0.5, 1.83, smoothStepPose(clock, 14.6, 16.2)),
            lerp(60, -60, smoothStepPose(clock, 12.8, 13.4)),
          ).pose(
            clock < 14.6
              ? blendPoses(
                  {
                    ...holdRemotePose,
                    head: [-24, 0, 0],
                  },
                  {
                    ...relaxPose,
                    leftArm: [150, 20, 0],
                    rightArm: [150, 20, 0],
                    leftElbow: 30,
                    rightElbow: 30,
                    head: [-24, 0, 0],
                  },
                  smoothStepPose(clock, 12.9, 13.4),
                )
              : makeWalkPose(clock * 1.5, 0.9),
          );
        } else if (isChasing) {
          const point = circlePoint(chaseAngle);
          const nextPoint = circlePoint(chaseAngle + 0.05);
          placeMan(pilot, point[0], point[1], (Math.atan2(nextPoint[0] - point[0], nextPoint[1] - point[1]) / Math.PI) * 180).pose({
            ...makeWalkPose(clock * 2.3, 1.45),
            leftArm: [166, 26 + 10 * Math.sin(clock * 14), 0],
            rightArm: [166, 26 - 10 * Math.sin(clock * 14), 0],
            leftElbow: 20,
            rightElbow: 20,
            torso: [16, 0, 0],
          });
        } else {
          const stopPoint = circlePoint(13.854400000000002);
          const walkBack = smoothStepPose(clock, 30, 34);
          placeMan(
            pilot,
            lerp(stopPoint[0], -0.4, walkBack),
            lerp(stopPoint[1], 0.5, walkBack),
            walkBack < 1 && walkBack > 0 ? (Math.atan2(-0.4 - stopPoint[0], 0.5 - stopPoint[1]) / Math.PI) * 180 : 20,
          ).pose(
            walkBack < 1
              ? {
                  ...makeWalkPose(clock * 1.3, 0.6),
                  torso: [26, 0, 0],
                }
              : holdRemotePose,
          );
        }
        const hands = [pilot.hand('L'), pilot.hand('R')];
        const handsMiddle = [(hands[0].x + hands[1].x) / 2, (hands[0].y + hands[1].y) / 2 + 0.03, (hands[0].z + hands[1].z) / 2 + 0.03];
        const perchPoint = [-3.3, 3.55, -0.9];
        let remoteState = 0;
        if (clock < 5.4) {
          const t = smoothStepPose(clock, 3.6, 5.4);
          if (clock < 3.6) {
            placeCrow([perchPoint[0], perchPoint[1], perchPoint[2]], 60, -14, null, 30 * Math.sin(clock * 1.6), 0);
          } else {
            placeCrow([lerp(-3.3, -0.4, t), lerp(3.55, 4.9, t), lerp(-0.9, -1.6, t)], 70, -10, flap);
          }
        } else if (clock < 7.2) {
          const t = Math.pow(clampUnit((clock - 5.4) / 1.8), 2);
          placeCrow(
            [lerp(-0.4, dronePos[0], t), lerp(4.9, dronePos[1] + 0.78, t), lerp(-1.6, dronePos[2], t)],
            60,
            30 * t,
            t > 0.5 ? 30 : flap,
          );
        } else if (clock < 11.6) {
          placeCrow(
            [dronePos[0] + 0.1 * Math.sin(clock * 8), dronePos[1] + 0.78 + 0.12 * Math.abs(Math.sin(clock * 8)), dronePos[2]],
            droneHeading * 0.6,
            20 * Math.sin(clock * 9),
            70 * Math.sin(clock * 24),
            0,
            40 * Math.abs(Math.sin(clock * 11)),
          );
        } else if (clock < 12.4) {
          const t = smoothStepPose(clock, 11.6, 12.4);
          placeCrow(
            [
              lerp(dronePos[0], handsMiddle[0], t),
              lerp(dronePos[1] + 0.78, handsMiddle[1] + 0.55, t),
              lerp(dronePos[2], handsMiddle[2], t),
            ],
            -120,
            26,
            flap,
          );
        } else if (clock < 14.6) {
          const t = smoothStepPose(clock, 12.4, 14.6);
          remoteState = 1;
          placeCrow(
            [lerp(-0.4, -3.3, t), lerp(1.5, 3.55, t) + 1.2 * t * (1 - t), lerp(0.75, -0.9, t)],
            -110 + 170 * smoothStepPose(clock, 14, 14.6),
            -8,
            t < 0.97 ? flap : null,
          );
        } else if (clock < 30.6) {
          remoteState = 2;
          placeCrow(perchPoint, 48 + 16 * Math.sin(clock * 0.8), -10, null, 0, 34 + 16 * Math.abs(Math.sin(clock * 7)));
        } else if (clock < 33) {
          const t = smoothStepPose(clock, 30.6, 32.4);
          remoteState = 1;
          placeCrow([lerp(-3.3, -0.4, t), lerp(3.55, 1.6, t) + 0.8 * t * (1 - t), lerp(-0.9, 0.75, t)], 70, 8, flap);
        } else {
          const t = smoothStepPose(clock, 33, 35);
          placeCrow(
            [lerp(-0.4, -3.3, t), lerp(1.6, 3.55, t) + t * (1 - t), lerp(0.75, -0.9, t)],
            -70 + 130 * smoothStepPose(clock, 34.4, 35.4),
            -8,
            t < 0.97 ? flap : null,
          );
        }
        if (remoteState == 1) {
          const t = clock < 20 ? smoothStepPose(clock, 12.4, 14.6) : 1 - smoothStepPose(clock, 30.6, 32.4);
          placeBone(
            remote,
            lerp(-0.4, -3.3, t),
            (clock < 20 ? lerp(1.5, 3.55, t) + 1.2 * t * (1 - t) : lerp(1.6, 3.55, t) + 0.8 * t * (1 - t)) - 0.34,
            lerp(0.75, -0.9, t),
            0,
            10,
          );
        } else if (remoteState == 2) {
          placeBone(remote, -3.18, 3.17, -0.62, 48, 14);
        } else {
          placeBone(remote, ...(handsMiddle as Vec3), pilot.a, 20);
        }
        feathers.forEach((feather, i) => {
          const age = clock - 7.6 - i * 0.42;
          if (age < 0 || age > 2.6) {
            hideBone(feather);
          } else {
            placeBone(
              feather,
              1.5 + 0.5 * Math.sin(i * 3 + age * 3),
              3.4 - 1.25 * age,
              -0.6 + 0.4 * Math.cos(i * 2 + age * 3),
              age * 200,
              60 * Math.sin(age * 5),
              30,
            );
          }
        });
        dustPuffs.forEach((puff, i) => {
          const t = (clock * 1.8 + i / 8) % 1;
          if (clock > 7.2 && clock < 10.8) {
            placeBone(
              puff,
              dronePos[0] + ((i % 3) - 1) * 0.4 * t,
              dronePos[1] + 0.2 + 0.5 * t,
              dronePos[2] + (i % 2 ? 0.4 : -0.3) * t,
              0,
              0,
              0,
              (0.05 + 0.16 * t) * (1 - t * t),
            );
          } else {
            hideBone(puff);
          }
        });
        filmingGirl.pose(
          isChasing
            ? {
                ...relaxPose,
                rightGrip: handPoses.cameraGripRight,
                leftGrip: handPoses.cameraGripLeft,
                head: [-4 + 4 * Math.sin(clock * 8), 0, 0],
                torso: [10 * Math.abs(Math.sin(clock * 3)), 0, 0],
              }
            : {
                ...namedPoses.phone,
                head: [clock > 3 ? -14 : 20, 0, 0],
              },
        );
        whatSunsetBubble.show(-0.4, 2.05, 0.6, getShowWindow(clock, 1.4, 4.4));
        shooCreditBubble.show(-0.4, 2.05, 0.6, getShowWindow(clock, 7.6, 11));
        cawBubble.show(-3.1, 3.75, -0.5, Math.max(getShowWindow(clock, 1.2, 3) * 0, getShowWindow(clock, 15.2, 18.4)));
        giveRemoteBubble.show(dronePos[0] * 0 + pilot.x, 2.35, pilot.z + 0.1, getShowWindow(clock, 19, 22.4));
        onAirBubble.show(3.9, 2, -0.5, getShowWindow(clock, 25.2, 28.6));
      },
    };
  },
};

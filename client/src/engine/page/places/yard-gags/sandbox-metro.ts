import { addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  attachToHand,
  bothHands,
  carryHands,
  createPropBone,
  getShowWindow,
  hideBone,
  inkBlack,
  makeWaveGrip,
  metalGrey,
  mirrorGrip,
  placeBone,
  relaxPose,
  throwBone,
  walkRoute,
  woodBrown,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { Pose } from '../../people/pose-library.ts';

/** сценка «Метро Кудрово из песка»: поезд в песочнице */
export const sandboxMetroGag: Scene = {
  id: 'pesok',
  title: 'Метро «Кудрово» из песка',
  words: 'песочница метро кудрово дети стройка поезд',
  x: 10625,
  y: -3331,
  yaw: 165,
  pad: [9, 5.7, 0, -0.2],
  clear: 11,
  near: 45,
  r: 30,
  cameraView: [0, 8.8, 0, -0.2, 6],
  note: 'Сдали к обеду. Адаптировано под взрослых: колени можно подобрать',
  build(stage) {
    const sand = linearColor('#d9b878');
    const sandDark = linearColor('#c4a060');
    const borderRed = linearColor('#d8452f', 0.05);
    const trainBlue = linearColor('#2f6fb5', 0.12);
    stage.mesh({}, (painter) => {
      painter.box(0, -0.02, -0.2, 8.8, 0.16, 5.4, sand);
      for (const [x, z, boardWidth, boardDepth] of [
        [0, 2.58, 9.1, 0.2],
        [0, -2.98, 9.1, 0.2],
        [4.5, -0.2, 0.2, 5.6],
        [-4.5, -0.2, 0.2, 5.6],
      ]) {
        painter.box(x, 0, z, boardWidth, 0.32, boardDepth, borderRed);
      }
      painter.loft(
        [
          [-2.9, 0.62],
          [-2.7, 0.98],
          [-1.4, 1.12],
          [0, 1.2],
          [1.4, 1.1],
          [2.7, 0.98],
          [2.9, 0.62],
        ].map(([x, moundScale], i) => {
          const ring = [];
          for (let k = 0; k <= 14; k++) {
            const angle = (k / 14) * Math.PI;
            const bumpiness = 1 + 0.05 * Math.sin(k * 2.1 + i * 1.7);
            ring.push([x, 0.12 + Math.sin(angle) * 1.75 * moundScale * bumpiness, -1.15 - Math.cos(angle) * 1.3 * moundScale * bumpiness]);
          }
          return ring;
        }),
        sand,
        1,
      );
      for (let i = 0; i < 9; i++) {
        addSphereShape(
          painter,
          -3.9 + 0.98 * i + 0.2 * Math.sin(i * 4),
          0.12,
          -2.55 + 0.2 * Math.sin(i * 7),
          0.22 + 0.1 * (i % 3),
          i % 2 ? sand : sandDark,
          8,
          0.6,
        );
      }
      for (const side of [-1, 1]) {
        const archPoints = Array.from(
          {
            length: 12,
          },
          (unused, i) => {
            const angle = (i / 11) * Math.PI;
            return [Math.cos(angle), Math.sin(angle)];
          },
        );
        painter.loft(
          [0, 0.02].map((offsetX) =>
            archPoints.map(([c, s]) => [
              side * (2.93 + offsetX),
              0.12 + s * 1.28 * (offsetX ? 0 : 1),
              -1.15 + c * 0.74 * (offsetX ? 0 : 1),
            ]),
          ),
          linearColor('#17120c'),
        );
        for (let i = 0; i < 11; i++) {
          const angle = ((i + 0.5) / 11) * Math.PI;
          painter.box(
            side * 2.95,
            0.06 + Math.sin(angle) * 1.4,
            -1.15 + Math.cos(angle) * 0.86,
            0.2,
            0.26,
            0.26,
            i % 2 ? linearColor('#8a4a34') : linearColor('#a85a3c'),
          );
        }
      }
      for (const side of [-1, 1]) {
        painter.box(side * 1.3, 0.1, 0.05, 0.1, 1.5, 0.1, linearColor('#e8e6e0'));
      }
      painter.box(0, 1.55, 0.1, 3.3, 0.1, 0.5, linearColor('#e8e6e0'));
    });
    stage.solid(-2, -1.2, 1.1);
    stage.solid(0, -1.2, 1.1);
    stage.solid(2, -1.2, 1.1);
    stage.panel(
      {
        x: 0,
        y: 1.66,
        z: 0.3,
      },
      3.3,
      0.6,
      stage.paintTexture(520, 94, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#e8e6e0';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#2f6fb5';
        ctx.beginPath();
        ctx.arc(48, 47, 38, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 52px Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('М', 48, 66);
        ctx.fillStyle = '#17181b';
        ctx.font = '900 64px Arial,sans-serif';
        ctx.fillText('КУДРОВО', canvasWidth / 2 + 38, 70, canvasWidth - 120);
      }),
    );
    const loopRadius = 1.05;
    const loopHalfLength = 2.35;
    const loopCenterZ = -0.1;
    const loopLength = 4 * loopHalfLength + 2 * Math.PI * loopRadius;
    const pointOnTrack = (distance: number) => {
      distance = ((distance % loopLength) + loopLength) % loopLength;
      if (distance < 2 * loopHalfLength) {
        return [-loopHalfLength + distance, loopCenterZ + loopRadius, 90];
      }
      distance -= 2 * loopHalfLength;
      if (distance < Math.PI * loopRadius) {
        const angle = distance / loopRadius;
        return [loopHalfLength + loopRadius * Math.sin(angle), loopCenterZ + loopRadius * Math.cos(angle), 90 + (angle * 180) / Math.PI];
      }
      distance -= Math.PI * loopRadius;
      if (distance < 2 * loopHalfLength) {
        return [loopHalfLength - distance, loopCenterZ - loopRadius, 270];
      }
      distance -= 2 * loopHalfLength;
      const angle = distance / loopRadius;
      return [-loopHalfLength - loopRadius * Math.sin(angle), loopCenterZ - loopRadius * Math.cos(angle), 270 + (angle * 180) / Math.PI];
    };
    stage.mesh({}, (painter) => {
      for (let i = 0; i < 46; i++) {
        const trackPoint = pointOnTrack((i / 46) * loopLength);
        const headingRad = (trackPoint[2] * Math.PI) / 180;
        if (trackPoint[1] < -0.6 && Math.abs(trackPoint[0]) < 2.8) {
          continue;
        }
        const c = Math.cos(headingRad);
        const s = Math.sin(headingRad);
        const sleeperPoint = (across: number, along: number) => [trackPoint[0] + s * across + c * along, 0.15, trackPoint[1] + c * across - s * along];
        painter.loft(
          [
            [sleeperPoint(-0.05, -0.3), sleeperPoint(0.05, -0.3), sleeperPoint(0.05, 0.3), sleeperPoint(-0.05, 0.3)],
            [sleeperPoint(-0.05, -0.3), sleeperPoint(0.05, -0.3), sleeperPoint(0.05, 0.3), sleeperPoint(-0.05, 0.3)].map((point) => [
              point[0],
              0.17,
              point[2],
            ]),
          ],
          woodBrown,
          1,
        );
      }
      for (const railOffset of [-0.19, 0.19]) {
        const railPath = [];
        for (let i = 0; i <= 60; i++) {
          const trackPoint = pointOnTrack((i / 60) * loopLength);
          const headingRad = (trackPoint[2] * Math.PI) / 180;
          railPath.push([trackPoint[0] + Math.cos(headingRad) * railOffset, 0.19, trackPoint[1] - Math.sin(headingRad) * railOffset]);
        }
        addTubePath(painter, railPath, 0.018, metalGrey, 4);
      }
    });
    const trainCars = Array.from(
      {
        length: 4,
      },
      (unused, i) =>
        createPropBone(stage, (painter) => {
          painter.box(0, 0.08, 0, 0.62, 0.36, 0.98, trainBlue);
          painter.box(0, 0.44, 0, 0.58, 0.05, 0.94, linearColor('#e8eaec', 0.1));
          for (const side of [-1, 1]) {
            painter.box(side * 0.312, 0.2, 0, 0.01, 0.14, 0.84, [0.02, 0.03, 0.04, 0.3]);
            for (const wheelZ of [-0.3, 0.3]) {
              painter.loft(
                [0, 0.05].map((offsetX) =>
                  Array.from(
                    {
                      length: 10,
                    },
                    (unused, i) => [side * (0.2 + offsetX), 0.08 + Math.sin(i * 0.628) * 0.08, wheelZ + Math.cos(i * 0.628) * 0.08],
                  ),
                ),
                inkBlack,
                1,
              );
            }
          }
          if (!i) {
            painter.box(0, 0.2, 0.5, 0.44, 0.16, 0.01, [0.02, 0.03, 0.04, 0.3]);
            for (const side of [-1, 1]) {
              painter.box(side * 0.2, 0.12, 0.5, 0.09, 0.07, 0.02, [1, 0.95, 0.8, 0.95]);
            }
          }
        }),
    );
    const makeKid = (look: PersonSpec) =>
      stage.man({
        lite: 1,
        height: 1.18,
        ...look,
      });
    const builderKid = makeKid({
      rightHandPose: 1,
      leftHandPose: 1,
      x: -1.75,
      z: 1.9,
      a: -20,
      top: '#c96a1f',
      vest: '#d8e000',
      stripe: '#ffffff',
      pants: '#2b3a55',
      solid: false,
    });
    const flagGirl = makeKid({
      rightHandPose: 1,
      x: 1.75,
      z: 2,
      a: -20,
      isFemale: 1,
      long: 1,
      top: '#e0508a',
      pants: '#4a3a6a',
      hair: '#c4562a',
      height: 1.12,
    });
    const diggerKid = makeKid({
      x: 3.55,
      z: -2.1,
      a: -120,
      top: '#3aa0c8',
      pants: '#5a4a3a',
      height: 1.05,
      solid: false,
    });
    for (const kid of [builderKid, diggerKid]) {
      stage.mesh(
        {
          man: kid,
          hold: 'head',
        },
        (painter) =>
          painter.loft(
            [
              ellipseRing(0.02, 0, 0, 0.125, 0.145),
              ellipseRing(0.09, 0, 0, 0.12, 0.14),
              ellipseRing(0.16, 0, 0, 0.07, 0.085),
              ellipseRing(0.185, 0, 0, 0.02, 0.02),
            ],
            linearColor(kid == builderKid ? '#ffffff' : '#f26a1b', 0.1),
            1,
          ),
      );
    }
    const shovel = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        -0.1,
        0,
        [
          [0.018, 0],
          [0.018, 0.75],
        ],
        woodBrown,
        6,
      );
      painter.box(0, -0.38, 0.02, 0.2, 0.28, 0.03, linearColor('#d8301f', 0.1));
    });
    const greenFlag = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        -0.1,
        0,
        [
          [0.012, 0],
          [0.012, 0.6],
        ],
        woodBrown,
        5,
      );
      painter.box(0.17, 0.32, 0, 0.34, 0.2, 0.01, linearColor('#3fbf5a'));
    });
    const sandClumps = Array.from(
      {
        length: 7,
      },
      () => createPropBone(stage, (painter) => addSphereShape(painter, 0, 0, 0, 0.05, sandDark, 5)),
    );
    const officialPassenger = stage.man({
      top: '#23262e',
      coat: 1,
      pants: '#23262e',
      hair: '#8a8a8a',
      fat: 0.6,
      height: 1.78,
      solid: false,
    });
    const grannyPassenger = stage.man({
      isFemale: 1,
      height: 1.6,
      top: '#7a4fb0',
      hair: '#e6e4de',
      pants: '#4a3a4a',
      solid: false,
    });
    const beardedPassenger = stage.man({
      top: '#2f8f8a',
      pants: '#33415c',
      hair: '#3a2a1e',
      beard: 1,
      height: 1.82,
      solid: false,
    });
    const onlookers = ([
      [-5.6, 0.9, '#c4392a', 1],
      [-6.5, 1.2, '#6a5a4a', 0],
      [-7.4, 0.9, '#2f5b87', 1],
    ] as [number, number, string, number][]).map(([x, z, topColor, isFemale], i) =>
      stage.man({
        x,
        z,
        a: 90,
        top: topColor,
        isFemale,
        lite: 1,
        phone: i == 1 ? 0 : 1,
        height: isFemale ? 1.65 : 1.78,
        coat: i == 1 ? 1 : 0,
      }),
    );
    stage.mesh(
      {
        man: officialPassenger,
        hold: 'head',
      },
      (painter) => painter.box(0, 0.06, 0, 0.01, 0.01, 0.01, inkBlack),
    );
    const briefcase = createPropBone(stage, (painter) => {
      painter.box(0, -0.32, 0, 0.12, 0.3, 0.42, linearColor('#5a3a22', 0.1));
      addTubePath(
        painter,
        [
          [0, -0.02, -0.08],
          [0, 0.04, -0.08],
          [0, 0.04, 0.08],
          [0, -0.02, 0.08],
        ],
        0.012,
        inkBlack,
        4,
      );
    });
    const ribbonHalves = [1, -1].map((side) =>
      createPropBone(stage, (painter) => painter.box(side * 0.55, -0.03, 0, 1.1, 0.09, 0.012, linearColor('#d8301f'))),
    );
    const openingBubble = createThoughtSign(stage, 'Открываем!', 2.1);
    const doorsClosingBubble = createThoughtSign(
      stage,
      `\u041E\u0441\u0442\u043E\u0440\u043E\u0436\u043D\u043E, \u0434\u0432\u0435\u0440\u0438
\u0437\u0430\u043A\u0440\u044B\u0432\u0430\u044E\u0442\u0441\u044F!`,
      3,
    );
    const twelveYearsBubble = createThoughtSign(
      stage,
      `\u0414\u0432\u0435\u043D\u0430\u0434\u0446\u0430\u0442\u044C \u043B\u0435\u0442
\u0436\u0434\u0430\u043B!`,
      2.6,
    );
    const nextSandboxBubble = createThoughtSign(
      stage,
      `\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0430\u044F \u2014
\u043F\u0435\u0441\u043E\u0447\u043D\u0438\u0446\u0430!`,
      2.5,
    );
    const kneeGrip = {
      handPoint: [-0.27, 1.17, 0.36],
      fingerDirection: [0.25, -0.35, 1],
      palmNormal: [0.1, -1, -0.3],
      elbowDirection: [-1, 0.1, -0.4],
    };
    const makeShovelPose = (lift: number) => {
      const shaftDirection = [0.17, 0.8, -0.57];
      const gripPoint = [-0.14, 0.94 + 0.13 * lift, 0.4 + 0.05 * lift];
      return {
        rightGrip: handPoses.grip(0, gripPoint, shaftDirection, [0.95, 0, 0.3], [-1, -0.3, -0.2]),
        leftGrip: handPoses.grip(
          1,
          gripPoint.map((coordinate, i) => coordinate + shaftDirection[i] * 0.36),
          shaftDirection,
          [-0.9, -0.1, -0.3],
          [1, 0.1, -0.2],
        ),
      };
    };
    const ridePose = {
      ...namedPoses.sit,
      free: 1,
      leftLeg: [112, 20],
      rightLeg: [112, 20],
      leftKnee: 124,
      rightKnee: 124,
      torso: [10, 0, 0],
      ...bothHands(kneeGrip),
    };
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 34;
        const rideTime = clock < 9.4 ? 0 : clock < 27.6 ? clock - 9.4 : 18.2;
        const trainTravel =
          clock < 9.4
            ? 0
            : clock < 11
              ? ((clock - 9.4) * (clock - 9.4)) / 3.2
              : clock < 26
                ? 0.8 + (clock - 11)
                : clock < 28.6
                  ? 15.8 + (clock - 26) - ((clock - 26) * (clock - 26)) / 5.2
                  : 17.1;
        const fullDistance = loopLength * 3;
        const traveled = (trainTravel / 17.1) * fullDistance;
        const carPoint = (carIndex: number) => pointOnTrack(loopHalfLength + 1.5 - carIndex * 1.04 + traveled);
        trainCars.forEach((carBone, i) => {
          const point = carPoint(i);
          placeBone(carBone, point[0], 0.17 + 0.008 * Math.sin(clock * 30 + i) * (clock > 9.6 && clock < 28 ? 1 : 0), point[1], point[2]);
        });
        const seatRider = (rider: PosedPerson, carIndex: number, pose: Pose) => {
          const point = carPoint(carIndex);
          rider.at(point[0], point[1], point[2], 0.17 + 0.49 - 0.45).pose(pose);
        };
        const isRiding = clock > 8.6 && clock < 29.4;
        const wavingPose = {
          ...ridePose,
          rightGrip: makeWaveGrip(Math.sin(clock * 9)),
        };
        const movePassenger = (passenger: PosedPerson, carIndex: number, queueX: number, order: number) => {
          if (isRiding || (clock > 8.2 - 0.3 * order && clock <= 8.6)) {
            seatRider(passenger, carIndex, order == 2 ? ridePose : clock > 12 && clock % 5 < 2.4 ? wavingPose : ridePose);
          } else if (clock < 9) {
            walkRoute(
              passenger,
              clock,
              [
                [0, queueX, 1.5, 90],
                [5.4 + order * 0.5, queueX, 1.5, 90],
                [7.9 - 0.3 * order, carPoint(carIndex)[0] - 0, 1.72, 180],
              ],
              relaxPose,
            );
          } else {
            walkRoute(
              passenger,
              clock,
              [
                [29.4, carPoint(carIndex)[0], 1.72],
                [33.2, queueX, 1.5, 90],
                [34, queueX, 1.5, 90],
              ],
              {
                ...relaxPose,
              },
            );
          }
        };
        movePassenger(officialPassenger, 1, -3.3, 0);
        movePassenger(grannyPassenger, 2, -4.1, 1);
        movePassenger(beardedPassenger, 3, -4.9, 2);
        const leftHand = officialPassenger.hand('L');
        if (isRiding) {
          hideBone(briefcase);
        } else {
          placeBone(briefcase, leftHand.x, leftHand.y, leftHand.z, officialPassenger.a);
        }
        const ribbonCut = smoothStepPose(clock, 3.9, 4.8);
        const ribbonX = 2.6;
        ribbonHalves.forEach((half, i) =>
          clock < 6 ? placeBone(half, i ? ribbonX + 0 + 1.1 : ribbonX - 1.1, 1, 1.02, 0, 0, (i ? 1 : -1) * 82 * ribbonCut) : hideBone(half),
        );
        const digStroke = Math.pow(Math.abs(Math.sin(clock * 2.6)), 2);
        builderKid.at(-1.75, 1.95, lerp(-20, 60, getShowWindow(clock, 2.4, 7))).pose(
          clock < 2.4 || clock > 9
            ? {
                ...relaxPose,
                torso: [26, 0, 0],
                ...makeShovelPose(digStroke),
                leftKnee: 14,
                rightKnee: 14,
              }
            : {
                ...relaxPose,
                rightArm: [lerp(4, 160, getShowWindow(clock, 2.8, 8.4)), 14, 0],
                rightElbow: 14 + 16 * Math.sin(clock * 9),
                head: [-10, 0, 0],
              },
        );
        const rightHand = builderKid.hand('R');
        if (clock < 2.4 || clock > 9) {
          attachToHand(shovel, builderKid, 0);
        } else {
          placeBone(shovel, rightHand.x, rightHand.y, rightHand.z, builderKid.a, 180);
        }
        sandClumps.forEach((clump, i) =>
          throwBone(
            clump,
            [rightHand.x + 0.1, 0.4, rightHand.z + 0.2],
            [1.1 + 0.2 * (i % 3), 2.2 + 0.3 * (i % 4), 0.5 - 0.3 * (i % 3)],
            ((clock * 0.83 + i * 0.02) % 1.2) - 0.45,
            1,
          ),
        );
        if (clock > 2.4 && clock < 9) {
          sandClumps.forEach(hideBone);
        }
        const isFlagWaving = (clock > 8.6 && clock < 11) || (clock > 16 && clock % 6 < 2);
        flagGirl.pose({
          ...relaxPose,
          ...(isFlagWaving
            ? {
                rightArm: [160, 14, 0],
                rightElbow: 16 * Math.sin(clock * 10) + 18,
              }
            : {
                rightGrip: handPoses.grip(0, [-0.26, 1.18, 0.3], [0, 1, 0.1], [1, 0, 0.1]),
              }),
          leftGrip: mirrorGrip(handPoses.handOnHip),
          head: [-10, 0, 0],
        });
        const rightHand2 = flagGirl.hand('R');
        placeBone(greenFlag, rightHand2.x, rightHand2.y, rightHand2.z, flagGirl.a, isFlagWaving ? 0 : 30, 8 * Math.sin(clock * 8));
        diggerKid.at(3.55, -2.1, -120).pose({
          ...namedPoses.squat,
          rightArm: [50 + 26 * Math.sin(clock * 5), 0, 0],
          rightElbow: 30,
          leftArm: [50 - 26 * Math.sin(clock * 5), 0, 0],
          leftElbow: 30,
        });
        onlookers.forEach((onlooker, i) =>
          onlooker.pose({
            ...relaxPose,
            ...(i == 1 ? carryHands : namedPoses.phone),
            head: [i == 1 ? 0 : 16, clock > 9.4 && clock < 28 ? -40 + 30 * Math.sin(clock * 1.7 + i * 0.4) : -20, 0],
          }),
        );
        openingBubble.show(-2.7, 1.45, 2, getShowWindow(clock, 2.8, 5.4));
        doorsClosingBubble.show(2.1, 1.55, 2.1, getShowWindow(clock, 7.2, 9.8));
        const secondCarPoint = carPoint(1);
        const lastCarPoint = carPoint(3);
        if (secondCarPoint[1] > 0) {
          twelveYearsBubble.show(secondCarPoint[0], 1.7, secondCarPoint[1] + 0.2, getShowWindow(clock, 12.6, 17.4));
        }
        if (secondCarPoint[1] <= 0) {
          twelveYearsBubble.show(0, 0, 0, 0);
        }
        nextSandboxBubble.show(2.1, 1.55, 2.1, getShowWindow(clock, 21, 25));
      },
    };
  },
};

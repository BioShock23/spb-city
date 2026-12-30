// @ts-nocheck
import { DEGREE, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { addWheel, clampNonNegative, createStretchRod } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const evakScene: Scene = {
  id: 'evak',
  title: 'Эвакуатор увозит эвакуатор',
  words: ['эвакуатор', 'парковка', 'штраф', 'кран', 'варшавский вокзал', 'матрёшка'],
  x: -352,
  y: -3592,
  yaw: 180,
  cameraView: [-0.3, 11.6, -0.1, 0, 4],
  size: 28,
  clear: 11,
  near: 55,
  r: 34,
  note: 'Встал под знак — уехал. Правила для всех, даже для тех, кто приехал увозить.',
  build(stage) {
    const addTowTruck = (bone: Bone, color: string) =>
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const paint = linearColor(color, 0.1);
          const chassisDark = linearColor('#24272c');
          const glass = [0.02, 0.03, 0.04, 0.3];
          painter.box(0, 0.5, 0, 7.6, 0.22, 1.1, chassisDark);
          painter.box(-2.75, 0.5, 0, 1.9, 1.1, 2.1, paint);
          painter.box(-2.7, 1.6, 0, 1.75, 0.85, 2, glass, 0.82, 0.9);
          painter.box(-2.62, 2.45, 0, 1.4, 0.07, 1.8, paint);
          painter.box(-3.72, 0.45, 0, 0.12, 0.4, 2.1, linearColor('#e8e8e2', 0.1));
          for (const side of [-1, 1]) {
            painter.box(-3.8, 0.78, side * 0.8, 0.03, 0.2, 0.32, [1, 0.95, 0.8, 0.8]);
            painter.box(3.83, 0.8, side * 0.95, 0.03, 0.16, 0.2, [0.9, 0.05, 0.03, 0.8]);
            for (const x of [-2.5, 2.1]) {
              addWheel(painter, x, 0.45, side * 0.92, 0.45, 0.3);
            }
            for (let i = 0; i < 9; i++) {
              painter.box(-1.35 + i * 0.6, 0.78, side * 1.13, 0.6, 0.18, 0.02, linearColor(i % 2 ? '#f4f4f0' : '#d8231a'));
            }
          }
          painter.box(1.15, 0.78, 0, 5.3, 0.14, 2.24, linearColor('#8d9298', 0.1));
          painter.box(-2.62, 2.52, 0, 0.34, 0.16, 1.3, [1, 0.5, 0.05, 0.85]);
          painter.cylinder(
            -1.45,
            0.9,
            -0.8,
            [
              [0.16, 0],
              [0.13, 1.7],
            ],
            paint,
            8,
          );
        },
      );
    const yellowTruck = stage.bone({
      x: -0.2,
      z: -2.2,
    });
    const orangeTruck = stage.bone();
    const cargoScale = 0.6;
    addTowTruck(yellowTruck, '#f2b705');
    stage.mesh(
      {
        x: 0,
      },
      (unusedPainter) => 0,
    );
    addTowTruck(orangeTruck, '#e8502a');
    const blueTruck = stage.bone();
    const pinkCar = stage.bone();
    addTowTruck(blueTruck, '#2f6fc0');
    stage.mesh(
      {
        bone: pinkCar,
      },
      (painter) => {
        const pink = linearColor('#e0467a', 0.1);
        painter.box(0, 0.3, 0, 4, 0.55, 1.7, pink);
        painter.box(0.1, 0.85, 0, 2.2, 0.55, 1.5, [0.02, 0.03, 0.04, 0.3], 0.75, 0.8);
        for (const x of [-1.2, 1.2]) {
          for (const side of [-1, 1]) {
            addWheel(painter, x, 0.32, side * 0.75, 0.32);
          }
        }
      },
    );
    stage.solid(-3, -2.2, 1.3).solid(-1, -2.2, 1.3).solid(1.3, -2.2, 1.3).solid(3, -2.2, 1.2);
    stage.mesh(
      {
        x: 4.9,
        z: -0.6,
      },
      (painter) =>
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.045, 0],
            [0.045, 3.2],
          ],
          linearColor('#9aa0a6', 0.1),
          8,
        ),
    );
    const noParkingTexture = stage.paintTexture(200, 200, (ctx, canvasSize) => {
      ctx.fillStyle = '#d8231a';
      ctx.beginPath();
      ctx.arc(100, 100, 98, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#1f5fb5';
      ctx.beginPath();
      ctx.arc(100, 100, 78, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#d8231a';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(45, 45);
      ctx.lineTo(155, 155);
      ctx.moveTo(155, 45);
      ctx.lineTo(45, 155);
      ctx.stroke();
    });
    stage.panel(
      {
        x: 4.9,
        y: 2.3,
        z: -0.54,
      },
      1,
      1,
      noParkingTexture,
    );
    const craneColumn = createStretchRod(stage, 0.11, linearColor('#f2b705', 0.1), 8);
    const craneArm = createStretchRod(stage, 0.08, linearColor('#c9ced3', 0.1), 8);
    const craneCable = createStretchRod(stage, 0.025, linearColor('#17181a'), 5);
    const slings = [0, 1, 2, 3].map(() => createStretchRod(stage, 0.02, linearColor('#e0a81e'), 4));
    const hookBone = stage.bone();
    stage.mesh(
      {
        bone: hookBone,
      },
      (painter) => {
        painter.box(0, -0.1, 0, 0.2, 0.26, 0.14, linearColor('#d8231a'));
      },
    );
    const craneOperator = stage.man({
      x: -4.7,
      z: 0.2,
      a: 70,
      top: '#2b3a5a',
      vest: '#c8d400',
      stripe: '#f4f4e8',
      pants: '#22252b',
      hat: 'cap',
      hatc: '#22252b',
      fat: 0.5,
    });
    const carOwner = stage.man({
      x: 4,
      z: 2,
      a: -90,
      top: '#e8502a',
      pants: '#33415c',
      hair: '#3a2414',
    });
    stage.mesh(
      {
        bone: {
          boneIndex: craneOperator.firstBone + 1,
        },
      },
      (painter) => {
        painter.box(0, 1.09, 0.335, 0.27, 0.09, 0.16, linearColor('#17181a'));
        for (const x of [-0.06, 0.06]) {
          painter.cylinder(
            x,
            1.18,
            0.33,
            [
              [0.012, 0],
              [0.012, 0.05],
              [0.02, 0.06],
              [0, 0.07],
            ],
            linearColor('#d8231a'),
            6,
          );
        }
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.13, 1.15, 0.32],
              [side * 0.12, 1.3, 0.225],
              [side * 0.095, 1.44, 0.13],
              [side * 0.07, 1.52, 0.02],
            ],
            0.011,
            linearColor('#22252a'),
            4,
          );
        }
      },
    );
    const amTowTruckBubble = createThoughtSign(stage, 'Я сам эвакуатор!', 2.8);
    const signForAllBubble = createThoughtSign(stage, 'Знак для всех', 2.4);
    const whoseBelowBubble = createThoughtSign(stage, 'А чей снизу?', 2.2);
    const fineTakeItBubble = createThoughtSign(stage, 'Ладно, забирай', 2.5);
    return {
      tick(time: number) {
        time = loopTime(time, 30);
        const clock = clampNonNegative(time);
        const lift = smoothStepPose(clock, 2, 5.4);
        const carryOver = smoothStepPose(clock, 5, 8.4);
        const lower = smoothStepPose(clock, 8.6, 10.6);
        const liftBack = smoothStepPose(clock, 18.2, 20);
        const carryBack = smoothStepPose(clock, 20, 23.2);
        const lowerBack = smoothStepPose(clock, 23.4, 26.6);
        const anchorX = 0.95;
        const groundY = 0;
        const stackedY = 0.92;
        const raisedY = 2.15;
        const loadY =
          clock < 8.6
            ? lerp(groundY, raisedY, lift)
            : clock < 18.2
              ? lerp(raisedY, stackedY, lower)
              : clock < 23.4
                ? lerp(stackedY, raisedY, liftBack)
                : lerp(raisedY, groundY, lowerBack);
        const loadZ = clock < 18.2 ? lerp(1.15, -2.2, carryOver) : lerp(-2.2, 1.15, carryBack);
        const hanging = clampUnit(Math.min(lift, 1 - lower) + Math.min(liftBack, 1 - lowerBack));
        const dampedSwing = (elapsed: number, amplitude: number, unused: number) =>
          elapsed < 0 ? 0 : amplitude * Math.exp(-elapsed * 0.55) * Math.sin(elapsed * 2.7);
        const swingPitch =
          hanging *
          (dampedSwing(clock - 5, -7, 3) +
            dampedSwing(clock - 7.6, 8, 3) +
            dampedSwing(clock - 20, 7, 3) +
            dampedSwing(clock - 22.4, -8, 3));
        const swingRoll = hanging * 2.5 * Math.sin(clock * 1.7);
        const boomTipPoint = [anchorX, 5.35, loadZ];
        const swungZ = loadZ - Math.sin(swingPitch * DEGREE) * 2.2;
        orangeTruck.set({
          x: anchorX,
          y: loadY,
          z: swungZ,
          scale: cargoScale,
          pitch: -swingPitch,
          roll: swingRoll,
        });
        const cosRoll = Math.cos(swingRoll * DEGREE);
        const sinRoll = Math.sin(swingRoll * DEGREE);
        const cosPitch = Math.cos(swingPitch * DEGREE);
        const sinPitch = -Math.sin(swingPitch * DEGREE);
        const loadToScene = (x: number, y: number, z = 0) => {
          const rolledX = x * cosRoll - y * sinRoll;
          const rolledY = x * sinRoll + y * cosRoll;
          return [anchorX + rolledX, loadY + rolledY * cosPitch - z * sinPitch, swungZ + rolledY * sinPitch + z * cosPitch];
        };
        let point = loadToScene(1.02 * cargoScale, 0.92 * cargoScale);
        const smallScale = cargoScale * 0.58;
        blueTruck.set({
          x: point[0],
          y: point[1],
          z: point[2],
          scale: smallScale,
          pitch: -swingPitch,
          roll: swingRoll,
        });
        point = loadToScene(1.02 * cargoScale + 1.02 * smallScale, 0.92 * cargoScale + 0.92 * smallScale);
        pinkCar.set({
          x: point[0],
          y: point[1],
          z: point[2],
          scale: smallScale * 0.62,
          pitch: -swingPitch,
          roll: swingRoll,
        });
        const isHooked = (clock > 1.2 && clock < 11.4) || (clock > 17.2 && clock < 27.6);
        const columnBase = [-1.65, 2.6, -3];
        const parkedTip = [1.8, 3.3, -2.9];
        const reachOut =
          smoothStepPose(clock, 0.2, 1.6) * (1 - smoothStepPose(clock, 11.4, 12.6)) +
          smoothStepPose(clock, 16.4, 17.6) * (1 - smoothStepPose(clock, 27.6, 29));
        const boomEnd = [
          lerp(parkedTip[0], boomTipPoint[0], reachOut),
          lerp(parkedTip[1], boomTipPoint[1], reachOut),
          lerp(parkedTip[2], boomTipPoint[2], reachOut),
        ];
        const elbow = [lerp(columnBase[0], boomEnd[0], 0.55), lerp(columnBase[1], boomEnd[1], 0.55), lerp(columnBase[2], boomEnd[2], 0.55)];
        craneColumn(columnBase, elbow);
        craneArm(elbow, boomEnd);
        const hookPoint = isHooked ? [anchorX, loadY + 2.65, swungZ * 0.6 + loadZ * 0.4] : [boomEnd[0], boomEnd[1] - 0.6, boomEnd[2]];
        craneCable(boomEnd, hookPoint);
        hookBone.set({
          x: hookPoint[0],
          y: hookPoint[1],
          z: hookPoint[2],
        });
        [
          [-3.4, 0.62],
          [-3.4, -0.62],
          [3.6, 0.62],
          [3.6, -0.62],
        ].forEach(([x, z], i) => (isHooked ? slings[i](hookPoint, loadToScene(x * cargoScale, 0.62 * cargoScale, z)) : slings[i]()));
        {
          const remoteGrip = {
            handPoint: [-0.155, 1.15, 0.325],
            fingerDirection: [0.22, -0.05, 1],
            palmNormal: [1, -0.25, -0.2],
            elbowDirection: [-0.7, -1, -0.4],
          };
          craneOperator.pose(
            composePose(
              {
                ...namedPoses.relax,
                head: [isHooked ? -14 : 4, -10, 0],
              },
              isHooked
                ? {
                    ...remoteGrip,
                    handPoint: [remoteGrip.handPoint[0] + 0.02 * Math.sin(clock * 3), 1.16, 0.325],
                  }
                : 0,
              handPoses.toLeftHand(remoteGrip),
            ),
          );
        }
        const unusedRoute = [
          [4.2, 2.9],
          [2.6, 3.1],
          [-0.6, 3.1],
          [-2.9, 1.9],
        ];
        const unusedZero = ((clock < 12) as boolean, 0);
        let ownerX = 4.2;
        let ownerZ = 2.6;
        let ownerHeading = -110;
        let ownerPose;
        if (clock < 2.6) {
          ownerX = lerp(4.2, -0.3, smoothStepPose(clock, 0.9, 2.6));
          ownerZ = lerp(2.6, 2.9, smoothStepPose(clock, 0.9, 2.6));
          ownerHeading = -90;
          ownerPose = clock < 0.9 ? namedPoses.pockets : makeWalkPose(ownerX / 1.5, 1.1);
        } else if (clock < 11) {
          const circleAngle = (clock - 2.6) * 1.1;
          ownerX = -2 + 1.7 * Math.cos(circleAngle);
          ownerZ = 2.9;
          ownerHeading = -Math.sin(circleAngle) > 0 ? 90 : -90;
          ownerPose = {
            ...makeWalkPose(circleAngle * 2.1, 1.1),
            leftArm: [160 + 16 * Math.sin(clock * 9), 20, 0],
            rightArm: [160 - 16 * Math.sin(clock * 9), 20, 0],
            leftElbow: 20,
            rightElbow: 20,
            head: [-10, 0, 0],
          };
        } else if (clock < 27) {
          const t = smoothStepPose(clock, 11, 13);
          const circleEndX = -2 + 1.7 * Math.cos(8.4 * 1.1);
          ownerX = lerp(circleEndX, -3.1, t);
          ownerZ = lerp(2.9, 0.9, t);
          ownerHeading = t < 1 ? -110 : -120;
          ownerPose =
            t < 1
              ? makeWalkPose(clock * 1.6, 1.1)
              : clock < 17.4
                ? composePose(
                    {
                      ...namedPoses.relax,
                      torso: [6, 0, 0],
                    },
                    handPoses.shiftGrip(handPoses.shrugHand, 0, 0.04 * Math.sin(clock * 5), 0),
                    handPoses.shiftGrip(handPoses.toLeftHand(handPoses.shrugHand), 0, -0.04 * Math.sin(clock * 5), 0),
                  )
                : {
                    ...namedPoses.relax,
                    head: [-16, 40, 0],
                  };
        } else {
          const t = smoothStepPose(clock, 27, 30);
          ownerX = lerp(-3.1, 4.2, t);
          ownerZ = lerp(0.9, 2.6, Math.sin((t * Math.PI) / 2));
          ownerHeading = 80;
          ownerPose = makeWalkPose(ownerX / 1.5, 1);
        }
        carOwner.at(ownerX, ownerZ, ownerHeading).pose(ownerPose);
        amTowTruckBubble.show(ownerX, 2.05, ownerZ, rampUpDown(clock, 3.4, 3.7, 7, 7.4));
        signForAllBubble.show(-4.6, 2.05, 0.3, rampUpDown(clock, 8, 8.3, 10.8, 11.2));
        whoseBelowBubble.show(-4.6, 2.05, 0.3, rampUpDown(clock, 13, 13.3, 15.2, 15.5));
        fineTakeItBubble.show(-4.6, 2.05, 0.3, rampUpDown(clock, 16, 16.3, 18.8, 19.2));
      },
    };
  },
};

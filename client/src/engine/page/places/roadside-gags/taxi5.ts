import { TAU, addWheel, clampNonNegative } from './kit.ts';
import { DEGREE, HIDDEN_PLACE, createThoughtSign, ellipseRing, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

export const taxi5Scene: Scene = {
  id: 'taxi5',
  title: 'Навигатор уверен: это Пулково',
  words: ['навигатор', 'такси', 'пулково', 'gps', 'глушат', 'конюшенная', 'аэропорт'],
  x: 627,
  y: 276,
  yaw: 205,
  cameraView: [0, 14.2, 0, 0, 1],
  size: 34,
  clear: 13,
  near: 60,
  r: 36,
  note: 'Навигатор в центре давно живёт своей жизнью. По его данным, вы уже прошли регистрацию.',
  build(stage) {
    stage.mesh({}, (painter) => {
      for (const radius of [5.75, 7.3]) {
        const innerRing = [];
        const outerRing = [];
        for (let i = 0; i <= 60; i++) {
          const angle = (i / 60) * TAU;
          innerRing.push([Math.cos(angle) * (radius - 0.11), 0.018, Math.sin(angle) * (radius - 0.11)]);
          outerRing.push([Math.cos(angle) * (radius + 0.11), 0.018, Math.sin(angle) * (radius + 0.11)]);
        }
        for (let i = 0; i < 60; i++) {
          painter.loft(
            [
              [innerRing[i], outerRing[i], outerRing[i], innerRing[i]],
              [innerRing[i + 1], outerRing[i + 1], outerRing[i + 1], innerRing[i + 1]],
            ],
            linearColor('#141416'),
          );
        }
      }
    });
    const distantTaxiBones = [0, 1, 2, 3, 4].map(() => {
      const bone = stage.bone();
      stage.put('carsLo', {
        bone,
        variant: 0,
        tint: '#e0a400',
      });
      return bone;
    });
    const detailedTaxiBones = [0].map(() => {
      const bone = stage.bone();
      stage.put('cars', {
        bone,
        variant: 0,
        tint: '#e0a400',
      });
      return bone;
    });
    const taxiTrims = [0, 1, 2, 3, 4].map((i) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.box(0, 1.49, -0.35, 0.62, 0.2, 0.22, [1, 0.75, 0.05, 0.8]);
          for (let i = 0; i < 5; i++) {
            painter.box(-0.24 + i * 0.12, 1.49 + 0.03 + (i % 2) * 0.07, -0.235, 0.12, 0.07, 0.01, linearColor('#15161a'));
          }
          for (const side of [-1, 1]) {
            for (let i = 0; i < 12; i++) {
              painter.box(side * 0.915, 0.74 + (i % 2) * 0.09, -1.1 + i * 0.18, 0.012, 0.09, 0.18, linearColor('#15161a'));
            }
          }
        },
      );
      return bone;
    });
    const mapPinBone = stage.bone();
    stage.mesh(
      {
        bone: mapPinBone,
      },
      (painter) => {
        const pinRed = linearColor('#e8231a', 0.1);
        painter.loft(
          [
            [0, 0.02],
            [0.55, 0.32],
            [1.1, 0.68],
            [1.6, 0.92],
            [2.05, 0.96],
            [2.5, 0.8],
            [2.85, 0.42],
            [2.95, 0.05],
          ].map(([pinY, pinRadius]) => ellipseRing(pinY, 0, 0, pinRadius, pinRadius * 0.5, 16)),
          pinRed,
          1,
        );
      },
    );
    const airplaneTexture = stage.paintTexture(230, 230, (ctx, canvasSize: number) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(canvasSize / 2, canvasSize / 2, canvasSize * 0.48, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#e8231a';
      ctx.translate(canvasSize / 2, canvasSize / 2);
      ctx.rotate(0.7);
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 88, 0, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(88, 24);
      ctx.lineTo(88, 40);
      ctx.lineTo(0, 12);
      ctx.lineTo(-88, 40);
      ctx.lineTo(-88, 24);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.lineTo(34, 80);
      ctx.lineTo(-34, 80);
      ctx.fill();
    });
    for (const side of [1, -1]) {
      stage.panel(
        {
          bone: mapPinBone,
          y: 1.32,
          z: side * 0.51,
          a: side < 0 ? 180 : 0,
          glow: 0.7,
        },
        1.25,
        1.25,
        airplaneTexture,
      );
    }
    const pinShadow = stage.bone();
    stage.mesh(
      {
        bone: pinShadow,
      },
      (painter) =>
        painter.cylinder(
          0,
          0.03,
          0,
          [
            [0.8, 0],
            [0, 0.004],
          ],
          [0.5, 0.02, 0.02, 0],
          18,
        ),
    );
    const islandHeight = 0.8;
    stage.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0,
        0.35,
        [
          [2.15, 0],
          [2.1, islandHeight - 0.02],
          [2, islandHeight],
          [0, islandHeight + 0.002],
        ],
        linearColor('#b9b4a8'),
        26,
      );
      for (let i = 0; i < 26; i += 2) {
        const angle = (i / 26) * TAU;
        const nextAngle = angle + TAU / 26;
        const curbPoint = (angle: number, y: number, radius: number) => [Math.cos(angle) * radius, y, 0.35 + Math.sin(angle) * radius];
        painter.loft(
          [
            [curbPoint(angle, 0.12, 2.16), curbPoint(nextAngle, 0.12, 2.16), curbPoint(nextAngle, 0.12, 2.1), curbPoint(angle, 0.12, 2.1)],
            [
              curbPoint(angle, islandHeight - 0.1, 2.14),
              curbPoint(nextAngle, islandHeight - 0.1, 2.14),
              curbPoint(nextAngle, islandHeight - 0.1, 2.08),
              curbPoint(angle, islandHeight - 0.1, 2.08),
            ],
          ],
          linearColor('#d8231a'),
        );
      }
    });
    stage.solid(0, 0.35, 2.2);
    const passenger = stage.man({
      x: -0.75,
      z: 0.7,
      a: 0,
      top: '#2f7f86',
      pants: '#3a3d46',
      hat: 'cap',
      hatc: '#e8e2d2',
      beard: 1,
      fat: 0.4,
      phone: 1,
    });
    const passengerWoman = stage.man({
      x: 0.75,
      z: 0.6,
      a: 10,
      isFemale: 1,
      top: '#e0467a',
      pants: '#22252b',
      long: 1,
      hair: '#6a3a1c',
    });
    for (const [x, z, suitcaseColor] of [
      [-1.5, 0.9, '#f2b705'],
      [1.45, 0.9, '#2f5bb7'],
      [0, -0.1, '#7a2f8a'],
    ] as [number, number, string][]) {
      stage.mesh(
        {
          x,
          y: islandHeight,
          z,
          a: x * 14,
        },
        (painter) => {
          painter.box(0, 0.08, 0, 0.5, 0.74, 0.28, linearColor(suitcaseColor, 0.1));
          for (const stripeY of [0.25, 0.45, 0.65]) {
            painter.box(0, stripeY, 0.145, 0.5, 0.025, 0.01, linearColor('#17181a'));
          }
          for (const handleX of [-0.16, 0.16]) {
            painter.box(handleX, 0.82, -0.08, 0.02, 0.25, 0.02, linearColor('#9aa0a6', 0.1));
          }
          painter.box(0, 1.06, -0.08, 0.34, 0.03, 0.03, linearColor('#17181a'));
          for (const wheelX of [-0.2, 0.2]) {
            addWheel(painter, wheelX, 0.05, 0, 0.05, 0.05);
          }
        },
      );
    }
    const arrivedPulkovoBubble = createThoughtSign(
      stage,
      `\u0412\u044B \u043F\u0440\u0438\u0431\u044B\u043B\u0438.
\u041F\u0443\u043B\u043A\u043E\u0432\u043E`,
      2.7,
    );
    const wherePlaneBubble = createThoughtSign(stage, 'А самолёт где?', 2.5);
    const turnAroundBubble = createThoughtSign(stage, 'Развернитесь!', 2.6);
    const seventhLoopBubble = createThoughtSign(
      stage,
      `\u0421\u0435\u0434\u044C\u043C\u043E\u0439 \u043A\u0440\u0443\u0433,
\u0430 \u0441\u0447\u0451\u0442\u0447\u0438\u043A \u0438\u0434\u0451\u0442`,
      3,
    );
    return {
      tick(time: number) {
        time = loopTime(time, 26);
        const clock = clampNonNegative(time);
        const orbitRadius = 6.5;
        const unusedEase = (t: number) => (t < 11 ? t - 1.2 * (1 - Math.exp(-t / 1.2)) + 0 * t : 0);
        const driveDirection =
          clock < 13
            ? smoothStepPose(clock, 0, 1.4) * (1 - smoothStepPose(clock, 10, 11.4))
            : -smoothStepPose(clock, 13, 14.4) * (1 - smoothStepPose(clock, 23, 24.4));
        const rampDistance = (riseStart: number, riseEnd: number, fallStart: number, fallEnd: number, time: number) => {
          const easedRamp = (start: number, end: number, time: number) => {
            const share = clampUnit((time - start) / (end - start));
            return (end - start) * (share * share * share - (share * share * share * share) / 2) + Math.max(0, time - end);
          };
          return easedRamp(riseStart, riseEnd, time) - easedRamp(fallStart, fallEnd, time);
        };
        const orbitAngle =
          0.9 * (rampDistance(0, 1.4, 10, 11.4, Math.min(clock, 13)) - (clock > 13 ? rampDistance(13, 14.4, 23, 24.4, clock) : 0));
        const turnedAround = smoothStepPose(clock, 11.4, 13) - smoothStepPose(clock, 24.4, 26);
        taxiTrims.forEach((trim, i) => {
          const delay = i * 0.13 * (turnedAround > 0 && turnedAround < 1 ? 1 : 0);
          const uTurn = clampUnit(smoothStepPose(clock, 11.4 + delay, 12.8 + delay) - smoothStepPose(clock, 24.4 + delay, 25.8 + delay));
          const angle = orbitAngle + (i / 5) * TAU;
          const swing = Math.sin(uTurn * Math.PI);
          trim.set({
            x: Math.cos(angle) * (orbitRadius + swing * 0.3),
            y: 0,
            z: Math.sin(angle) * orbitRadius,
            a: -(Math.atan2(-Math.sin(angle), Math.cos(angle)) / DEGREE - 0) - uTurn * 180,
            roll: driveDirection * -3.2 * (driveDirection < 0 ? -1 : 1) * (uTurn > 0.5 ? -1 : 1),
            pitch: -2.2 * (rampUpDown(clock, 10, 10.8, 11.2, 11.7) + rampUpDown(clock, 23, 23.8, 24.2, 24.7)),
          });
        });
        const [playerX, playerZ] = stage.at(stage.player.x, stage.player.y);
        const nearestOrder = [0, 1, 2, 3, 4]
          .map((i) => {
            const angle = orbitAngle + (i / 5) * TAU;
            return [vectorLength(Math.cos(angle) * orbitRadius - playerX, Math.sin(angle) * orbitRadius - playerZ), i];
          })
          .sort((a, b) => a[0] - b[0])
          .map((pair) => pair[1]);
        distantTaxiBones.forEach((bone, i) =>
          bone.set(
            nearestOrder.indexOf(i) < 1
              ? HIDDEN_PLACE
              : taxiTrims[i].boneIndex === undefined
                ? HIDDEN_PLACE
                : stage.mats[taxiTrims[i].boneIndex].clone(),
          ),
        );
        detailedTaxiBones.forEach((bone, i) => bone.set(stage.mats[taxiTrims[nearestOrder[i]].boneIndex].clone()));
        const bob = Math.abs(Math.sin(clock * 2.2)) * 0.35;
        const pinHop = rampUpDown(clock, 11.2, 11.8, 12, 12.8) * 1.2;
        mapPinBone.set({
          y: 3.15 + bob + pinHop,
          a: 32 * Math.sin(clock * 1.3) + 360 * smoothStepPose(clock, 11.2, 12.8),
          scale: 1.05,
        });
        pinShadow.set({
          y: islandHeight,
          scale: 1.1 - bob * 0.6 - pinHop * 0.3,
        });
        const orbitDegrees = (orbitAngle / DEGREE) % 360;
        passenger.pose({
          ...namedPoses.phone,
          head: [24 - 14 * Math.abs(Math.sin(clock * 0.9)), 46 * Math.sin(clock * 0.9), 0],
          torso: [4, 16 * Math.sin(clock * 0.9), 0],
        });
        passengerWoman.pose(
          clock > 4 && clock < 8.5
            ? composePose(
                {
                  ...namedPoses.relax,
                  head: [-24, 20 * Math.sin(clock * 3), 0],
                },
                handPoses.shrugHand,
                handPoses.toLeftHand(handPoses.shrugHand),
              )
            : composePose(
                {
                  ...namedPoses.relax,
                  head: [-14, 34 * Math.sin(clock * 0.7 + 1), 0],
                },
                handPoses.shadeEyes,
              ),
        );
        passenger.y = passengerWoman.y = islandHeight;
        const taxiRoofPoint = (taxiIndex: number): Vec3 => {
          const angle = orbitAngle + (taxiIndex / 5) * TAU;
          return [Math.cos(angle) * orbitRadius, 1.85, Math.sin(angle) * orbitRadius + 0.3];
        };
        arrivedPulkovoBubble.show(...taxiRoofPoint(1), 1.4 * rampUpDown(clock, 1.2, 1.5, 4.2, 4.6));
        wherePlaneBubble.show(0.9, 2.85, 0.9, 1.35 * rampUpDown(clock, 4.8, 5.1, 8, 8.4));
        turnAroundBubble.show(0, 6.3, 0.7, 1.3 * rampUpDown(clock, 10.4, 10.7, 13.6, 14));
        seventhLoopBubble.show(...taxiRoofPoint(3), 1.3 * rampUpDown(clock, 15.5, 15.8, 20, 20.4));
      },
    };
  },
};

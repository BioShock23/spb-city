import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, addWheel, twoHandShaftGrip } from '../roadside-gags/kit.ts';
import { aimBone, lerpPoint, manLocalToScene } from '../roadside-gags/six.ts';
import { lowReachGrip, stowMan } from '../roadside-gags.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Driver extends PosedPerson {
  /** концы ключа в руках, точки площадки */
  wrenchEnds?: [number[], number[]];
}

export const furaScene: Scene = {
  id: 'fura',
  title: 'Низкий мост: дней без фуры — ноль',
  words: ['фура', 'низкий мост', 'мост глупости', 'счётчик', 'арбузы', 'обводный', 'габарит'],
  x: 862,
  y: -3371,
  yaw: 180,
  cameraView: [-0.9, 13.4, -0.7, 0, 5],
  aimOffset: 3,
  size: 34,
  clear: 15,
  near: 70,
  r: 38,
  see: 260,
  note: 'На знаке 2,7 метра. Фура 3,9. Водитель верит в округление.',
  build(stage) {
    const bridgeStone = linearColor('#7d766b');
    const bridgeGreen = linearColor('#4d6a5c', 0.1);
    const darkSteel = linearColor('#1c1e22');
    const bodyWhite = linearColor('#eef0ec', 0.1);
    const bridgeEdgeX = 2.6;
    const truckHeight = 3.9;
    const roofPanelLength = 0.5;
    const roofPanelCount = 14;
    const curlRadius = 0.52;
    const bridgeBone = stage.bone();
    stage.mesh({}, (painter) => {
      painter.box(4.5, 0, -4.2, 4.4, 2.75, 2, bridgeStone);
      for (let y = 0.35; y < 2.7; y += 0.5) {
        painter.box(4.5, y, -3.19, 4.42, 0.05, 0.03, linearColor('#5e584f'));
      }
      for (const pillarX of [2.85, 6.15]) {
        painter.box(pillarX, 0, 2.7, 0.34, 2.75, 0.4, bridgeStone);
      }
      painter.box(-3.5, 0, 0, 20, 0.016, 3.7, linearColor('#44464b'));
      for (let x = -12; x < 6; x += 2.4) {
        painter.box(x, 0.014, 1.72, 1.2, 0.01, 0.1, linearColor('#e8e6dc'));
      }
    });
    stage.mesh(
      {
        bone: bridgeBone,
      },
      (painter) => {
        painter.box(4.5, 2.75, -0.9, 3.9, 1.15, 8.4, bridgeGreen);
        painter.box(4.5, 3.9, -0.9, 4.3, 0.16, 8.6, bridgeStone);
        for (let i = 0; i < 16; i++) {
          painter.box(bridgeEdgeX - 0.02, 2.78, -4.9 + i * 0.52, 0.06, 0.3, 0.52, linearColor(i % 2 ? '#17181a' : '#f2c81e', 0.1));
        }
        for (let i = 0; i < 8; i++) {
          painter.box(2.79 + i * 0.49, 2.75, 3.32, 0.49, 0.28, 0.05, linearColor(i % 2 ? '#17181a' : '#f2c81e', 0.1));
        }
        for (const postX of [2.6, 3.55, 5.45, 6.4]) {
          painter.box(postX, 4.06, 3.2, 0.08, 0.35, 0.08, darkSteel);
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: bridgeBone,
        x: 4.5,
        y: 3.1,
        z: 3.33,
      },
      2.5,
      0.72,
      'ВЫСОТА 2,7 м',
      {
        background: '#ffffff',
        textColor: '#c4121a',
        edge: '#c4121a',
      },
    );
    stage.mesh(
      {
        bone: bridgeBone,
      },
      (painter) => painter.box(4.5, 4.3, 3.12, 4.5, 2.05, 0.2, darkSteel),
    );
    addSignPanel(
      stage,
      {
        bone: bridgeBone,
        x: 4.5,
        y: 5.72,
        z: 3.23,
        glow: 0.9,
      },
      4.2,
      0.52,
      'ДНЕЙ БЕЗ ФУРЫ',
      {
        background: '#101114',
        textColor: '#ffffff',
        pixelsPerMeter: 110,
      },
    );
    const dayDigits = [...Array(13)].map((unused, days) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.panel(
        {
          bone,
          x: 4.5,
          y: 4.38,
          z: 3.23,
          glow: 0.9,
        },
        2.1,
        1.32,
        stage.paintTexture(118, 74, (ctx, canvasWidth: number, canvasHeight: number) => {
          ctx.fillStyle = '#101114';
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
          ctx.fillStyle = days ? '#4be06a' : '#ff3a26';
          ctx.font = '900 76px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(days as unknown as string, canvasWidth / 2, canvasHeight / 2 + 5);
        }),
      );
      return bone;
    });
    const trailerBone = stage.bone();
    const cabBone = stage.bone();
    const cabRed = linearColor('#d8432a', 0.1);
    stage.mesh(
      {
        bone: trailerBone,
      },
      (painter) => {
        painter.box(-3.5, 0.95, 0, 7, 0.22, 2.4, darkSteel);
        painter.box(-3.5, 1.17, 0, 7, 1.55, 2.4, bodyWhite);
        painter.box(-3.5, 2.71, 0, 6.9, 0.012, 2.28, darkSteel);
        painter.box(-6.96, 2.7, 0, 0.08, 1.2, 2.4, bodyWhite);
        for (const axleX of [-5.1, -6.2]) {
          for (const side of [-1, 1]) {
            addWheel(painter, axleX, 0.5, side * 0.98, 0.5, 0.36);
          }
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: trailerBone,
        x: -3.5,
        y: 1.36,
        z: 1.215,
      },
      4.6,
      1.05,
      'АРБУЗЫ',
      {
        background: '#eef0ec',
        textColor: '#1f8a3a',
        pixelsPerMeter: 80,
      },
    );
    stage.mesh(
      {
        bone: cabBone,
      },
      (painter) => {
        painter.box(1.25, 0.55, 0, 1.7, 0.95, 2.3, cabRed);
        painter.box(1.2, 1.5, 0, 1.6, 1.05, 2.2, cabRed, 0.92, 0.94);
        painter.box(1.32, 1.6, 0, 1.42, 0.72, 2.24, [0.03, 0.04, 0.06, 0.3], 0.92, 0.97);
        painter.box(-0.4, 0.55, 0, 1.8, 0.4, 1.2, darkSteel);
        painter.box(2.12, 0.45, 0, 0.12, 0.3, 2.3, bodyWhite);
        for (const side of [-1, 1]) {
          painter.box(2.12, 0.85, side * 0.85, 0.05, 0.2, 0.36, [1, 0.96, 0.85, 0.95]);
          addWheel(painter, 1.35, 0.5, side * 0.96, 0.5, 0.34);
          addWheel(painter, -0.55, 0.5, side * 0.96, 0.5, 0.36);
        }
      },
    );
    const roofPanels = [...Array(roofPanelCount)].map((unused, i) => {
      const roofBone = stage.bone();
      const sideBone = stage.bone();
      stage.mesh(
        {
          bone: roofBone,
        },
        (painter) => painter.box(0, 0, 0, roofPanelLength + 0.02, 0.06, 2.44, i % 2 ? linearColor('#d6dad8', 0.1) : bodyWhite),
      );
      stage.mesh(
        {
          bone: sideBone,
        },
        (painter) => {
          for (const side of [-1, 1]) {
            painter.box(0, 0, side * 1.17, roofPanelLength + 0.005, 1.2, 0.05, bodyWhite);
          }
        },
      );
      return [roofBone, sideBone];
    });
    const melonCount = 20;
    const melons = [...Array(melonCount)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          addSphereShape(painter, 0, 0, 0, 0.25, linearColor('#2f8a2f', 0.1), 9, 0.95);
          for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * TAU;
            addTubePath(
              painter,
              [
                [Math.cos(angle) * 0.1, 0.22, Math.sin(angle) * 0.1],
                [Math.cos(angle) * 0.257, 0, Math.sin(angle) * 0.257],
                [Math.cos(angle) * 0.1, -0.22, Math.sin(angle) * 0.1],
              ],
              0.022,
              linearColor('#123f16'),
              4,
            );
          }
        },
      );
      return bone;
    });
    const debrisPuffs = [...Array(9)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const puffColor = linearColor('#b8ae9c');
          addSphereShape(painter, 0, 0, 0, 0.42, puffColor, 8, 0.8);
          addSphereShape(painter, 0.3, 0.1, 0.1, 0.28, puffColor, 7);
        },
      );
      return bone;
    });
    const crashStar = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: crashStar,
      },
      (painter) => {
        for (let i = 0; i < 11; i++) {
          const angle = (i / 11) * TAU;
          const rayLength = i % 2 ? 1.5 : 0.95;
          addTubePath(
            painter,
            [
              [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0],
              [Math.cos(angle) * rayLength, Math.sin(angle) * rayLength, 0],
            ],
            [0.17, 0.01],
            [1, 0.82, 0.1, 0.95],
            4,
          );
        }
      },
    );
    const judges = [-8.1, -6.8, -5.5].map((x, i) => {
      stage.mesh(
        {
          x,
          z: 3.35,
        },
        (painter) => {
          painter.box(0, 0.42, 0, 0.5, 0.05, 0.46, linearColor(['#2f5bb7', '#c8302a', '#1f9a4a'][i]));
          painter.box(-0.24, 0.45, 0, 0.04, 0.5, 0.46, linearColor(['#2f5bb7', '#c8302a', '#1f9a4a'][i]));
          for (const legX of [-0.2, 0.2]) {
            for (const legZ of [-0.18, 0.18]) {
              painter.box(legX, 0, legZ, 0.035, 0.43, 0.035, linearColor('#9aa0a6', 0.1));
            }
          }
        },
      );
      const scoreBone = stage.bone();
      addSignPanel(
        stage,
        {
          bone: scoreBone,
        },
        0.8,
        0.6,
        ['10', '9,5', '10'][i],
        {
          background: '#ffffff',
          textColor: '#17181a',
          edge: '#17181a',
        },
      );
      return {
        scoreCard: scoreBone,
        man: stage.man({
          x,
          z: 3.35,
          a: 90,
          isFemale: i == 1 ? 1 : 0,
          top: ['#e8a81e', '#e0467a', '#4a7a5a'][i],
          pants: '#33415c',
          hat: i == 2 ? 'panama' : 'none',
          hair: ['#3a2414', '#c8c4bc', '#8a8f98'][i],
          glasses: i == 1 ? 1 : 0,
          fat: 0.4,
        }),
      };
    });
    const driver: Driver = stage.man({
      x: 7,
      z: 1.7,
      a: 90,
      top: '#5a7a3a',
      vest: '#33415c',
      pants: '#2b2e36',
      hat: 'cap',
      hatc: '#c8302a',
      beard: 1,
      fat: 0.7,
      rightHandPose: 1,
      solid: false,
    });
    const cleaner = stage.man({
      x: -9.5,
      z: 2.2,
      a: 90,
      top: '#ff6a13',
      pants: '#3a4a5a',
      hat: 'beanie',
      hatc: '#22252a',
      solid: false,
    });
    const wrenchBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: wrenchBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.15,
          0,
          [
            [0.02, 0],
            [0.02, 0.8],
          ],
          linearColor('#8a6a42'),
          6,
        );
        painter.box(0, 0.6, 0, 0.16, 0.2, 0.36, linearColor('#3a3d42', 0.1));
      },
    );
    const bangBubble = createThoughtSign(stage, 'БАБАХ!', 2);
    const squeezeBubble = createThoughtSign(stage, 'Проскочу!', 2);
    const navigatorBubble = createThoughtSign(
      stage,
      `\u041D\u0430\u0432\u0438\u0433\u0430\u0442\u043E\u0440
\u0440\u0430\u0437\u0440\u0435\u0448\u0438\u043B`,
      2.1,
    );
    const recordBubble = createThoughtSign(stage, 'Рекорд!', 1.8);
    const deflateBubble = createThoughtSign(stage, 'Спущу колёса', 2.3);
    const nowFitsBubble = createThoughtSign(stage, 'Теперь пройдёт!', 2.5);
    const hissBubble = createThoughtSign(stage, 'ПШ-Ш-Ш', 1.6);
    const startDelay = 1.1;
    const startX = -6.6;
    const acceleration = 3.5;
    const impactTime = startDelay + Math.sqrt((2 * (bridgeEdgeX - startX)) / acceleration);
    const impactSpeed = acceleration * (impactTime - startDelay);
    const skidDistance = 3.2;
    const deceleration = (impactSpeed * impactSpeed) / 2 / skidDistance;
    const skidDuration = impactSpeed / deceleration;
    stage
      .solid(4.5, -3.6, 2)
      .solid(2.85, 2.7, 0.4)
      .solid(6.15, 2.7, 0.4)
      .solid(() => [stage.truckX - 1, 0, 1.4])
      .solid(() => [stage.truckX - 3.5, 0, 1.4])
      .solid(() => [stage.truckX - 6, 0, 1.4])
      .solid(() => [stage.truckX + 1, 0, 1.4]);
    return {
      tick(time: number) {
        time = loopTime(time, 37.4);
        const clock = Math.max(0, time - 1.4);
        const sinceImpact = clock - impactTime;
        const skid =
          sinceImpact < 0
            ? 0
            : sinceImpact < skidDuration
              ? impactSpeed * sinceImpact - (deceleration * sinceImpact * sinceImpact) / 2
              : skidDistance;
        const backingOut = smoothStepPose(clock, 14.4, 18.6);
        const truckX =
          sinceImpact < 0
            ? startX + (clock > startDelay ? (acceleration * (clock - startDelay) ** 2) / 2 : 0)
            : lerp(bridgeEdgeX + skid, startX, backingOut);
        const deflation =
          smoothStepPose(clock, 24.6, 25) +
          smoothStepPose(clock, 25.6, 26) +
          smoothStepPose(clock, 26.6, 27) +
          smoothStepPose(clock, 27.6, 28);
        const peeled = sinceImpact < 0 ? 0 : skid * (1 - deflation / 4);
        const sag = smoothStepPose(clock, 10.6, 13) * (1 - smoothStepPose(clock, 31, 33)) * 0.16;
        stage.truckX = truckX;
        const bounceAngle =
          sinceImpact > 0
            ? sinceImpact < 0.55
              ? Math.sin((sinceImpact / 0.55) * Math.PI) * 5.4
              : Math.abs(Math.sin((sinceImpact - 0.55) * 7)) * 1.5 * Math.exp(-(sinceImpact - 0.55) * 3.2)
            : 0;
        const radians = -bounceAngle * DEGREE;
        const bodyPoint = (x: number, y: number) => [
          truckX + x * Math.cos(radians) - y * Math.sin(radians),
          y * Math.cos(radians) + x * Math.sin(radians) - sag,
        ];
        trailerBone.set({
          x: truckX,
          y: -sag,
          roll: -bounceAngle,
        });
        cabBone.set({
          x: truckX,
          y:
            -sag +
            (sinceImpact > 0
              ? 0.1 * Math.exp(-sinceImpact * 4) * Math.abs(Math.sin(sinceImpact * 18))
              : clock > startDelay && sinceImpact < 0
                ? 0.015 * Math.sin(clock * 50)
                : 0),
          roll:
            clock > startDelay && sinceImpact < 0
              ? 0.6
              : sinceImpact > 0
                ? -2.5 * Math.exp(-sinceImpact * 4) * Math.cos(sinceImpact * 14)
                : 0,
        });
        roofPanels.forEach(([roof, sideWall], i) => {
          const panelStart = (i + 0.5) * roofPanelLength;
          const peelLength = peeled - panelStart;
          if (peelLength <= 0) {
            const [roofX, roofY] = bodyPoint(-panelStart, truckHeight);
            const [sideX, sideY] = bodyPoint(-panelStart, 2.7);
            roof.set({
              x: roofX,
              y: roofY,
              roll: -bounceAngle,
            });
            sideWall.set({
              x: sideX,
              y: sideY,
              roll: -bounceAngle,
            });
          } else {
            const curlAngle = peelLength / curlRadius;
            const radius = curlRadius - 0.035 * curlAngle;
            const [baseX, baseY] = bodyPoint(-peeled - 0.05, truckHeight + curlRadius);
            roof.set({
              x: baseX + radius * Math.sin(curlAngle),
              y: baseY - radius * Math.cos(curlAngle),
              roll: curlAngle / DEGREE - bounceAngle,
            });
            sideWall.set(HIDDEN_PLACE);
          }
        });
        const bridgeShake = sinceImpact > 0 ? Math.exp(-sinceImpact * 2.6) * Math.sin(sinceImpact * 46) * 0.09 : 0;
        bridgeBone.set({
          x: bridgeShake,
          y: Math.abs(bridgeShake) * 0.4,
        });
        const days = sinceImpact < 0.35 ? 12 : clock < 28.6 ? 0 : Math.min(12, Math.floor((clock - 28.6) / 0.55));
        dayDigits.forEach((digit, i) =>
          digit.set(
            i == days
              ? {
                  x: bridgeShake,
                  y: Math.abs(bridgeShake) * 0.4,
                }
              : HIDDEN_PLACE,
          ),
        );
        crashStar.set(
          sinceImpact > 0 && sinceImpact < 0.35
            ? {
                x: bridgeEdgeX,
                y: 3.3,
                z: 1.6,
                scale: 0.5 + sinceImpact * 4,
                roll: sinceImpact * 90,
              }
            : HIDDEN_PLACE,
        );
        melons.forEach((melon, i) => {
          const share = i / melonCount;
          const randomA = (i * 0.618) % 1;
          const randomB = (i * 0.377) % 1;
          const age = sinceImpact - 0.05 - 0.25 * randomB;
          const fallFromX = bridgeEdgeX - 0.5 - 2.6 * ((i * 0.271) % 1);
          const restX = -5.6 + 7.6 * share + 0.4 * randomB;
          const restZ = 1.75 + (1 * ((i * 7) % 5)) / 4;
          const pickupTime = 19 + share * 4.6;
          if (age < 0 || clock > pickupTime + 0.75) {
            return melon.set(HIDDEN_PLACE);
          }
          const launchSpeed = 3.4 + 5 * randomA;
          const flightTime = (launchSpeed + Math.sqrt(launchSpeed * launchSpeed + 2 * 9.8 * 2.75)) / 9.8;
          const firstBounce = 0.62;
          const secondBounce = 0.34;
          const totalTime = flightTime + firstBounce + secondBounce + 1.2;
          let y;
          let z;
          let x;
          let eased;
          const t = Math.min(1, age / totalTime);
          eased = 1 - (1 - t) * (1 - t);
          x = lerp(fallFromX, restX, eased);
          z = lerp(-0.4 + randomB * 0.8, restZ, Math.min(1, eased * 1.05));
          if (age < flightTime) {
            y = 3 + launchSpeed * age - 4.9 * age * age;
          } else if (age < flightTime + firstBounce) {
            const bounceTime = age - flightTime;
            y = 0.25 + 4.9 * bounceTime * (firstBounce - bounceTime);
          } else if (age < flightTime + firstBounce + secondBounce) {
            const bounceTime = age - flightTime - firstBounce;
            y = 0.25 + 4.9 * bounceTime * (secondBounce - bounceTime);
          } else {
            y = 0.25;
          }
          if (clock > pickupTime) {
            const throwShare = (clock - pickupTime) / 0.75;
            x = lerp(restX, Math.min(-1, restX * 0.8 - 1), throwShare);
            z = lerp(restZ, 0, throwShare);
            y = lerp(0.25, 2.9, throwShare) + 4 * 1.7 * throwShare * (1 - throwShare);
          }
          melon.set({
            x,
            y,
            z,
            roll: -(x - fallFromX) * 110,
            pitch: z * 90,
          });
        });
        debrisPuffs.forEach((puff, i) => {
          const angle = (i / 9) * TAU;
          const t = (sinceImpact - 0.03 * i) / 1.7;
          puff.set(
            t > 0 && t < 1
              ? {
                  x: bridgeEdgeX + Math.cos(angle) * (0.5 + 2.6 * t),
                  y: 3 + Math.sin(angle) * 0.8 + 0.9 * t,
                  z: 1.2 + 1.1 * Math.sin(angle * 2) * t,
                  scale: (0.6 + 1.7 * t) * (1 - smoothStepPose(t, 0.35, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        judges.forEach(({ scoreCard, man: judge }, i) => {
          const raise = rampUpDown(clock, impactTime + 1 + i * 0.35, impactTime + 1.4 + i * 0.35, impactTime + 4.4, impactTime + 4.9);
          const hop = sinceImpact > 0 && sinceImpact < 1 ? Math.abs(Math.sin(sinceImpact * 7)) * 0.12 * (1 - sinceImpact) : 0;
          const sitPose = {
            ...namedPoses.sit,
            dy: -0.42 + hop,
            head: [sinceImpact < 0 ? 0 : -8, i == 1 && clock > 7 ? 18 * Math.sin(clock * 2) : 0, 0],
            torso: [sinceImpact > 0 && sinceImpact < 1.2 ? -16 : 4, 0, 0],
          };
          const cardGrip = {
            handPoint: [-0.36, 1.8, 0.2],
            fingerDirection: [0.05, 1, 0.05],
            palmNormal: [0.25, 0, 1],
            elbowDirection: [-1, -0.5, 0.1],
          };
          judge.pose(
            blendPoses(
              sinceImpact > 0 && sinceImpact < 1.2
                ? composePose(sitPose, handPoses.handOnCheek, handPoses.toLeftHand(handPoses.handOnCheek))
                : sitPose,
              composePose(
                {
                  ...sitPose,
                  torso: [0, 48, 0],
                },
                cardGrip,
                handPoses.toLeftHand(cardGrip),
              ),
              raise,
            ),
          );
          const rightHand = judge.hand('R');
          const leftHand = judge.hand('L');
          const dx = leftHand.x - rightHand.x;
          const dz = leftHand.z - rightHand.z;
          const span = vectorLength(dx, dz) || 1;
          scoreCard.set(
            raise > 0.3
              ? {
                  x: (rightHand.x + leftHand.x) / 2 - (dz / span) * 0.04,
                  y: (rightHand.y + leftHand.y) / 2 - 0.03,
                  z: (rightHand.z + leftHand.z) / 2 + (dx / span) * 0.04,
                  a: Math.atan2(dz, dx) / DEGREE,
                  scale: raise,
                }
              : HIDDEN_PLACE,
          );
        });
        const isDriverOut = clock > 6.4 && clock < 13.9;
        const stopX = bridgeEdgeX + skidDistance + 1.2;
        if (isDriverOut) {
          driver.y = 0;
          const driverX = clock < 10 ? lerp(stopX + 0.4, stopX - 2.4, smoothStepPose(clock, 6.4, 8.4)) : stopX - 2.4;
          driver.at(driverX, lerp(1.35, 2, smoothStepPose(clock, 6.4, 7)), clock < 8.3 ? -90 : clock < 10.2 ? 20 : 180);
          driver.pose(
            clock < 8.3
              ? makeWalkPose(clock * 1.6, 0.8)
              : clock < 10.2
                ? composePose(
                    {
                      ...namedPoses.belt,
                      head: [6, 10 * Math.sin(clock * 5), 6],
                    },
                    0,
                    handPoses.toLeftHand(handPoses.shrugHand),
                  )
                : composePose(
                    {
                      ...namedPoses.kneel,
                      torso: [30, 0, 0],
                    },
                    {
                      root: 1,
                      handPoint: [-0.05, 0.55, 0.55],
                      fingerDirection: [0.2, 0.1, 1],
                      palmNormal: [1, -0.1, -0.1],
                      elbowDirection: [-0.7, -1, -0.2],
                    },
                    handPoses.toLeftHand(lowReachGrip),
                  ),
          );
        } else if (clock > 22.6 && clock < 30.4) {
          driver.y = 0;
          const driverX = startX - lerp(3.4, 1.2, clampUnit((clock - 24) / 4));
          const wrenchStroke = [24.8, 25.8, 26.8, 27.8].reduce(
            (sum, strokeTime) => sum + rampUpDown(clock, strokeTime - 0.5, strokeTime - 0.1, strokeTime - 0.06, strokeTime + 0.06),
            0,
          );
          driver.at(driverX, 1.95, clock > 28.4 ? 20 : 160);
          if (clock > 28.4) {
            driver.pose(
              composePose(
                {
                  ...namedPoses.belt,
                  head: [-6, 0, 0],
                },
                handPoses.raisedFist,
              ),
            );
          } else {
            const rightGripPoint = lerpPoint([-0.03, 1.24, 0.52], [-0.1, 1.86, 0.1], wrenchStroke);
            const leftGripPoint = lerpPoint([0.04, 1.12, 0.32], [0.02, 1.66, 0.2], wrenchStroke);
            driver.pose({
              ...namedPoses.relax,
              ...twoHandShaftGrip(rightGripPoint, leftGripPoint, {
                rightElbow: [-1, -0.6, 0],
                leftElbow: [1, -0.6, 0],
              }),
              torso: [-10 * wrenchStroke + 6, 0, 0],
              head: [-14, 0, 0],
            });
            driver.wrenchEnds = [manLocalToScene(driver, leftGripPoint), manLocalToScene(driver, rightGripPoint)];
          }
        } else {
          stowMan(driver);
        }
        if (clock > 22.6 && clock < 28.4) {
          aimBone(wrenchBone, ...driver.wrenchEnds!);
        } else {
          wrenchBone.set(HIDDEN_PLACE);
        }
        if (clock > 18.4 && clock < 24.4) {
          const cleanerX = -6.2 + 7.6 * clampUnit((clock - 19) / 4.6);
          cleaner.y = 0;
          const swing = 0.5 + 0.5 * Math.sin(clock * 14);
          const liftGrip = {
            root: 1,
            handPoint: [-0.16, 0.78 + 0.75 * swing, 0.46],
            fingerDirection: [0.1, -0.2 + 0.9 * swing, 0.8],
            palmNormal: [1, 0.25, 0],
            elbowDirection: [-1, -0.6, -0.2],
          };
          cleaner.at(cleanerX, 2.9, 150).pose({
            ...namedPoses.relax,
            torso: [34 - 30 * swing, 0, 0],
            rightGrip: liftGrip,
            leftGrip: handPoses.toLeftHand(liftGrip),
            leftLeg: [14, 6],
            rightLeg: [-10, 6],
            leftKnee: 20,
            rightKnee: 16,
          });
        } else {
          stowMan(cleaner);
        }
        squeezeBubble.show(truckX + 1.2, 3.05, 1.3, 1.3 * rampUpDown(clock, 0.3, 0.5, 2.2, 2.5));
        bangBubble.show(
          bridgeEdgeX - 2.9,
          5.3,
          2.2,
          2.2 * rampUpDown(clock, impactTime, impactTime + 0.08, impactTime + 1.3, impactTime + 1.6),
        );
        recordBubble.show(-6.8, 2.75, 3.5, 1.25 * rampUpDown(clock, impactTime + 2, impactTime + 2.3, impactTime + 4.2, impactTime + 4.5));
        navigatorBubble.show(stopX - 2.5, 2.15, 3.7, 1.25 * rampUpDown(clock, 8.3, 8.6, 10.2, 10.5));
        deflateBubble.show(stopX - 2.5, 1.75, 3.7, 1.2 * rampUpDown(clock, 10.7, 11, 12.4, 12.6));
        hissBubble.show(stopX - 2.6, 1.6, 3.7, 1.1 * rampUpDown(clock, 12.2, 12.4, 13.8, 14));
        nowFitsBubble.show(startX - 1.2, 2.35, 2.4, 1.35 * rampUpDown(clock, 28.6, 28.9, 31.4, 31.8));
      },
    };
  },
};

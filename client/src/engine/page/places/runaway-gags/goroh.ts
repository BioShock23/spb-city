import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createShaft,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { cheerPose, runawayNoise, runawayPhase } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { HatKind } from '../../people/body/outfit.ts';

interface Pea {
  b: Bone;
  dropTime: number;
  x: number;
  z: number;
  rollRate: number;
  /** радиус */
  r: number;
  startZ: number;
}

export const gorohScene: Scene = {
  id: 'goroh',
  title: 'Горох на Гороховой',
  words: ['горох', 'гороховая', 'самосвал', 'скользко', 'фигурное катание', 'адмиралтейский'],
  x: -284.1,
  y: -277.3,
  yaw: 325.5,
  cameraView: [0.2, 8.2, 0.1, -1, 3],
  clear: 9,
  size: 40,
  near: 75,
  r: 42,
  len: 31,
  note: 'Гороховая улица оправдывает название раз в сезон. Судьи на лавочке сидят здесь всегда.',
  build(stage) {
    const truckBone = stage.bone({
      x: -4.3,
      z: -1.6,
    });
    const tipperBone = stage.bone();
    const peaCount = 120;
    const peas: Pea[] = [];
    const peaColors = ['#6fbf3a', '#58a82e', '#86d04e'];
    stage.mesh(
      {
        bone: truckBone,
      },
      (truck) => {
        const cabBlue = linearColor('#2f6fc0', 0.1);
        const black = linearColor('#17181a');
        const glass = linearColor('#c8dce8', 0.1);
        truck.box(2.3, 0.55, 0, 6, 0.18, 0.9, black);
        truck.box(-0.35, 0.5, 0, 1.2, 1, 1.9, cabBlue);
        truck.box(-0, 1.5, 0, 0.95, 0.85, 1.86, cabBlue);
        truck.box(-0.1, 1.6, 0.94, 0.6, 0.55, 0.02, glass);
        truck.box(-0.49, 1.6, 0, 0.02, 0.6, 1.6, glass);
        truck.box(-1, 0.5, 0, 0.14, 0.3, 2, black);
        for (const side of [-1, 1]) {
          addSphereShape(truck, -0.98, 0.95, side * 0.65, 0.14, linearColor('#fff2c0', 0.7), 8);
          for (const axleX of [-0.3, 3.2, 4.4]) {
            truck.cylinder(
              axleX,
              0.45,
              side * 0.86,
              [
                [0, -0],
                [0, 0],
              ],
              black,
              4,
            );
          }
        }
      },
    );
    for (const side of [-1, 1]) {
      for (const axleX of [-0.3, 3.2, 4.4]) {
        stage.mesh(
          {
            x: -4.3 + axleX,
            y: 0.46,
            z: -1.6 + side * 0.86,
            pitch: 90,
          },
          (wheel) => {
            wheel.cylinder(
              0,
              -0.16,
              0,
              [
                [0, 0],
                [0.44, 0],
                [0.46, 0.06],
                [0.46, 0.26],
                [0.44, 0.32],
                [0, 0.32],
              ],
              linearColor('#17181a'),
              16,
            );
            wheel.cylinder(
              0,
              -0.17,
              0,
              [
                [0, 0],
                [0.22, 0],
                [0.22, 0.34],
                [0, 0.34],
              ],
              linearColor('#c8ccd0', 0.1),
              10,
            );
          },
        );
      }
    }
    stage.mesh(
      {
        bone: tipperBone,
      },
      (tipper) => {
        const tipperOrange = linearColor('#e8822a', 0.1);
        tipper.box(-2, 0, 0, 4, 0.1, 2.1, tipperOrange);
        for (const side of [-1, 1]) {
          tipper.box(-2, 0.1, side * 1.02, 4, 0.95, 0.07, tipperOrange);
          for (let ribIndex = 0; ribIndex < 5; ribIndex++) {
            tipper.box(-0.3 - ribIndex * 0.85, 0.1, side * 1.07, 0.1, 0.95, 0.05, linearColor('#b8601a'));
          }
        }
        tipper.box(-3.97, 0.1, 0, 0.08, 1.25, 2.1, tipperOrange);
      },
    );
    addSignPanel(
      stage,
      {
        bone: tipperBone,
        x: -2,
        y: 0.2,
        z: 1.105,
      },
      2.7,
      0.72,
      'ГОРОХ',
      {
        background: '#e8822a',
        textColor: '#ffffff',
        font: '900',
      },
    );
    const heapBone = stage.bone();
    stage.mesh(
      {
        bone: heapBone,
      },
      (heap) => addSphereShape(heap, 0, 0, 0, 1, linearColor('#6fbf3a'), 14, 0.42, 1.75, 0.92),
    );
    for (let i = 0; i < peaCount; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (pea) => addSphereShape(pea, 0, 0, 0, 0.115 + (0.03 * (i % 3)) / 2, linearColor(peaColors[i % 3], 0.1), 6),
      );
      const scatterX = runawayNoise(i);
      const scatterZ = runawayNoise(i + 500);
      const rollRate = runawayNoise(i + 900);
      peas.push({
        b: bone,
        dropTime: 3.7 + i * 0.026,
        x: -0.9 + 7 * Math.pow(scatterX, 0.7) - 2.6 * scatterZ,
        z: -1 + 4.6 * scatterZ,
        rollRate: 0.9 + rollRate * 0.8,
        r: 0.115 + (0.03 * (i % 3)) / 2,
        startZ: -1.6 + (rollRate - 0.5) * 1.7,
      });
    }
    const driver = stage.man({
      x: -5.6,
      z: 0.9,
      a: 60,
      top: '#c8501e',
      vest: '#f2c21a',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#5a5a52',
      fat: 0.4,
      beard: 1,
    });
    const skaters = ([
      ['#e0402a', 0, 'none'],
      ['#ff7ab0', 1, 'none'],
      ['#2f7fd0', 0, 'cap'],
      ['#8a4fd0', 0, 'top'],
    ] as [string, number, HatKind][]).map(([topColor, isFemale, hat], i) =>
      stage.man({
        x: 8,
        z: 1,
        isFemale,
        top: topColor,
        skirt: i == 1 ? 1 : 0,
        skirtc: topColor,
        coat: i == 3 ? 1 : 0,
        pants: '#23262e',
        long: isFemale,
        hat,
        hatc: '#17181a',
        hair: i == 1 ? '#c8a050' : '#3a2416',
        height: 1.68 + 0.05 * i,
      }),
    );
    stage.mesh(
      {
        x: 4.6,
        z: -2,
        a: 12,
      },
      (bench) => {
        bench.box(0, 0.42, 0, 2.7, 0.07, 0.5, linearColor('#6a8a4a'));
        bench.box(0, 0.72, -0.24, 2.7, 0.3, 0.05, linearColor('#6a8a4a'));
        for (const side of [-1, 1]) {
          bench.box(side * 1.1, 0, 0, 0.08, 0.42, 0.45, linearColor('#17181a'));
        }
      },
    );
    const scoreHoldPose = {
      handPoint: [-0.19, 1.66, 0.3],
      fingerDirection: [0.05, 1, 0],
      palmNormal: [0, 0, 1],
      elbowDirection: [-1, -0.8, 0],
    };
    const judges = [0, 1, 2].map((i) =>
      stage.man({
        x: 3.8 + i * 0.82,
        z: -2 + (i - 1) * 0.17,
        a: -14,
        isFemale: 1,
        height: 1.56,
        top: ['#6a4a7a', '#7a3a3a', '#3f5f4a'][i],
        coat: 2,
        skirt: 2,
        hat: 'beanie',
        hatc: ['#d8c8b0', '#e8e4da', '#c86a6a'][i],
        hair: '#dcdcdc',
        fat: 0.4,
      }),
    );
    const scoreCards = judges.map((judge, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      addSignPanel(
        stage,
        {
          bone,
          z: 0.02,
        },
        0.62,
        0.55,
        ['6,0', '5,9', '2,0'][i],
        {
          background: '#ffffff',
          edge: '#17181a',
          textColor: i == 2 ? '#d8302a' : '#17181a',
          font: '900',
        },
      );
      return bone;
    });
    const broomGrips = createShaft([0, 0.02, 0.88], [0, 0.88, -0.47]);
    const sweeper = stage.man({
      x: -8,
      z: 2,
      top: '#e8822a',
      vest: '#c8e020',
      pants: '#33415c',
      hat: 'cap',
      hatc: '#e8822a',
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const broomBone = stage.bone();
    stage.mesh(
      {
        bone: broomBone,
      },
      (broom) => {
        broom.cylinder(
          0,
          0,
          0,
          [
            [0.02, 0.1],
            [0.02, 1.5],
          ],
          linearColor('#8a6a42'),
          6,
        );
        broom.box(0, 0, 0, 0.12, 0.2, 1.6, linearColor('#2f8f3a'));
      },
    );
    const arrivedBubble = createThoughtSign(
      stage,
      `\u041F\u0440\u0438\u0435\u0445\u0430\u043B\u0438,
\u0413\u043E\u0440\u043E\u0445\u043E\u0432\u0430\u044F!`,
      2.3,
    );
    const ouchBubble = createThoughtSign(stage, 'Ой-ой-ой!', 1.9);
    const whoSpilledBubble = createThoughtSign(stage, 'А кто сыпал?', 2.2);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 31);
        const time = Math.max(0, clock);
        const tipAmount = smoothStepPose(time, 2.4, 5.2) * (1 - smoothStepPose(time, 22, 25));
        const tipAngle = -46 * tipAmount;
        const cosTip = Math.cos(tipAngle * DEGREE);
        const sinTip = Math.sin(tipAngle * DEGREE);
        const hingeX = 0.15;
        const hingeY = 0.78;
        tipperBone.set({
          x: hingeX,
          y: hingeY,
          z: -1.6,
          roll: tipAngle,
        });
        const heapLeft = 1 - runawayPhase(time, 3.4, 6.6);
        const heapRestore = smoothStepPose(time, 28.5, 30.6);
        const heapSize = Math.max(heapLeft * (time < 20 ? 1 : 0), heapRestore);
        const heapSlide = runawayPhase(time, 3.4, 6.6) * (time < 20 ? 1.5 : 0);
        const heapX = -2.2 + heapSlide * 1.4;
        const heapLift = 0.62 * heapSize;
        heapBone.set(
          heapSize > 0.02
            ? {
                x: hingeX + heapX * cosTip - heapLift * sinTip,
                y: hingeY + heapX * sinTip + heapLift * cosTip,
                z: -1.6,
                roll: tipAngle,
                scale: [heapSize, heapSize, 1],
              }
            : HIDDEN_PLACE,
        );
        const sweepProgress = runawayPhase(time, 22.4, 29.6);
        const sweepX = lerp(-7.5, 7.6, sweepProgress);
        peas.forEach((pea, i) => {
          const age = time - pea.dropTime;
          if (age < 0 || (time > 22.4 && sweepX > 6.6)) {
            pea.b.set(HIDDEN_PLACE);
            return;
          }
          if (age < 0.45) {
            const slideDown = lerp(-1.6, 0.1, age / 0.45);
            pea.b.set({
              x: hingeX + slideDown * cosTip - 0.2 * sinTip,
              y: hingeY + slideDown * sinTip + 0.2 * cosTip,
              z: pea.startZ,
            });
            return;
          }
          const sinceDrop = age - 0.45;
          const fallTime = Math.min(sinceDrop, 0.36);
          const height = Math.max(pea.r, 0.95 - 4.9 * fallTime * fallTime * 1.4);
          const rollTime = Math.max(0, sinceDrop - 0.2);
          const rolled = 1 - Math.exp(-rollTime * pea.rollRate);
          const bounce = sinceDrop > 0.36 && sinceDrop < 1.1 ? 0.16 * Math.abs(Math.sin((sinceDrop - 0.36) * 8)) * (1.1 - sinceDrop) : 0;
          let x = lerp(0.3, pea.x, rolled);
          let z = lerp(pea.startZ, pea.z, rolled);
          for (const skater of skaters) {
            const dx = x - skater.x;
            const dz = z - skater.z;
            const distance = vectorLength(dx, dz);
            if (distance < 0.36 && distance > 0.01) {
              x += (dx / distance) * (0.36 - distance);
              z += (dz / distance) * (0.36 - distance);
            }
          }
          if (time > 22.4 && x < sweepX + 0.2) {
            x = sweepX + 0.2 + 0.5 * runawayNoise(i + 40);
          }
          const shrink = time > 22.4 && x > 6.4 ? Math.max(0.001, 1 - (x - 6.4) * 2) : 1;
          pea.b.set({
            x,
            y: height + bounce,
            z,
            roll: -(x - 0.3) / pea.r / DEGREE,
            scale: shrink,
          });
        });
        driver.at(lerp(-5.4, -5.7, smoothStepPose(time, 5, 6)), 1, time > 5 && time < 22 ? 95 : 70).pose(
          blendPoses(
            {
              ...namedPoses.relax,
              head: [0, 10 * Math.sin(time), 0],
            },
            time < 5
              ? {
                  rightGrip: handPoses.showHand,
                }
              : {
                  rightGrip: handPoses.handOnHead,
                  leftGrip: mirrorHandPose(handPoses.handOnHead),
                  head: [8, 8 * Math.sin(time * 3), 0],
                },
            time < 5 ? rampUpDown(time, 0.6, 1, 2.6, 3) : rampUpDown(time, 6, 6.6, 19, 20),
          ),
        );
        const startTimes = [6.2, 7.2, 8.6, 9.8];
        const laneZs = [2.2, 0.9, 3.2, 1.6];
        const stopXs = [-1.2, 1.6, -3.3, 5.4];
        skaters.forEach((skater, i) => {
          const enter = runawayPhase(time, startTimes[i], startTimes[i] + 2.2);
          const leave = runawayPhase(time, 20.4 + i * 0.3, 23 + i * 0.3);
          const isSliding = enter >= 1 && leave <= 0;
          const sinceArrive = time - startTimes[i] - 2.2;
          if (enter <= 0 || leave >= 1) {
            skater.at(9, -30, 0).pose(namedPoses.relax);
            return;
          }
          const gather = i < 2 ? smoothStepPose(time, 14, 15.2) : 0;
          const gatherX = 1.15 + (i ? 0.45 : -0.45);
          const slideX =
            lerp(7.6, stopXs[i], 1 - (1 - enter) * (1 - enter)) +
            (isSliding ? 1 * Math.sin(sinceArrive * 1.25) * smoothStepPose(sinceArrive, 0, 1) : 0);
          const x = lerp(lerp(slideX, gatherX, gather), -8.6, leave);
          const z = lerp(
            laneZs[i] + (isSliding ? 0.45 * Math.sin(sinceArrive * 1.9 + i) * smoothStepPose(sinceArrive, 0, 1) : 0),
            2.1,
            gather,
          );
          const spin = isSliding ? (i == 1 ? smoothStepPose(time, 15.2, 19.4) * 1800 : sinceArrive * (i == 2 ? 300 : 0)) : 0;
          skater.at(x, z, leave > 0 || enter < 0.45 ? -90 : -90 + spin + (i < 2 && gather > 0 ? (i ? 0 : 180) * gather : 0));
          if (enter < 0.42 || leave > 0) {
            skater.pose(makeWalkPose(time * 1.3 + i * 0.3, 1));
            return;
          }
          const legPhase = time * 17 + i * 2;
          const flailPose = {
            tilt: -12 + 12 * Math.sin(time * 4 + i),
            roll: 10 * Math.sin(time * 5 + i * 2),
            leftLeg: [38 * Math.sin(legPhase), 8],
            rightLeg: [-38 * Math.sin(legPhase), 8],
            leftKnee: 22 + 18 * Math.sin(legPhase),
            rightKnee: 22 - 18 * Math.sin(legPhase),
            leftArm: [70 + 80 * Math.sin(time * 9 + i), 60, 0],
            rightArm: [70 - 80 * Math.sin(time * 9 + i), 60, 0],
            leftElbow: 10,
            rightElbow: 10,
            torso: [14 * Math.sin(time * 6 + i), 0, 10 * Math.sin(time * 7 + i)],
          };
          const trickPose =
            i == 1
              ? {
                  leftArm: [172, 4, 0],
                  rightArm: [172, 4, 0],
                  leftElbow: 14,
                  rightElbow: 14,
                  leftLeg: [0, 1],
                  rightLeg: [46, 2],
                  rightKnee: 96,
                  leftKnee: 0,
                }
              : {
                  leftArm: [60, 70, 0],
                  rightArm: [130, 10, 0],
                  leftElbow: 4,
                  rightElbow: 4,
                  leftLeg: [88, 4],
                  leftKnee: 88,
                  rightLeg: [-14, 4],
                  rightKnee: 70,
                  torso: [0, 0, 0],
                  head: [-10, 0, 0],
                };
          const cheer = rampUpDown(time, 19, 19.4, 20.2, 20.4);
          skater.pose(
            blendPoses(
              blendPoses(flailPose, trickPose, gather),
              {
                ...cheerPose,
                torso: [-10, 0, 0],
              },
              i < 2 ? cheer : 0,
            ),
          );
        });
        judges.forEach((judge, i) => {
          const raised = smoothStepPose(time, 17.4 + i * 0.35, 17.8 + i * 0.35) * (1 - smoothStepPose(time, 21.6, 22.2));
          judge.pose(
            blendPoses(
              {
                ...namedPoses.sit,
                head: [time > 6 ? -4 : 6, time > 6 && time < 20 ? 18 * Math.sin(time * 1.7 + i * 0.2) : 0, 0],
              },
              {
                ...namedPoses.sit,
                rightGrip: scoreHoldPose,
                leftGrip: mirrorHandPose(scoreHoldPose),
              },
              raised,
            ),
          );
          const rightHand = judge.hand('R');
          const leftHand = judge.hand('L');
          scoreCards[i].set(
            raised > 0.03
              ? {
                  x: (rightHand.x + leftHand.x) / 2,
                  y: (rightHand.y + leftHand.y) / 2 - 0.05,
                  z: (rightHand.z + leftHand.z) / 2 + 0.06,
                  a: 14,
                }
              : HIDDEN_PLACE,
          );
        });
        const isSweeping = sweepProgress > 0 && sweepProgress < 1;
        sweeper.at(isSweeping ? sweepX - 0.75 : -12, isSweeping ? 1.5 : -30, 90, isSweeping ? 0 : -30).pose(
          poseWithHands(
            {
              ...makeWalkPose(sweepX / walkCycleLength / 0.75, 0.9),
              torso: [18, 0, 0],
            },
            broomGrips.gripRight(1.24),
            broomGrips.gripLeft(0.84),
          ),
        );
        broomBone.set(
          isSweeping
            ? {
                x: sweepX + 0.12,
                y: 0.02,
                z: 1.5,
                roll: 28,
                scale: [1, 1, 2.6],
              }
            : HIDDEN_PLACE,
        );
        arrivedBubble.show(-4.6, 2.5, 1.3, rampUpDown(time, 0.6, 0.9, 3.2, 3.5) * 1.1);
        ouchBubble.show(clampUnit(skaters[0].x, -3, 4), 2.4, 2.4, rampUpDown(time, 8.6, 8.9, 12.4, 12.7) * 1.15);
        whoSpilledBubble.show(sweepX - 0.6, 2.4, 2.3, rampUpDown(time, 24, 24.3, 26.8, 27.1) * 1.1);
      },
    };
  },
};

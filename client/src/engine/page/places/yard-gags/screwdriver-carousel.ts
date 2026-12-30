// @ts-nocheck
import { addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  attachToHand,
  createCueTrigger,
  createPropBone,
  getShowWindow,
  hideBone,
  inkBlack,
  metalGrey,
  mirrorGrip,
  placeBone,
  relaxPose,
  walkRoute,
  withNearbyAudio,
} from '../gag-kit.ts';
import { createCat } from '../scene-props.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка «Карусель на шуруповёрте»: папа разгоняет детей */
export const screwdriverCarouselGag: Scene = {
  id: 'krug',
  title: 'Карусель на шуруповёрте',
  words: 'карусель шуруповёрт двор папа дети кот',
  x: 552,
  y: -8510,
  yaw: 178,
  pad: [10.4, 10.4, 0, 0, 1],
  clear: 13,
  near: 36,
  r: 34,
  see: 300,
  cameraView: [0, 7.8, 0, 0, 4],
  note: 'Инструкция читана не была. Кот на оси утверждает, что ничего не заметил',
  build(stage) {
    const red = linearColor('#d8452f', 0.1);
    const yellow = linearColor('#f2be2c', 0.1);
    const blue = linearColor('#2f6fb5', 0.1);
    const cycleDuration = 34;
    const riderCount = 5;
    const railRadius = 1.35;
    stage.mesh({}, (painter) =>
      painter.cylinder(
        0,
        -0.14,
        0,
        [
          [5.2, 0],
          [5.2, 0.17],
          [0, 0.17],
        ],
        linearColor('#96704a'),
        36,
      ),
    );
    const carouselBone = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        0.26,
        0,
        [
          [0, 0],
          [1.75, 0],
          [1.75, 0.1],
          [0, 0.1],
        ],
        red,
        30,
      );
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * 2 * Math.PI;
        painter.loft(
          [
            [angle, 0.3],
            [angle, 1.68],
          ].map(([angle, radius]) => [
            [Math.cos(angle - 0.1) * radius, 0.365, Math.sin(angle - 0.1) * radius],
            [Math.cos(angle + 0.1) * radius, 0.365, Math.sin(angle + 0.1) * radius],
            [Math.cos(angle + 0.1) * radius, 0.362, Math.sin(angle + 0.1) * radius],
            [Math.cos(angle - 0.1) * radius, 0.362, Math.sin(angle - 0.1) * radius],
          ]),
          i % 2 ? yellow : blue,
          1,
        );
      }
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.16, 0],
          [0.16, 1.45],
          [0.3, 1.5],
          [0.3, 1.56],
          [0, 1.56],
        ],
        metalGrey,
        14,
      );
      const railPath = [];
      for (let i = 0; i <= 30; i++) {
        const angle = (i / 30) * 2 * Math.PI;
        railPath.push([Math.cos(angle) * railRadius, 1.22, Math.sin(angle) * railRadius]);
      }
      addTubePath(painter, railPath, 0.035, yellow, 6);
      for (let i = 0; i < 5; i++) {
        const angle = ((i + 0.5) / 5) * 2 * Math.PI;
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 1.6, 0.36, Math.sin(angle) * 1.6],
            [Math.cos(angle) * railRadius, 1.22, Math.sin(angle) * railRadius],
            [Math.cos(angle) * 0.16, 1.3, Math.sin(angle) * 0.16],
          ],
          0.03,
          metalGrey,
          5,
        );
      }
    });
    stage.solid(0, 0, 1.75);
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 0,
        y: 1.56,
        scale: 0.8,
      },
      '#e08a3a',
    );
    const speedProfile = [
      [0, 0.9],
      [4.6, 1.1],
      [7, 1.4],
      [12.5, 5.4],
      [19.4, 5.6],
      [24.2, 0],
      [cycleDuration, 0],
    ];
    const profileSpeed = (time: number) => {
      let i = 0;
      for (; i < speedProfile.length - 2 && time > speedProfile[i + 1][0];) {
        i++;
      }
      return lerp(
        speedProfile[i][1],
        speedProfile[i + 1][1],
        clampUnit((time - speedProfile[i][0]) / (speedProfile[i + 1][0] - speedProfile[i][0])),
      );
    };
    const angleTable = [0];
    for (let i = 0; i < cycleDuration * 50; i++) {
      angleTable.push(angleTable[i] + profileSpeed(i / 50) / 50);
    }
    const speedScale = (Math.round(angleTable[cycleDuration * 50] / 2 / Math.PI) * 2 * Math.PI) / angleTable[cycleDuration * 50];
    const angularSpeed = (time: number) => profileSpeed(time) * speedScale;
    const spinAngle = (time: number) => {
      const sample = clampUnit(time / cycleDuration) * cycleDuration * 50;
      const index = Math.min(cycleDuration * 50 - 1, sample | 0);
      return lerp(angleTable[index], angleTable[index + 1], sample - index) * speedScale;
    };
    const riders = ([
      ['#2f6fb5', '#23262e', 1.82, 0, 0.6],
      ['#e0508a', '#4a3a6a', 1.2, 1, 0],
      ['#3aa04a', '#5a4a3a', 1.78, 0, 0],
      ['#7a4fb0', '#33415c', 1.6, 1, 0.4],
      ['#f2be2c', '#2b3040', 1.24, 0, 0],
    ] as [string, string, number, number, number][]).map(([topColor, pantsColor, manHeight, isFemale, fat], i) =>
      stage.man({
        top: topColor,
        pants: pantsColor,
        height: manHeight,
        isFemale,
        fat,
        long: i == 1,
        beard: i == 2,
        coat: i == 3 ? 1 : 0,
        hat: i == 3 ? 'hood' : 0,
        hatc: '#e6d8c0',
        hair: ['#3a2a1e', '#c4562a', '#7a4a22', '#aaa', '#d9b45a'][i],
        rightHandPose: 1,
        leftHandPose: 1,
        solid: false,
      }),
    );
    const dad = stage.man({
      rightHandPose: 1,
      top: '#c96a1f',
      vest: '#2b3040',
      pants: '#5a5f6a',
      hat: 'cap',
      hatc: '#8c1c1c',
      fat: 0.5,
      height: 1.8,
    });
    const filmingMom = stage.man({
      lite: 1,
      phone: 1,
      x: 4.3,
      z: -1.4,
      a: -70,
      isFemale: 1,
      long: 1,
      top: '#c4392a',
      pants: '#2b3a55',
    });
    const drillDriver = createPropBone(stage, (painter) => {
      painter.box(0, -0.2, 0, 0.07, 0.24, 0.1, linearColor('#1f8f8a'));
      painter.box(0, -0.3, 0, 0.11, 0.1, 0.17, inkBlack);
      painter.box(0, 0, 0.05, 0.1, 0.12, 0.32, linearColor('#1f8f8a'));
      painter.cylinder(
        0,
        0.06,
        0.2,
        [
          [0.03, 0],
          [0.03, 0.01],
        ],
        metalGrey,
      );
    });
    const driveDisc = createPropBone(stage, (painter) => {
      painter.loft(
        [-0.05, 0.05].map((y) =>
          Array.from(
            {
              length: 16,
            },
            (unused, i) => [Math.cos((i / 16) * 2 * Math.PI) * 0.17, y, Math.sin((i / 16) * 2 * Math.PI) * 0.17],
          ),
        ),
        inkBlack,
      );
      painter.cylinder(
        0,
        0.05,
        0,
        [
          [0.13, 0],
          [0, 0.01],
        ],
        yellow,
        10,
      );
    });
    const toolCase = createPropBone(stage, (painter) => painter.box(0, 0, 0, 0.5, 0.32, 0.26, linearColor('#1f8f8a')));
    const lostThings = ['#f0f0ee', '#e0508a', '#8c1c1c', '#3a7ad0'].map((color, i) =>
      createPropBone(stage, (painter) =>
        i == 2
          ? painter.loft(
              [ellipseRing(0, 0, 0, 0.11, 0.13), ellipseRing(0.1, 0, 0, 0.1, 0.12), ellipseRing(0.17, 0, 0, 0.04, 0.05)],
              linearColor(color),
              1,
            )
          : painter.box(0, 0, 0, 0.1, 0.09, 0.26, linearColor(color)),
      ),
    );
    const fasterBubble = createThoughtSign(stage, 'Пап, быстрее!', 2.2);
    const addMoreBubble = createThoughtSign(stage, 'Сейчас добавим', 2.4);
    const screamBubble = createThoughtSign(stage, 'А-А-А-А!', 2.2);
    const batteryDeadBubble = createThoughtSign(stage, 'Батарейка села', 2.4);
    const morePowerfulBubble = createThoughtSign(
      stage,
      `\u0410 \u0435\u0441\u0442\u044C
\u043F\u043E\u043C\u043E\u0449\u043D\u0435\u0435?`,
      2.3,
    );
    const fireCue = createCueTrigger();
    const runPose = {
      ...relaxPose,
      torso: [14, 0, 0],
      leftLeg: [14, 6],
      rightLeg: [-10, 6],
      leftKnee: 16,
      rightKnee: 16,
    };
    const flyingPose = {
      ...relaxPose,
      leftArm: [172, 6, 0],
      rightArm: [172, 6, 0],
      leftElbow: 4,
      rightElbow: 4,
      torso: [0, 0, 0],
      head: [-24, 0, 0],
      leftLeg: [-4, 8],
      rightLeg: [6, 8],
      leftKnee: 14,
      rightKnee: 22,
      free: 1,
    };
    const holdRailPose = (rider: PosedPerson, angle: number, railY: number) => {
      const handPoints = [-0.15, 0.15]
        .map((offset) => handPoses.toManLocal(rider, [Math.cos(angle + offset) * railRadius, railY, Math.sin(angle + offset) * railRadius]))
        .sort((a, b) => a[0] - b[0]);
      return {
        rightGrip: handPoses.grip(0, handPoints[0], [1, 0, 0], [0, -0.8, 0.6], 0, {
          root: 1,
        }),
        leftGrip: handPoses.grip(1, handPoints[1], [-1, 0, 0], [0, -0.8, 0.6], 0, {
          root: 1,
        }),
      };
    };
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % cycleDuration;
        const omega = angularSpeed(clock);
        const spin = spinAngle(clock);
        placeBone(carouselBone, 0, 0, 0, (spin / Math.PI) * 180);
        cat.set(
          {
            x: 0,
            y: 1.56,
            z: 0,
            a: (spin / Math.PI) * 180,
            scale: 0.8,
          },
          8 * Math.sin(clock * 0.8),
          12 * Math.sin(clock * 2),
        );
        riders.forEach((rider, i) => {
          const riderHeight = rider.heightScale || [1.82, 1.2, 1.78, 1.6, 1.24][i];
          const seatAngle = (i / riderCount) * 2 * Math.PI + 0.3;
          const riderAngle = seatAngle - spin;
          const bodyCenter = 1.09 * [1.82, 1.2, 1.78, 1.6, 1.24][i];
          const leanAngle = Math.atan((omega * omega * (railRadius + bodyCenter * 0.5)) / 9.8);
          const liftOff = smoothStepPose(leanAngle, 1.12, 1.3);
          const runRadius = railRadius + 0.24;
          if (clock < 24.6 || clock > 33.4) {
            const angle = clock > 33.4 ? seatAngle : riderAngle;
            const faceHeading = tangentHeading(angle) + 180;
            const flight = liftOff;
            const swing = lerp(0.35, Math.PI / 2 - 0.1 + 0.05 * Math.sin(clock * 11 + i * 2), smoothStepPose(leanAngle, 1.12, 1.36));
            const flyRadius = railRadius + bodyCenter * Math.sin(swing);
            const flyY = 1.2 - bodyCenter * Math.cos(swing);
            const radius = lerp(runRadius + 0.1 * clampUnit(leanAngle), flyRadius, flight);
            const y = lerp(0.36, Math.max(0.36, flyY), flight);
            const pose = blendPoses(
              {
                ...runPose,
                torso: [i % 3 == 1 ? 10 : 34, 0, 0],
                head: [i % 3 == 1 ? 0 : -26, 0, 0],
                tilt: -14 * clampUnit(leanAngle / 1.1),
              },
              {
                ...flyingPose,
                tilt: (swing / Math.PI) * 180,
                leftKnee: 14 + 18 * Math.sin(clock * 17 + i),
                rightKnee: 14 - 18 * Math.sin(clock * 17 + i),
              },
              flight,
            );
            pose.free = 1;
            rider.at(Math.cos(angle) * radius, Math.sin(angle) * radius, faceHeading, y).pose({
              ...pose,
              ...holdRailPose(rider, angle, 1.22),
            });
          } else {
            const flungTime = clock - 24.6;
            const flungAngle = seatAngle - spinAngle(24.6);
            const flungRadius = flungTime < 1 ? lerp(runRadius, 2.7 + 0.35 * (i % 2), flungTime) : 2.7 + 0.35 * (i % 2);
            const returnToRail = smoothStepPose(clock, 31.6, 33.4);
            const wobble = 1 - smoothStepPose(clock, 29.5, 31.5);
            const driftAngle =
              flungAngle + (0.55 * flungTime + 0.5 * Math.sin(flungTime * 1.7 + i)) * (i % 2 ? 1 : -1) * (1 - returnToRail) + 0;
            const angleGap = ((((seatAngle - driftAngle) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
            const angle = driftAngle + angleGap * returnToRail;
            const radius = lerp(
              flungRadius + 0.3 * Math.sin(flungTime * 2.3 + i * 2) * wobble,
              runRadius,
              smoothStepPose(clock, 32.6, 33.4),
            );
            const y = flungTime < 0.6 ? 0.36 * (1 - smoothStepPose(flungTime, 0, 0.6)) : 0.36 * smoothStepPose(clock, 32.7, 33.3);
            rider
              .at(
                Math.cos(angle) * radius,
                Math.sin(angle) * radius,
                tangentHeading(angle) +
                  (i % 2 ? 90 : -90) +
                  30 * Math.sin(flungTime * 2 + i) * wobble +
                  90 * (i % 2 ? 1 : -1) * smoothStepPose(clock, 32.4, 33.3),
                y,
              )
              .pose({
                ...makeWalkPose(flungTime * 0.8 + i * 0.3, 0.6),
                roll: 15 * Math.sin(flungTime * 2.6 + i * 1.3) * wobble,
                tilt: 9 * Math.sin(flungTime * 3.1 + i) * wobble,
                leftArm: [20, lerp(10, 70, wobble), 0],
                rightArm: [20, lerp(10, 70, wobble), 0],
                head: [14 * Math.sin(flungTime * 2 + i) * wobble, 0, 18 * Math.sin(flungTime * 2.6 + i) * wobble],
                free: 1,
              });
          }
        });
        const isDrilling = clock > 7 && clock < 20.8;
        const drillEngage = smoothStepPose(clock, 6.6, 7.2);
        walkRoute(
          dad,
          clock,
          [
            [0, -2.45, 0.9, 110],
            [3, -2.45, 0.9, 110],
            [4.4, -4, 1.6],
            [5, -4, 1.6, -60],
            [6.6, -2.62, 0.35, 95],
            [21, -2.62, 0.35, 95],
            [22.6, -3.2, 1.1, 60],
            [31, -3.2, 1.1, 60],
            [32.4, -2.45, 0.9, 110],
          ],
          clock < 3 || clock > 32.4
            ? {
                ...relaxPose,
                rightGrip: handPoses.handOnHip,
                leftGrip: mirrorGrip({
                  ...handPoses.stopHand,
                  handPoint: [-0.16 + 0.16 * Math.sin(clock * 4), 1.28, 0.5 + 0.05 * Math.cos(clock * 4)],
                }),
                torso: [8, 0, 0],
              }
            : clock > 4.4 && clock < 5
              ? {
                  ...relaxPose,
                  torso: [50, 0, 0],
                  rightArm: [70, 0, 0],
                }
              : isDrilling
                ? {
                    ...namedPoses.squat,
                    torso: [34, 0, 0],
                    head: [clock > 11 ? -26 : -6, 0, 0],
                  }
                : clock > 21
                  ? {
                      ...relaxPose,
                      rightGrip: handPoses.grip(0, [-0.1, 1.22, 0.32], [0.2, 1, -0.1], [1, -0.2, 0.1]),
                      leftGrip: clock < 26 ? mirrorGrip(handPoses.shrugHand) : mirrorGrip(handPoses.handOnHip),
                      head: [clock < 26 ? 26 : -8, 0, 0],
                    }
                  : relaxPose,
          {
            carry:
              clock > 5 && clock < 32
                ? {
                    ...relaxPose,
                    rightGrip: handPoses.grip(0, [-0.26, 1.08, 0.24], [0, 1, -0.1], [1, 0, 0.1]),
                  }
                : 0,
          },
        );
        if (isDrilling) {
          const vibration = 0.004 * Math.sin(clock * 60);
          dad.pose({
            ...dad.currentPose,
            rightGrip: handPoses.hold(dad, 0, [-2.13 + vibration, 0.6, 0.17], [1, 0, 0], [1, 0, 0], [-1, 0.1, -0.4]),
            leftGrip: handPoses.to(dad, [-1.95, 0.76 + vibration, 0.15], [-0.3, -0.1, 1], [0, -1, 0], [1, 0.3, -0.3]),
          });
        }
        placeBone(toolCase, -4.35, 0.03, 1.75, 20);
        const rightHand = dad.hand('R');
        if (clock > 4.8 && clock < 32) {
          attachToHand(drillDriver, dad, 0, 90, 0, 0, 0.2);
          attachToHand(driveDisc, dad, 0, 0, 0, -0.29, 0.2, isDrilling ? (-clock * omega * 600) % 360 : 0);
        } else {
          hideBone(drillDriver);
          hideBone(driveDisc);
        }
        fireCue(clock, 'd', 7, () => withNearbyAudio(stage, (sound) => sound.bump(0.5)));
        lostThings.forEach((lostThing, i) => {
          const launchTime = 12.8 + i * 1.15;
          const age = clock - launchTime;
          if (age < 0 || age > 8) {
            return hideBone(lostThing);
          }
          const angle = ((i + 0.4) / 4) * 2 * Math.PI - spinAngle(launchTime);
          const radius = 2.9;
          const speed = angularSpeed(launchTime) * radius * 0.36;
          const vx = Math.sin(angle) * speed;
          const vz = -Math.cos(angle) * speed;
          const landTime = 0.78;
          const t = Math.min(age, landTime);
          lostThing.set({
            x: Math.cos(angle) * radius + vx * t,
            y: Math.max(0.04, 1.35 + 2 * t - 4.9 * t * t),
            z: Math.sin(angle) * radius + vz * t,
            a: t * 700,
            pitch: t < landTime ? t * 500 : 0,
          });
        });
        filmingMom.pose(
          clock > 9 && clock < 24
            ? {
                ...relaxPose,
                rightGrip: handPoses.cameraGripRight,
                leftGrip: handPoses.cameraGripLeft,
                head: [6 * Math.sin(clock * omega * 1), 0, 0],
              }
            : {
                ...namedPoses.phone,
                head: [18, 0, 0],
              },
        );
        fasterBubble.show(1.7, 1.9, 1.9, getShowWindow(clock, 0.8, 3.4));
        addMoreBubble.show(-3.4, 2.15, 1.6, getShowWindow(clock, 4.4, 7.4));
        screamBubble.show(0, 3, 0.6, getShowWindow(clock, 11.6, 19));
        batteryDeadBubble.show(-3.2, 2.15, 1.2, getShowWindow(clock, 21, 24.4));
        morePowerfulBubble.show(-0.4, 2.3, 2.6, getShowWindow(clock, 27, 31));
      },
    };
  },
};

const tangentHeading = (angle: number) => (Math.atan2(Math.cos(angle), Math.sin(angle)) / Math.PI) * 180;

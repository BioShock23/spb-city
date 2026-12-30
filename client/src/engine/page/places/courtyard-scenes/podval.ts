import { clampNonNegative } from '../roadside-gags/kit.ts';
import { floorPalmGrip } from '../roadside-gags.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { DEGREE, HIDDEN_PLACE, addSignPanel, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { addHouseFacade, pointOnPolyline, polylineLength } from './kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { HatKind } from '../../people/body/outfit.ts';

const crawlPose = (phase: number) => ({
  rightGrip: floorPalmGrip(-0.2, 1.4 + 0.17 * Math.sin(phase)),
  leftGrip: handPoses.toLeftHand(floorPalmGrip(-0.2, 1.4 - 0.17 * Math.sin(phase))),
  tilt: 74,
  dy: 0.21,
  free: 1,
  leftLeg: [78 + 24 * Math.sin(phase), 4],
  rightLeg: [78 - 24 * Math.sin(phase), 4],
  leftKnee: 92,
  rightKnee: 92,
  leftArm: [80 - 24 * Math.sin(phase), 4, 0],
  rightArm: [80 + 24 * Math.sin(phase), 4, 0],
  leftElbow: 10,
  rightElbow: 10,
  head: [-58, 0, 0],
});

export const podvalScene: Scene = {
  id: 'podval',
  title: 'Кошка водит экскурсию по подвалам',
  words: ['кошка', 'экскурсия', 'подвал', 'туристы', 'коты', 'толстовский дом'],
  x: 1609.5,
  y: -1278.6,
  yaw: 107.8,
  cameraView: [0.1, 6.7, 0.1, -1, -2],
  size: 18,
  clear: 7,
  note: 'Петербургские подвалы знают только коты. Группа до пяти человек, вход на четвереньках.',
  build(stage) {
    const paintVent = (painter: PropShape, ventX: number) => {
      painter.box(ventX, 0, 0.17, 1.5, 1, 0.03, [0.006, 0.005, 0.005, 0]);
      painter.box(ventX, 1, 0.12, 1.8, 0.16, 0.2, linearColor('#d8d2c4'));
      for (const side of [-1, 1]) {
        painter.box(ventX + side * 0.83, 0, 0.12, 0.16, 1, 0.2, linearColor('#d8d2c4'));
      }
    };
    addHouseFacade(
      stage,
      -4.75,
      9.6,
      4.6,
      '#c98f5a',
      [
        [-3.4, 2.1, 1, 1.7],
        [-1.1, 2.1, 1, 1.7],
        [1.1, 2.1, 1, 1.7],
        [3.4, 2.1, 1, 1.7],
      ],
      {
        paint: (painter) => {
          paintVent(painter, 2.5);
          paintVent(painter, -2.5);
        },
      },
    );
    addSignPanel(
      stage,
      {
        x: 2.5,
        y: 1.28,
        z: -4.75 + 0.3,
      },
      2.5,
      0.72,
      `\u041F\u041E\u0414\u0412\u0410\u041B\u042B XVIII \u0412\u0415\u041A\u0410
\u0412\u0425\u041E\u0414 \u0417\u0410 \u041A\u041E\u0428\u041A\u041E\u0419`,
      {
        background: '#1f3a2a',
        textColor: '#ffe9a0',
        edge: '#ffe9a0',
      },
    );
    addSignPanel(
      stage,
      {
        x: -2.5,
        y: 1.28,
        z: -4.75 + 0.3,
      },
      1.5,
      0.5,
      'ВЫХОД',
      {
        background: '#1f3a2a',
        textColor: '#ffe9a0',
        edge: '#ffe9a0',
      },
    );
    const guideCat = createCat(
      stage,
      {
        x: 1.2,
        z: -1.5,
        scale: 1.45,
      },
      '#c8702a',
      {
        stand: 1,
      },
    );
    const flagBone = stage.bone();
    stage.mesh(
      {
        bone: flagBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.016, 0],
            [0.012, 1.15],
          ],
          linearColor('#8a6a42'),
          5,
        );
        painter.loft(
          [
            [
              [0, 1.13, 0],
              [0, 0.8, 0],
              [0, 0.8, 0.01],
              [0, 1.13, 0.01],
            ],
            [
              [-0.42, 1.05, 0],
              [-0.42, 0.88, 0],
              [-0.42, 0.88, 0.01],
              [-0.42, 1.05, 0.01],
            ],
          ],
          linearColor('#e8231a'),
          1,
        );
      },
    );
    const greyCat = createCat(
      stage,
      {
        x: 4.2,
        z: -3.5,
        a: -30,
        scale: 1.2,
      },
      '#33363c',
    );
    const lightGreyCat = createCat(
      stage,
      {
        x: -4.2,
        z: -3.2,
        a: 30,
        scale: 1.2,
      },
      '#8a8f98',
    );
    const tourists = ([
      ['#2f5bb7', 0, 0.1, 'cap', '#f4f4f0'],
      ['#e0467a', 1, 0.2, 'none'],
      ['#3a7a4a', 0, 0.2, 'beanie', '#f2b705'],
      ['#e8a81e', 0, 1, 'none'],
    ] as [string, number, number, HatKind, string?][]).map(([topColor, isWoman, fat, hat, hatColor]) =>
      stage.man({
        x: 0,
        z: 0,
        a: 0,
        isFemale: isWoman,
        fat,
        hat,
        hatc: hatColor,
        top: topColor,
        pants: '#3a4152',
        solid: false,
        hair: isWoman ? '#c8a050' : '#3a2414',
        long: isWoman,
        shoes: '#8a5a3a',
      }),
    );
    tourists.forEach((tourist, i) =>
      stage.mesh(
        {
          man: tourist,
          hold: 'back',
        },
        (painter) => painter.box(0, -0.22, -0.06, 0.3, 0.46, 0.2, linearColor(['#e8502a', '#7a5a9a', '#22252b', '#c8302a'][i])),
      ),
    );
    const catEyes = [0, 1, 2].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          for (const side of [-1, 1]) {
            addSphereShape(painter, side * 0.07, 0, 0, 0.04, [0.75, 1, 0.15, 0.95], 7);
          }
        },
      );
      return bone;
    });
    const mouseBubble = createThoughtSign(
      stage,
      `\u041C\u044B\u0448\u044C
\u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u0442\u044C`,
      2.4,
    );
    const stuckBubble = createThoughtSign(stage, 'Застрял!', 1.8);
    const tuesdayBubble = createThoughtSign(stage, 'Каждый вторник', 2.5);
    const dustBubble = createThoughtSign(stage, 'Подлинная пыль!', 2.6);
    const entryPath = [
      [-4.6, 0.2],
      [0.6, 0.1],
      [2.5, -1.6],
      [2.5, -4.4],
      [2.5, -6.6],
    ];
    const entryLength = polylineLength(entryPath);
    const exitPath = [
      [-2.5, -6.6],
      [-2.5, -3.4],
      [-4.2, -1.8],
      [-4.6, 0.2],
    ];
    const exitLength = polylineLength(exitPath);
    return {
      tick(time: number) {
        time = loopTime(time, 34);
        const clock = clampNonNegative(time);
        const walkSpeed = 1.15;
        const queueStarts = [9.4, 7.9, 6.4, 4.6];
        tourists.forEach((tourist, i) => {
          let distance = queueStarts[i] - 4 + walkSpeed * clock * 0.95;
          let isStuck = 0;
          distance = queueStarts[i] - 3.6 + walkSpeed * Math.max(0, clock - 1.2);
          if (i == 3) {
            const stuckDistance = entryLength - 3.55;
            const stuckTime = 1.2 + (stuckDistance - queueStarts[3] + 3.6) / walkSpeed;
            if (clock > stuckTime) {
              isStuck = clock < 16.6 ? 1 : 0;
              distance = clock < 16.6 ? stuckDistance + 0.06 * Math.sin(clock * 9) : stuckDistance + (clock - 16.6) * 5;
            }
          }
          const exitTime = 19.6 + i * 1.5;
          const exitDistance = (clock - exitTime) * walkSpeed;
          let path = entryPath;
          let pathDistance = distance;
          if (clock > exitTime) {
            path = exitPath;
            pathDistance = exitDistance;
          }
          if (path == exitPath && pathDistance >= exitLength) {
            const blend = smoothStepPose(clock, exitTime + exitLength / walkSpeed, exitTime + exitLength / walkSpeed + 1);
            const waitDistance = queueStarts[i] - 3.6;
            const waitPoint = pointOnPolyline(entryPath, waitDistance);
            const exitEnd = pointOnPolyline(exitPath, exitLength);
            const returnShare = smoothStepPose(
              clock,
              exitTime + exitLength / walkSpeed,
              Math.max(exitTime + exitLength / walkSpeed + 1, 33.4),
            );
            tourist
              .at(lerp(exitEnd[0], waitPoint[0], returnShare), lerp(exitEnd[1], waitPoint[1], returnShare), 90, 0)
              .pose(crawlPose(clock * 6));
          } else {
            const point = pointOnPolyline(path, pathDistance);
            if (path == entryPath && pathDistance >= entryLength) {
              tourist.at(2.5, -7.5, 180, 0).pose(crawlPose(0));
              tourist.y = -3;
              tourist.pose(crawlPose(0));
              return;
            }
            tourist.y = 0;
            tourist.at(point[0], point[1], point[2], 0).pose(
              isStuck
                ? {
                    ...crawlPose(0),
                    leftLeg: [78 + 34 * Math.sin(clock * 13), 6],
                    rightLeg: [78 - 34 * Math.sin(clock * 13), 6],
                    leftKnee: 92 + 30 * Math.sin(clock * 11),
                    rightKnee: 92 - 30 * Math.sin(clock * 11),
                    roll: 5 * Math.sin(clock * 7),
                  }
                : crawlPose(time < 0 || clock < 1.2 ? 0 : pathDistance * 4.6),
            );
          }
          tourist.y = 0;
        });
        let catX;
        let catZ;
        let catHeading;
        let catNod = 0;
        let isCatHopping = 1;
        if (clock < 1.2) {
          catX = 2.5;
          catZ = -1.2;
          catHeading = -120;
          isCatHopping = 0;
        } else if (clock < 9) {
          const approach = smoothStepPose(clock, 1.2, 3.4);
          catX = lerp(2.5, 3.7, approach);
          catZ = lerp(-1.2, -2.5, approach);
          catHeading = clock < 3.4 ? 160 : -60;
          isCatHopping = clock < 3.4 ? 1 : 0;
        } else if (clock < 12.4) {
          const approach = smoothStepPose(clock, 11, 12.4);
          catX = lerp(3.7, 2.7, approach);
          catZ = lerp(-2.5, -1.5, approach);
          catHeading = approach > 0 ? -140 : -60;
          isCatHopping = approach > 0 ? 1 : 0;
        } else if (clock < 16.8) {
          const tapPhase = (clock - 12.4) % 1.45;
          const pawSwing = tapPhase < 0.7 ? -0.55 * smoothStepPose(tapPhase, 0, 0.7) : -0.55 + 1 * clampUnit((tapPhase - 0.7) / 0.18);
          catX = 2.6;
          catZ =
            -1.75 -
            Math.max(-0.55, Math.min(0.35, pawSwing)) * 1 +
            (tapPhase > 0.95 ? -0.35 * (1 - smoothStepPose(tapPhase, 0.95, 1.45)) + 0.35 : 0) * 0;
          catHeading = 180;
          catNod = 10;
        } else if (clock < 27) {
          catX = 2.6;
          catZ = -1.75;
          catHeading = 0;
          isCatHopping = 0;
        } else {
          const leave = smoothStepPose(clock, 27, 29);
          catX = 2.55;
          catZ = lerp(-1.75, -1.2, leave);
          catHeading = lerp(0, -120, leave);
          isCatHopping = leave < 1 ? 1 : 0;
        }
        const catHop = isCatHopping ? Math.abs(Math.sin(clock * 9)) * 0.03 : 0;
        guideCat.set(
          {
            x: catX,
            z: catZ,
            a: catHeading,
            y: catHop,
          },
          0,
          30 * Math.sin(clock * 2.4),
          clock > 16.8 && clock < 27 ? 0 : catNod,
        );
        const radians = catHeading * DEGREE;
        flagBone.set({
          x: catX + Math.sin(radians) * -0.1,
          y: 0.62 + catHop,
          z: catZ - Math.cos(radians) * 0.1,
          a: -catHeading + 90,
          roll: 5 * Math.sin(clock * 3),
        });
        greyCat.set({}, 25 * Math.sin(clock * 0.6), 30 * Math.sin(clock * 1.8));
        lightGreyCat.set({}, clock > 19 && clock < 30 ? 20 : -20 * Math.sin(clock * 0.5), 30 * Math.sin(clock * 1.5 + 1));
        catEyes.forEach((eyePair, i) =>
          eyePair.set(
            clock > 9 + i && clock < 20 && (clock + i * 0.7) % 2.6 > 0.18
              ? {
                  x: -2.9 + i * 0.42,
                  y: 0.35 + 0.22 * (i % 2),
                  z: -4.75 + 0.24,
                }
              : HIDDEN_PLACE,
          ),
        );
        mouseBubble.show(5.1, 1.1, -2, 1.05 * rampUpDown(clock, 3.4, 3.7, 7, 7.4));
        stuckBubble.show(4.6, 0.95, -2.4, 1.1 * rampUpDown(clock, 10.4, 10.7, 13.4, 13.7));
        tuesdayBubble.show(4.9, 0.95, -1.8, 1.05 * rampUpDown(clock, 17.2, 17.5, 20.4, 20.8));
        dustBubble.show(-3.4, 1.4, -2, 1.05 * rampUpDown(clock, 22.2, 22.5, 25.4, 25.8));
      },
    };
  },
};

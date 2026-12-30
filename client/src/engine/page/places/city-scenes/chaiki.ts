import {
  IRON_BLACK,
  PAINT_WHITE,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cameraPose,
  cityScenesState,
  hashNoise,
  headingFromDelta,
  rightGripAt,
} from './kit.ts';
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
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';

/** подвижная чайка с машущими или сложенными крыльями */
const addSeagull = (scene: Stage, sizeScale = 1.7) => {
  const body = addSceneProp(scene, (painter) => {
    painter.loft(
      [
        [-0.36, 0.015, 0.03],
        [-0.26, 0.05, 0],
        [-0.08, 0.1, -0.01],
        [0.12, 0.105, 0],
        [0.26, 0.07, 0.04],
        [0.34, 0.055, 0.08],
      ].map(([z, radius, y]) => {
        const ring = [];
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * 2 * Math.PI;
          ring.push([Math.cos(angle) * radius, y + Math.sin(angle) * radius, z]);
        }
        return ring;
      }),
      PAINT_WHITE,
      1,
    );
    addSphereShape(painter, 0, 0.1, 0.39, 0.075, PAINT_WHITE, 9);
    addTubePath(
      painter,
      [
        [0, 0.09, 0.44],
        [0, 0.085, 0.55],
        [0, 0.06, 0.58],
      ],
      [0.026, 0.02, 0.008],
      linearColor('#f2a81e'),
      6,
    );
    for (const side of [-1, 1]) {
      addSphereShape(painter, side * 0.055, 0.12, 0.42, 0.014, IRON_BLACK, 5);
    }
    painter.loft(
      [
        [
          [-0.03, 0, -0.3],
          [0.03, 0, -0.3],
          [0.03, 0.015, -0.3],
          [-0.03, 0.015, -0.3],
        ],
        [
          [-0.1, 0, -0.5],
          [0.1, 0, -0.5],
          [0.1, 0.012, -0.5],
          [-0.1, 0.012, -0.5],
        ],
      ],
      PAINT_WHITE,
      1,
    );
    for (const side of [-1, 1]) {
      addTubePath(
        painter,
        [
          [side * 0.04, -0.08, -0.02],
          [side * 0.04, -0.22, 0.02],
        ],
        0.012,
        linearColor('#f2a81e'),
        4,
      );
      painter.box(side * 0.04, -0.235, 0.05, 0.07, 0.015, 0.1, linearColor('#f2a81e'));
    }
  });
  const wings = [1, -1].map((side) =>
    addSceneProp(scene, (painter) => {
      const wingGrey = linearColor('#9aa4ae');
      painter.loft(
        [
          [0.05, 0.13, -0.13, 0],
          [0.35, 0.15, -0.12, 0.05],
          [0.62, 0.1, -0.12, 0.03],
        ].map(([x, leadZ, trailZ, y]) => [
          [side * x, y, leadZ],
          [side * x, y + 0.02, (leadZ + trailZ) / 2],
          [side * x, y, trailZ],
          [side * x, y - 0.012, (leadZ + trailZ) / 2],
        ]),
        wingGrey,
        1,
      );
      painter.loft(
        [
          [0.62, 0.1, -0.12, 0.03],
          [0.98, -0.06, -0.14, -0.02],
        ].map(([x, leadZ, trailZ, y]) => [
          [side * x, y, leadZ],
          [side * x, y + 0.015, (leadZ + trailZ) / 2],
          [side * x, y, trailZ],
          [side * x, y - 0.01, (leadZ + trailZ) / 2],
        ]),
        IRON_BLACK,
        1,
      );
    }),
  );
  return {
    set(placement: Placement, flapAngle = 0, isFolded = 0) {
      if (placement === HIDDEN_PLACE) {
        body.set(HIDDEN_PLACE);
        wings.forEach((wing) => wing.set(HIDDEN_PLACE));
        return;
      }
      body.set({
        ...placement,
        scale: sizeScale,
      });
      wings.forEach((wing, i) => {
        const side = i ? -1 : 1;
        wing.set(
          isFolded
            ? {
                x: placement.x,
                y: placement.y! + 0.09 * sizeScale,
                z: placement.z,
                a: (placement.a || 0) + side * 76,
                roll: -side * 14,
                scale: [sizeScale * 0.62, sizeScale, sizeScale],
              }
            : {
                ...placement,
                y: placement.y! + 0.05 * sizeScale,
                roll: side * flapAngle,
                scale: sizeScale,
              },
        );
      });
    },
  };
};

export const chaikiScene: Scene = {
  id: 'chaiki',
  title: 'Чайки унесли шаверму',
  words: ['чайка', 'шаверма', 'стрелка', 'биржевая площадь', 'промоутер', 'ограбление'],
  x: -552.5,
  y: 458,
  yaw: 212,
  cameraView: [2.6, 9.8, 1.5, 0, 10],
  clear: 8,
  near: 46,
  size: 34,
  note: 'Стрелка Васильевского. Чайки здесь берут шаверму целиком, вместе с человеком.',
  build(scene) {
    const lavashColor = linearColor('#e8c48a');
    const toastColor = linearColor('#c98f4a');
    const promoter = scene.man({
      x: 0,
      z: 0,
      top: '#c8302a',
      pants: '#22304a',
      shoes: '#f4f4f2',
      solid: false,
    });
    scene.mesh(
      {
        man: promoter,
        hold: 'hip',
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.62,
          0,
          [
            [0.22, 0],
            [0.34, 0.12],
            [0.47, 0.75],
            [0.55, 1.3],
            [0.6, 1.75],
            [0.54, 1.78],
            [0.4, 1.66],
          ],
          lavashColor,
          18,
        );
        painter.loft(
          Array.from(
            {
              length: 7,
            },
            (unused, i) => {
              const ring = [];
              const t = i / 6;
              for (let i2 = 0; i2 < 26; i2++) {
                const angle = (i2 / 26) * 2 * Math.PI;
                const crinkle = (i2 % 2 ? 0.012 : -0.012) + 0.012 * Math.sin(i2 * 2.3 + i * 3);
                ring.push([
                  Math.cos(angle) * (lerp(0.25, 0.545, Math.sqrt(t)) + crinkle),
                  -0.66 + t * (0.86 + 0.16 * Math.sin(angle + 1)),
                  Math.sin(angle) * (lerp(0.25, 0.545, Math.sqrt(t)) + crinkle),
                ]);
              }
              return ring;
            },
          ),
          linearColor('#a9b3bb', 0.1),
          1,
        );
        addTubePath(
          painter,
          [
            [-0.42, 0.2, 0.36],
            [-0.1, 0.62, 0.545],
            [0.3, 0.98, 0.5],
          ],
          0.022,
          toastColor,
          5,
        );
        for (let i = 0; i < 26; i++) {
          const angle = i * 2.4;
          const y = 0.72 + hashNoise(i) * 0.4;
          addSphereShape(
            painter,
            Math.cos(angle) * 0.575,
            y,
            Math.sin(angle) * 0.575,
            0.03 + 0.03 * hashNoise(i, 2),
            toastColor,
            5,
            0.8,
            0.5,
          );
        }
        for (let i = 0; i < 30; i++) {
          const angle = i * 2.4;
          const radius = 0.5 * Math.sqrt(hashNoise(i, 3));
          const color = ['#4fa83a', '#d8362a', '#8a4a24', '#f6efe0', '#6fc04a', '#a85a2a'][i % 6];
          addSphereShape(
            painter,
            Math.cos(angle) * radius,
            1.12 + 0.16 * hashNoise(i, 4),
            Math.sin(angle) * radius,
            0.11 + 0.05 * hashNoise(i, 5),
            linearColor(color),
            6,
            0.8,
          );
        }
        addSphereShape(painter, 0, 0.66, 0.42, 0.21, linearColor('#f0c4a0'), 14, 1.1, 0.8);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.075, 0.71, 0.565, 0.034, PAINT_WHITE, 7);
          addSphereShape(painter, side * 0.075, 0.71, 0.595, 0.018, IRON_BLACK, 6);
          painter.box(side * 0.078, 0.77, 0.56, 0.07, 0.016, 0.02, IRON_BLACK);
        }
        addSphereShape(painter, 0, 0.57, 0.56, 0.055, linearColor('#5a1414'), 8, 1, 0.5);
      },
    );
    const gullCount = 5;
    const gulls = Array.from(
      {
        length: gullCount,
      },
      () => addSeagull(scene, 1.9),
    );
    const gullCords = gulls.map(() => addStretchRod(scene, linearColor('#f4f0e2'), 0.012, 4));
    const vendor = scene.man({
      x: 3.3,
      z: 0.9,
      a: -60,
      top: '#2f8fd8',
      pants: '#33363c',
      fat: 0.5,
      beard: 1,
      hair: '#5a3a1a',
      height: 1.8,
    });
    const filmingGirl = scene.man({
      x: -3.4,
      z: 0.4,
      a: 60,
      phone: 1,
      isFemale: 1,
      long: 1,
      top: '#f2c21a',
      coat: 1,
      hair: '#3a2414',
      height: 1.68,
    });
    const shawarma = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.2,
        0,
        [
          [0.05, 0],
          [0.075, 0.2],
          [0.085, 0.42],
          [0.05, 0.43],
        ],
        lavashColor,
        10,
      );
      painter.cylinder(
        0,
        -0.21,
        0,
        [
          [0.056, 0],
          [0.082, 0.2],
          [0.083, 0.24],
        ],
        linearColor('#dfe4e8', 0.1),
        10,
      );
      for (let i = 0; i < 7; i++) {
        addSphereShape(
          painter,
          Math.cos(i) * 0.05,
          0.23,
          Math.sin(i) * 0.05,
          0.035,
          linearColor(['#4fa83a', '#d8362a', '#8a4a24'][i % 3]),
          5,
        );
      }
    });
    scene.mesh(
      {
        x: 4.6,
        z: -1.6,
        a: -24,
      },
      (painter) => {
        painter.box(0, 0, 0, 2.3, 1.05, 0.8, linearColor('#c8302a'));
        painter.box(0, 1.05, 0, 2.5, 0.07, 0.95, linearColor('#f4f2ea'));
        for (const side of [-1, 1]) {
          painter.box(side * 1.1, 1.1, -0.35, 0.07, 1.5, 0.07, IRON_BLACK);
        }
        for (let i = 0; i < 8; i++) {
          painter.loft(
            [
              [-1.3 + i * 0.325, 2.75, -0.5],
              [-1.3 + i * 0.325, 2.35, 0.85],
            ].map(([x, y, z]) => [
              [x, y, z],
              [x + 0.325, y, z],
              [x + 0.325, y + 0.05, z],
              [x, y + 0.05, z],
            ]),
            linearColor(i % 2 ? '#ffffff' : '#c8302a'),
            1,
          );
        }
        painter.cylinder(
          -0.6,
          1.1,
          0,
          [
            [0.1, 0],
            [0.24, 0.2],
            [0.27, 0.6],
            [0.12, 0.85],
          ],
          linearColor('#a8602a'),
          12,
        );
      },
    );
    addSignPanel(
      scene,
      {
        x: 4.6 - 0.17,
        y: 0.28,
        z: -1.6 + 0.385,
        a: -24,
      },
      2.1,
      0.55,
      'ШАВЕРМА',
      {
        background: '#c8302a',
        textColor: '#ffffff',
      },
    );
    const flyers = addPropSet(scene, 18, (painter) => painter.box(0, 0, 0, 0.2, 0.012, 0.28, linearColor('#fff3c0')));
    const feathers = addPropSet(scene, 14, (painter) => {
      painter.loft(
        [
          [
            [-0.03, 0, -0.16],
            [0.03, 0, -0.16],
            [0, 0.01, -0.16],
          ],
          [
            [-0.045, 0, 0.02],
            [0.045, 0, 0.02],
            [0, 0.012, 0.02],
          ],
          [
            [0, 0, 0.17],
            [0, 0, 0.17],
            [0, 0, 0.17],
          ],
        ],
        PAINT_WHITE,
      );
    });
    const dustPuffs = addPropSet(scene, 10, (painter) => addSphereShape(painter, 0, 0, 0, 0.26, linearColor('#cfc8ba'), 7));
    const sellBubble = createThoughtSign(scene, 'Шаверма! Сочная!', 2.7);
    const itBubble = createThoughtSign(scene, 'ОНО.', 1.4);
    const notTastyBubble = createThoughtSign(scene, 'Я НЕВКУСНЫЙ!!!', 3);
    const paddingBubble = createThoughtSign(scene, 'Тьфу. Синтепон', 2.6);
    const reliefBubble = createThoughtSign(scene, 'Уф. Пронесло', 2.3);
    const realOneBubble = createThoughtSign(
      scene,
      `\u0410 \u043C\u043E\u044F-\u0442\u043E
\u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0430\u044F\u2026`,
      2.3,
    );
    const liftTime = 6.6;
    const dropTime = 13.6;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 26);
        const time = Math.max(0, sceneTime);
        const liftProgress = smoothStepPose(time, liftTime, 9.4);
        const isAirborne = time > liftTime && time < dropTime;
        let promoterX = 0;
        let promoterY = 0;
        const promoterZ = 0;
        let swing = 0;
        let pose;
        const maxHeight = 3.3;
        const flightXAt = (t: number) => 1.5 * Math.sin((t - liftTime) * 1.05) * smoothStepPose(t, liftTime, 9.4);
        const sinceDrop = time - dropTime;
        if (isAirborne) {
          promoterX = flightXAt(time);
          promoterY = maxHeight * liftProgress + 0.22 * Math.sin(time * 6.2) * liftProgress;
          swing = 13 * Math.sin(time * 2.6) * liftProgress;
          pose = {
            ...namedPoses.stand,
            free: 1,
            leftArm: [150 + 26 * Math.sin(time * 13), 50, 0],
            rightArm: [150 - 26 * Math.sin(time * 13), 50, 0],
            leftElbow: 20,
            rightElbow: 20,
            leftLeg: [44 * Math.sin(time * 11), 8],
            rightLeg: [-44 * Math.sin(time * 11), 8],
            leftKnee: 30 + 26 * Math.sin(time * 11),
            rightKnee: 30 - 26 * Math.sin(time * 11),
            roll: swing,
          };
        } else if (sinceDrop >= 0 && time < 21) {
          const dropX = flightXAt(dropTime);
          const fallDuration = Math.sqrt((2 * maxHeight) / 9.8);
          promoterX = dropX;
          if (sinceDrop < fallDuration) {
            promoterY = maxHeight - 4.9 * sinceDrop * sinceDrop;
          } else {
            let bounceTime = sinceDrop - fallDuration;
            let bounceSpeed = 4.6;
            promoterY = 0;
            for (let i = 0; i < 4; i++) {
              const hopDuration = (2 * bounceSpeed) / 9.8;
              if (bounceTime < hopDuration) {
                promoterY = bounceSpeed * bounceTime - 4.9 * bounceTime * bounceTime;
                break;
              }
              bounceTime -= hopDuration;
              bounceSpeed *= 0.52;
            }
          }
          const flop = smoothStepPose(sinceDrop, fallDuration, fallDuration + 0.5);
          const getUp = smoothStepPose(time, 17.6, 18.8);
          promoterX = lerp(dropX, 0, smoothStepPose(time, 18.8, 20.6));
          pose = {
            ...namedPoses.stand,
            free: sinceDrop < 4,
            tilt: -84 * flop * (1 - getUp),
            dy: 0.42 * flop * (1 - getUp),
            leftArm: [60, 70, 0],
            rightArm: [60, 70, 0],
            leftLeg: [16, 14],
            rightLeg: [10, 14],
            leftKnee: 10,
            rightKnee: 10,
            roll: swing * (1 - flop) * 0,
          };
        } else {
          pose =
            time > liftTime - 1.4 && time <= liftTime
              ? {
                  ...namedPoses.stand,
                  leftArm: [30, 60, 0],
                  rightArm: [30, 60, 0],
                  leftElbow: 90,
                  rightElbow: 90,
                }
              : {
                  ...namedPoses.stand,
                  leftArm: [60 + 30 * Math.sin(time * 4), 66, 0],
                  rightArm: [60 - 30 * Math.sin(time * 4), 66, 0],
                  leftElbow: 30,
                  rightElbow: 30,
                  roll: 6 * Math.sin(time * 4),
                  leftLeg: [8 * Math.sin(time * 4), 4],
                  rightLeg: [-8 * Math.sin(time * 4), 4],
                };
        }
        promoter.at(promoterX, promoterZ, time < liftTime ? 18 * Math.sin(time * 1.2) : isAirborne ? 20 * Math.sin(time * 0.8) : 0);
        promoter.y = promoterY + (pose.dy || 0) * 0;
        promoter.pose(pose);
        const harnessX = promoterX - Math.sin(swing * DEGREE) * 1.8;
        const harnessY = promoterY + 2.2;
        const sinceTheft = time - 19.6;
        const vendorHand = vendor.hand('R');
        gulls.forEach((gull, i) => {
          const angle = (i / gullCount) * 2 * Math.PI + 0.5;
          const arriveTime = 1.4 + i * 0.55;
          const perchX = Math.cos(angle) * 2.5;
          const perchZ = Math.sin(angle) * 1.7 + 0.1;
          const gripX = Math.cos(angle) * 0.95;
          const gripZ = Math.sin(angle) * 0.8;
          const takeoffTime = liftTime - 0.9;
          let x;
          let y;
          let z;
          let heading;
          let flap = 42 * Math.sin(time * 15 + i);
          let isFolded = 0;
          const startX = -7 + i * 3.2;
          if (time < arriveTime) {
            const approach = smoothStepPose(time, arriveTime - 1.4, arriveTime);
            x = lerp(startX * 1.4, perchX, approach);
            y = lerp(8, 0.42, approach);
            z = lerp(-9, perchZ, approach);
            heading = headingFromDelta(perchX - startX * 1.4, perchZ + 9);
          } else if (time < takeoffTime) {
            x = perchX;
            y = 0.42;
            z = perchZ;
            heading = headingFromDelta(-perchX, -perchZ) + (time < 4.6 ? 30 * Math.sin(time * 1.3 + i) : 0);
            isFolded = 1;
          } else if (time < dropTime) {
            const grabProgress = smoothStepPose(time, takeoffTime, liftTime);
            x = lerp(perchX, harnessX + gripX, grabProgress);
            z = lerp(perchZ, gripZ, grabProgress);
            y = lerp(0.42, harnessY + 0.62 + 0.12 * Math.sin(time * 9 + i), grabProgress);
            heading = lerp(0, 1, grabProgress) ? headingFromDelta(harnessX + gripX - x + Math.cos(time), 1) : 0;
            heading = 30 * Math.sin(time * 0.7) + (i - 2) * 10;
            flap = 48 * Math.sin(time * 19 + i * 1.1);
          } else if (time < 19.6) {
            const scatter = smoothStepPose(sinceDrop, 0, 2.2);
            const orbitAngle = angle + sinceDrop * 1;
            x = lerp(harnessX + gripX, Math.cos(orbitAngle) * 4.2, scatter);
            z = lerp(gripZ, Math.sin(orbitAngle) * 2.6 - 1, scatter);
            y = lerp(maxHeight + 2.8, 5.4 + 0.5 * Math.sin(sinceDrop * 2 + i), scatter);
            heading = headingFromDelta(-Math.sin(orbitAngle), Math.cos(orbitAngle));
            flap = 22 * Math.sin(time * 8 + i);
          } else {
            const gather = smoothStepPose(sinceTheft, i * 0.12, 1 + i * 0.12);
            const angle2 = angle + 6;
            if (gather < 1) {
              x = lerp(Math.cos(angle2) * 4.2, vendorHand.x + (i - 2) * 0.22, gather);
              z = lerp(Math.sin(angle2) * 2.6 - 1, vendorHand.z, gather);
              y = lerp(5.4, vendorHand.y + 0.5, gather);
              heading = headingFromDelta(vendorHand.x - x, vendorHand.z - z + 0.01);
            } else {
              const escapeTime = sinceTheft - 1 - i * 0.12;
              x = 3 + (i - 2) * 0.4 + escapeTime * 2.6;
              z = 0.9 - escapeTime * 3.4;
              y = 1.6 + escapeTime * 2.6;
              heading = headingFromDelta(2.6, -3.4);
              if (y > 16) {
                gull.set(HIDDEN_PLACE);
                gullCords[i].set(null);
                return;
              }
            }
            flap = 50 * Math.sin(time * 20 + i);
          }
          gull.set(
            {
              x,
              y,
              z,
              a: -heading,
              pitch: 0,
            },
            flap,
            isFolded,
          );
          gullCords[i].set(time > liftTime - 0.1 && time < dropTime ? [x, y - 0.4, z] : null, [
            harnessX + gripX * 0.5,
            harnessY - 0.1,
            gripZ * 0.5,
          ]);
        });
        flyers.forEach((flyer, i) => {
          const age = time - liftTime - 0.1 - hashNoise(i) * 0.5;
          const speed = 2 + hashNoise(i, 2) * 2.4;
          const y = 1.1 + speed * age - 1.4 * age * age;
          flyer.set(
            age > 0 && time < 20
              ? {
                  x: (hashNoise(i, 3) - 0.5) * 3.6 * Math.min(1, age * 0.7) + 0.2 * Math.sin(age * 5 + i) * (y > 0.03 ? 1 : 0),
                  y: Math.max(0.02, y),
                  z: (hashNoise(i, 4) - 0.3) * 2.4 * Math.min(1, age * 0.7),
                  pitch: y > 0.03 ? age * 200 : 0,
                  a: i * 50,
                }
              : HIDDEN_PLACE,
          );
        });
        feathers.forEach((feather, i) => {
          const age = (time > dropTime - 1 ? time - dropTime + 1 : -1) - hashNoise(i) * 1.2;
          const y = 6.4 - age * 1.3;
          feather.set(
            age > 0 && y > 0
              ? {
                  x: 1 + (hashNoise(i, 2) - 0.5) * 3 + 0.4 * Math.sin(age * 3 + i),
                  y,
                  z: (hashNoise(i, 3) - 0.5) * 2,
                  a: age * 90,
                  pitch: 40 * Math.sin(age * 3),
                  scale: 1.5,
                }
              : HIDDEN_PLACE,
          );
        });
        dustPuffs.forEach((puff, i) => {
          const age = sinceDrop - 0.98;
          const angle = (i / 10) * 2 * Math.PI;
          const radius = 0.4 + 1.8 * (1 - Math.exp(-age * 3));
          puff.set(
            age > 0 && age < 1.2
              ? {
                  x: flightXAt(dropTime) + Math.cos(angle) * radius,
                  y: 0.15 + age * 0.4,
                  z: Math.sin(angle) * radius * 0.8,
                  scale: (1 - age / 1.2) * (0.6 + age),
                }
              : HIDDEN_PLACE,
          );
        });
        const isStealing = sinceTheft > 1.05;
        shawarma.set(
          isStealing
            ? sinceTheft < 8
              ? ((flightTime) =>
                  flightTime > 5
                    ? HIDDEN_PLACE
                    : {
                        x: 3 + flightTime * 2.6,
                        y: 1.25 + flightTime * 2.6,
                        z: 0.9 - flightTime * 3.4,
                        roll: 40 * Math.sin(flightTime * 6),
                      })(sinceTheft - 1.24)
              : {
                  x: vendorHand.x,
                  y: vendorHand.y + 0.05,
                  z: vendorHand.z,
                }
            : {
                x: vendorHand.x,
                y: vendorHand.y + 0.05,
                z: vendorHand.z,
              },
        );
        vendor.at(3.3, 0.9, isStealing && time < 25 ? 130 : -60).pose(
          time > liftTime && time < 19
            ? composePose('relax', rightGripAt(-0.13, 1.22, 0.28), 0, {
                head: [isAirborne ? -34 : 0, 0, 0],
              })
            : isStealing && time < 24.6
              ? composePose('relax', handPoses.raisedHand, handPoses.toLeftHand(handPoses.raisedHand), {
                  head: [-20, 0, 0],
                })
              : ((bite) =>
                  composePose(
                    'relax',
                    rightGripAt(-0.13 + 0.1 * bite, 1.22 + 0.24 * bite, 0.28 - 0.06 * bite),
                    handPoses.toLeftHand(handPoses.jacketPocketGrip),
                    {
                      head: [6 * bite, 0, 0],
                    },
                  ))(rampUpDown(time % 3, 0.4, 0.7, 1.2, 1.6)),
        );
        filmingGirl.pose(
          isAirborne
            ? {
                ...cameraPose(0.08),
                head: [-20, 0, 0],
              }
            : time > dropTime && time < 16
              ? composePose('phone', 0, handPoses.toLeftHand(handPoses.handOnCheek), {
                  head: [-6, 0, 0],
                })
              : namedPoses.phone,
        );
        sellBubble.show(0, 2.45, 0.3, rampUpDown(time, 0.4, 0.7, 3.8, 4.1));
        itBubble.show(-2.3, 1.1, 1.6, 1.3 * rampUpDown(time, 4.5, 4.7, 6.1, 6.3));
        notTastyBubble.show(harnessX + 0.2, harnessY + 1.15, 1.5, 1.35 * rampUpDown(time, 8, 8.3, 12.2, 12.5));
        paddingBubble.show(3.7, 3.9, 0.3, 1.25 * rampUpDown(time, 12.6, 12.8, 15.2, 15.5));
        reliefBubble.show(promoterX, 2.4, 0.4, rampUpDown(time, 18.6, 18.9, 22, 22.3));
        realOneBubble.show(3.3, 2.35, 1, rampUpDown(time, 21.4, 21.7, 24.4, 24.7));
      },
    };
  },
};

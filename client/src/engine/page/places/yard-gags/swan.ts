// @ts-nocheck
import {
  attachToHand,
  createPropBone,
  getShowWindow,
  hideBone,
  inkBlack,
  lerpHeading,
  mirrorGrip,
  paperWhite,
  placeBone,
  placeMan,
  relaxPose,
  throwBone,
  walkRoute,
  warpLoopTime,
  woodBrown,
} from '../gag-kit.ts';
import { addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, Stage } from '../scene-engine/stage.ts';

/** лебедь из автомобильной покрышки на кости */
const createTireSwan = (stage: Stage, color = '#f3f2ec') =>
  createPropBone(stage, (mesh) => {
    const paint = linearColor(color, 0.08);
    const rubber = linearColor('#1e1f22');
    const beakRed = linearColor('#d8452f', 0.1);
    mesh.loft(
      Array.from(
        {
          length: 9,
        },
        (element, i) => {
          const angle = (i / 8 - 0.5) * 2.7;
          const y = 0.62 - Math.cos(angle) * 0.62;
          const z = Math.sin(angle) * 0.72;
          return [
            [-0.17, y, z],
            [0.17, y, z],
            [0.15, y + 0.07, z * 0.92],
            [-0.15, y + 0.07, z * 0.92],
          ];
        },
      ),
      paint,
      1,
    );
    for (const side of [-1, 1]) {
      mesh.loft(
        [
          [0.34, 0.05],
          [0.12, 0.3],
          [-0.2, 0.55],
          [-0.62, 0.86],
          [-0.95, 0.98],
        ].map(([z, y], i) => {
          const thickness = [0.16, 0.4, 0.52, 0.42, 0.05][i];
          return [
            [side * 0.18, y + 0.1, z],
            [side * (0.34 + 0.03 * i), y + 0.16, z],
            [side * (0.36 + 0.04 * i), y + 0.16 + thickness * 0.6, z],
            [side * 0.24, y + 0.1 + thickness * 0.7, z],
          ];
        }),
        paint,
        1,
      );
    }
    addSphereShape(mesh, 0, 0.4, -0.02, 0.4, paint, 12, 0.78, 0.86, 1.75);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 8 - 0.5) * 2.5;
      mesh.box(0, 0.57 - Math.cos(angle) * 0.62, Math.sin(angle) * 0.74, 0.3, 0.05, 0.1, rubber);
    }
    addTubePath(
      mesh,
      [
        [0, 0.18, 0.58],
        [0, 0.55, 0.86],
        [0, 0.95, 0.82],
        [0, 1.28, 0.62],
        [0, 1.52, 0.66],
        [0, 1.56, 0.86],
      ],
      [0.12, 0.1, 0.085, 0.08, 0.085, 0.085],
      paint,
      9,
    );
    addSphereShape(mesh, 0, 1.55, 0.88, 0.12, paint, 10, 0.9, 0.9, 1.15);
    mesh.loft(
      [
        [
          [-0.05, 1.5, 0.97],
          [0.05, 1.5, 0.97],
          [0.05, 1.57, 0.97],
          [-0.05, 1.57, 0.97],
        ],
        [
          [-0.02, 1.44, 1.2],
          [0.02, 1.44, 1.2],
          [0.02, 1.47, 1.2],
          [-0.02, 1.47, 1.2],
        ],
      ],
      beakRed,
      1,
    );
    for (const side of [-1, 1]) {
      addSphereShape(mesh, side * 0.09, 1.6, 0.93, 0.028, inkBlack, 6);
      mesh.box(side * 0.045, 1.55, 0.98, 0.05, 0.05, 0.05, inkBlack);
    }
  });

/** сценка «Лебедь из шины уплыл» по весенней луже */
export const swanGag: Scene = {
  id: 'lebed',
  title: 'Лебедь из шины уплыл',
  words: 'лебедь шина покрышка лужа весна двор дворник',
  x: -3951,
  y: -11110,
  yaw: 48,
  pad: [12.4, 7, 0.4, 0.3, 1],
  clear: 10,
  near: 28,
  r: 30,
  cameraView: [0, 10.6, 0, 0, 4],
  note: 'Стоял в клумбе с 1994 года. Дождался большой воды',
  build(stage) {
    const puddleWater = linearColor('#33474f', 0.14);
    const mud = linearColor('#4a3b2c');
    const stemGreen = linearColor('#4f6b35');
    stage.mesh({}, (ground) => {
      const addPuddleBlob = (scale: number, y: number, color: number[]) => {
        const rim = [];
        for (let i = 0; i < 40; i++) {
          const angle = (i / 40) * 2 * Math.PI;
          const radius = scale * (1 + 0.07 * Math.sin(angle * 3 + 1) + 0.05 * Math.sin(angle * 5));
          rim.push([0.4 + Math.cos(angle) * radius * 5.4, y, 0.3 + Math.sin(angle) * radius * 2.9]);
        }
        ground.loft([rim, rim.map((point) => [0.4, y + 0.002, 0.3])], color);
      };
      addPuddleBlob(1.1, 0.03, mud);
      addPuddleBlob(1, 0.05, puddleWater);
      ground.cylinder(
        -6.9,
        0,
        0,
        [
          [1.05, 0],
          [0.95, 0.16],
          [0, 0.24],
        ],
        linearColor('#3a2b20'),
        18,
      );
      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * 2 * Math.PI;
        ground.cylinder(
          -6.9 + Math.cos(angle) * 1.02,
          0,
          Math.sin(angle) * 1.02,
          [
            [0.17, 0],
            [0.17, 0.16],
            [0.1, 0.2],
            [0, 0.2],
          ],
          linearColor(i % 2 ? '#f2be2c' : '#2f8fc4'),
          7,
        );
      }
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.9 + 2.4;
        ground.cylinder(
          -6.9 + Math.cos(angle) * 0.75,
          0.16,
          Math.sin(angle) * 0.7,
          [
            [0.015, 0],
            [0.015, 0.3],
          ],
          stemGreen,
          4,
        );
        addSphereShape(
          ground,
          -6.9 + Math.cos(angle) * 0.75,
          0.5,
          Math.sin(angle) * 0.7,
          0.08,
          linearColor(i % 2 ? '#e0508a' : '#f2be2c'),
          7,
        );
      }
    });
    const swan = createTireSwan(stage);
    const cygnets = [0, 1, 2, 3].map(() => createTireSwan(stage, '#d9d6cc'));
    const janitor = stage.man({
      top: '#c96a1f',
      vest: '#d8e000',
      stripe: '#dddddd',
      pants: '#2b3040',
      shoes: '#1f3a2a',
      hat: 'none',
      beard: 1,
      fat: 0.4,
      rightHandPose: 1,
      solid: false,
    });
    const granny = stage.man({
      x: 4.3,
      z: -3.5,
      a: -14,
      isFemale: 1,
      height: 1.55,
      top: '#6a4a7a',
      coat: 2,
      hat: 'hood',
      hatc: '#d8c8b0',
    });
    const beanie = createPropBone(stage, (mesh) =>
      mesh.loft(
        [ellipseRing(0, 0, 0, 0.1, 0.12), ellipseRing(0.09, 0, 0, 0.1, 0.12), ellipseRing(0.17, 0, 0, 0.04, 0.05)],
        linearColor('#8c1c1c'),
        1,
      ),
    );
    const broom = createPropBone(stage, (mesh) => {
      mesh.cylinder(
        0,
        0,
        0,
        [
          [0.018, 0],
          [0.018, 1.7],
        ],
        woodBrown,
        6,
      );
      mesh.cylinder(
        0,
        1.65,
        0,
        [
          [0.02, 0],
          [0.14, 0.12],
          [0.27, 0.45],
        ],
        linearColor('#c9d2d4'),
        10,
      );
    });
    const handkerchief = createPropBone(stage, (mesh) => mesh.box(0, 0, 0, 0.3, 0.24, 0.012, paperWhite));
    const splashDrops = Array.from(
      {
        length: 16,
      },
      () => createPropBone(stage, (mesh) => addSphereShape(mesh, 0, 0, 0, 0.05, linearColor('#cfe3ea', 0.1), 6)),
    );
    const ripples = Array.from(
      {
        length: 7,
      },
      () =>
        createPropBone(stage, (mesh) => {
          for (let i = 0; i < 24; i++) {
            const angle = (i / 24) * 2 * Math.PI;
            const nextAngle = ((i + 1) / 24) * 2 * Math.PI;
            const rippleColor = linearColor('#a9c6d2', 0.1);
            mesh.loft(
              [
                [
                  [Math.cos(angle), 0, Math.sin(angle)],
                  [Math.cos(angle) * 0.93, 0, Math.sin(angle) * 0.93],
                  [Math.cos(angle) * 0.93, 0.004, Math.sin(angle) * 0.93],
                ],
                [
                  [Math.cos(nextAngle), 0, Math.sin(nextAngle)],
                  [Math.cos(nextAngle) * 0.93, 0, Math.sin(nextAngle) * 0.93],
                  [Math.cos(nextAngle) * 0.93, 0.004, Math.sin(nextAngle) * 0.93],
                ],
              ],
              rippleColor,
            );
          }
        }),
    );
    const paintedBubble = createThoughtSign(
      stage,
      `\u041A\u0443\u0434\u0430?! \u042F \u0442\u0435\u0431\u044F
\u0441\u0430\u043C \u043A\u0440\u0430\u0441\u0438\u043B!`,
      2.5,
    );
    const letGoBubble = createThoughtSign(
      stage,
      `\u041E\u0442\u043F\u0443\u0441\u0442\u0438 \u0435\u0433\u043E,
\u0421\u0435\u0440\u0451\u0436\u0430`,
      2.3,
    );
    const springBubble = createThoughtSign(stage, 'Весной вернётся', 2.6);
    const getSwimPoint = (progress: number) => {
      const waypoints = [
        [-6.9, 0, 0.16],
        [-4.9, 0.2, 0.12],
        [-2.6, 1.4, -0.12],
        [0.8, 1.75, -0.12],
        [4, 0.9, -0.12],
        [4.3, -0.5, -0.12],
        [1.4, -1.35, -0.12],
        [-2, -1.1, -0.12],
        [-4.7, -0.2, 0.1],
        [-6.9, 0, 0.16],
      ];
      const segmentCount = waypoints.length - 1;
      const scaled = clampUnit(progress) * segmentCount;
      const segment = Math.min(segmentCount - 1, scaled | 0);
      const t = scaled - segment;
      const getWaypoint = (i: number) => waypoints[Math.max(0, Math.min(segmentCount, i))];
      return [0, 1, 2].map((axis) => {
        const p0 = getWaypoint(segment - 1)[axis];
        const p1 = getWaypoint(segment)[axis];
        const p2 = getWaypoint(segment + 1)[axis];
        const p3 = getWaypoint(segment + 2)[axis];
        return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
      });
    };
    const placeSwan = (bone: Bone, progress: number, scale, time: number) => {
      const point = getSwimPoint(progress);
      const ahead = getSwimPoint(progress + 0.004);
      const isAfloat = point[2] < -0.05;
      placeBone(
        bone,
        point[0],
        point[2] + (isAfloat ? 0.03 * Math.sin(time * 2.6 + scale * 9) : 0),
        point[1],
        lerpHeading(
          42,
          (Math.atan2(ahead[0] - point[0], ahead[1] - point[1]) / Math.PI) * 180,
          smoothStepPose(progress, 0, 0.05) * (1 - smoothStepPose(progress, 0.95, 1)),
        ),
        isAfloat ? 2.5 * Math.sin(time * 2.2 + scale * 5) : 0,
        isAfloat ? 3 * Math.sin(time * 1.7) : 0,
        scale,
      );
    };
    const broomGrip = handPoses.grip(0, [-0.27, 1.06, 0.27], [-0.05, 0.95, -0.18], [1, 0, 0.15]);
    const raisedBroomGrip = handPoses.grip(0, [-0.36, 1.46, 0.36], [-0.12, 0.9, 0.35], [0.95, 0.1, 0.1], [-1, -0.6, -0.1]);
    const carryPose = {
      ...relaxPose,
      rightGrip: {
        ...broomGrip,
        handPoint: [-0.23, 1.12, 0.24],
      },
      leftGrip: handPoses.crossedArmLeft,
    };
    return {
      tick(realTime: number) {
        const time = warpLoopTime(realTime, 1.3, 1.5, 7, 30);
        const swimProgress = time < 1.6 ? 0 : time < 26 ? (time - 1.6) / 24.4 : 1;
        placeSwan(swan, smoothStepPose(swimProgress, 0, 1) * 0.35 + swimProgress * 0.65, 1.25, time);
        cygnets.forEach((cygnet, i) => {
          const sinceStart = time - 3 - i * 0.75;
          placeBone(cygnet, -7.35 + 0.38 * i, 0.17, 0.62 * (i % 2 ? 1 : -1), 100, 0, 0, 0.36);
          if (sinceStart > 0 && time < 27.4) {
            placeSwan(cygnet, clampUnit(sinceStart / 24.2), 0.4, time + i);
          }
        });
        ripples.forEach((ripple, i) => {
          const age = (time * 0.45 + i / 7) % 1;
          const emitTime = time - age / 0.45;
          const emitProgress = emitTime < 1.6 ? 0 : (emitTime - 1.6) / 24.4;
          const point = getSwimPoint(smoothStepPose(emitProgress, 0, 1) * 0.35 + emitProgress * 0.65);
          if (point[2] < -0.05 && time > 4) {
            placeBone(ripple, point[0], 0.06, point[1], 0, 0, 0, 0.35 + 1.1 * age);
          } else {
            hideBone(ripple);
          }
        });
        const grabTime = 7.2;
        const isStruggling = time > grabTime && time < 19.5;
        if (time < grabTime) {
          walkRoute(
            janitor,
            time,
            [
              [0, -7.6, 3.2, 140],
              [2.4, -7.6, 3.2, 140],
              [4.6, -4.2, 3.75],
              [6.6, -1.2, 3.45, 175],
              [grabTime, -0.9, 2.9],
            ],
            {
              ...relaxPose,
              rightGrip: broomGrip,
              head: [0, 20, 0],
            },
            {
              strideAmount: 1.3,
              carry: {
                ...relaxPose,
                rightGrip: broomGrip,
              },
            },
          );
        } else if (isStruggling) {
          const lunge = smoothStepPose(time, grabTime, grabTime + 0.35);
          const retreat = smoothStepPose(time, 17.6, 19.3);
          placeMan(
            janitor,
            lerp(lerp(-0.9, -0.6, lunge), -1.1, retreat),
            lerp(lerp(2.9, 1.75, lunge), 2.9, retreat),
            lerp(185, -10, smoothStepPose(time, 9.4, 10.2)),
            lerp(0, -1.1, lunge) * (1 - retreat) + 0.02 * Math.sin(time * 3),
          ).pose({
            ...relaxPose,
            leftArm: [lerp(110, 70, retreat), 50, 0],
            rightGrip: raisedBroomGrip,
            leftElbow: 20 + 20 * Math.sin(time * 4),
            head: [-10, 30 * Math.sin(time * 1.1), 0],
            free: 1,
          });
        } else {
          walkRoute(
            janitor,
            time,
            [
              [19.5, -1.1, 2.9, -10],
              [21.4, -1.1, 2.95, -10],
              [24.6, -6.2, 3.6],
              [25.8, -7.6, 3.2, 140],
            ],
            {
              ...carryPose,
              leftKnee: 4 + 5 * Math.abs(Math.sin(time * 22)),
            },
            {
              carry: carryPose,
            },
          );
        }
        splashDrops.forEach((drop, i) => {
          const angle = i * 2.4;
          throwBone(
            drop,
            [-0.7, 0.1, 2.1],
            [Math.cos(angle) * (1 + (i % 3) * 0.6), 3.4 + (i % 5) * 0.7, Math.sin(angle) * (0.8 + (i % 2))],
            time - grabTime - 0.18,
            1 + 0.5 * (i % 3),
          );
        });
        const drift = smoothStepPose(time, 8, 17);
        if (time < grabTime + 0.2) {
          const head = janitor.head();
          placeBone(beanie, head.x, head.y + 0.02, head.z, janitor.a);
        } else if (time < 25.8) {
          placeBone(
            beanie,
            lerp(-0.6, 3.6, drift),
            time < grabTime + 0.7 ? 0.3 + 1.6 * Math.sin((time - grabTime - 0.2) * Math.PI * 1.6) : 0.07 + 0.02 * Math.sin(time * 3),
            lerp(1.6, 0.9, drift),
            time * 30,
            0,
            6 * Math.sin(time * 2),
          );
        } else {
          const head = janitor.head();
          placeBone(beanie, head.x, head.y + 0.02, head.z, janitor.a);
        }
        attachToHand(broom, janitor, 0, 90, 0, 0, -0.42);
        const waving = getShowWindow(time, 9.6, 24);
        granny.pose({
          ...relaxPose,
          rightArm: [lerp(10, 158, waving), 18 + 16 * Math.sin(time * 6) * waving, 0],
          rightElbow: lerp(14, 20, waving),
          leftGrip: mirrorGrip(handPoses.handOnHeart),
        });
        const hand = granny.hand('R');
        if (waving > 0.05) {
          placeBone(handkerchief, hand.x, hand.y + 0.02, hand.z, 8 * Math.sin(time * 6), 0, 30 * Math.sin(time * 6 + 0.6));
        } else {
          hideBone(handkerchief);
        }
        paintedBubble.show(janitor.x, 2.05, janitor.z + 0.2, getShowWindow(time, 2.8, 6.6));
        letGoBubble.show(4, 1.95, -3.2, getShowWindow(time, 9.8, 13.8));
        springBubble.show(4, 1.95, -3.2, getShowWindow(time, 18.4, 22.6));
      },
    };
  },
};

import {
  LEAF_DARK,
  LEAF_LIGHT,
  addFirTree,
  addPoliceCar,
  addStashPacket,
  buildCourier,
  buildHandPhone,
  buildOfficer,
  escortPose,
  grabPose,
  handsUpStopPose,
  hiddenPlacement,
  phoneScrollPose,
  photographPose,
  playRouteActor,
  poseFacingPlayer,
  posedWith,
  squatDigPose,
  squatLookAroundPose,
} from './kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { createThoughtSign } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { RouteStep } from './kit.ts';

interface FirTreeOptions {
  /** с названием сценка попадает в список мест */
  title?: string;
  /** облик курьера */
  man?: PersonSpec;
  /** чем отличается облик полиции */
  variant?: number;
  /** зеркально по X */
  flip?: Flag;
}

/** костюм ёлки с игрушками, в котором прячется человек */
const addWalkingFirCostume = (mesh: PropShape) => {
  const darkGreen = [0.06, 0.2, 0.06, 0];
  const green = [0.09, 0.27, 0.08, 0];
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4;
    const y = 0.55 + i * 0.115;
    const radius = 0.68 - i * 0.036;
    mesh.cylinder(
      Math.cos(angle) * radius,
      y,
      Math.sin(angle) * radius,
      [
        [0, 0],
        [0.07, 0.05],
        [0.07, 0.09],
        [0, 0.14],
      ],
      [
        [0.85, 0.05, 0.05, 0.6],
        [0.9, 0.6, 0.06, 0.6],
        [0.1, 0.3, 0.85, 0.6],
      ][i % 3],
      7,
    );
  }
  const addTier = (y: number, radius: number, tierHeight: number, topRadius: number, color: number[]) =>
    mesh.cylinder(
      0,
      y,
      0,
      [
        [radius * 0.7, 0.06],
        [radius, 0],
        [radius * 0.72, tierHeight * 0.45],
        [topRadius, tierHeight],
      ],
      color,
      12,
    );
  addTier(0.38, 0.7, 0.62, 0.4, green);
  addTier(0.72, 0.6, 0.6, 0.33, darkGreen);
  addTier(1.02, 0.5, 0.46, 0.2, green);
  addTier(1.7, 0.3, 0.34, 0.12, green);
  addTier(1.9, 0.22, 0.4, 0.02, darkGreen);
  mesh.box(0, 1.36, -0.19, 0.42, 0.5, 0.14, darkGreen, 0.8);
  mesh.cylinder(
    0,
    2.28,
    0,
    [
      [0.05, 0],
      [0.07, 0.06],
      [0.02, 0.13],
    ],
    [0.8, 0.1, 0.06, 0.95],
    6,
  );
};

const addBush = (mesh: PropShape, scale = 1) => {
  for (const [x, y, z, radius] of [
    [0, 0.3, 0, 0.5],
    [0.5, 0.25, 0.1, 0.4],
    [-0.5, 0.22, 0.08, 0.42],
    [0.15, 0.55, -0.1, 0.4],
    [-0.25, 0.6, 0.02, 0.34],
    [0.8, 0.2, -0.1, 0.3],
    [-0.85, 0.2, -0.06, 0.3],
  ]) {
    mesh.cylinder(
      x * scale,
      (y - radius * 0.6) * scale,
      z * scale,
      [
        [radius * 0.5 * scale, 0],
        [radius * scale, radius * 0.5 * scale],
        [radius * 0.8 * scale, radius * 1.05 * scale],
        [0.02, radius * 1.4 * scale],
      ],
      x > 0.2 ? LEAF_LIGHT : LEAF_DARK,
      7,
    );
  }
};

/** сценка: закладчик прячется от полиции в костюме ёлки */
export const firTreeArrestScene = (slug: string, x: number, y: number, yaw: number, note: string, options: FirTreeOptions = {}): Scene => ({
  id: 'zader_' + slug,
  title: options.title || 'Подозрительная ёлка',
  words: 'полиция менты задержание закладчик ёлка',
  x,
  y,
  yaw,
  see: 200,
  near: 42,
  r: 24,
  size: 18,
  dist: 9.5,
  aimOffset: options.flip ? 2 : -2,
  hidden: options.title ? 0 : 1,
  note,
  clear: 8,
  build(stage) {
    const mirror = options.flip ? -1 : 1;
    const flipX = (offset: number) => offset * mirror;
    const mirrorRoute = (route: RouteStep[]): RouteStep[] =>
      mirror > 0 ? route : route.map((key): RouteStep => [key[0], -key[1], key[2], key[3] == null ? null : -key[3], ...(key.slice(4) as [RouteStep[4], RouteStep[5], RouteStep[6]])]);
    stage.mesh(
      {
        x: flipX(-2.3),
        z: -2,
      },
      (treeMesh: PropShape) => addFirTree(treeMesh, 3.8, 1.25),
    );
    stage.mesh(
      {
        x: flipX(-6.6),
        z: -3,
      },
      (farTreeMesh: PropShape) => addFirTree(farTreeMesh, 2.7, 0.95),
    );
    stage.mesh(
      {
        x: flipX(6),
        z: -0.75,
      },
      (bushMesh) => addBush(bushMesh, 1.05),
    );
    stage.mesh(
      {
        x: flipX(3.9),
        z: -3.9,
      },
      (backTreeMesh: PropShape) => addFirTree(backTreeMesh, 3.2, 1.1),
    );
    const flashCar = addPoliceCar(stage, 'bobik', {
      x: flipX(5.4),
      z: -2.7,
      a: -90 * mirror,
    });
    const courier = buildCourier(stage, options.man);
    const officer = buildOfficer(stage, {}, options.variant || 0);
    const partner = buildOfficer(stage, {}, (options.variant || 0) + 1);
    const costume = stage.bone();
    const packet = stage.bone(hiddenPlacement);
    const courierPhone = buildHandPhone(stage, courier);
    const partnerPhone = buildHandPhone(stage, partner);
    addStashPacket(stage, {
      bone: packet,
    });
    stage.mesh(
      {
        bone: costume,
      },
      addWalkingFirCostume,
    );
    const pronePose = posedWith('prone', {});
    const kickPose = (time: number) =>
      posedWith('prone', {
        leftLeg: [0, 2],
        leftKnee: 20 + 20 * Math.sin(time * 9),
        rightKnee: 20 - 20 * Math.sin(time * 9),
      });
    const courierRoute = mirrorRoute([
      [0, -2, -0.55, 165, squatDigPose],
      [2.4, -2, -0.55, 165, squatLookAroundPose],
      [3.9, -2, -0.55, 165, squatDigPose],
      [5, -2, -0.55, 165, squatLookAroundPose],
      [6.1, -2, -0.55, 165, photographPose],
      [7.9, -2, -0.55, 88, namedPoses.relax, 0, 0.5],
      [8.5, -2, -0.55, 88, handsUpStopPose, 0, 0.15],
      [9.3, -2, -0.55, null, 0, 'run', 0.2],
      [10.9, 2.5, 1.1, -80, handsUpStopPose, 0, 0.15],
      [11.3, 2.3, 1.1, 90, pronePose, 0, 0.45],
      [11.8, 2.3, 1.1, 90, kickPose],
      [13.4, 2.3, 1.1, 90, pronePose],
      [15, 1.3, 1.1, 90, namedPoses.cuffed, 0, 0.8],
      [16, 1.3, 1.1, null, 0, 'cuffed'],
      [19.2, 2.9, -1.9, -90, namedPoses.cuffed],
      [31.4, 1.2, -5.8, null, 0, 'pockets'],
      [35.8, -2, -0.55, 165, squatDigPose],
    ]);
    const officerRoute = mirrorRoute([
      [0, -6.3, 0.1, -90, namedPoses.stand],
      [1.2, -6.3, 0.1, -90, 0, 'stand'],
      [2.3, -5.4, -0.05, -90, namedPoses.stand],
      [4, -5.4, -0.05, -90, 0, 'stand'],
      [4.9, -4.6, -0.2, -90, namedPoses.stand],
      [6.3, -4.6, -0.2, -90, 0, 'stand'],
      [7.6, -3.35, -0.45, -90, namedPoses.stand],
      [9, -3.35, -0.45, -90, handsUpStopPose, 0, 0.2],
      [9.7, -3.35, -0.45, null, 0, 'run', 0.2],
      [11.6, 0.95, 0.45, -20, 'kneel', 0, 0.5],
      [14.6, 0.9, 0.4, -20, grabPose],
      [16, 0.75, 1.6, null, 0, escortPose],
      [19.2, 2.2, -1.1, -140, escortPose],
      [20.4, 2.2, -1.1, null, 0, 'walk'],
      [22, 0.4, 1.3, 10, namedPoses.belt],
      [26, 0.4, 1.3, null, 0, 'walk'],
      [30, -4.6, -0.4, 150, squatDigPose],
      [31.6, -4.6, -0.4, -90, namedPoses.stand, 0, 0.4],
      [32.6, -4.6, -0.4, null, 0, 'walk'],
      [34.6, -6.3, 0.1, -90, namedPoses.stand],
    ]);
    const partnerRoute = mirrorRoute([
      [0, 6.8, -4.4, 0, namedPoses.relax],
      [9, 7.9, -3.6, null, 0, 'run'],
      [10.6, 3.45, 0.95, 90, grabPose, 0, 0.2],
      [11.4, 2.1, 0.5, 25, 'kneel', 0, 0.5],
      [14.6, 1.7, 0.45, -30, grabPose],
      [16, 1.7, 0.5, null, 0, escortPose],
      [19.2, 3.5, -1.1, 100, escortPose],
      [20.4, 3.5, -1.1, null, 0, 'walk'],
      [22, 3, 1.1, -10, phoneScrollPose],
      [29, 3, 1.1, null, 0, 'walk'],
      [34, 6.8, -4.4, 0, namedPoses.relax],
    ]);
    const bubbles = [
      createThoughtSign(
        stage,
        `\u042F \u0451\u043B\u043A\u0430,
\u044F \u0451\u043B\u043A\u0430\u2026`,
        1.7,
      ),
      createThoughtSign(
        stage,
        `\u0421\u0442\u043E\u044F\u0442\u044C!
\u041F\u043E\u043B\u0438\u0446\u0438\u044F!`,
        1.8,
      ),
      createThoughtSign(stage, 'Лес оцеплен', 2),
      createThoughtSign(
        stage,
        `\u041E\u0431\u0440\u0430\u0442\u043D\u043E
\u0432 \u0451\u043B\u043A\u0443`,
        1.7,
      ),
    ];
    const windowAmount = (time: number, from: number, to: number) => smoothStepPose(time, from, from + 0.25) * (1 - smoothStepPose(time, to - 0.25, to));
    return {
      tick(time: number) {
        const loopTime = time < 0 ? 0 : time % 38;
        const isArrested = loopTime > 20 && loopTime < 31.4;
        {
          const head = officer.head();
          const bubbleZ = head.z + 0.3;
          bubbles[0].show(officer.x, 2.75, bubbleZ, windowAmount(loopTime, 2.4, 4.6) + windowAmount(loopTime, 5.6, 8));
          bubbles[1].show(head.x, head.y + 0.3, bubbleZ, windowAmount(loopTime, 9.1, 12));
          bubbles[2].show(head.x, head.y + 0.3, bubbleZ, windowAmount(loopTime, 17, 20));
          bubbles[3].show(head.x, head.y + 0.3, bubbleZ, windowAmount(loopTime, 23, 26.4));
        }
        playRouteActor(courier, courierRoute, loopTime);
        if (isArrested) {
          courier.at(flipX(3.6), -2.6, 0, -9).pose('squat');
        } else if (courier.y < -1) {
          courier.at(courier.x, courier.z, courier.a, stage.ground(courier.x, courier.z));
        }
        courierPhone(!isArrested && courier.isOnPhone);
        playRouteActor(officer, officerRoute, loopTime);
        playRouteActor(partner, partnerRoute, loopTime);
        partnerPhone();
        const wobble =
          (loopTime > 1.2 && loopTime < 2.3) || (loopTime > 4 && loopTime < 4.9) || (loopTime > 6.3 && loopTime < 7.6)
            ? Math.sin(loopTime * 13) * 5
            : 0;
        const thrown = smoothStepPose(loopTime, 9, 9.6);
        const officerYaw = officer.a;
        const wear = smoothStepPose(loopTime, 30.4, 31.6);
        costume.set(
          loopTime > 30.4
            ? {
                x: lerp(flipX(-4.85), officer.x, wear),
                y: lerp(0.45, 0, wear),
                z: lerp(-1.15, officer.z, wear),
                a: lerp(officerYaw + 50, officerYaw, wear),
                pitch: 92 * (1 - wear),
                roll: loopTime > 32.6 ? 5 * Math.sin(loopTime * 13) : 0,
              }
            : loopTime < 9
              ? {
                  x: officer.x,
                  y: officer.y + (wobble ? Math.abs(wobble) * 0.008 : 0),
                  z: officer.z,
                  a: officerYaw,
                  roll: wobble,
                }
              : {
                  x: flipX(-3.35 - 1.5 * thrown),
                  y: Math.sin(thrown * 3.14) * 1.3 + thrown * 0.45,
                  z: -0.45 - 0.7 * thrown,
                  a: officerYaw + thrown * 50,
                  pitch: thrown * 92,
                  roll: 0,
                },
        );
        packet.set(
          loopTime > 3.2 && loopTime < 31
            ? {
                x: flipX(-2.1),
                y: 0.03,
                z: -1.25,
                a: 25,
              }
            : hiddenPlacement,
        );
        flashCar(loopTime > 10.4 && loopTime < 30 && time > 0 ? loopTime : false);
        if (loopTime > 22.5 && loopTime < 26) {
          poseFacingPlayer(stage, officer, namedPoses.belt);
        }
      },
    };
  },
});

import {
  LEAF_LIGHT,
  TYRE_COLOR,
  addPoliceCar,
  addStashPacket,
  addTorusRing,
  buildCourier,
  buildHandPhone,
  buildOfficer,
  escortPose,
  grabPose,
  handsUpStopPose,
  hiddenPlacement,
  photographPose,
  playRouteActor,
  poseFacingPlayer,
  posedWith,
  squatDigPose,
} from './kit.ts';
import { createThoughtSign, mirrorHandPose, shiftHandPose } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PoseAnimation } from '../../people/poses.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { RouteStep } from './kit.ts';

interface GrannyArrestOptions {
  /** с названием сценка попадает в список мест */
  title?: string;
  /** облик курьера */
  man?: PersonSpec;
  /** чем отличается облик полиции */
  variant?: number;
}

const knitSittingPose = (time: number) =>
  posedWith('sit', {
    rightGrip: knitHandTarget(1, Math.sin(time * 8)),
    leftGrip: mirrorHandPose(knitHandTarget(1, -Math.sin(time * 8))),
    head: [18, 0, 0],
  });

const knitHandTarget = (unusedSide: number, shake: number) =>
  makeHandPose('R', [-0.085, 1.16 + 0.012 * shake, 0.3 + 0.015 * shake], [0.6, 0.3, 0.7], [0.5, -0.6, -0.4]);

/** сценка: бабушка во дворе задерживает закладчика */
export const grannyArrestScene = (slug: string, x: number, y: number, yaw: number, note: string, options: GrannyArrestOptions = {}): Scene => ({
  id: 'zader_' + slug,
  title: options.title || 'Бабушка у подъезда',
  words: 'полиция менты задержание закладчик бабушка двор',
  x,
  y,
  yaw,
  see: 180,
  near: 36,
  r: 22,
  size: 18,
  dist: 8.6,
  aimOffset: -1.9,
  hidden: options.title ? 0 : 1,
  note,
  clear: 7,
  build(stage) {
    stage.put('bench', {
      x: -4.6,
      z: -1.3,
    });
    stage.mesh(
      {
        x: -1.9,
        z: -1.5,
      },
      (flowerbedMesh: PropShape) => {
        addTorusRing(flowerbedMesh, 0, 0, 0, [0.7, 0.7, 0.66, 0], 0.5);
        flowerbedMesh.cylinder(
          0,
          0.04,
          0,
          [
            [0.4, 0],
            [0.34, 0.12],
            [0.02, 0.16],
          ],
          [0.05, 0.035, 0.025, 0],
          9,
        );
        for (let i = 0; i < 8; i++) {
          const angle = i * 2.4;
          const radius = 0.07 + i * 0.03;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          flowerbedMesh.cylinder(
            x,
            0.14,
            z,
            [
              [0.01, 0],
              [0.01, 0.26 + (i % 3) * 0.06],
            ],
            LEAF_LIGHT,
            4,
          );
          flowerbedMesh.cylinder(
            x,
            0.4 + (i % 3) * 0.06,
            z,
            [
              [0.01, 0],
              [0.065, 0.035],
              [0.02, 0.07],
            ],
            [
              [0.65, 0.03, 0.03, 0],
              [0.7, 0.5, 0.02, 0],
              [0.5, 0.5, 0.52, 0],
            ][i % 3],
            6,
          );
        }
      },
    );
    const addBin = (mesh: PropShape, x: number) => {
      const binColor = [0.03, 0.16, 0.07, 0.1];
      mesh.box(x, 0.12, 0.36, 0.86, 0.98, 0.05, binColor, 1, 1);
      mesh.box(x, 0.12, -0.36, 0.86, 0.98, 0.05, binColor);
      for (const side of [1, -1]) {
        mesh.box(x + side * 0.42, 0.12, 0, 0.05, 0.98, 0.72, binColor);
      }
      mesh.box(x, 0.1, 0, 0.84, 0.05, 0.7, binColor);
      for (const side of [1, -1]) {
        for (const z of [0.28, -0.28]) {
          mesh.cylinder(
            x + side * 0.34,
            0,
            z,
            [
              [0.07, 0],
              [0.07, 0.12],
            ],
            TYRE_COLOR,
            6,
          );
        }
      }
    };
    stage.mesh(
      {
        x: 1,
        z: -1.7,
      },
      (binMesh) => addBin(binMesh, 0),
    );
    stage.mesh(
      {
        x: 2.1,
        z: -1.75,
      },
      (lidBinMesh) => {
        addBin(lidBinMesh, 0);
        lidBinMesh.box(0, 1.1, 0, 0.9, 0.06, 0.8, [0.025, 0.13, 0.06, 0.1]);
      },
    );
    const lid = stage.bone();
    stage.mesh(
      {
        bone: lid,
      },
      (lidMesh) => lidMesh.box(0, 0, 0, 0.9, 0.06, 0.8, [0.025, 0.13, 0.06, 0.1]),
    );
    stage.solid(1.5, -1.7, 0.9);
    const flashCar = addPoliceCar(stage, 'bobik', {
      x: 6.3,
      z: -1.9,
      a: -90,
    });
    const courier = buildCourier(stage, options.man);
    const granny = buildOfficer(
      stage,
      {
        top: '#5b3a55',
        vest: 0,
        stripe: 0,
        coat: 2,
        belt: 0,
        pants: '#4a3a32',
        shoes: '#2b2320',
        fat: 0.45,
        height: 1.63,
        hair: '#b9b4ad',
        isFemale: 1,
        beard: 0,
        rightHandPose: 1,
        leftHandPose: 1,
      },
      3,
    );
    const officer = buildOfficer(
      stage,
      {
        solid: false,
      },
      options.variant || 0,
    );
    const headscarf = stage.bone();
    const handbag = stage.bone();
    const packet = stage.bone(hiddenPlacement);
    const knitting = stage.bone();
    const courierPhone = buildHandPhone(stage, courier);
    addStashPacket(stage, {
      bone: packet,
    });
    stage.mesh(
      {
        bone: headscarf,
      },
      (scarfMesh) => {
        const scarfColor = [0.55, 0.08, 0.07, 0];
        const scarfRing = (y: number, z: number, halfWidth: number, halfDepth: number) => {
          const ring = [];
          for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * 6.2832;
            ring.push([Math.cos(angle) * halfWidth, y, z + Math.sin(angle) * halfDepth]);
          }
          return ring;
        };
        scarfMesh.loft(
          [
            scarfRing(-0.2, -0.06, 0.13, 0.1),
            scarfRing(-0.06, -0.045, 0.118, 0.125),
            scarfRing(0.07, -0.03, 0.125, 0.14),
            scarfRing(0.17, -0, 0.148, 0.158),
            scarfRing(0.23, 0, 0.1, 0.11),
          ],
          scarfColor,
          1,
        );
        scarfMesh.box(0, -0.17, 0.09, 0.09, 0.07, 0.05, scarfColor);
      },
    );
    stage.mesh(
      {
        bone: handbag,
      },
      (bagMesh) => {
        bagMesh.box(0, -0.34, 0, 0.34, 0.24, 0.14, [0.12, 0.05, 0.03, 0.1]);
        for (const side of [1, -1]) {
          bagMesh.box(side * 0.09, -0.12, 0, 0.015, 0.14, 0.015, [0.12, 0.05, 0.03, 0.1]);
        }
      },
    );
    stage.mesh(
      {
        bone: knitting,
      },
      (knittingMesh) => {
        knittingMesh.box(0, -0.2, 0.02, 0.26, 0.24, 0.02, [0.5, 0.45, 0.12, 0]);
        for (const side of [1, -1]) {
          knittingMesh.cylinder(
            side * 0.09,
            -0.02,
            0.02,
            [
              [0.006, 0],
              [0.006, 0.26],
            ],
            [0.6, 0.6, 0.62, 0.1],
            5,
          );
        }
      },
    );
    const kickPose = (time: number) =>
      posedWith('prone', {
        leftKnee: 20 + 20 * Math.sin(time * 9),
        rightKnee: 20 - 20 * Math.sin(time * 9),
      });
    const beatPose = (time: number) => {
      const swing = Math.abs(Math.sin(time * 4));
      return {
        torso: [34 * swing, 0, 0],
        rightArm: [165 - 110 * swing, 8, 0],
        rightElbow: 30,
        leftArm: [30, 10, 0],
        leftElbow: 40,
        leftLeg: [14, 7],
        rightLeg: [-10, 7],
        leftKnee: 12,
      };
    };
    const shoutPose = {
      rightGrip: shiftHandPose(handPoses.handAtMouth, 0.02, -0.01, 0.01),
      leftArm: [60, 40, 0],
      leftElbow: 10,
      torso: [-4, 0, 0],
    };
    const atEasePose = {
      leftArm: [0, 2, 0],
      rightArm: [0, 2, 0],
      leftElbow: 4,
      rightElbow: 4,
    };
    const courierRoute: RouteStep[] = [
      [0, -6.6, 2.9, null, 0, 'pockets'],
      [
        2.8,
        -2.6,
        0.4,
        150,
        (time: number) =>
          posedWith('pockets', {
            head: [0, 70 * Math.sin(time * 3.2), 0],
          }),
      ],
      [4.2, -2.6, 0.4, null, 0, 'pockets'],
      [4.9, -1.85, -0.45, 180, squatDigPose],
      [6.6, -1.85, -0.45, 180, photographPose],
      [8.7, -1.85, -0.45, 100, handsUpStopPose, 0, 0.2],
      [9.7, -1.85, -0.45, null, 0, 'run', 0.2],
      [10.9, 0.75, -0.6, -90, handsUpStopPose, 0, 0.15],
      [11.5, 0.75, -0.2, 90, 'prone', 0, 0.45],
      [12, 0.75, -0.2, 90, kickPose],
      [14.4, 0.75, -0.2, 90, 'prone'],
      [15.4, 0.2, 0.1, -90, namedPoses.cuffed, 0, 0.8],
      [16.2, 0.2, 0.1, null, 0, 'cuffed'],
      [19.2, 3.7, -0.9, -120, namedPoses.cuffed],
    ];
    const grannyRoute: RouteStep[] = [
      [0, -4.8, -1.25, 0, knitSittingPose],
      [8.2, -4.6, -0.6, -40, shoutPose, 0, 0.6],
      [9.9, -4.6, -0.6, null, 0, 'run'],
      [12.2, -1.1, 0.7, -120, beatPose],
      [15.2, -1.1, 0.7, -90, namedPoses.belt],
      [17, -1.1, 0.7, null, 0, 'walk'],
      [20.2, -4.7, -0.55, 0, namedPoses.relax],
      [21, -4.8, -1.25, 0, knitSittingPose, 0, 0.8],
    ];
    const officerRoute: RouteStep[] = [
      [0, 1, -1.7, 0, atEasePose],
      [10.5, 1, -1.7, 0, grabPose, 0, 0.35],
      [11.8, 1, -0.65, 30, grabPose, 0, 0.4],
      [12.6, 0.35, -0.75, -10, 'kneel', 0, 0.4],
      [14.8, 0.2, -0.6, -20, grabPose],
      [16.2, 0.1, -0.45, null, 0, escortPose],
      [19.2, 3.2, -0.35, -130, escortPose],
      [20.6, 3.2, -0.35, null, 0, 'walk'],
      [22.4, 1.2, -0.7, 170, namedPoses.belt],
      [23.4, 1, -1.7, 0, atEasePose, 0, 0.9],
    ];
    const bubbles = [
      createThoughtSign(
        stage,
        `\u0410 \u043D\u0443 \u0441\u0442\u043E\u0439,
\u0441\u043E\u043A\u043E\u043B\u0438\u043A!`,
        1.9,
      ),
      createThoughtSign(
        stage,
        `\u0422\u0440\u0438\u0434\u0446\u0430\u0442\u044C \u043B\u0435\u0442
\u0432 \u043E\u0440\u0433\u0430\u043D\u0430\u0445!`,
        2.1,
      ),
      createThoughtSign(stage, 'Вяжу дальше', 2),
    ];
    const windowAmount = (time: number, from: number, to: number) => smoothStepPose(time, from, from + 0.25) * (1 - smoothStepPose(time, to - 0.25, to));
    return {
      tick(time: number) {
        const loopTime = time < 0 ? 0 : time % 38;
        {
          const head = granny.head();
          [
            [8.4, 11.4],
            [15, 18.4],
            [22, 25.4],
          ].forEach(([from, to], i) => bubbles[i].show(head.x, head.y + 0.3, head.z, windowAmount(loopTime, from, to)));
        }
        playRouteActor(courier, courierRoute, loopTime);
        if (loopTime > 20.2) {
          courier.at(4.8, -1.9, 0, -9).pose('squat');
        } else if (courier.y < -1) {
          courier.at(courier.x, courier.z, courier.a, stage.ground(courier.x, courier.z));
        }
        courierPhone(loopTime <= 20.2 && courier.isOnPhone);
        playRouteActor(granny, grannyRoute, loopTime);
        playRouteActor(officer, officerRoute, loopTime);
        const emerge =
          loopTime < 10.5 ? 0 : loopTime < 23.4 ? smoothStepPose(loopTime, 10.5, 10.8) : 1 - smoothStepPose(loopTime, 23.4, 24.2);
        const isHiding = loopTime < 11.8 || loopTime > 23.4;
        const groundY = stage.ground(1, -1.7);
        const peek = loopTime < 10.5 ? 0.05 + 0.3 * smoothStepPose(Math.sin(loopTime * 1.1 - 0.6), 0.5, 0.75) : 0;
        if (isHiding) {
          officer.at(1, -1.7, officer.a, groundY + lerp(-0.84 + peek, 0.17, emerge)).pose(blendPoses(atEasePose, grabPose, emerge));
        } else {
          officer.y = groundY;
        }
        lid.set(
          emerge < 0.05
            ? {
                x: 1,
                y: 1.1 + peek,
                z: -1.7,
                pitch: peek * 60,
              }
            : loopTime < 23
              ? {
                  x: 1 - 0.2 * emerge,
                  y: Math.max(
                    0.03,
                    1.1 + 1.6 * Math.sin(Math.min(1, (loopTime - 10.5) / 0.9) * 3.14) - 1.07 * Math.min(1, (loopTime - 10.5) / 0.9),
                  ),
                  z: -1.7 + 1.5 * smoothStepPose(loopTime, 10.5, 11.4),
                  pitch: -360 * smoothStepPose(loopTime, 10.5, 11.4),
                  a: 30 * emerge,
                }
              : {
                  x: 1,
                  y: lerp(1.4, 1.1, smoothStepPose(loopTime, 23.4, 24.2)),
                  z: -1.7,
                  pitch: 0,
                },
        );
        if ((loopTime > 8 && loopTime < 8.2) || loopTime < 8.2) {
          poseFacingPlayer(stage, granny, knitSittingPose(loopTime), 0);
        }
        const head = granny.head();
        const thrown = smoothStepPose(loopTime, 8.9, 10);
        headscarf.set(
          loopTime < 8.9
            ? {
                x: head.x,
                y: head.y,
                z: head.z,
                a: granny.a,
                pitch: granny.currentPose.torso[0] + granny.currentPose.head[0],
              }
            : {
                x: -4.6 - 1.3 * thrown,
                y: lerp(1.6, 0.12, thrown * thrown) + Math.sin(thrown * 3.14) * 0.7,
                z: -0.6 - 0.5 * thrown,
                a: thrown * 200,
                pitch: thrown * 170,
              },
        );
        const rightHand = granny.hand('R');
        const leftHand = granny.hand('L');
        const isKnitting = loopTime < 8.2 || loopTime > 21.8;
        handbag.set(
          isKnitting || loopTime < 9.8
            ? {
                x: -3.95,
                y: 0.8,
                z: -1.25,
              }
            : {
                x: rightHand.x,
                y: rightHand.y + 0.02,
                z: rightHand.z,
                a: granny.a,
                pitch: loopTime > 12.2 && loopTime < 15.2 ? -50 * Math.abs(Math.sin((loopTime - 12.2) * 4)) : 0,
              },
        );
        knitting.set(
          isKnitting
            ? {
                x: (rightHand.x + leftHand.x) / 2,
                y: (rightHand.y + leftHand.y) / 2,
                z: (rightHand.z + leftHand.z) / 2 + 0.04,
                a: granny.a,
              }
            : hiddenPlacement,
        );
        packet.set(
          loopTime > 5.4
            ? {
                x: -1.75,
                y: 0.2,
                z: -1.2,
                a: 20,
              }
            : hiddenPlacement,
        );
        flashCar(loopTime > 11 && time > 0 ? loopTime : false);
      },
    };
  },
});

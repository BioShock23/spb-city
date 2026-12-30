import { addSignPanel, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  addGroundSlab,
  carryHands,
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getHandsMidpoint,
  getShowWindow,
  handsOnHead,
  hideBone,
  makeCarryBoxPose,
  makeClapPose,
  mirrorGrip,
  paperWhite,
  placeBone,
  relaxPose,
  walkRoute,
  warpLoopTime,
  withNearbyAudio,
} from '../gag-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** падающая коробка; пока стопка цела, velocity равна null */
interface FallingBox {
  position: number[];
  velocity: number[] | null;
  /** углы */
  r: number[];
  /** скорость вращения */
  w: number[];
  index: number;
  done: number;
  landedStep?: number;
  landedRotation?: number[];
}

/** сценка «Моя посылка самая нижняя»: башня коробок рушится */
export const pickupPointGag: Scene = {
  id: 'pvz',
  title: 'Моя посылка — самая нижняя',
  words: 'пункт выдачи посылки коробки очередь возврат',
  x: 10608,
  y: -2940,
  yaw: -155,
  pad: [12.6, 6.4, 0.2, 0.6],
  clear: 13,
  near: 26,
  r: 32,
  see: 280,
  cameraView: [0.4, 9.6, 0.3, 0, 7],
  note: 'Заказ прибыл в пункт выдачи. Пункт выдачи прибыл на заказ',
  build(stage) {
    const cardboardTones = ['#c99a62', '#b98850', '#d8ac74'].map((color) => linearColor(color));
    const boxSize = 0.46;
    const stackColumns = 3;
    const stackRows = 2;
    const stackLayers = 9;
    const boxCount = stackColumns * stackRows * stackLayers;
    const stackX = -0.9;
    const seededNoise = (seed: number) => {
      const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
      return hashed - Math.floor(hashed);
    };
    addGroundSlab(stage, 12.6, 6.4, '#74767a', 0.2, 0.6);
    stage.mesh(
      {
        x: -4.4,
        z: -1.5,
      },
      (painter) => {
        painter.box(0, 0, 0, 3.2, 2.9, 2.4, linearColor('#6a3fa0'));
        painter.box(0, 2.9, 0, 3.5, 0.16, 2.7, linearColor('#4a2a78'));
        painter.box(0.5, 0.05, 1.2, 1.1, 2.1, 0.05, linearColor('#b9a8d8'));
        painter.box(-0.85, 0.7, 1.2, 1.1, 1.2, 0.05, [0.02, 0.03, 0.04, 0.3]);
        for (const x of [-0.02, 1.02]) {
          painter.box(x, 0.05, 1.23, 0.07, 2.15, 0.06, paperWhite);
        }
      },
    );
    stage.solid(-4.4, -1.5, 1.5);
    stage.solid(-5.2, -1.5, 1.3);
    stage.solid(-3.6, -1.5, 1.3);
    addSignPanel(
      stage,
      {
        x: -4.4,
        y: 2.28,
        z: -0.23,
      },
      3,
      0.52,
      'ПУНКТ ВЫДАЧИ',
      {
        background: '#ffffff',
        textColor: '#4a2a78',
      },
    );
    const parcelBoxes = Array.from(
      {
        length: boxCount,
      },
      (unused, i) =>
        createPropBone(stage, (painter) => {
          const cardboard = cardboardTones[i % 3];
          const halfSize = boxSize / 2 - 0.006;
          painter.box(0, -halfSize, 0, halfSize * 2, halfSize * 2, halfSize * 2, cardboard);
          painter.box(0, -halfSize - 0.002, 0, 0.08, halfSize * 2 + 0.004, halfSize * 2 + 0.004, linearColor('#e8d8b0'));
          if (i % 2) {
            painter.box(0.1, -0.05, halfSize, 0.14, 0.12, 0.004, paperWhite);
          }
        }),
    );
    const stackSlot = (i: number) => {
      const layer = (i / (stackColumns * stackRows)) | 0;
      const cell = i % (stackColumns * stackRows);
      return [
        stackX + ((cell % stackColumns) - 1) * boxSize + 0.02 * (seededNoise(i) - 0.5),
        0.03 + boxSize / 2 + layer * boxSize,
        -0.3 + (((cell / stackColumns) | 0) - 0.5) * boxSize + 0.02 * (seededNoise(i + 9) - 0.5),
        4 * (seededNoise(i + 5) - 0.5),
      ];
    };
    const collapseTime = 7.4;
    const simStep = 1 / 40;
    const simSteps = 200;
    const pivotX = stackX + 1.5 * boxSize;
    const recording = [];
    const pileHeights: Record<string, number> = {};
    {
      const bodies: FallingBox[] = [];
      for (let i = 0; i < boxCount; i++) {
        const slot = stackSlot(i);
        bodies.push({
          position: [...slot.slice(0, 3)],
          velocity: null,
          r: [slot[3], 0, 0],
          w: [0, 0, 0],
          index: i,
          done: 0,
        });
      }
      let tiltAngle = 0.02;
      let tiltSpeed = 0.05;
      let hasCollapsed = 0;
      for (let step = 0; step < simSteps; step++) {
        if (!hasCollapsed && ((tiltSpeed += tiltAngle * 5.4 * simStep), (tiltAngle += tiltSpeed * simStep), tiltAngle > 0.42)) {
          hasCollapsed = 1;
          for (const body of bodies) {
            const slot = stackSlot(body.index);
            const armX = slot[0] - pivotX;
            const armY = slot[1] - 0.03;
            body.velocity = [
              tiltSpeed * (armX * -Math.sin(tiltAngle) + armY * Math.cos(tiltAngle)) * (0.8 + 0.5 * seededNoise(body.index + 20)),
              tiltSpeed * (-armY * Math.sin(tiltAngle) - armX * Math.cos(tiltAngle)) + 0.6 * seededNoise(body.index + 30),
              (seededNoise(body.index + 40) - 0.38) * 2.6,
            ];
            body.w = [
              200 * (seededNoise(body.index + 50) - 0.5),
              60 * (seededNoise(body.index + 60) - 0.5),
              -160 * seededNoise(body.index + 70),
            ];
          }
        }
        const byHeight = bodies.slice().sort((a, b) => a.position[1] - b.position[1]);
        for (const body of byHeight) {
          const slot = stackSlot(body.index);
          if (hasCollapsed) {
            if (body.done) {
              const settle = smoothStepPose(step, body.landedStep!, body.landedStep! + 8);
              body.r = [
                body.landedRotation![0],
                ...[1, 2].map((axis) => lerp(body.landedRotation![axis], Math.round(body.landedRotation![axis] / 90) * 90, settle)),
              ];
            } else {
              body.velocity![1] -= 9.8 * simStep;
              for (let axis = 0; axis < 3; axis++) {
                body.position[axis] += body.velocity![axis] * simStep;
                body.r[axis] += body.w[axis] * simStep;
              }
              const cellKey = Math.round(body.position[0] / 0.44) + '|' + Math.round(body.position[2] / 0.44);
              const restY = (pileHeights[cellKey] || 0) + 0.03 + boxSize / 2;
              if (body.position[1] < restY) {
                body.position[1] = restY;
                if (body.velocity![1] < -1.6) {
                  body.velocity![1] *= -0.32;
                  body.velocity![0] *= 0.62;
                  body.velocity![2] *= 0.62;
                  body.w = body.w.map((spin) => spin * 0.5);
                } else {
                  body.done = 1;
                  pileHeights[cellKey] = (pileHeights[cellKey] || 0) + boxSize * 0.97;
                  body.landedRotation = [...body.r];
                  body.landedStep = step;
                }
              }
            }
          } else {
            const armX = slot[0] - pivotX;
            const armY = slot[1] - 0.03;
            body.position = [
              pivotX + armX * Math.cos(tiltAngle) + armY * Math.sin(tiltAngle),
              0.03 + armY * Math.cos(tiltAngle) - armX * Math.sin(tiltAngle),
              slot[2],
            ];
            body.r = [slot[3], 0, -tiltAngle * 57.3];
          }
          recording.push(...body.position, ...body.r);
        }
        const stepFrame = recording.splice(-boxCount * 6);
        const orderedFrame = new Array(boxCount * 6);
        byHeight.forEach((body, sortedIndex) => {
          for (let channel = 0; channel < 6; channel++) {
            orderedFrame[body.index * 6 + channel] = stepFrame[sortedIndex * 6 + channel];
          }
        });
        recording.push(...orderedFrame);
      }
    }
    const collapseFrames = new Float32Array(recording);
    const pinkParcel = createPropBone(stage, (painter) => {
      painter.box(0, -0.12, 0, 0.46, 0.28, 0.42, linearColor('#ff2f8f'));
      painter.box(0, -0.122, 0, 0.07, 0.286, 0.424, paperWhite);
      painter.box(0, -0.121, 0, 0.464, 0.284, 0.07, paperWhite);
    });
    const returnedItem = createPropBone(stage, (painter) => {
      painter.box(0, 0, 0, 0.13, 0.34, 0.05, linearColor('#3aa04a'));
      painter.box(0.07, 0, 0, 0.2, 0.12, 0.05, linearColor('#3aa04a'));
      painter.box(0, 0.28, 0, 0.14, 0.08, 0.055, paperWhite);
    });
    const clerk = stage.man({
      top: '#7a4fb0',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#7a4fb0',
      height: 1.8,
      solid: false,
    });
    const customer = stage.man({
      isFemale: 1,
      long: 1,
      height: 1.68,
      top: '#e0508a',
      pants: '#2b3a55',
      hair: '#c4562a',
      solid: false,
    });
    const queuers = ([
      ['#2f8f8a', 0, 1.8],
      ['#c96a1f', 1, 1.63],
      ['#33415c', 0, 1.84],
      ['#f2be2c', 1, 1.6],
    ] as [string, number, number][]).map(([topColor, isFemale, manHeight], i) =>
      stage.man({
        lite: 1,
        top: topColor,
        isFemale,
        height: manHeight,
        long: i == 1,
        pants: ['#23262e', '#4a3a6a', '#5a4a3a', '#33415c'][i],
        coat: i == 2 ? 1 : 0,
        beard: i == 0,
        solid: false,
      }),
    );
    const smallOneBubble = createThoughtSign(
      stage,
      `\u041C\u043D\u0435 \u043E\u0434\u043D\u0443,
\u043C\u0430\u043B\u0435\u043D\u044C\u043A\u0443\u044E`,
      2.2,
    );
    const returnBubble = createThoughtSign(
      stage,
      `\u041D\u0435 \u043F\u043E\u0434\u043E\u0448\u043B\u043E.
\u0412\u043E\u0437\u0432\u0440\u0430\u0442!`,
      2.4,
    );
    const allTogetherBubble = createThoughtSign(
      stage,
      `\u0412\u0441\u0435 \u0432\u043C\u0435\u0441\u0442\u0435,
\u0434\u0440\u0443\u0436\u043D\u043E!`,
      2.3,
    );
    const dustPuffs = createPuffCloud(stage, 18, '#cbb48e');
    const fireCue = createCueTrigger();
    const carryBoxPose = makeCarryBoxPose(0.44, 1.08, 0.42);
    return {
      tick(time: number) {
        const clock = warpLoopTime(time, 0.5, 1.6, 7.2, 36);
        const wobble = clock > 4.6 && clock < collapseTime ? 0.012 * Math.sin(clock * 37) * smoothStepPose(clock, 4.6, 6) : 0;
        parcelBoxes.forEach((box, i) => {
          const slot = stackSlot(i);
          const layer = (i / (stackColumns * stackRows)) | 0;
          if (clock < collapseTime) {
            const heightShare = (slot[1] - 0.03) / 4;
            placeBone(
              box,
              slot[0] +
                wobble * heightShare * 5 +
                0.05 * heightShare * heightShare * Math.sin(clock * 3.1) * smoothStepPose(clock, 4.8, 6.4),
              slot[1],
              slot[2],
              slot[3],
            );
            return;
          }
          const framePosition = Math.min(simSteps - 1.001, (clock - collapseTime) / simStep);
          const frame = framePosition | 0;
          const blend = framePosition - frame;
          const offset = frame * boxCount * 6 + i * 6;
          const sampleChannel = (channel: number) =>
            lerp(
              collapseFrames[offset + channel],
              collapseFrames[Math.min(collapseFrames.length - 6, offset + boxCount * 6) + channel],
              blend,
            );
          const fallState = [sampleChannel(0), sampleChannel(1), sampleChannel(2), sampleChannel(3), sampleChannel(4), sampleChannel(5)];
          const restack = clampUnit((clock - 24.2 - i * 0.155) / 0.75);
          if (restack <= 0) {
            box.set({
              x: fallState[0],
              y: fallState[1],
              z: fallState[2],
              a: -fallState[3],
              pitch: fallState[4],
              roll: fallState[5],
            });
          } else {
            box.set({
              x: lerp(fallState[0], slot[0], restack),
              y: lerp(fallState[1], slot[1], restack) + 4 * restack * (1 - restack) * (1.1 + 0.12 * layer),
              z: lerp(fallState[2], slot[2], restack),
              a: -lerp(fallState[3], slot[3] + 360, restack),
              pitch: lerp(fallState[4], 0, restack),
              roll: lerp(fallState[5], 0, restack),
            });
          }
        });
        fireCue(clock, 'f', 9.1, () => withNearbyAudio(stage, (sound) => sound.bump(1)));
        dustPuffs.forEach((puff, i) => {
          const t = (clock - 9.1 - 0.03 * i) / 1.6;
          if (t < 0 || t > 1) {
            hideBone(puff);
          } else {
            placeBone(
              puff,
              0.6 + (i / 17) * 3.6 + t * ((i % 3) - 1),
              0.2 + 0.8 * t,
              0.3 + (i % 4) * 0.35 + t,
              0,
              0,
              0,
              (0.12 + 0.42 * t) * (1 - t * t),
            );
          }
        });
        const pullOut = smoothStepPose(clock, 4.8, 6.4);
        walkRoute(
          clerk,
          clock,
          [
            [0, -2.6, 0.5, 60],
            [3.6, -2.6, 0.5, 60],
            [4.4, -2.15, 0, 90],
            [6.8, -2.4, 0, 90],
            [7.6, -2.6, 0.5, 70],
            [23, -2.6, 0.5, 70],
          ],
          clock > 4.4 && clock < 6.8
            ? {
                ...namedPoses.squat,
                torso: [30, 0, 0],
              }
            : clock >= 6.8 && clock < 13.5
              ? {
                  ...relaxPose,
                  ...carryBoxPose,
                  head: [clock > 8 ? -18 : 0, 0, 0],
                }
              : clock > 13.5 && clock < 17
                ? {
                    ...relaxPose,
                    ...handsOnHead,
                  }
                : clock > 23.4 && clock < 34
                  ? {
                      ...relaxPose,
                      ...makeClapPose(Math.sin(clock * 7)),
                    }
                  : {
                      ...relaxPose,
                      head: [-14 * getShowWindow(clock, 2.6, 4.4), 0, 0],
                    },
          {
            carry:
              clock >= 6.8 && clock < 13
                ? {
                    ...relaxPose,
                    ...carryBoxPose,
                  }
                : 0,
          },
        );
        const parcelX = lerp(stackX - boxSize * 1.5 - 0.06, -1.72, pullOut);
        const parcelY = lerp(0.13, 0.3, pullOut);
        if (clock > 4.4 && clock < 6.8) {
          const gripPoint = (offsetZ: number) => [parcelX - 0.05, parcelY + 0.02, lerp(0.08, 0.05, pullOut) + offsetZ];
          clerk.pose({
            ...clerk.currentPose,
            rightGrip: handPoses.to(clerk, gripPoint(0.25), [0.1, -0.3, 1], [1, 0, 0], [-1, 0.1, -0.4]),
            leftGrip: handPoses.to(clerk, gripPoint(-0.25), [-0.1, -0.3, 1], [-1, 0, 0], [1, 0.1, -0.4]),
          });
        }
        const toVector = (point: number[]) => ({
          x: point[0],
          y: point[1],
          z: point[2],
        });
        const clerkHands = toVector(getHandsMidpoint(clerk, 0.02));
        const customerHand = customer.hand('L');
        const customerHold =
          clock > 17 && clock < 21.4
            ? {
                x: customerHand.x,
                y: customerHand.y + 0.15,
                z: customerHand.z,
              }
            : toVector(getHandsMidpoint(customer, 0.02));
        if (clock < 4.6 || clock >= 33.6) {
          placeBone(pinkParcel, stackX - boxSize * 1.5 - 0.06, 0.13, 0.08, 90);
        } else if (clock < 13.4) {
          if (clock < 6.8) {
            placeBone(
              pinkParcel,
              lerp(stackX - boxSize * 1.5 - 0.06, -1.72, pullOut),
              lerp(0.13, 0.3, pullOut),
              lerp(0.08, 0.05, pullOut),
              90,
            );
          } else {
            placeBone(pinkParcel, clerkHands.x, clerkHands.y, clerkHands.z, clerk.a);
          }
        } else if (clock < 24) {
          const handover = smoothStepPose(clock, 13.4, 14.2);
          placeBone(
            pinkParcel,
            lerp(clerkHands.x, customerHold.x, handover),
            lerp(clerkHands.y, customerHold.y, handover) + 0.8 * handover * (1 - handover),
            lerp(clerkHands.z, customerHold.z, handover),
            customer.a,
          );
        } else {
          const toss = clampUnit((clock - 24) / 0.9);
          placeBone(
            pinkParcel,
            lerp(customerHold.x, stackX - boxSize * 1.5 - 0.06, toss),
            lerp(customerHold.y, 0.13, toss) + 3 * toss * (1 - toss),
            lerp(customerHold.z, 0.08, toss),
            lerp(customer.a, 90, toss),
          );
        }
        const duckPose = {
          ...namedPoses.squat,
          leftArm: [150, 10, 0],
          rightArm: [150, 10, 0],
          leftElbow: 120,
          rightElbow: 120,
        };
        if (clock < 8.6) {
          walkRoute(customer, clock, [[0, -3.15, 1.9, 120]], {
            ...relaxPose,
            rightGrip: {
              ...handPoses.showHand,
              w: getShowWindow(clock, 0.6, 5.6),
            },
            leftGrip: mirrorGrip(handPoses.handOnHip),
          });
        } else {
          customer.at(-3.15, 1.95, clock < 13 ? 60 : -60 + 100 * smoothStepPose(clock, 16, 16.6), 0).pose(
            clock < 11.4
              ? duckPose
              : clock < 17
                ? {
                    ...relaxPose,
                    ...carryBoxPose,
                    head: [24, 0, 0],
                  }
                : clock < 21.4
                  ? {
                      ...relaxPose,
                      rightGrip: {
                        handPoint: [-0.22, 1.62, 0.46],
                        fingerDirection: [0.1, 0.5, 0.9],
                        palmNormal: [0.9, -0.3, 0],
                        elbowDirection: [-0.8, -1, -0.2],
                      },
                      leftGrip: mirrorGrip({
                        handPoint: [-0.27, 1.06, 0.38],
                        fingerDirection: [0.1, 0.05, 1],
                        palmNormal: [0, 1, 0],
                        elbowDirection: [-0.8, -1, -0.3],
                      }),
                      head: [0, 20 * Math.sin(clock * 5), 0],
                    }
                  : {
                      ...relaxPose,
                      ...(clock < 24.2 ? carryBoxPose : {}),
                    },
          );
        }
        if (clock > 17 && clock < 21.6) {
          const rightHand = customer.hand('R');
          placeBone(returnedItem, rightHand.x, rightHand.y - 0.32, rightHand.z, 10, 0, 14 * Math.sin(clock * 4));
        } else {
          hideBone(returnedItem);
        }
        queuers.forEach((queuer, i) => {
          const x = 1.15 + i * 1;
          const z = 1 + 0.25 * (i % 2);
          const joinsRestack = i < 3;
          const joinRestack = smoothStepPose(clock, 11.6 + i * 0.5, 12.6 + i * 0.5);
          const stepOut = smoothStepPose(clock, 8.5 + 0.12 * i, 8.95 + 0.12 * i);
          const isRestacking = clock > 24 && clock < 33.4;
          const throwPhase = ((clock - 24) * 1.35 + i * 0.25) % 1;
          queuer
            .at(
              x + (i == 3 ? 0.9 * stepOut : 0),
              z,
              clock > 24 && clock < 34 ? -90 - 20 * Math.sin(clock * 3 + i) : -90,
              clock > 34 || clock < 8 ? 0 : joinsRestack ? -0.5 * stepOut * (1 - joinRestack) : 0,
            )
            .pose(
              clock < 8.4
                ? {
                    ...relaxPose,
                    head: [-20 * smoothStepPose(clock, 4.6, 6) * (1 - smoothStepPose(clock, 6.6, 7.2)), 0, 0],
                    ...(i % 2 ? carryHands : {}),
                  }
                : joinRestack < 1 && joinsRestack
                  ? blendPoses(
                      duckPose,
                      {
                        ...namedPoses.reach,
                      },
                      joinRestack,
                    )
                  : isRestacking
                    ? {
                        ...relaxPose,
                        torso: [26 * (1 - throwPhase), 20 * Math.sin(clock * 4 + i), 0],
                        leftArm: [40 + 120 * throwPhase, 8, 0],
                        rightArm: [40 + 120 * throwPhase, 8, 0],
                        leftElbow: 20,
                        rightElbow: 20,
                        leftKnee: 20 * (1 - throwPhase),
                        rightKnee: 20 * (1 - throwPhase),
                      }
                    : clock > 17 && clock < 24
                      ? {
                          ...relaxPose,
                          rightGrip: {
                            ...handPoses.handOnHead,
                            handPoint: [-0.09, 1.765, 0.02 + 0.02 * Math.sin(clock * 7 + i)],
                          },
                          leftGrip: mirrorGrip(handPoses.handOnHip),
                          head: [10, 0, 0],
                        }
                      : relaxPose,
            );
        });
        smallOneBubble.show(-0.35, 2.15, 1.6, getShowWindow(clock, 0.7, 5));
        returnBubble.show(-0.9, 2.1, 2.2, getShowWindow(clock, 17.6, 22.2));
        allTogetherBubble.show(-1, 2.3, 0.6, getShowWindow(clock, 24, 28));
      },
    };
  },
};

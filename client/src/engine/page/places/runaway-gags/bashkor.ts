import { DEGREE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, mirrorHandPose, rampUpDown } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { buildSpokedWheel, cheerPose, makeTwoHandGrip, runawayPhase } from './kit.ts';
import { createPigeon } from '../center-gags/poet.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

interface Customer extends PosedPerson {
  /** с какой стороны очереди */
  side: number;
  queueIndex: number;
}

const armsForwardPose = {
  leftArm: [74, -4, 0],
  rightArm: [74, -4, 0],
  leftElbow: 22,
  rightElbow: 22,
  torso: [-6, 0, 0],
};

export const bashkorScene: Scene = {
  id: 'bashkor',
  title: 'Курьер: всё за один раз',
  words: ['курьер', 'коробки', 'посылки', 'доставка', 'литейный', 'маркетплейс'],
  x: 1808.3,
  y: -470,
  yaw: 181,
  cameraView: [0.55, 7.4, 0.05, -4, 8],
  clear: 10,
  size: 40,
  near: 80,
  r: 45,
  len: 31,
  note: 'Литейный проспект. Два рейса — для слабых духом, возврат — бесплатно.',
  build(stage) {
    const bikeBone = stage.bone();
    const wheelBones = [stage.bone(), stage.bone()];
    const cardboardColors = ['#c89a5a', '#b8864a', '#d8ac6c'];
    const boxes: Bone[] = [];
    stage.mesh(
      {
        bone: bikeBone,
      },
      (bike) => {
        const frameYellow = linearColor('#f2c21a', 0.1);
        const black = linearColor('#17181a');
        addTubePath(
          bike,
          [
            [0, 0.36, -0.6],
            [0, 0.42, 0],
            [0, 0.36, -0.6],
          ],
          0.025,
          frameYellow,
          6,
        );
        addTubePath(
          bike,
          [
            [0, 0.42, 0],
            [0, 0.92, -0.16],
            [0, 0.36, -0.6],
          ],
          0.028,
          frameYellow,
          6,
        );
        addTubePath(
          bike,
          [
            [0, 0.42, 0],
            [0, 0.88, 0.4],
            [0, 0.86, -0.14],
          ],
          0.03,
          frameYellow,
          6,
        );
        addTubePath(
          bike,
          [
            [0, 0.36, 0.62],
            [0, 0.9, 0.4],
            [0, 1.06, 0.36],
          ],
          0.03,
          frameYellow,
          6,
        );
        addTubePath(
          bike,
          [
            [-0.28, 1.08, 0.28],
            [0, 1.08, 0.38],
            [0.28, 1.08, 0.28],
          ],
          0.022,
          black,
          6,
        );
        bike.box(0, 0.92, -0.17, 0.16, 0.07, 0.28, black);
        bike.box(0, 0.8, -0.66, 0.62, 0.05, 0.62, black);
        for (const side of [-1, 1]) {
          addTubePath(
            bike,
            [
              [side * 0.06, 0.36, -0.6],
              [side * 0.24, 0.8, -0.66],
            ],
            0.02,
            black,
            5,
          );
        }
        addSphereShape(bike, 0, 0.92, 0.5, 0.06, linearColor('#ffffff', 0.7), 7);
      },
    );
    wheelBones.forEach((bone) =>
      stage.mesh(
        {
          bone,
        },
        (wheel) => buildSpokedWheel(wheel, 0.33, linearColor('#c8ccd0', 0.1), 10, 0.03),
      ),
    );
    const labelTexture = stage.paintTexture(150, 150, (ctx, width: number, height) => {
      ctx.fillStyle = '#e8e0cc';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#17181a';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(14 + i * 7.6, 16, 2 + ((i * 7) % 4), 50);
      }
      ctx.font = '900 34px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('ХРУПКО', width / 2, 112, 130);
    });
    for (let i = 0; i < 9; i++) {
      const bone = stage.bone();
      const boxWidth = 0.94 - 0.03 * (i % 3);
      stage.mesh(
        {
          bone,
        },
        (box) => {
          box.box(0, 0.01, 0, boxWidth, 0.82 - 0.02, boxWidth, linearColor(cardboardColors[i % 3]));
          box.box(0, 0.82 - 0.012, 0, 0.13, 0.006, boxWidth + 0.004, linearColor('#e8d8a8'));
          for (const side of [-1, 1]) {
            box.box(0, 0.012, side * (boxWidth / 2 + 0.002), 0.13, 0.82 - 0.02, 0.006, linearColor('#e8d8a8'));
          }
        },
      );
      if (i % 2 == 0) {
        stage.panel(
          {
            bone,
            x: -0.24,
            y: 0.12,
            z: boxWidth / 2 + 0.008,
          },
          0.32,
          0.32,
          labelTexture,
        );
      }
      stage.panel(
        {
          bone,
          x: boxWidth / 2 + 0.008,
          y: 0.2,
          z: 0.1,
          a: -90,
        },
        0.36,
        0.36,
        labelTexture,
      );
      boxes.push(bone);
    }
    const courier = stage.man({
      x: 0,
      z: -14,
      top: '#f2c21a',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#f2c21a',
      leftHandPose: 1,
      height: 1.78,
    });
    const customers: Customer[] = [];
    for (let i = 1; i < 9; i++) {
      const side = i % 2 ? -1 : 1;
      const isFemale = i % 3 == 0;
      customers.push(
        Object.assign(
          stage.man({
            x: side * 1.05,
            z: 0,
            a: 180,
            isFemale,
            top: ['#8a4fd0', '#e0402a', '#2f7fd0', '#2fae6e', '#33363b', '#ff7ab0', '#a8642a', '#5a6fd0'][i - 1],
            coat: i % 2,
            long: isFemale,
            pants: '#2b3040',
            hat: (['none', 'cap', 'beanie', 'none'] as const)[i % 4],
            hatc: '#c8281e',
            hair: ['#3a2416', '#c8a050', '#17120e'][i % 3],
            beard: i == 5,
            height: 1.62 + 0.05 * (i % 4),
          }),
          {
            side,
            queueIndex: i,
          },
        ),
      );
    }
    const pigeon = createPigeon(stage, 1.9);
    const whoseBubble = createThoughtSign(stage, 'Кому посылки?', 2.4);
    const mineBubble = createThoughtSign(stage, 'МНЕ!', 1.5);
    const oopsBubble = createThoughtSign(stage, 'Ой.', 1.1);
    const notMineBubble = createThoughtSign(stage, 'ЭТО НЕ МОЁ!', 2.7);
    const returnsBubble = createThoughtSign(
      stage,
      `\u0412\u043E\u0437\u0432\u0440\u0430\u0442
\u043F\u0440\u0438\u043D\u044F\u0442\u2026`,
      2,
    );
    const stopZ = -6.6;
    const getQueueZ = (queueIndex: number) => stopZ + 0.82 * (queueIndex + 0.5);
    const handlebarGrip = makeTwoHandGrip(0.25, 1.03, 0.42);
    const standingGrip = makeTwoHandGrip(0.25, 1.13, 0.42);
    const catchPose = {
      handPoint: [-0.48, 1.06, 0.36],
      fingerDirection: [0.05, -0.1, 1],
      palmNormal: [1, 0.2, 0],
      elbowDirection: [-1, -0.8, -0.2],
    };
    return {
      tick(clock: number) {
        clock = loopTime(clock, 31);
        const time = Math.max(0, clock);
        const rideIn = runawayPhase(time, 0, 4.2);
        const rideOut = runawayPhase(time, 23.8, 30.9);
        const travelled = 8 * (1 - (1 - rideIn) * (1 - rideIn)) * 1 + (rideOut > 0 ? 13.66 * (rideOut * rideOut * (3 - 2 * rideOut)) : 0);
        const straightLength = 8;
        const turnLength = 0.9 * Math.PI;
        let x;
        let z;
        let heading;
        if (travelled <= straightLength) {
          x = 0;
          z = -14 + travelled;
          heading = 0;
        } else if (travelled <= straightLength + turnLength) {
          const turnAngle = (travelled - straightLength) / 0.9;
          x = 0.9 - 0.9 * Math.cos(turnAngle);
          z = -6 + 0.9 * Math.sin(turnAngle);
          heading = turnAngle / DEGREE;
        } else if (travelled <= 2 * straightLength + turnLength) {
          x = 1.8;
          z = -6 - (travelled - straightLength - turnLength);
          heading = 180;
        } else {
          const turnAngle = (travelled - 2 * straightLength - turnLength) / 0.9;
          x = 0.9 + 0.9 * Math.cos(turnAngle);
          z = -14 - 0.9 * Math.sin(turnAngle);
          heading = 180 + turnAngle / DEGREE;
        }
        x = -x;
        heading = -heading;
        const headingRad = heading * DEGREE;
        const isRiding = (rideIn > 0 && rideIn < 1) || (rideOut > 0 && rideOut < 1);
        const toWorld = (offset: number) => [x + offset * Math.sin(headingRad), z + offset * Math.cos(headingRad)];
        bikeBone.set({
          x,
          z,
          a: -heading,
        });
        wheelBones.forEach((wheel, i) => {
          const [x, z] = toWorld(i ? 0.62 : -0.6);
          wheel.set({
            x,
            z,
            y: 0.36,
            a: -heading,
            pitch: travelled / 0.33 / DEGREE,
          });
        });
        courier.at(...(toWorld(-0.14) as Vec2), heading, isRiding ? 0.09 : 0).pose(
          isRiding
            ? {
                leftLeg: [52 + 24 * Math.sin(travelled * 3.2), 4],
                rightLeg: [52 - 24 * Math.sin(travelled * 3.2), 4],
                leftKnee: 66 + 26 * Math.cos(travelled * 3.2),
                rightKnee: 66 - 26 * Math.cos(travelled * 3.2),
                torso: [16, 0, 3 * Math.sin(travelled * 3)],
                rightGrip: handlebarGrip(1),
                leftGrip: handlebarGrip(-1),
                free: 1,
              }
            : blendPoses(
                {
                  ...namedPoses.relax,
                  leftLeg: [4, 14],
                  rightLeg: [4, 14],
                  rightGrip: standingGrip(1),
                  leftGrip: standingGrip(-1),
                },
                time < 9
                  ? {
                      rightArm: [150, 20, 0],
                      rightElbow: 10,
                      leftLeg: [4, 14],
                      rightLeg: [4, 14],
                      leftGrip: standingGrip(-1),
                    }
                  : {
                      rightGrip: handPoses.handOnHead,
                      leftGrip: mirrorHandPose(handPoses.handOnHead),
                      leftLeg: [4, 14],
                      rightLeg: [4, 14],
                      head: [time < 15 ? -30 : 16, 0, 0],
                    },
                Math.max(rampUpDown(time, 5.2, 5.6, 8.4, 9), rampUpDown(time, 11.6, 12, 15.5, 16), rampUpDown(time, 18, 18.4, 22.6, 23.2)),
              ),
        );
        const toppleStart = 11.4;
        const startWobble = time > 3.2 && time < toppleStart ? 15 * Math.exp(-(time - 3.2) * 0.42) * Math.sin((time - 3.2) * 2.3) : 0;
        const pedalWobble = isRiding ? 2.6 * Math.sin(time * 2.7) : 0;
        const stopWobble = time > 22.6 ? 4 * Math.exp(-(time - 22.6) * 0.5) * Math.sin((time - 22.6) * 2.4) : 0;
        const topple =
          time > toppleStart && time < 23
            ? Math.min(90, 2.2 * Math.cosh((time - toppleStart) * 1.4) - 2.2 + 1.2 * Math.sin(clampUnit(time - toppleStart) * Math.PI))
            : 0;
        const hasToppled = topple >= 90;
        const toppleEnd = toppleStart + Math.acosh(92.2 / 2.2) / 1.4;
        const [baseX, baseZ] = toWorld(-0.66);
        const lean =
          (hasToppled ? 0 : topple) +
          startWobble +
          stopWobble +
          (isRiding ? -7 * smoothStepPose(time, 0, 0.8) * (1 - smoothStepPose(time, 1.4, 2.4)) : 0);
        boxes.forEach((box, i) => {
          const stackHeight = 0.82 * i;
          const flex = 0.35 + (0.65 * (i + 0.5)) / 9;
          const tilt = (lean * (topple > 0 ? 1 : flex) + pedalWobble * flex) * DEGREE;
          const sag = isRiding ? 0.05 * i * flex * Math.sin(time * 2.1) : 0;
          const stackedSpot = {
            x: baseX + stackHeight * Math.sin(tilt) * Math.sin(headingRad) + sag * Math.cos(headingRad),
            y: 0.86 + stackHeight * Math.cos(tilt),
            z: baseZ + stackHeight * Math.sin(tilt) * Math.cos(headingRad) - sag * Math.sin(headingRad),
            a: -heading,
            pitch: tilt / DEGREE,
          };
          if (!hasToppled || i == 0) {
            return box.set(
              i
                ? stackedSpot
                : {
                    ...stackedSpot,
                    x: baseX,
                    z: baseZ,
                    y: 0.86,
                    pitch: 0,
                  },
            );
          }
          const catcher = customers[i - 1];
          const catchTime = toppleEnd + 0.05;
          const returnStart = 19.4 + i * 0.3;
          const returning = runawayPhase(time, returnStart, returnStart + 0.75);
          const jolt = 0.2 * Math.exp(-(time - catchTime) * 4) * Math.cos((time - catchTime) * 14);
          const settle = smoothStepPose(time, catchTime + 0.3, catchTime + 0.9);
          const heldSpot = {
            x: catcher.side * 0.32 * settle,
            y: 0.86 - jolt - 0.02 * i + 0.03 * Math.sin(time * 20 + i) * (1 - settle),
            z: getQueueZ(i) - 0.82 / 2 + 0,
            pitch: 90,
          };
          const returnT = returning;
          box.set(
            returnT <= 0
              ? heldSpot
              : {
                  x: lerp(heldSpot.x, 0, returnT),
                  y: lerp(heldSpot.y, 0.86 + stackHeight, returnT) + 4 * 1.1 * returnT * (1 - returnT),
                  z: lerp(heldSpot.z, stopZ + 0, returnT),
                  pitch: lerp(90, 0, returnT),
                  roll: 360 * returnT * catcher.side,
                },
          );
        });
        customers.forEach((customer) => {
          const queueIndex = customer.queueIndex;
          const z = getQueueZ(queueIndex);
          const catchTime = toppleEnd + 0.05;
          const returnStart = 19.4 + queueIndex * 0.3;
          const holding =
            smoothStepPose(time, toppleEnd - 0.5, toppleEnd - 0.1) * (1 - smoothStepPose(time, returnStart, returnStart + 0.3));
          const squat = holding * rampUpDown(time, toppleEnd, toppleEnd + 0.12, toppleEnd + 0.3, toppleEnd + 0.9);
          const stepAside = rampUpDown(time, 3.4, 3.7, 5, 5.6);
          const rejoicing = rampUpDown(time, 6.6 + queueIndex * 0.05, 6.9 + queueIndex * 0.05, 9.2, 9.6);
          const refusing = rampUpDown(time, 16.6, 16.9, 18.8, 19.2);
          customer
            .at(
              customer.side * (1.3 - 0.28 * holding + 0.35 * stepAside),
              z,
              lerp(
                180 - customer.side * 18,
                -customer.side * 90,
                Math.max(holding, smoothStepPose(time, toppleEnd - 1.6, toppleEnd - 1) * (1 - smoothStepPose(time, 23, 24.4))),
              ),
            )
            .pose(
              blendPoses(
                blendPoses(
                  blendPoses(
                    {
                      ...namedPoses.relax,
                      head: [time < 13 ? -16 - 6 * Math.sin(time + queueIndex) : 0, 0, 0],
                    },
                    {
                      rightGrip: handPoses.handOnHead,
                      leftGrip: mirrorHandPose(handPoses.stopHand),
                      torso: [-10, 0, 0],
                      head: [-24, 0, 0],
                    },
                    Math.max(stepAside, rampUpDown(time, 12, 12.8, toppleEnd - 0.6, toppleEnd - 0.3)),
                  ),
                  {
                    ...cheerPose,
                    leftArm: [10, 8, 0],
                    dy: 0.12 * Math.abs(Math.sin(time * 8 + queueIndex)),
                  },
                  rejoicing,
                ),
                {
                  ...armsForwardPose,
                  leftArm: undefined,
                  rightArm: undefined,
                  rightGrip: catchPose,
                  leftGrip: mirrorHandPose(catchPose),
                  leftLeg: [20 * squat, 8],
                  rightLeg: [20 * squat, 8],
                  leftKnee: 44 * squat + 4,
                  rightKnee: 44 * squat + 4,
                  head: [refusing > 0.1 ? 0 : 26, refusing * 30 * Math.sin(time * 12 + queueIndex), 0],
                },
                holding,
              ),
            );
        });
        const pigeonIn = runawayPhase(time, 9.4, 11.2);
        const pigeonOut = runawayPhase(time, 12.4, 15);
        const topY = 0.86 + 0.82 * 9;
        if (pigeonIn <= 0 || pigeonOut >= 1) {
          pigeon.set(null);
        } else if (pigeonIn < 1) {
          pigeon.set(lerp(-5, 0, pigeonIn), topY + 3 * (1 - pigeonIn) * (1 - pigeonIn), lerp(-12, stopZ, pigeonIn), 60, {
            flapTime: time,
          });
        } else if (pigeonOut <= 0) {
          pigeon.set(0, topY - 0.02, stopZ + 0.82 * 9 * Math.sin(lean * DEGREE), 0, {
            nod: Math.sin(time * 9),
            headYaw: 30 * Math.sin(time * 5),
          });
        } else {
          pigeon.set(lerp(0, 5, pigeonOut), topY + 3 * pigeonOut, lerp(stopZ, -14, pigeonOut), 150, {
            flapTime: time,
          });
        }
        whoseBubble.show(-1.2, 2.5, -5.3, rampUpDown(time, 5, 5.3, 7, 7.3) * 1.2);
        mineBubble.show(0.6, 2.75, -2.6, rampUpDown(time, 7, 7.2, 9.2, 9.4) * 1.5);
        oopsBubble.show(-1.2, 2.4, -5.4, rampUpDown(time, 11.7, 11.9, 13.4, 13.7) * 1.4);
        notMineBubble.show(0.2, 2.6, -2.6, rampUpDown(time, 16.4, 16.7, 19.2, 19.5) * 1.35);
        returnsBubble.show(-1.2, 2.6, -5.4, rampUpDown(time, 22.4, 22.7, 25, 25.3) * 1.2);
      },
    };
  },
};

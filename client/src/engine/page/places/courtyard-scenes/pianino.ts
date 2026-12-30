import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, clampNonNegative, createStretchRod, twoHandShaftGrip } from '../roadside-gags/kit.ts';
import { manLocalToScene } from '../roadside-gags/six.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const pianinoScene: Scene = {
  id: 'pianino',
  title: 'Пианино на пятый этаж без лифта',
  words: ['пианино', 'грузчики', 'пятый этаж', 'лифт', 'блок', 'противовес', 'рояль'],
  x: 86.8,
  y: -2457.7,
  yaw: -94.1,
  cameraView: [0.4, 11.4, 0.3, -1, 14],
  size: 24,
  clear: 7,
  note: 'Лифта нет, зато есть физика. Кто тяжелее, тот и внизу, а пианино ещё и расстроено.',
  build(stage) {
    const steelColor = linearColor('#4a4d52', 0.1);
    const pianoBlack = linearColor('#1a1412', 0.1);
    const beamY = 8.35;
    const pianoPulleyX = -0.7;
    const moverPulleyX = 1.5;
    const pulleyZ = 0.35;
    stage.mesh({}, (painter) => {
      painter.box(0.4, beamY + 0.35, -1.2, 3.3, 0.2, 0.2, steelColor);
      for (const pulleyX of [pianoPulleyX, moverPulleyX]) {
        painter.box(pulleyX, beamY + 0.12, -1.3, 0.14, 0.14, 3.6, steelColor);
        addTubePath(
          painter,
          [
            [pulleyX, beamY, pulleyZ - 0.05],
            [pulleyX, beamY, pulleyZ + 0.05],
          ],
          0.22,
          linearColor('#b0863a', 0.1),
          14,
        );
        painter.box(pulleyX, beamY, pulleyZ - 0.09, 0.05, 0.4, 0.03, steelColor);
      }
    });
    stage.mesh(
      {
        x: 0.4,
        z: -2.95,
      },
      (painter) => {
        const frameWhite = linearColor('#efe7d6');
        painter.box(0, 5.6, 0, 1.5, 1.9, 0.12, frameWhite);
        painter.box(0, 5.7, 0.05, 1.2, 1.65, 0.06, [1, 0.75, 0.36, 0.8]);
        painter.box(0, 5.5, 0.2, 1.8, 0.1, 0.42, frameWhite);
        for (const side of [-1, 1]) {
          painter.box(side * 0.98, 5.7, 0.35, 0.05, 1.65, 0.6, frameWhite);
        }
        for (const potX of [-0.55, 0.6]) {
          painter.cylinder(
            potX,
            5.6,
            0.28,
            [
              [0.09, 0],
              [0.12, 0.18],
            ],
            linearColor('#b5602a'),
            8,
          );
          addSphereShape(painter, potX, 5.88, 0.28, 0.15, linearColor('#d8304a'), 7);
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 2.9,
        y: 0.3,
        z: -2.7,
      },
      1.5,
      1.05,
      `\u041B\u0418\u0424\u0422
\u041D\u0415 \u0420\u0410\u0411\u041E\u0422\u0410\u0415\u0422
\u0421 1911 \u0413\u041E\u0414\u0410`,
      {
        background: '#f4f0e4',
        textColor: '#8a1f1f',
        edge: '#8a1f1f',
      },
    );
    const pianoBone = stage.bone();
    stage.mesh(
      {
        bone: pianoBone,
      },
      (painter) => {
        painter.box(0, 0.1, -0.12, 1.5, 1.2, 0.42, pianoBlack);
        painter.box(0, 1.3, -0.1, 1.56, 0.05, 0.5, pianoBlack);
        painter.box(0, 0.62, 0.2, 1.5, 0.12, 0.4, pianoBlack);
        painter.box(0, 0.74, 0.23, 1.34, 0.03, 0.24, linearColor('#f8f4e8'));
        for (let i = 0; i < 13; i++) {
          if (i % 7 != 2 && i % 7 != 6) {
            painter.box(-0.58 + i * 0.098, 0.765, 0.18, 0.05, 0.03, 0.14, linearColor('#0c0c0e'));
          }
        }
        for (const side of [-1, 1]) {
          painter.box(side * 0.68, 0.1, 0.3, 0.09, 0.55, 0.1, pianoBlack);
          painter.box(side * 0.35, 1.05, 0.11, 0.05, 0.05, 0.12, linearColor('#c9a227', 0.1));
        }
        for (const wheelX of [-0.6, 0.6]) {
          for (const wheelZ of [-0.25, 0.3]) {
            addSphereShape(painter, wheelX, 0.05, wheelZ, 0.06, linearColor('#8d949a', 0.1), 6);
          }
        }
        addTubePath(
          painter,
          [
            [-0.75, 0.35, 0.13],
            [-0.77, 1.36, -0.1],
            [0, 2.15, -0.05],
            [0.77, 1.36, -0.1],
            [0.75, 0.35, 0.13],
          ],
          0.025,
          linearColor('#d8c48a'),
          5,
        );
      },
    );
    const ropes = [0, 1, 2].map(() => createStretchRod(stage, 0.028, linearColor('#d8c48a'), 5));
    const movers = ([
      ['#2f5bb7', 0.6, 'cap', '#22252b'],
      ['#7a9a3a', 0.2, 'beanie', '#c8302a'],
      ['#e8502a', 0.9, 'none'],
    ] as [string, number, HatKind, string?][]).map(([topColor, fat, hat, hatColor], i) =>
      stage.man({
        x: moverPulleyX + 0.5 * i,
        z: 0.5,
        a: -90,
        top: topColor,
        fat,
        hat,
        hatc: hatColor,
        pants: '#3a4152',
        bald: i == 2,
        beard: i != 1,
        glove: '#d8c9a0',
        rightHandPose: 1,
        leftHandPose: 1,
        solid: false,
      }),
    );
    const upperRope = createStretchRod(stage, 0.028, linearColor('#d8c48a'), 5);
    const lowerRope = createStretchRod(stage, 0.028, linearColor('#d8c48a'), 5);
    const grannyBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: grannyBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.2, 0, 0.16, linearColor('#e0b498'), 10, 1.15);
        addSphereShape(painter, 0, 0.3, -0.05, 0.17, linearColor('#e8e4da'), 9, 0.9);
        addSphereShape(painter, 0, 0.47, -0.06, 0.08, linearColor('#e8e4da'), 7);
        painter.loft(
          [ellipseRing(-0.45, 0, 0, 0.34, 0.18), ellipseRing(-0.1, 0, 0, 0.27, 0.15), ellipseRing(0.04, 0, 0, 0.09, 0.08)],
          linearColor('#7a5a9a'),
          1,
        );
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.05 - 0.035, 0.22, 0.16],
              [side * 0.05 + 0.035, 0.22, 0.16],
            ],
            0.035,
            [0.03, 0.03, 0.04, 0.3],
            8,
          );
          addTubePath(
            painter,
            [
              [side * 0.3, -0.12, 0],
              [side * 0.42, -0.28, 0.2],
              [side * 0.26, -0.3, 0.4],
            ],
            0.055,
            linearColor('#7a5a9a'),
            6,
          );
        }
      },
    );
    const cat = createCat(stage, HIDDEN_PLACE, '#d8d2c6');
    const notes = [...Array(8)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const noteColor = linearColor(['#17181a', '#e0467a', '#2f5bb7'][i % 3], 2);
          addSphereShape(painter, 0, 0, 0, 0.12, noteColor, 8, 0.8);
          painter.box(0.1, 0, 0, 0.03, 0.5, 0.03, noteColor);
          painter.box(0.18, 0.4, 0, 0.18, 0.1, 0.03, noteColor);
        },
      );
      return bone;
    });
    const dustPuffs = [...Array(8)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => addSphereShape(painter, 0, 0, 0, 0.3, linearColor('#b8b0a4'), 7, 0.7),
      );
      return bone;
    });
    const heaveBubble = createThoughtSign(stage, 'И — взяли!', 2);
    const oopsBubble = createThoughtSign(stage, 'Ой', 1);
    const teaBubble = createThoughtSign(
      stage,
      `\u041C\u0430\u043B\u044C\u0447\u0438\u043A\u0438,
\u0447\u0430\u0439\u043A\u0443?`,
      2.1,
    );
    const wrongEntranceBubble = createThoughtSign(
      stage,
      `\u0412\u0430\u043C \u0432 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u0439
\u043F\u043E\u0434\u044A\u0435\u0437\u0434`,
      2.6,
    );
    const crashBubble = createThoughtSign(stage, 'ДЗЫНЬ-ДРЯМ!', 2.6);
    return {
      tick(time: number) {
        time = loopTime(time, 32);
        const clock = clampNonNegative(time);
        const liftHeight = 5.2;
        const pullCount = 8;
        const pullPhase = clampUnit((clock - 0.8) / 7.2) * pullCount;
        const pullIndex = Math.floor(pullPhase);
        const pullFraction = pullPhase - pullIndex;
        const raisedHeight =
          clock < 8 ? Math.min(liftHeight, ((pullIndex + smoothStepPose(pullFraction, 0.15, 0.7)) * liftHeight) / pullCount) : liftHeight;
        const fallAcceleration = 1.75;
        const fallDuration = Math.sqrt((2 * liftHeight) / fallAcceleration);
        let pianoY = raisedHeight;
        let moversY = 0;
        const sinceRelease = clock - 9;
        if (sinceRelease > 0) {
          if (sinceRelease < fallDuration) {
            pianoY = liftHeight - (fallAcceleration / 2) * sinceRelease * sinceRelease;
          } else {
            const sinceImpact = sinceRelease - fallDuration;
            pianoY = 0.16 * Math.abs(Math.sin(sinceImpact * 7)) * Math.exp(-sinceImpact * 2.4);
          }
          moversY = liftHeight - pianoY;
        }
        const secondLift = smoothStepPose(clock, 19.4, 23.6);
        if (clock > 19.4) {
          pianoY = liftHeight * secondLift;
          moversY = liftHeight - pianoY;
        }
        if (clock > 25.4) {
          pianoY = liftHeight * (1 - smoothStepPose(clock, 25.4, 31));
          moversY = 0;
        }
        const pianoSway = (sinceRelease > 0 && sinceRelease < fallDuration ? 3 : 1) * Math.sin(clock * 2.3) * (pianoY > 0.1 ? 1.4 : 0);
        pianoBone.set({
          x: pianoPulleyX + Math.sin(pianoSway * DEGREE) * -(beamY - pianoY - 2),
          y: pianoY,
          z: pulleyZ,
          roll: pianoSway,
        });
        const unusedPoint = [pianoPulleyX + Math.sin(pianoSway * DEGREE) * -(beamY - pianoY - 2) * 0 + pianoPulleyX * 0 - 0, 0];
        ropes[0](
          [pianoPulleyX, beamY - 0.2, pulleyZ],
          [
            pianoPulleyX - Math.sin(pianoSway * DEGREE) * (beamY - pianoY - 2) - Math.sin(pianoSway * DEGREE) * 2.15,
            pianoY + 2.13 * Math.cos(pianoSway * DEGREE),
            pulleyZ - 0.05,
          ],
        );
        ropes[1]([pianoPulleyX, beamY + 0.2, pulleyZ], [moverPulleyX, beamY + 0.2, pulleyZ]);
        const areMoversUp = moversY > 0.05;
        const moversSway = areMoversUp ? 6 * Math.sin(clock * 1.9) : 0;
        let ropeHand: number[] | null = null;
        movers.forEach((mover, i) => {
          if (areMoversUp) {
            const hangHeight = moversY - 0.05 - i * 1.02;
            const footY = Math.max(0, hangHeight);
            const hangX =
              moverPulleyX + Math.sin(moversSway * DEGREE) * (beamY - moversY + i) * 0.5 + 0.55 * i * (1 - clampUnit((moversY - 0) / 2.4));
            mover.y = footY;
            mover.at(hangX + (i % 2 ? 0.16 : -0.12), 0.42 + 0.1 * i, i % 2 ? -60 : 120, footY);
            let grip;
            if (!i) {
              grip = twoHandShaftGrip([0, 2, 0.1], [0, 1.87, 0.1], {
                rightElbow: [-1, -0.2, 0.3],
                leftElbow: [1, -0.2, 0.3],
              });
            } else {
              const upperMover = movers[i - 1];
              const legPoints = [7, 9]
                .map((boneIndex) => {
                  const matrix = upperMover.boneMatrices[boneIndex].elements;
                  const offsetX = boneIndex == 7 ? 0.095 : -0.095;
                  const point = [0, 1, 2].map((k) => matrix[k] * offsetX + matrix[k + 4] * 0.6 + matrix[k + 12]);
                  return handPoses.toManLocal(mover, point);
                })
                .sort((first, second) => first[0] - second[0]);
              grip = {
                rightGrip: {
                  root: 1,
                  handPoint: [legPoints[0][0] - 0.075, legPoints[0][1], legPoints[0][2]],
                  fingerDirection: [0.25, 0.45, 0.85],
                  palmNormal: [1, 0, -0.25],
                  elbowDirection: [-1, -0.5, 0.2],
                },
                leftGrip: {
                  root: 1,
                  handPoint: [legPoints[1][0] + 0.075, legPoints[1][1], legPoints[1][2]],
                  fingerDirection: [-0.25, 0.45, 0.85],
                  palmNormal: [-1, 0, -0.25],
                  elbowDirection: [1, -0.5, 0.2],
                },
              };
            }
            mover.pose({
              ...grip,
              head: [i == 0 ? -20 : -34, 0, 0],
              torso: [4, 0, 0],
              leftLeg: [14 * Math.sin(clock * (sinceRelease < fallDuration ? 14 : 5) + i), 8],
              rightLeg: [-14 * Math.sin(clock * (sinceRelease < fallDuration ? 14 : 5) + i), 8],
              leftKnee: 20,
              rightKnee: 26,
              free: 1,
              roll: moversSway * 0.6,
            });
            if (i == 0) {
              ropeHand = manLocalToScene(mover, [0, 1.93, 0.1]);
              upperRope();
              lowerRope(ropeHand, [ropeHand[0] + 0.02, Math.max(0.03, ropeHand[1] - 2.6), ropeHand[2] - 0.25]);
            }
          } else {
            const standX = moverPulleyX + 0.75 + 0.72 * i;
            const pull =
              clock < 8.2
                ? smoothStepPose(pullFraction, 0.15, 0.6) * (1 - smoothStepPose(pullFraction, 0.75, 1))
                : clock > 25.4
                  ? 0.6 + 0.2 * Math.sin(clock * 3)
                  : 0.3;
            mover.y = 0;
            mover.at(standX - (clock > 25.4 && clock < 31 ? 0.25 * Math.sin(clock * 2.2) : 0), 0.45, -90, 0);
            const handX = standX - 0.3 + 0.3 * pull;
            const ropeHeight = (x: number) => 1.36 - 0.12 * (x - moverPulleyX - 0.3);
            const ropePoint = (x: number) => [x, ropeHeight(x), 0.66];
            mover.pose({
              tilt: -13 * pull - 4,
              torso: [0, -32, 0],
              rightGrip: handPoses.hold(mover, 0, ropePoint(handX), [-1, 0.12, 0], [1, 0, 0], [-1, -0.7, -0.4]),
              leftGrip: handPoses.hold(mover, 1, ropePoint(handX + 0.24), [-1, 0.12, 0], [-1, 0, 0], [0.6, -1, -0.6]),
              leftLeg: [22 + 10 * pull, 6],
              rightLeg: [-6, 6],
              leftKnee: 14,
              rightKnee: 16,
              head: [-12, 0, 0],
            });
            if (i == 0) {
              ropeHand = ropePoint(handX - 0.05);
            }
            if (i == 2) {
              const ropeEndX = handX + 0.75;
              upperRope(ropeHand, [ropeEndX, ropeHeight(ropeEndX), 0.66]);
              lowerRope([ropeEndX, ropeHeight(ropeEndX), 0.66], [ropeEndX + 0.25, 0.02, 0.72]);
            }
          }
        });
        ropes[2]([moverPulleyX, beamY, pulleyZ], ropeHand!.slice(0, 3));
        const grannyShown = rampUpDown(clock, 11.6, 12.2, 25, 25.6);
        const unusedRamp = rampUpDown(clock, 14.8, 15.4, 16.4, 17);
        grannyBone.set(
          grannyShown > 0.02
            ? {
                x: 0.35,
                y: 6.3,
                z: lerp(-3.6, -2.72, grannyShown),
                pitch: 14,
                a: -30,
                roll: 4 * Math.sin(clock * 2),
              }
            : HIDDEN_PLACE,
        );
        const catJump = clampUnit((clock - 18.2) / 0.7);
        const windowPerch = [0.75, 5.62, -2.6];
        if (clock > 13 && clock < 18.2) {
          cat.set(
            {
              x: windowPerch[0],
              y: windowPerch[1],
              z: windowPerch[2],
              a: 0,
              scale: 0.95,
            },
            30 * Math.sin(clock),
            20 * Math.sin(clock * 2),
          );
        } else if (clock >= 18.2 && clock < 25.4) {
          const landingPoint = [moverPulleyX - 0.12, moversY + 1.72, 0.42];
          cat.set(
            {
              x: lerp(windowPerch[0], landingPoint[0], catJump),
              y: lerp(windowPerch[1], landingPoint[1], catJump) + 0.7 * Math.sin(catJump * Math.PI),
              z: lerp(windowPerch[2], landingPoint[2], catJump),
              a: 0,
              scale: 0.95,
            },
            20 * Math.sin(clock * 1.4),
            20 * Math.sin(clock * 3),
          );
        } else {
          cat.set(
            {
              x: windowPerch[0],
              y: windowPerch[1],
              z: windowPerch[2],
              a: 0,
              scale: 0.95,
            },
            20 * Math.sin(clock),
            20 * Math.sin(clock),
          );
        }
        const sinceCrash = sinceRelease - fallDuration;
        notes.forEach((note, i) => {
          const t = (sinceCrash - i * 0.05) / 2.2;
          note.set(
            t > 0 && t < 1
              ? {
                  x: pianoPulleyX + Math.cos(i * 0.8) * 2.6 * t,
                  y: 0.9 + 3.4 * t - 1.2 * t * t + (i % 3) * 0.5 * t,
                  z: 0.7 + 0.4 * Math.sin(i),
                  roll: 20 * Math.sin(clock * 6 + i),
                  scale: 1.5 * (1 - smoothStepPose(t, 0.7, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        dustPuffs.forEach((puff, i) => {
          const t = sinceCrash / 1.3;
          const angle = (i / 8) * TAU;
          puff.set(
            t > 0 && t < 1
              ? {
                  x: pianoPulleyX + Math.cos(angle) * (0.7 + 1.2 * t),
                  y: 0.12 + 0.3 * t,
                  z: pulleyZ + Math.sin(angle) * (0.4 + 0.8 * t),
                  scale: (0.5 + t) * (1 - smoothStepPose(t, 0.4, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        heaveBubble.show(3.4, 2.15, 0.8, 1.3 * rampUpDown(clock, 1.4, 1.7, 4.4, 4.8));
        oopsBubble.show(1.6, lerp(2.2, 4.4, clampUnit((clock - 9) / 2)), 0.7, 1.4 * rampUpDown(clock, 9, 9.15, 10.6, 10.9));
        crashBubble.show(-1.5, 2, 0.9, 1.3 * rampUpDown(clock, 9 + fallDuration, 9.1 + fallDuration, 13.4, 13.8));
        teaBubble.show(0.4, 7, 0.9, 1.5 * rampUpDown(clock, 14, 14.3, 17, 17.4));
        wrongEntranceBubble.show(0.4, 7, 0.9, 1.5 * rampUpDown(clock, 21, 21.3, 25, 25.4));
      },
    };
  },
};

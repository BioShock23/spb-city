import { addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { TAU, clampNonNegative } from '../roadside-gags/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Mover extends PosedPerson {
  bellyBulge?: number;
}

export const divanScene: Scene = {
  id: 'divan',
  title: 'Грузчики потеряли диван',
  words: ['диван', 'грузчики', 'проходной двор', 'переезд', 'техноложка'],
  x: 197,
  y: -2562,
  yaw: 171,
  cameraView: [0.2, 7.6, 0.2, -1, -1],
  size: 20,
  clear: 8,
  note: 'Проходные дворы забирают мебель. Говорят, диван здесь ходит сам и ни в чём себе не отказывает.',
  build(stage) {
    const sofaRed = linearColor('#b8283a');
    const sofaDarkRed = linearColor('#8f1c2c');
    const sofaBone = stage.bone();
    const legBones = [0, 1, 2, 3].map(() => stage.bone());
    stage.mesh(
      {
        bone: sofaBone,
      },
      (painter) => {
        painter.box(0, 0.28, 0.05, 2.2, 0.3, 0.85, sofaDarkRed);
        for (const cushionX of [-0.52, 0.52]) {
          painter.box(cushionX, 0.52, 0.12, 1, 0.16, 0.72, sofaRed, 0.97, 0.95);
        }
        painter.box(0, 0.45, -0.35, 2.2, 0.75, 0.24, sofaRed, 0.98, 0.7);
        for (const side of [-1, 1]) {
          painter.box(side * 1.1, 0.28, 0.05, 0.24, 0.52, 0.88, sofaRed);
          addTubePath(
            painter,
            [
              [side * 1.1, 0.82, -0.38],
              [side * 1.1, 0.82, 0.48],
            ],
            0.14,
            sofaRed,
            10,
          );
        }
        for (let i = 0; i < 8; i++) {
          addSphereShape(painter, -0.87 + i * 0.25, 0.86, -0.23, 0.025, sofaDarkRed, 5);
        }
        painter.box(-0.62, 0.7, 0, 0.42, 0.36, 0.14, linearColor('#f2b705'));
      },
    );
    legBones.forEach((legBone) =>
      stage.mesh(
        {
          bone: legBone,
        },
        (painter) => {
          addTubePath(
            painter,
            [
              [0, 0, 0],
              [0, -0.18, 0.01],
              [0, -0.32, 0],
            ],
            [0.06, 0.045, 0.03],
            linearColor('#c98f4e', 0.1),
            7,
          );
          addSphereShape(painter, 0, -0.33, 0.03, 0.05, linearColor('#5a3a22'), 6, 0.7, 1, 1.4);
        },
      ),
    );
    const lampBone = stage.bone();
    stage.mesh(
      {
        bone: lampBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.16, 0],
            [0.16, 0.03],
            [0.02, 0.04],
            [0.02, 1.35],
          ],
          linearColor('#8a6a42'),
          10,
        );
        painter.cylinder(
          0,
          1.3,
          0,
          [
            [0.24, 0],
            [0.13, 0.3],
          ],
          [1, 0.8, 0.5, 0.7],
          12,
        );
      },
    );
    const movers = ([
      ['#2f6fc0', 'cap', '#22252b', 0.6, 1.78],
      ['#e8a81e', 'beanie', '#33363c', 0.15, 1.86],
    ] as [string, HatKind, string, number, number][]).map(([topColor, hat, hatColor, fat, height]): Mover =>
      stage.man({
        x: 0,
        z: 0,
        top: topColor,
        pants: '#33363f',
        hat,
        hatc: hatColor,
        fat,
        height,
        beard: fat > 0.5,
        glove: '#d8c9a0',
        solid: false,
      }),
    );
    movers.forEach((mover, i) => {
      mover.bellyBulge = i ? 0.15 : 0.6;
    });
    movers.forEach((mover) =>
      stage.mesh(
        {
          man: mover,
          hold: 'back',
        },
        (painter) => {
          for (const side of [-1, 1]) {
            addTubePath(
              painter,
              [
                [side * 0.13, 0.16, 0.05],
                [side * 0.15, -0.1, 0.285 + 0.05 * mover.bellyBulge!],
                [side * 0.1, -0.34, 0.275 + 0.07 * mover.bellyBulge!],
              ],
              0.025,
              linearColor('#f2ece0'),
              5,
            );
          }
        },
      ),
    );
    stage.mesh(
      {
        x: -4.4,
        z: -1.6,
        a: 12,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.8, 0.6, 0.6, linearColor('#b08a55'));
        painter.box(0.1, 0.6, 0, 0.55, 0.4, 0.45, linearColor('#a07c48'));
        painter.cylinder(
          -0.1,
          1,
          0,
          [
            [0.12, 0],
            [0.1, 0.2],
          ],
          linearColor('#b5602a'),
          8,
        );
        for (let i = 0; i < 7; i++) {
          addTubePath(
            painter,
            [
              [-0.1, 1.15, 0],
              [-0.1 + Math.cos(i) * 0.2, 1.5, Math.sin(i) * 0.2],
              [-0.1 + Math.cos(i) * 0.42, 1.5, Math.sin(i) * 0.42],
            ],
            [0.02, 0.05, 0.01],
            linearColor('#2f7a3c'),
            4,
          );
        }
      },
    );
    const whereSofaBubble = createThoughtSign(stage, 'Где диван?', 2.1);
    const wasHereBubble = createThoughtSign(stage, 'Тут стоял…', 2.1);
    const sitThinkBubble = createThoughtSign(
      stage,
      `\u041F\u0440\u0438\u0441\u044F\u0434\u0435\u043C,
\u043F\u043E\u0434\u0443\u043C\u0430\u0435\u043C`,
      2.3,
    );
    const notFarBubble = createThoughtSign(
      stage,
      `\u0414\u0430\u043B\u0435\u043A\u043E
\u043D\u0435 \u0443\u0448\u0451\u043B`,
      2,
    );
    const screamBubble = createThoughtSign(stage, 'А-а-а!', 1.6);
    return {
      tick(time: number) {
        time = loopTime(time, 34);
        const clock = clampNonNegative(time);
        const creepShift =
          smoothStepPose(clock, 1.2, 2.8) * 1.3 + smoothStepPose(clock, 4.6, 6.2) * 1.3 + smoothStepPose(clock, 8, 9.6) * 1.4;
        const lapShare = smoothStepPose(clock, 16.6, 18) * 0 + clampUnit((clock - 16.8) / 5.2);
        const eased = lapShare < 1 ? lapShare * lapShare * (3 - 2 * lapShare) : 1;
        const goHome = smoothStepPose(clock, 26, 32.6);
        const isCreeping = (clock > 1.2 && clock < 2.8) || (clock > 4.6 && clock < 6.2) || (clock > 8 && clock < 9.6);
        const isCircling = clock > 16.8 && clock < 22;
        let sofaX = -3.4 + creepShift;
        let sofaZ = -1.4;
        let unused = 0;
        if (clock > 16.8) {
          const angle = eased * TAU;
          sofaX = 0.6 + 2.7 * Math.sin(angle);
          sofaZ = -1.4 + 1.6 * (1 - Math.cos(angle)) * 0.9;
          unused = 0;
        }
        if (clock > 22.6) {
          sofaX = lerp(0.6, -3.4, goHome);
        }
        const isMoving = isCreeping || isCircling || (clock > 26 && clock < 32.6);
        const stepPhase = clock * (isCircling ? 15 : 12);
        const bounce = isMoving ? 0.05 * Math.abs(Math.sin(stepPhase)) : 0;
        const rock = isMoving ? 3 * Math.sin(stepPhase) : 0;
        const lift = isMoving ? 0.1 : 0;
        sofaBone.set({
          x: sofaX,
          y: bounce + lift,
          z: sofaZ,
          roll: rock,
          a: isCircling ? 12 * Math.sin(clock * 3) : 0,
        });
        legBones.forEach((leg, i) => {
          const side = i % 2 ? 1 : -1;
          const legZ = i < 2 ? 0.36 : -0.3;
          const swing = isMoving ? Math.sin(stepPhase + (i == 0 || i == 3 ? 0 : Math.PI)) : 0;
          leg.set({
            x: sofaX + side * 0.92,
            y: 0.33 + lift + bounce + Math.max(0, swing) * 0.07,
            z: sofaZ + legZ,
            roll: -34 * swing * (clock > 26 ? -1 : 1) * (isMoving ? 1 : 0),
            scale: 1,
          });
        });
        lampBone.set({
          x: sofaX + 1.02,
          y: bounce + lift + 0.8,
          z: sofaZ + 0,
          roll: rock * 1.6,
          scale: 0.62,
        });
        const puzzled = rampUpDown(clock, 2.7, 3, 4.2, 4.5) + rampUpDown(clock, 6.1, 6.4, 7.6, 7.9);
        const sit = smoothStepPose(clock, 12.4, 13.3) * (1 - smoothStepPose(clock, 22, 22.5));
        const unusedRise = smoothStepPose(clock, 22, 23);
        movers.forEach((mover, i) => {
          const side = i ? 1 : -1;
          let x;
          let z;
          let heading;
          let pose;
          const searchX = 0.3 + i * 1.15 + 1.7 * smoothStepPose(clock, 1, 9);
          if (clock < 11) {
            x = searchX;
            z = 0.5 + 0.3 * i;
            heading = puzzled > 0.3 ? -100 + (i ? 0 : 30) : clock < 1 ? 20 * side : 90;
            const isSearching = clock > 1 && clock < 9 && puzzled < 0.3;
            pose =
              puzzled > 0.3
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [0, (i ? 1 : -1) * 20 * Math.sin(clock * 4), 0],
                    },
                    handPoses.shrugHand,
                    handPoses.toLeftHand(handPoses.shrugHand),
                  )
                : isSearching
                  ? {
                      ...makeWalkPose(x * 1.1, 0.6),
                      ...(i
                        ? {
                            rightGrip: handPoses.shadeEyes,
                          }
                        : {}),
                      head: [-4, 24 * Math.sin(clock * 2 + i), 0],
                    }
                  : composePose(
                      {
                        ...namedPoses.relax,
                        head: [10, 0, 0],
                      },
                      handPoses.handOnHead,
                    );
          } else if (clock < 22) {
            const approach = smoothStepPose(clock, 11, 12.4);
            const seatX = sofaX + side * 0.5;
            x = lerp(searchX, seatX, approach);
            z = lerp(0.5 + 0.3 * i, sofaZ + 0.28, approach);
            heading = approach < 1 ? -120 : 0;
            pose =
              approach < 1
                ? makeWalkPose(clock * 1.4, 0.8)
                : blendPoses(
                    {
                      ...namedPoses.relax,
                    },
                    {
                      ...(isCircling
                        ? {
                            ...namedPoses.sit,
                            leftArm: [150 + 20 * Math.sin(clock * 12), 24, 0],
                            rightArm: [150 - 20 * Math.sin(clock * 12), 24, 0],
                            leftElbow: 20,
                            rightElbow: 20,
                          }
                        : i
                          ? composePose('sit', handPoses.handOnCheek, handPoses.toLeftHand(handPoses.handOnCheek))
                          : composePose('sit', handPoses.handOnChin)),
                      head: [isCircling ? -14 : 18, 0, 0],
                      torso: [isCircling ? -10 : 18, 0, 0],
                      leftLeg: [84 + (isCircling ? 14 * Math.sin(clock * 11) : 0), 6],
                      rightLeg: [84 - (isCircling ? 14 * Math.sin(clock * 11) : 0), 6],
                    },
                    sit,
                  );
            mover.at(x, z, heading, sit > 0.5 ? 0.1 + bounce + lift : 0);
            mover.y = sit > 0.5 ? 0.13 + bounce + lift : 0;
            mover.pose(pose);
            return;
          } else {
            const startle = smoothStepPose(clock, 22, 24.4);
            const goBack = smoothStepPose(clock, 28.5, 33);
            x = lerp(sofaX * 0 + 0.6 + side * 0.5, 2.4 + i * 1.3, startle);
            z = lerp(-1.1, 0.6 + 0.3 * i, startle);
            x = lerp(x, 0.3 + i * 1.15, goBack);
            z = lerp(z, 0.5 + 0.3 * i, goBack);
            heading = startle < 1 ? 80 : clock < 28.5 ? -95 : -90;
            pose =
              startle < 1
                ? makeWalkPose(clock * 2, 1.3)
                : goBack > 0 && goBack < 1
                  ? makeWalkPose(clock * 1.3, 0.7)
                  : clock < 28.5
                    ? i
                      ? composePose(
                          {
                            ...namedPoses.relax,
                            torso: [-6, 0, 0],
                          },
                          handPoses.handOnCheek,
                          handPoses.toLeftHand(handPoses.handOnCheek),
                        )
                      : composePose(
                          {
                            ...namedPoses.relax,
                            torso: [-6, 0, 0],
                          },
                          {
                            handPoint: [-0.17 + 0.03 * Math.sin(clock * 8), 1.47, 0.6],
                            fingerDirection: [0.05, 0.12, 1],
                            palmNormal: [0.5, -0.85, 0.1],
                            elbowDirection: [-0.6, -1, 0],
                          },
                        )
                    : namedPoses.relax;
            if (startle < 0.25) {
              mover.y = 0.5 * Math.sin(startle * 4 * Math.PI);
            } else {
              mover.y = 0;
            }
            mover.at(x, z, heading, mover.y).pose((pose.free, pose));
            return;
          }
          mover.y = 0;
          mover.at(x, z, heading, 0).pose(pose);
        });
        whereSofaBubble.show(1.9, 2.2, 0.7, 1.1 * rampUpDown(clock, 2.9, 3.1, 4.4, 4.7));
        wasHereBubble.show(2.9, 2.2, 0.9, 1.1 * rampUpDown(clock, 6.2, 6.4, 7.9, 8.2));
        notFarBubble.show(2.2, 2.2, 0.7, 1.1 * rampUpDown(clock, 8.6, 8.9, 10.8, 11.1));
        sitThinkBubble.show(sofaX, 1.95, sofaZ + 0.6, 1.1 * rampUpDown(clock, 13, 13.3, 16.2, 16.6));
        screamBubble.show(sofaX, 2.2, sofaZ + 0.6, 1.4 * rampUpDown(clock, 17, 17.1, 21.6, 21.9));
      },
    };
  },
};

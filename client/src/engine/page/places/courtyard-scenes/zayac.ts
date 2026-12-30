// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  attachToManBone,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, clampNonNegative } from '../roadside-gags/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const zayacScene: Scene = {
  id: 'zayac',
  title: 'Настоящий заяц и контролёры',
  words: ['заяц', 'контролёр', 'безбилетник', 'остановка', 'проездной', 'конюшенная'],
  x: 561,
  y: 297,
  yaw: 180,
  cameraView: [0, 8.4, 0, 0, 1],
  size: 20,
  clear: 8,
  note: 'Билет у него есть. Бегает он по другой причине.',
  build(stage) {
    stage.put('stop', {
      x: 0,
      z: -0.7,
    });
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      stage.solid(x, -0.9, 0.55);
    }
    const furGrey = linearColor('#9a8f84');
    const furWhite = linearColor('#efe8dc');
    const nosePink = linearColor('#e8a0a0');
    const hare = stage.man({
      x: 0,
      z: 0,
      height: 1.62,
      top: '#9a8f84',
      pants: '#9a8f84',
      shoes: '#efe8dc',
      skin: '#9a8f84',
      hair: '#9a8f84',
      bald: 1,
      glove: '#efe8dc',
      solid: false,
    });
    const ears = [stage.bone(), stage.bone()];
    const ticketBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        man: hare,
        hold: 'head',
      },
      (painter) => {
        addSphereShape(painter, 0, -0, 0, 0.185, furGrey, 12, 1.05, 0.95, 1.05);
        addSphereShape(painter, 0, -0.07, 0.13, 0.105, furWhite, 9, 0.8, 1.1);
        addSphereShape(painter, 0, -0.02, 0.225, 0.03, nosePink, 6);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.085, 0.05, 0.14, 0.04, [0.98, 0.98, 0.98, 0.1], 7, 1.3);
          addSphereShape(painter, side * 0.085, 0.045, 0.175, 0.02, [0.01, 0.01, 0.01, 0.1], 6, 1.3);
        }
        painter.box(0, -0.17, 0.2, 0.07, 0.09, 0.02, linearColor('#fffdf4'));
      },
    );
    stage.mesh(
      {
        man: hare,
        hold: 'hip',
      },
      (painter) => addSphereShape(painter, 0, -0.02, -0.2, 0.12, furWhite, 8),
    );
    stage.mesh(
      {
        man: hare,
        hold: 'back',
      },
      (painter) => {
        painter.loft([ellipseRing(0.13, 0, 0.13, 0.13, 0.12), ellipseRing(0.25, 0, 0.13, 0.11, 0.1)], linearColor('#d8231a'));
        painter.box(0.1, -0.2, 0.27, 0.11, 0.36, 0.03, linearColor('#d8231a'));
      },
    );
    ears.forEach((ear) =>
      stage.mesh(
        {
          bone: ear,
        },
        (painter) => {
          painter.loft(
            [
              ellipseRing(0, 0, 0, 0.045, 0.03, 8),
              ellipseRing(0.2, 0, 0, 0.075, 0.035, 8),
              ellipseRing(0.42, 0, 0, 0.06, 0.03, 8),
              ellipseRing(0.56, 0, 0, 0.012, 0.01, 8),
            ],
            furGrey,
            1,
          );
          painter.box(0, 0.06, 0.03, 0.06, 0.38, 0.012, nosePink, 0.6, 1);
        },
      ),
    );
    addSignPanel(
      stage,
      {
        bone: ticketBone,
      },
      0.95,
      0.5,
      'ПРОЕЗДНОЙ',
      {
        background: '#1f9a4a',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    addSignPanel(
      stage,
      {
        bone: ticketBone,
        a: 180,
        z: -0.014,
      },
      0.95,
      0.5,
      'ПРОЕЗДНОЙ',
      {
        background: '#1f9a4a',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const inspectors = ([
      ['m', 0.7, 1.72],
      ['f', 0.2, 1.68],
    ] as [string, number, number][]).map(([sex, fat, height], i) => {
      const inspector = stage.man({
        x: 0,
        z: 0,
        isFemale: i,
        height,
        fat,
        top: '#23407a',
        vest: '#2f6fd0',
        stripe: '#f4f4e8',
        pants: '#22252b',
        hat: 'cap',
        hatc: '#23407a',
        long: i,
        hair: i ? '#8a3a1c' : '#3a2414',
        solid: false,
      });
      const badge = stage.paintTexture(200, 56, (ctx, canvasWidth: number, canvasHeight: number) => {
        ctx.fillStyle = '#f4f4f0';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#23407a';
        ctx.font = '900 40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('КОНТРОЛЬ', canvasWidth / 2, canvasHeight / 2 + 2, 188);
      });
      const badgeBone = stage.bone();
      stage.panel(
        {
          bone: badgeBone,
          y: 1.24,
          z: 0.172 + fat * 0.075,
        },
        0.32,
        0.1,
        badge,
      );
      stage.panel(
        {
          bone: badgeBone,
          y: 1.26,
          z: -0.16 - fat * 0.075,
          a: 180,
        },
        0.34,
        0.11,
        badge,
      );
      return Object.assign(inspector, {
        badgeBone,
      });
    });
    const scannerBone = stage.bone();
    stage.mesh(
      {
        bone: scannerBone,
        x: -0.163,
        y: 0.815,
        z: 0.018,
      },
      (painter) => {
        painter.box(0, -0.15, 0, 0.05, 0.24, 0.11, linearColor('#22252a', 0.1));
        painter.box(0.028, -0.13, 0, 0.008, 0.09, 0.085, [0.2, 1, 0.4, 0.95]);
        for (let i = 0; i < 9; i++) {
          painter.box(0.028, -0.015 + ((i / 3) | 0) * 0.03, -0.03 + (i % 3) * 0.03, 0.008, 0.02, 0.02, linearColor('#c9ced3'));
        }
      },
    );
    const dustPuffs = [...Array(8)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => addSphereShape(painter, 0, 0, 0, 0.16, linearColor('#a8a49c'), 6, 0.7),
      );
      return bone;
    });
    const stopBubble = createThoughtSign(stage, 'Стоять! Билет!', 2.4);
    const hereBubble = createThoughtSign(stage, 'Вот', 1.2);
    const whyRunBubble = createThoughtSign(stage, 'А чего бежишь?', 2.6);
    const hareBubble = createThoughtSign(stage, 'Так я заяц', 2.2);
    const logicalBubble = createThoughtSign(stage, 'Логично', 1.8);
    return {
      tick(time: number) {
        time = loopTime(time, 27);
        const clock = clampNonNegative(time);
        const loopHalfWidth = 3.7;
        const loopHalfDepth = 2;
        const loopCenterZ = -0.35;
        const chaseShare = clampUnit(clock / 11.4);
        const chaseProgress =
          clock < 11.4 ? (chaseShare < 0.94 ? (chaseShare / 0.94) * 0.965 : 0.965 + 0.035 * smoothStepPose(chaseShare, 0.94, 1)) : 1;
        const secondRun = clampUnit((clock - 22) / 5);
        const loopAngle = 2 * TAU * chaseProgress + (clock > 22 ? TAU * secondRun * secondRun * (3 - 2 * secondRun) : 0);
        const loopPoint = (lag: number, unused = 0) => {
          const angle = loopAngle - lag;
          const x = Math.sin(angle) * loopHalfWidth;
          const z = loopCenterZ + Math.cos(angle) * loopHalfDepth;
          return [x, z, Math.atan2(Math.cos(angle) * loopHalfWidth, -Math.sin(angle) * loopHalfDepth) / DEGREE];
        };
        const stopped = smoothStepPose(clock, 11.2, 11.9) * (1 - smoothStepPose(clock, 21.6, 22.2));
        const running = 1 - stopped;
        const harePoint = loopPoint(0);
        const pawGrip = {
          handPoint: [-0.085, 1.24, 0.255],
          fingerDirection: [0.15, -0.72, 0.55],
          palmNormal: [0.1, -0.6, -0.75],
          elbowDirection: [-0.6, -1, -0.2],
        };
        const hop = Math.abs(Math.sin(clock * 6.2));
        const hopHeight = running * hop * 0.42 * (clock < 0.05 ? 0 : 1);
        const unusedWave = Math.cos(clock * 12.4);
        hare.at(lerp(harePoint[0], 0, 0), harePoint[1], lerp(harePoint[2], ((harePoint[2] > 90) as boolean, 0), stopped) * 1, hopHeight);
        hare.y = hopHeight;
        hare.pose(
          running > 0.4
            ? {
                torso: [24, 0, 0],
                leftLeg: [62 - 70 * hop, 8],
                rightLeg: [62 - 70 * hop, 8],
                leftKnee: 96 - 80 * hop,
                rightKnee: 96 - 80 * hop,
                rightGrip: pawGrip,
                leftGrip: handPoses.toLeftHand(pawGrip),
                head: [-18, 0, 0],
                free: 0,
              }
            : {
                ...namedPoses.relax,
                ...(clock < 20.6
                  ? {
                      rightGrip: {
                        handPoint: [-0.25, 1.9, 0.16],
                        fingerDirection: [0.05, 1, 0.05],
                        palmNormal: [0, -0.05, 1],
                        elbowDirection: [-1, -0.4, 0.1],
                      },
                    }
                  : {}),
                ...(clock > 16.4 && clock < 19.6
                  ? {
                      leftGrip: handPoses.toLeftHand(handPoses.shrugHand),
                    }
                  : {}),
                head: [-6, ((clock > 13.6 && clock < 20) as boolean, 0), 0],
              },
        );
        hare.y = hopHeight;
        const unusedMatrix = hare.boneMatrices[2];
        const headPosition = hare.head();
        ears.forEach((ear, i) => {
          const side = i ? -1 : 1;
          const radians = hare.a * DEGREE;
          const earX = headPosition.x + side * 0.07 * Math.cos(-radians);
          const earZ = headPosition.z + side * 0.07 * Math.sin(radians) * 1;
          ear.set({
            x: earX,
            y: headPosition.y + 0.1,
            z: earZ,
            a: -hare.a,
            roll: -side * (8 + 6 * Math.sin(clock * 2 + i)),
            pitch: running * (-46 - 26 * (hop - 0.5)) + (clock > 16.4 && clock < 19 ? -10 * Math.sin(clock * 5 + i * 2) : 0),
          });
        });
        const rightHand = hare.hand('R');
        ticketBone.set(
          stopped > 0.5 && clock < 20.6
            ? {
                x: rightHand.x,
                y: rightHand.y - 0.05,
                z: rightHand.z + 0.035,
                scale: 1.25,
                roll: 4 * Math.sin(clock * 3),
              }
            : HIDDEN_PLACE,
        );
        inspectors.forEach((inspector, i) => {
          const halt = smoothStepPose(clock, 11.6, 12.8) * (1 - smoothStepPose(clock, 22.4, 23.2));
          const chasePoint = loopPoint(lerp(0.62 + 0.42 * i, 0.5 + 0 * i, halt));
          const position = [lerp(chasePoint[0], i ? 1.35 : -1.25, halt), lerp(chasePoint[1], i ? 1.35 : 1.5, halt)];
          const haltHeading = lerp(chasePoint[2], i ? -60 : 62, halt);
          const isChasing = clock < 11.9 || clock > 22.4;
          inspector.at(position[0], position[1], isChasing ? chasePoint[2] : i ? -62 : 60).pose(
            isChasing
              ? {
                  ...makeWalkPose(clock * 2.3 + i * 0.4, 1.35),
                  leftElbow: 84,
                  rightElbow: 84,
                  torso: [16, 0, 0],
                }
              : clock < 13
                ? {
                    torso: [-14 * (13 - clock), 0, 0],
                    leftLeg: [20, 6],
                    rightLeg: [16, 6],
                    leftArm: [30, 40, 0],
                    rightArm: [30, 40, 0],
                  }
                : i == 0 && clock < 15.4
                  ? composePose(
                      {
                        ...namedPoses.relax,
                        torso: [10, 0, 0],
                      },
                      handPoses.giveHand,
                    )
                  : clock > 19 && clock < 22
                    ? composePose(
                        {
                          ...namedPoses.relax,
                          leftLeg: [0, 1],
                          rightLeg: [0, 1],
                        },
                        handPoses.saluteHand,
                      )
                    : i
                      ? {
                          ...namedPoses.crossed,
                          head: [4, 10 * Math.sin(clock * 2), 0],
                        }
                      : clock < 18
                        ? composePose('relax', handPoses.shrugHand, handPoses.toLeftHand(handPoses.shrugHand))
                        : namedPoses.belt,
          );
          attachToManBone(inspector.badgeBone, inspector, 1);
          if (i == 0) {
            scannerBone.set(clock > 12.8 && clock < 15.4 ? inspector.boneMatrices[14].clone() : HIDDEN_PLACE);
          }
        });
        dustPuffs.forEach((puff, i) => {
          const t = (clock * 2 + i / 8) % 1;
          const point = loopPoint(0.1 + 0.05 * i + t * 0.5);
          puff.set(
            running > 0.5 && clock > 0.4
              ? {
                  x: point[0],
                  y: 0.1 + 0.35 * t,
                  z: point[1],
                  scale: (0.4 + t) * (1 - smoothStepPose(t, 0.4, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        const shoutPoint = loopPoint(0.62);
        stopBubble.show(
          shoutPoint[0],
          2.75,
          Math.max(0.6, shoutPoint[1]),
          1.3 * (rampUpDown(clock, 1.6, 1.8, 4.6, 4.9) + rampUpDown(clock, 7.4, 7.6, 10, 10.3)),
        );
        hereBubble.show(0.1, 2.45, 0.2 + 1.6, 1.2 * rampUpDown(clock, 12.2, 12.4, 14.2, 14.5));
        whyRunBubble.show(-1.2, 2.05, 1.6, 1.2 * rampUpDown(clock, 15, 15.3, 17.2, 17.5));
        hareBubble.show(0.1, 2.45, 1.8, 1.25 * rampUpDown(clock, 17.6, 17.9, 19.8, 20.1));
        logicalBubble.show(1.35, 2, 1.45, 1.2 * rampUpDown(clock, 19.7, 20, 21.8, 22.1));
      },
    };
  },
};

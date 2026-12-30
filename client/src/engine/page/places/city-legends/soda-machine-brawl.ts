import {
  BELOW_GROUND,
  RADIANS_PER_DEGREE,
  attachMeshToHand,
  createSpeechBubble,
  fadeWindow,
  headingDegrees,
  placementToMatrix,
  poseWithHands,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { Vector3 } from 'three';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HandSide } from '../../people/figure.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';

/** сценка: пьяный дерётся с автоматом газировки Аркадием */
export const sodaMachineBrawlScene: Scene = {
  id: 'arkady',
  title: 'Разборка питерская',
  words: 'автомат аркадий академическая академка драка пьяный газировка автомат робот',
  x: 4579.8,
  y: 8204.4,
  yaw: 325,
  dist: 7,
  near: 40,
  r: 26,
  clear: 6,
  note: '«Академка» знаменита разборкой 2010 года. В нашей версии мужик требует сдачу с трёх копеек, а автомат Аркадий — уважения.',
  build(stage) {
    const signTexture = stage.paintTexture(315, 420, (painter, width: number, height: number) => {
      painter.scale(0.75, 0.75);
      width = 420;
      height = 560;
      painter.fillStyle = '#efe2c0';
      painter.fillRect(0, 0, width, height);
      painter.fillStyle = '#b3201b';
      painter.fillRect(0, 0, width, 96);
      painter.fillStyle = '#fff3d2';
      painter.font = '900 62px Arial,sans-serif';
      painter.textAlign = 'center';
      painter.fillText('ГАЗВОДА', width / 2, 71);
      for (const dialX of [118, 302]) {
        painter.fillStyle = '#2a2d33';
        painter.beginPath();
        painter.arc(dialX, 200, 76, 0, 7);
        painter.fill();
        painter.fillStyle = '#fffdf2';
        painter.beginPath();
        painter.arc(dialX, 200, 64, 0, 7);
        painter.fill();
        painter.strokeStyle = '#2a2d33';
        painter.lineWidth = 5;
        for (let i = 0; i < 9; i++) {
          const angle = (150 + i * 30) * RADIANS_PER_DEGREE;
          painter.beginPath();
          painter.moveTo(dialX + Math.cos(angle) * 62, 200 + Math.sin(angle) * 62);
          painter.lineTo(dialX + Math.cos(angle) * 48, 200 + Math.sin(angle) * 48);
          painter.stroke();
        }
      }
      painter.fillStyle = '#2a2d33';
      painter.font = '800 26px Arial,sans-serif';
      painter.fillText('С СИРОПОМ', 118, 318);
      painter.fillText('ЧИСТАЯ', 302, 318);
      painter.font = '900 40px Arial,sans-serif';
      painter.fillText('3 коп.', width / 2, height - 26);
    });
    const red = [0.5, 0.025, 0.02, 0.1];
    const cream = stage.color('#e8d9b4').concat(0.1);
    const steel = [0.42, 0.44, 0.46, 0.1];
    const black = [0.03, 0.03, 0.035, 0];
    const body = stage.bone();
    const leftBrow = stage.bone();
    const rightBrow = stage.bone();
    const eyes = [stage.bone(), stage.bone()];
    const arms = {
      L: [stage.bone(), stage.bone()],
      R: [stage.bone(), stage.bone()],
    };
    const legs = [stage.bone(), stage.bone()];
    const cup = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        bone: body,
      },
      (bodyMesh) => {
        bodyMesh.box(0, 0.62, 0, 1.06, 1.62, 0.72, red);
        bodyMesh.box(0, 2.24, 0, 1.14, 0.08, 0.8, cream);
        bodyMesh.box(0, 0.56, 0, 1.14, 0.08, 0.8, cream);
        bodyMesh.box(0, 2.215, 0.39, 1, 0.03, 0.05, [1, 0.86, 0.6, 0.95]);
        bodyMesh.box(0, 1, 0.37, 0.5, 0.17, 0.05, steel);
        bodyMesh.box(0, 1.075, 0.4, 0.26, 0.03, 0.03, black);
        bodyMesh.box(0, 0.7, 0.365, 0.44, 0.27, 0.02, black);
        for (const side of [-1, 1]) {
          bodyMesh.box(side * 0.56, 1.2, 0, 0.06, 0.7, 0.5, cream);
          bodyMesh.box(side * 0.24, 0.7, 0.39, 0.035, 0.3, 0.05, steel);
        }
        bodyMesh.box(0, 0.68, 0.4, 0.5, 0.035, 0.09, steel);
        bodyMesh.cylinder(
          0.34,
          2.32,
          -0.1,
          [
            [0.09, 0],
            [0.09, 0.16],
            [0.05, 0.2],
          ],
          steel,
          8,
        );
      },
    );
    stage.panel(
      {
        bone: body,
        y: 1.17,
        z: 0.366,
      },
      0.98,
      1.06,
      signTexture,
    );
    stage.panel(
      {
        bone: body,
        y: 1.17,
        z: 0.3661,
      },
      0.001,
      0.001,
      signTexture,
    );
    for (const eye of eyes) {
      stage.mesh(
        {
          bone: eye,
        },
        (eyeMesh) => {
          eyeMesh.box(0, -0.06, 0, 0.09, 0.12, 0.02, [0.02, 0.02, 0.025, 0]);
        },
      );
    }
    for (const brow of [leftBrow, rightBrow]) {
      stage.mesh(
        {
          bone: brow,
        },
        (browMesh) => browMesh.box(0, 0, 0, 0.34, 0.06, 0.05, red),
      );
    }
    for (const side of ['L', 'R'] as const) {
      stage.mesh(
        {
          bone: arms[side][0],
        },
        (upperArmMesh) => {
          upperArmMesh.box(0, -0.48, 0, 0.07, 0.5, 0.07, steel);
          upperArmMesh.box(0, -0.07, 0, 0.15, 0.15, 0.15, red);
        },
      );
      stage.mesh(
        {
          bone: arms[side][1],
        },
        (forearmMesh) => {
          forearmMesh.box(0, -0.44, 0, 0.065, 0.46, 0.065, steel);
          forearmMesh.box(0, -0.6, 0, 0.17, 0.18, 0.17, red);
          forearmMesh.box(0, -0.45, 0, 0.19, 0.04, 0.19, cream);
        },
      );
    }
    for (const leg of legs) {
      stage.mesh(
        {
          bone: leg,
        },
        (legMesh) => {
          legMesh.box(0, -0.52, 0, 0.07, 0.54, 0.07, steel);
          legMesh.box(0, -0.6, 0.06, 0.17, 0.09, 0.32, black);
        },
      );
    }
    stage.mesh(
      {
        bone: cup,
      },
      (cupMesh) => {
        cupMesh.cylinder(
          0,
          0.03,
          0,
          [
            [0.056, 0],
            [0.068, 0.12],
          ],
          [0.95, 0.5, 0.05, 0.7],
          10,
        );
        cupMesh.cylinder(
          0,
          0,
          0,
          [
            [0.052, 0],
            [0.056, 0.03],
          ],
          [0.8, 0.86, 0.88, 0.1],
          10,
        );
        cupMesh.cylinder(
          0,
          0.15,
          0,
          [
            [0.069, 0],
            [0.074, 0.06],
            [0.066, 0.06],
            [0.062, 0],
          ],
          [0.8, 0.86, 0.88, 0.1],
          10,
        );
      },
    );
    stage.solid(1, 0, 0.6);
    const drunk = stage.man({
      top: '#5d6b86',
      pants: '#2b2d33',
      shoes: '#30241a',
      hair: '#6a5a48',
      skin: '#dd9478',
      beard: 1,
      fat: 0.35,
      leftHandPose: 1,
      rightHandPose: 1,
    });
    attachMeshToHand(stage, drunk, 'L', (bottleMesh) =>
      bottleMesh.cylinder(
        0,
        -0.12,
        0,
        [
          [0.035, 0],
          [0.037, 0.2],
          [0.014, 0.27],
          [0.014, 0.33],
        ],
        [0.03, 0.12, 0.05, 0.1],
        8,
      ),
    );
    const punchTimes = [3.2, 6.2, 9.2];
    const knockoutTime = 11.2;
    const changeBubble = createSpeechBubble(stage, 'Сдачу давай!', 2);
    const noChangeBubble = createSpeechBubble(stage, 'Три копейки?|Сдачи нет', 2.3);
    const coolBubble = createSpeechBubble(stage, 'Остынь.|С сиропом', 2);
    const rematchBubble = createSpeechBubble(stage, 'Ещё раунд!', 1.9);
    const filmer = stage.man({
      x: -2.35,
      z: 1.75,
      top: '#c9b23a',
      pants: '#26324a',
      shoes: '#e9e7e0',
      hat: 'cap',
      hatc: '#7a1f1f',
      height: 1.74,
      phone: 1,
    });
    const brawlBubble = createSpeechBubble(stage, 'Это разборка|питерская!', 2.5);
    const filmingBubble = createSpeechBubble(stage, 'Не лезь,|я снимаю', 2.1);
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        const isRunning = time >= 0;
        const loopTime = elapsed < 2.4 ? elapsed : 2.4 + ((elapsed - 2.4) % 24);
        const down = smoothStepPose(loopTime, knockoutTime, knockoutTime + 0.75) * (1 - smoothStepPose(loopTime, 21.6, 23.4));
        const punches = punchTimes.map(
          (at) => smoothStepPose(loopTime, at - 0.35, at) * (1 - smoothStepPose(loopTime, at + 0.25, at + 0.9)),
        );
        const hit = Math.max(...punches);
        const victory = smoothStepPose(loopTime, knockoutTime + 1.8, knockoutTime + 3) * (1 - smoothStepPose(loopTime, 21, 22.4));
        const approach = smoothStepPose(elapsed, 0.2, 2.2);
        const drunkX = lerp(-2.6, -0.55, approach) + 0.28 * Math.sin(elapsed * 1.7) * (1 - down) + hit * 0.42 - down * 0.35;
        const drunkZ = 0.35 + 0.32 * Math.sin(elapsed * 1.1 + 1) * (1 - down) + (punches[1] - punches[0]) * 0.35;
        const sway = (9 * Math.sin(elapsed * 1.9) + 5 * Math.sin(elapsed * 3.1)) * (1 - down);
        const drunkPose = {
          ...blendPoses(
            {
              ...namedPoses.guard,
              torso: [12 + 10 * Math.sin(elapsed * 1.3), 14 * Math.sin(elapsed * 1.1), 0],
              head: [8 * Math.sin(elapsed * 2.1), 0, 14 * Math.sin(elapsed * 1.4)],
            },
            {
              ...namedPoses.punch,
              torso: [34, -46, 0],
            },
            hit,
          ),
          roll: sway,
        };
        if (approach < 1 && isRunning) {
          const stride = makeWalkPose(elapsed * 1.1, 0.8);
          Object.assign(drunkPose, {
            leftLeg: stride.leftLeg,
            rightLeg: stride.rightLeg,
            leftKnee: stride.leftKnee,
            rightKnee: stride.rightKnee,
          });
        }
        drunk.at(drunkX, drunkZ, lerp(-90, -90 + 40 * punches[2], 1) + 22 * Math.sin(elapsed * 0.9) * (1 - down)).pose(
          down > 0
            ? blendPoses(
                drunkPose,
                {
                  ...namedPoses.lie,
                  leftArm: [20, 70, 0],
                  rightArm: [10, 80, 0],
                  leftLeg: [8, 14],
                  rightLeg: [24, 18],
                  rightKnee: 40,
                  dy: 0.12 + 0.04 * Math.sin(elapsed * 2) * (loopTime > knockoutTime + 1 && loopTime < 21.6 ? 1 : 0),
                },
                down,
              )
            : drunkPose,
        );
        changeBubble(drunkX + 0.1, 2, 0.45, fadeWindow(loopTime, 3.6, 5.8));
        noChangeBubble(1.1, 2.75, 0.3, fadeWindow(loopTime, 6.4, 8.9));
        coolBubble(1.1, 2.75, 0.3, fadeWindow(loopTime, 13.4, 18));
        rematchBubble(drunkX - 0.1, lerp(1.2, 2, 1 - down), 0.5, fadeWindow(loopTime, 22.6, 25.4));
        {
          const orbit = 0.5 + 0.5 * Math.sin(elapsed * 0.35);
          const filmerX = lerp(-2.5, -1.75, orbit);
          const filmerZ = lerp(1.5, 2.25, orbit);
          const orbitSpeed = Math.abs(Math.cos(elapsed * 0.35));
          filmer.at(filmerX, filmerZ, headingDegrees(0.25 - filmerX, 0.2 - filmerZ)).pose(
            poseWithHands(
              {
                ...(isRunning && orbitSpeed > 0.35 ? makeWalkPose(elapsed * 0.7, 0.35) : namedPoses.relax),
                torso: [4 + 1.5 * Math.sin(elapsed * 2.3), 0, 0],
                head: [2, 0, 4 * Math.sin(elapsed * 0.8)],
              },
              handPoses.cameraGripRight,
              handPoses.cameraGripLeft,
            ),
          );
          brawlBubble(
            filmerX - 0.35,
            2.1,
            filmerZ,
            Math.max(fadeWindow(elapsed, 0.6, 3.4), fadeWindow(loopTime, 9.4, 12.6), fadeWindow(loopTime, 18.4, 21.4)),
          );
          filmingBubble(filmerX - 0.35, 2.1, filmerZ, fadeWindow(loopTime, 5, 6.6));
        }
        const tilt = punches[0] * -14 + punches[1] * 13 + punches[2] * -10;
        const hop = 0.03 * Math.abs(Math.sin(elapsed * 4)) * (1 - down);
        const machineYaw = 48 + 9 * Math.sin(elapsed * 0.8) * (1 - down) + victory * 8;
        const bodyMatrix = placementToMatrix({
          x: 0.95 + hit * 0.2 - victory * 0.2,
          y: hop + 0.6,
          z: 0,
          a: machineYaw,
          roll: tilt * 0.6 + hit * 8,
          pitch: -hit * 13 + victory * 13,
        }).multiply(
          placementToMatrix({
            y: -0.6,
          }),
        );
        body.set(bodyMatrix);
        const onBody = (offset: Placement) => bodyMatrix.clone().multiply(placementToMatrix(offset));
        const blink = fract(elapsed / 3.7) < 0.04 ? 0.12 : 1;
        eyes.forEach((eye, i) =>
          eye.set(
            onBody({
              x: (i ? 1 : -1) * 0.215 + 0.05 * Math.sin(elapsed * 1.3),
              y: 1.85 + -0.04 * victory,
              z: 0.385,
              scale: [1, blink, 1],
            }),
          ),
        );
        leftBrow.set(
          onBody({
            x: 0.215,
            y: 2.02 + 0.03 * victory,
            z: 0.4,
            roll: (1 - victory) * 16 - victory * 8,
          }),
        );
        rightBrow.set(
          onBody({
            x: -0.215,
            y: 2.02 + 0.03 * victory,
            z: 0.4,
            roll: -(1 - victory) * 16 + victory * 8,
          }),
        );
        const armSwing = (phase: number) => Math.sin(elapsed * 5 + phase) * 9 * (1 - victory);
        const poseArm = (side: HandSide, pitch: number, elbow: number, spread: number) => {
          const sign = side == 'L' ? 1 : -1;
          const shoulder = onBody({
            x: sign * 0.63,
            y: 1.78,
            z: 0,
          }).multiply(
            placementToMatrix({
              pitch: -pitch,
              roll: sign * spread,
            }),
          );
          arms[side][0].set(shoulder);
          const elbowMatrix = shoulder
            .clone()
            .multiply(
              placementToMatrix({
                y: -0.48,
              }),
            )
            .multiply(
              placementToMatrix({
                pitch: -elbow,
              }),
            );
          arms[side][1].set(elbowMatrix);
          return elbowMatrix;
        };
        poseArm('L', lerp(38 + armSwing(0), 6, Math.max(victory, down * 0.8)), lerp(102, 14, Math.max(victory, down * 0.8)), 10);
        const rightForearm = poseArm('R', lerp(44 + armSwing(2), 66, victory), lerp(98, 12, Math.max(victory, down * 0.8)), 8);
        if (victory > 0.02) {
          const cupPoint = new Vector3(0, -0.6, 0).applyMatrix4(rightForearm);
          cup.set({
            x: cupPoint.x - 0,
            y: cupPoint.y + 0.02,
            z: cupPoint.z + 0,
            a: 0,
            scale: 1.9 * victory,
          });
        } else {
          cup.set(BELOW_GROUND);
        }
        legs.forEach((leg, i) =>
          leg.set(
            placementToMatrix({
              x: 0.95 + hit * 0.1 - victory * 0.2,
              z: 0,
              a: machineYaw,
            }).multiply(
              placementToMatrix({
                x: (i ? -1 : 1) * 0.3,
                y: 0.6,
                pitch: (i ? 1 : -1) * 8 * Math.sin(elapsed * 4) * (1 - down),
              }),
            ),
          ),
        );
      },
    };
  },
};

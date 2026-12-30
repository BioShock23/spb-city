// @ts-nocheck
import { attachMeshToHand, createSpeechBubble, fadeWindow, mirrorHandPose, poseWithHands, sampleTrack } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка у ларька: спор, шаверма или шаурма */
export const shavermaScene: Scene = {
  id: 'shaverma',
  title: 'Шаверма, а не шаурма',
  words: 'шаверма шаурма поребрик бордюр площадь восстания московский вокзал',
  x: 2524,
  y: -968,
  yaw: 0,
  dist: 7,
  near: 40,
  r: 26,
  clear: 7,
  note: 'Скажи «шаурма», и площадь замолчит. Тут шаверма, парадная, кура и поребрик, даже если очень хочется иначе.',
  build(stage) {
    const signTexture = stage.paintTexture(620, 120, (painter, width: number, height) => {
      painter.fillStyle = '#c4291f';
      painter.fillRect(0, 0, width, height);
      painter.fillStyle = '#ffe9b0';
      painter.font = '900 88px Arial,sans-serif';
      painter.textAlign = 'center';
      painter.fillText('ШАВЕРМА', width / 2, 92);
    });
    const menuTexture = stage.paintTexture(180, 220, (painter, width, height) => {
      painter.fillStyle = '#fbf3df';
      painter.fillRect(0, 0, width, height);
      painter.fillStyle = '#1b1d22';
      painter.font = '800 26px Arial,sans-serif';
      ['Шаверма', 'Кура', 'Булка', 'Пышка'].forEach((line, i) => painter.fillText(line, 14, 46 + i * 46));
    });
    const wallColor = stage.color('#e9dcc0').concat(0);
    const red = [0.5, 0.03, 0.02, 0.1];
    const steel = [0.45, 0.46, 0.48, 0.1];
    stage.mesh(
      {
        x: 0.4,
        z: -2.6,
      },
      (kioskMesh) => {
        kioskMesh.box(0, 0, -1.1, 3.6, 2.6, 0.08, wallColor);
        for (const side of [-1, 1]) {
          kioskMesh.box(side * 1.78, 0, -0.2, 0.08, 2.6, 1.8, wallColor);
        }
        kioskMesh.box(0, 0, 0.66, 3.6, 1.05, 0.1, red);
        kioskMesh.box(0, 1.05, 0.78, 3.7, 0.06, 0.44, steel);
        kioskMesh.box(0, 2.55, -0.05, 3.9, 0.12, 2.3, red);
        kioskMesh.box(0, 0, -0.2, 3.5, 0.1, 1.8, steel);
        kioskMesh.box(1.5, 1.05, 0.66, 0.5, 1.5, 0.1, wallColor);
        kioskMesh.box(-1.62, 1.05, 0.66, 0.3, 1.5, 0.1, wallColor);
        kioskMesh.box(0, 2.38, 0.2, 2.4, 0.05, 0.2, [1, 0.85, 0.6, 0.95]);
      },
    );
    stage.panel(
      {
        x: 0.4,
        y: 2.62,
        z: -1.5,
        glow: 0.7,
      },
      3.5,
      0.68,
      signTexture,
    );
    stage.panel(
      {
        x: 1.9,
        y: 1.4,
        z: -1.87,
      },
      0.42,
      0.52,
      menuTexture,
    );
    stage.solid(-0.8, -2.6, 1.1);
    stage.solid(0.4, -2.7, 1.1);
    stage.solid(1.6, -2.6, 1.1);
    const meatSpit = stage.bone();
    stage.mesh(
      {
        bone: meatSpit,
      },
      (spitMesh) => {
        spitMesh.cylinder(
          0,
          0,
          0,
          [
            [0.02, 0],
            [0.12, 0.02],
            [0.2, 0.2],
            [0.25, 0.5],
            [0.2, 0.72],
            [0.05, 0.78],
            [0.015, 0.8],
            [0.015, 0.95],
          ],
          [0.42, 0.17, 0.06, 0.1],
          9,
        );
        for (let i = 0; i < 7; i++) {
          const angle = i * 0.9;
          spitMesh.box(Math.cos(angle) * 0.19, 0.12 + i * 0.085, Math.sin(angle) * 0.19, 0.1, 0.05, 0.1, [0.55, 0.27, 0.1, 0]);
        }
      },
    );
    stage.mesh(
      {
        x: -0.55,
        z: -3.05,
      },
      (grillMesh) => {
        grillMesh.box(0, 1, -0.33, 0.6, 1.1, 0.06, steel);
        for (let i = 0; i < 4; i++) {
          grillMesh.box(0, 1.12 + i * 0.22, -0.28, 0.46, 0.07, 0.02, [1, 0.25, 0.05, 0.95]);
        }
      },
    );
    const cook = stage.man({
      x: 0.55,
      z: -2.75,
      top: '#efece4',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#c4291f',
      hair: '#15100c',
      beard: 1,
      skin: '#c98f6c',
      rightHandPose: 1,
    });
    const tourist = stage.man({
      top: '#3f7a9a',
      pants: '#6b6250',
      hair: '#8a5a2c',
      height: 1.8,
    });
    const granny = stage.man({
      x: 2.4,
      z: -0.3,
      isFemale: 1,
      height: 1.52,
      top: '#7a3f5a',
      skirt: 2,
      skirtc: '#7a3f5a',
      hat: 'hood',
      hatc: '#d9d2c4',
    });
    const teaDrinker = stage.man({
      x: -2.4,
      z: -0.6,
      a: -50,
      top: '#4b5a3a',
      pants: '#22242c',
      hat: 'beanie',
      hatc: '#20242e',
      rightHandPose: 1,
    });
    attachMeshToHand(stage, cook, 'R', (knifeMesh) => {
      knifeMesh.cylinder(
        0,
        -0.07,
        0,
        [
          [0.017, 0],
          [0.017, 0.13],
        ],
        [0.08, 0.06, 0.05, 0.2],
        6,
      );
      knifeMesh.box(0, 0.06, 0.008, 0.004, 0.34, 0.04, [0.8, 0.82, 0.85, 0.1]);
    });
    attachMeshToHand(stage, teaDrinker, 'R', (cupMesh) => {
      cupMesh.cylinder(
        0,
        -0.12,
        0,
        [
          [0.03, 0],
          [0.045, 0.26],
        ],
        [0.8, 0.74, 0.6, 0],
        8,
      );
      cupMesh.cylinder(
        0,
        0.12,
        0,
        [
          [0.04, 0],
          [0.05, 0.05],
          [0.02, 0.08],
        ],
        [0.4, 0.25, 0.1, 0],
        8,
      );
    });
    stage.mesh(
      {
        x: -0.55,
        z: 0.55,
      },
      (suitcaseMesh) => {
        suitcaseMesh.box(0, 0.06, 0, 0.42, 0.62, 0.24, [0.75, 0.45, 0.04, 0.1]);
        suitcaseMesh.box(0, 0.68, -0.08, 0.24, 0.3, 0.02, steel);
        for (const side of [-1, 1]) {
          suitcaseMesh.box(side * 0.15, 0, 0, 0.05, 0.07, 0.18, [0.03, 0.03, 0.03, 0]);
        }
      },
    );
    stage.mesh(
      {
        x: -2.6,
        z: 1.5,
        a: -18,
      },
      (curbMesh) => {
        curbMesh.box(0, 0, 0, 1.1, 0.2, 0.24, [0.36, 0.35, 0.34, 0]);
        curbMesh.box(0, 0.2, 0, 0.03, 0.5, 0.03, steel);
      },
    );
    const labelTexture = stage.paintTexture(210, 90, (painter, width: number, height) => {
      painter.fillStyle = '#20427a';
      painter.fillRect(0, 0, width, height);
      painter.fillStyle = '#fff';
      painter.font = '800 32px Arial,sans-serif';
      painter.textAlign = 'center';
      painter.fillText('ПОРЕБРИК', width / 2, 42);
      painter.font = '700 24px Arial,sans-serif';
      painter.fillText('1 шт.', width / 2, 74);
    });
    stage.panel(
      {
        x: -2.6,
        y: 0.66,
        z: 1.53,
        a: -18,
        two: 1,
      },
      0.62,
      0.27,
      labelTexture,
    );
    const pigeons = Array.from(
      {
        length: 5,
      },
      (unusedElement, i) => {
        const pigeon = stage.bone();
        stage.mesh(
          {
            bone: pigeon,
          },
          (pigeonMesh) => {
            const color = i % 2 ? [0.2, 0.22, 0.26, 0] : [0.45, 0.44, 0.42, 0];
            pigeonMesh.loft(
              [
                [-0.15, 0.02],
                [-0.07, 0.055],
                [0.02, 0.07],
                [0.09, 0.04],
              ].map(([z, radius]) =>
                Array.from(
                  {
                    length: 7,
                  },
                  (unusedElement, i) => [Math.cos(i * 0.8976) * radius, 0.11 + Math.sin(i * 0.8976) * radius + z * 0.2, z],
                ),
              ),
              color,
              1,
            );
            pigeonMesh.cylinder(
              0,
              0.13,
              0.09,
              [
                [0.028, 0],
                [0.033, 0.05],
                [0.012, 0.09],
              ],
              [0.08, 0.16, 0.15, 0],
              6,
            );
            pigeonMesh.box(0, 0.18, 0.13, 0.012, 0.012, 0.04, [0.5, 0.3, 0.2, 0]);
            for (const side of [-1, 1]) {
              pigeonMesh.box(side * 0.025, 0, 0, 0.01, 0.07, 0.01, [0.6, 0.2, 0.15, 0]);
            }
          },
        );
        return pigeon;
      },
    );
    const wantBubble = createSpeechBubble(stage, 'Мне|шаурму!', 2.1);
    const mockBubble = createSpeechBubble(stage, 'Ша-вер-му…', 2.1);
    const shavermaBubble = createSpeechBubble(stage, 'Шаверму!', 1.9);
    const approvalBubble = createSpeechBubble(stage, 'Другое дело!', 1.9);
    const grannyRoute = [
      [0, 2.4, -0.3],
      [6.6, 2.4, -0.3],
      [8.6, 0.85, -0.55],
      [11.4, 0.85, -0.55],
      [14.6, 3, 0.5],
      [16.4, 3, 0.5],
      [17.6, 2.4, -0.3],
      [18, 2.4, -0.3],
    ];
    return {
      tick(time: number) {
        const loopTime = Math.max(0, time) % 21;
        const serving = smoothStepPose(loopTime, 2.7, 2.85) * (1 - smoothStepPose(loopTime, 11, 11.4));
        const cookTime = (loopTime < 2.8 ? loopTime : loopTime < 11.2 ? 2.8 : loopTime - 8.4) + Math.floor(Math.max(0, time) / 21) * 12.6;
        meatSpit.set({
          x: -0.55,
          y: 1.12,
          z: -2.95,
          a: cookTime * 70,
        });
        cook.at(0.55, -2.75, serving > 0.5 ? -4 : -60 + 50 * Math.abs(Math.sin(cookTime * 0.5))).pose(
          serving > 0.5
            ? {
                ...namedPoses.relax,
                rightArm: [88, 6, 0],
                rightElbow: 60,
                head: [6, 0, 0],
              }
            : {
                ...namedPoses.relax,
                rightArm: [80, 6 + 14 * Math.sin(cookTime * 6), 0],
                rightElbow: 50 + 18 * Math.sin(cookTime * 6),
              },
        );
        const outrage = fadeWindow(loopTime, 3.4, 8.4);
        tourist.at(0.25, -0.75, lerpDegrees(180, 180 + 70 * Math.sin(loopTime * 2.4) * outrage, 1)).pose({
          ...namedPoses.relax,
          ...(loopTime > 1.2 && loopTime < 2.8
            ? {
                rightArm: [80, 8, 0],
                rightElbow: 30,
              }
            : {}),
          ...(outrage > 0.3
            ? {
                rightGrip: handPoses.shrugHand,
                leftGrip: mirrorHandPose(handPoses.shrugHand),
                torso: [-6, 0, 0],
              }
            : {}),
          ...(loopTime > 10.2 && loopTime < 13
            ? {
                rightArm: [150, 18, 0],
                rightElbow: 30,
              }
            : {}),
        });
        const at = sampleTrack(grannyRoute, loopTime);
        const scold = smoothStepPose(loopTime, 8.6, 9) * (1 - smoothStepPose(loopTime, 10, 10.5));
        granny
          .at(
            at.x,
            at.z,
            at.isMoving ? at.a : loopTime < 6.6 ? lerpDegrees(20, 70, smoothStepPose(loopTime, 2.7, 2.9)) : loopTime < 11.4 ? 86 : 10,
          )
          .pose(
            at.isMoving
              ? makeWalkPose((at.travelled / walkCycleLength) * 1.35, 0.6)
              : blendPoses(
                  {
                    ...namedPoses.relax,
                    torso: [10, 0, 0],
                  },
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      torso: [20, 0, 0],
                    },
                    handPoses.handAtMouth,
                  ),
                  scold,
                ),
          );
        {
          const basePose = {
            ...namedPoses.relax,
            head: [serving > 0.5 ? 0 : 4, serving > 0.5 ? -30 : 0, 0],
          };
          teaDrinker.pose(
            blendPoses(
              poseWithHands(basePose, handPoses.holdCup),
              poseWithHands(basePose, handPoses.sipCup),
              serving > 0.5 ? 0 : smoothStepPose(Math.sin(cookTime * 2), -0.2, 0.6),
            ),
          );
        }
        pigeons.forEach((pigeon, i) => {
          const phase = cookTime * 0.35 + i * 1.3;
          pigeon.set({
            x: 1.2 + i * 0.34 + 0.5 * Math.sin(phase),
            y: 0,
            z: 1.1 + 0.6 * Math.cos(phase * 1.3 + i),
            a: 90 * Math.sin(phase * 2) + i * 60,
            pitch: Math.max(0, Math.sin(cookTime * 5 + i * 2)) * 26,
            scale: 1.15,
          });
        });
        wantBubble(0.2, 1.95, 0.1, fadeWindow(loopTime, 1.3, 6));
        mockBubble(1.3, 1.75, 0.1, fadeWindow(loopTime, 8.4, 10.3));
        shavermaBubble(0.2, 1.95, 0.1, fadeWindow(loopTime, 10.4, 12.4));
        approvalBubble(0.6, 2, -1.6, fadeWindow(loopTime, 12.4, 15.4));
      },
    };
  },
};

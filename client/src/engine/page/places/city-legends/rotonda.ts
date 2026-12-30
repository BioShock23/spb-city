// @ts-nocheck
import {
  BELOW_GROUND,
  createSpeechBubble,
  fadeWindow,
  mirrorHandPose,
  poseWithHands,
  sampleTrack,
  sceneHash,
  setBoneOnActor,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка: парадная с ротондой, вошедший выходит стариком */
export const rotondaScene: Scene = {
  id: 'rotonda',
  title: 'Ротонда на Гороховой',
  words: 'ротонда гороховая 57 мистика парадная желания',
  x: 529.6,
  y: -1430.9,
  yaw: 53.6,
  dist: 6.5,
  near: 40,
  r: 26,
  clear: 6,
  note: 'Парадная с круглой ротондой. Говорят, заходишь на минутку, а выходишь через годы. И желания на стенах сбываются.',
  build(stage) {
    const doorWood = [0.16, 0.075, 0.03, 0.1];
    const stone = [0.42, 0.39, 0.34, 0];
    stage.mesh(
      {
        z: -1.72,
      },
      (portalMesh) => {
        portalMesh.box(-0.86, 0, 0.1, 0.24, 2.9, 0.34, stone);
        portalMesh.box(0.86, 0, 0.1, 0.24, 2.9, 0.34, stone);
        portalMesh.box(0, 2.72, 0.1, 1.96, 0.3, 0.36, stone);
        portalMesh.box(0, 3.02, 0.14, 2.2, 0.12, 0.5, stone);
        portalMesh.box(0, 0, 0.02, 1.5, 2.75, 0.04, [0.01, 0.005, 0.02, 0]);
        portalMesh.box(0, 0, 0.2, 1.7, 0.1, 0.5, stone);
      },
    );
    const glow = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        bone: glow,
      },
      (glowMesh) => glowMesh.box(0, 0.1, 0, 1.46, 2.6, 0.02, [0.42, 0.08, 0.95, 0.95]),
    );
    const doors = [stage.bone(), stage.bone()];
    const wishesTexture = stage.paintTexture(150, 480, (painter, width, height) => {
      for (let i = 0; i < 15; i++) {
        painter.save();
        painter.translate(18 + (i % 3) * 50 + sceneHash(i, 1) * 10, 24 + Math.floor(i / 3) * 92 + sceneHash(i, 2) * 30);
        painter.rotate((sceneHash(i, 3) - 0.5) * 0.5);
        painter.fillStyle = ['#fff8dc', '#ffe37a', '#ffb3c7', '#bfe3ff'][i % 4];
        painter.fillRect(0, 0, 34, 40);
        painter.fillStyle = '#4a4a55';
        for (let line = 0; line < 4; line++) {
          painter.fillRect(5, 7 + line * 8, 14 + sceneHash(i, line + 5) * 10, 2.5);
        }
        painter.restore();
      }
    });
    doors.forEach((door, i) => {
      const side = i ? -1 : 1;
      stage.mesh(
        {
          bone: door,
        },
        (doorMesh) => {
          doorMesh.box(side * 0.365, 0, 0, 0.73, 2.6, 0.06, doorWood);
          for (const y of [0.2, 1.35]) {
            doorMesh.box(side * 0.365, y, 0.035, 0.5, y < 1 ? 0.95 : 1.05, 0.03, [0.22, 0.11, 0.05, 0.1]);
          }
          doorMesh.box(side * 0.66, 1.1, 0.07, 0.04, 0.22, 0.05, [0.6, 0.45, 0.15, 0.1]);
        },
      );
      stage.panel(
        {
          bone: door,
          x: side * 0.365,
          y: 0.15,
          z: 0.06,
        },
        0.7,
        2.3,
        wishesTexture,
      );
    });
    const youngMan = stage.man({
      top: '#c0392f',
      pants: '#2b3a55',
      hair: '#5a3a22',
      shoes: '#e8e6e0',
    });
    const oldMan = stage.man({
      top: '#c0392f',
      pants: '#2b3a55',
      hair: '#e6e4de',
      beard: 1,
      height: 1.66,
      shoes: '#e8e6e0',
    });
    const girl = stage.man({
      x: 2.5,
      z: -1.15,
      a: 50,
      isFemale: 1,
      long: 1,
      top: '#2f6f8f',
      pants: '#22242c',
      hair: '#2a1a12',
    });
    const knitter = stage.man({
      x: -2.3,
      z: -1.2,
      a: -60,
      isFemale: 1,
      height: 1.55,
      top: '#6a5a8a',
      skirt: 2,
      skirtc: '#6a5a8a',
      hair: '#b9b6b0',
    });
    stage.mesh(
      {
        man: oldMan,
        hold: 'head',
      },
      (beardMesh) => {
        beardMesh.loft(
          [
            [0.075, -0.09, 0.05],
            [0.09, -0.2, 0.07],
            [0.05, -0.42, 0.1],
            [0.01, -0.5, 0.1],
          ].map(([halfWidth, y, z]) =>
            Array.from(
              {
                length: 8,
              },
              (unusedElement, i) => [Math.cos(i * 0.785) * halfWidth, y, z + Math.sin(i * 0.785) * halfWidth * 0.6],
            ),
          ),
          stage.color('#e6e4de').concat(0),
          1,
        );
      },
    );
    const knitting = stage.bone();
    stage.mesh(
      {
        bone: knitting,
      },
      (knittingMesh) => {
        knittingMesh.box(0, -0.27, 0, 0.2, 0.27, 0.03, [0.6, 0.12, 0.2, 0]);
        for (const side of [-1, 1]) {
          knittingMesh.loft(
            [
              [
                [-0.17 * side, -0.03],
                [-0.17 * side, -0.018],
              ],
              [
                [0.13 * side, 0.075],
                [0.13 * side, 0.087],
              ],
            ].map((needle) => [
              [needle[0][0], needle[0][1], 0.02 * side],
              [needle[1][0], needle[1][1], 0.02 * side],
              [needle[1][0], needle[1][1], 0.02 * side + 0.012],
              [needle[0][0], needle[0][1], 0.02 * side + 0.012],
            ]),
            [0.7, 0.7, 0.72, 0.1],
            1,
          );
        }
      },
    );
    const knitHand = (phase: number) => ({
      root: 1,
      handPoint: [-0.125, 1.1 + 0.02 * phase, 0.33],
      fingerDirection: [0.35, 0.1, 1],
      palmNormal: [0.35, -1, 0],
      elbowDirection: [-0.8, -1, -0.3],
    });
    const minuteBubble = createSpeechBubble(stage, 'Я на минутку!', 1.9);
    const yearBubble = createSpeechBubble(stage, 'Который|нынче год?', 1.7);
    const enterRoute = [
      [0, 3.9, -0.25],
      [2.6, 0, -0.4],
      [4.4, 0, -0.4],
      [5.6, 0, -1.72 - 0.5],
      [6, 0, -1.72 - 0.5],
    ];
    const returnRoute = [
      [25, 9.8, -0.25],
      [29.4, 3.9, -0.25],
      [30, 3.9, -0.25],
    ];
    const exitRoute = [
      [0, 0, -1.72 - 0.5],
      [8.6, 0, -1.72 - 0.5],
      [10.2, 0, -0.4],
      [14, 0, -0.4],
      [15, -1.2, -0.2],
      [25, -9.5, -0.3],
      [26, -9.5, -0.3],
    ];
    return {
      tick(time: number) {
        const loopTime = Math.max(0, time) % 29.4;
        const doorOpen = Math.max(
          smoothStepPose(loopTime, 3.4, 4.2) * (1 - smoothStepPose(loopTime, 5.7, 6.2)),
          smoothStepPose(loopTime, 7.9, 8.5) * (1 - smoothStepPose(loopTime, 11.2, 12)),
        );
        const glowLevel = Math.max(
          doorOpen,
          smoothStepPose(loopTime, 5.7, 6.3) * (1 - smoothStepPose(loopTime, 8.2, 8.6)) * (0.55 + 0.45 * Math.sin(loopTime * 23)),
        );
        glow.set(
          glowLevel > 0.02
            ? {
                y: 0,
                z: -1.72 + 0.1,
                scale: [1, 1, 1],
              }
            : BELOW_GROUND,
        );
        doors.forEach((door, i) =>
          door.set({
            x: i ? 0.73 : -0.73,
            y: 0.1,
            z: -1.72 + 0.16,
            a: (i ? 1 : -1) * -doorOpen * 82,
          }),
        );
        const youngAt = sampleTrack(loopTime > 25 ? returnRoute : enterRoute, loopTime);
        const oldAt = sampleTrack(exitRoute, loopTime);
        const stepHeight = (z: number) => -0.14 * smoothStepPose(z, -1.05, -0.75);
        if (loopTime < 5.7 || loopTime > 25) {
          youngMan
            .at(
              youngAt.x,
              youngAt.z,
              loopTime > 2.6 && loopTime < 4.4 ? lerpDegrees(youngAt.a, 20, fadeWindow(loopTime, 2.7, 4.3)) : youngAt.a,
              stepHeight(youngAt.z),
            )
            .pose(
              youngAt.isMoving
                ? makeWalkPose(youngAt.travelled / walkCycleLength, 0.9)
                : {
                    ...namedPoses.relax,
                    ...(loopTime > 2.6
                      ? {
                          rightArm: [150, 24, 0],
                          rightElbow: 30 + 16 * Math.sin(loopTime * 9),
                        }
                      : {}),
                  },
            );
        } else {
          youngMan.at(0, -40, 0, -30).pose('stand');
        }
        if (loopTime > 7.9 && loopTime < 25) {
          oldMan.at(oldAt.x, oldAt.z, loopTime < 10.4 ? 0 : loopTime < 14 ? 25 * Math.sin(loopTime) : oldAt.a, stepHeight(oldAt.z)).pose(
            oldAt.isMoving
              ? {
                  ...makeWalkPose((oldAt.travelled / walkCycleLength) * 1.4, 0.5),
                  torso: [26, 0, 0],
                  head: [-14, 0, 0],
                }
              : {
                  ...namedPoses.relax,
                  torso: [24, 0, 0],
                  head: [-18, 24 * Math.sin(loopTime * 2), 0],
                  rightGrip: handPoses.showHand,
                  leftGrip: mirrorHandPose(handPoses.handBehindBack),
                },
          );
        } else {
          oldMan.at(0, -40, 0, -30).pose('stand');
        }
        const startle = smoothStepPose(loopTime, 9.4, 9.9);
        girl.at(2.5 + 0.5 * startle, -1.15 + 0.2 * startle, lerpDegrees(70, 50, startle)).pose(
          startle > 0
            ? blendPoses(
                namedPoses.relax,
                poseWithHands(
                  {
                    ...namedPoses.relax,
                    torso: [-12, 0, 0],
                    rightLeg: [-20, 4],
                  },
                  handPoses.handOnCheek,
                  mirrorHandPose(handPoses.handOnCheek),
                ),
                startle,
              )
            : {
                ...namedPoses.relax,
                rightArm: [108, 6, 0],
                rightElbow: 30 + 8 * Math.sin(loopTime * 7),
              },
        );
        knitter.pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [18 - 14 * fadeWindow(loopTime, 9.6, 12), 0, 0],
            },
            knitHand(Math.sin(loopTime * 8)),
            mirrorHandPose(knitHand(-Math.sin(loopTime * 8))),
          ),
        );
        setBoneOnActor(knitting, knitter, {
          y: 1.115,
          z: 0.375,
        });
        minuteBubble(0.2, 2, -0.1, fadeWindow(loopTime, 2.7, 4.4));
        yearBubble(0.3, 1.95, -0.1, fadeWindow(loopTime, 10.4, 13.6));
      },
    };
  },
};

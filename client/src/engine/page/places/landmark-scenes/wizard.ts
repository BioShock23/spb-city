// @ts-nocheck
import {
  DEG_TO_RAD,
  HIDDEN_PLACEMENT,
  INK_BLACK,
  addBoneMesh,
  glossColor,
  horizontalRing,
  makeCueTrigger,
  playSceneSound,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const wizardScene: Scene = {
  id: 'wizard',
  title: 'Колдун на скейтборде',
  words: 'васильевский 7-я линия волшебник скейт',
  x: -1818,
  y: -5,
  yaw: 231,
  see: 200,
  near: 45,
  r: 28,
  size: 22,
  clear: 6,
  dist: 8.5,
  note: 'Васильевский остров. На метлу права не дали, на скейт они не нужны. Дождь отключает по знакомству',
  build(stage) {
    const cue = makeCueTrigger();
    const robeYellow = glossColor('#e0a21c');
    const robePurple = glossColor('#7a2f8f');
    const wizard = stage.man({
      top: '#e0a21c',
      pants: '#7a2f8f',
      shoes: '#c4121a',
      skin: '#d8a888',
      hair: '#2fae9a',
      height: 1.86,
      solid: false,
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: wizard,
        hold: 'hip',
      },
      (painter) => {
        painter.loft(
          [horizontalRing(-0.62, 0, -0.1, 0.34, 0.36), horizontalRing(-0.3, 0, -0.05, 0.25, 0.24), horizontalRing(0.02, 0, 0, 0.19, 0.15)],
          robeYellow,
        );
        painter.loft([horizontalRing(-0.66, 0, -0.11, 0.35, 0.37), horizontalRing(-0.58, 0, -0.1, 0.335, 0.355)], robePurple);
        painter.loft([horizontalRing(-0.02, 0, 0, 0.2, 0.16), horizontalRing(0.05, 0, 0, 0.2, 0.16)], robePurple);
      },
    );
    stage.mesh(
      {
        man: wizard,
        hold: 'head',
      },
      (painter) => {
        painter.loft(
          [
            horizontalRing(0.01, 0, 0, 0.27, 0.28, 14),
            horizontalRing(0.035, 0, 0, 0.27, 0.28, 14),
            horizontalRing(0.04, 0, 0, 0.115, 0.13, 14),
            horizontalRing(0.22, 0.02, -0.01, 0.09, 0.1, 14),
            horizontalRing(0.4, 0.07, -0.04, 0.055, 0.06, 14),
            horizontalRing(0.5, 0.16, -0.08, 0.03, 0.03, 14),
            horizontalRing(0.52, 0.24, -0.1, 0.005, 0.005, 14),
          ],
          robePurple,
          1,
        );
        painter.loft([horizontalRing(0.045, 0, 0, 0.121, 0.136, 14), horizontalRing(0.09, 0.004, 0, 0.115, 0.128, 14)], robeYellow);
        painter.loft(
          [
            horizontalRing(-0.05, 0, 0.07, 0.075, 0.05),
            horizontalRing(-0.13, 0, 0.1, 0.085, 0.06),
            horizontalRing(-0.35, 0, 0.14, 0.07, 0.05),
            horizontalRing(-0.6, 0, 0.15, 0.02, 0.02),
          ],
          glossColor('#2fae9a'),
          1,
        );
        painter.box(0, -0.085, 0.105, 0.11, 0.03, 0.03, glossColor('#2fae9a'));
      },
    );
    const staff = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -1.1,
        0,
        [
          [0.028, 0],
          [0.022, 1.9],
        ],
        glossColor('#22262a', 0.1),
        8,
      );
      painter.cylinder(
        0,
        0.8,
        0,
        [
          [0.06, 0],
          [0.12, 0.05],
          [0.13, 0.26],
          [0.12, 0.28],
        ],
        [1, 0.85, 0.45, 0.95],
        8,
      );
      painter.cylinder(
        0,
        1.08,
        0,
        [
          [0.15, 0],
          [0.08, 0.1],
          [0, 0.16],
        ],
        glossColor('#22262a', 0.1),
        8,
      );
    });
    const skateboard = addBoneMesh(stage, (painter) => {
      painter.loft(
        [
          [-0.46, 0.09, 0.17],
          [-0.34, 0.12, 0.12],
          [0.34, 0.12, 0.12],
          [0.46, 0.09, 0.17],
        ].map(([z, halfWidth, y]) => [
          [-halfWidth, y, z],
          [halfWidth, y, z],
          [halfWidth, y + 0.025, z],
          [-halfWidth, y + 0.025, z],
        ]),
        glossColor('#c4121a', 0.1),
        1,
      );
      for (const axleZ of [-0.28, 0.28]) {
        for (const side of [-1, 1]) {
          painter.cylinder(
            side * 0.1,
            0,
            axleZ,
            [
              [0.045, 0],
              [0.045, 0.09],
            ],
            glossColor('#f2ede0'),
            8,
          );
        }
      }
    });
    const passerby = stage.man({
      x: 0.4,
      z: -1.9,
      a: 20,
      top: '#4b5563',
      coat: 2,
      pants: '#2b2e35',
      hat: 'none',
      rightHandPose: 1,
    });
    const umbrella = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.15,
        0,
        [
          [0.014, 0],
          [0.014, 1],
        ],
        glossColor(INK_BLACK),
        5,
      );
      painter.cylinder(
        0,
        0.68,
        0,
        [
          [0.74, 0],
          [0.62, 0.14],
          [0.34, 0.26],
          [0.02, 0.33],
        ],
        glossColor('#23262e'),
        10,
      );
    });
    const stormCloud = addBoneMesh(stage, (painter) => {
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * 6.2832;
        const radius = i ? 0.42 : 0;
        painter.loft(
          [
            horizontalRing(0, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, 0.2, 0.18),
            horizontalRing(0.12, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, 0.34, 0.3),
            horizontalRing(0.34, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, 0.3, 0.28),
            horizontalRing(0.5, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, 0.1, 0.1),
          ],
          glossColor('#6b737e'),
          1,
        );
      }
    });
    const rainLayers = [0, 1].map((layer) =>
      addBoneMesh(stage, (painter) => {
        for (let i = layer; i < 34; i += 2) {
          const angle = i * 2.399;
          const radius = Math.sqrt((i * 0.618) % 1) * 0.85;
          painter.box(
            Math.cos(angle) * radius,
            0.1 + ((i * 0.381) % 1) * 2.7,
            Math.sin(angle) * radius * 0.8,
            0.014,
            0.28,
            0.014,
            [0.4, 0.55, 0.7, 0.1],
          );
        }
      }),
    );
    const bouquet = addBoneMesh(stage, (painter) => {
      const petalColors = ['#ff2d8a', '#ffd21c', '#ff7a1c', '#e9e7e0', '#8b3fb0'];
      painter.cylinder(
        0,
        -0.3,
        0,
        [
          [0.02, 0],
          [0.05, 0.35],
          [0.16, 0.6],
        ],
        glossColor('#5e9a35'),
        8,
      );
      for (let i = 0; i < 19; i++) {
        const angle = i * 2.399;
        const radius = 0.09 * Math.sqrt(i);
        painter.loft(
          [
            horizontalRing(0.3 + 0.1 * (1 - radius), Math.cos(angle) * radius, Math.sin(angle) * radius, 0.05, 0.05, 7),
            horizontalRing(0.38 + 0.12 * (1 - radius), Math.cos(angle) * radius, Math.sin(angle) * radius, 0.09, 0.09, 7),
            horizontalRing(0.45 + 0.12 * (1 - radius), Math.cos(angle) * radius, Math.sin(angle) * radius, 0.05, 0.05, 7),
          ],
          glossColor(petalColors[i % 5]),
          1,
        );
      }
    });
    const toySun = addBoneMesh(stage, (painter) => {
      painter.loft(
        [
          horizontalRing(-0.3, 0, 0, 0.16, 0.16, 14),
          horizontalRing(-0.18, 0, 0, 0.27, 0.27, 14),
          horizontalRing(0, 0, 0, 0.33, 0.33, 14),
          horizontalRing(0.18, 0, 0, 0.27, 0.27, 14),
          horizontalRing(0.3, 0, 0, 0.16, 0.16, 14),
        ],
        [1, 0.72, 0.08, 0.95],
        1,
      );
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * 6.2832;
        painter.loft(
          [
            [
              [Math.cos(angle - 0.12) * 0.38, Math.sin(angle - 0.12) * 0.38, 0],
              [Math.cos(angle + 0.12) * 0.38, Math.sin(angle + 0.12) * 0.38, 0],
              [Math.cos(angle) * 0.6, Math.sin(angle) * 0.6, 0.02],
            ],
            [
              [Math.cos(angle - 0.12) * 0.38, Math.sin(angle - 0.12) * 0.38, 0.03],
              [Math.cos(angle + 0.12) * 0.38, Math.sin(angle + 0.12) * 0.38, 0.03],
              [Math.cos(angle) * 0.6, Math.sin(angle) * 0.6, 0.03],
            ],
          ],
          [1, 0.6, 0.05, 0.95],
        );
      }
    });
    const sparks: Bone[] = [];
    for (let i = 0; i < 12; i++) {
      sparks.push(
        addBoneMesh(
          stage,
          (painter) =>
            painter.box(
              0,
              -0.05,
              0,
              0.1,
              0.1,
              0.1,
              [
                [1, 0.8, 0.2, 0.95],
                [1, 0.2, 0.6, 0.95],
                [0.3, 1, 0.8, 0.95],
              ][i % 3],
            ),
          HIDDEN_PLACEMENT,
        ),
      );
    }
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 22;
        let boardX = -9;
        let boardZ = 0.9;
        let boardHeading = -90;
        const unusedSlot = 0;
        const unusedFade = smoothStepPose(cycleTime, 0.3, 1);
        if (cycleTime < 3.6) {
          boardX = -9 + cycleTime * 2.5;
        } else if (cycleTime < 4.8) {
          boardX = 0 + (cycleTime - 3.6) * 0.35;
        } else {
          boardX = 0.42 + (cycleTime - 4.8) * 2.4;
        }
        if (cycleTime > 6.1) {
          const turnTime = cycleTime - 6.1;
          const turnRadius = 1.5;
          const turnAngle = Math.min(3.1416, turnTime * 1.15);
          boardX = 3.54 + Math.sin(turnAngle) * turnRadius;
          boardZ = 0.9 + (1 - Math.cos(turnAngle)) * turnRadius * 0.9;
          boardHeading = -90 + turnAngle / DEG_TO_RAD;
          if (turnTime * 1.15 > 3.1416) {
            boardX = 3.54 - (turnTime - 2.732) * 2;
            if (boardX < 1.6) {
              boardX = 1.6;
            }
            boardHeading = boardX <= 1.6 ? lerp(90, 30, smoothStepPose(cycleTime, 14, 14.6)) : 90;
            if (cycleTime > 16.4) {
              boardX = 1.6 - 10.6 * smoothStepPose(cycleTime, 16.8, 21.6);
              boardHeading = lerp(30, 90, smoothStepPose(cycleTime, 16.4, 17));
            }
          }
        }
        const castSpell = smoothStepPose(cycleTime, 3.2, 3.7) * (1 - smoothStepPose(cycleTime, 4.9, 5.4));
        const deckHeight = 0.145;
        const isRiding = cycleTime > 0.2 && cycleTime < 14 ? 1 : 0;
        skateboard.set({
          x: boardX,
          z: boardZ,
          a: boardHeading,
          y: 0,
        });
        wizard.at(boardX, boardZ, boardHeading + 58 * isRiding, deckHeight).pose(
          poseWithHands(
            {
              ...namedPoses.stand,
              leftLeg: [8, 16],
              rightLeg: [-4, 16],
              leftKnee: 26,
              rightKnee: 26,
              torso: [8, -20 * castSpell, 0],
              leftArm: [lerp(-14, 10, castSpell), 36, 0],
              leftElbow: 20,
              head: [0, isRiding ? -50 : 0, 0],
            },
            makeHandPose('R', [-0.31, lerp(1.2, 1.64, castSpell), lerp(0.27, 0.4, castSpell)], [0, 1, lerp(0.05, 1, castSpell)]),
          ),
        );
        setBoneToHand(staff, wizard, 'R');
        const sunnyProgress = smoothStepPose(cycleTime, 4.1, 4.5) * (1 - smoothStepPose(cycleTime, 20, 20.6));
        const unusedPosed = passerby.pose(
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [12, 0, 0],
              },
              handPoses.umbrellaGrip,
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [-10, -10, 0],
              },
              makeHandPose('R', [-0.1, 1.06, 0.33], [0.1, 1, 0.12]),
              mirrorHandPose(handPoses.handOnHeart),
            ),
            sunnyProgress,
          ),
        );
        if (cycleTime < 4.2 || cycleTime > 20.6) {
          setBoneToHand(umbrella, passerby, 'R', {
            scale: cycleTime > 20 ? smoothStepPose(cycleTime, 20.6, 21) : 1,
          });
        } else {
          umbrella.set(HIDDEN_PLACEMENT);
        }
        stormCloud.set(
          cycleTime < 4.5
            ? {
                x: 0.4,
                y: 2.85 + 0.05 * Math.sin(cycleTime * 2) + smoothStepPose(cycleTime, 4, 4.5) * 1.2,
                z: -1.9,
                scale: 1 - smoothStepPose(cycleTime, 4, 4.5) * 0.95,
              }
            : cycleTime > 19.5
              ? {
                  x: 0.4,
                  y: 2.85 + 0.05 * Math.sin(cycleTime * 2),
                  z: -1.9,
                  scale: smoothStepPose(cycleTime, 19.5, 20.6),
                }
              : HIDDEN_PLACEMENT,
        );
        rainLayers.forEach((rainBone, i) =>
          rainBone.set(
            cycleTime < 4.15 || cycleTime > 20.6
              ? {
                  x: 0.4,
                  z: -1.9,
                  a: Math.floor(cycleTime * 9 + i) * 37,
                  y: 0,
                }
              : HIDDEN_PLACEMENT,
          ),
        );
        if (cycleTime > 4.2 && cycleTime < 20.6) {
          setBoneToHand(bouquet, passerby, 'R', {
            y: -0.16 * sunnyProgress,
            scale: 0.4 + 0.65 * sunnyProgress,
          });
        } else {
          bouquet.set(HIDDEN_PLACEMENT);
        }
        toySun.set(
          cycleTime > 4.3 && cycleTime < 19.8
            ? {
                x: 0.4,
                y: 2.7 + 0.4 * sunnyProgress,
                z: -1.9,
                roll: cycleTime * 20,
                scale: sunnyProgress,
              }
            : HIDDEN_PLACEMENT,
        );
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'z', 4.1, () => playSceneSound(stage, (sound) => sound.sub1('chime')));
        sparks.forEach((spark, i) => {
          const sparkT = cycleTime - 4.1 - i * 0.02;
          const angle = i * 2.4;
          spark.set(
            sparkT > 0 && sparkT < 1 && time > 0
              ? {
                  x: 0.4 + Math.cos(angle) * sparkT * 1.5,
                  y: 1.7 + Math.sin(angle) * sparkT * 1.3,
                  z: -1.7 + 0.3 * Math.sin(i),
                  roll: sparkT * 300,
                  scale: 1 - sparkT,
                }
              : HIDDEN_PLACEMENT,
          );
        });
      },
    };
  },
};

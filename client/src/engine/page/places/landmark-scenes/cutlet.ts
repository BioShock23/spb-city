// @ts-nocheck
import {
  HIDDEN_PLACEMENT,
  addBoneMesh,
  buildBird,
  glossColor,
  headingDegrees,
  horizontalRing,
  makeCueTrigger,
  placementMatrix,
  playSceneSound,
  signTexture,
} from '../street-scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands } from '../scene-kit.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const cutletScene: Scene = {
  id: 'cutlet',
  title: 'Котлета навынос',
  words: 'столовая котлета ворона обед васильевский',
  x: -1798.2,
  y: 7.6,
  yaw: 165,
  see: 200,
  near: 38,
  r: 26,
  size: 14,
  clear: 5,
  dist: 4.5,
  pitch: -4,
  note: 'Столовая на Васильевском. Котлета 140 рублей. Навынос быстрее всего: ворона работает без выходных',
  build(stage) {
    const cue = makeCueTrigger();
    const wood = glossColor('#8a6b45');
    const legSteel = glossColor('#6d7378', 0.1);
    stage.mesh({}, (painter) => {
      painter.box(0, 0.8, 0, 1.9, 0.06, 0.95, glossColor('#e9e7e0'));
      painter.box(0, 0.79, 0, 1.94, 0.03, 0.99, glossColor('#2f5bb7'));
      for (const side of [-1, 1]) {
        for (const side2 of [-1, 1]) {
          painter.box(side * 0.82, 0, side2 * 0.38, 0.05, 0.8, 0.05, legSteel);
        }
      }
      for (const side of [-1, 1]) {
        painter.box(side * 1.35, 0.42, -0.05, 0.44, 0.06, 0.44, wood);
        for (const legSideX of [-1, 1]) {
          for (const legSideZ of [-1, 1]) {
            painter.box(side * 1.35 + legSideX * 0.18, 0, -0.05 + legSideZ * 0.18, 0.04, 0.42, 0.04, legSteel);
          }
        }
      }
    });
    for (const x of [-0.6, 0, 0.6]) {
      stage.solid(x, 0, 0.5);
    }
    const womanDiner = stage.man({
      x: -1.35,
      z: -0.05,
      a: -68,
      pose: namedPoses.sit,
      top: '#f2be2c',
      pants: '#33415c',
      isFemale: 1,
      long: 1,
      hair: '#8a3a1c',
      rightHandPose: 1,
    });
    const oldDiner = stage.man({
      x: 1.35,
      z: -0.05,
      a: 68,
      pose: namedPoses.sit,
      top: '#5fae9a',
      pants: '#4a4038',
      hair: '#e6e4de',
      fat: 0.8,
      rightHandPose: 1,
    });
    for (const side of [-1, 1]) {
      stage.mesh(
        {
          x: side * 0.5,
          y: 0.86,
        },
        (painter) => {
          painter.cylinder(
            0,
            0,
            0,
            [
              [0.12, 0],
              [0.24, 0.03],
              [0.26, 0.045],
            ],
            glossColor('#f4f4f0', 0.1),
            18,
          );
          painter.loft(
            [
              horizontalRing(0.03, -side * 0.05, -0.04, 0.14, 0.13),
              horizontalRing(0.09, -side * 0.05, -0.04, 0.11, 0.1),
              horizontalRing(0.13, -side * 0.05, -0.04, 0.05, 0.05),
              horizontalRing(0.14, -side * 0.05, -0.04, 0.01, 0.01),
            ],
            glossColor('#7a4f2c'),
            1,
          );
          painter.cylinder(
            -side * 0.02,
            0.05,
            0.15,
            [
              [0.03, 0],
              [0.035, 0.05],
              [0.03, 0.1],
            ],
            glossColor('#4f8a2f'),
            7,
          );
          painter.cylinder(
            -side * 0.34,
            0,
            0.1,
            [
              [0.045, 0],
              [0.055, 0.16],
              [0.05, 0.16],
              [0, 0.13],
            ],
            glossColor('#b8372a', 0.1),
            10,
          );
        },
      );
    }
    const cutlets = [-1, 1].map(() =>
      addBoneMesh(stage, (painter) =>
        painter.loft(
          [
            horizontalRing(-0.035, 0, 0, 0.09, 0.06),
            horizontalRing(0, 0, 0, 0.15, 0.1),
            horizontalRing(0.045, 0, 0, 0.12, 0.08),
            horizontalRing(0.06, 0, 0, 0.04, 0.03),
          ],
          glossColor('#a8581f', 0.08),
          1,
        ),
      ),
    );
    stage.mesh(
      {
        x: 0,
        z: -1.5,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.1, 0, 0, 0.07, 2.1, 0.07, legSteel);
        }
        painter.box(0, 1.05, -0.02, 2.5, 1.1, 0.05, glossColor('#1f3a2a'));
        painter.box(0, 2.13, -0.02, 2.6, 0.05, 0.16, wood);
      },
    );
    stage.panel(
      {
        x: 0,
        y: 1.07,
        z: -1.46,
      },
      2.4,
      1.05,
      signTexture(
        stage,
        480,
        210,
        '#1f4a34',
        [
          ['СТОЛОВАЯ', 54, '#ffe36b'],
          ['компот · 40 ₽', 38, '#fff'],
          ['котлета · 140 ₽', 38, '#fff'],
          ['ворона · бесплатно', 38, '#ff9d8a'],
        ],
        {
          borderColor: '#e9e7e0',
          font: 'Georgia,serif',
        },
      ),
    );
    stage.solid(-1.1, -1.5, 0.2);
    stage.solid(1.1, -1.5, 0.2);
    const goneSignBone = stage.bone();
    stage.panel(
      {
        bone: goneSignBone,
      },
      1.35,
      0.34,
      signTexture(stage, 300, 76, '#fffdf5', [['УЛЕТЕЛА', 54, '#c4121a']], {
        borderColor: '#c4121a',
      }),
    );
    for (const diner of [womanDiner, oldDiner]) {
      stage.mesh(
        {
          man: diner,
          hold: 'R',
        },
        (painter) => {
          painter.box(0, -0.05, 0.1, 0.012, 0.012, 0.2, glossColor('#c9ced3', 0.1));
          painter.box(0, -0.05, 0.22, 0.045, 0.01, 0.06, glossColor('#c9ced3', 0.1));
        },
      );
    }
    const crow = buildBird(stage, {
      body: '#77756f',
      wing: '#141519',
      head: '#101114',
      beak: '#1c1c1e',
      neck: 0.09,
      up: 16,
      beakLength: 0.16,
      tail: 1,
      slim: 0.72,
    });
    const plateSpots = [
      [-0.44, 0.98, 0.05],
      [0.44, 0.98, 0.05],
    ];
    const crowRoute = [
      [0, 0.85, 2.17, -1.5, 0],
      [2.4, 0.85, 2.17, -1.5, 0],
      [3.5, -0.5, 0.86, -0.42, 0],
      [4.5, -0.5, 0.86, -0.42, 0],
      [5.6, -0.75, 2.17, -1.5, 0],
      [6.8, -0.75, 2.17, -1.5, 0],
      [7.8, 0.5, 0.86, -0.42, 0],
      [8.7, 0.5, 0.86, -0.42, 0],
      [9.9, 0.35, 2.17, -1.5, 0],
      [14.4, 0.35, 2.17, -1.5, 0],
      [15.2, 0.85, 2.17, -1.5, 0],
    ];
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 18;
        let fromPoint = crowRoute[0];
        let toPoint = crowRoute[0];
        for (let i = 0; i < crowRoute.length; i++) {
          if (cycleTime >= crowRoute[i][0]) {
            fromPoint = crowRoute[i];
            toPoint = crowRoute[i + 1] || crowRoute[i];
          }
        }
        const legT = toPoint == fromPoint ? 0 : smoothStepPose(cycleTime, fromPoint[0], toPoint[0]);
        const isFlying = toPoint[1] != fromPoint[1];
        const flightArc = isFlying ? Math.sin(clamp01((cycleTime - fromPoint[0]) / (toPoint[0] - fromPoint[0])) * 3.14) : 0;
        const crowX = lerp(fromPoint[1], toPoint[1], legT);
        const crowY = lerp(fromPoint[2], toPoint[2], legT) + flightArc * 0.45;
        const crowZ = lerp(fromPoint[3], toPoint[3], legT);
        const peck =
          cycleTime > 3.7 && cycleTime < 4.4
            ? Math.sin(((cycleTime - 3.7) / 0.7) * 3.14)
            : cycleTime > 7.95 && cycleTime < 8.6
              ? Math.sin(((cycleTime - 7.95) / 0.65) * 3.14)
              : 0;
        const isLooting = cycleTime > 10;
        crow.set(
          {
            x: crowX,
            y: crowY,
            z: crowZ,
            a: isFlying ? headingDegrees(toPoint[1] - fromPoint[1], toPoint[3] - fromPoint[3]) * Math.min(1, flightArc * 2) : 0,
            scale: 1.15,
          },
          {
            bow: peck * 34 + (isLooting ? 6 * Math.sin(cycleTime * 2.4) : 0),
            nod: peck * 30,
            flap: isFlying ? Math.min(1, flightArc * 3) * (0.72 + 0.34 * Math.sin(cycleTime * 24)) : 0,
            turn: isFlying || peck ? 0 : 26 * Math.sin(cycleTime * 1.3),
          },
        );
        const beakMatrix = crow.headBone.poseMatrix.clone().multiply(
          placementMatrix({
            y: crow.neckLength + 0.02,
            z: 0.27,
            scale: 0.8,
          }),
        );
        cutlets.forEach((cutletBone, i) =>
          cutletBone.set(
            cycleTime > 14.2
              ? cycleTime < 15.4
                ? HIDDEN_PLACEMENT
                : {
                    x: plateSpots[i][0],
                    y: plateSpots[i][1],
                    z: plateSpots[i][2],
                    scale: smoothStepPose(cycleTime, 15.4 + i * 0.5, 15.9 + i * 0.5),
                  }
              : cycleTime < [4.1, 8.25][i]
                ? {
                    x: plateSpots[i][0],
                    y: plateSpots[i][1],
                    z: plateSpots[i][2],
                  }
                : i == 0 && cycleTime > 6.2
                  ? {
                      x: -0.45,
                      y: 2.2,
                      z: -1.44,
                    }
                  : beakMatrix,
          ),
        );
        const signShown = smoothStepPose(cycleTime, 4.7, 4.95) * (1 - smoothStepPose(cycleTime, 16.8, 17.4));
        goneSignBone.set(
          signShown > 0
            ? {
                x: 0.25,
                y: 1.28,
                z: -1.42,
                roll: -9,
                scale: lerp(1.8, 1, signShown),
              }
            : HIDDEN_PLACEMENT,
        );
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'm', 4.95, () => playSceneSound(stage, (sound) => sound.bump(0.35)));
        const forkAtPlate = makeHandPose('R', [-0.13, 1.3, 0.4], [0.15, -0.35, 0.9]);
        const forkAtMouth = makeHandPose('R', [-0.12, 1.47, 0.27], [0.55, 0.6, -0.2]);
        const pointAtCrow = makeHandPose('R', [-0.17, 1.28, 0.34], [0.25, 0.7, 0.6]);
        const lapHand = mirrorHandPose(handPoses.lapGrip);
        const eatingPose = (phase: number) =>
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.sit,
                head: [16, 0, 0],
                torso: [8, 0, 0],
              },
              forkAtPlate,
              lapHand,
            ),
            poseWithHands(
              {
                ...namedPoses.sit,
                head: [4, 0, 0],
                torso: [8, 0, 0],
              },
              forkAtMouth,
              lapHand,
            ),
            smoothStepPose(Math.sin(cycleTime * 2.2 + phase), -0.3, 0.6),
          );
        const outragedPose = (lookSide: number) =>
          poseWithHands(
            {
              ...namedPoses.sit,
              head: [-22, lookSide * 42, 0],
              torso: [-4, lookSide * 10, 0],
            },
            pointAtCrow,
            lapHand,
          );
        const shrug = poseWithHands(
          {
            ...namedPoses.sit,
            torso: [4, 0, 0],
            head: [8, 0, 8],
          },
          handPoses.shrugHand,
          mirrorHandPose(handPoses.shrugHand),
        );
        womanDiner.pose(
          blendPoses(
            blendPoses(eatingPose(0), outragedPose(1), smoothStepPose(cycleTime, 4.2, 4.6)),
            shrug,
            smoothStepPose(cycleTime, 10.4, 11) * (1 - smoothStepPose(cycleTime, 15.6, 16.2)),
          ),
        );
        oldDiner.pose(
          blendPoses(
            blendPoses(eatingPose(1.6), outragedPose(-1), smoothStepPose(cycleTime, 8.3, 8.7)),
            shrug,
            smoothStepPose(cycleTime, 10.6, 11.2) * (1 - smoothStepPose(cycleTime, 16, 16.6)),
          ),
        );
      },
    };
  },
};

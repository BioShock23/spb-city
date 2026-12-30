// @ts-nocheck
import { HIDDEN_PLACEMENT, addBoneMesh, glossColor, makeCueTrigger, playSceneSound, signTexture } from '../street-scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const shashScene: Scene = {
  id: 'shash',
  title: 'Шашлыки на балконе',
  words: 'мурино спальник балкон мангал дым шашлык',
  x: 7337,
  y: 11400.8,
  yaw: 134.1,
  see: 260,
  near: 50,
  r: 34,
  size: 30,
  clear: 4,
  dist: 9,
  pitch: 14,
  note: 'Мурино. До дачи два часа, до балкона два шага. Доставка соседке сверху бесплатная',
  build(stage) {
    const cue = makeCueTrigger();
    const balconyConcrete = glossColor('#d8d2c4');
    const black = glossColor('#17181b');
    const lowerFloorY = 1.05;
    const upperFloorY = 3.95;
    const buildBalcony = (painter: PropShape, floorY: number, railColor: number[], wallColor: number[]) => {
      painter.box(0, floorY - 0.18, 0.75, 5, 0.18, 1.5, balconyConcrete);
      for (let i = 0; i < 14; i++) {
        painter.box(-2.34 + i * 0.36, floorY, 1.44, 0.25, 0.5, 0.04, railColor);
      }
      painter.box(0, floorY + 0.5, 1.46, 5, 0.08, 0.12, balconyConcrete);
      for (const side of [-1, 1]) {
        painter.box(side * 2.45, floorY, 0.75, 0.05, 0.53, 1.4, railColor);
      }
      painter.box(0, floorY, 0.05, 5, 2.7, 0.1, wallColor);
      painter.box(-1.4, floorY, 0.12, 1.1, 2.1, 0.06, glossColor('#2a2d33'));
    };
    stage.mesh({}, (painter) => {
      buildBalcony(painter, lowerFloorY, [0.05, 0.19, 0.4, 2], [0.4, 0.27, 0.14, 2]);
      buildBalcony(painter, upperFloorY, [0.42, 0.07, 0.045, 2], [0.3, 0.24, 0.36, 2]);
      painter.box(0, 0, 0.6, 4.6, lowerFloorY - 0.18, 1.1, glossColor('#8f8c84'));
      painter.box(0.95, lowerFloorY + 0.86, 1.3, 2.1, 0.4, 0.62, glossColor('#c4121a'));
      painter.box(0.95, lowerFloorY + 1.24, 1.3, 2, 0.04, 0.56, [1, 0.22, 0.03, 0.95]);
      for (const side of [-1, 1]) {
        painter.box(0.95 + side * 0.85, lowerFloorY, 1.3, 0.08, 0.88, 0.08, black);
        painter.box(0.95 + side * 0.82, lowerFloorY + 1.24, 1.3, 0.06, 1.12, 0.06, black);
        for (let i = 0; i < 3; i++) {
          painter.box(0.95 + side * 0.82, lowerFloorY + 1.5 + i * 0.36, 1.4, 0.05, 0.05, 0.2, black);
        }
      }
    });
    const buildSkewer = (painter) => {
      painter.box(0, 0, 0, 0.03, 0.03, 1.5, glossColor('#dfe3e6', 0.1));
      for (let i = 0; i < 4; i++) {
        painter.box(0, -0.12, -0.42 + i * 0.27, 0.25, 0.26, 0.21, i % 2 ? [0.17, 0.045, 0.015, 2] : [0.3, 0.085, 0.025, 2]);
        if (i < 3) {
          painter.box(0, -0.1, -0.285 + i * 0.27, 0.23, 0.22, 0.05, i % 2 ? [0.45, 0.38, 0.26, 2] : [0.42, 0.03, 0.015, 2]);
        }
      }
    };
    const skewers = [0, 1, 2].map(() => addBoneMesh(stage, buildSkewer));
    const griller = stage.man({
      x: -0.7,
      z: 0.8,
      height: 1.95,
      y: lowerFloorY,
      top: '#ffffff',
      pants: '#2b3a55',
      hat: 'cap',
      hatc: '#c4121a',
      fat: 0.9,
      beard: 1,
      solid: false,
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: griller,
        hold: 'back',
      },
      (unusedPainter) => 0,
    );
    const fanCardboard = addBoneMesh(stage, (painter) => painter.box(0, 0, 0.24, 0.56, 0.03, 0.48, glossColor('#c39a63')));
    const neighborAbove = stage.man({
      x: 0.9,
      z: 0.95,
      height: 1.85,
      y: upperFloorY,
      top: '#8b3fb0',
      isFemale: 1,
      fat: 0.6,
      skirt: 1,
      skirtc: '#8b3fb0',
      hair: '#f2f0ea',
      solid: false,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const rope = addBoneMesh(stage, (painter) =>
      painter.cylinder(
        0,
        -1,
        0,
        [
          [0.022, 0],
          [0.022, 1],
        ],
        glossColor('#fffdf5'),
        5,
      ),
    );
    const hook = addBoneMesh(stage, (painter) => {
      const hookYellow = glossColor('#f2be2c', 0.1);
      painter.box(0, -0.02, 0, 0.05, 0.34, 0.05, hookYellow);
      painter.box(0.11, -0.02, 0, 0.26, 0.05, 0.05, hookYellow);
      painter.box(0.22, -0.02, 0, 0.05, 0.18, 0.05, hookYellow);
      painter.cylinder(
        0,
        0.32,
        0,
        [
          [0.03, 0],
          [0.13, 0.1],
          [0.13, 0.2],
          [0.03, 0.3],
        ],
        glossColor('#c4121a', 0.1),
        10,
      );
    });
    const fanningGrip = (wave: number) => makeHandPose('R', [-0.27, 1.13 + 0.05 * wave, 0.36], [0.1, 0.15 + 0.45 * wave, 1]);
    const questionBone = stage.bone();
    stage.panel(
      {
        bone: questionBone,
      },
      0.6,
      0.75,
      signTexture(stage, 110, 140, '', [['?', 130, '#ffd21c']], {
        w: 900,
      }),
    );
    const smokeTexture = stage.paintTexture(90, 150, (ctx, canvasWidth, canvasHeight) => {
      ctx.strokeStyle = '#f4f4f2';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      for (const strandX of [18, 45, 72]) {
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const py = 10 + i * 6.5;
          const px = strandX + 8 * Math.sin(i * 0.55);
          if (i) {
            ctx.lineTo(px, py);
          } else {
            ctx.moveTo(px, py);
          }
        }
        ctx.stroke();
      }
    });
    const smokePlumes: Bone[] = [];
    for (let i = 0; i < 3; i++) {
      const smokeBone = stage.bone();
      stage.panel(
        {
          bone: smokeBone,
        },
        0.95,
        1.5,
        smokeTexture,
      );
      smokePlumes.push(smokeBone);
    }
    return {
      loop: 1,
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 14;
        const isRunning = time >= 0;
        const hookLower = smoothStepPose(cycleTime, 0.8, 2.6) * (1 - smoothStepPose(cycleTime, 3.6, 5.8));
        const isSkewerTaken = cycleTime > 3.2 && cycleTime < 12.8;
        const isTasting = smoothStepPose(cycleTime, 6, 6.6) * (1 - smoothStepPose(cycleTime, 12.2, 13));
        const turnToFire = smoothStepPose(cycleTime, 1.4, 1.9) * (1 - smoothStepPose(cycleTime, 6.6, 7.1));
        const isPuzzled = smoothStepPose(cycleTime, 7.4, 7.8) * (1 - smoothStepPose(cycleTime, 11.8, 12.6));
        griller.at(-0.75, 0.85, lerp(-40, 62, turnToFire), lowerFloorY).pose(
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [12, 0, 0],
                torso: [4, 0, 0],
              },
              fanningGrip(Math.sin(cycleTime * 11)),
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [8, 0, 10],
                torso: [4, 0, 0],
              },
              fanningGrip(-1),
              mirrorHandPose(handPoses.handOnHead),
            ),
            isPuzzled,
          ),
        );
        let unusedSlot;
        setBoneToHand(fanCardboard, griller, 'R', {
          pitch: -90,
        });
        const headPoint = griller.head();
        questionBone.set(
          isPuzzled > 0.3
            ? {
                x: headPoint.x,
                y: headPoint.y + 0.3 + 0.04 * Math.sin(cycleTime * 5),
                z: headPoint.z,
              }
            : HIDDEN_PLACEMENT,
        );
        const isReeling = cycleTime > 3.6 && cycleTime < 5.8;
        neighborAbove.at(0.95, 1.05, 0, upperFloorY).pose(
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [34, 0, 0],
                torso: [22, 0, 0],
              },
              makeHandPose('R', [-0.012, 1.03 + (isReeling ? 0.07 * Math.sin(cycleTime * 9) : 0), 0.56], [0, 1, 0], [0.8, 0, -0.4], 0, {
                root: 1,
              }),
              makeHandPose('L', [0.012, 1.19 - (isReeling ? 0.07 * Math.sin(cycleTime * 9) : 0), 0.56], [0, 1, 0], [-0.8, 0, -0.4], 0, {
                root: 1,
              }),
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [4 + 5 * Math.sin(cycleTime * 8), 0, 0],
              },
              makeHandPose('R', [-0.36, 1.5, 0.24], [1, 0.04, 0], [0, -0.1, 1], [-0.8, -1, 0.1]),
              mirrorHandPose(handPoses.handOnHip),
            ),
            isTasting,
          ),
        );
        const ropeX = 0.95;
        const ropeTopY = upperFloorY + 1.28;
        const ropeZ = 1.05 + 0.56 * neighborAbove.heightScale;
        const ropeLength = lerp(0.35, ropeTopY - (lowerFloorY + 2.5), hookLower);
        const sway = 0.05 * Math.sin(cycleTime * 3) * (1 - hookLower);
        rope.set(
          isTasting > 0.3
            ? HIDDEN_PLACEMENT
            : {
                x: ropeX,
                y: ropeTopY,
                z: ropeZ,
                scale: [1, ropeLength, 1],
              },
        );
        hook.set(
          isTasting > 0.3
            ? HIDDEN_PLACEMENT
            : {
                x: ropeX + sway,
                y: ropeTopY - ropeLength - 0.3,
                z: ropeZ,
              },
        );
        skewers.forEach((skewer, i) => {
          if (i == 1 && isSkewerTaken) {
            if (isTasting > 0.3) {
              setBoneToHand(skewer, neighborAbove, 'R', {
                pitch: -90,
                y: 0.52,
                scale: 0.8,
              });
            } else {
              const hookUp = smoothStepPose(cycleTime, 3.3, 4.2);
              skewer.set({
                x: lerp(ropeX, ropeX + sway, hookUp),
                y: lerp(lowerFloorY + 2.26, ropeTopY - ropeLength - 0.42, hookUp),
                z: lerp(1.4, ropeZ, smoothStepPose(cycleTime, 3.2, 3.5)),
                a: 90 * (1 - hookUp),
                pitch: 78 * hookUp,
              });
            }
            return;
          }
          skewer.set({
            x: ropeX,
            y: lowerFloorY + 1.54 + [0, 0.72, 0.36][i],
            z: 1.4,
            a: 90,
          });
        });
        cue(time < 0 || cycleTime < 0.1 ? -1 : cycleTime, 'g', 3.3, () => playSceneSound(stage, (sound) => sound.sub1('chime')));
        smokePlumes.forEach((smokePlume, i) => {
          const riseT = ((time > 0 ? time : 0) * 0.3 + i / 3) % 1;
          smokePlume.set(
            isRunning
              ? {
                  x: 2.2 + 0.08 * Math.sin(cycleTime * 2 + i),
                  y: lowerFloorY + 1.25 + riseT * 3,
                  z: 1.62,
                  scale: Math.max(0.01, Math.min(riseT * 4, 1, (1 - riseT) * 4)),
                }
              : HIDDEN_PLACEMENT,
          );
        });
      },
    };
  },
};

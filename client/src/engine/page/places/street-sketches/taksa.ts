// @ts-nocheck
import {
  DEGREE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const taksaScene: Scene = {
  id: 'taksa',
  title: 'Писатель и длинная такса',
  words: ['писатель', 'такса', 'довлатов', 'рюмочная', 'рубинштейна', 'собака'],
  x: 1514,
  y: -1274,
  yaw: 105,
  cameraView: [2.2, 6.6, 2.2, -2, 2],
  clear: 8,
  note: 'Писатель вышел погулять с собакой. На этой улице дойти до угла и не свернуть в рюмочную — подвиг.',
  build(stage) {
    const writer = stage.man({
      x: 2,
      z: 0,
      a: 60,
      height: 1.95,
      top: '#4a4338',
      coat: 2,
      pants: '#2a2a2e',
      shoes: '#17181a',
      hair: '#1c1410',
      beard: 1,
      fat: 0.35,
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: writer,
        hold: 'back',
      },
      (shirtMesh) => {
        shirtMesh.box(0, -0.3, 0.262, 0.17, 0.55, 0.02, linearColor('#e8e2d2'));
        for (const side of [-1, 1]) {
          shirtMesh.box(side * 0.1, -0.02, 0.25, 0.09, 0.28, 0.05, linearColor('#3a342b'));
        }
      },
    );
    stage.mesh(
      {
        x: 7.4,
        z: -3.6,
      },
      (doorMesh) => {
        doorMesh.box(0, 0, 0, 2, 2.9, 0.3, linearColor('#d8cfba'));
        doorMesh.box(0, 0.12, 0.1, 1.5, 2.4, 0.14, linearColor('#6b2a1a'));
        doorMesh.box(0, 1.2, 0.19, 0.9, 1.1, 0.03, [1, 0.72, 0.35, 0.8]);
        doorMesh.box(0, 0, 0.5, 1.9, 0.12, 0.9, linearColor('#8d8a84'));
        for (const side of [-1, 1]) {
          doorMesh.cylinder(
            side * 1.35,
            0,
            0.5,
            [
              [0.24, 0],
              [0.24, 0.8],
              [0, 0.8],
            ],
            linearColor('#7a5430'),
            12,
          );
          for (const y of [0.2, 0.6]) {
            doorMesh.cylinder(
              side * 1.35,
              y,
              0.5,
              [
                [0.25, 0],
                [0.25, 0.05],
              ],
              linearColor('#2f3338', 0.1),
              12,
            );
          }
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 7.4,
        y: 2.95,
        z: -3.35,
        glow: 0.9,
      },
      3.4,
      0.75,
      'РЮМОЧНАЯ',
      {
        background: '#5a1016',
        textColor: '#ffd97a',
        edge: '#ffd97a',
      },
    );
    const drinkers = [
      stage.man({
        x: 5.7,
        z: -1.6,
        a: -65,
        top: '#6a7a3a',
        hat: 'cap',
        hatc: '#33362a',
        fat: 0.5,
      }),
      stage.man({
        x: 6.6,
        z: -1.1,
        a: -75,
        top: '#8a2a3a',
        hair: '#8a5a2a',
        height: 1.7,
      }),
    ];
    const furColor = linearColor('#7a3f1c');
    const tanColor = linearColor('#c98a4a');
    const dogFront = stage.bone();
    const dogRear = stage.bone();
    const dogMiddle = stage.bone();
    const dogLegs = [0, 1, 2, 3].map(() => stage.bone());
    const dogTail = stage.bone();
    const leash = stage.bone();
    stage.mesh(
      {
        bone: dogFront,
      },
      (frontMesh) => {
        addSphereShape(frontMesh, 0, 0.3, 0, 0.15, furColor, 10, 1, 0.9, 1.1);
        addTubePath(
          frontMesh,
          [
            [0, 0.34, 0.04],
            [0, 0.48, 0.16],
          ],
          [0.1, 0.08],
          furColor,
          8,
        );
        addSphereShape(frontMesh, 0, 0.52, 0.2, 0.11, furColor, 10, 0.9, 0.85, 1.1);
        addTubePath(
          frontMesh,
          [
            [0, 0.5, 0.26],
            [0, 0.47, 0.46],
          ],
          [0.07, 0.045],
          furColor,
          8,
        );
        addSphereShape(frontMesh, 0, 0.48, 0.49, 0.032, [0.01, 0.01, 0.01, 0.1], 6);
        for (const side of [-1, 1]) {
          addSphereShape(frontMesh, side * 0.06, 0.57, 0.28, 0.02, [0.01, 0.01, 0.01, 0.1], 5);
          addSphereShape(frontMesh, side * 0.115, 0.44, 0.17, 0.085, linearColor('#4a2410'), 8, 1.5, 0.35, 0.8);
        }
        addSphereShape(frontMesh, 0, 0.24, 0.09, 0.09, tanColor, 8);
        frontMesh.loft([ellipseRing(0.36, 0, 0.06, 0.105, 0.105), ellipseRing(0.41, 0, 0.1, 0.1, 0.1)], linearColor('#c8281e'));
      },
    );
    stage.mesh(
      {
        bone: dogRear,
      },
      (rearMesh) => addSphereShape(rearMesh, 0, 0.3, 0, 0.145, furColor, 10, 1, 0.95, 1.1),
    );
    stage.mesh(
      {
        bone: dogMiddle,
      },
      (middleMesh) =>
        middleMesh.loft(
          [0, 1].map((end) => {
            const ring = [];
            for (let i = 0; i < 10; i++) {
              const angle = (i / 10) * 2 * Math.PI;
              ring.push([Math.cos(angle) * 0.125, 0.3 + Math.sin(angle) * 0.13, end]);
            }
            return ring;
          }),
          furColor,
        ),
    );
    dogLegs.forEach((leg) =>
      stage.mesh(
        {
          bone: leg,
        },
        (legMesh) => {
          legMesh.cylinder(
            0,
            -0.2,
            0,
            [
              [0.035, 0],
              [0.04, 0.2],
            ],
            furColor,
            6,
          );
          addSphereShape(legMesh, 0, -0.18, 0.03, 0.045, tanColor, 6, 0.7, 1, 1.4);
        },
      ),
    );
    stage.mesh(
      {
        bone: dogTail,
      },
      (tailMesh) =>
        addTubePath(
          tailMesh,
          [
            [0, 0, 0],
            [0, 0.1, -0.12],
            [0, 0.24, -0.18],
          ],
          [0.035, 0.025, 0.01],
          furColor,
        ),
    );
    stage.mesh(
      {
        bone: leash,
      },
      (leashMesh) =>
        leashMesh.cylinder(
          0,
          0,
          0,
          [
            [0.012, 0],
            [0.012, 1],
          ],
          linearColor('#c8281e'),
          5,
        ),
    );
    stage.mesh(
      {
        x: 0.2,
        z: -3.9,
        a: 12,
      },
      (suitcaseMesh) => {
        suitcaseMesh.box(0, 0, 0, 0.95, 0.6, 0.28, linearColor('#6a4a2a'));
        suitcaseMesh.box(0, 0.62, 0.06, 0.95, 0.06, 0.28, linearColor('#7a5836'));
        suitcaseMesh.box(0, 0.6, 0.13, 0.25, 0.05, 0.05, linearColor('#2a1a10'));
        for (const x of [-0.28, 0.28]) {
          suitcaseMesh.box(x, -0.005, 0, 0.025, 0.62, 0.3, linearColor('#d8cfb0'));
        }
        suitcaseMesh.box(0.2, 0.55, 0.17, 0.4, 0.08, 0.02, linearColor('#f4f0e4'));
      },
    );
    const gestures = [
      {
        root: 1,
        handPoint: [-0.27, 1.42, 0.46],
        fingerDirection: [-0.1, 0.75, 0.7],
        palmNormal: [0.2, 0.65, -0.7],
        elbowDirection: [-0.6, -1, -0.1],
      },
      {
        root: 1,
        handPoint: [-0.22, 1.56, 0.27],
        fingerDirection: [0.1, 0.9, -0.35],
        palmNormal: [0.2, -0.3, -0.95],
        elbowDirection: [-0.6, -1, -0.1],
      },
    ];
    const callBubble = createThoughtSign(stage, 'Серёга, на минутку!', 2.8);
    const helloBubble = createThoughtSign(
      stage,
      `\u042F \u0442\u043E\u043B\u044C\u043A\u043E
\u043F\u043E\u0437\u0434\u043E\u0440\u043E\u0432\u0430\u0442\u044C\u0441\u044F\u2026`,
      2.4,
    );
    const woofBubble = createThoughtSign(stage, 'Гав.', 1.2);
    const stretchLeash = (from, to: number[]) => {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const dz = to[2] - from[2];
      const leashLength = vectorLength(dx, dy, dz);
      const leashYaw = Math.atan2(dx, dz) / DEGREE;
      leash.set({
        x: from[0],
        y: from[1],
        z: from[2],
        a: -leashYaw,
        pitch: Math.acos(clampUnit(dy / leashLength, -1, 1)) / DEGREE,
        scale: [1, leashLength, 1],
      });
    };
    return {
      tick(time: number) {
        time = loopTime(time, 20);
        const elapsed = Math.max(0, time);
        const writerX =
          elapsed < 3
            ? lerp(1.2, 2.2, elapsed / 3)
            : elapsed < 11
              ? lerp(2.2, 4.3, smoothStepPose(elapsed, 3, 10.5))
              : elapsed < 12.2
                ? 4.3 + 0.05 * Math.sin(elapsed * 40)
                : elapsed < 17.5
                  ? lerp(4.3, -3.4, smoothStepPose(elapsed, 12.2, 14.6))
                  : lerp(-3.4, 1.2, smoothStepPose(elapsed, 17.5, 20));
        const yank = rampUpDown(elapsed, 12.2, 12.5, 13.9, 14.5);
        const isWalking = elapsed < 10.8 || elapsed > 17.5;
        const pulling = smoothStepPose(elapsed, 3, 4) * (1 - smoothStepPose(elapsed, 12.1, 12.6));
        const dogFrontX =
          elapsed < 3
            ? writerX - 1.3
            : elapsed < 12.2
              ? lerp(0.9, -2.6, smoothStepPose(elapsed, 3, 11))
              : elapsed < 17.5
                ? lerp(-2.6, -5.2, smoothStepPose(elapsed, 12.2, 14.2))
                : lerp(-5.2, -0.1, smoothStepPose(elapsed, 17.5, 20));
        const dogRearX =
          elapsed < 3
            ? dogFrontX + 0.55
            : elapsed < 12.2
              ? lerp(1.45, 1.6, smoothStepPose(elapsed, 3, 7))
              : elapsed < 17.5
                ? lerp(1.6, -4.65, smoothStepPose(elapsed, 12.2, 13))
                : dogFrontX + 0.55;
        const dogZ = 0.9;
        const tremble = pulling * Math.sin(elapsed * 30) * 0.015;
        dogFront.set({
          x: dogFrontX + tremble,
          z: dogZ,
          a: 90,
          pitch: pulling * 8,
        });
        dogRear.set({
          x: dogRearX,
          z: dogZ,
          a: 90,
        });
        dogMiddle.set({
          x: dogRearX,
          z: dogZ,
          a: 90,
          scale: [1 - pulling * 0.2, 1, Math.max(0.1, dogRearX - dogFrontX)],
        });
        dogTail.set({
          x: dogRearX + 0.12,
          y: 0.34,
          z: dogZ,
          a: 90,
          roll: 30 * Math.sin(elapsed * (yank ? 20 : 9)),
        });
        const gait = elapsed < 3 || elapsed > 17.5 || yank > 0 ? 1 : pulling;
        dogLegs.forEach((leg, i) => {
          const isFront = i < 2;
          leg.set({
            x: (isFront ? dogFrontX : dogRearX) - 0.02,
            y: 0.2,
            z: dogZ + (i % 2 ? 0.08 : -0.08),
            a: 90,
            pitch: Math.sin(elapsed * (pulling ? 14 : 11) + i * 2.2) * (isFront ? 34 : pulling ? 8 : 30) * gait,
          });
        });
        const isTurned = elapsed > 12.2 && elapsed < 17.5;
        writer.at(writerX, 0, elapsed < 12 ? lerp(80, 95, smoothStepPose(elapsed, 2, 4)) : isTurned ? -85 : 60);
        writer.y = stage.ground(writerX, 0);
        if (yank > 0.02) {
          writer.pose({
            tilt: 58 * yank,
            rightArm: [170, 4, 0],
            rightElbow: 4,
            leftArm: [150, 24, 0],
            leftElbow: 10,
            leftLeg: [-20 + 16 * Math.sin(elapsed * 14), 4],
            rightLeg: [-20 - 16 * Math.sin(elapsed * 14), 4],
            leftKnee: 30,
            rightKnee: 30,
            head: [-50 * yank, 0, 0],
            free: 1,
            dy: 0.55 * yank,
          });
        } else {
          writer.pose(
            isWalking
              ? {
                  ...makeWalkPose(writerX / 1.6, 0.8, {
                    rightArm: [lerp(16, -64, pulling), 14, 0],
                    rightElbow: 8,
                    leftArm: [lerp(10, 80, pulling), 6, 0],
                    leftElbow: 20,
                    torso: [lerp(3, 20, pulling), -14 * pulling, 0],
                  }),
                  head: [0, isTurned ? 0 : -10, 0],
                }
              : elapsed < 12.2
                ? {
                    rightArm: [-64, 14, 0],
                    rightElbow: 4,
                    leftArm: [84, 8, 0],
                    leftElbow: 10,
                    torso: [22, -14, 0],
                    leftLeg: [22, 4],
                    rightLeg: [-20, 4],
                    leftKnee: 20,
                    rightKnee: 6,
                  }
                : {
                    ...namedPoses.relax,
                    rightArm: [24, 10, 0],
                    head: [elapsed > 14.6 && elapsed < 17.5 ? 14 : 0, 20, 0],
                  },
          );
        }
        const hand = writer.hand('R');
        stretchLeash([hand.x, hand.y, hand.z], [dogFrontX - 0.05, 0.42, dogZ]);
        drinkers.forEach((drinker, i) => {
          const toast = 0.5 + 0.5 * Math.sin(elapsed * 4 + i * 2);
          drinker.pose(
            elapsed > 12.4 && elapsed < 17
              ? poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [0, 10, 0],
                  },
                  handPoses.shrugHand,
                  mirrorHandPose(handPoses.shrugHand),
                )
              : blendPoses(
                  poseWithHands('relax', gestures[0], i ? mirrorHandPose(handPoses.handOnHip) : null),
                  poseWithHands('relax', gestures[1], i ? mirrorHandPose(handPoses.handOnHip) : null),
                  toast,
                ),
          );
        });
        callBubble.show(5.5, 1.95, -0.9, rampUpDown(elapsed, 1.2, 1.5, 5, 5.3));
        helloBubble.show(writerX - 0.9, 2.3, 0.2, rampUpDown(elapsed, 6, 6.3, 10.6, 10.9));
        woofBubble.show(dogFrontX, 0.95, 0.95, rampUpDown(elapsed, 15, 15.2, 17, 17.3));
      },
    };
  },
};

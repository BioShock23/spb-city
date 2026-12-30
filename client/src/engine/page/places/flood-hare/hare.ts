import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  tossInArc,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const hareScene: Scene = {
  id: 'hare',
  title: 'Заяц, спасшийся от наводнения',
  words: ['заяц', 'зайчик', 'иоанновский мост', 'монетка', 'наводнение'],
  x: 370,
  y: 1441,
  yaw: 197,
  cameraView: [0.6, 5.2, 0.2, -4, -2],
  clear: 6,
  note: 'Спасся от наводнения, теперь спасается от монеток. В 2023-м лечили ухо.',
  build(stage) {
    const hareSilver = linearColor('#b9c0c6', 0.1);
    const hareShade = linearColor('#8f979e', 0.1);
    const pileWood = linearColor('#5a4430');
    const hareBone = stage.bone({
      x: 0.3,
      y: 0.35,
      z: -4.2,
      scale: 1.25,
    });
    stage.mesh(
      {
        x: 0.3,
        z: -4.2,
      },
      (painter) => {
        painter.cylinder(
          0,
          -5,
          0,
          [
            [0.42, 0],
            [0.42, 0.35 + 4.93],
            [0.36, 0.35 + 5],
            [0, 0.35 + 5],
          ],
          pileWood,
          14,
        );
        for (const bandY of [-0.3, -0.9]) {
          painter.cylinder(
            0,
            bandY,
            0,
            [
              [0.44, 0],
              [0.44, 0.1],
            ],
            linearColor('#2f2a26', 0.1),
            14,
          );
        }
        for (const [pileAngle, pileDrop] of [
          [0.8, -0.6],
          [-0.9, -0.9],
        ]) {
          painter.cylinder(
            Math.cos(pileAngle) * 1.3,
            -5,
            Math.sin(pileAngle) * 1.3 - 0.6,
            [
              [0.24, 0],
              [0.24, 5 + pileDrop],
              [0, 5 + pileDrop + 0.05],
            ],
            pileWood,
            10,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: hareBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          -0.03,
          [
            [0.2, 0],
            [0.26, 0.1],
            [0.25, 0.28],
            [0.17, 0.52],
            [0.11, 0.66],
            [0, 0.7],
          ],
          hareSilver,
          14,
          0.95,
          1.1,
        );
        addSphereShape(painter, 0, 0.08, -0.29, 0.09, hareShade, 8);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.17, 0.14, 0.06, 0.15, hareSilver, 10, 1, 0.7, 1.1);
          addSphereShape(painter, side * 0.13, 0.04, 0.24, 0.07, hareShade, 8, 0.7, 0.9, 1.7);
        }
      },
    );
    const headBone = stage.bone();
    const rightEarBone = stage.bone();
    const leftEarBone = stage.bone();
    const rightPawBone = stage.bone();
    const leftPawBone = stage.bone();
    stage.mesh(
      {
        bone: headBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.1, 0.03, 0.16, hareSilver, 12, 0.95, 0.9, 1.15);
        addSphereShape(painter, 0, 0.05, 0.16, 0.085, hareShade, 8, 0.8, 1.1);
        addSphereShape(painter, 0, 0.09, 0.235, 0.025, linearColor('#3a3034'), 6);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.09, 0.15, 0.13, 0.03, [0.01, 0.01, 0.01, 0.1], 7);
        }
        painter.box(-0.018, -0.02, 0.215, 0.03, 0.055, 0.012, [0.95, 0.95, 0.92, 0]);
        painter.box(0.018, -0.02, 0.215, 0.03, 0.055, 0.012, [0.95, 0.95, 0.92, 0]);
      },
    );
    const buildEar = (painter: PropShape) => {
      painter.loft(
        [
          [0, 0.035, 0.03],
          [0.12, 0.062, 0.034],
          [0.32, 0.066, 0.03],
          [0.5, 0.04, 0.022],
          [0.56, 0.01, 0.01],
        ].map(([ringY, ringHalfWidth, ringHalfDepth]) => ellipseRing(ringY, 0, 0, ringHalfWidth, ringHalfDepth, 8)),
        hareSilver,
        1,
      );
      painter.box(0, 0.1, 0.028, 0.06, 0.34, 0.012, linearColor('#d8a0a0'), 1, 0.6);
    };
    stage.mesh(
      {
        bone: rightEarBone,
      },
      buildEar,
    );
    stage.mesh(
      {
        bone: leftEarBone,
      },
      buildEar,
    );
    const buildPaw = (painter: PropShape) =>
      painter.loft(
        [
          ellipseRing(0, 0, 0, 0.05, 0.05, 8),
          ellipseRing(-0.2, 0, 0, 0.045, 0.045, 8),
          ellipseRing(-0.3, 0, 0.02, 0.05, 0.06, 8),
          ellipseRing(-0.34, 0, 0.02, 0.02, 0.03, 8),
        ],
        hareSilver,
        1,
      );
    stage.mesh(
      {
        bone: rightPawBone,
      },
      buildPaw,
    );
    stage.mesh(
      {
        bone: leftPawBone,
      },
      buildPaw,
    );
    const coinGold = linearColor('#f2c440', 0.1);
    stage.mesh(
      {
        x: 0.3,
        y: 0.35,
        z: -4.2,
      },
      (painter) => {
        for (let i = 0; i < 26; i++) {
          const angle = i * 2.4;
          const radius = 0.33 + 0.07 * (i % 2);
          painter.cylinder(
            Math.cos(angle) * radius,
            0.004 + 0.012 * (i % 3),
            Math.sin(angle) * radius,
            [
              [0, 0],
              [0.045, 0],
              [0.045, 0.012],
              [0, 0.012],
            ],
            coinGold,
            7,
          );
        }
      },
    );
    const boy = stage.man({
      x: -1.5,
      z: -0.4,
      a: 160,
      height: 1.12,
      top: '#e0a81e',
      pants: '#1f5fb5',
      hat: 'beanie',
      hatc: '#c8302a',
      shoes: '#c8302a',
    });
    const father = stage.man({
      x: -2.05,
      z: 0.1,
      a: 150,
      top: '#33415c',
      pants: '#22252b',
      hair: '#5a3a20',
      beard: 1,
    });
    const mother = stage.man({
      x: 2.2,
      z: -0.3,
      a: 200,
      isFemale: 1,
      top: '#c0304a',
      skirt: 1,
      long: 1,
      hair: '#3a1f14',
    });
    const flyingCoins = [0, 1, 2, 3].map(() => {
      const coinBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: coinBone,
        },
        (painter) =>
          painter.cylinder(
            0,
            0,
            0,
            [
              [0, -0.01],
              [0.075, -0.01],
              [0.075, 0.01],
              [0, 0.01],
            ],
            coinGold,
            10,
          ),
      );
      return coinBone;
    });
    const clinkBubble = createThoughtSign(stage, 'Дзынь!', 1.5);
    const earBubble = createThoughtSign(stage, 'Опять по уху…', 2.3);
    return {
      tick(time: number) {
        time = loopTime(time, 16);
        const sceneTime = Math.max(0, time);
        const earHitAt = 3;
        const lastThrowHitAt = 10.2;
        const sinceEarHit = sceneTime - earHitAt;
        const flinch = rampUpDown(sceneTime, earHitAt, earHitAt + 0.12, earHitAt + 4.2, earHitAt + 4.9);
        const duck = rampUpDown(sceneTime, lastThrowHitAt - 0.5, lastThrowHitAt - 0.15, lastThrowHitAt + 0.6, lastThrowHitAt + 1.2);
        const pawHeight = 0.35 - duck * 0.12;
        const hareScale = 1.25;
        hareBone.set({
          x: 0.3,
          y: 0.35,
          z: -4.2,
          scale: [hareScale * (1 + duck * 0.1), hareScale * (1 - duck * 0.28), hareScale * (1 + duck * 0.1)],
        });
        const neckY = 0.35 + (0.66 - duck * 0.26) * hareScale;
        const headTilt = -14 * flinch;
        const headYaw = 20 * Math.sin(sceneTime * 0.9) * (1 - flinch);
        headBone.set({
          x: 0.3,
          y: neckY,
          z: -4.2 + 0.02,
          scale: hareScale,
          a: headYaw,
          roll: headTilt,
        });
        const placeEar = (ear: Bone, side: number, earBend: number) => {
          const yawRad = headYaw * DEGREE;
          const earOffsetX = side * 0.07;
          const earOffsetY = 0.2;
          const tiltRad = headTilt * DEGREE;
          ear.set({
            x: 0.3 + (earOffsetX * Math.cos(tiltRad) - earOffsetY * Math.sin(tiltRad)) * hareScale * Math.cos(yawRad),
            y: neckY + (earOffsetX * Math.sin(tiltRad) + earOffsetY * Math.cos(tiltRad)) * hareScale,
            z: -4.2 + -earOffsetX * Math.sin(yawRad) * hareScale,
            scale: hareScale,
            a: headYaw,
            roll: headTilt - side * 8 - side * earBend,
            pitch: -6 - duck * 60,
          });
        };
        placeEar(rightEarBone, 1, flinch * (sceneTime > earHitAt && sceneTime < earHitAt + 4.4 ? 95 + 6 * Math.sin(sceneTime * 20) : 0));
        placeEar(leftEarBone, -1, 4 * Math.sin(sceneTime * 2.6));
        rightPawBone.set({
          x: 0.3 + 0.2 * hareScale,
          y: 0.35 + (0.46 - duck * 0.18) * hareScale,
          z: -4.2 + 0.12 * hareScale,
          scale: hareScale,
          pitch: lerp(-50, -158, flinch),
          roll: lerp(0, -14 + 8 * Math.sin(sceneTime * 16), flinch),
        });
        leftPawBone.set({
          x: 0.3 - 0.2 * hareScale,
          y: 0.35 + (0.46 - duck * 0.18) * hareScale,
          z: -4.2 + 0.12 * hareScale,
          scale: hareScale,
          pitch: -50,
        });
        const poseThrow = (thrower: PosedPerson, unusedSlot: number, throwAt: number, basePose: Pose) => {
          const windUp = rampUpDown(sceneTime, throwAt - 1, throwAt - 0.4, throwAt - 0.35, throwAt - 0.1);
          const followThrough = rampUpDown(sceneTime, throwAt - 0.12, throwAt, throwAt + 0.4, throwAt + 1);
          thrower.pose(
            blendPoses(
              blendPoses(
                basePose,
                {
                  ...basePose,
                  rightArm: [-60, 20, 0],
                  rightElbow: 90,
                  torso: [-6, 20, 0],
                },
                windUp,
              ),
              {
                ...basePose,
                rightArm: [110, 6, 0],
                rightElbow: 6,
                torso: [14, -14, 0],
              },
              followThrough,
            ),
          );
        };
        poseThrow(boy, 0, 2.3, {
          ...namedPoses.relax,
          head: [-12, 0, 0],
        });
        poseThrow(mother, 0, 9.6, {
          ...namedPoses.relax,
          head: [-4, 0, 0],
        });
        father.pose(
          blendPoses(
            poseWithHands('relax', null, mirrorHandPose(handPoses.jacketPocketGrip)),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [-10, -10, 0],
              },
              handPoses.shadeEyes,
              mirrorHandPose(handPoses.jacketPocketGrip),
            ),
            rampUpDown(sceneTime, earHitAt + 0.1, earHitAt + 0.5, 6.6, 7.1),
          ),
        );
        tossInArc(flyingCoins[0], [-1.45, 1.35, -0.8], [0.3 + 0.16, 0.35 + 1.35, -4.2 + 0.1], (sceneTime - 2.35) / 0.65, 0.35, {
          pitch: sceneTime * 900,
        });
        tossInArc(flyingCoins[1], [0.3 + 0.16, 0.35 + 1.35, -4.2 + 0.1], [0.3 + 1.2, -1.4, -4.2 + 0.8], (sceneTime - 3) / 0.7, 0.5, {
          pitch: sceneTime * 700,
        });
        tossInArc(flyingCoins[2], [2.1, 1.5, -0.8], [0.3 - 0.1, 0.35 + 1.5, -4.2 - 1.5], (sceneTime - 9.65) / 0.8, 0.2, {
          pitch: sceneTime * 900,
        });
        clinkBubble.show(
          0.3 + 0.9,
          0.35 + 1.5,
          -4.2 + 0.4,
          rampUpDown(sceneTime, earHitAt, earHitAt + 0.15, earHitAt + 1.3, earHitAt + 1.6),
        );
        earBubble.show(
          0.3 - 0.3,
          0.35 + 1.95,
          -4.2 + 0.3,
          rampUpDown(sceneTime, earHitAt + 1.7, earHitAt + 2, earHitAt + 4.6, earHitAt + 5),
        );
      },
    };
  },
};

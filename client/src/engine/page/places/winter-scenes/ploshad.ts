import { TWO_PI_WINTER, addBulb, addBystander, addWinterProp, dressForSeason, headingFromOffset } from './kit.ts';
import { addSignPanel, addSphereShape, ellipseRing, linearColor, mirrorHandPose, poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, PersonSpec } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface SquarePigeon {
  x: number;
  z: number;
  a: number;
  /** -1 сидит */
  flightProgress: number;
  b: Bone;
}

const stoopPose = {
  torso: [48, 0, 0],
  head: [-12, 0, 0],
  leftArm: [52, 4, 0],
  rightArm: [52, 4, 0],
  leftElbow: 14,
  rightElbow: 14,
  leftLeg: [14, 6],
  rightLeg: [8, 6],
  leftKnee: 24,
  rightKnee: 22,
};

export const ploshadScene: Scene = {
  id: 'ploshad',
  hidden: 1,
  win: 2,
  loop: 1,
  x: 30,
  y: -30,
  yaw: 138,
  see: 260,
  near: 120,
  r: 24,
  size: 27,
  from: [35.8, -38.7, 333, -2],
  note: 'На площади два Петра Первых. Этот уверяет, что у арки стоит самозванец',
  build(scene) {
    const pretenderPeter = addBystander(scene, {
      x: -9,
      z: 8,
      top: '#e8641c',
      isFemale: 1,
      hair: '#3a2418',
      pants: '#23262e',
      height: 1.72,
      rightHandPose: 1,
      leftHandPose: 3,
    });
    const guideFlag = addWinterProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.2,
        0,
        [
          [0.02, 0],
          [0.015, 1.5],
        ],
        linearColor('#d9d4c4'),
        4,
      );
      const flagYellow = linearColor('#ffd21c');
      painter.loft(
        [
          [
            [0, 0.85, 0],
            [0, 1.28, 0],
            [0, 1.28, 0.03],
            [0, 0.85, 0.03],
          ],
          [
            [0.72, 1.05, 0],
            [0.72, 1.08, 0],
            [0.72, 1.08, 0.03],
            [0.72, 1.05, 0.03],
          ],
        ],
        flagYellow,
      );
    });
    const tourists = ([
      [
        -13.2,
        10.2,
        {
          top: '#d8dfe8',
          pants: '#5b6a80',
          height: 1.8,
        },
      ],
      [
        -11.8,
        12.1,
        {
          top: '#3f7fb5',
          isFemale: 1,
          long: 1,
          hair: '#8a5a2c',
          pants: '#e6e0d2',
          rightHandPose: 3,
        },
      ],
      [
        -9.6,
        12.6,
        {
          top: '#c8433a',
          pants: '#33415c',
          fat: 0.7,
        },
      ],
      [
        -7.6,
        11.4,
        {
          top: '#4f8a5a',
          pants: '#c9b48a',
          hat: 'cap',
          hatc: '#f4f2ea',
        },
      ],
    ] as [number, number, PersonSpec][]).map(([x, z, outfit]) => ({
      man: addBystander(scene, {
        x,
        z,
        ...outfit,
      }),
      x,
      z,
      a: headingFromOffset(-3.7 - x, -42 - z),
    }));
    const cheeringWoman = addBystander(scene, {
      x: 5.4,
      z: -7,
      top: '#f2b81e',
      isFemale: 1,
      long: 1,
      hair: '#1c1512',
      skirt: 1,
      skirtc: '#2f5bb7',
    });
    const lyingPhotographer = addBystander(scene, {
      x: 9.3,
      z: -4.4,
      top: '#eceae4',
      pants: '#23262e',
      hair: '#7a4a24',
      pose: 'prone',
      solid: false,
      phone: 1,
    });
    const signX = 1;
    const signZ = 1;
    scene.mesh(
      {
        x: signX,
        z: signZ,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.72, 0, 0, 0.07, 2.2, 0.07, linearColor('#7a5230'));
          painter.box(side * 0.72, 0, -0.35, 0.07, 0.07, 0.7, linearColor('#7a5230'));
        }
        painter.box(0, 0.78, -0.03, 1.62, 1.42, 0.04, linearColor('#7a5230'));
      },
    );
    addSignPanel(
      scene,
      {
        x: signX,
        y: 0.82,
        z: signZ + 0.02,
        two: 1,
      },
      1.52,
      1.32,
      `\u041D\u0410\u0421\u0422\u041E\u042F\u0429\u0418\u0419
\u041F\u0401\u0422\u0420 I
\u0443 \u0430\u0440\u043A\u0438 \u2014 \u043A\u043E\u043F\u0438\u044F`,
      {
        background: '#f4ecd8',
        textColor: '#7a1420',
        edge: '#7a1420',
      },
    );
    scene.solid(signX, signZ, 0.7);
    const backpacker = addBystander(scene, {
      top: '#e23a3a',
      pants: '#4a5a78',
      shoes: '#f0f0f0',
      height: 1.76,
    });
    scene.mesh(
      {
        man: backpacker,
        hold: 'back',
      },
      (painter) => painter.box(0, -0.2, -0.1, 0.34, 0.48, 0.2, linearColor('#1f6fb5')),
    );
    const actorPeter = scene.man({
      lite: 1,
      height: 2.06,
      top: '#24507e',
      coat: 1,
      pants: '#efe9da',
      shoes: '#111111',
      hair: '#1b130e',
      belt: '#d9b13b',
    });
    scene.mesh(
      {
        man: actorPeter,
        hold: 'head',
      },
      (painter) => {
        const hatBlack = linearColor('#15161a');
        const tricornRing = (y: number, radius: number) => {
          const ring = [];
          for (let i = 0; i < 9; i++) {
            const angle = (i / 9) * TWO_PI_WINTER + Math.PI / 2;
            const cornerBulge = i % 3 ? 0.72 : 1.12;
            ring.push([Math.cos(angle) * radius * cornerBulge, y, Math.sin(angle) * radius * cornerBulge]);
          }
          return ring;
        };
        painter.loft([tricornRing(0.05, 0.27), tricornRing(0.13, 0.3)], hatBlack);
        painter.cylinder(
          0,
          0.1,
          0,
          [
            [0.12, 0],
            [0.1, 0.12],
            [0, 0.13],
          ],
          hatBlack,
          7,
        );
      },
    );
    const empress = scene.man({
      lite: 1,
      isFemale: 1,
      height: 1.72,
      top: '#b8437e',
      skirt: 1,
      hair: '#f2efe8',
      skin: '#efc9ae',
      rightHandPose: 1,
      leftHandPose: 1,
    });
    scene.mesh(
      {
        man: empress,
        hold: 'hip',
      },
      (painter) =>
        painter.loft(
          [
            ellipseRing(-0.93, 0, 0, 0.8, 0.7, 12),
            ellipseRing(-0.5, 0, 0, 0.72, 0.6, 12),
            ellipseRing(-0.12, 0, 0, 0.5, 0.4, 12),
            ellipseRing(0.06, 0, 0, 0.17, 0.13, 12),
          ],
          linearColor('#b8437e'),
          1,
        ),
    );
    scene.mesh(
      {
        man: empress,
        hold: 'head',
      },
      (painter) => {
        addSphereShape(painter, 0, 0.18, -0.03, 0.16, linearColor('#f4f1ea'), 7, 1.35);
        painter.box(0, 0.36, 0.02, 0.13, 0.06, 0.06, linearColor('#d9b13b', 0.1));
      },
    );
    const scooterGirl = scene.man({
      lite: 1,
      ...dressForSeason(scene, {
        isFemale: 1,
        height: 1.24,
        top: '#ff5a9a',
        pants: '#5a3f8f',
        long: 1,
        hair: '#c98a3a',
        hat: 'cap',
        hatc: '#7fd0e8',
        rightHandPose: 1,
        leftHandPose: 1,
        w: {
          hat: 'beanie',
          hatc: '#7fd0e8',
        },
      }),
    });
    const scooter = addWinterProp(scene, (painter) => {
      const scooterTeal = linearColor('#22b8c8');
      const scooterBlack = linearColor('#17181b');
      painter.box(0, 0.09, -0.06, 0.13, 0.035, 0.72, scooterTeal);
      painter.cylinder(
        0,
        0.1,
        0.32,
        [
          [0.022, 0],
          [0.018, 0.74],
        ],
        scooterTeal,
        5,
      );
      painter.box(0, 0.82, 0.32, 0.4, 0.035, 0.035, scooterBlack);
      for (const wheelZ of [-0.42, 0.36]) {
        painter.box(0, 0, wheelZ, 0.04, 0.13, 0.13, scooterBlack, 0.8, 1);
      }
    });
    const pigeons: SquarePigeon[] = [];
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const spread = 0.55 * Math.sqrt(i + 0.5);
      pigeons.push({
        x: -1.5 + Math.cos(angle) * spread * 1.4,
        z: 14.6 + Math.sin(angle) * spread,
        a: i * 83,
        flightProgress: -1,
        b: addWinterProp(scene, (painter) => {
          const plumage = linearColor(i % 3 ? '#6f7785' : '#c9ccd2');
          const wingDark = linearColor('#3f4654');
          painter.loft(
            [
              [-0.2, 0.015],
              [-0.02, 0.07],
              [0.1, 0.05],
            ].map(([z, ringRadius]) =>
              [0, 1, 2, 3, 4].map((j) => [Math.cos(j * 1.2566) * ringRadius, 0.13 + Math.sin(j * 1.2566) * ringRadius + z * 0.25, z]),
            ),
            plumage,
            1,
          );
          addBulb(painter, 0, 0.24, 0.13, 0.045, linearColor('#2f6b5c', 0.1));
          for (const side of [-1, 1]) {
            painter.loft(
              [
                [
                  [side * 0.05, 0.14, 0.06],
                  [side * 0.05, 0.15, 0.06],
                  [side * 0.05, 0.15, -0.12],
                  [side * 0.05, 0.14, -0.12],
                ],
                [
                  [side * 0.17, 0.15, -0.02],
                  [side * 0.17, 0.155, -0.02],
                  [side * 0.17, 0.155, -0.14],
                  [side * 0.17, 0.15, -0.14],
                ],
              ],
              wingDark,
            );
          }
        }),
      });
    }
    const flagGrip = makeHandPose('R', [-0.27, 1.8, 0.12], [0, 1, 0.08], [0.85, 0, -0.5], [-0.8, -1, 0.1]);
    const proneRightGrip = {
      handPoint: [-0.02, 2, -0.1],
      fingerDirection: [0.7, 0, -0.7],
      palmNormal: [0, -1, 0],
      elbowDirection: [-1, -0.4, 0.5],
    };
    const proneLeftGrip = {
      handPoint: [0.06, 1.965, -0.045],
      fingerDirection: [-0.8, 0.05, -0.55],
      palmNormal: [-0.15, -1, 0.15],
      elbowDirection: [1, -0.4, 0.5],
    };
    const handlebarRightGrip = makeHandPose('R', [-0.25, 1.075, 0.475], [1, 0, 0], [0, -1, -0.15], [-0.8, -1, -0.4], {
      root: 1,
    });
    const handlebarLeftGrip = makeHandPose('L', [0.25, 1.075, 0.475], [-1, 0, 0], [0, -1, -0.15], [0.8, -1, -0.4], {
      root: 1,
    });
    let time = 0;
    return {
      tick(sceneTime, dt: number) {
        time += Math.min(0.1, dt || 0);
        const flagRaise = smoothStepPose(time % 16, 1, 2) * (1 - smoothStepPose(time % 16, 10, 11));
        pretenderPeter.at(-9, 8, lerp(-20, -32, flagRaise)).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              leftArm: [lerp(10, 104, flagRaise), lerp(8, 52, flagRaise), 0],
              leftElbow: lerp(20, 6, flagRaise),
              head: [0, 8 * Math.sin(time), 0],
            },
            flagGrip,
          ),
        );
        setBoneToHand(guideFlag, pretenderPeter, 'R', {
          a: 150 + 14 * Math.sin(time * 2.2),
          roll: 5 * Math.sin(time * 1.7),
        });
        tourists.forEach(({ man: tourist, x, z, a: facing }, i) => {
          if (i == 3) {
            tourist.at(x, z, -60).pose({
              ...namedPoses.squat,
              rightArm: [62 + 5 * Math.sin(time * 2), 2, 0],
              rightElbow: 12,
              leftArm: [42, -4, 0],
              leftElbow: 72,
              head: [6, 0, 0],
              torso: [20 + 2 * Math.sin(time), 0, 0],
            });
          } else {
            tourist.at(x, z, facing + (1 - flagRaise) * (i - 1) * 24).pose(
              blendPoses(
                {
                  ...namedPoses.relax,
                  head: [0, 16 * Math.sin(time * 0.7 + i * 2), 0],
                },
                {
                  ...namedPoses.up,
                  ...(i == 1
                    ? {
                        rightArm: [128, 8, 0],
                        rightElbow: 40,
                      }
                    : i == 2
                      ? {
                          rightGrip: handPoses.handOnHip,
                          leftGrip: mirrorHandPose(handPoses.handOnHip),
                        }
                      : {}),
                },
                flagRaise,
              ),
            );
          }
        });
        cheeringWoman.at(5.4, -7, headingFromOffset(3.9, 2.6)).pose({
          ...namedPoses.relax,
          leftArm: [150, 38 + 4 * Math.sin(time * 1.3), 0],
          rightArm: [150, 38 + 4 * Math.sin(time * 1.3), 0],
          leftElbow: 26,
          rightElbow: 26,
          head: [-8, 0, 0],
          leftLeg: [0, 8],
          rightLeg: [0, 8],
        });
        lyingPhotographer.at(9.3, -4.4, headingFromOffset(-3.9, -2.6), 0).pose(
          poseWithHands(
            {
              ...namedPoses.prone,
              head: [-38, 0, 0],
              leftLeg: [0, 8],
              rightLeg: [0, 8],
              leftKnee: 30 + 24 * Math.sin(time * 2),
              rightKnee: 30 - 24 * Math.sin(time * 2),
            },
            proneRightGrip,
            proneLeftGrip,
          ),
        );
        const strollCycle = time % 14;
        const cycleNumber = Math.floor(time / 14);
        const isStrolling = strollCycle < 10;
        const strollAngle = (cycleNumber * 10 + Math.min(strollCycle, 10)) * 0.86;
        ([
          [backpacker, 0, 1.15],
          [actorPeter, -0.95, 1],
          [empress, -1.75, 0.8],
        ] as [PosedPerson, number, number][]).forEach(([royal, angleOffset, strideScale], i) => {
          const angle = strollAngle + angleOffset;
          const x = signX + Math.cos(angle) * 3.2;
          const z = signZ + Math.sin(angle) * 2.5;
          royal
            .at(
              x,
              z,
              isStrolling
                ? headingFromOffset(-Math.sin(angle) * 3.2, Math.cos(angle) * 2.5)
                : i
                  ? headingFromOffset(signX + Math.cos(strollAngle) * 3.2 - x, signZ + Math.sin(strollAngle) * 2.5 - z)
                  : headingFromOffset(
                      Math.cos(strollAngle - 0.95) - Math.cos(strollAngle),
                      Math.sin(strollAngle - 0.95) - Math.sin(strollAngle),
                    ),
            )
            .pose(
              isStrolling
                ? makeWalkPose(
                    (strollAngle * 2.9) / walkCycleLength,
                    strideScale * 1.25,
                    ((armSwing) =>
                      i == 2
                        ? {
                            leftArm: [6, 36, 0],
                            rightArm: [6, 36, 0],
                            leftElbow: 26,
                            rightElbow: 26,
                            torso: [14, 0, 0],
                          }
                        : {
                            leftArm: [8 - 48 * armSwing, 8, 0],
                            leftElbow: 84,
                            rightArm: i ? [92 + 8 * armSwing, -4, 0] : [8 + 48 * armSwing, 8, 0],
                            rightElbow: i ? 8 : 84,
                            torso: [12, i ? 14 : 9 * armSwing, 0],
                          })(Math.sin(((strollAngle * 2.9) / walkCycleLength) * TWO_PI_WINTER)),
                  )
                : {
                    ...stoopPose,
                    torso: [44 + 5 * Math.sin(time * 7 + i), 0, 0],
                  },
            );
        });
        const scooterAngle = time * 0.42;
        const scooterX = -1.5 + Math.cos(scooterAngle) * 7.2;
        const scooterZ = 14.6 + Math.sin(scooterAngle) * 2.9;
        const scooterHeading = headingFromOffset(-Math.sin(scooterAngle) * 7.2, Math.cos(scooterAngle) * 2.9);
        const kickPhase = Math.max(0, Math.sin(time * 4.2));
        scooter.set({
          x: scooterX,
          z: scooterZ,
          a: scooterHeading,
        });
        scooterGirl.at(scooterX, scooterZ, scooterHeading, 0.12).pose(
          poseWithHands(
            {
              free: 1,
              torso: [14, 0, 0],
              head: [-6, 0, 0],
              leftLeg: [4, 1],
              leftKnee: 8,
              rightLeg: [lerp(26, -44, kickPhase), 4],
              rightKnee: 12,
            },
            handlebarRightGrip,
            handlebarLeftGrip,
          ),
        );
        for (const pigeon of pigeons) {
          if (pigeon.flightProgress < 0 && vectorLength(pigeon.x - scooterX, pigeon.z - scooterZ) < 2.3) {
            pigeon.flightProgress = 0;
          }
          if (pigeon.flightProgress >= 0 && (pigeon.flightProgress += dt / 2.6) >= 1) {
            pigeon.flightProgress = -1;
          }
          const flight = pigeon.flightProgress < 0 ? 0 : pigeon.flightProgress;
          const lift = Math.sin(flight * Math.PI);
          const peck = pigeon.flightProgress < 0 ? Math.max(0, Math.sin(time * 3 + pigeon.a)) : 0;
          pigeon.b.set({
            x: pigeon.x + Math.cos(pigeon.a) * lift * 1.6,
            y: lift * 2.1,
            z: pigeon.z + Math.sin(pigeon.a) * lift * 1.2,
            a: pigeon.a + flight * 360,
            pitch: peck > 0.6 ? 34 : 0,
            scale: pigeon.flightProgress < 0 ? 1.15 : [1.4 + 0.9 * Math.sin(time * 34 + pigeon.a), 1.15, 1.15],
          });
        }
      },
    };
  },
};

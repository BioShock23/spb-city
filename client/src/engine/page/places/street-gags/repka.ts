import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  STEEL_GREY,
  addPropSet,
  addPuddle,
  addSceneProp,
  addStretchRod,
  cityScenesState,
  hashNoise,
  rightGripAt,
} from '../city-scenes/kit.ts';
import { pointOnBone } from '../city-scenes.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { BeastPlace } from '../scene-props.ts';

export const repkaScene: Scene = {
  id: 'repka',
  title: 'Робота тянут, как репку',
  words: ['робот', 'доставщик', 'репка', 'лужа', 'петроградская', 'площадь льва толстого', 'мышка'],
  x: -204.5,
  y: 2956.5,
  yaw: 196,
  cameraView: [0.3, 10, 0.3, -1, 3],
  clear: 8,
  near: 45,
  size: 34,
  note: 'Площадь Льва Толстого. Доставка за 15 минут, лужа — за два часа. Тянут всем миром.',
  build(stage) {
    const robotWhite = linearColor('#f4f6f8', 0.1);
    const robotOrange = linearColor('#f2701a');
    const bodyBone = stage.bone();
    const lidBone = stage.bone();
    const wheels: [number, number, Bone][] = [];
    stage.mesh(
      {
        bone: bodyBone,
      },
      (body) => {
        body.loft(
          [
            [0, 0.52, 0.72],
            [0.1, 0.6, 0.82],
            [0.5, 0.62, 0.84],
            [0.62, 0.58, 0.8],
          ].map(([sectionY, halfWidth, halfLength]) =>
            [
              [-halfLength, sectionY, halfWidth],
              [-halfLength * 0.9, sectionY, halfWidth * 1.06],
              [halfLength * 0.9, sectionY, halfWidth * 1.06],
              [halfLength, sectionY, halfWidth],
              [halfLength, sectionY, -halfWidth],
              [halfLength * 0.9, sectionY, -halfWidth * 1.06],
              [-halfLength * 0.9, sectionY, -halfWidth * 1.06],
              [-halfLength, sectionY, -halfWidth],
            ].reverse(),
          ),
          robotWhite,
          1,
        );
        body.box(-0, 0.16, 0.635, 1.3, 0.13, 0.02, robotOrange);
        body.box(-0, 0.16, -0.635, 1.3, 0.13, 0.02, robotOrange);
        body.box(-0.845, 0.22, 0, 0.03, 0.3, 0.86, IRON_BLACK);
        addTubePath(
          body,
          [
            [0.7, 0.62, -0.45],
            [0.76, 1.9, -0.5],
          ],
          0.018,
          IRON_BLACK,
          5,
        );
        body.box(0.62, 1.7, -0.5, 0.28, 0.2, 0.012, robotOrange);
        addSphereShape(body, 0.76, 1.92, -0.5, 0.04, [1, 0.3, 0.1, 0.95], 6);
      },
    );
    stage.mesh(
      {
        bone: lidBone,
      },
      (lid) => lid.box(0, 0, 0, 1.5, 0.07, 1.12, linearColor('#dfe4e8', 0.1)),
    );
    for (const axleX of [-0.52, 0, 0.52]) {
      for (const sideZ of [-0.62, 0.62]) {
        wheels.push([
          axleX,
          sideZ,
          addSceneProp(stage, (wheel) => {
            const tyreRings = [-0.07, 0.07].map((ringZ) => {
              const ring = [];
              for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * 2 * Math.PI;
                ring.push([Math.cos(angle) * 0.23, Math.sin(angle) * 0.23, ringZ]);
              }
              return ring;
            });
            wheel.loft(tyreRings, IRON_BLACK, 1);
            for (const faceZ of [-0.075, 0.075]) {
              for (let spokeIndex = 0; spokeIndex < 3; spokeIndex++) {
                const spokeAngle = (spokeIndex * Math.PI) / 3;
                addTubePath(
                  wheel,
                  [
                    [Math.cos(spokeAngle) * 0.18, Math.sin(spokeAngle) * 0.18, faceZ],
                    [-Math.cos(spokeAngle) * 0.18, -Math.sin(spokeAngle) * 0.18, faceZ],
                  ],
                  0.022,
                  STEEL_GREY,
                  4,
                );
              }
            }
          }),
        ]);
      }
    }
    const faceBones = [0, 1].map((faceVariant) => {
      const faceBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: faceBone,
        },
        (face) => {
          face.box(0, -0.15, 0, 0.74, 0.32, 0.02, IRON_BLACK);
          for (const eyeSide of [-1, 1]) {
            if (faceVariant) {
              addTubePath(
                face,
                [
                  [eyeSide * 0.19 - 0.08, -0.02, 0.02],
                  [eyeSide * 0.19, 0.07, 0.02],
                  [eyeSide * 0.19 + 0.08, -0.02, 0.02],
                ],
                0.024,
                [0.3, 1, 0.75, 0.95],
                5,
              );
            } else {
              addSphereShape(face, eyeSide * 0.19, 0.02, 0.015, 0.07, [0.3, 0.85, 1, 0.95], 9, 1, 0.3);
              addTubePath(
                face,
                [
                  [eyeSide * 0.19 - 0.09, 0.09 + (eyeSide < 0 ? 0 : 0.05), 0.02],
                  [eyeSide * 0.19 + 0.09, 0.09 + (eyeSide < 0 ? 0.05 : 0), 0.02],
                ],
                0.014,
                [0.3, 0.85, 1, 0.95],
                4,
              );
            }
          }
        },
      );
      return faceBone;
    });
    const startX = 3.1;
    stage.mesh(
      {
        x: startX,
        z: 0,
      },
      (puddle) => addPuddle(puddle, 2.1, 1.45, linearColor('#456c80', 0.1)),
    );
    const ripples = addPropSet(stage, 3, (ripple) =>
      ripple.loft(
        [ellipseRing(0, 0.02, 0, 0.93, 0.93, 22), ellipseRing(0, 0.032, 0, 1, 1, 22), ellipseRing(0, 0.02, 0, 1.06, 1.06, 22)],
        linearColor('#cfe6ee', 0.1),
      ),
    );
    const waterDrops = addPropSet(stage, 46, (drop) => addSphereShape(drop, 0, 0, 0, 0.06, linearColor('#a8d0e0', 0.1), 5));
    const towRope = addStretchRod(stage, linearColor('#c8302a'), 0.02);
    const pullers = [
      stage.man({
        x: 0,
        z: 0,
        rightHandPose: 1,
        leftHandPose: 1,
        top: '#1fa85a',
        pants: '#22262c',
        hat: 'cap',
        hatc: '#1fa85a',
        height: 1.8,
        solid: false,
      }),
      stage.man({
        x: 0,
        z: 0,
        isFemale: 1,
        top: '#8a4a9a',
        coat: 1,
        skirt: 1,
        hat: 'hood',
        hatc: '#e0503a',
        fat: 0.6,
        height: 1.58,
        solid: false,
      }),
      stage.man({
        x: 0,
        z: 0,
        isFemale: 1,
        long: 1,
        top: '#f2c21a',
        pants: '#2a4a8a',
        hair: '#c8602a',
        height: 1.3,
        solid: false,
      }),
    ];
    stage.mesh(
      {
        man: pullers[0],
        hold: 'back',
      },
      (courierBag) => courierBag.box(0, -0.32, -0.1, 0.5, 0.56, 0.36, linearColor('#1fa85a')),
    );
    const dog = createCat(
      stage,
      {
        x: 0,
        z: 0,
        scale: 1.5,
        stand: 1,
      } as BeastPlace,
      '#8a5a34',
      {
        stand: 1,
      },
    );
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 0,
        scale: 1.05,
        stand: 1,
      } as BeastPlace,
      '#e08a3a',
      {
        stand: 1,
      },
    );
    const mouse = addSceneProp(stage, (mouseBody) => {
      mouseBody.loft(
        [
          [-0.1, 0.045],
          [0, 0.075],
          [0.1, 0.05],
          [0.18, 0.012],
        ].map(([ringZ, radius]) => {
          const ring = [];
          for (let i = 0; i < 7; i++) {
            const angle = (i / 7) * 2 * Math.PI;
            ring.push([Math.cos(angle) * radius, 0.08 + Math.sin(angle) * radius, ringZ]);
          }
          return ring;
        }),
        linearColor('#9aa0a6'),
        1,
      );
      for (const earSide of [-1, 1]) {
        addSphereShape(mouseBody, earSide * 0.055, 0.16, 0.07, 0.045, linearColor('#e0a8a8'), 7);
      }
      addTubePath(
        mouseBody,
        [
          [0, 0.07, -0.1],
          [0, 0.05, -0.24],
          [0.05, 0.09, -0.36],
        ],
        0.012,
        linearColor('#e0a8a8'),
        4,
      );
    });
    const sparks = addPropSet(stage, 12, (spark) => {
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI) / 3;
        addTubePath(
          spark,
          [
            [Math.cos(angle) * 0.15, Math.sin(angle) * 0.15, 0],
            [-Math.cos(angle) * 0.15, -Math.sin(angle) * 0.15, 0],
          ],
          0.016,
          [1, 0.85, 0.2, 0.95],
          4,
        );
      }
    });
    const parcel = addSceneProp(stage, (parcelBox) => {
      parcelBox.box(0, 0, 0, 0.6, 0.09, 0.6, linearColor('#d8b07a'));
      parcelBox.box(0, 0.091, 0, 0.3, 0.004, 0.3, linearColor('#c8302a'));
    });
    const helpBubble = createThoughtSign(
      stage,
      `\u041F\u043E\u043C\u043E\u0433\u0438\u0442\u0435.
\u042F \u043D\u0430\u043C\u043E\u043A\u0430\u044E`,
      2.3,
    );
    const heaveBubble = createThoughtSign(stage, 'Тянем-потянем!', 2.6);
    const callMouseBubble = createThoughtSign(stage, 'Мышку зовите!', 2.4);
    const squeakBubble = createThoughtSign(stage, 'Пи', 1);
    const deliveredBubble = createThoughtSign(
      stage,
      `\u0414\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E!
\u041E\u0446\u0435\u043D\u0438\u0442\u0435 \u0441\u0435\u0440\u0432\u0438\u0441`,
      2.8,
    );
    const rerouteBubble = createThoughtSign(stage, 'Маршрут перестроен', 3.2);
    const popTime = 14.6;
    const joinTimes = [3.3, 4.9, 6.6, 8.3, 9.8, 12.2];
    return {
      tick(clock: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        clock = loopTime(clock, 21.8);
        const time = Math.max(0, clock);
        const storyTime = time < 9.4 ? 1.7 + time * 1.3723 : time + 5.2;
        const isHauling = storyTime > 3.3 && storyTime < popTime;
        const heave = isHauling ? Math.max(0, Math.sin((storyTime - 3.3) * 3.6)) : 0;
        const sincePop = storyTime - popTime;
        let robotX = startX;
        let robotY = -0.02;
        let robotZ = 0;
        let tilt = 0;
        let wheelSpin = 0;
        let hasLanded = 0;
        if (sincePop < 0) {
          robotX = startX - 0.16 * heave + 0.015 * Math.sin(storyTime * 40);
          tilt = -5 + 5 * heave * 1.4 + 1.2 * Math.sin(storyTime * 37);
          wheelSpin = storyTime * 900;
        } else if (sincePop < 1.5) {
          const t = sincePop / 1.5;
          robotX = lerp(startX, -6.2, t);
          robotY = 4 * 3.6 * t * (1 - t);
          tilt = 360 * t;
          wheelSpin = storyTime * 600;
        } else if (storyTime < 21) {
          const sinceLanding = sincePop - 1.5;
          robotX = -6.2 - 0.5 * (1 - Math.exp(-sinceLanding * 3));
          robotY = sinceLanding < 0.5 ? 0.5 * Math.sin((sinceLanding / 0.5) * Math.PI) : 0;
          hasLanded = 1;
        } else {
          const driveTime = storyTime - 21;
          robotX = -6.7 + (driveTime < 3.4 ? 1 * driveTime * driveTime * 0.85 : 0);
          if (driveTime >= 3.4) {
            robotX = startX;
          }
          robotX = Math.min(startX, robotX);
          robotZ = 1.5 * Math.sin(clampUnit((robotX + 6.7) / 9.8) * Math.PI);
          wheelSpin = -robotX / 0.23 / DEGREE;
          tilt = robotX >= startX ? -5 : 0;
        }
        const cosTilt = Math.cos(tilt * DEGREE);
        const sinTilt = Math.sin(tilt * DEGREE);
        const toRobotPoint = (localX: number, localY: number) => [
          robotX + localX * cosTilt - (localY - 0.35) * sinTilt,
          robotY + 0.35 + localX * sinTilt + (localY - 0.35) * cosTilt,
        ];
        const bodyPos = toRobotPoint(0, 0.24);
        bodyBone.set({
          x: bodyPos[0],
          y: bodyPos[1],
          z: robotZ,
          roll: tilt,
        });
        const lidOpen = smoothStepPose(storyTime, 17.2, 17.8) * (1 - smoothStepPose(storyTime, 20, 20.6));
        const lidPos = toRobotPoint(-0.75 * lidOpen * 0.6, 0.9 + 0.36 * lidOpen);
        lidBone.set({
          x: lidPos[0],
          y: lidPos[1],
          z: robotZ,
          roll: tilt + 62 * lidOpen,
        });
        wheels.forEach(([axleX, sideZ, wheel]) => {
          const wheelPos = toRobotPoint(axleX, 0.23);
          wheel.set({
            x: wheelPos[0],
            y: wheelPos[1],
            z: robotZ + sideZ,
            roll: wheelSpin,
          });
        });
        const facePos = toRobotPoint(-0, 0.66);
        faceBones[0].set(
          sincePop < 0 || storyTime > 25
            ? {
                x: facePos[0],
                y: facePos[1],
                z: robotZ + 0.67,
                roll: tilt,
              }
            : HIDDEN_PLACE,
        );
        faceBones[1].set(
          sincePop >= 0 && storyTime <= 25
            ? {
                x: facePos[0],
                y: facePos[1],
                z: robotZ + 0.67,
                roll: tilt,
              }
            : HIDDEN_PLACE,
        );
        const pullerSpots = [1.45, 0.84, 0.26, -0.8, -1.8, -2.6];
        const getFall = (pullerIndex: number) =>
          smoothStepPose(sincePop, 0.04 + pullerIndex * 0.05, 0.34 + pullerIndex * 0.05) *
          (1 - smoothStepPose(storyTime, 19 + pullerIndex * 0.12, 20 + pullerIndex * 0.12));
        const walkAway = smoothStepPose(storyTime, 21.5, 25);
        pullers.forEach((puller, i) => {
          const arrival = smoothStepPose(storyTime, joinTimes[i] - 1.6, joinTimes[i]);
          const pullerX = pullerSpots[i] - 0.22 * heave;
          const isStillComing = storyTime < joinTimes[i];
          const fall = getFall(i);
          if (isStillComing) {
            puller.at(
              lerp(-11, pullerSpots[i], arrival),
              lerp(1.9, 0, smoothStepPose(arrival, 0.6, 1)),
              arrival > 0.55 && arrival < 1 ? 70 : 90,
            );
            puller.y = 0;
            puller.pose(storyTime > joinTimes[i] - 1.6 ? makeWalkPose(arrival * 6.4, 1.3) : namedPoses.stand);
            return;
          }
          if (walkAway > 0) {
            puller.at(pullerSpots[i] - walkAway * 12, 0.5 * i * 0 + 0, -90);
            puller.y = 0;
            puller.pose(makeWalkPose(walkAway * 7.4, 1.05, i ? undefined : composePose('relax', handPoses.waveHand)));
            return;
          }
          puller.at(pullerX - 0.35 * fall, 0, 90);
          puller.y = 0;
          const grips = i
            ? ((aheadPuller) => {
                const gripWaist = (side: number) =>
                  handPoses.to(
                    puller,
                    pointOnBone(aheadPuller, 1, side * 0.165, 1.04, -0.03),
                    [-side * 0.15, -0.1, 1],
                    [-side, 0, 0.1],
                    [side * 0.7, -1, -0.2],
                  );
                return {
                  leftGrip: gripWaist(1),
                  rightGrip: gripWaist(-1),
                };
              })(pullers[i - 1])
            : {
                rightGrip: rightGripAt(-0.03, 1.12, 0.42),
                leftGrip: handPoses.toLeftHand(rightGripAt(-0.03, 1.12, 0.3)),
              };
          puller.pose(
            fall > 0.01
              ? blendPoses(
                  {
                    ...namedPoses.relax,
                    tilt: -30,
                    ...grips,
                    leftLeg: [30, 6],
                    rightLeg: [14, 6],
                  },
                  {
                    ...namedPoses.stand,
                    tilt: -86,
                    dy: 0.12,
                    free: 1,
                    leftArm: [150, 40, 0],
                    rightArm: [150, 40, 0],
                    leftLeg: [60 + 14 * Math.sin(storyTime * 9 + i), 12],
                    rightLeg: [60 - 14 * Math.sin(storyTime * 9 + i), 12],
                    leftKnee: 30,
                    rightKnee: 30,
                  },
                  fall,
                )
              : {
                  ...namedPoses.relax,
                  tilt: -12 - 16 * heave,
                  ...grips,
                  leftLeg: [36, 6],
                  rightLeg: [14, 6],
                  leftKnee: 18,
                  rightKnee: 10,
                  head: [-6, 0, 0],
                },
          );
        });
        {
          const leadHand = pullers[0].hand('L');
          const ropeAnchor = toRobotPoint(-0.86, 0.5);
          towRope.set(sincePop < 0 && storyTime > joinTimes[0] ? [ropeAnchor[0], ropeAnchor[1], robotZ] : null, [
            leadHand.x,
            leadHand.y,
            leadHand.z,
          ]);
        }
        ([
          [dog, 3, 0.42],
          [cat, 4, 0.3],
        ] as [typeof dog, number, number][]).forEach(([animal, slot, unusedSize]) => {
          const arrival = smoothStepPose(storyTime, joinTimes[slot] - 1.5, joinTimes[slot]);
          const fall = getFall(slot);
          const isOnStage = storyTime > joinTimes[slot] - 1.6;
          animal.set(
            isOnStage
              ? walkAway > 0
                ? {
                    x: pullerSpots[slot] - walkAway * 12,
                    y: 0.05 * Math.abs(Math.sin(storyTime * 14)),
                    z: 0.2,
                    a: 90,
                  }
                : storyTime < joinTimes[slot]
                  ? {
                      x: lerp(-11, pullerSpots[slot], arrival),
                      y: 0.09 * Math.abs(Math.sin(storyTime * 13)),
                      z: 0.1,
                      a: -90,
                    }
                  : {
                      x: pullerSpots[slot] - 0.3 * heave - 0.4 * fall,
                      y: 0.5 * fall * 0 + 0.3 * Math.sin(fall * Math.PI),
                      z: 0.06,
                      a: -90,
                      pitch: 14 * heave - (fall > 0.02 ? 170 * fall : 0),
                    }
              : {
                  x: -60,
                },
            0,
            20 * Math.sin(storyTime * 4),
            0,
          );
        });
        {
          const arrival = smoothStepPose(storyTime, joinTimes[5] - 1.7, joinTimes[5]);
          const fall = getFall(5);
          mouse.set(
            storyTime < joinTimes[5] - 1.7
              ? HIDDEN_PLACE
              : walkAway > 0
                ? {
                    x: pullerSpots[5] - walkAway * 12,
                    z: 0.3,
                    a: 90,
                    scale: 1.7,
                  }
                : {
                    x: lerp(-9, pullerSpots[5], arrival) - 0.3 * heave * (arrival == 1 ? 1 : 0) - 0.9 * fall,
                    y: 1.1 * Math.sin(fall * Math.PI) + 0.04 * Math.abs(Math.sin(storyTime * 20)) * (arrival < 1 ? 1 : 0),
                    z: 0.1,
                    a: -90,
                    pitch: 360 * fall,
                    scale: 1.7,
                  },
          );
        }
        ripples.forEach((ripple, i) => {
          const ripplePhase = fract(storyTime * 0.9 + i / 3);
          const isInPuddle = robotX > 1.6 && robotY < 0.2;
          ripple.set(
            isInPuddle
              ? {
                  x: robotX,
                  z: robotZ,
                  scale: [0.7 + ripplePhase * 1.3, 1, 0.6 + ripplePhase * 0.8],
                }
              : HIDDEN_PLACE,
          );
        });
        waterDrops.forEach((drop, i) => {
          if ((sincePop >= 0 && sincePop < 1.9) || (storyTime > 24.35 && storyTime < 26)) {
            const age = (sincePop < 2 ? sincePop : storyTime - 24.35) - hashNoise(i, 5) * (sincePop < 2 ? 0.5 : 0.12);
            const launchSpeed = 3 + hashNoise(i) * 4.4;
            const direction = sincePop < 2 ? 2.4 + hashNoise(i, 2) * 1.5 : hashNoise(i, 2) * 6.28;
            const height = launchSpeed * age - 4.9 * age * age;
            drop.set(
              age > 0 && height > 0
                ? {
                    x: startX + Math.cos(direction) * age * (sincePop < 2 ? 5 : 2.2) * hashNoise(i, 3),
                    y: height + 0.05,
                    z: Math.sin(direction) * age * 2,
                    scale: 1.7,
                  }
                : HIDDEN_PLACE,
            );
            return;
          }
          if (sincePop < 0 || storyTime >= 26) {
            const cycle = fract(storyTime * 1.7 + hashNoise(i));
            const upSpeed = 2.2 + hashNoise(i, 2) * 2;
            const height = 0.2 + upSpeed * cycle * 0.62 - 4.9 * cycle * cycle * 0.384;
            drop.set(
              i < 24 && height > 0 && storyTime > 0.2
                ? {
                    x: robotX + 0.6 + cycle * (1.2 + hashNoise(i, 3) * 1.5),
                    y: height,
                    z: (i % 2 ? 0.6 : -0.6) + (hashNoise(i, 4) - 0.5) * 0.5,
                    scale: 1.1,
                  }
                : HIDDEN_PLACE,
            );
            return;
          }
          drop.set(HIDDEN_PLACE);
        });
        sparks.forEach((spark, i) => {
          const age = (sincePop - 1.5) * 1.2 - i * 0.02;
          const angle = (i / 12) * 2 * Math.PI;
          spark.set(
            age > 0 && age < 1
              ? {
                  x: -6.7 + Math.cos(angle) * (0.6 + age * 1.6),
                  y: 0.9 + Math.sin(angle) * (0.6 + age * 1.3),
                  z: 0.8,
                  scale: 1.6 * (1 - age),
                  roll: age * 200,
                }
              : HIDDEN_PLACE,
          );
        });
        parcel.set(
          lidOpen > 0.3
            ? {
                x: robotX,
                y: robotY + 0.86 + 0.5 * lidOpen,
                z: robotZ + 0.05,
                pitch: 10,
                scale: 1.2,
              }
            : HIDDEN_PLACE,
        );
        helpBubble.show(startX + 0.1, 1.35, 0.8, 1.5 * Math.max(rampUpDown(storyTime, 0.4, 0.7, 3.9, 4.2)));
        heaveBubble.show(0.6, 2.35, 0.4, 1.7 * rampUpDown(storyTime, 6.4, 6.7, 9.4, 9.7));
        callMouseBubble.show(-0.3, 2.1, 0.4, 1.7 * rampUpDown(storyTime, 10, 10.3, 12.2, 12.5));
        squeakBubble.show(-2.95, 0.55, 0.4, 1.8 * rampUpDown(storyTime, 13, 13.2, popTime - 0.2, popTime));
        deliveredBubble.show(-5.1, 2.05, 0.5, 1.45 * rampUpDown(storyTime, 17.4, 17.7, 20.4, 20.7));
        rerouteBubble.show(robotX, 1.6, robotZ + 0.5, 1.5 * rampUpDown(storyTime, 21.4, 21.7, 24.8, 25.1));
      },
    };
  },
};

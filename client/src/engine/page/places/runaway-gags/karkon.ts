import { buildSpokedWheel, makeTwoHandGrip, runawayNoise, runawayPhase } from './kit.ts';
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
} from '../scene-kit.ts';
import { createHorse } from '../scene-props.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Vec2, Vec3 } from '../../../shared/math/vec3.ts';

export const karkonScene: Scene = {
  id: 'karkon',
  title: 'Лошадь едет в карете, кучер везёт',
  words: ['карета', 'лошадь', 'конюшенная площадь', 'кучер', 'выходной', 'покататься'],
  x: 577,
  y: 234,
  yaw: 186,
  cameraView: [0.4, 11.5, 0.1, -1, 1],
  clear: 10,
  size: 40,
  near: 75,
  r: 45,
  len: 28,
  note: 'Конюшенная площадь. Конюшни были для лошадей, и одна из них это помнит.',
  build(stage) {
    const carriageBone = stage.bone();
    const wheels = [
      [-0.82, 1, 0.42],
      [0.82, 1, 0.42],
      [-0.86, -0.95, 0.6],
      [0.86, -0.95, 0.6],
    ].map(([x, z, radius]) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (wheel) => buildSpokedWheel(wheel, radius, linearColor('#d8b050', 0.1), 10, 0.045),
      );
      return {
        b: bone,
        x,
        z,
        r: radius,
      };
    });
    const cream = linearColor('#f4f0e6', 0.1);
    const gold = linearColor('#d8b050', 0.1);
    stage.mesh(
      {
        bone: carriageBone,
      },
      (carriage) => {
        const getSection = (z: number, bottomY: number, topY: number, halfWidth: number) => [
          [-halfWidth, topY, z],
          [-halfWidth * 0.92, (bottomY + topY) / 2, z],
          [-halfWidth * 0.7, bottomY, z],
          [halfWidth * 0.7, bottomY, z],
          [halfWidth * 0.92, (bottomY + topY) / 2, z],
          [halfWidth, topY, z],
        ];
        carriage.loft(
          [
            getSection(-1.35, 0.95, 1.75, 0.62),
            getSection(-1.1, 0.62, 1.55, 0.7),
            getSection(-0.4, 0.55, 1.2, 0.72),
            getSection(0.5, 0.55, 1.15, 0.72),
            getSection(1, 0.62, 1.35, 0.68),
          ],
          cream,
          1,
        );
        for (const side of [-1, 1]) {
          addTubePath(
            carriage,
            [
              [side * 0.64, 1.78, -1.35],
              [side * 0.73, 1.57, -1.1],
              [side * 0.75, 1.22, -0.4],
              [side * 0.75, 1.17, 0.5],
              [side * 0.7, 1.38, 1],
            ],
            0.04,
            gold,
            6,
          );
          addTubePath(
            carriage,
            [
              [side * 0.42, 0.7, 1],
              [side * 0.42, 0.78, 2.2],
              [side * 0.42, 1.02, 3.35],
            ],
            0.04,
            linearColor('#6a3a1c'),
            6,
          );
        }
        carriage.box(0, 1, 3.35, 1.9, 0.07, 0.07, linearColor('#6a3a1c'));
        carriage.box(0, 0.72, -1, 1.2, 0.4, 0.5, linearColor('#b0202e'));
        carriage.box(0, 0.4, 0, 0.12, 0.14, 2.4, linearColor('#6a3a1c'));
        for (const axleZ of [1, -0.95]) {
          carriage.box(0, axleZ > 0 ? 0.4 : 0.56, axleZ, 1.6, 0.07, 0.07, linearColor('#6a3a1c'));
        }
      },
    );
    for (const side of [-1, 1]) {
      addSignPanel(
        stage,
        {
          bone: carriageBone,
          x: side * 0.8,
          y: 0.68,
          z: 0,
          a: -side * 90,
        },
        1.25,
        0.42,
        'КРУГ — 2000 ₽',
        {
          background: '#b0202e',
          textColor: '#ffffff',
          edge: '#d8b050',
        },
      );
    }
    const horse = createHorse(
      stage,
      {
        x: 0,
        z: 0,
      },
      '#8a5a38',
      '#1c1512',
    );
    stage.mesh(
      {
        bone: horse.neckBone,
        y: 0.76,
        z: 0.3,
        pitch: -8,
      },
      (topHat) => {
        topHat.cylinder(
          0,
          0,
          0,
          [
            [0.24, 0],
            [0.24, 0.03],
            [0.14, 0.04],
            [0.155, 0.36],
            [0, 0.37],
          ],
          linearColor('#17181a', 0.1),
          16,
        );
        topHat.cylinder(
          0,
          0.05,
          0,
          [
            [0.146, 0],
            [0.149, 0.07],
          ],
          linearColor('#b0202e'),
          16,
        );
      },
    );
    stage.mesh(
      {
        bone: horse.neckBone,
        y: 0.05,
        z: 0.1,
      },
      (redRosettes) => {
        for (const side of [-1, 1]) {
          addSphereShape(redRosettes, side * 0.13, 0, 0.12, 0.12, linearColor('#e0202a'), 7, 0.7, 1.2, 0.5);
        }
        addSphereShape(redRosettes, 0, 0, 0.17, 0.06, linearColor('#e0202a'), 6);
      },
    );
    const whipBone = stage.bone();
    stage.mesh(
      {
        bone: whipBone,
      },
      (whip) => {
        addTubePath(
          whip,
          [
            [0, 0, 0],
            [0, 0.9, 0.3],
            [0, 1.5, 0.8],
          ],
          [0.03, 0.02, 0.012],
          linearColor('#3a2416'),
          6,
        );
        addTubePath(
          whip,
          [
            [0, 1.5, 0.8],
            [0, 1.45, 1.5],
            [0, 0.95, 2.1],
            [0, 0.8, 2.5],
          ],
          0.014,
          linearColor('#17181a'),
          5,
        );
      },
    );
    const walkers = [
      stage.man({
        x: 0,
        z: 3,
        top: '#1f3f7a',
        coat: 1,
        pants: '#f0ece0',
        shoes: '#17181a',
        hat: 'top',
        hatc: '#17181a',
        beard: 1,
        rightHandPose: 1,
        leftHandPose: 1,
        height: 1.8,
      }),
      stage.man({
        x: 0,
        z: 3,
        top: '#e8502a',
        pants: '#d8c8a0',
        hat: 'cap',
        hatc: '#ffffff',
        rightHandPose: 1,
        leftHandPose: 1,
        fat: 0.6,
      }),
      stage.man({
        x: 0,
        z: -3,
        isFemale: 1,
        top: '#2fae6e',
        coat: 1,
        long: 1,
        hair: '#c8a050',
        height: 1.7,
      }),
    ];
    const shaftGrip = makeTwoHandGrip(0.22, 1.06, 0.4);
    const pushPose = {
      root: 1,
      handPoint: [-0.22, 1.27, 0.74],
      fingerDirection: [0.05, 1, 0.15],
      palmNormal: [0.05, -0.1, 1],
      elbowDirection: [-0.7, -1, -0.2],
    };
    const walkerSpots: Vec2[] = [
      [-0.5, 2.95],
      [0.5, 2.95],
      [0, -2.1],
    ];
    const giddyupBubble = createThoughtSign(stage, 'Н-но, залётные!', 2.6);
    const youAreHorseBubble = createThoughtSign(stage, 'Ты же конь!', 2);
    const dayOffBubble = createThoughtSign(
      stage,
      `\u0423 \u043C\u0435\u043D\u044F
\u0432\u044B\u0445\u043E\u0434\u043D\u043E\u0439`,
      2,
    );
    const fasterBubble = createThoughtSign(stage, 'БЫСТРЕЕ!', 2.1);
    const dustPuffs: Bone[] = [];
    for (let i = 0; i < 14; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.16, linearColor('#cfc6b4'), 6),
      );
      dustPuffs.push(bone);
    }
    return {
      tick(clock: number) {
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const firstLap = runawayPhase(time, 0, 10.6);
        const secondLap = runawayPhase(time, 15.6, 24.6);
        const firstEased = firstLap - (Math.sin(firstLap * 2 * Math.PI) / (2 * Math.PI)) * 0.55;
        const secondEased = secondLap - (Math.sin(secondLap * 2 * Math.PI) / (2 * Math.PI)) * 0.8;
        const trackAngle = (-112 + 190 * firstEased + 170 * secondEased) * DEGREE;
        const yawRad = -trackAngle;
        const centerX = 4.9 * Math.cos(trackAngle);
        const centerZ = 4.9 * Math.sin(trackAngle);
        const distance = 4.9 * trackAngle;
        const isRolling = (firstLap > 0 && firstLap < 1) || (secondLap > 0 && secondLap < 1);
        const pace = firstLap < 1 ? 1 : 1.5;
        const shake = isRolling ? 1.6 * Math.sin(time * 7 * pace) : 0.4 * Math.sin(time * 2);
        const toWorld = (localX: number, localZ: number): Vec2 => [
          centerX + localX * Math.cos(yawRad) + localZ * Math.sin(yawRad),
          centerZ + localZ * Math.cos(yawRad) - localX * Math.sin(yawRad),
        ];
        const headingDeg = yawRad / DEGREE;
        carriageBone.set({
          x: centerX,
          z: centerZ,
          y: isRolling ? 0.012 * Math.sin(time * 15) : 0,
          a: -headingDeg,
          pitch: shake * 0.5,
        });
        for (const wheel of wheels) {
          const [x, z] = toWorld(wheel.x, wheel.z);
          wheel.b.set({
            x,
            z,
            y: wheel.r + 0.045,
            a: -headingDeg,
            pitch: distance / wheel.r / DEGREE,
          });
        }
        const whipCrack = rampUpDown(time, 15, 15.3, 15.45, 15.9);
        const [horseX, horseZ] = toWorld(0, -0.35);
        const horseRear = 58 + 3 * Math.sin(time * 3) - 6 * whipCrack;
        horse.set(
          {
            x: horseX,
            z: horseZ,
            y: 0.42,
            a: headingDeg,
            scale: 0.82,
          },
          34 + 8 * Math.sin(time * (isRolling ? 5 : 2)) + (time > 12.4 && time < 14.8 ? 10 * Math.sin(time * 6) : 0),
          null,
          horseRear,
        );
        [0, 1, 2, 3].forEach((leg) => {
          const legSide = leg % 2 ? -0.16 : 0.16;
          if (leg < 2) {
            const [hipX, hipZ] = toWorld(legSide, -0.8419999999999999 + 0.82 * (0.98 * Math.cos(horseRear * DEGREE) * 0.95));
            horse.legBones[leg].set({
              x: hipX,
              z: hipZ,
              y: 0.42 + 0.82 * (1 + 1.05 * Math.sin(horseRear * DEGREE)),
              a: -headingDeg,
              scale: 0.82,
              pitch: leg ? -52 - 10 * Math.sin(time * 4) : -70 - 60 * whipCrack + 14 * Math.sin(time * 5),
            });
          } else {
            const [x, z] = toWorld(legSide * 1.1, -0.72);
            horse.legBones[leg].set({
              x,
              z,
              y: 1.22,
              a: -headingDeg,
              scale: 0.82,
              pitch: -74 + 4 * Math.sin(time * 6 + leg),
            });
          }
        });
        const [whipX, whipZ] = toWorld(0.3, 0.62);
        whipBone.set({
          x: whipX,
          z: whipZ,
          y: 1.62 + 0.3 * whipCrack,
          a: -headingDeg,
          pitch: -34 + 88 * whipCrack + 6 * Math.sin(time * 4),
        });
        walkers.forEach((walker, i) => {
          const [x, z] = toWorld(...walkerSpots[i]);
          const stopped = rampUpDown(time, 10.8, 11.4, 14.9, 15.3);
          const scolding = i == 0 ? rampUpDown(time, 11.6, 12, 12.9, 13.3) : 0;
          walker.at(x, z, headingDeg + (stopped > 0.5 && i == 0 ? 180 * rampUpDown(time, 11.5, 11.9, 14.4, 14.9) : 0)).pose(
            blendPoses(
              {
                ...(isRolling ? makeWalkPose(distance / walkCycleLength / 0.95 + i * 0.3, 1.05) : namedPoses.relax),
                torso: [i == 2 ? 34 : 26, 0, 3 * Math.sin(time * 9 + i)],
                head: [-14, 0, 0],
                rightGrip: i == 2 ? pushPose : shaftGrip(1),
                leftGrip: i == 2 ? mirrorHandPose(pushPose) : shaftGrip(-1),
              },
              blendPoses(
                {
                  ...namedPoses.stars2,
                  dy: 0.012 * Math.sin(time * 9 + i),
                },
                {
                  rightArm: [88, 20, 0],
                  rightElbow: 6,
                  leftArm: [30, 30, 0],
                  leftElbow: 60,
                  head: [-14, 0, 0],
                },
                scolding,
              ),
              stopped,
            ),
          );
        });
        dustPuffs.forEach((puff, i) => {
          const t = (time * 1.8 + i / 14) % 1;
          const [x, z] = toWorld(i % 2 ? 0.8 : -0.8, -1.2 - t * 1.6);
          puff.set(
            secondLap > 0.03 && secondLap < 0.93
              ? {
                  x: x + 0.2 * Math.sin(i * 5),
                  z,
                  y: 0.12 + 0.4 * t,
                  scale: Math.sin(t * Math.PI) * (0.5 + runawayNoise(i)) + 0.001,
                }
              : HIDDEN_PLACE,
          );
        });
        const center = toWorld(0, 0);
        giddyupBubble.show(
          center[0] + 1.75,
          2.75,
          center[1] + 0.3,
          Math.max(rampUpDown(time, 1, 1.3, 3.8, 4.1), rampUpDown(time, 7, 7.3, 9.4, 9.7)),
        );
        youAreHorseBubble.show(
          ...((spot): Vec3 => [spot[0] + 0.3, 2.4, spot[1] + 0.3])(toWorld(-0.5, 2.95)),
          rampUpDown(time, 11.8, 12, 13.1, 13.3) * 1.1,
        );
        dayOffBubble.show(center[0] + 1.75, 2.7, center[1] + 0.3, rampUpDown(time, 13.2, 13.4, 15, 15.2) * 1.1);
        fasterBubble.show(
          center[0] + 1.75,
          2.75,
          center[1] + 0.3,
          rampUpDown(time, 15.7, 15.9, 19, 19.3) * (1 + 0.06 * Math.sin(time * 20)),
        );
      },
    };
  },
};

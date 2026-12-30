import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
  shiftHandPose,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { cityLifeNoise, cityLifePhase } from './kit.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const kofeScene: Scene = {
  id: 'kofe',
  title: 'Кофе, ещё кофе и кофе за углом',
  words: ['кофе', 'кофейня', 'малая садовая', 'кофе навынос', 'капучино', 'бариста'],
  x: 1216.8,
  y: -454,
  yaw: 103.4,
  cameraView: [0.2, 7.7, 0.1, -1, 2],
  clear: 8,
  size: 40,
  note: 'В Петербурге от кофейни до кофейни идут ровно столько, сколько пьют стаканчик.',
  build(stage) {
    const kioskColors = ['#1f6f5a', '#b0402a', '#2a4f9a', '#8a4fa8'];
    const kioskSigns = ['КОФЕ', 'ТОЖЕ КОФЕ', 'И ТУТ КОФЕ', 'ОПЯТЬ КОФЕ'];
    const kioskXs = [-3.9, -1.3, 1.3, 3.9];
    const kioskZ = -1.3;
    const kiosks = kioskXs.map((x, i) => {
      const bone = stage.bone({
        x,
        z: kioskZ,
      });
      const paint = linearColor(kioskColors[i]);
      stage.mesh(
        {
          bone,
        },
        (kiosk) => {
          kiosk.box(0, 0, 0, 2.2, 1.05, 1.3, paint);
          kiosk.box(0, 1.05, 0.1, 2.4, 0.07, 1.5, linearColor('#c8a878'));
          kiosk.box(0, 1.1, -0.6, 2.2, 1.5, 0.08, linearColor('#efe6d0'));
          for (const side of [-1, 1]) {
            kiosk.box(side * 1.05, 1.1, 0, 0.1, 1.5, 1.2, paint);
          }
          kiosk.box(0, 2.5, 0.1, 2.5, 0.14, 1.7, paint);
          for (let i = 0; i < 6; i++) {
            kiosk.box(-1.04 + i * 0.416, 2.28, 0.95, 0.4, 0.26, 0.04, i % 2 ? paint : linearColor('#ffffff'));
          }
          kiosk.box(0.6, 1.12, -0.2, 0.6, 0.5, 0.4, linearColor('#8d9094', 0.1));
          kiosk.box(0, 2.18, 0.5, 1.9, 0.05, 0.1, [1, 0.85, 0.55, 0.95]);
          kiosk.box(0.6, 1.3, 0.02, 0.4, 0.12, 0.04, linearColor('#e8302a', 0.7));
          for (let i = 0; i < 5; i++) {
            kiosk.cylinder(
              -0.8 + i * 0.13,
              1.12,
              0.55,
              [
                [0.035, 0],
                [0.05, 0.13],
              ],
              linearColor('#ffffff'),
              8,
            );
          }
          kiosk.cylinder(
            0,
            2.6,
            0.2,
            [
              [0.24, 0],
              [0.36, 0.72],
              [0.38, 0.72],
              [0.38, 0.8],
              [0.34, 0.84],
              [0, 0.86],
            ],
            linearColor('#ffffff'),
            16,
          );
          kiosk.cylinder(
            0,
            2.8,
            0.2,
            [
              [0.285, 0],
              [0.34, 0.3],
            ],
            linearColor('#8a5a30'),
            16,
          );
        },
      );
      addSignPanel(
        stage,
        {
          bone,
          y: 0.25,
          z: 0.67,
          glow: 0.7,
        },
        2.05,
        0.62,
        kioskSigns[i],
        {
          background: kioskColors[i],
          textColor: '#ffffff',
          edge: '#ffffff',
        },
      );
      return bone;
    });
    const baristas = kioskXs.map((x, i) =>
      stage.man({
        x: x - 0.2,
        z: kioskZ - 0.25,
        y: 0.1,
        a: 0,
        isFemale: i % 2,
        top: '#17181a',
        vest: kioskColors[i],
        hat: i % 2 ? 'none' : 'cap',
        hatc: kioskColors[i],
        beard: !(i % 2),
        hair: ['#3a2416', '#e0407a', '#17120e', '#4fa0d0'][i],
        height: 1.74,
      }),
    );
    const walker = stage.man({
      x: -6.5,
      z: 0.5,
      a: 90,
      top: '#d8c8a8',
      coat: 1,
      pants: '#23262e',
      hair: '#5a3418',
      rightHandPose: 1,
      height: 1.8,
    });
    stage.mesh(
      {
        man: walker,
        hold: 'back',
      },
      (scarf) => scarf.loft([ellipseRing(0.13, 0, 0.13, 0.115, 0.105), ellipseRing(0.24, 0, 0.135, 0.1, 0.09)], linearColor('#e8302a')),
    );
    const eyesBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: eyesBone,
      },
      (bulgingEyes) => {
        for (const side of [-1, 1]) {
          addSphereShape(bulgingEyes, side * 0.045, 1.7, 0.09, 0.05, [1, 1, 1, 0], 9);
          addSphereShape(bulgingEyes, side * 0.045, 1.7, 0.135, 0.018, [0.01, 0.01, 0.01, 0.1], 6);
        }
      },
    );
    const buildCup = (mesh: PropShape) => {
      mesh.cylinder(
        0,
        0,
        0,
        [
          [0.05, 0],
          [0.072, 0.18],
          [0.078, 0.18],
          [0.078, 0.205],
          [0, 0.22],
        ],
        linearColor('#ffffff'),
        10,
      );
      mesh.cylinder(
        0,
        0.05,
        0,
        [
          [0.062, 0],
          [0.071, 0.08],
        ],
        linearColor('#8a5a30'),
        10,
      );
    };
    const cups: Bone[] = [];
    for (let i = 0; i < 4; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        buildCup,
      );
      cups.push(bone);
    }
    const dustPuffs: Bone[] = [];
    for (let i = 0; i < 18; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.2, linearColor(i % 2 ? '#d8d0c4' : '#efe9e0'), 6),
      );
      dustPuffs.push(bone);
    }
    const needCoffeeBubble = createThoughtSign(stage, 'Мне бы кофе', 2.2);
    const offerBubbles = [createThoughtSign(stage, 'Ещё?', 1.3), createThoughtSign(stage, 'Для бодрости?', 2.5)];
    const noSleepBubble = createThoughtSign(stage, 'ЯНЕСПЛЮ!', 2.4);
    const coffeeBubble = createThoughtSign(stage, 'Кофе?', 1.5);
    const getServingX = (kioskIndex: number) => kioskXs[kioskIndex] - 0.2;
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const serveStarts = [2.2, 5.6, 8.8];
        const serveEnds = [4, 7.2, 10.4];
        const cupsDrunk = time < 3.2 ? 0 : time < 6.6 ? 1 : time < 9.8 ? 2 : 3;
        const jitter = time < 19 ? [0, 0.25, 0.6, 1][cupsDrunk] * (time > 10 ? 1 : smoothStepPose(time % 3.2, 0.5, 1.5)) : 0;
        const fourthKioskRise = smoothStepPose(time, 18.4, 19.6) * (1 - smoothStepPose(time, 25.6, 26.8));
        kiosks.forEach((kiosk, i) =>
          kiosk.set({
            x: kioskXs[i],
            y: i < 3 ? 0 : lerp(-3.75, 0, fourthKioskRise) + (fourthKioskRise > 0 && fourthKioskRise < 1 ? 0.03 * Math.sin(time * 50) : 0),
            z: kioskZ,
          }),
        );
        let x!: number;
        let z = 0.35;
        let heading!: number;
        let isWalking: Flag = 1;
        const walkerLift = 0;
        const frenzy = cityLifePhase(time, 11.4, 17.8);
        const walkTo = (fromX: number, toX: number, startTime: number, endTime: number) => {
          const progress = cityLifePhase(time, startTime, endTime);
          x = lerp(fromX, toX, progress);
          heading = progress < 1 ? 90 : 180;
          isWalking = progress > 0 && progress < 1;
        };
        if (time < 4) {
          walkTo(-6.8, getServingX(0), 0.3, 2.2);
        } else if (time < 7.2) {
          walkTo(getServingX(0), getServingX(1), 4, 5.6);
        } else if (time < 11.4) {
          walkTo(getServingX(1), getServingX(2), 7.2, 8.8);
        } else if (time < 17.8) {
          const loopAngle = frenzy * frenzy * (3 - 2 * frenzy) * 4 * 2 * Math.PI;
          const loopSwell = Math.sin(frenzy * Math.PI);
          x =
            getServingX(2) * (1 - smoothStepPose(time, 11.4, 12.4)) + (-0.4 + Math.cos(loopAngle) * 4.3) * smoothStepPose(time, 11.4, 12.4);
          if (time > 17) {
            x = lerp(x, 2.5, smoothStepPose(time, 17, 17.8));
          }
          z = 0.75 + Math.sin(loopAngle) * 0.75;
          heading = Math.atan2(-Math.sin(loopAngle) * 4.3, Math.cos(loopAngle) * 0.75) / DEGREE;
        } else {
          x = 2.5;
          heading = fourthKioskRise > 0.5 ? 135 : 0;
          isWalking = 0;
          if (time > 22.6) {
            const lastLeg = cityLifePhase(time, 22.6, 24);
            x = lerp(2.5, getServingX(3), lastLeg);
            isWalking = lastLeg < 1;
            heading = lastLeg < 1 ? 90 : 180;
          }
          if (time > 25.8) {
            x = lerp(getServingX(3), 8.5, cityLifePhase(time, 25.8, 27));
            heading = 90;
            isWalking = 1;
          }
        }
        const isDashing = time > 11.4 && time < 17.8;
        const isDrinking = [2.4, 5.8, 9, 24.2].some((sipTime) => time > sipTime && time < sipTime + 1.3);
        x += jitter * 0.035 * Math.sin(time * 61);
        z += jitter * 0.03 * Math.sin(time * 53);
        const cupHoldPose = shiftHandPose(handPoses.holdCup, -0.05, 0, 0.04);
        walker.at(x, z, heading, walkerLift).pose(
          isDashing
            ? {
                ...makeWalkPose(time * 3.2, 1.35),
                torso: [24, 0, 6 * Math.sin(time * 20)],
                rightGrip: cupHoldPose,
                leftArm: [-60 * Math.sin(time * 20), 10, 0],
                leftElbow: 80,
              }
            : {
                ...(isWalking ? makeWalkPose(time * 1, 0.95) : namedPoses.relax),
                ...(cupsDrunk || isDrinking
                  ? {
                      rightGrip: isDrinking ? shiftHandPose(cupHoldPose, 0, 0.06, 0.15) : cupHoldPose,
                    }
                  : {}),
                torso: [4, 0, 6 * jitter * Math.sin(time * 47)],
                head: [-4 * cupsDrunk, 10 * jitter * Math.sin(time * 41), 8 * jitter * Math.sin(time * 37)],
                leftKnee: 4 + 12 * jitter * Math.abs(Math.sin(time * 33)),
                rightKnee: 4 + 12 * jitter * Math.abs(Math.cos(time * 33)),
                leftLeg: [4, 6],
                rightLeg: [-2, 6],
              },
        );
        if (isWalking && !isDashing) {
          walker.pose({
            ...makeWalkPose(time * 1.05, 0.95),
            ...(cupsDrunk
              ? {
                  rightGrip: cupHoldPose,
                }
              : {}),
          });
        }
        const cupHand = walker.hand('R');
        const cupCount = time > 24.6 ? 4 : cupsDrunk;
        cups.forEach((cup, i) =>
          cup.set(
            i < cupCount && clock >= 0 && time < 26.9
              ? {
                  x: cupHand.x + 0.02 * i * Math.sin(time * 5 + i) * (1 + jitter),
                  y: cupHand.y - 0.09 + i * 0.2,
                  z: cupHand.z,
                  roll: 3 * i * Math.sin(time * 6),
                }
              : HIDDEN_PLACE,
          ),
        );
        if (cupsDrunk >= 2 && time < 25.8) {
          eyesBone.set(walker.boneMatrices[2].clone());
        } else {
          eyesBone.set(HIDDEN_PLACE);
        }
        dustPuffs.forEach((puff, i) => {
          const t = (time * 2.2 + i / 18) % 1;
          puff.set(
            isDashing && time > 12
              ? {
                  x: x - Math.sin(heading * DEGREE) * (0.4 + t * 2),
                  y: 0.12 + 0.3 * t,
                  z: z - Math.cos(heading * DEGREE) * (0.4 + t * 2) + 0.2 * Math.sin(i * 3),
                  scale: Math.sin(t * Math.PI) * 0.8 + 0.001,
                }
              : fourthKioskRise > 0.02 && fourthKioskRise < 0.98
                ? {
                    x: 3.9 + Math.cos(i * 0.35) * (1 + t * 0.7),
                    y: 0.1 + 0.4 * t,
                    z: kioskZ + 0.7 + 0.5 * t * cityLifeNoise(i),
                    scale: 1 - t,
                  }
                : HIDDEN_PLACE,
          );
        });
        baristas.forEach((barista, i) => {
          const serving =
            i < 3
              ? rampUpDown(time, serveStarts[i] - 0.1, serveStarts[i] + 0.3, serveEnds[i] - 0.4, serveEnds[i])
              : rampUpDown(time, 23.6, 24, 25.2, 25.6);
          const waving = i == 3 ? rampUpDown(time, 19.6, 19.9, 23, 23.4) : 0;
          barista.at(kioskXs[i] - 0.2, kioskZ - 0.25, 0, i < 3 ? 0.1 : lerp(-3.75, 0.1, fourthKioskRise)).pose(
            blendPoses(
              blendPoses(
                {
                  ...namedPoses.relax,
                  head: [0, isDashing ? 50 * Math.sin(time * 4) : 0, 0],
                },
                {
                  rightArm: [80, 0, 0],
                  rightElbow: 6,
                  leftArm: [20, 0, 0],
                  torso: [14, 0, 0],
                },
                serving,
              ),
              namedPoses.wave,
              waving,
            ),
          );
        });
        needCoffeeBubble.show(x + 0.3, 2.2, z + 0.3, rampUpDown(time, 1.2, 1.5, 3.6, 3.9));
        offerBubbles.forEach((bubble, i) =>
          bubble.show(
            kioskXs[i + 1] + 0.3,
            2.05,
            0.1,
            rampUpDown(time, serveStarts[i + 1] - 0.9, serveStarts[i + 1] - 0.6, serveStarts[i + 1] + 0.9, serveStarts[i + 1] + 1.2),
          ),
        );
        noSleepBubble.show(
          clampUnit(x, -3.6, 3.6),
          2.4,
          z + 0.4,
          rampUpDown(time, 10, 10.3, 16.4, 16.8) * (1 + 0.12 * Math.sin(time * 30)),
        );
        coffeeBubble.show(kioskXs[3], 2.15, 0.2, rampUpDown(time, 20, 20.3, 23.6, 24) * 1.2);
      },
    };
  },
};

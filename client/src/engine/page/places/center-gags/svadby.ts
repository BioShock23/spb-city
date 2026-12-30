import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
  setBoneOnTorso,
  tossInArc,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { getPhase } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Bride extends PosedPerson {
  veilBone?: Bone;
}

export const svadbyScene: Scene = {
  id: 'svadby',
  title: 'Пять свадеб на одном мосту',
  words: ['свадьба', 'невеста', 'горько', 'мало-конюшенный мост', 'молодожёны', 'букет'],
  x: 732.4,
  y: 297.7,
  yaw: 9,
  cameraView: [0.2, 7.2, 0, -1, 1],
  clear: 8,
  note: 'Суббота, мост с видом на Спас. На фото попадут все, главное — уйти домой со своими.',
  build(stage) {
    const coupleXs = [-2, -1, 0, 1, 2];
    const getCoupleZ = (coupleIndex: number) => (coupleIndex % 2 ? -1.5 : -0.2);
    const white = linearColor('#f7f4ee');
    const grooms: PosedPerson[] = [];
    const brides: Bride[] = [];
    const bouquets: Bone[] = [];
    const hairColors = ['#3a2416', '#c8a050', '#17120e', '#a8502a', '#5a3a1e'];
    const accentColors = ['#e02a5a', '#ffd23a', '#ffffff', '#b05cff', '#ff7a30'];
    for (let i = 0; i < 5; i++) {
      grooms.push(
        stage.man({
          x: coupleXs[i] - 0.3,
          z: getCoupleZ(i),
          a: 0,
          top: ['#17181c', '#20305a', '#17181c', '#5a5f66', '#3a1f2a'][i],
          pants: ['#17181c', '#20305a', '#17181c', '#5a5f66', '#3a1f2a'][i],
          hair: hairColors[4 - i],
          height: 1.74 + 0.05 * (i % 3),
          beard: i == 2,
          fat: i == 3 ? 0.6 : 0,
        }),
      );
      stage.mesh(
        {
          man: grooms[i],
          hold: 'back',
        },
        (groomTrim) => {
          groomTrim.box(0, -0.12, 0.25, 0.1, 0.34, 0.02, white);
          groomTrim.box(0, 0.1, 0.255, 0.12, 0.05, 0.03, linearColor(accentColors[i]));
          groomTrim.box(0.13, 0, 0.25, 0.05, 0.06, 0.03, linearColor(accentColors[i]));
        },
      );
      const bride: Bride = stage.man({
        x: coupleXs[i] + 0.3,
        z: getCoupleZ(i),
        a: 0,
        isFemale: 1,
        top: '#f7f4ee',
        hair: hairColors[i],
        skin: '#e0b498',
        rightHandPose: 1,
        height: 1.64 + 0.02 * i,
      });
      stage.mesh(
        {
          man: bride,
          hold: 'hip',
        },
        (gown) => {
          const getHemRing = (y: number, radius: number) => {
            const ring = [];
            for (let i = 0; i < 16; i++) {
              const angle = (i / 8) * Math.PI;
              const wavyRadius = radius * (1 + (radius > 0.35 ? 0.06 * Math.cos(angle * 8) : 0));
              ring.push([Math.cos(angle) * wavyRadius, y, Math.sin(angle) * wavyRadius]);
            }
            return ring;
          };
          gown.loft([getHemRing(-0.98, 0.56), getHemRing(-0.6, 0.44), getHemRing(-0.2, 0.26), getHemRing(0.05, 0.17)], white, 1);
        },
      );
      stage.mesh(
        {
          man: bride,
          hold: 'head',
        },
        (hairdo) => {
          addSphereShape(hairdo, 0, 0.14, -0.05, 0.075, linearColor(hairColors[i]), 8);
          for (let i2 = 0; i2 < 6; i2++) {
            const angle = -0.9 + i2 * 0.36;
            addSphereShape(hairdo, Math.sin(angle) * 0.1, 0.08, Math.cos(angle) * 0.08, 0.025, linearColor(accentColors[i]), 5);
          }
        },
      );
      brides.push(bride);
      const veilBone = stage.bone();
      stage.mesh(
        {
          bone: veilBone,
        },
        (veil) =>
          veil.loft(
            [
              [0, 0.07],
              [-0.4, 0.17],
              [-0.85, 0.24],
            ].map(([y, halfWidth]) => [
              [-halfWidth, y, -0.02],
              [halfWidth, y, -0.02],
              [halfWidth, y, -0.05],
              [-halfWidth, y, -0.05],
            ]),
            linearColor('#ffffff'),
            1,
          ),
      );
      bride.veilBone = veilBone;
      const bouquetBone = stage.bone();
      stage.mesh(
        {
          bone: bouquetBone,
        },
        (bouquet) => {
          for (let i2 = 0; i2 < 9; i2++) {
            const angle = i2 * 2.4;
            const radius = 0.09 * Math.sqrt(i2 / 9);
            addSphereShape(
              bouquet,
              Math.cos(angle) * radius,
              0.05 + 0.03 * (i2 % 2),
              Math.sin(angle) * radius,
              0.05,
              linearColor(i2 % 3 ? accentColors[i] : '#ffffff'),
              6,
            );
          }
          bouquet.cylinder(
            0,
            -0.16,
            0,
            [
              [0.02, 0],
              [0.05, 0.18],
            ],
            linearColor('#3a7a3a'),
            7,
          );
        },
      );
      bouquets.push(bouquetBone);
    }
    const photographer = stage.man({
      x: 2.2,
      z: 3,
      a: -155,
      top: '#17181a',
      vest: '#6a5a3a',
      pants: '#3a3c40',
      hat: 'cap',
      hatc: '#17181a',
    });
    const cameraBone = stage.bone();
    stage.mesh(
      {
        bone: cameraBone,
      },
      (camera) => {
        const cameraBlack = linearColor('#101114', 0.1);
        camera.box(0, -0.05, 0, 0.15, 0.1, 0.07, cameraBlack);
        camera.box(0, 0.05, 0, 0.06, 0.03, 0.05, cameraBlack);
        addTubePath(
          camera,
          [
            [0, 0, 0.03],
            [0, 0, 0.09],
            [0, 0, 0.15],
          ],
          [0.04, 0.042, 0.048],
          cameraBlack,
          12,
        );
      },
    );
    const flashBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: flashBone,
      },
      (flash) => {
        for (let i = 0; i < 8; i++) {
          addTubePath(
            flash,
            [
              [0, 0, 0],
              [Math.cos((i * Math.PI) / 4) * 0.8, Math.sin((i * Math.PI) / 4) * 0.8, 0],
            ],
            [0.09, 0.005],
            [1, 1, 0.9, 0.95],
            4,
          );
        }
      },
    );
    const brideRightPose = makeHandPose('R', [-0.01, 1.1, 0.25], [0, 1, 0.2], [0.3, 0, -1]);
    const brideLeftPose = mirrorHandPose({
      handPoint: [-0.03, 1.02, 0.22],
      fingerDirection: [0.9, 0.1, 0.3],
      palmNormal: [-0.1, 0.6, -1],
      elbowDirection: [-0.6, -1, -0.1],
    });
    const kissBubble = createThoughtSign(stage, 'ГОРЬКО!', 2.2);
    const whoBubble = createThoughtSign(stage, 'А вы кто?', 2);
    const greatShotBubble = createThoughtSign(stage, 'Отлично стоим!', 2.7);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const posing = Math.max(rampUpDown(time, 2, 2.6, 5, 5.6), rampUpDown(time, 14.4, 15, 17, 17.4));
        const firstMixup = getPhase(time, 8.2, 12.6);
        const secondMixup = getPhase(time, 20.4, 25);
        const groomArmPose = {
          handPoint: [-0.18, 1.1, 0.46],
          fingerDirection: [0.35, 0.1, 1],
          palmNormal: [1, 0.05, -0.3],
          elbowDirection: [-0.8, -0.9, -0.1],
        };
        brides.forEach((bride, i) => {
          const mixup = secondMixup > 0 ? secondMixup : firstMixup;
          const isWhirling = mixup > 0 && mixup < 1;
          const fromCouple = secondMixup > 0 ? (i + 2) % 5 : i;
          const toCouple = secondMixup > 0 ? i : (i + 2) % 5;
          const restCouple = firstMixup >= 1 && secondMixup <= 0 ? toCouple : fromCouple;
          const fromSpot = [coupleXs[fromCouple] + 0.3, getCoupleZ(fromCouple)];
          const toSpot = [coupleXs[toCouple] + 0.3, getCoupleZ(toCouple)];
          const arc = Math.sin(mixup * Math.PI);
          let x;
          let z;
          let heading;
          if (isWhirling) {
            const angle = (i / 5 + mixup * 1.4) * 2 * Math.PI;
            const circleX = Math.cos(angle) * 2.05;
            const circleZ = 0.6 + Math.sin(angle) * 1.7;
            const gather = smoothStepPose(arc, 0, 0.7);
            x = lerp(lerp(fromSpot[0], toSpot[0], mixup), circleX, gather);
            z = lerp(lerp(fromSpot[1], toSpot[1], mixup), circleZ, gather);
            heading = Math.atan2(-Math.sin(angle) * 2.05, Math.cos(angle) * 1.7) / DEGREE;
            bride.at(x, z, heading).pose({
              ...makeWalkPose(time * 2.4 + i * 0.3, 1.1),
              leftArm: [30, 46, 0],
              rightArm: [30, 46, 0],
            });
          } else {
            const coupleSlot = secondMixup >= 1 ? i : restCouple;
            x = coupleXs[coupleSlot] + 0.3;
            z = getCoupleZ(coupleSlot);
            bride.at(x, z, -88 * posing).pose(
              blendPoses(
                {
                  ...namedPoses.relax,
                  rightGrip: brideRightPose,
                  leftGrip: brideLeftPose,
                  head: [0, 8 * Math.sin(time + i), 0],
                },
                {
                  tilt: 11,
                  rightGrip: makeHandPose('R', [-0.21, 1.42, 0.42], [0.1, 1, 0], [1, 0, 0]),
                  leftGrip: mirrorHandPose({
                    handPoint: [-0.17, 1.46, 0.42],
                    fingerDirection: [0.25, 0.35, 1],
                    palmNormal: [0.5, -0.85, 0.1],
                    elbowDirection: [-1, -0.3, -0.1],
                  }),
                  head: [-8, 0, 0],
                },
                posing,
              ),
            );
          }
          const headPos = bride.head();
          const headingRad = bride.a * DEGREE;
          const veilTilt = isWhirling ? 70 : 18 + 10 * Math.sin(time * 2.2 + i);
          bride.veilBone!.set({
            x: headPos.x - Math.sin(headingRad) * 0.1,
            y: headPos.y + 0.1,
            z: headPos.z - Math.cos(headingRad) * 0.1,
            a: -bride.a,
            pitch: veilTilt,
          });
        });
        grooms.forEach((groom, i) => {
          const confusion = rampUpDown(time, 17.4, 17.8, 20, 20.4);
          groom
            .at(
              coupleXs[i] - 0.3,
              getCoupleZ(i),
              lerp(
                88 * posing,
                (firstMixup > 0 && firstMixup < 1) || (secondMixup > 0 && secondMixup < 1) ? 90 * Math.sin(time * 3 + i) : 0,
                posing > 0 ? 0 : 1,
              ),
            )
            .pose(
              blendPoses(
                blendPoses(
                  {
                    ...namedPoses.relax,
                    head: [0, -10 * Math.sin(time + i), 0],
                  },
                  {
                    tilt: 9,
                    rightGrip: groomArmPose,
                    leftGrip: mirrorHandPose(groomArmPose),
                    head: [14, 0, 0],
                  },
                  posing,
                ),
                {
                  rightGrip: handPoses.shrugHand,
                  leftGrip: mirrorHandPose(handPoses.shrugHand),
                  head: [-6, 24 * Math.sin(time * 4 + i), 0],
                },
                Math.max(confusion, (firstMixup > 0 && firstMixup < 1) || (secondMixup > 0 && secondMixup < 1) ? 0.8 : 0),
              ),
            );
        });
        bouquets.forEach((bouquet, i) => {
          const flight = clampUnit((time - 6.4 - i * 0.12) / 1.7);
          const hand = brides[i].hand('R');
          const catcherIndex = (i + 3) % 5;
          if (flight <= 0) {
            return bouquet.set({
              x: hand.x,
              y: hand.y + 0.08,
              z: hand.z + 0.06,
              pitch: 20,
            });
          }
          if (flight < 1) {
            return tossInArc(
              bouquet,
              [coupleXs[i] + 0.3, 1.7, getCoupleZ(i)],
              [coupleXs[catcherIndex] - 0.3, 1.95, getCoupleZ(catcherIndex)],
              flight,
              1.5,
              {
                pitch: time * 600,
              },
            );
          }
          const drop = smoothStepPose(time, 8.1 + i * 0.12, 8.6 + i * 0.12);
          if (time < 24.6) {
            bouquet.set({
              x: coupleXs[catcherIndex] - 0.3 + 0.1 * drop,
              y: lerp(1.95, 0.12, drop * drop),
              z: getCoupleZ(catcherIndex) + 0.55 * drop,
              pitch: 80 * drop,
              a: i * 70,
            });
          } else {
            bouquet.set({
              x: hand.x,
              y: hand.y + 0.08,
              z: hand.z + 0.06,
              pitch: 20,
            });
          }
        });
        const isFlashing = [4.2, 15.8, 18.6].some((flashTime) => time > flashTime && time < flashTime + 0.16);
        photographer.pose({
          rightGrip: makeHandPose('R', [-0.088, 1.655, 0.245], [0, 1, 0.1], [1, 0, -0.25]),
          leftGrip: mirrorHandPose({
            handPoint: [0.005, 1.6, 0.33],
            fingerDirection: [0.75, 0.1, 0.6],
            palmNormal: [0, 1, 0],
            elbowDirection: [-0.4, -1, -0.1],
          }),
          torso: [10, 0, 0],
          head: [2, 0, 0],
          leftLeg: [16, 8],
          rightLeg: [-12, 8],
          leftKnee: 24,
          rightKnee: 16,
        });
        setBoneOnTorso(cameraBone, photographer, {
          y: 1.665,
          z: 0.235,
        });
        const hand = photographer.hand('R');
        flashBone.set(
          isFlashing
            ? {
                x: hand.x - 0.15,
                y: hand.y + 0.15,
                z: hand.z - 0.2,
                a: 0,
              }
            : HIDDEN_PLACE,
        );
        kissBubble.show(1.9, 2.3, 2.4, rampUpDown(time, 1.6, 1.8, 5, 5.3) * (1 + 0.08 * Math.sin(time * 18)));
        whoBubble.show(coupleXs[1], 2.35, getCoupleZ(1) + 0.2, rampUpDown(time, 17.4, 17.7, 20, 20.3));
        greatShotBubble.show(1.9, 2.3, 2.4, rampUpDown(time, 12.8, 13.1, 16.8, 17.1));
      },
    };
  },
};

import { vectorLength } from '../../shared/math/vector-length.js';
import { smoothStepPose } from '../people/pose-math.js';
import { blendPoses, gripLibrary, makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.js';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from './scene-kit.js';
import { buildOfficer, runPose } from './police-scenes/kit.js';
import {
  DUMSKAYA_YAW,
  drinkGrip,
  dumskayaPoint,
  dumskayaScenes,
  headingTo,
  idleSwayPose,
  isPlayerWithin,
  raisedPalmGrip,
  randomLook,
  skinTones,
} from './dumskaya.js';
import { clampUnit, lerp } from '../../shared/math/scalar.js';

const balloonColors = ['#ff4f7a', '#ffd23a', '#4fc0ff', '#7ae06a', '#c58cff'];

const drawHeliumTank = (scene, placement, unusedScale = 1) =>
  scene.mesh(placement, (painter) => {
    const tankBrown = linearColor('#7a4a2c', 0.1);
    painter.cylinder(
      0,
      0,
      0,
      [
        [0.115, 0],
        [0.12, 0.04],
        [0.12, 1.02],
        [0.1, 1.12],
        [0.045, 1.18],
        [0.045, 1.22],
      ],
      tankBrown,
      18,
    );
    painter.cylinder(
      0,
      0.72,
      0,
      [
        [0.1215, 0],
        [0.1215, 0.1],
      ],
      linearColor('#f0ece0'),
      18,
    );
    painter.cylinder(
      0,
      1.22,
      0,
      [
        [0.03, 0],
        [0.03, 0.09],
      ],
      linearColor('#c8a040', 0.1),
      8,
    );
    painter.cylinder(
      0,
      1.31,
      0,
      [
        [0.055, 0],
        [0.055, 0.02],
      ],
      linearColor('#2f5bb7'),
      10,
    );
    addTubePath(
      painter,
      [
        [0.03, 1.27, 0],
        [0.1, 1.27, 0.03],
        [0.13, 1.29, 0.08],
      ],
      0.012,
      linearColor('#c8a040', 0.1),
      6,
    );
  });

const heliumLabelTexture = (scene) =>
  scene.paintTexture(150, 46, (ctx, width, height) => {
    ctx.fillStyle = '#f0ece0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#7a4a2c';
    ctx.font = '800 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ГЕЛИЙ', width / 2, height / 2 + 2);
  });

export const createBalloon = (scene, color) => {
  const balloonBone = scene.bone(HIDDEN_PLACE);
  scene.mesh(
    {
      bone: balloonBone,
    },
    (painter) => {
      const rubber = linearColor(color, 0.1);
      addSphereShape(painter, 0, 0.2, 0, 0.17, rubber, 14, 1.18);
      painter.cylinder(
        0,
        -0.03,
        0,
        [
          [0.022, 0],
          [0.008, 0.035],
        ],
        rubber,
        7,
      );
    },
  );
  return balloonBone;
};

/** сценка продавцов гелиевых шаров на Думской, с облавой */
const addBalloonScene = (sceneId, along, across, hasPoliceRaid, title, noteText, phrases) =>
  dumskayaScenes.push({
    id: sceneId,
    title,
    words: ['думская', 'шарик', 'шары', 'гелий', 'баллон', 'воздушные шары'],
    ...dumskayaPoint(along, across),
    yaw: DUMSKAYA_YAW,
    cameraView: [0.4, 6.4, 0, -0.6, 2],
    clear: 4.4,
    see: 180,
    near: 34,
    r: 15,
    size: 26,
    len: 34,
    loop: hasPoliceRaid ? 0 : 1,
    hidden: hasPoliceRaid ? 0 : 1,
    note: noteText,
    build(scene) {
      const labelTexture = heliumLabelTexture(scene);
      const tanks = [
        [-1.15, -0.55],
        [1.5, -0.75],
      ].map(([x, z], tankIndex) => {
        const tankBone = scene.bone({
          x,
          z,
        });
        drawHeliumTank(scene, {
          bone: tankBone,
        });
        scene.panel(
          {
            bone: tankBone,
            y: 0.735,
            z: 0.124,
          },
          0.2,
          0.07,
          labelTexture,
        );
        return {
          b: tankBone,
          x,
          z,
        };
      });
      scene.solid(-1.15, -0.55, 0.25);
      scene.solid(1.5, -0.75, 0.25);
      const sellers = [
        scene.man({
          top: '#e8502a',
          pants: '#22252c',
          hat: 'hood',
          hatc: '#e8502a',
          x: -0.75,
          z: -0.4,
          rightHandPose: 1,
          skin: skinTones[1],
        }),
        scene.man({
          ...randomLook(3, 0),
          x: 1.05,
          z: -0.55,
          rightHandPose: 1,
        }),
      ];
      const buyers = [
        [-1.9, 0.75, 125],
        [0.2, -0.95, 0],
        [2.35, 0.25, -105],
      ].map(([x, z, heading], buyerIndex) => ({
        x,
        z,
        a: heading,
        man: scene.man({
          ...randomLook([1, 4, 5][buyerIndex], 0),
          x,
          z,
          a: heading,
          rightHandPose: 1,
        }),
        b: createBalloon(scene, balloonColors[buyerIndex + 1]),
      }));
      const passingGirls = [
        scene.man({
          ...randomLook(0, 1),
          solid: false,
        }),
        scene.man({
          ...randomLook(2, 1),
          solid: false,
        }),
      ];
      const sellerBalloons = sellers.map((seller, sellerIndex) => createBalloon(scene, balloonColors[(sellerIndex * 4) % 5]));
      const looseBalloons = [0, 1, 2, 3].map((colorIndex) => createBalloon(scene, balloonColors[colorIndex]));
      const bunchBone = scene.bone();
      scene.mesh(
        {
          bone: bunchBone,
        },
        (painter) => {
          for (let i = 0; i < 6; i++) {
            const angle = i * 1.1;
            const radius = 0.16 + 0.07 * (i % 3);
            const x = 1.5 + Math.cos(angle) * radius * 1.6;
            const y = 2.1 + 0.16 * (i % 3);
            const z = -0.75 + Math.sin(angle) * radius * 1.4;
            addSphereShape(painter, x, y + 0.2, z, 0.155, linearColor(balloonColors[i % 5], 0.1), 12, 1.18);
            addTubePath(
              painter,
              [
                [x, y, z],
                [1.5, 1.28, -0.75],
              ],
              0.004,
              linearColor('#d8d4c8'),
              4,
            );
          }
        },
      );
      const police = hasPoliceRaid
        ? [
            buildOfficer(
              scene,
              {
                x: 9,
                z: 3,
                solid: false,
              },
              0,
            ),
            buildOfficer(
              scene,
              {
                x: 10,
                z: 3.6,
                solid: false,
              },
              2,
            ),
          ]
        : [];
      const speeches = phrases.map((phrase) =>
        createThoughtSign(
          scene,
          phrase,
          Math.min(
            2.6,
            0.75 +
              0.15 *
                Math.max(
                  ...phrase
                    .split(
                      `
`,
                    )
                    .map((line) => line.length),
                ),
          ),
        ),
      );
      const walkAlongPath = (walker, path, distance) => {
        let segment = 0;
        for (; segment < path.length - 2; segment++) {
          const segmentLength = vectorLength(path[segment + 1][0] - path[segment][0], path[segment + 1][1] - path[segment][1]);
          if (distance < segmentLength) {
            break;
          }
          distance -= segmentLength;
        }
        const from = path[segment];
        const to = path[segment + 1];
        const edgeLength = vectorLength(to[0] - from[0], to[1] - from[1]);
        const t = clampUnit(distance / edgeLength);
        walker.at(lerp(from[0], to[0], t), lerp(from[1], to[1], t), headingTo(from[0], from[1], to[0], to[1]));
        return t < 1;
      };
      let sceneTime = 0;
      return {
        reset() {
          sceneTime = 0;
        },
        tick(time, dt) {
          if (hasPoliceRaid) {
            sceneTime = loopTime(time, 38);
          } else {
            if (time < 0 && !isPlayerWithin(scene, 90) && sceneTime > 0) {
              return;
            }
            sceneTime += dt || 0;
          }
          const cycleTime = hasPoliceRaid ? Math.max(0, sceneTime) : sceneTime % 22;
          const alarm = hasPoliceRaid ? smoothStepPose(cycleTime, 22.4, 22.9) : 0;
          const isRaid = hasPoliceRaid && cycleTime > 23;
          const raidEnd = hasPoliceRaid ? smoothStepPose(cycleTime, 35.5, 36.5) : 0;
          sellers.forEach((seller, sellerIndex) => {
            const homeX = [-0.75, 1.05][sellerIndex];
            const homeZ = [-0.4, -0.55][sellerIndex];
            if (isRaid && cycleTime < 36.4) {
              const fledDistance = (cycleTime - 23) * 4.4;
              const x = homeX - fledDistance;
              if (fledDistance < 34) {
                seller.at(x, homeZ + 0.9 * Math.min(1, fledDistance / 3) + sellerIndex * 0.5, -90).pose({
                  ...runPose(fledDistance / 2.4),
                  rightArm: [70, 8, 0],
                  rightElbow: 70,
                });
                tanks[sellerIndex].b.set({
                  x: x - 0.25,
                  y: 0.55,
                  z: homeZ + 0.95 * Math.min(1, fledDistance / 3) + sellerIndex * 0.5 + 0.3,
                  roll: 78,
                  scale: 1,
                });
              } else {
                seller.at(homeX, -60, 0);
                tanks[sellerIndex].b.set(HIDDEN_PLACE);
              }
              sellerBalloons[sellerIndex].set(HIDDEN_PLACE);
              return;
            }
            tanks[sellerIndex].b.set({
              x: tanks[sellerIndex].x,
              z: tanks[sellerIndex].z,
            });
            const sellerCycle = (cycleTime + sellerIndex * 4.5) % 9;
            const bending = rampUpDown(sellerCycle, 2.4, 3, 6.4, 7);
            const facingSide = sellerIndex ? -1 : 1;
            seller.at(homeX, homeZ, lerp(facingSide * -58, sellerIndex ? 20 : -6, bending) + 8 * Math.sin(cycleTime * 0.8 + sellerIndex));
            const isAlarmed = alarm > 0.5;
            seller.pose(
              isAlarmed
                ? {
                    ...namedPoses.relax,
                    head: [-4, 60 * Math.sin(cycleTime * 9), 0],
                    torso: [-6, 0, 0],
                  }
                : {
                    torso: [lerp(12, 5, bending), 0, 0],
                    head: [lerp(22, -3, bending), 6 * Math.sin(cycleTime * 1.4), 0],
                    leftLeg: [6, 6],
                    rightLeg: [-4, 6],
                    leftKnee: 6,
                    rightKnee: 6,
                    leftArm: [14, 10, 0],
                    leftElbow: 36,
                    rightGrip: {
                      handPoint: [lerp(-0.12, -0.2, bending), lerp(1.2, 1.27, bending), lerp(0.4, 0.47, bending)],
                      fingerDirection: [0.1, 0.35, 1],
                      palmNormal: [1, 0, 0],
                      elbowDirection: [-0.7, -1, -0.2],
                    },
                  },
            );
            const handElements = seller.boneMatrices[14].elements;
            const hand = seller.hand('R');
            sellerBalloons[sellerIndex].set(
              isAlarmed
                ? HIDDEN_PLACE
                : {
                    x: hand.x + 0.02,
                    y: hand.y + 0.04,
                    z: hand.z + 0.05,
                    scale: 0.15 + 0.85 * smoothStepPose(sellerCycle, 0.2, 2.2) * (1 - smoothStepPose(sellerCycle, 8.2, 8.9)),
                    roll: 6 * Math.sin(cycleTime * 2 + sellerIndex),
                  },
            );
          });
          bunchBone.set(
            isRaid && cycleTime < 36.4
              ? {
                  y: Math.min(60, (cycleTime - 23) ** 1.4 * 1.6),
                  x: -(cycleTime - 23) * 0.5,
                }
              : {
                  y: 0.02 * Math.sin(cycleTime * 1.7),
                  roll: 1.2 * Math.sin(cycleTime * 0.9),
                },
          );
          buyers.forEach((buyer, buyerIndex) => {
            const buyerCycle = (cycleTime + buyerIndex * 5.2) % 15.5;
            const isCalm = !hasPoliceRaid || cycleTime < 22.6 || cycleTime > 36.4;
            const inhaling = rampUpDown(buyerCycle, 0.8, 1.5, 5.2, 5.6);
            const giggling = rampUpDown(buyerCycle, 6, 6.8, 13.6, 14.8);
            const laughStrength = giggling * (1 + 0.3 * buyerIndex);
            const man = buyer.man;
            if (hasPoliceRaid && cycleTime >= 22.6 && cycleTime < 36.4) {
              const sitDown = smoothStepPose(cycleTime, 23, 24.4);
              man.at(buyer.x, buyer.z, buyer.a * 0.3).pose(
                blendPoses(
                  idleSwayPose(cycleTime, buyerIndex),
                  {
                    leftLeg: [88, 15],
                    rightLeg: [99, 11],
                    leftKnee: 6,
                    rightKnee: 38,
                    free: 1,
                    dy: -0.8,
                    torso: [-8, 0, 5 * Math.sin(cycleTime + buyerIndex)],
                    head: [6 + 8 * Math.sin(cycleTime * 0.8 + buyerIndex), 20 * Math.sin(cycleTime * 0.6 + buyerIndex * 2), 10],
                    leftArm: [-28, 14, 0],
                    rightArm: [-28, 14, 0],
                    leftElbow: 6,
                    rightElbow: 6,
                  },
                  sitDown,
                ),
              );
              buyer.b.set(HIDDEN_PLACE);
              return;
            }
            man.at(
              buyer.x + 0.12 * laughStrength * Math.sin(cycleTime * 1.3 + buyerIndex),
              buyer.z + 0.1 * laughStrength * Math.cos(cycleTime * 1.1 + buyerIndex),
              lerp(buyer.a, buyer.a * 0.35, giggling),
            );
            const laughPose = {
              leftLeg: [5, 6],
              rightLeg: [-4, 6],
              leftKnee: 6 + 14 * laughStrength,
              rightKnee: 6 + 20 * laughStrength,
              torso: [
                3 - 6 * inhaling + 10 * laughStrength * (0.5 + 0.5 * Math.sin(cycleTime * 9)),
                6 * laughStrength * Math.sin(cycleTime * 1.7),
                8 * laughStrength * Math.sin(cycleTime * 1.9 + buyerIndex),
              ],
              head: [
                -8 * inhaling + 4 * laughStrength * Math.sin(cycleTime * 9),
                14 * laughStrength * Math.sin(cycleTime * 1.3),
                12 * laughStrength * Math.sin(cycleTime * 1.6 + buyerIndex),
              ],
              roll: 6 * laughStrength * Math.sin(cycleTime * 1.7 + buyerIndex),
              leftArm: [10 + 20 * laughStrength, 8 + 24 * laughStrength, 0],
              leftElbow: 24 + 40 * laughStrength,
              rightArm: [10, 10 + 26 * laughStrength, 0],
              rightElbow: 30,
            };
            man.pose(
              inhaling > 0.02
                ? {
                    ...laughPose,
                    rightGrip: {
                      ...drinkGrip(),
                      w: inhaling,
                    },
                  }
                : laughPose,
            );
            const headPos = man.head();
            const headingRad = man.a * DEGREE;
            const mouthOffset = 0.165;
            const balloonSize = buyerCycle < 0.8 ? 0 : 1 - 0.72 * smoothStepPose(buyerCycle, 1.6, 5.2);
            buyer.b.set(
              isCalm && inhaling > 0.6
                ? {
                    x: headPos.x + Math.sin(headingRad) * mouthOffset,
                    y: headPos.y - 0.13,
                    z: headPos.z + Math.cos(headingRad) * mouthOffset,
                    pitch: 74,
                    a: -man.a,
                    scale: Math.max(0.02, balloonSize),
                  }
                : HIDDEN_PLACE,
            );
          });
          const girlPaths = [
            [
              [-13, 1.2],
              [-0.6, 1.05],
              [13, 1.25],
            ],
            [
              [-14, 1.7],
              [-1.35, 1.45],
              [12.4, 1.75],
            ],
          ];
          const stopDistance = 12.5;
          const girlTime = cycleTime;
          passingGirls.forEach((girl, girlIndex) => {
            const stopTime = 1 + stopDistance / 1.35;
            const walked = girlTime < stopTime ? girlTime * 1.35 : girlTime < stopTime + 4.4 ? stopTime * 1.35 : (girlTime - 4.4) * 1.35;
            const isStopped = girlTime >= stopTime && girlTime < stopTime + 4.4;
            const distance = Math.min(walked, 40);
            const isWalking = walkAlongPath(girl, girlPaths[girlIndex], distance - 1.35);
            if (distance - 1.35 >= 26) {
              girl.at(13 + girlIndex, -60, 0);
            }
            if (isStopped || !isWalking) {
              const refusing = isStopped ? rampUpDown(girlTime, stopTime + 0.6, stopTime + 1, stopTime + 3.4, stopTime + 3.9) : 0;
              girl.at(girl.x, girl.z, isStopped ? (girlIndex ? 160 : 172) : 90).pose({
                ...idleSwayPose(cycleTime, girlIndex),
                head: [0, (girlIndex ? 20 : 26) * refusing * Math.sin(cycleTime * 7), 0],
                torso: [-5 * refusing, 0, 0],
                ...(girlIndex
                  ? {
                      rightGrip: gripLibrary.crossedArmRight,
                      leftGrip: gripLibrary.crossedArmLeft,
                    }
                  : {
                      rightGrip: {
                        ...raisedPalmGrip,
                        w: Math.max(0.01, refusing),
                      },
                    }),
              });
            } else {
              girl.pose(makeWalkPose((distance + girlIndex * 0.4) / walkCycleLength, 0.95));
            }
            passingGirls[girlIndex].stopTime = stopTime;
          });
          const sayAbove = (speaker, speech, opacity) => {
            const headPos = speaker.head();
            speech.show(headPos.x, headPos.y + 0.3, headPos.z + 0.1, opacity);
          };
          const firstStopTime = passingGirls[0].stopTime;
          const isAudible = hasPoliceRaid || isPlayerWithin(scene, 15) ? 1 : 0;
          sayAbove(sellers[0], speeches[0], isAudible * rampUpDown(cycleTime, 1, 1.3, 4, 4.3));
          sayAbove(
            sellers[0],
            speeches[1],
            isAudible * rampUpDown(cycleTime, firstStopTime + 0.1, firstStopTime + 0.3, firstStopTime + 1.5, firstStopTime + 1.7),
          );
          sayAbove(
            passingGirls[0],
            speeches[2],
            isAudible * rampUpDown(cycleTime, firstStopTime + 1.3, firstStopTime + 1.5, firstStopTime + 3.4, firstStopTime + 3.6),
          );
          sayAbove(buyers[0].man, speeches[3], isAudible * rampUpDown(cycleTime, 6.2, 6.5, 8.9, 9.2));
          sayAbove(buyers[1].man, speeches[4], isAudible * rampUpDown(cycleTime, 15.8, 16.1, 18.6, 18.9));
          if (hasPoliceRaid) {
            sayAbove(sellers[1], speeches[5], rampUpDown(cycleTime, 22.2, 22.4, 24, 24.3));
            sayAbove(police[0], speeches[6], rampUpDown(cycleTime, 25, 25.2, 27.8, 28));
            sayAbove(buyers[2].man, speeches[7], rampUpDown(cycleTime, 28.6, 28.9, 33, 33.3));
            police.forEach((officer, officerIndex) => {
              const runDistance = (cycleTime - 22.8 - officerIndex * 0.35) * 4.1;
              if (cycleTime < 22.8 || cycleTime > 36.4) {
                officer.at(12 + officerIndex, -60, 0);
              } else if (runDistance < 17 - officerIndex * 1.2) {
                officer.at(15 - runDistance, 1.45 + officerIndex * 0.25, -90).pose(runPose(runDistance / 2.4));
              } else {
                officer
                  .at(-2 + officerIndex * 1.2, 1.45 + officerIndex * 0.25, officerIndex ? -165 : 170)
                  .pose(officerIndex ? namedPoses.crossed : namedPoses.belt);
              }
            });
            looseBalloons.forEach((balloon, balloonIndex) => {
              const riseTime = cycleTime - 23.1 - balloonIndex * 0.25;
              balloon.set(
                riseTime > 0 && riseTime < 13
                  ? {
                      x: -1 + balloonIndex * 0.8 + 0.5 * Math.sin(riseTime + balloonIndex),
                      y: 1.4 + riseTime * 1.5,
                      z: -0.4 + 0.3 * Math.cos(riseTime * 0.8 + balloonIndex),
                    }
                  : HIDDEN_PLACE,
              );
            });
          }
        },
      };
    },
  });

addBalloonScene('sharik', -78, 1.3, 1, 'Шарик будешь?', 'Гелия хватило на всех. Голоса вернутся к утру, ноги чуть позже.', [
  `\u0428\u0430\u0440\u0438\u043A \u0431\u0443\u0434\u0435\u0448\u044C?
\u0413\u0435\u043B\u0438\u0439, \u0447\u0438\u0441\u0442\u044B\u0439!`,
  'Девушки, шарик?',
  `\u041D\u0435\u0442, \u0441\u043F\u0430\u0441\u0438\u0431\u043E.
\u041D\u0430\u043C \u0437\u0430\u0432\u0442\u0440\u0430 \u0436\u0438\u0442\u044C`,
  `\u041F\u0438-\u043F\u0438-\u043F\u0438!
\u042F \u0442\u0435\u043F\u0435\u0440\u044C \u0447\u0430\u0439\u043D\u0438\u043A`,
  `\u0423 \u043C\u0435\u043D\u044F \u0431\u044B\u043B \u0431\u0430\u0441.
\u0411\u044B\u043B \u0436\u0435?`,
  'Атас, бобик!',
  `\u0413\u0440\u0430\u0436\u0434\u0430\u043D\u0435, \u0447\u044C\u0438
\u0448\u0430\u0440\u0438\u043A\u0438 \u0443\u043B\u0435\u0442\u0435\u043B\u0438?`,
  `\u041D\u043E\u0433\u0438 \u0443\u0448\u043B\u0438
\u0431\u0435\u0437 \u043C\u0435\u043D\u044F`,
]);

addBalloonScene('sharik2', 76, 1.3, 0, 'Шарики у стены', 'Шарик предлагают каждому. Соглашаются почему-то одни парни.', [
  `\u0411\u0435\u0440\u0438 \u0448\u0430\u0440\u0438\u043A,
\u043F\u0435\u0440\u0432\u044B\u0439 \u0432 \u0434\u043E\u043B\u0433`,
  'Девчонки, шарик?',
  `\u041C\u044B \u0434\u044B\u0448\u0438\u043C
\u0432\u043E\u0437\u0434\u0443\u0445\u043E\u043C`,
  'Я комарик',
  `\u041C\u0430\u043C\u0430 \u043D\u0435 \u0443\u0437\u043D\u0430\u0435\u0442
\u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0443`,
]);

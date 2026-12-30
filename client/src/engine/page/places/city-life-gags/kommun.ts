import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  attachMeshToHand,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { cityLifePhase } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const kommunScene: Scene = {
  id: 'kommun',
  title: 'Коммуналка: восемь звонков',
  words: ['коммуналка', 'звонок', 'курьер', 'соседи', 'рубинштейна', 'пицца'],
  x: 1603.7,
  y: -968.5,
  yaw: 105,
  cameraView: [0.4, 7.6, 0.1, -1, 2],
  clear: 7,
  note: 'Ивановым один звонок, Петровым два. Курьеру хватило одного, чтобы познакомиться со всеми.',
  build(stage) {
    stage.mesh(
      {
        z: -1.15,
      },
      (doorway) => {
        doorway.box(-0.5, 0, 0, 2.5, 3.25, 0.2, linearColor('#cbbf9f'));
        doorway.box(-0.5, 0, 0.06, 1.7, 2.75, 0.12, [0.01, 0.008, 0.006, 0]);
        for (const side of [-1, 1]) {
          doorway.box(-0.5 + side * 0.98, 0, 0.12, 0.22, 2.9, 0.18, linearColor('#8a7a5a'));
        }
        doorway.box(-0.5, 2.75, 0.12, 2.2, 0.24, 0.2, linearColor('#8a7a5a'));
        doorway.box(-0.5, 0, 0.5, 2.3, 0.14, 0.9, linearColor('#8d8a84'));
      },
    );
    const doorLeaves = [-1, 1].map((side) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (leaf) => {
          leaf.box(-side * 0.42, 0.14, 0, 0.83, 2.58, 0.07, linearColor('#6a3420'));
          leaf.box(-side * 0.42, 0.4, 0.04, 0.6, 0.8, 0.02, linearColor('#7f4229'));
          leaf.box(-side * 0.42, 1.5, 0.04, 0.6, 0.95, 0.02, linearColor('#7f4229'));
          leaf.box(-side * 0.76, 1.2, 0.07, 0.05, 0.24, 0.06, linearColor('#c9a14a', 0.1));
        },
      );
      return bone;
    });
    const bellLabels = ['ИВАНОВЫ — 1', 'ПЕТРОВЫ — 2', 'СИДОРОВЫ — 3', 'КАЦ — 4', 'ТЁТЯ ЗИНА — 5', 'СТУДЕНТЫ — 6', 'БАРОН — 7', 'КОТ — 8'];
    const bellColors = ['#e8302a', '#f2c21a', '#2fae4e', '#1f7fe0', '#ff7ab0', '#b05cff', '#d8b050', '#f29a1e'];
    stage.mesh(
      {
        x: 1.72,
        z: -1.1,
      },
      (bellBoard) => {
        bellBoard.box(0, 0.75, 0, 1.5, 1.95, 0.08, linearColor('#6a4a30'));
        for (let i = 0; i < 8; i++) {
          const bellY = 2.45 - i * 0.225;
          bellBoard.cylinder(
            -0.58,
            bellY,
            0.06,
            [
              [0.075, -0.075],
              [0.075, 0.075],
            ],
            linearColor('#17181a'),
            12,
            1,
            0.3,
          );
          addSphereShape(bellBoard, -0.58, bellY, 0.1, 0.055, [...linearColor(bellColors[i]).slice(0, 3), 0.7], 8);
          addTubePath(
            bellBoard,
            [
              [-0.58, bellY + 0.05, 0.05],
              [-0.75 - 0.03 * i, bellY + 0.2, 0.05],
              [-0.95, 2.75 - 0.02 * i, 0.05],
              [-1.05, 2.9 + 0.02 * i, 0.05],
            ],
            0.012,
            linearColor(i % 2 ? '#17181a' : '#d8d4c8'),
            4,
          );
        }
      },
    );
    bellLabels.forEach((label, i) =>
      addSignPanel(
        stage,
        {
          x: 1.86,
          y: 2.36 - i * 0.225,
          z: -1.04,
        },
        1.1,
        0.19,
        label,
        {
          background: i % 3 == 1 ? '#f2e9c8' : '#ffffff',
          textColor: '#17181a',
          pixelsPerMeter: 110,
        },
      ),
    );
    const boxHoldPose = mirrorHandPose({
      handPoint: [-0.09, 1.13, 0.42],
      fingerDirection: [0.3, 0.05, 1],
      palmNormal: [0, 1, -0.05],
      elbowDirection: [-0.6, -1, -0.2],
    });
    const courier = stage.man({
      x: 1.2,
      z: 0.1,
      a: 160,
      top: '#f2a81e',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#f2a81e',
      height: 1.76,
    });
    stage.mesh(
      {
        man: courier,
        hold: 'back',
      },
      (courierBag) => courierBag.box(0, -0.3, -0.2, 0.5, 0.55, 0.38, linearColor('#f2a81e')),
    );
    const pizzaBone = stage.bone();
    stage.mesh(
      {
        bone: pizzaBone,
      },
      (pizzaBox) => {
        pizzaBox.box(0, 0, 0, 0.52, 0.07, 0.52, linearColor('#e8dcc0'));
        pizzaBox.box(0, 0.071, 0, 0.3, 0.004, 0.3, linearColor('#d8302a'));
      },
    );
    const tenantLooks: [string, number, number, HatKind, string][] = [
      ['#8a4a7a', 1, 2, 'none', '#d8d8d8'],
      ['#f2f2ee', 0, 0, 'none', '#3a2416'],
      ['#3f7f9a', 1, 2, 'none', '#c86a2a'],
      ['#7a1f2a', 0, 2, 'none', '#8a8f99'],
      ['#58a06a', 1, 2, 'beanie', '#d8d8d8'],
      ['#2f7fd0', 0, 0, 'hood', '#17120e'],
      ['#4a2f7a', 0, 2, 'top', '#17120e'],
    ];
    const tenants = tenantLooks.map(([topColor, isFemale, coat, hat, hairColor], i) =>
      stage.man({
        x: 0,
        z: -3,
        isFemale,
        top: topColor,
        coat,
        skirt: isFemale ? 2 : 0,
        skirtc: topColor,
        pants: i == 1 ? '#5a7fc0' : '#33363b',
        shoes: ['#ff7ab0', '#5a3a22', '#e8e8e0'][i % 3],
        hat,
        hatc: hat == 'beanie' ? '#ffffff' : '#17120e',
        hair: hairColor,
        height: 1.6 + 0.05 * ((i * 3) % 5),
        fat: i == 1 ? 0.8 : i == 4 ? 0.6 : 0,
        beard: i == 3 || i == 6,
        phone: i == 5 ? 1 : 0,
        rightHandPose: i == 2 || i == 5 ? 0 : 1,
      }),
    );
    attachMeshToHand(stage, tenants[0], 'R', (fryingPan) => {
      fryingPan.cylinder(
        0,
        -0.07,
        0,
        [
          [0.014, 0],
          [0.012, 0.26],
        ],
        linearColor('#5a3a22'),
        6,
      );
      addSphereShape(fryingPan, 0, 0.35, 0, 0.17, linearColor('#22242a', 0.1), 14, 1, 0.14, 1);
    });
    attachMeshToHand(stage, tenants[1], 'R', (toothbrush) => {
      toothbrush.box(0, -0.07, 0, 0.014, 0.2, 0.016, linearColor('#ff5a7a'));
      toothbrush.box(0, 0.1, 0.014, 0.014, 0.035, 0.02, linearColor('#ffffff'));
    });
    stage.mesh(
      {
        man: tenants[1],
        hold: 'back',
      },
      (towel) => towel.box(0.1, -0.42, 0.325, 0.16, 0.44, 0.025, linearColor('#ffffff')),
    );
    stage.mesh(
      {
        man: tenants[2],
        hold: 'head',
      },
      (curlers) => {
        for (let i = 0; i < 9; i++) {
          curlers.cylinder(
            ((i % 3) - 1) * 0.07,
            0.05 + ((i / 3) | 0) * 0.05,
            -0.05 * ((i / 3) | 0) + 0.02,
            [
              [0.036, 0],
              [0.036, 0.05],
            ],
            linearColor('#ff7ab0'),
            7,
          );
        }
      },
    );
    attachMeshToHand(stage, tenants[3], 'R', (papers) => {
      for (let i = 0; i < 2; i++) {
        papers.box(i * 0.01, -0.05 - 0.02 * i, 0.07, 0.005, 0.28, 0.2, linearColor('#f2f0e6'));
      }
    });
    attachMeshToHand(stage, tenants[4], 'R', (cane) => {
      cane.cylinder(
        0,
        -0.85,
        0,
        [
          [0.014, 0],
          [0.016, 0.86],
        ],
        linearColor('#8a5a30'),
        7,
      );
      cane.cylinder(
        0,
        -0.01,
        0,
        [
          [0.03, 0],
          [0.03, 0.05],
        ],
        linearColor('#5a3a22'),
        8,
      );
    });
    attachMeshToHand(stage, tenants[6], 'R', (wineGlass) =>
      wineGlass.cylinder(
        0,
        -0.13,
        0,
        [
          [0.05, 0],
          [0.012, 0.04],
          [0.012, 0.12],
          [0.06, 0.18],
          [0.055, 0.26],
        ],
        linearColor('#c8e0e8', 0.1),
        9,
      ),
    );
    const cat = createCat(
      stage,
      {
        x: -0.5,
        y: -3,
        z: -1,
        scale: 1.35,
      },
      '#d8782a',
      {
        stand: 1,
      },
    );
    const ringBubble = createThoughtSign(stage, 'Дзинь!', 1.5);
    const notOursBubble = createThoughtSign(stage, 'НЕ НАМ!', 2.1);
    const whoForBubble = createThoughtSign(stage, 'Кому-то?..', 1.9);
    const mineBubble = createThoughtSign(stage, 'Мне.', 1.2);
    const tenantSpots = [
      [-3.6, 0.9],
      [-2.7, 0.1],
      [2.5, 1.3],
      [-1.9, 1.2],
      [3.2, 0.5],
      [-1.2, 0.3],
      [-0.3, 1],
    ];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const doorOpen = smoothStepPose(time, 3, 3.4) * (1 - smoothStepPose(time, 26.2, 26.8));
        const isForCat = time > 19.6;
        doorLeaves.forEach((leaf, i) =>
          leaf.set({
            x: -0.5 + (i ? 0.85 : -0.85),
            z: -1.02,
            a: (i ? -1 : 1) * (100 * doorOpen + (doorOpen > 0.5 && time < 13 ? 6 * Math.sin(time * 14) : 0)),
          }),
        );
        tenants.forEach((tenant, i) => {
          const startTime = 3.3 + i * 1.25;
          const comeOut = cityLifePhase(
            time,
            startTime,
            startTime + 1.25 + 0.12 * vectorLength(tenantSpots[i][0] - -0.5, tenantSpots[i][1]),
          );
          const goBack = cityLifePhase(time, 22.6 + i * 0.28, 24.4 + i * 0.28);
          const doorPoint = [-0.5, -1.75];
          const spot = tenantSpots[i];
          if (comeOut <= 0 || goBack >= 1) {
            tenant.at(-0.5, -3.2, 0).pose(namedPoses.relax);
            return;
          }
          const progress = goBack > 0 ? 1 - goBack : comeOut;
          const cornerPoint = [-0.5 + 0.02 * i, -0.35];
          const toCornerLength = vectorLength(cornerPoint[0] - doorPoint[0], cornerPoint[1] - doorPoint[1]);
          const toSpotLength = vectorLength(spot[0] - cornerPoint[0], spot[1] - cornerPoint[1]);
          const walked = progress * (toCornerLength + toSpotLength);
          let x;
          let z;
          let heading;
          if (walked < toCornerLength) {
            x = lerp(doorPoint[0], cornerPoint[0], walked / toCornerLength);
            z = lerp(doorPoint[1], cornerPoint[1], walked / toCornerLength);
            heading = 0;
          } else {
            const t = (walked - toCornerLength) / toSpotLength;
            x = lerp(cornerPoint[0], spot[0], t);
            z = lerp(cornerPoint[1], spot[1], t);
            heading = Math.atan2(spot[0] - cornerPoint[0], spot[1] - cornerPoint[1]) / DEGREE;
          }
          if (comeOut < 1 || goBack > 0) {
            tenant.at(x, z, goBack > 0 ? heading + 180 : heading).pose(makeWalkPose(walked / walkCycleLength, 1.2));
            return;
          }
          const shouting = Math.max(
            rampUpDown(time, startTime + 1.6, startTime + 1.9, startTime + 3, startTime + 3.4),
            rampUpDown(time, 15.4, 15.7, 17.4, 17.8),
          );
          const faceHeading =
            Math.atan2((isForCat ? cat.placement.x! : courier.x) - x, (isForCat ? cat.placement.z! : courier.z) - z) / DEGREE;
          tenant.at(x, z, faceHeading).pose(
            blendPoses(
              {
                ...namedPoses.relax,
                rightGrip: i == 5 ? handPoses.phoneReadGrip : i == 4 ? makeHandPose('R', [-0.27, 0.9, 0.24]) : handPoses.holdCup,
                head: [isForCat ? 16 : 0, 8 * Math.sin(time * 1.5 + i), 0],
              },
              {
                rightArm: [110 + 34 * Math.sin(time * 13 + i), 14, 0],
                rightElbow: 30,
                leftGrip: mirrorHandPose(handPoses.handOnHip),
                torso: [12, 0, 5 * Math.sin(time * 11 + i)],
                head: [-6, 14 * Math.sin(time * 12 + i), 0],
              },
              shouting,
            ),
          );
        });
        const ringing = rampUpDown(time, 1.2, 1.6, 2.5, 2.8);
        const stepOut = smoothStepPose(time, 4, 8) * (1 - smoothStepPose(time, 22, 23));
        const handOver = smoothStepPose(time, 19.2, 19.7);
        courier
          .at(lerp(1.2, 0.55, stepOut), lerp(-0.15, 1.9, stepOut) * 0.62 + 0.5 * stepOut, lerp(150, -150, smoothStepPose(time, 3.4, 4)) - 0)
          .pose(
            blendPoses(
              blendPoses(
                {
                  ...namedPoses.relax,
                  leftGrip: boxHoldPose,
                  head: [0, time > 4 && time < 18 ? 26 * Math.sin(time * 2.6) : 0, 0],
                },
                {
                  leftGrip: boxHoldPose,
                  rightArm: [104, -24, 0],
                  rightElbow: 8,
                  head: [-10, 0, 0],
                },
                ringing,
              ),
              {
                leftGrip: boxHoldPose,
                rightGrip: handPoses.stopHand,
                torso: [-12, 0, 0],
                head: [-8, 26 * Math.sin(time * 5), 0],
              },
              rampUpDown(time, 6, 7, 18, 18.8),
            ),
          );
        const catOut = cityLifePhase(time, 16.6, 19);
        const catBack = cityLifePhase(time, 20, 22.6);
        const catX = lerp(-0.5, -0.15, catOut > 0 ? (catBack > 0 ? 1 - catBack : catOut) : 0);
        const catZ = lerp(-1.9, 2.1, catBack > 0 ? 1 - catBack : catOut);
        const isCatWalking = (catOut > 0 && catOut < 1) || (catBack > 0 && catBack < 1);
        cat.set(
          {
            x: catX,
            y: catOut > 0 && catBack < 1 ? 0.02 + (isCatWalking ? 0.04 * Math.abs(Math.sin(time * 12)) : 0) : -3,
            z: catZ,
            a: catBack > 0 ? Math.atan2(-0.5 + 0.15, -4) / DEGREE : 18,
          },
          isCatWalking ? 6 * Math.sin(time * 9) : 0,
          30 * Math.sin(time * 3),
          isForCat ? 10 : -10,
        );
        const hand = courier.hand('L');
        pizzaBone.set(
          handOver > 0.99
            ? catBack < 1 && time < 22.8
              ? {
                  x: catX,
                  y: 0.88 + (isCatWalking ? 0.03 * Math.sin(time * 12) : 0),
                  z: catZ + (catBack > 0 ? -0.3 : 0.3),
                  roll: 4 * Math.sin(time * 10),
                }
              : HIDDEN_PLACE
            : {
                x: lerp(hand.x, catX, handOver),
                y: lerp(hand.y + 0.03, 0.86, handOver),
                z: lerp(hand.z, catZ + 0.3, handOver),
                a: -courier.a,
              },
        );
        if (time > 26.4) {
          pizzaBone.set({
            x: hand.x,
            y: hand.y + 0.03,
            z: hand.z,
            a: -courier.a,
          });
        }
        ringBubble.show(1.7, 2.75, -0.6, ringing * (1 + 0.1 * Math.sin(time * 40)));
        const speakerIndex = Math.floor((time - 4.8) / 1.25);
        notOursBubble.show(
          speakerIndex >= 0 && speakerIndex < 7 ? tenantSpots[speakerIndex][0] : 0,
          2.15 + (time > 15 ? 0.5 : 0),
          (speakerIndex >= 0 && speakerIndex < 7 ? tenantSpots[speakerIndex][1] : 0) + 0.3,
          Math.max(
            speakerIndex >= 0 && speakerIndex < 7 ? rampUpDown((time - 4.8) % 1.25, 0.1, 0.28, 1, 1.2) : 0,
            1.5 * rampUpDown(time, 15.4, 15.7, 17.2, 17.5),
          ),
        );
        whoForBubble.show(0.7, 2.2, 1.2, rampUpDown(time, 13.4, 13.7, 15.1, 15.3));
        mineBubble.show(catX + 0.1, 1.25, catZ + 0.3, 1.35 * rampUpDown(time, 18.9, 19.1, 21.4, 21.8));
      },
    };
  },
};

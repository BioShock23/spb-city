import { toLinearRgb } from '../../people/pose.ts';
import {
  HIDDEN_PLACE,
  createThoughtSign,
  linearColor,
  loopTime,
  poseWithHands,
  rampUpDown,
  slantedShaft,
  slantedShaftHands,
  tossInArc,
} from '../scene-kit.ts';
import { addBroom, createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const catsScene: Scene = {
  id: 'cats',
  title: 'Коты Малой Садовой',
  words: ['кот елисей', 'кошка василиса', 'елисей', 'василиса', 'малая садовая', 'монетка'],
  x: 1220,
  y: -499.3,
  yaw: 283.8,
  cameraView: [0.8, 6.8, 0, -3, 12],
  clear: 8,
  note: 'Елисей и Василиса, живут на карнизах с 2000 года. Монетка не упала, значит, желание приняли в работу.',
  build(stage) {
    const boostColor = (hexColor: string, gain: number) => toLinearRgb(hexColor).map((channel) => channel * gain);
    const buildLedge = (painter: PropShape, ledgeWidth: number) => {
      painter.box(0, -0.16, 0, ledgeWidth, 0.16, 0.75, linearColor(boostColor('#e6dfce', 2)));
      painter.box(0, -0.26, -0.08, ledgeWidth * 0.92, 0.1, 0.55, linearColor(boostColor('#d2c9b4', 1.8)));
      for (const side of [-1, 1]) {
        painter.box(side * ledgeWidth * 0.38, -0.62, -0.15, 0.14, 0.4, 0.4, linearColor(boostColor('#d2c9b4', 1.8)), 0.4);
      }
    };
    stage.mesh(
      {
        x: 0,
        y: 3.9,
        z: -2.55,
      },
      (painter) => buildLedge(painter, 3.4),
    );
    const eliseiCat = createCat(
      stage,
      {
        x: 0,
        y: 3.9,
        z: -2.55 + 0.05,
        scale: 2.1,
      },
      boostColor('#e08a2c', 2.3),
      {
        belly: boostColor('#ffe9c4', 2),
      },
    );
    const coinGold = linearColor(boostColor('#ffd040', 2.2), 0.1);
    stage.mesh(
      {
        y: 3.9,
        z: -2.55,
      },
      (painter) => {
        for (let i = 0; i < 30; i++) {
          painter.cylinder(
            -1.5 + (((i * 47) % 100) / 100) * 3,
            0.003 + 0.014 * (i % 3),
            0.05 + (((i * 31) % 100) / 100) * 0.28,
            [
              [0, 0],
              [0.055, 0],
              [0.055, 0.014],
              [0, 0.014],
            ],
            coinGold,
            7,
          );
        }
      },
    );
    const vasilisaZ = 19.9;
    stage.mesh(
      {
        x: 3,
        y: 3.9,
        z: vasilisaZ - 2.62,
        a: 180,
      },
      (painter) => buildLedge(painter, 4.2),
    );
    const vasilisaCat = createCat(
      stage,
      {
        x: 3,
        y: 3.9,
        z: vasilisaZ - 2.7,
        a: 180,
        scale: 1.6,
      },
      boostColor('#a4abb8', 1.7),
      {
        stand: 1,
        belly: boostColor('#d0d6e0', 1.6),
      },
    );
    const throwers = ([
      ['#c0304a', 1, -2.3, 0.2],
      ['#1f5fb5', 0, -1, 0.7],
      ['#1d8a5a', 0, 1.1, 0.6],
      ['#e0a81e', 1, 2.3, 0.1],
    ] as [string, number, number, number][]).map(([shirtColor, isWoman, spotX, spotZ], i) =>
      stage.man({
        x: spotX,
        z: spotZ,
        a: 180 + spotX * 8,
        isFemale: isWoman,
        top: boostColor(shirtColor, 1.9),
        skin: boostColor('#d8a888', 1.5),
        pants: '#3a4258',
        skirt: i == 3 ? 1 : 0,
        hat: ([, 'cap', 'none', 'none'] as const)[i],
        hatc: '#22252e',
        long: i == 0,
        hair: ['#5a3018', '#2a1a10', '#8a5a2a', '#d8b060'][i],
        height: isWoman ? 1.64 : 1.76,
      }),
    );
    const janitor = stage.man({
      x: 3.6,
      z: -0.5,
      a: -60,
      top: '#4a5560',
      vest: '#ff6a13',
      stripe: '#e8e8e0',
      pants: '#2b3038',
      hat: 'cap',
      hatc: '#2b3038',
      beard: 1,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const broomBone = stage.bone();
    stage.mesh(
      {
        bone: broomBone,
      },
      (painter) => addBroom(painter),
    );
    stage.mesh(
      {
        x: 2.75,
        z: -0.95,
      },
      (painter) => {
        for (let i = 0; i < 14; i++) {
          painter.cylinder(
            Math.cos(i * 2.4) * 0.05 * (i % 6),
            0.01 + 0.012 * (i % 4),
            Math.sin(i * 2.4) * 0.05 * (i % 6),
            [
              [0, 0],
              [0.05, 0],
              [0.05, 0.012],
              [0, 0.012],
            ],
            coinGold,
            7,
          );
        }
      },
    );
    const coins: Bone[] = [];
    for (let i = 0; i < 8; i++) {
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
              [0, -0.012],
              [0.075, -0.012],
              [0.075, 0.012],
              [0, 0.012],
            ],
            coinGold,
            10,
          ),
      );
      coins.push(coinBone);
    }
    const clinkBubble = createThoughtSign(stage, 'Дзынь!', 1.5);
    const landedBubble = createThoughtSign(stage, 'Легла!', 1.5);
    const meowBubble = createThoughtSign(stage, 'Мяу. Принято', 2.3);
    return {
      tick(time: number) {
        time = loopTime(time, 18);
        const sceneTime = Math.max(0, time);
        const celebration = smoothStepPose(sceneTime, 8.6, 9) * (1 - smoothStepPose(sceneTime, 16.5, 17.5));
        throwers.forEach((thrower, i) => {
          const throwPhase = (sceneTime + 3 - i * 0.75) % 3;
          const isSecondThrower = i == 1;
          const isThrowing = sceneTime < 8.6 || (isSecondThrower && sceneTime < 8.6);
          const windUp = isThrowing ? rampUpDown(throwPhase, 0.3, 0.9, 1, 1.15) : 0;
          const followThrough = isThrowing ? rampUpDown(throwPhase, 1.05, 1.2, 1.5, 2) : 0;
          let pose = blendPoses(
            blendPoses(
              {
                ...namedPoses.up,
                leftArm: [8, 8, 0],
                rightArm: [8, 8, 0],
              },
              {
                ...namedPoses.up,
                rightArm: [-50, 16, 0],
                rightElbow: 80,
                torso: [4, 18, 0],
              },
              windUp,
            ),
            {
              ...namedPoses.up,
              rightArm: [150, 8, 0],
              rightElbow: 6,
              torso: [-6, -14, 0],
            },
            followThrough,
          );
          pose = blendPoses(
            pose,
            {
              ...namedPoses.hands,
              head: [-30, 0, 0],
            },
            celebration,
          );
          thrower.pose(pose);
          if (celebration > 0.5 && i % 2) {
            thrower.currentPose.dy = 0;
          }
          const jumpHeight = celebration > 0.5 ? Math.abs(Math.sin(sceneTime * 6 + i)) * 0.16 : 0;
          thrower.y = jumpHeight + stage.ground(thrower.x, thrower.z);
          thrower.pose(pose);
        });
        coins.forEach((coin, i) => {
          const throwerIndex = i % 4;
          const flightLeg = Math.floor(i / 4);
          const throwClock = sceneTime + 3 - throwerIndex * 0.75;
          const round = Math.floor(throwClock / 3);
          const flightTime = throwClock - round * 3 - 1.15;
          const throwerX = [-2.3, -1, 1.1, 2.3][throwerIndex];
          const isLuckyCoin = round == 3 && throwerIndex == 1;
          if (sceneTime > 9.9 || (throwClock < 3 && sceneTime < 0.2)) {
            coin.set(isLuckyCoin ? {} : HIDDEN_PLACE);
            return coin.set(HIDDEN_PLACE);
          }
          if (flightLeg == 0) {
            tossInArc(coin, [throwerX, 1.95, -0.3], [throwerX * 0.4, 3.9 + 0.35, -2.55 + 0.42], flightTime / 0.75, 0.35, {
              pitch: flightTime * 1100,
            });
          } else {
            tossInArc(coin, [throwerX * 0.4, 3.9 + 0.35, -2.55 + 0.42], [throwerX * 0.7, 0.05, -1.2], (flightTime - 0.75) / 0.7, 0.18, {
              pitch: flightTime * 900,
            });
          }
        });
        if (sceneTime > 8.7 && sceneTime < 17.5) {
          coins[1].set({
            x: -0.75,
            y: 3.9 + 0.06 + Math.abs(Math.sin((sceneTime - 8.7) * 9)) * Math.max(0, 0.35 - (sceneTime - 8.7) * 0.35),
            z: -2.55 + 0.3,
            pitch: sceneTime < 9.7 ? sceneTime * 600 : 0,
            scale: 1.8,
          });
        }
        const catHeadLift = celebration * 46;
        eliseiCat.set(
          {},
          catHeadLift - 10 * Math.sin(sceneTime * 0.8) * (1 - celebration),
          20 * Math.sin(sceneTime * 1.6),
          -26 + celebration * 4,
        );
        const vasilisaX = 3 + 1.1 * Math.sin(sceneTime * 0.35);
        vasilisaCat.set(
          {
            x: vasilisaX,
            a: 180 + (Math.cos(sceneTime * 0.35) > 0 ? -90 : 90),
          },
          0,
          15 * Math.sin(sceneTime * 2),
        );
        {
          const sweepSwing = Math.sin(sceneTime * 2.5);
          janitor.pose(
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [12, -8 * sweepSwing, 0],
                head: [20, 0, 0],
              },
              ...slantedShaftHands(sweepSwing),
            ),
          );
          slantedShaft(sweepSwing).set(broomBone, janitor);
        }
        clinkBubble.show(-0.3, 3.9 + 1.25, -2.55 + 0.6, rampUpDown(sceneTime, 2, 2.1, 2.8, 3) + rampUpDown(sceneTime, 5, 5.1, 5.8, 6));
        landedBubble.show(-1, 2.15, 0.9, rampUpDown(sceneTime, 9, 9.3, 11.4, 11.7));
        meowBubble.show(0.5, 3.9 + 1.35, -2.55 + 0.6, rampUpDown(sceneTime, 12, 12.3, 15.6, 16));
      },
    };
  },
};

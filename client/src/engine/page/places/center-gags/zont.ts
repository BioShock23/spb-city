// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createUmbrella, getPhase, seededNoise } from './kit.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const zontScene: Scene = {
  id: 'zont',
  title: 'Кладбище зонтов',
  words: ['зонт', 'ветер', 'фонтанка', 'урна', 'погода', 'сломанный зонт'],
  x: 1470.2,
  y: -102.1,
  yaw: 235,
  cameraView: [0.2, 8.4, 0.1, -1, 2],
  clear: 8,
  note: 'Средний срок жизни зонта на Фонтанке — один мост. Дальше его встречает урна.',
  build(stage) {
    stage.mesh(
      {
        x: -3.3,
        z: -0.6,
      },
      (bin) => {
        bin.cylinder(
          0,
          0,
          0,
          [
            [0.42, 0],
            [0.5, 0.85],
            [0.53, 0.85],
            [0.53, 0.93],
            [0.44, 0.93],
            [0.4, 0.3],
          ],
          linearColor('#2f4a3a'),
          18,
        );
      },
    );
    const colors = ['#c8281e', '#1f5fb5', '#17181a', '#f2c21a', '#8a4fd0', '#17181a', '#2fae6e'];
    colors.forEach((color, i) => {
      const umbrella = createUmbrella(stage, color, i != 2);
      const angle = (i / 7) * 2 * Math.PI;
      umbrella.set({
        x: -3.3 + Math.cos(angle) * (i < 5 ? 0.22 : 0.95),
        y: i < 5 ? 0.5 : 0.12,
        z: -0.6 + Math.sin(angle) * (i < 5 ? 0.22 : 0.6),
        roll: -Math.cos(angle) * (i < 5 ? 28 : 76),
        pitch: Math.sin(angle) * (i < 5 ? 28 : 76),
        a: i * 50,
        scale: 0.95,
      });
    });
    addSignPanel(
      stage,
      {
        x: -4.1,
        y: 1.55,
        z: -1.4,
        a: 8,
      },
      1.9,
      0.95,
      `\u0417\u0414\u0415\u0421\u042C \u041B\u0415\u0416\u0410\u0422
\u041D\u0410\u0428\u0418 \u0417\u041E\u041D\u0422\u042B`,
      {
        background: '#d8d4ca',
        edge: '#6a6860',
      },
    );
    stage.mesh(
      {
        x: -4.1,
        z: -1.46,
        a: 8,
      },
      (signPost) => signPost.box(0, 0, 0, 0.1, 1.6, 0.06, linearColor('#6a6860')),
    );
    stage.mesh(
      {
        x: 3.7,
        z: -0.9,
        a: -10,
      },
      (stall) => {
        stall.box(0, 0.75, 0, 1.7, 0.06, 0.7, linearColor('#c8b48a'));
        for (const sideX of [-1, 1]) {
          for (const sideZ of [-1, 1]) {
            stall.box(sideX * 0.75, 0, sideZ * 0.28, 0.05, 0.75, 0.05, linearColor('#6a4a30'));
          }
        }
        for (let i = 0; i < 7; i++) {
          stall.cylinder(
            -0.6 + i * 0.2,
            0.81,
            -0.05,
            [
              [0.03, 0],
              [0.05, 0.3],
              [0.012, 0.36],
              [0.012, 0.5],
            ],
            linearColor(colors[i]),
            7,
          );
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 3.7,
        y: 0.12,
        z: -0.5,
        a: -10,
      },
      1.6,
      0.6,
      'ЗОНТЫ 300 ₽',
      {
        background: '#f6c915',
        edge: '#17181a',
      },
    );
    const vendor = stage.man({
      x: 3.7,
      z: -1.6,
      a: -10,
      top: '#e0c020',
      coat: 1,
      hat: 'hood',
      hatc: '#e0c020',
      fat: 0.4,
      beard: 1,
    });
    const walker = stage.man({
      x: 2.4,
      z: 0.3,
      a: -90,
      top: '#7a5a3a',
      coat: 1,
      pants: '#23262e',
      hair: '#3a2416',
      rightHandPose: 1,
      leftHandPose: 1,
      height: 1.78,
    });
    const wholeUmbrella = createUmbrella(stage, '#e0303a', 0);
    const brokenUmbrella = createUmbrella(stage, '#e0303a', 1);
    const debris: Bone[] = [];
    for (let i = 0; i < 16; i++) {
      const debrisBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: debrisBone,
        },
        (scrap) => {
          const kind = i % 4;
          if (kind < 2) {
            addTubePath(
              scrap,
              [
                [-0.9, 0, 0],
                [-0.3, 0.05, 0],
                [0.4, -0.03, 0],
                [0.9, 0.02, 0],
              ],
              [0.004, 0.018, 0.016, 0.004],
              linearColor('#ffffff', 2),
              4,
            );
          } else {
            scrap.box(0, 0, 0, 0.14, 0.01, 0.1, linearColor(kind == 2 ? '#c8802a' : '#a8a02a'));
          }
        },
      );
      debris.push(debrisBone);
    }
    const windproofBubble = createThoughtSign(stage, 'Непродуваемый!', 2.7);
    const strongerBubble = createThoughtSign(
      stage,
      `\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439
\u0431\u044B\u043B \u0441\u0438\u043B\u044C\u043D\u0435\u0435`,
      2.6,
    );
    const anotherBubble = createThoughtSign(stage, 'Ещё один?', 2.1);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 25);
        const time = Math.max(0, clock);
        const walkIn = getPhase(time, 1.8, 4.6);
        const wind = rampUpDown(time, 4.2, 5.2, 12, 12.8);
        const isStormy = time > 7 && time < 19;
        const gust = rampUpDown(time, 7.6, 8.8, 10.6, 11.4);
        const walkToBin = getPhase(time, 13, 14.6);
        const walkAway = getPhase(time, 17, 21.4);
        const walkerX =
          walkAway > 0
            ? lerp(-2.4, 2.4, walkAway)
            : walkToBin > 0
              ? lerp(-0.9, -2.4, walkToBin)
              : lerp(2.4, -0.6, walkIn) -
                0 +
                lerp(0, -0.3, clampUnit((time - 5) / 6)) * (walkIn >= 1 ? 1 : 0) +
                0.9 * gust * Math.sin((time - 7.6) * 0.9);
        const walkerZ = 0.3;
        const isWalking = (walkIn > 0 && walkIn < 1) || (walkToBin > 0 && walkToBin < 1) || (walkAway > 0 && walkAway < 1);
        const liftHeight = gust * 1.15 + gust * 0.12 * Math.sin(time * 7);
        const leanDirection = [0, 0.62, 0.78];
        const strugglePose = {
          rightGrip: makeHandPose('R', [-0.02, 1.46, 0.48], leanDirection),
          leftGrip: makeHandPose('L', [-0.02, 1.35, 0.34], leanDirection),
          tilt: -14 + 5 * Math.sin(time * 9),
          head: [-16, 0, 0],
          leftLeg: [34, 5],
          rightLeg: [8, 5],
          leftKnee: 10,
          rightKnee: 18,
        };
        const flyingPose = {
          rightGrip: makeHandPose('R', [-0.02, 1.95, 0.1], [0, 1, 0.1]),
          leftGrip: makeHandPose('L', [0, 1.81, 0.09], [0, 1, 0.1]),
          tilt: 26,
          head: [-20, 0, 0],
          leftLeg: [-10 + 26 * Math.sin(time * 10), 6],
          rightLeg: [-10 - 26 * Math.sin(time * 10), 6],
          leftKnee: 30,
          rightKnee: 30,
          free: 1,
        };
        const carryPose = {
          rightGrip: handPoses.umbrellaGrip,
        };
        const throwing = rampUpDown(time, 14.7, 15.2, 15.6, 16.1);
        walker.at(walkerX, walkerZ, walkAway > 0 && walkAway < 1 ? 90 : walkAway >= 1 ? 165 : -90, liftHeight);
        let walkerPose = isWalking
          ? makeWalkPose((walkIn * 3 + walkToBin * 1.5 + walkAway * 4.8) / walkCycleLength, 0.95)
          : namedPoses.relax;
        if (time < 4.6) {
          walkerPose = {
            ...walkerPose,
            ...carryPose,
          };
        }
        walkerPose = blendPoses(walkerPose, strugglePose, wind * (1 - gust));
        walkerPose = blendPoses(walkerPose, flyingPose, gust);
        if (time > 12.8 && time < 15.2) {
          walkerPose = {
            ...walkerPose,
            ...carryPose,
          };
        }
        walker.pose(
          blendPoses(
            walkerPose,
            {
              rightArm: [130, 0, 0],
              rightElbow: 20,
              torso: [24, 0, 0],
              head: [20, 0, 0],
            },
            throwing,
          ),
        );
        const hand = walker.hand('R');
        const umbrellaShake = 6 * Math.sin(time * 11) * wind * (1 - gust);
        if (time < 7 || time > 21.8) {
          setBoneToHand(wholeUmbrella, walker, 'R', {
            y: 0.04,
            roll: umbrellaShake,
            scale: time > 21.8 ? smoothStepPose(time, 21.8, 22.2) + 0.001 : 1,
          });
          brokenUmbrella.set(HIDDEN_PLACE);
        } else {
          wholeUmbrella.set(HIDDEN_PLACE);
          const flight = clampUnit((time - 15.3) / 0.6);
          if (time < 15.3) {
            setBoneToHand(brokenUmbrella, walker, 'R', {
              y: 0.04,
              roll: umbrellaShake,
              a: gust * time * 200,
            });
          } else {
            brokenUmbrella.set(
              flight < 1
                ? {
                    x: lerp(hand.x, -3.3, flight),
                    y: 1.5 + 0.6 * flight * (1 - flight) * 4 - 0.8 * flight,
                    z: lerp(hand.z, -0.6, flight),
                    roll: flight * 160,
                  }
                : {
                    x: -3.25,
                    y: 0.62,
                    z: -0.55,
                    roll: 18,
                    a: 40,
                  },
            );
          }
        }
        debris.forEach((bone, i) => {
          const t = (time * (1 + 0.3 * seededNoise(i)) + seededNoise(i + 30)) % 1;
          bone.set(
            wind > 0.2
              ? {
                  x: 5 - t * 11,
                  y: 0.4 + 2.6 * seededNoise(i + 60) + 0.2 * Math.sin(t * 9 + i),
                  z: -1.6 + 3 * seededNoise(i + 90),
                  roll: i % 4 < 2 ? 0 : time * 500,
                  a: i % 4 < 2 ? 0 : time * 300,
                  scale: wind * (i % 4 < 2 ? 1 : 1.3),
                }
              : HIDDEN_PLACE,
          );
        });
        const offering = Math.max(rampUpDown(time, 0.3, 0.6, 1.4, 1.8), rampUpDown(time, 21.4, 21.8, 23.6, 24));
        vendor.pose(
          blendPoses(
            {
              ...namedPoses.belt,
              head: [0, 8 * Math.sin(time), 0],
            },
            {
              rightGrip: handPoses.showHand,
              torso: [6, 0, 0],
            },
            offering,
          ),
        );
        windproofBubble.show(3.5, 2.05, -1.1, rampUpDown(time, 0.6, 0.9, 4.2, 4.5));
        strongerBubble.show(-2.3, 2.15, 0.5, rampUpDown(time, 15.8, 16.1, 18.4, 18.7));
        anotherBubble.show(3.5, 2.05, -1.1, rampUpDown(time, 20, 20.3, 24, 24.4));
      },
    };
  },
};

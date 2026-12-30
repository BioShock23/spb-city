import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  attachMeshToHand,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
  shiftHandPose,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { cityLifeNoise, cityLifePhase } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const studio9Scene: Scene = {
  id: 'studio9',
  title: 'Студия 9 м² с видом на стену',
  words: ['студия', 'риэлтор', 'аренда', '9 метров', 'квартира', 'рубинштейна'],
  x: 1599.35,
  y: -1039.6,
  yaw: 285,
  cameraView: [-0.3, 7.4, 0.1, -1, 2],
  clear: 7,
  note: 'Евроремонт, тихие соседи, окно во двор-колодец. До двора четыре сантиметра.',
  build(stage) {
    const wallColor = linearColor('#a99a7a');
    stage.mesh(
      {
        x: 0.4,
        z: -1.1,
      },
      (room) => {
        room.box(0, 0, 0, 3.2, 0.12, 2, linearColor('#a8764a'));
        room.box(0, 0.1, -0.98, 3.2, 2.75, 0.08, wallColor);
        for (const side of [-1, 1]) {
          room.box((side * 3.2) / 2, 0, 0, 0.1, 2.75 + 0.1, 2, linearColor(side < 0 ? '#93866a' : '#9c8f72'));
        }
        room.box(0, 2.75, 0, 3.2 + 0.2, 0.16, 2.1, linearColor('#8a5a3a'));
        for (let i = 0; i < 8; i++) {
          for (let j = 0; j < 7; j++) {
            if ((i + j) % 2) {
              room.box(-1.4 + i * 0.4, 0.35 + j * 0.34, -0.935, 0.03, 0.12, 0.004, linearColor('#c86a6a'));
            }
          }
        }
        room.box(0, 2.75 - 0.32, 0.1, 0.03, 0.3, 0.03, linearColor('#17181a'));
        room.cylinder(
          0,
          2.75 - 0.5,
          0.1,
          [
            [0.2, 0],
            [0.05, 0.2],
          ],
          [1, 0.8, 0.4, 0.95],
          10,
        );
      },
    );
    stage.mesh(
      {
        x: 0.4,
        z: -1.98,
      },
      (courtWindow) => {
        courtWindow.box(0, 1.15, 0, 1.16, 1.1, 0.05, linearColor('#ffffff'));
        for (let row = 0; row < 6; row++) {
          for (let column = 0; column < 4; column++) {
            courtWindow.box(
              -0.4 + column * 0.27 + (row % 2 ? 0.06 : 0),
              1.24 + row * 0.155,
              0.035,
              0.24,
              0.135,
              0.02,
              linearColor((column + row) % 3 ? '#9a4a34' : '#863c2a'),
            );
          }
        }
        courtWindow.box(0, 1.2, 0.06, 0.04, 1, 0.02, linearColor('#ffffff'));
      },
    );
    addSignPanel(
      stage,
      {
        x: 0.4,
        y: 2.75 + 0.2,
        z: -0.08,
      },
      3.3,
      0.72,
      'СТУДИЯ 9 м²  45 000 ₽',
      {
        background: '#1d8a5a',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const bedBone = stage.bone();
    const stoveBone = stage.bone();
    const toiletBone = stage.bone();
    stage.mesh(
      {
        bone: bedBone,
      },
      (bed) => {
        bed.box(0, 0, 0, 0.14, 2.1, 1, linearColor('#7a4a2a'));
        bed.box(-0.12, 0.05, 0, 0.14, 2, 0.95, linearColor('#f2f0ea'));
        bed.box(-0.22, 1.6, 0, 0.1, 0.38, 0.7, linearColor('#8fb0e0'));
        bed.box(-0.2, 0.05, 0, 0.05, 1.4, 0.97, linearColor('#c8405a'));
      },
    );
    stage.mesh(
      {
        bone: stoveBone,
      },
      (stove) => {
        stove.box(0, 0, 0, 0.14, 1, 1, linearColor('#d8d4ca'));
        stove.box(0.1, 0.1, 0, 0.08, 0.8, 0.9, linearColor('#2a2c30', 0.1));
        for (const [burnerY, burnerZ] of [
          [0.3, -0.22],
          [0.7, -0.22],
          [0.3, 0.22],
          [0.7, 0.22],
        ]) {
          stove.cylinder(
            0.15,
            burnerY,
            burnerZ,
            [
              [0, -0.1],
              [0.1, -0.1],
              [0.1, 0.1],
            ],
            linearColor('#e8502a', 0.7),
            10,
            0.2,
            1,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: toiletBone,
      },
      (toilet) => {
        toilet.cylinder(
          0,
          0,
          0.2,
          [
            [0.13, 0],
            [0.12, 0.2],
            [0.22, 0.4],
            [0.22, 0.46],
            [0.15, 0.46],
            [0.1, 0.3],
          ],
          linearColor('#ffffff', 0.1),
          14,
        );
        toilet.box(0, 0.35, -0.06, 0.42, 0.5, 0.18, linearColor('#ffffff', 0.1));
      },
    );
    const realtor = stage.man({
      x: -2.2,
      z: 0.4,
      a: 60,
      top: '#20305a',
      pants: '#20305a',
      hair: '#17120e',
      height: 1.82,
    });
    stage.mesh(
      {
        man: realtor,
        hold: 'back',
      },
      (tie) => {
        tie.box(0, -0.15, 0.25, 0.07, 0.42, 0.02, linearColor('#e8302a'));
        tie.box(-0.12, 0, 0.255, 0.1, 0.07, 0.02, linearColor('#ffffff'));
      },
    );
    attachMeshToHand(stage, realtor, 'L', (folder) => {
      folder.box(0, -0.12, 0.05, 0.012, 0.3, 0.22, linearColor('#b58a52'));
      folder.box(0.008, -0.1, 0.05, 0.006, 0.26, 0.19, linearColor('#e4dfd0'));
    });
    const folderHoldPose = mirrorHandPose(makeHandPose('R', [-0.09, 1.15, 0.33], [0.1, 1, 0.1], [0.25, 0.15, -1]));
    const renter = stage.man({
      x: -1.2,
      z: 1.1,
      a: 140,
      top: '#e8a030',
      pants: '#33415c',
      hat: 'beanie',
      hatc: '#2a7a5a',
      beard: 1,
      height: 1.76,
    });
    const backpackBone = stage.bone();
    stage.mesh(
      {
        bone: backpackBone,
      },
      (backpack) => {
        backpack.box(0, 0.08, 0, 0.42, 0.6, 0.24, linearColor('#c8302a'));
        backpack.box(0, 0.68, 0, 0.2, 0.12, 0.03, linearColor('#17181a'));
        for (const side of [-1, 1]) {
          backpack.box(side * 0.13, 0, 0, 0.06, 0.08, 0.2, linearColor('#17181a'));
        }
      },
    );
    const rivals = ([
      ['#8a4fd0', 1],
      ['#3f7f5a', 0],
      ['#a8442a', 1],
    ] as [string, number][]).map(([topColor, isFemale], i) =>
      stage.man({
        x: 3 + i * 0.75,
        z: 0.9 + i * 0.12,
        a: -80,
        isFemale,
        top: topColor,
        coat: i % 2,
        pants: '#23262e',
        long: isFemale,
        hat: i == 1 ? 'cap' : 'none',
        hatc: '#17181a',
      }),
    );
    const dustPuffs: Bone[] = [];
    rivals.forEach((rival, i) =>
      stage.mesh(
        {
          x: 3.35 + i * 0.75,
          z: 1.2 + i * 0.12,
        },
        (bag) => bag.box(0, 0, 0, 0.4, 0.55, 0.24, linearColor(['#1f5fb5', '#17181a', '#e8c040'][i])),
      ),
    );
    for (let i = 0; i < 14; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.1, linearColor('#cfc6b4'), 6),
      );
      dustPuffs.push(bone);
    }
    const tourBubbles = [
      createThoughtSign(stage, 'Вот спальня!', 2.4),
      createThoughtSign(stage, 'Вот кухня!', 2.2),
      createThoughtSign(
        stage,
        `\u0421\u0430\u043D\u0443\u0437\u0435\u043B
\u0441\u043E\u0432\u043C\u0435\u0449\u0451\u043D!`,
        2.3,
      ),
      createThoughtSign(stage, 'Вид из окна!', 2.4),
    ];
    const takeItBubble = createThoughtSign(stage, 'Беру.', 1.4);
    const missedBubble = createThoughtSign(stage, 'Эх, увели…', 2.2);
    const unfoldTimes = [4.2, 7.6, 11];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const getUnfold = (startTime: number) => {
          const t = clampUnit((time - startTime) / 0.32);
          const sinceOpen = time - startTime - 0.32;
          return (
            (t * t - (sinceOpen > 0 && sinceOpen < 0.5 ? 0.1 * Math.abs(Math.sin(sinceOpen * 13)) * (1 - sinceOpen * 2) : 0)) *
            (1 - smoothStepPose(time, 24.4, 25.6))
          );
        };
        const bedOpen = getUnfold(4.8);
        const stoveOpen = getUnfold(8.2);
        const toiletOpen = getUnfold(11.6);
        bedBone.set({
          x: 1.86,
          y: 0.72,
          z: -1.3,
          roll: lerp(0, 84, bedOpen),
        });
        stoveBone.set({
          x: -0.98,
          y: 0.95,
          z: -1.3,
          roll: lerp(0, -86, stoveOpen),
        });
        toiletBone.set({
          x: 0.35,
          y: lerp(2.9, 0.12, toiletOpen),
          z: -0.62,
          scale: toiletOpen > 0 ? 1 : 0.001,
        });
        unfoldTimes.forEach((startTime, furnitureIndex) => {
          for (let i = 0; i < 14; i++) {
            const age = time - startTime - 0.92;
            if (age > 0 && age < 0.9) {
              dustPuffs[i].set({
                x: [1, -0.4, 0.35][furnitureIndex] + Math.cos(i * 0.45) * age * 1.6,
                y: [0.8, 1, 0.15][furnitureIndex] + Math.sin(i * 0.45) * age * 0.9,
                z: -0.3 + 0.6 * cityLifeNoise(i) * age,
                scale: 1 - age,
              });
            }
          }
        });
        if (!unfoldTimes.some((startTime) => time > startTime + 0.92 && time < startTime + 1.82)) {
          dustPuffs.forEach((puff) => puff.set(HIDDEN_PLACE));
        }
        const walkIn = cityLifePhase(time, 1.6, 3.6);
        const walkOut = cityLifePhase(time, 24, 25.8);
        const x = walkOut > 0 ? lerp(0.35, -1.2, walkOut) : lerp(-1.2, 0.35, walkIn);
        const z = walkOut > 0 ? lerp(-0.6, 1.1, walkOut) : lerp(1.1, -0.85, walkIn);
        const isWalking = (walkIn > 0 && walkIn < 1) || (walkOut > 0 && walkOut < 1);
        const pose = blendPoses(
          blendPoses(
            blendPoses(
              {
                ...namedPoses.relax,
                head: [0, 30 * Math.sin(time * 2), 0],
              },
              {
                torso: [0, 0, -28],
                head: [0, 0, -30],
                leftArm: [20, 10, 0],
                rightArm: [30, 10, 0],
                leftElbow: 60,
                rightElbow: 60,
              },
              bedOpen,
            ),
            {
              torso: [6, 0, 10],
              head: [-10, 0, 34],
              leftArm: [60, 30, 0],
              rightArm: [150, 10, 0],
              leftElbow: 100,
              rightElbow: 60,
              leftLeg: [60, 10],
              leftKnee: 80,
            },
            stoveOpen,
          ),
          {
            ...namedPoses.sit,
            head: [-14, 0, 10],
            leftArm: [70, 40, 0],
            rightArm: [70, 40, 0],
            leftElbow: 100,
            rightElbow: 100,
            torso: [-4, 0, 0],
            dy: -0.36,
          },
          toiletOpen,
        );
        renter.at(x, z, walkOut > 0 ? -40 : walkIn >= 1 ? 0 : 140, walkIn > 0.6 && walkOut < 0.4 ? 0.12 : 0).pose(
          isWalking
            ? makeWalkPose((walkIn + walkOut) * 1.9, 0.9)
            : blendPoses(
                pose,
                {
                  ...namedPoses.sit,
                  dy: -0.36,
                  leftArm: [70, 40, 0],
                  leftElbow: 100,
                  rightArm: [165, 10, 0],
                  rightElbow: 10,
                  head: [-10, 0, 0],
                },
                rampUpDown(time, 17.6, 18, 20.8, 21.2),
              ),
        );
        backpackBone.set({
          x: x - 0.5,
          z: z + (walkIn >= 1 ? 1.05 : 0.3),
          a: 20,
        });
        const presenting = Math.max(
          ...[4.2, 7.6, 11, 14.4].map((startTime) => rampUpDown(time, startTime - 0.2, startTime + 0.3, startTime + 1.4, startTime + 1.8)),
        );
        realtor.at(-2, 0.35, 66).pose(
          blendPoses(
            {
              ...namedPoses.relax,
              leftGrip: folderHoldPose,
              head: [0, -10, 4 * Math.sin(time)],
            },
            {
              rightGrip: shiftHandPose(handPoses.showHand, 0, 0.08, 0.03),
              leftGrip: folderHoldPose,
              torso: [4, 10, 0],
              head: [-6, 0, 0],
            },
            presenting,
          ),
        );
        [4.2, 7.6, 11, 14.4].forEach((startTime, i) =>
          tourBubbles[i].show(-1.7, 2.25, 0.7, rampUpDown(time, startTime - 0.2, startTime + 0.1, startTime + 2.5, startTime + 2.8)),
        );
        takeItBubble.show(0.4, 1.75, 0.3, rampUpDown(time, 17.8, 18.1, 21, 21.4) * 1.3);
        missedBubble.show(3.2, 2.15, 1.2, rampUpDown(time, 21, 21.3, 23.8, 24.1));
        rivals.forEach((rival, i) =>
          rival.pose(
            blendPoses(
              {
                ...namedPoses.crossed,
                head: [0, 10 * Math.sin(time + i), 0],
              },
              {
                ...namedPoses.relax,
                head: [34, 0, 0],
                torso: [18, 0, 0],
              },
              rampUpDown(time, 20.6, 21.2, 24, 24.6),
            ),
          ),
        );
      },
    };
  },
};

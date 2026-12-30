import { DEGREE, createThoughtSign, linearColor, loopTime, mirrorHandPose, rampUpDown, shiftHandPose } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const flagiScene: Scene = {
  id: 'flagi',
  title: 'Пробка из экскурсий у Спаса',
  words: ['экскурсия', 'туристы', 'флажок', 'спас на крови', 'экскурсовод', 'толпа'],
  x: 700,
  y: 45,
  yaw: 200,
  cameraView: [0.3, 9.2, 0, -1, 0],
  clear: 11,
  size: 40,
  note: 'Правило одно: смотри на свой флажок. Флажки у всех на палочке, туристы у всех в кепках.',
  build(stage) {
    const groupColors = ['#ec7fb4', '#7a5ad0', '#f2c21a', '#2fae4e'];
    const groupAngles = [-122, -55, 60, 125].map((degrees) => degrees * DEGREE);
    const touristsPerGroup = 6;
    const guides: PosedPerson[] = [];
    const tourists: [PosedPerson, number, number][] = [];
    const flags: Bone[] = [];
    groupColors.forEach((color, groupIndex) => {
      const guide = stage.man({
        x: 0,
        z: 0,
        isFemale: groupIndex % 2 == 0,
        top: color,
        pants: '#22252e',
        height: 1.72,
        rightHandPose: 1,
        long: groupIndex % 2 == 0,
        hair: ['#3a2416', '#17120e', '#c8a050', '#17120e'][groupIndex],
      });
      const flagBone = stage.bone();
      stage.mesh(
        {
          bone: flagBone,
        },
        (flag) => {
          flag.cylinder(
            0,
            -0.1,
            0,
            [
              [0.016, 0],
              [0.012, 1.15],
            ],
            linearColor('#d8d8d4'),
            6,
          );
          flag.loft(
            [
              [0, 0.32],
              [0.3, 0.26],
              [0.62, 0],
            ].map(([x, halfHeight], i) => [
              [x, 1.02 - halfHeight, 0.012 + 0.05 * (i % 2)],
              [x, 1.04, 0.012 + 0.05 * (i % 2)],
              [x, 1.04, -0.012 + 0.05 * (i % 2)],
              [x, 1.02 - halfHeight, -0.012 + 0.05 * (i % 2)],
            ]),
            linearColor(color, 2),
            1,
          );
        },
      );
      guides.push(guide);
      flags.push(flagBone);
      for (let i = 0; i < touristsPerGroup; i++) {
        const tourist = stage.man({
          lite: 1,
          phone: i % 3 == 0,
          x: 0,
          z: 0,
          isFemale: (i + groupIndex) % 2,
          top: ['#d8d2c4', '#7a8a9a', '#c89a6a', '#5a6a4a', '#a87a8a', '#8a8f99'][i],
          pants: i % 2 ? '#c8b48a' : '#33415c',
          hat: 'cap',
          hatc: color,
          height: 1.6 + 0.05 * (i % 4),
        });
        stage.mesh(
          {
            man: tourist,
            hold: 'back',
          },
          (backpack) => backpack.box(0, -0.2, -0.09, 0.3, 0.4, 0.18, linearColor(['#2b3350', '#8a2f2a', '#17181a'][i % 3])),
        );
        tourists.push([tourist, groupIndex, i]);
      }
    });
    const weFirstBubble = createThoughtSign(stage, 'Мы первые!', 2.2);
    const noWeBubble = createThoughtSign(stage, 'Нет, мы!', 1.8);
    const pinkFollowBubble = createThoughtSign(
      stage,
      `\u0420\u043E\u0437\u043E\u0432\u044B\u0435,
\u0437\u0430 \u043C\u043D\u043E\u0439!`,
      2.2,
    );
    const whereMineBubble = createThoughtSign(stage, 'А мои где?', 2.2);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 30);
        const time = Math.max(0, clock);
        const approach = smoothStepPose(time, -1, 6.4);
        const ringRadius = lerp(11.5, 1, approach);
        const rotation = 1.5 * Math.PI * smoothStepPose(time, 8.6, 16.2);
        const unusedZero = 0;
        const getRingSpot = (groupIndex: number, radius: number, column: number) => {
          const angle = groupAngles[groupIndex] + rotation;
          const lateral = column % 2 ? 0.28 : -0.28;
          return [
            Math.sin(angle) * radius + Math.cos(angle) * lateral,
            Math.cos(angle) * radius * 0.62 - Math.sin(angle) * lateral - 0.4,
            angle,
          ];
        };
        const isApproaching = approach > 0.001 && approach < 0.995;
        const isCircling = time > 8.8 && time < 16;
        const getExitPoint = (step: number) =>
          step < 4 ? [1.2 + step * 0.8, 0.2 + step * 0.35] : [4.4 + (step - 4) * 0.98, 1.6 - (step - 4) * 0.12];
        guides.forEach((guide, i) => {
          let [x, z, angle] = getRingSpot(i, ringRadius, 0);
          let heading = isCircling ? angle / DEGREE + 90 : angle / DEGREE + 180;
          const exitTime = i == 0 ? time - 17 : -1;
          if (exitTime > 0) {
            const t = clampUnit(exitTime);
            const point = getExitPoint(Math.max(0, exitTime * 1.25 - 1));
            const nextPoint = getExitPoint(Math.max(0, exitTime * 1.25 - 1) + 0.2);
            x = lerp(x, point[0], t);
            z = lerp(z, point[1], t);
            heading = Math.atan2(nextPoint[0] - point[0], nextPoint[1] - point[1]) / DEGREE;
          }
          const isWalking = isApproaching || isCircling || exitTime > 0;
          const isSearching = i && time > 20 ? 1 : 0;
          const shout = rampUpDown(time, 6.4, 6.8, 8.4, 8.8);
          guide.at(x, z, isSearching ? heading + 50 * Math.sin(time * 1.3 + i) : heading).pose({
            ...(isWalking ? makeWalkPose(time * (exitTime > 0 ? 1 : 1.1) + i, 0.8) : namedPoses.relax),
            rightGrip: makeHandPose('R', [-0.27 + 0.04 * Math.sin(time * (3 + shout * 6) + i), 1.84, 0.14], [0, 1, 0.05]),
            ...(shout > 0.1
              ? {
                  leftGrip: mirrorHandPose(shiftHandPose(handPoses.showHand, 0, 0.05 * Math.sin(time * 9 + i), 0)),
                }
              : {}),
            ...(isSearching
              ? {
                  leftGrip: mirrorHandPose(handPoses.shadeEyes),
                  head: [-6, 30 * Math.sin(time * 1.6 + i), 0],
                }
              : {}),
          });
          const hand = guide.hand('R');
          flags[i].set({
            x: hand.x,
            y: hand.y,
            z: hand.z,
            roll: 8 * Math.sin(time * 3 + i),
            a: 20 * Math.sin(time * 2 + i),
          });
        });
        tourists.forEach(([tourist, groupIndex, indexInGroup], i) => {
          let [x, z, angle] = getRingSpot(groupIndex, ringRadius + 0.62 + (indexInGroup >> 1) * 0.72, indexInGroup);
          let heading = isCircling ? angle / DEGREE + 90 : angle / DEGREE + 180;
          const queueSlot = (groupIndex * touristsPerGroup + indexInGroup * 5) % 24;
          const exitProgress = (time - 17.4) * 1.25 - queueSlot * 0.42;
          let isMoving: Flag = isApproaching || isCircling;
          if (exitProgress > -1.2) {
            const t = clampUnit(exitProgress + 1.2);
            const point = getExitPoint(Math.max(0, exitProgress));
            const nextPoint = getExitPoint(Math.max(0, exitProgress) + 0.2);
            x = lerp(x, point[0], t);
            z = lerp(z, point[1] + (i % 2 ? 0.22 : -0.22), t);
            heading = Math.atan2(nextPoint[0] - point[0], nextPoint[1] - point[1]) / DEGREE;
            isMoving = 1;
          }
          tourist.at(x, z, heading).pose(
            isMoving
              ? makeWalkPose(time * 1.05 + i * 0.37, 0.8)
              : indexInGroup % 3 == 0
                ? {
                    ...namedPoses.phone,
                    head: [10, 20 * Math.sin(time * 2 + i), 0],
                  }
                : {
                    ...namedPoses.relax,
                    head: [0, 30 * Math.sin(time * 1.7 + i), 0],
                  },
          );
        });
        weFirstBubble.show(-1.6, 2.6, 0.4, rampUpDown(time, 6.2, 6.5, 8.4, 8.7));
        noWeBubble.show(1.6, 2.6, 0.6, rampUpDown(time, 7.2, 7.5, 9.4, 9.7));
        const pinkGuide = guides[0];
        pinkFollowBubble.show(clampUnit(pinkGuide.x, -4, 5), 2.75, pinkGuide.z + 0.3, rampUpDown(time, 16.6, 16.9, 20.2, 20.5));
        const yellowGuide = guides[2];
        whereMineBubble.show(yellowGuide.x, 2.75, yellowGuide.z + 0.3, rampUpDown(time, 22.6, 23, 28.6, 29));
      },
    };
  },
};

// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const tourScene: Scene = {
  id: 'tour',
  title: 'Экскурсия: собор или кот',
  words: ['экскурсия', 'экскурсовод', 'туристы', 'исаакиевский собор', 'кот'],
  x: -481.8,
  y: -682.9,
  yaw: 152,
  cameraView: [0, 6.4, 0.1, -2, -1],
  clear: 9,
  note: 'Исаакиевский собор строили сорок лет. Кот просто пришёл.',
  build(stage) {
    const guide = stage.man({
      x: -3.6,
      z: -0.6,
      a: 60,
      isFemale: 1,
      top: '#c8281e',
      coat: 1,
      skirt: 1,
      hair: '#6a3a1e',
      long: 1,
      height: 1.72,
      hat: 'beret',
      hatc: '#c8281e',
      rightHandPose: 1,
      leftHandPose: 3,
    });
    const umbrella = stage.bone();
    stage.mesh(
      {
        bone: umbrella,
      },
      (umbrellaMesh) => {
        umbrellaMesh.cylinder(
          0,
          -0.3,
          0,
          [
            [0.018, 0],
            [0.014, 1.2],
          ],
          linearColor('#2a2a2e'),
          6,
        );
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * 2 * Math.PI;
          const nextAngle = ((i + 1) / 8) * 2 * Math.PI;
          const color = linearColor(i % 2 ? '#ffd21e' : '#ff2d8a');
          umbrellaMesh.loft(
            [
              [0, 0.98, 0, 1],
              [0.32, 0.9, 0, 1],
              [0.6, 0.66, 0, 1],
            ].map(([radius, y]) => [
              [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
              [Math.cos(nextAngle) * radius, y, Math.sin(nextAngle) * radius],
              [Math.cos(nextAngle) * radius * 0.97, y - 0.02, Math.sin(nextAngle) * radius * 0.97],
              [Math.cos(angle) * radius * 0.97, y - 0.02, Math.sin(angle) * radius * 0.97],
            ]),
            color,
          );
        }
      },
    );
    const colors = [
      '#1f7fd5',
      '#f2b81e',
      '#1d8a5a',
      '#e0467a',
      '#f2ece0',
      '#7a3aa0',
      '#e8641e',
      '#33415c',
      '#9ac43a',
      '#c8302a',
      '#3ab0c0',
    ];
    const spots = [
      [-1.7, -0.4],
      [-0.7, -0.9],
      [0.4, -0.6],
      [1.5, -0.9],
      [2.5, -0.4],
      [-1.2, -1.9],
      [0, -2],
      [1.1, -1.9],
      [2.2, -1.8],
      [3.4, -1.3],
      [3.5, 0],
    ];
    const tourists = spots.map(([x, z], i) =>
      stage.man({
        x,
        z,
        a: 180,
        isFemale: i % 2,
        top: colors[i],
        pants: ['#cdbb90', '#33415c', '#5a5a5e'][i % 3],
        shoes: '#f0f0f0',
        hat: ['cap', 'none', 'hood', 'cap', 'none'][i % 5],
        hatc: ['#f0f0f0', '#c8302a', '#1c2030'][i % 3],
        long: i % 2,
        hair: ['#17120f', '#c8a050', '#5a2f18', '#8a8a8a'][i % 4],
        height: [1.8, 1.62, 1.74, 1.6, 1.7][i % 5],
        fat: [0.2, 0.6, 0, 0.8][i % 4],
        phone: 1,
      }),
    );
    stage.mesh(
      {
        man: tourists[4],
        hold: 'back',
      },
      (backpackMesh) => backpackMesh.box(0, -0.35, -0.1, 0.34, 0.56, 0.22, linearColor('#c8702a')),
    );
    const walkingCat = createCat(
      stage,
      {
        x: 5,
        z: 1.7,
        scale: 1.35,
      },
      '#e07a1e',
      {
        stand: 1,
      },
    );
    const posingCat = createCat(stage, HIDDEN_PLACE, '#e07a1e');
    const flashes = [0, 1, 2, 3].map(() => {
      const flash = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: flash,
        },
        (flashMesh) => {
          for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI) / 4;
            addTubePath(
              flashMesh,
              [
                [-Math.cos(angle) * 0.3, -Math.sin(angle) * 0.3, 0],
                [0, 0, 0],
                [Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, 0],
              ],
              [0.004, 0.04, 0.004],
              [1, 1, 0.9, 0.95],
              4,
            );
          }
        },
      );
      return flash;
    });
    const raiseHandTarget = makeHandPose('R', [-0.27, 1.88, 0.16], [0, 1, 0.08], [0.85, 0, 0.5], [-0.8, -1, 0.3]);
    const cathedralBubble = createThoughtSign(
      stage,
      `\u0421\u043B\u0435\u0432\u0430 \u0441\u043E\u0431\u043E\u0440.
\u0421\u043E\u0440\u043E\u043A \u043B\u0435\u0442 \u0441\u0442\u0440\u043E\u0438\u043B\u0438!`,
      2.9,
    );
    const catBubble = createThoughtSign(stage, 'КОТ!', 1.5);
    const sadBubble = createThoughtSign(stage, 'Собор…', 1.6);
    const meowBubble = createThoughtSign(stage, 'Мр.', 1);
    return {
      tick(time: number) {
        time = loopTime(time, 24);
        const elapsed = Math.max(0, time);
        const isCatPosing = elapsed > 8 && elapsed < 18.6;
        const catX =
          elapsed < 4
            ? 5.6
            : elapsed < 8
              ? lerp(5.6, 0.4, (elapsed - 4) / 4)
              : elapsed < 18.6
                ? 0.4
                : lerp(0.4, -6.6, clampUnit((elapsed - 18.6) / 5));
        const isCatWalking = (elapsed > 4 && elapsed < 8) || (elapsed > 18.6 && elapsed < 23.6);
        walkingCat.set(
          isCatPosing || (elapsed < 4 && elapsed > 23.6)
            ? HIDDEN_PLACE
            : {
                x: catX,
                y: 0,
                z: 1.1,
                a: -90,
                scale: elapsed < 4 || elapsed > 23.6 ? 0.0001 : 1.35,
              },
          0,
          isCatWalking ? 24 * Math.sin(elapsed * 7) : 0,
          10,
        );
        posingCat.set(
          isCatPosing
            ? {
                x: 0.4,
                y: 0,
                z: 1.1,
                scale: 1.5,
                a: 0,
              }
            : HIDDEN_PLACE,
          18 * Math.sin(elapsed * 1.3),
          22 * Math.sin(elapsed * 2),
          12,
        );
        tourists.forEach((tourist, i) => {
          const noticeAt = 5 + ((i * 5) % 11) * 0.24 + (spots[i][0] < 0 ? 0.6 : 0);
          const notice = smoothStepPose(elapsed, noticeAt, noticeAt + 0.35) * (1 - smoothStepPose(elapsed, 19.6 + i * 0.1, 20.4 + i * 0.1));
          const [x, z] = spots[i];
          const catYaw = Math.atan2(catX - x, 1.1 - z) / DEGREE;
          const crowd = smoothStepPose(elapsed, 8, 9) * (1 - smoothStepPose(elapsed, 19.6, 20.6));
          const standX = lerp(x, 0.4 + (x - 0.4) * 0.82, crowd);
          const standZ = lerp(z, z - 0.1, crowd);
          const baseYaw = 180;
          const yawDelta = ((catYaw - baseYaw + 540) % 360) - 180;
          const isSquatting = i % 3 == 0 ? 1 : 0;
          tourist.at(standX, standZ, baseYaw + yawDelta * notice).pose(
            crowd > 0.05 && crowd < 0.95
              ? poseWithHands(makeWalkPose(elapsed * 1.4, 0.6), handPoses.phoneReadGrip)
              : blendPoses(
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [-16, 0, 0],
                    },
                    handPoses.cameraGripRight,
                    i % 2 ? handPoses.cameraGripLeft : null,
                  ),
                  {
                    ...poseWithHands(
                      {
                        ...namedPoses.relax,
                        head: [16, 0, 0],
                        torso: [10 + isSquatting * 14, 0, 0],
                      },
                      i % 4 == 1 ? handPoses.phoneTwoHandGrip : handPoses.phoneReadGrip,
                      i % 4 == 1 ? handPoses.phoneThumbGrip : null,
                    ),
                    leftKnee: isSquatting * 34,
                    rightKnee: isSquatting * 34,
                    leftLeg: [isSquatting * 18 + 4, 5],
                    rightLeg: [-isSquatting * 4, 5],
                  },
                  notice,
                ),
          );
        });
        flashes.forEach((flash, i) => {
          const cycle = (elapsed * 1.7 + i * 0.27) % 1;
          const shooter = (Math.floor(elapsed * 1.7 + i * 0.27) * 3 + i * 4) % 11;
          const hand = tourists[shooter].hand('R');
          flash.set(
            elapsed > 8.4 && elapsed < 18.4 && cycle < 0.22
              ? {
                  x: hand.x,
                  y: hand.y + 0.05,
                  z: hand.z + 0.15,
                  scale: 0.4 + 0.8 * Math.sin((cycle / 0.22) * Math.PI),
                  roll: i * 20,
                }
              : HIDDEN_PLACE,
          );
        });
        const shock = smoothStepPose(elapsed, 14.4, 15.2) * (1 - smoothStepPose(elapsed, 20, 21));
        const pointUp = smoothStepPose(elapsed, 0.6, 1.1) * (1 - smoothStepPose(elapsed, 12, 13));
        guide.at(lerp(-3.6, -2.6, shock), lerp(-0.6, 0.7, shock), lerp(60, 72, shock)).pose(
          shock > 0.05 && shock < 0.95
            ? makeWalkPose(elapsed * 1.4, 0.7)
            : blendPoses(
                blendPoses(
                  poseWithHands('relax', raiseHandTarget),
                  poseWithHands(
                    {
                      leftArm: [112, 70, 0],
                      leftElbow: 4,
                      head: [-6, 30 * Math.sin(elapsed * 1.4), 0],
                      torso: [-4, 0, 0],
                    },
                    raiseHandTarget,
                  ),
                  pointUp,
                ),
                poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [16, 0, 6],
                    torso: [12, 0, 0],
                  },
                  handPoses.handOnHeart,
                  mirrorHandPose(handPoses.handOnCheek),
                ),
                shock,
              ),
        );
        if (shock < 0.5) {
          setBoneToHand(umbrella, guide, 'R', {
            y: 0.14,
            scale: 0.9,
            roll: 3 * Math.sin(elapsed * 2),
          });
        } else {
          umbrella.set({
            x: -3.2,
            y: 0.42,
            z: 0.9,
            roll: 100,
            scale: 0.9,
            a: 20,
          });
        }
        cathedralBubble.show(-3.4, 2.95, -0.5, rampUpDown(elapsed, 0.9, 1.2, 5, 5.4));
        catBubble.show(1.4, 2.25, -0.4, rampUpDown(elapsed, 6.2, 6.4, 8.6, 9));
        sadBubble.show(-3.3, 2.95, -0.5, rampUpDown(elapsed, 10.6, 10.9, 13.6, 14));
        meowBubble.show(0.75, 1.2, 1.2, rampUpDown(elapsed, 16, 16.3, 18.2, 18.5));
      },
    };
  },
};

// @ts-nocheck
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
  setBoneToHand,
  shiftHandPose,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createUmbrella, seededNoise } from './kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, Stage } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const createMusicNote = (stage: Stage, color: string) => {
  const bone = stage.bone(HIDDEN_PLACE);
  stage.mesh(
    {
      bone,
    },
    (note: PropShape) => {
      const noteColor = linearColor(color, 2);
      addSphereShape(note, 0, 0, 0, 0.08, noteColor, 7, 0.8);
      note.box(0.07, 0, 0, 0.022, 0.34, 0.022, noteColor);
      note.box(0.12, 0.27, 0, 0.12, 0.07, 0.022, noteColor);
    },
  );
  return bone;
};

export const vedroScene: Scene = {
  id: 'vedro',
  title: 'Скрипач и соседка с ведром',
  words: ['рубинштейна', 'соседка', 'ведро воды', 'скрипач', 'шумит', 'уличный музыкант'],
  x: 1594.4,
  y: -1005.7,
  yaw: 105,
  cameraView: [-0.7, 8.8, 0.2, -1, 7],
  clear: 7,
  note: 'Рубинштейна, половина двенадцатого. Билеты дешёвые, партер мокрый.',
  build(stage) {
    stage.mesh(
      {
        x: 0.9,
        z: -1.05,
      },
      (balcony) => {
        balcony.box(0, 3.5 - 0.18, 0, 2.7, 0.18, 1.3, linearColor('#b8b0a2'));
        for (const side of [-1, 1]) {
          addTubePath(
            balcony,
            [
              [side * 1.05, 3.5 - 0.18, 0.45],
              [side * 1.05, 3.5 - 0.5, 0.1],
              [side * 1.05, 3.5 - 1, -0.6],
            ],
            0.07,
            linearColor('#8d877c'),
            6,
          );
          for (let i = 0; i < 4; i++) {
            balcony.box(side * 1.3, 3.5, -0.3 + i * 0.28, 0.025, 0.95, 0.025, linearColor('#17181a'));
          }
        }
        for (let i = 0; i < 13; i++) {
          balcony.box(-1.3 + i * 0.216, 3.5, 0.6, 0.025, 0.95, 0.025, linearColor('#17181a'));
        }
        balcony.box(0, 3.5 + 0.95, 0.6, 2.7, 0.05, 0.06, linearColor('#17181a'));
        balcony.box(0, 3.5, -0.6, 1.3, 2.3, 0.08, linearColor('#e8e0cc'));
        balcony.box(0, 3.5 + 0.05, -0.55, 1.1, 2.15, 0.04, [1, 0.72, 0.36, 0.7]);
        for (let i = 0; i < 6; i++) {
          addSphereShape(balcony, -1.05 + i * 0.42, 3.5 + 0.98, 0.62, 0.1, linearColor(i % 2 ? '#e0304a' : '#ffb020'), 6);
        }
      },
    );
    const neighbor = stage.man({
      x: 0.9,
      z: -0.85,
      y: 3.5,
      a: 0,
      isFemale: 1,
      height: 1.66,
      top: '#d85a8a',
      coat: 2,
      skirt: 2,
      skirtc: '#d85a8a',
      fat: 0.7,
      leftHandPose: 0,
      hair: '#8a3a1a',
    });
    stage.mesh(
      {
        man: neighbor,
        hold: 'head',
      },
      (curlers) => {
        for (let i = 0; i < 9; i++) {
          const angle = ((i % 3) - 1) * 0.6;
          curlers.cylinder(
            Math.sin(angle) * 0.1,
            0.02 + ((i / 3) | 0) * 0.055,
            -0.02 - 0.03 * ((i / 3) | 0),
            [
              [0.034, 0],
              [0.034, 0.045],
            ],
            linearColor('#58c0e0'),
            7,
          );
        }
      },
    );
    const violinist = stage.man({
      x: 0.9,
      z: 0.75,
      a: 0,
      top: '#17181c',
      pants: '#17181c',
      hair: '#6a5a4a',
      long: 1,
      height: 1.8,
      coat: 1,
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: violinist,
        hold: 'back',
      },
      (shirtFront) => shirtFront.box(0, -0.12, 0.24, 0.12, 0.3, 0.02, linearColor('#ffffff')),
    );
    const violinBone = stage.bone();
    const bowBone = stage.bone();
    stage.mesh(
      {
        bone: violinBone,
      },
      (violin) => {
        const violinWood = linearColor('#a8501c', 0.1);
        addSphereShape(violin, 0, 0, 0, 0.1, violinWood, 9, 0.35, 0.8, 1);
        addSphereShape(violin, 0, 0, 0.17, 0.085, violinWood, 9, 0.4, 0.8, 1);
        violin.box(0, 0.02, 0.38, 0.03, 0.02, 0.3, linearColor('#17181a'));
      },
    );
    stage.mesh(
      {
        bone: bowBone,
      },
      (bow) => bow.box(0, 0, 0, 0.018, 0.018, 0.74, linearColor('#e8dcc0')),
    );
    const bucketBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: bucketBone,
      },
      (bucket) => {
        bucket.cylinder(
          0,
          0,
          0,
          [
            [0.15, 0],
            [0.2, 0.36],
            [0.215, 0.36],
            [0.215, 0.385],
            [0.18, 0.385],
            [0.14, 0.03],
          ],
          linearColor('#5a8fd0', 0.1),
          16,
        );
      },
    );
    const umbrella = createUmbrella(stage, '#1f6a4a', 0);
    const waterDrops: Bone[] = [];
    for (let i = 0; i < 44; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (drop) => addSphereShape(drop, 0, 0, 0, 0.09 + 0.1 * seededNoise(i), linearColor(i % 3 ? '#8fd0ea' : '#dff4fc', 0.1), 6, 1.5),
      );
      waterDrops.push(bone);
    }
    const puddleBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: puddleBone,
      },
      (puddle) =>
        puddle.cylinder(
          0,
          0,
          0,
          [
            [1.1, 0],
            [1.1, 0.01],
            [0, 0.012],
          ],
          linearColor('#5a7f92', 0.1),
          20,
          1.3,
          0.8,
        ),
    );
    stage.mesh(
      {
        x: 0.9 - 1.1,
        z: 1.35,
        a: 14,
      },
      (violinCase) => {
        violinCase.box(0, 0, 0, 0.8, 0.09, 0.34, linearColor('#5a2a1a'));
        violinCase.box(0, 0.09, 0, 0.7, 0.012, 0.26, linearColor('#c8202c'));
        for (let i = 0; i < 9; i++) {
          violinCase.cylinder(
            -0.28 + seededNoise(i) * 0.56,
            0.1,
            -0.08 + 0.16 * seededNoise(i + 9),
            [
              [0, 0],
              [0.03, 0],
              [0.03, 0.01],
              [0, 0.01],
            ],
            linearColor('#e8b830', 0.1),
            7,
          );
        }
      },
    );
    const violinHandPose = mirrorHandPose({
      handPoint: [-0.22, 1.45, 0.5],
      fingerDirection: [0, 1, -0.12],
      palmNormal: [-0.9, 0, -0.45],
      elbowDirection: [-0.1, -1, 0.2],
    });
    const getBowArmPose = (bowStroke: number) =>
      makeHandPose('R', [0.133 - 0.9 * bowStroke, 1.565, 0.25 + 0.45 * bowStroke], [0.9, 0, -0.45], [0, -1, 0], [-0.9, -0.6, -0.1]);
    const getBucketGrip = (side: number, raise: number) => ({
      handPoint: [-0.215 * side, 1.28 + 0.1 * raise, 0.36 + 0.14 * raise],
      fingerDirection: [0, -0.15, 1],
      palmNormal: [side, 0, 0],
      elbowDirection: [-0.8 * side, -1, -0.2],
    });
    const listeners = [
      stage.man({
        x: -2.1,
        z: 1,
        a: 60,
        top: '#2f7fd0',
        pants: '#23262e',
        hat: 'beanie',
        hatc: '#e8c040',
      }),
      stage.man({
        x: -2.9,
        z: 0.5,
        a: 62,
        isFemale: 1,
        top: '#e8a030',
        coat: 1,
        long: 1,
      }),
    ];
    const notes = [];
    for (let i = 0; i < 8; i++) {
      notes.push(createMusicNote(stage, ['#ff2d8a', '#1f7fd5', '#f2a81e'][i % 3]));
    }
    const stopBubble = createThoughtSign(stage, 'Прекратите!', 2.3);
    const vivaldiBubble = createThoughtSign(
      stage,
      `\u0412\u0430\u043C \u043D\u0435 \u043D\u0440\u0430\u0432\u0438\u0442\u0441\u044F
\u0412\u0438\u0432\u0430\u043B\u044C\u0434\u0438?`,
      3.1,
    );
    const bravoBubble = createThoughtSign(stage, 'Браво!', 1.6);
    const pourTimes = [5, 12];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const interruption = rampUpDown(time, 5.5, 5.7, 7, 7.4);
        const sheltering = rampUpDown(time, 11, 11.4, 14.4, 14.9);
        const isWearingBucket = time > 19.05 && time < 25.8;
        const tempo = time < 7 ? 1 : time < 15 ? 1.5 : 2.1;
        const bowPhase = time * tempo * 4;
        const playing = 1 - interruption;
        const bowSwing = Math.sin(bowPhase);
        violinist.at(0.9, 0.75, -8).pose(
          blendPoses(
            blendPoses(
              {
                leftGrip: violinHandPose,
                rightGrip: getBowArmPose(0.3 + 0.14 * bowSwing),
                head: [6, -22, -14],
                torso: [4 + 3 * Math.sin(bowPhase / 4), 6 * bowSwing, 4 * Math.sin(bowPhase / 4)],
                leftLeg: [8, 6],
                rightLeg: [-6, 6],
                leftKnee: 6 + 4 * Math.max(0, bowSwing),
              },
              {
                ...namedPoses.relax,
                head: [16, 0, 0],
                leftGrip: violinHandPose,
                rightArm: [12, 24, 0],
              },
              interruption,
            ),
            {
              leftGrip: violinHandPose,
              rightGrip: handPoses.umbrellaGrip,
              head: [-10, 0, 0],
            },
            sheltering,
          ),
        );
        setBoneOnTorso(violinBone, violinist, {
          x: 0.07,
          y: 1.5,
          z: 0.12,
          a: -26.6,
        });
        if (sheltering > 0.3) {
          bowBone.set(HIDDEN_PLACE);
        } else {
          setBoneToHand(bowBone, violinist, 'R', {
            y: 0.32,
            pitch: 90,
          });
        }
        if (sheltering > 0.3) {
          setBoneToHand(umbrella, violinist, 'R', {
            scale: 0.4 + 0.75 * sheltering,
          });
        } else {
          umbrella.set(HIDDEN_PLACE);
        }
        const pourTip = Math.max(
          ...pourTimes.map((pourTime) => rampUpDown(time, pourTime - 1, pourTime - 0.3, pourTime + 0.5, pourTime + 1)),
        );
        const scolding = Math.max(
          rampUpDown(time, 1.6, 2, 3.6, 4),
          rampUpDown(time, 8.6, 9, 10.6, 11),
          rampUpDown(time, 15.6, 16, 17.2, 17.6),
        );
        const windUp = rampUpDown(time, 17.6, 18, 18.5, 19);
        const readiness = Math.max(pourTip, windUp);
        const isHoldingBucket = time < 18.7 || time > 25.8;
        neighbor.at(0.9 + 0, -0.85, 0, 3.5).pose(
          blendPoses(
            blendPoses(
              isHoldingBucket
                ? {
                    ...namedPoses.relax,
                    rightGrip: getBucketGrip(1, 0),
                    leftGrip: getBucketGrip(-1, 0),
                    head: [14, 0, 0],
                  }
                : {
                    ...namedPoses.belt,
                    head: [14, 0, 0],
                  },
              {
                ...(isHoldingBucket
                  ? {
                      leftGrip: getBucketGrip(-1, 0),
                    }
                  : {}),
                rightArm: [120 + 30 * Math.sin(time * 14), 10, 0],
                rightElbow: 30,
                torso: [14, 0, 0],
                head: [10, 0, 0],
              },
              scolding,
            ),
            {
              rightGrip: getBucketGrip(1, 1),
              leftGrip: getBucketGrip(-1, 1),
              torso: [26, 0, 0],
              head: [16, 0, 0],
            },
            readiness,
          ),
        );
        const leftHand = neighbor.hand('L');
        const rightHand = neighbor.hand('R');
        const centerX = (leftHand.x + rightHand.x) / 2;
        const bucketFlight = clampUnit((time - 18.4) / 0.62);
        const headPos = violinist.head();
        if (bucketFlight <= 0 || time > 25.8) {
          const tipAngle = 128 * pourTip;
          setBoneOnTorso(bucketBone, neighbor, {
            y: 1.28 + 0.1 * readiness - 0.22 * Math.cos(tipAngle * DEGREE),
            z: 0.36 + 0.14 * readiness - 0.22 * Math.sin(tipAngle * DEGREE),
            pitch: tipAngle,
          });
        } else {
          bucketBone.set(
            bucketFlight > 0
              ? isWearingBucket
                ? {
                    x: headPos.x + ((time < 19.05) as boolean, 0),
                    y: headPos.y + 0.17 + 0.02 * Math.abs(bowSwing),
                    z: headPos.z,
                    pitch: 180,
                    scale: 1,
                  }
                : bucketFlight < 1
                  ? {
                      x: lerp(centerX, headPos.x, bucketFlight),
                      y: lerp(3.5 + 1, headPos.y + 0.17, bucketFlight * bucketFlight),
                      z: lerp(-0.2, headPos.z, bucketFlight),
                      pitch: 180 * bucketFlight + 20,
                    }
                  : HIDDEN_PLACE
              : time > 25.8
                ? HIDDEN_PLACE
                : {
                    x: centerX,
                    y: lerp(leftHand.y - 0.38, leftHand.y - 0.1, pourTip),
                    z: leftHand.z + 0.12,
                    pitch: 128 * pourTip,
                  },
          );
        }
        waterDrops.forEach((drop, i) => {
          let isVisible = 0;
          for (const pourTime of pourTimes) {
            const fall = (time - pourTime + 0.1 - i * 0.02) / 0.62;
            if (fall <= 0 || fall >= 1.75) {
              continue;
            }
            isVisible = 1;
            const offsetX = (seededNoise(i) - 0.5) * 0.5;
            const landZ = 0.35 + 0.5 * seededNoise(i + 50);
            const hitY = pourTime > 9 ? 2.65 : 1.75;
            const y = 3.5 + 0.75 - (3.5 + 0.75 - hitY) * fall * fall;
            if (fall < 1) {
              drop.set({
                x: 0.9 + offsetX,
                y,
                z: lerp(-0.15, landZ, fall),
                scale: 0.8 + fall * 0.5,
              });
            } else {
              const splash = (fall - 1) / 0.75;
              const angle = i * 2.4;
              const spread = (pourTime > 9 ? 1.3 : 0.9) * splash + 0.2;
              drop.set({
                x: 0.9 + offsetX + Math.cos(angle) * spread,
                y: Math.max(0.05, hitY + 0.5 * splash - (hitY + 0.4) * splash * splash),
                z: landZ + Math.sin(angle) * spread * 0.8,
                scale: 1 - 0.6 * splash,
              });
            }
          }
          if (!isVisible) {
            drop.set(HIDDEN_PLACE);
          }
        });
        puddleBone.set(
          time > 5.7
            ? {
                x: 0.9,
                y: 0.012,
                z: 0.8,
                scale:
                  smoothStepPose(time, 5.7, 6.6) * (1 + 0.15 * smoothStepPose(time, 12.5, 13.5)) * (1 - smoothStepPose(time, 24, 26.6)) +
                  0.001,
              }
            : HIDDEN_PLACE,
        );
        notes.forEach((note, i) => {
          const t = (time * 0.3 * tempo + i / 8) % 1;
          note.set(
            playing > 0.5
              ? {
                  x: 0.9 - 0.5 - t * 0.9 * Math.sin(i * 2) + 0.3 * Math.sin(time * 2 + i),
                  y: 1.8 + t * 2.1,
                  z: 0.8 + 0.3 * Math.cos(i),
                  scale: Math.sin(t * Math.PI) * 1.25 + 0.001,
                  roll: 14 * Math.sin(time * 3 + i),
                }
              : HIDDEN_PLACE,
          );
        });
        listeners.forEach((listener, i) =>
          listener.pose(
            time > 19.4 && time < 25
              ? {
                  rightGrip: shiftHandPose(handPoses.clapHand, -0.05 - 0.045 * Math.sin(time * 16 + i), 0.08, 0),
                  leftGrip: mirrorHandPose(shiftHandPose(handPoses.clapHand, -0.05 - 0.045 * Math.sin(time * 16 + i), 0.08, 0)),
                  head: [-10, 0, 0],
                }
              : {
                  ...namedPoses.crossed,
                  head: [(time > 4.6 && time < 7) || (time > 11.6 && time < 14) ? -24 : -4, 0, 6 * Math.sin(time + i)],
                },
          ),
        );
        stopBubble.show(
          0.9 - 0.3,
          3.5 + 1.95,
          -0.4,
          Math.max(rampUpDown(time, 1.6, 1.9, 4.2, 4.5), rampUpDown(time, 15.6, 15.9, 17.4, 17.6) * 1.15),
        );
        vivaldiBubble.show(0.9 - 0.9, 2.15, 1.1, rampUpDown(time, 8, 8.3, 10.8, 11));
        bravoBubble.show(-2.3, 2.1, 1.2, rampUpDown(time, 19.6, 19.9, 24.4, 24.8));
      },
    };
  },
};

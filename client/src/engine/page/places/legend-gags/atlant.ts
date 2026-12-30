import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  attachMeshToHand,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  poseWithHands,
  rampUpDown,
  worldToActorSpace,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { handsUpPose, lyingPose } from './kit.ts';
import { Vector3 } from 'three';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const atlantScene: Scene = {
  id: 'atlant',
  title: 'Атлант на перерыве',
  words: ['атланты', 'эрмитаж', 'палец', 'на удачу', 'миллионная', 'туристы'],
  x: 74.3,
  y: 206,
  yaw: 127,
  cameraView: [0.7, 8.6, 0.5, -1, 7],
  clear: 9,
  size: 40,
  note: 'Туристы веками трут атлантам палец на удачу. Никто не спросил, щекотно ли.',
  build(stage) {
    const graniteHex = '#8a9098';
    const granite = linearColor(graniteHex);
    const atlas = stage.man({
      x: -1.5,
      z: -2.1,
      a: 14,
      height: 6.4,
      top: graniteHex,
      pants: graniteHex,
      skin: graniteHex,
      hair: '#767c84',
      shoes: graniteHex,
      beard: 1,
      rightHandPose: 1,
      pose: namedPoses.sit,
    });
    stage.mesh(
      {
        man: atlas,
        hold: 'hip',
      },
      (loincloth) =>
        loincloth.loft(
          [ellipseRing(-0.3, 0, 0.03, 0.27, 0.25, 12), ellipseRing(-0.05, 0, 0, 0.21, 0.17, 12), ellipseRing(0.08, 0, 0, 0.185, 0.145, 12)],
          linearColor('#a2a8b0'),
        ),
    );
    stage.mesh(
      {
        x: -1.75,
        z: -2.65,
        a: 14,
      },
      (plinth) => {
        plinth.box(0, 0, 0, 2.5, 1.5, 1.7, linearColor('#8d7a72'));
        plinth.box(0, 1.5, 0, 2.7, 0.14, 1.9, linearColor('#a08c84'));
      },
    );
    stage.solid(-1.6, -2, 1.3);
    addSignPanel(
      stage,
      {
        x: -4.7,
        y: 0.75,
        z: -0.4,
        a: 16,
        two: 1,
      },
      2,
      1.15,
      `\u041F\u0415\u0420\u0415\u0420\u042B\u0412
15 \u043C\u0438\u043D\u0443\u0442
\u043F\u043E\u0440\u0442\u0438\u043A \u043D\u0435 \u0442\u0440\u043E\u0433\u0430\u0442\u044C`,
      {
        background: '#f6c915',
        edge: '#17181a',
      },
    );
    stage.mesh(
      {
        x: -4.7,
        z: -0.44,
        a: 16,
      },
      (signPosts) => {
        for (const side of [-1, 1]) {
          signPosts.box(side * 0.8, 0, 0, 0.07, 1.5, 0.05, linearColor('#6a4a30'));
        }
      },
    );
    attachMeshToHand(stage, atlas, 'R', (mug) => {
      mug.cylinder(
        0,
        -0.09,
        0,
        [
          [0.045, 0],
          [0.052, 0.02],
          [0.056, 0.17],
          [0.048, 0.17],
        ],
        linearColor('#b8322a'),
        12,
      );
      mug.cylinder(
        0,
        0.06,
        0,
        [
          [0, 0],
          [0.048, 0],
        ],
        linearColor('#5a2c10'),
        12,
      );
    });
    const steamPuffs: Bone[] = [];
    for (let i = 0; i < 5; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.2, [0.95, 0.95, 0.95, 0], 8),
      );
      steamPuffs.push(bone);
    }
    const toeBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: toeBone,
      },
      (toe) => addSphereShape(toe, 0, 0, 0, 0.24, linearColor('#ffc838', 0.1), 12, 0.8, 1, 1.2),
    );
    const glintBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: glintBone,
      },
      (glint) => {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const rayLength = i % 2 ? 0.55 : 0.95;
          addTubePath(
            glint,
            [
              [0, 0, 0],
              [Math.cos(angle) * rayLength, Math.sin(angle) * rayLength, 0],
            ],
            [0.05, 0.004],
            [1, 0.95, 0.6, 0.95],
            4,
          );
        }
      },
    );
    stage.mesh(
      {
        x: 4.9,
        z: -0.4,
        a: -12,
      },
      (luckMat) => {
        luckMat.box(0, 0, 0, 2.7, 0.55, 2.2, linearColor('#1f6fd0'));
        luckMat.box(0, 0.55, 0, 2.6, 0.04, 2.1, linearColor('#2f86ea'));
      },
    );
    addSignPanel(
      stage,
      {
        x: 4.9 - 0.23,
        y: 0.05,
        z: 0.71,
        a: -12,
      },
      2.2,
      0.46,
      'УДАЧА',
      {
        background: '#1f6fd0',
        textColor: '#ffffff',
      },
    );
    const touristLooks: [string, number, HatKind, string?][] = [
      ['#e8452c', 0, 'cap', '#f2f2f2'],
      ['#2fae6e', 1, 'none'],
      ['#8a4fd0', 0, 'beanie', '#f2c21a'],
    ];
    const tourists = touristLooks.map(([topColor, isFemale, hat, hatColor], i) => {
      const tourist = stage.man({
        x: 1.6 + i,
        z: 0.6,
        a: -90,
        isFemale,
        top: topColor,
        pants: i == 1 ? '#d8c8a0' : '#3a4a66',
        phone: i % 2,
        hat,
        hatc: hatColor,
        long: isFemale,
      });
      stage.mesh(
        {
          man: tourist,
          hold: 'back',
        },
        (backpack) => backpack.box(0, -0.22, -0.1, 0.32, 0.44, 0.2, linearColor(['#1f3f8a', '#f2a81e', '#17181a'][i])),
      );
      return tourist;
    });
    const luckBubble = createThoughtSign(stage, 'На удачу!', 2);
    const ticklishBubble = createThoughtSign(
      stage,
      `\u0425\u0438-\u0445\u0438-\u0445\u0438!
\u0429\u0435\u043A\u043E\u0442\u043D\u043E!`,
      3.2,
    );
    const nextBubble = createThoughtSign(stage, 'Следующий', 2.5);
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const turnIndex = Math.min(2, (time / 8) | 0);
        const turnTime = time < 24 ? time - turnIndex * 8 : -1;
        const rubbing = turnTime < 0 ? 0 : rampUpDown(turnTime, 1.6, 2, 4.4, 4.6);
        const kick = turnTime < 0 ? 0 : rampUpDown(turnTime, 4.5, 4.75, 5.1, 5.9);
        const tickle = turnTime < 0 ? 0 : rampUpDown(turnTime, 2.4, 3, 4.4, 4.7);
        const giggle = tickle * Math.sin(time * 26);
        atlas.pose({
          ...namedPoses.sit,
          leftLeg: [84 - 6 * tickle * Math.abs(Math.sin(time * 9)), 5],
          rightLeg: [84, 9],
          leftKnee: 86 - 68 * kick + 6 * tickle * Math.sin(time * 18),
          rightKnee: 88,
          torso: [4 - 10 * tickle - 8 * kick, 0, 3 * giggle],
          head: [14 - 26 * tickle, 10, 4 * giggle],
          rightGrip: {
            ...blendPoses(
              {
                rightGrip: handPoses.holdCup,
              },
              {
                rightGrip: handPoses.sipCup,
              },
              rampUpDown(time % 8, 6, 6.6, 7.2, 7.8),
            ).rightGrip!,
            a: undefined,
          },
          free: 0,
        });
        const toePoint = new Vector3(0.1, 0.06, 0.16).applyMatrix4(atlas.boneMatrices[8]);
        const shine = 0.4 + 0.65 * smoothStepPose(time, 1, 20);
        toeBone.set({
          x: toePoint.x,
          y: toePoint.y,
          z: toePoint.z,
          scale: 0.7 + 0.45 * shine,
        });
        glintBone.set({
          x: toePoint.x - 0.1,
          y: toePoint.y + 0.1,
          z: toePoint.z + 0.45,
          roll: time * 40,
          scale: (0.6 + 1.3 * shine) * (0.75 + 0.25 * Math.sin(time * 7)) * (1 - kick) + 0.001,
        });
        const mugHand = atlas.hand('R');
        steamPuffs.forEach((puff, i) => {
          const t = (time * 0.35 + i / 5) % 1;
          puff.set({
            x: mugHand.x + 0.15 * Math.sin(i * 3 + time),
            y: mugHand.y + 0.5 + t * 1.3,
            z: mugHand.z,
            scale: Math.sin(t * Math.PI) * 0.9 + 0.001,
          });
        });
        tourists.forEach((tourist, i) => {
          const sinceTurn = time - i * 8;
          const queueX = 2 + i * 1;
          const queueZ = 1;
          if (time >= 24 || sinceTurn < 0) {
            const x = time >= 24 ? queueX : queueX - Math.min(turnIndex, i) * 1 + (time < 24 && i > turnIndex ? -0 : 0);
            if (time >= 24) {
              const back = smoothStepPose(time, 24.2, 26);
              tourist
                .at(lerp(4.9, queueX, back), lerp(1.7, queueZ, back), ((back > 0 && back < 1) as boolean, -90))
                .pose(back > 0 && back < 1 ? makeWalkPose(back * 3, 0.8) : namedPoses.relax);
              return;
            }
            tourist.at(x, queueZ, -90).pose(i % 2 ? namedPoses.phone : namedPoses.relax);
            return;
          }
          const startX = queueX - i * 1;
          if (sinceTurn < 1.5) {
            const approach = smoothStepPose(sinceTurn, 0, 1.4);
            tourist
              .at(lerp(startX, toePoint.x + 0.62, approach), lerp(queueZ, toePoint.z + 0.1, approach), -90)
              .pose(approach < 1 && approach > 0 ? makeWalkPose(approach * 1.4, 0.8) : namedPoses.relax);
          } else if (sinceTurn < 4.7) {
            tourist.at(toePoint.x + 0.62, toePoint.z + 0.1, -90, 0);
            const getRubGrip = (side: number) => {
              const grip = worldToActorSpace(tourist, [toePoint.x + 0.17, toePoint.y + 0.17, toePoint.z]);
              return {
                root: 1,
                handPoint: [grip[0] - 0.07 * side + 0.04 * Math.sin(time * 20), grip[1] + 0.02 * side * Math.sin(time * 20), grip[2]],
                fingerDirection: [0.1 * side, 0.6, 0.8],
                palmNormal: [0, -0.8, 0.6],
                elbowDirection: [-0.7 * side, -1, 0],
              };
            };
            tourist.pose(
              blendPoses(
                namedPoses.relax,
                poseWithHands(
                  {
                    ...namedPoses.squat,
                    head: [10, 0, 0],
                  },
                  getRubGrip(1),
                  getRubGrip(-1),
                ),
                smoothStepPose(sinceTurn, 1.5, 1.9),
              ),
            );
          } else if (sinceTurn < 6.5) {
            const flight = clampUnit((sinceTurn - 4.7) / 1.7);
            tourist.at(
              lerp(toePoint.x + 0.62, 4.9, flight),
              lerp(toePoint.z + 0.1, -0.4, flight),
              -90,
              lerp(0, 0.62, flight) + 4 * 3.1 * flight * (1 - flight),
            );
            tourist.pose({
              ...handsUpPose,
              tilt: -flight * 450,
              free: 1,
              leftLeg: [30 * Math.sin(sinceTurn * 14), 14],
              rightLeg: [-30 * Math.sin(sinceTurn * 14), 14],
              leftArm: [150, 50, 0],
              rightArm: [150, 50, 0],
            });
          } else {
            const landing = smoothStepPose(sinceTurn, 7.2, 8.6);
            tourist
              .at(
                4.9,
                lerp(-0.4, 1.7 + 0 * i, landing),
                0,
                landing < 0.4 ? 0.62 - 0.04 * Math.sin(sinceTurn * 9) * Math.exp(-(sinceTurn - 6.5) * 3) : 0,
              )
              .pose(
                landing < 0.1
                  ? {
                      ...lyingPose,
                    }
                  : landing < 1
                    ? makeWalkPose(landing * 2, 0.8)
                    : handsUpPose,
              );
          }
        });
        luckBubble.show(toePoint.x + 0.9, 2.15, toePoint.z + 0.2, rampUpDown(turnTime, 1.7, 1.9, 3, 3.2));
        ticklishBubble.show(-1.5, 5, -1.2, tickle);
        nextBubble.show(-1.5, 5, -1.2, rampUpDown(turnTime, 6, 6.3, 7.4, 7.7));
      },
    };
  },
};

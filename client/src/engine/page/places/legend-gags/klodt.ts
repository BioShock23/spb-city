import { Matrix4, Quaternion, Vector3 } from 'three';
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
  tossInArc,
} from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createHorse } from '../scene-props.ts';
import { legendNoise, lyingPose } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

const linkUpAxis = new Vector3(0, 1, 0);

const linkStart = new Vector3();

const linkDirection = new Vector3();

const linkRotation = new Quaternion();

const linkScale = new Vector3();

const linkMatrix = new Matrix4();

const stretchLink = (bone: Bone, fromPoint: number[], toPoint: number[], thickness = 1) => {
  linkStart.set(...(fromPoint as Vec3));
  linkDirection.set(...(toPoint as Vec3)).sub(linkStart);
  const span = linkDirection.length() || 0.001;
  return bone.set(
    linkMatrix
      .compose(
        linkStart,
        linkRotation.setFromUnitVectors(linkUpAxis, linkDirection.divideScalar(span)),
        linkScale.set(thickness, span, thickness),
      )
      .clone(),
  );
};

const bronzeColor = '#2c2723';

export const klodtScene: Scene = {
  id: 'klodt',
  title: 'Конь Клодта отошёл попить',
  words: ['клодт', 'аничков мост', 'конь', 'фонтанка', 'водопой', 'бронзовый конь'],
  x: 1492.6,
  y: -683,
  yaw: 201,
  cameraView: [1.5, 9, 0.2, -1, 1],
  clear: 9,
  note: 'Четверо на мосту держат лицо. Этот пятый, запасной: коней Клодта отливали не раз, копии уезжали в Берлин и Неаполь.',
  build(stage) {
    const bronze = linearColor(bronzeColor, 0.12);
    const horse = createHorse(
      stage,
      {
        x: 0,
        z: 0,
        a: 90,
        scale: 1.55,
      },
      bronzeColor,
      '#231f1c',
      0.12,
    );
    horse.b;
    stage.solid(() => [horse.placement.x!, horse.placement.z!, 1.3]);
    const bellyBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: bellyBone,
      },
      (belly) => addSphereShape(belly, 0, 0, 0, 0.5, bronze, 16, 0.85, 1, 1.25),
    );
    stage.mesh(
      {
        x: -3.1,
        z: -3.4,
        a: 10,
      },
      (pedestal) => {
        pedestal.box(0, 0, 0, 2.7, 0.25, 1.9, linearColor('#8d6f66'));
        pedestal.box(0, 0.25, 0, 2.4, 1.25, 1.6, linearColor('#a5847a'));
        pedestal.box(0, 1.5, 0, 2.7, 0.18, 1.9, linearColor('#96786e'));
        for (const [x, z] of [
          [-0.7, 0.35],
          [-0.75, -0.35],
          [0.6, 0.3],
          [0.65, -0.4],
        ]) {
          pedestal.cylinder(
            x,
            1.68,
            z,
            [
              [0.13, 0],
              [0.13, 0.012],
              [0, 0.013],
            ],
            linearColor('#4c3b35'),
            10,
          );
        }
      },
    );
    stage.mesh(
      {
        x: -3.1,
        z: -3.24,
        a: 10,
      },
      (signPosts) => {
        for (const side of [-1, 1]) {
          signPosts.box(side * 0.9, 1.6, 0, 0.09, 1.2, 0.05, linearColor('#6a4a30'));
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: -3.1,
        y: 2.55,
        z: -3.2,
        a: 10,
      },
      2.5,
      1.15,
      `\u0423\u0428\u0401\u041B \u041F\u041E\u041F\u0418\u0422\u042C
\u0431\u0443\u0434\u0443 \u0447\u0435\u0440\u0435\u0437 5 \u043C\u0438\u043D\u0443\u0442`,
      {
        background: '#f6f1e2',
        edge: '#17181a',
      },
    );
    const tamer = stage.man({
      x: -2.5,
      z: 1.1,
      a: 90,
      height: 2.55,
      top: bronzeColor,
      pants: bronzeColor,
      skin: bronzeColor,
      hair: '#3a3129',
      shoes: bronzeColor,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    stage.mesh(
      {
        man: tamer,
        hold: 'hip',
      },
      (loincloth) =>
        loincloth.loft(
          [ellipseRing(-0.36, 0, 0, 0.26, 0.23, 12), ellipseRing(-0.05, 0, 0, 0.2, 0.16, 12), ellipseRing(0.06, 0, 0, 0.18, 0.14, 12)],
          bronze,
        ),
    );
    const reinsBone = stage.bone();
    stage.mesh(
      {
        bone: reinsBone,
      },
      (reins) =>
        reins.cylinder(
          0,
          0,
          0,
          [
            [0.022, 0],
            [0.022, 1],
          ],
          linearColor('#2b241e'),
          6,
        ),
    );
    const gushBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: gushBone,
      },
      (gush) => {
        for (let jetIndex = 0; jetIndex < 5; jetIndex++) {
          addTubePath(
            gush,
            [0, 1, 2, 3, 4, 5].map((j) => [
              Math.cos(j * 2.4 + jetIndex * 1.26) * 0.07 * (1 - j * 0.12),
              -j * 0.2,
              Math.sin(j * 2.4 + jetIndex * 1.26) * 0.07 * (1 - j * 0.12),
            ]),
            0.05,
            linearColor(jetIndex % 2 ? '#7fc0e0' : '#c8ecf8', 0.1),
            6,
          );
        }
      },
    );
    const waterDrops: Bone[] = [];
    for (let i = 0; i < 34; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (drop) => addSphereShape(drop, 0, 0, 0, 0.1 + 0.09 * legendNoise(i), linearColor(i % 3 ? '#8fd0ea' : '#e8f8ff', 0.1), 7),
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
            [1.3, 0],
            [1.3, 0.012],
            [0, 0.014],
          ],
          linearColor('#5a7f92', 0.1),
          20,
          1.2,
          0.8,
        ),
    );
    const hoofSparks: Bone[] = [];
    for (let i = 0; i < 8; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (spark) => spark.box(0, 0, 0, 0.05, 0.05, 0.16, [1, 0.7, 0.25, 0.95]),
      );
      hoofSparks.push(bone);
    }
    const goHomeBubble = createThoughtSign(stage, 'Домой! На мост!', 2.9);
    const gulpBubble = createThoughtSign(stage, 'Глоть… глоть…', 2.7);
    const tastyBubble = createThoughtSign(
      stage,
      `\u0412\u043A\u0443\u0441\u043D\u0430\u044F.
\u0421 \u043E\u0433\u0443\u0440\u0447\u0438\u043A\u043E\u043C.`,
      2.6,
    );
    return {
      tick(clock: number) {
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const walkToWater = smoothStepPose(time, 1.2, 4.4);
        const drinking = rampUpDown(time, 4.6, 5.6, 12, 12.8);
        const turnAway = smoothStepPose(time, 12.8, 14.2);
        const spitTime = clampUnit((time - 14.8) / 2.6);
        const walkHome = smoothStepPose(time, 22.6, 25.6);
        const turnHome = smoothStepPose(time, 25.8, 27.3);
        const horseX = lerp(lerp(-1.1, 1.15, walkToWater), -1.1, walkHome);
        const horseHeading = 90 + 180 * turnAway + (walkHome > 0 ? 180 * turnHome : 0);
        const isWalking =
          (time > 1.2 && time < 4.4) || (time > 22.6 && time < 25.6) || (time > 12.8 && time < 14.2) || (time > 25.8 && time < 27.3);
        const swallow = time > 5 && time < 12 ? Math.sin(time * 5) * 0.06 : 0;
        horse.set(
          {
            x: horseX - Math.max(0, swallow),
            z: -0.4,
            a: horseHeading,
          },
          (clock < 0 ? 0 : 4 * Math.sin(time * 2)) + 88 * drinking + (time > 14.5 && time < 17.6 ? -18 : 0),
          isWalking ? time * 0.8 : null,
          0,
        );
        const fullness = smoothStepPose(time, 5.4, 12) * (1 - smoothStepPose(time, 14.9, 17.2));
        bellyBone.set(
          fullness < 0.02
            ? HIDDEN_PLACE
            : {
                x: horseX + 0.05,
                y: 1.72 - 0.1 * fullness,
                z: -0.4,
                a: 90,
                scale: lerp(0.6, 0.96, fullness),
              },
        );
        gushBone.set(
          drinking > 0.95
            ? {
                x: horseX + 2.5 + 0.03 * Math.sin(time * 30),
                y: 1.25,
                z: -0.4,
                a: time * 400,
                scale: [2, 3.6, 2],
              }
            : HIDDEN_PLACE,
        );
        const tamerX = lerp(lerp(-3, -1.25, walkToWater), -2.1, smoothStepPose(time, 17.6, 18.4));
        const dragged = smoothStepPose(time, 15.2, 15.8) * (1 - smoothStepPose(time, 20, 21.6));
        const pullDirection = [0.3, -0.58, 0.78];
        const tugWobble = 0.03 * Math.sin(time * 5);
        const pullPose = {
          rightGrip: makeHandPose('R', [0.05, 1.23, 0.44 + tugWobble], pullDirection),
          leftGrip: makeHandPose('L', [-0.02, 1.37, 0.26 + tugWobble], pullDirection),
          tilt: -22,
          leftLeg: [34, 4],
          rightLeg: [18, 6],
          leftKnee: 14,
          rightKnee: 22,
          head: [-6, 0, 0],
        };
        tamer.at(time > 22.6 ? lerp(-2.1, -3, smoothStepPose(time, 22.6, 25.6)) : tamerX - 0.5 * dragged, 1, 90, 0);
        tamer.pose(
          blendPoses(
            time > 12.6 && time < 15.1
              ? {
                  ...namedPoses.belt,
                  head: [-10, 0, 0],
                }
              : time > 21
                ? namedPoses.relax
                : clock < 0
                  ? {
                      ...pullPose,
                      tilt: -10,
                    }
                  : pullPose,
            lyingPose,
            dragged,
          ),
        );
        const muzzlePoint = [horseX + (horseHeading > 180 ? -1 : 1) * (drinking > 0.5 ? 1.2 : 1.1), drinking > 0.5 ? 1.9 : 2.3, 0.42];
        if (time < 12.5) {
          const hand = tamer.hand('L');
          stretchLink(reinsBone, [hand.x, hand.y, hand.z], muzzlePoint);
        } else {
          reinsBone.set(HIDDEN_PLACE);
        }
        hoofSparks.forEach((spark, i) => {
          const t = (time * 3 + i / 8) % 1;
          spark.set(
            walkToWater > 0.03 && walkToWater < 0.97
              ? {
                  x: tamer.x + 0.55 - t * 1.3,
                  y: 0.05 + t * 0.5 * legendNoise(i),
                  z: 1 + (legendNoise(i + 9) - 0.5) * 0.7,
                  a: 90,
                  scale: 1 - t,
                }
              : HIDDEN_PLACE,
          );
        });
        waterDrops.forEach((drop, i) => {
          const flight = clampUnit((spitTime * 2.6 - i * 0.045) / 0.62);
          tossInArc(
            drop,
            [horseX - 2, 2.7, -0.3],
            [-2.7 - 1.2 * (legendNoise(i) - 0.3), 0.25, 1 + (legendNoise(i + 40) - 0.5) * 1.3],
            flight,
            0.55 + 0.3 * legendNoise(i + 7),
            {
              scale: 0.7 + flight,
            },
          );
        });
        puddleBone.set(
          time > 15.6
            ? {
                x: -2.8,
                y: 0.012,
                z: 1,
                scale: smoothStepPose(time, 15.6, 17.6) * (1 - smoothStepPose(time, 23, 26)) + 0.001,
              }
            : HIDDEN_PLACE,
        );
        goHomeBubble.show(tamer.x - 0.2, 3.15, 1.2, rampUpDown(time, 0.4, 0.7, 4.2, 4.5));
        gulpBubble.show(1, 3.2, -0.2, rampUpDown(time, 6, 6.3, 11, 11.4));
        tastyBubble.show(horseX - 0.7, 3.75, -0.2, rampUpDown(time, 18, 18.3, 22, 22.4));
      },
    };
  },
};

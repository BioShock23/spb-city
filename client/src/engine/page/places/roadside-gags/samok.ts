import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, clampNonNegative } from './kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, Stage } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

/** сетка прокатного самоката на кости */
interface DominoScooter extends Bone {
  /** наклон, градусы */
  r?: number;
}

export const addScooter = (stage: Stage, bone: Bone, color: string) =>
  stage.mesh(
    {
      bone,
    },
    (painter: PropShape) => {
      const black = linearColor('#22252a');
      const paint = linearColor(color, 0.1);
      painter.box(0, 0.1, -0.05, 0.17, 0.05, 0.86, paint);
      painter.box(0, 0.15, -0.05, 0.14, 0.01, 0.7, black);
      for (const wheelZ of [-0.5, 0.5]) {
        addTubePath(
          painter,
          [
            [-0.03, 0.1, wheelZ],
            [0.03, 0.1, wheelZ],
          ],
          0.1,
          linearColor('#101114'),
          12,
        );
      }
      addTubePath(
        painter,
        [
          [0, 0.14, 0.38],
          [0, 0.24, 0.47],
          [0, 1.08, 0.36],
        ],
        0.03,
        paint,
        7,
      );
      addTubePath(
        painter,
        [
          [-0.25, 1.08, 0.36],
          [0.25, 1.08, 0.36],
        ],
        0.02,
        black,
        6,
      );
      painter.box(0, 1.08, 0.38, 0.09, 0.05, 0.09, black);
      painter.box(0, 0.1, -0.5, 0.1, 0.08, 0.1, paint);
    },
  );

export const samokScene: Scene = {
  id: 'samok',
  title: 'Кладбище самокатов',
  words: ['самокат', 'кикшеринг', 'кладбище', 'аренда', 'домино', 'тургенева', 'коломна'],
  x: -1490,
  y: -2308,
  yaw: 150,
  cameraView: [0.2, 8.4, 0.2, 0, 1],
  size: 20,
  clear: 8,
  note: 'Зимой их увозят на склад, летом они ложатся поперёк тротуара сами. Один ещё мигает.',
  build(stage) {
    const addScooterTo = (bone: Bone, color: string) => addScooter(stage, bone, color);
    const scooterColors = ['#7ad03a', '#f4f4f0', '#ffd21a'];
    const rowX = (i: number) => -3.6 + i * 0.66;
    const dominoRow = [...Array(11)].map((unused, i): DominoScooter => {
      const bone = stage.bone();
      addScooterTo(bone, scooterColors[i % 3]);
      return bone;
    });
    for (let i = 0; i < 7; i++) {
      const bone = stage.bone({
        x: -3.4 + i * 1.15 + 0.2 * Math.sin(i * 5),
        y: 0.06 + 0.05 * (i % 2),
        z: -2.1 - 0.5 * Math.sin(i * 2.3),
        a: i * 77,
        roll: i % 2 ? 84 : -84,
      });
      addScooterTo(bone, scooterColors[(i * 2) % 3]);
    }
    const epitaphs: [string, number, number][] = [
      [
        `\u0421\u0410\u041C\u041E\u041A\u0410\u0422 \u2116 4812
2024 \u2013 2026
\u0411\u0430\u0442\u0430\u0440\u0435\u0439\u043A\u0430 \u043F\u043E\u0434\u0432\u0435\u043B\u0430`,
        -2.6,
        -1.5,
      ],
      [
        `\u0417\u0414\u0415\u0421\u042C \u041B\u0415\u0416\u0418\u0422
\u0412\u0415\u0421\u042C \u0420\u0410\u0419\u041E\u041D`,
        2.9,
        -1.6,
      ],
    ];
    for (const [text, x, z] of epitaphs) {
      stage.mesh(
        {
          x,
          z,
        },
        (painter) => {
          painter.box(0, 0, -0.05, 2, 1.95, 0.12, linearColor('#4a4d52'));
          painter.cylinder(
            0,
            1.85,
            -0.05,
            [
              [1, 0],
              [0.7, 0.28],
              [0, 0.4],
            ],
            linearColor('#4a4d52'),
            14,
            1,
            0.06,
          );
          for (let i = 0; i < 12; i++) {
            const angle = i * 2.4;
            addSphereShape(
              painter,
              Math.cos(angle) * 0.6,
              0.06 + 0.03 * (i % 3),
              0.24 + Math.sin(angle) * 0.1,
              0.07,
              linearColor(['#e0467a', '#f2b705', '#f4f4f0'][i % 3]),
              6,
            );
          }
        },
      );
      addSignPanel(
        stage,
        {
          x,
          y: 0.72,
          z: 0.016 + z,
        },
        1.86,
        1.2,
        text,
        {
          background: '#5c6066',
          textColor: '#f4f0e4',
        },
      );
    }
    stage.mesh(
      {
        x: 0.1,
        z: -1.5,
      },
      (painter) => {
        const wreathGreen = linearColor('#2f6a34');
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * TAU;
          addSphereShape(painter, Math.cos(angle) * 0.42, 1.22 + Math.sin(angle) * 0.42, 0, 0.12, wreathGreen, 6);
          if (i % 3 == 0) {
            addSphereShape(painter, Math.cos(angle) * 0.42, 1.22 + Math.sin(angle) * 0.42, 0.1, 0.07, linearColor('#e8231a'), 6);
          }
        }
        painter.box(-0.25, 0.02, 0.03, 0.03, 1.5, 0.03, linearColor('#6a4a2a'));
        painter.box(0.25, 0.02, 0.03, 0.03, 1.5, 0.03, linearColor('#6a4a2a'));
      },
    );
    addSignPanel(
      stage,
      {
        x: 0.1,
        y: 1.1,
        z: -1.37,
      },
      1.15,
      0.24,
      'ОТ КУРЬЕРОВ',
      {
        background: '#e8231a',
        textColor: '#ffe9a0',
      },
    );
    const unusedBone = stage.bone(HIDDEN_PLACE);
    const beaconBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: beaconBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 1.14, 0.47, 0.09, [0.2, 1, 0.35, 0.95], 8);
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * TAU;
          addTubePath(
            painter,
            [
              [Math.cos(angle) * 0.14, 1.14 + Math.sin(angle) * 0.14, 0.48],
              [Math.cos(angle) * 0.27, 1.14 + Math.sin(angle) * 0.27, 0.48],
            ],
            [0.02, 0.006],
            [0.2, 1, 0.35, 0.95],
            4,
          );
        }
      },
    );
    const courier = stage.man({
      x: -4.8,
      z: 1.2,
      a: 90,
      top: '#ff6a13',
      vest: '#c8d400',
      stripe: '#f4f4e8',
      pants: '#2b3038',
      hat: 'beanie',
      hatc: '#33363c',
      beard: 1,
    });
    const granny = stage.man({
      x: 4.6,
      z: -0.4,
      a: -70,
      isFemale: 1,
      height: 1.58,
      top: '#4a3a5a',
      coat: 1,
      skirt: 1,
      hat: 'beanie',
      hatc: '#f2ece0',
      hair: '#dddddd',
      fat: 0.7,
      rightHandPose: 1,
    });
    handPoses.attachToHand(stage, granny, 0, {}, (painter) => {
      addTubePath(
        painter,
        [
          [0, 0, -0.07],
          [0, 0, 0.17],
        ],
        0.017,
        linearColor('#e8d8a0'),
        8,
      );
      addTubePath(
        painter,
        [
          [0, 0, 0.17],
          [0, 0, 0.2],
          [0, 0, 0.25],
        ],
        [0.016, 0.02, 0.002],
        [1, 0.65, 0.15, 0.95],
        6,
      );
    });
    const rideContinuesBubble = createThoughtSign(
      stage,
      `\u041F\u043E\u0435\u0437\u0434\u043A\u0430
\u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0435\u0442\u0441\u044F`,
      2.6,
    );
    const restInPeaceBubble = createThoughtSign(stage, 'Земля пухом', 2.2);
    const aliveBubble = createThoughtSign(stage, 'Живой!', 1.7);
    const toPayBubble = createThoughtSign(stage, 'К оплате 48 210 ₽', 2.8);
    return {
      tick(time: number) {
        time = loopTime(time, 30);
        const clock = clampNonNegative(time);
        const pushTime = 3.4;
        const courierX = clock < 14 ? -4.9 : clock < 24 ? lerp(-4.4, 3.6, (clock - 14) / 10) : lerp(3.6, -4.9, (clock - 24) / 6);
        dominoRow.forEach((scooter, i) => {
          const fallStart = pushTime + 0.2 * i - 0.035 * i * (i > 3 ? 1 : 0);
          const sinceFall = clock - fallStart;
          const maxTilt = i == 10 ? 86 : 58;
          const raiseStart = 14 + ((rowX(i) + 4.4) / 8) * 10;
          const raise = smoothStepPose(clock, raiseStart, raiseStart + 0.55);
          let tilt =
            sinceFall < 0
              ? i == 0
                ? 7 * Math.sin(clock * 5) * smoothStepPose(clock, 0.6, pushTime) + (clock > 2.9 ? 10 * smoothStepPose(clock, 2.9, 3.4) : 0)
                : 0
              : Math.min(maxTilt, (i == 0 ? 10 : 0) + 230 * sinceFall * sinceFall + 14 * sinceFall);
          if (sinceFall > 0 && i == 10 && tilt >= maxTilt) {
            tilt = maxTilt - 7 * Math.abs(Math.sin((sinceFall - 0.5) * 9)) * Math.exp(-(sinceFall - 0.5) * 3);
          }
          if (i == 10 && clock > 8 && clock < 13.4) {
            tilt = maxTilt - 26 * Math.abs(Math.sin(clock * 3.1)) * rampUpDown(clock, 8.2, 8.8, 12.4, 13.2);
          }
          tilt *= 1 - raise;
          scooter.r = tilt;
          scooter.set({
            x: rowX(i) + (sinceFall > 0 ? Math.sin(tilt * DEGREE) * 0.08 : 0),
            y: 0.1 * Math.sin(tilt * DEGREE) * 0.8,
            z: 0.5 + 0.06 * Math.sin(i * 3),
            a: 0,
            roll: -tilt,
          });
          if (i == 10) {
            const isBlinkOn = clock < 13.6 ? clock % 0.8 < 0.45 : clock % 1.6 < 0.5;
            beaconBone.set(
              isBlinkOn
                ? {
                    x: rowX(i),
                    y: 0.08 * Math.sin(tilt * DEGREE),
                    z: 0.5 + 0.06 * Math.sin(i * 3),
                    roll: -tilt,
                  }
                : HIDDEN_PLACE,
            );
          }
        });
        const isRaising = clock > 14;
        const makeRaiseGrips = (time: number, man: PosedPerson) => {
          const scooterIndex = clampUnit(Math.round(((time - 0.4 - 14) * 0.8 - 4.4 + 3.6) / 0.66), 0, 10);
          const tilt = dominoRow[scooterIndex].r || 0;
          const reachStart = 14 + (rowX(scooterIndex) + 4.4) / 0.8;
          const handleDistance = vectorLength(rowX(scooterIndex) + Math.sin(tilt * DEGREE) * 1.08 - man.x, 0.92 - man.z) / man.heightScale;
          const reachWeight =
            rampUpDown(time, reachStart + 0.05, reachStart + 0.25, reachStart + 0.6, reachStart + 0.8) *
            (1 - smoothStepPose(handleDistance, 0.76, 0.92));
          if (reachWeight < 0.02) {
            return {};
          }
          const handlePoint = (offsetX: number) => [
            rowX(scooterIndex) + Math.sin(tilt * DEGREE) * 1.08 + offsetX,
            Math.cos(tilt * DEGREE) * 1.08,
            0.92,
          ];
          return {
            rightGrip: handPoses.to(man, handlePoint(0.17), [0.1, -0.35, 1], [0, -1, -0.35], [-0.7, -0.6, -0.3], {
              w: reachWeight,
            }),
            leftGrip: handPoses.to(man, handlePoint(-0.17), [-0.1, -0.35, 1], [0, -1, -0.35], [0.7, -0.6, -0.3], {
              w: reachWeight,
            }),
          };
        };
        courier.at(courierX, 1.55, clock < 14 ? 90 : clock < 24 ? 125 : -90).pose(
          isRaising
            ? clock < 24
              ? {
                  ...makeWalkPose(courierX / 1.2, 0.7),
                  torso: [14 + 16 * Math.abs(Math.sin(courierX * 4.7)), 0, 0],
                  leftArm: [60 + 30 * Math.sin(courierX * 9), 4, 0],
                  rightArm: [60 + 30 * Math.sin(courierX * 9), 4, 0],
                  leftElbow: 20,
                  rightElbow: 20,
                  ...makeRaiseGrips(clock, courier),
                }
              : makeWalkPose(courierX / 1.5, 1)
            : {
                ...namedPoses.crossed,
                head: [clock > 3.4 && clock < 7 ? 0 : 8, -20, 0],
              },
        );
        const startle = rampUpDown(clock, 10.9, 11.2, 12.6, 13.1);
        const holdCandlePose = {
          ...namedPoses.relax,
          head: [22, 0, 0],
          torso: [10, 0, 0],
          rightGrip: handPoses.grip(0, [-0.03, 1.24, 0.33], [0, 1, 0.05], [0.8, 0, -0.6], [-0.7, -1, -0.2]),
          leftGrip: {
            handPoint: [0.05, 1.15, 0.315],
            fingerDirection: [-0.85, 0.35, 0.2],
            palmNormal: [-0.1, 0.6, -0.75],
            elbowDirection: [0.7, -1, -0.2],
          },
        };
        granny.at(4.6, -0.4, -70).pose(
          blendPoses(
            holdCandlePose,
            {
              ...holdCandlePose,
              head: [0, 0, 0],
              torso: [-8, 0, 0],
              leftGrip: handPoses.toLeftHand(handPoses.handOnCheek),
            },
            startle,
          ),
        );
        restInPeaceBubble.show(4.4, 1.95, -0.3, rampUpDown(clock, 5.6, 5.9, 7.8, 8.1));
        rideContinuesBubble.show(rowX(10) + 0.2, 1.35, 0.8, rampUpDown(clock, 8.3, 8.6, 10.7, 11));
        aliveBubble.show(4.4, 1.95, -0.3, rampUpDown(clock, 11.1, 11.3, 12.8, 13.1));
        toPayBubble.show(rowX(10) + 0.2, 1.35, 0.8, rampUpDown(clock, 13.1, 13.4, 16, 16.4));
      },
    };
  },
};

import {
  HIDDEN_PLACEMENT,
  addBoneMesh,
  addIceHole,
  addPolygon,
  glossColor,
  handsToHeadPose,
  headingDegrees,
  horizontalRing,
  isWinterTime,
  localSpot,
  makeCueTrigger,
  placementMatrix,
  playSceneSound,
  shrugPose,
  signTexture,
  verticalRing,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const sealScene: Scene = {
  id: 'seal',
  win: 2,
  title: 'Тюлень Крошик',
  words: 'нерпа крошик стрелка',
  x: -450.1,
  y: 527.4,
  yaw: 263,
  z: -2.05,
  see: 240,
  near: 55,
  r: 34,
  size: 20,
  from: localSpot(-450.1, 527.4, 263, 0.7, 5.9, 1.15, 0, -26),
  note: 'Крошик десять лет отказывался от свободы: там не кормят. В 2026-м всё-таки уплыл. Здесь ещё думает',
  build(stage) {
    const isWinter = isWinterTime(stage);
    if (isWinter) {
      addIceHole(stage, 5.5, 0.55, 0.95);
    }
    const cue = makeCueTrigger();
    const deckWood = glossColor('#8a6b45');
    const cageSteel = glossColor('#7d858b', 0.1);
    const sealGrey = glossColor('#8b9097', 0.08);
    const spotDark = glossColor('#4a4e55');
    stage.mesh({}, (painter) => {
      for (let i = 0; i < 18; i++) {
        painter.box(-4.25 + i * 0.5, 0, 0, 0.46, 0.12, 4.4, i % 3 ? deckWood : glossColor('#7b5d3a'));
      }
      for (const z of [-1.7, 1.7]) {
        for (const x of [-3, 0, 3]) {
          painter.cylinder(
            x,
            -0.5,
            z,
            [
              [0.32, 0],
              [0.32, 0.5],
            ],
            glossColor('#2f5b87'),
            10,
          );
        }
      }
    });
    stage.mesh(
      {
        x: -2.9,
        y: 0.12,
      },
      (painter) => {
        const addBar = (x: number, y: number, z: number, barWidth: number, barHeight: number, barDepth: number) => painter.box(x, y, z, barWidth, barHeight, barDepth, cageSteel);
        for (const z of [-0.75, 0.75]) {
          addBar(0, 0, z, 2.1, 0.06, 0.06);
          addBar(0, 1.15, z, 2.1, 0.06, 0.06);
          for (let i = 0; i < 9; i++) {
            addBar(-1.02 + i * 0.255, 0, z, 0.03, 1.2, 0.03);
          }
        }
        for (let i = 0; i < 7; i++) {
          addBar(-1.02, 0, -0.75 + i * 0.25, 0.03, 1.2, 0.03);
          addBar(-1.02 + i * 0.34, 1.17, 0, 0.03, 0.03, 1.5);
        }
        painter.box(0, 0, 0, 2.1, 0.04, 1.5, glossColor('#b9a26a'));
        addBar(1.02, 1.15, 0, 0.06, 0.06, 1.56);
        addBar(1.05, 2.4, 0, 0.04, 0.05, 1.5);
        for (let i = 0; i < 7; i++) {
          addBar(1.05, 1.2, -0.72 + i * 0.24, 0.03, 1.22, 0.03);
        }
      },
    );
    stage.panel(
      {
        x: -2.9,
        y: 1.36,
        z: 0.8,
      },
      1.5,
      0.42,
      signTexture(stage, 300, 84, '#fff', [['КРОШИК', 58, '#2f5bb7']]),
    );
    const bodyBone = stage.bone();
    const headBone = stage.bone();
    const tailBone = stage.bone();
    const flipperBones = [stage.bone(), stage.bone()];
    stage.mesh(
      {
        bone: bodyBone,
      },
      (painter) => {
        painter.loft(
          [
            [-0.95, 0.12, 0.09, 0.13],
            [-0.7, 0.27, 0.21, 0.23],
            [-0.3, 0.45, 0.37, 0.37],
            [0.1, 0.52, 0.44, 0.43],
            [0.45, 0.44, 0.41, 0.44],
            [0.7, 0.32, 0.34, 0.46],
            [0.85, 0.24, 0.27, 0.5],
          ].map(([z, radiusX, radiusY, centerY]) => verticalRing(z, centerY, radiusX, radiusY, 14)),
          sealGrey,
          1,
        );
        const bodyProfile = [
          [-0.95, 0.12, 0.09, 0.13],
          [-0.7, 0.27, 0.21, 0.23],
          [-0.3, 0.45, 0.37, 0.37],
          [0.1, 0.52, 0.44, 0.43],
          [0.45, 0.44, 0.41, 0.44],
          [0.7, 0.32, 0.34, 0.46],
        ];
        for (let i = 0; i < 34; i++) {
          const spotAngle = 0.25 + ((i * 2.399) % 2.65);
          const spotZ = -0.7 + ((i * 0.618) % 1) * 1.25;
          const spotRadius = 0.045 + (0.03 * (i % 3)) / 2;
          let segment = 0;
          for (; segment < 4 && spotZ > bodyProfile[segment + 1][0];) {
            segment++;
          }
          const t = (spotZ - bodyProfile[segment][0]) / (bodyProfile[segment + 1][0] - bodyProfile[segment][0]);
          const profileAt = (column: number) => lerp(bodyProfile[segment][column], bodyProfile[segment + 1][column], t) * (column < 3 ? 1.012 : 1);
          const spotPoint = (across: number, along: number) => {
            const z = spotZ + along * spotRadius;
            const t = (z - bodyProfile[segment][0]) / (bodyProfile[segment + 1][0] - bodyProfile[segment][0]);
            const profileAt2 = (column: number) =>
              lerp(bodyProfile[segment][column], bodyProfile[segment + 1][column], t) * (column < 3 ? 1.02 : 1);
            const angle = spotAngle + (across * spotRadius) / profileAt(1);
            return [Math.cos(angle) * profileAt2(1), profileAt2(3) + Math.sin(angle) * profileAt2(2), z];
          };
          addPolygon(
            painter,
            [0, 1, 2, 3, 4, 5].map((i) => spotPoint(Math.cos(i * 1.047), Math.sin(i * 1.047) * 1.2)),
            spotDark,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: headBone,
      },
      (painter) => {
        painter.loft(
          [
            [-0.1, 0.24, 0.24],
            [0.1, 0.25, 0.24],
            [0.26, 0.21, 0.2],
            [0.38, 0.13, 0.12],
            [0.44, 0.05, 0.05],
          ].map(([z, radiusX, radiusY]) => verticalRing(z, 0, radiusX, radiusY, 14)),
          sealGrey,
          1,
        );
        for (const side of [-1, 1]) {
          painter.loft(
            [
              horizontalRing(-0.05, side * 0.13, 0.3, 0.03, 0.03, 8),
              horizontalRing(0, side * 0.135, 0.31, 0.052, 0.05, 8),
              horizontalRing(0.05, side * 0.13, 0.3, 0.03, 0.03, 8),
            ].map((ring) => ring.map((point) => [point[0], point[1] + 0.09, point[2]])),
            [0.004, 0.004, 0.006, 0.12],
            1,
          );
          for (const whiskerOffset of [-0.02, 0, 0.02]) {
            painter.box(side * 0.15, -0.05 + whiskerOffset, 0.4, 0.16, 0.006, 0.006, glossColor('#eeeeee'));
          }
        }
        painter.box(0, -0, 0.43, 0.07, 0.05, 0.04, [0.01, 0.01, 0.012, 0.1]);
        painter.box(0, -0.09, 0.41, 0.1, 0.012, 0.03, [0.05, 0.02, 0.02, 0]);
      },
    );
    stage.mesh(
      {
        bone: tailBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.loft(
            [
              [
                [side * 0.02, -0.03, 0],
                [side * 0.1, -0.03, 0],
                [side * 0.1, 0.03, 0],
                [side * 0.02, 0.03, 0],
              ],
              [
                [side * 0.1, -0.03, -0.35],
                [side * 0.32, -0.03, -0.3],
                [side * 0.32, 0.02, -0.3],
                [side * 0.1, 0.02, -0.35],
              ],
            ],
            spotDark,
            1,
          );
        }
      },
    );
    flipperBones.forEach((flipperBone, i) => {
      const side = i ? -1 : 1;
      stage.mesh(
        {
          bone: flipperBone,
        },
        (painter) =>
          painter.loft(
            [
              [
                [0, -0.03, -0.09],
                [0, 0.03, -0.09],
                [0, 0.03, 0.09],
                [0, -0.03, 0.09],
              ],
              [
                [side * 0.28, -0.03, -0.12],
                [side * 0.28, 0.02, -0.12],
                [side * 0.28, 0.02, 0.05],
                [side * 0.28, -0.03, 0.05],
              ],
              [
                [side * 0.42, -0.02, -0.13],
                [side * 0.42, 0.01, -0.13],
                [side * 0.42, 0.01, -0.03],
                [side * 0.42, -0.02, -0.03],
              ],
            ],
            spotDark,
            1,
          ),
      );
    });
    const keepers = [
      [-1.1, -1.3, 10],
      [1.2, -1.5, -20],
    ].map(([standX, standZ, heading], i) =>
      stage.man({
        x: standX,
        z: standZ,
        a: heading,
        y: 0.12,
        top: '#c4121a',
        pants: '#1c2433',
        isFemale: i,
        hat: isWinter ? 'beanie' : i ? 0 : 'cap',
        hatc: '#c4121a',
        stripe: 0,
      }),
    );
    stage.people.forEach((keeper) => (keeper.y = 0.12));
    const fishBucket = addBoneMesh(
      stage,
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.14, 0],
            [0.19, 0.32],
            [0.17, 0.32],
            [0, 0.2],
          ],
          glossColor('#f2be2c', 0.1),
          12,
        );
        for (let i = 0; i < 4; i++) {
          painter.box(-0.08 + i * 0.05, 0.24, 0.03 * (i % 2), 0.03, 0.2, 0.09, glossColor('#9fb4c4', 0.1));
        }
      },
      {
        x: 1.75,
        y: 0.12,
        z: -1.15,
      },
    );
    const splashDrops: Bone[] = [];
    for (let i = 0; i < 12; i++) {
      splashDrops.push(
        addBoneMesh(
          stage,
          (painter) =>
            painter.cylinder(
              0,
              0,
              0,
              [
                [0, 0],
                [0.1, 0.08],
                [0.07, 0.22],
                [0, 0.4],
              ],
              glossColor('#dfeef5', 0.1),
              6,
            ),
          HIDDEN_PLACEMENT,
        ),
      );
    }
    const swimRoute = [
      [0, -2.9, 0],
      [1.2, -2.9, 0],
      [5, 3.2, 0],
      [6.8, 3.2, 0],
      [10.6, -2.2, 0],
      [12.2, -2.2, 0],
      [15.6, 3.3, 0],
      [18.4, 3.3, 0],
    ];
    return {
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 36;
        const isReturning = cycleTime > 24;
        let sealX = -2.9;
        let sealHeading = -90;
        let isSwimming: Flag = 0;
        for (let i = 0; i < swimRoute.length - 1; i++) {
          if (cycleTime >= swimRoute[i][0] && cycleTime < swimRoute[i + 1][0]) {
            const t = (cycleTime - swimRoute[i][0]) / (swimRoute[i + 1][0] - swimRoute[i][0]);
            sealX = lerp(swimRoute[i][1], swimRoute[i + 1][1], t);
            isSwimming = swimRoute[i][1] != swimRoute[i + 1][1];
          }
        }
        if (isReturning) {
          isSwimming = cycleTime > 25.6 && cycleTime < 31 ? 1 : 0;
        }
        sealHeading = -90;
        if (cycleTime > 5.8 && cycleTime < 11.2) {
          sealHeading = -90 + 180 * smoothStepPose(cycleTime, 5.8, 6.8) + ((cycleTime > 10.6) as boolean, 0);
        }
        if (cycleTime >= 11.2) {
          sealHeading = 90 - 180 * smoothStepPose(cycleTime, 11.2, 12.2);
        }
        if (cycleTime > 16.6) {
          sealHeading = -90 + 90 * smoothStepPose(cycleTime, 16.6, 17) * (1 - smoothStepPose(cycleTime, 18.2, 18.6));
        }
        const hop = isSwimming ? Math.abs(Math.sin(cycleTime * 5.5)) : 0;
        const leapT = isReturning ? 1 - smoothStepPose(cycleTime, 24, 25) : smoothStepPose(cycleTime, 18.6, 19.6);
        if (cycleTime >= 18.4) {
          sealX = 3.3 + smoothStepPose(cycleTime, 18.5, 19.6) * 2.1;
        }
        if (isReturning) {
          sealX =
            cycleTime < 25.2 ? 3.3 + (1 - smoothStepPose(cycleTime, 24, 25.1)) * 2.1 : lerp(3.3, -2.9, clamp01((cycleTime - 25.6) / 5.4));
          sealHeading = 90 - 180 * smoothStepPose(cycleTime, 31.6, 32.8);
        }
        const sealY = 0.12 + hop * 0.07 + (leapT ? 1 * Math.sin(leapT * 3.14) * 0.9 - leapT * leapT * 1.7 : 0);
        const rearUpDegrees = cycleTime > 16.8 && cycleTime < 18.5 ? 22 : 0;
        const sealMatrix = placementMatrix({
          x: sealX,
          y: sealY,
          z: 0.55,
          a: sealHeading,
          pitch: isSwimming ? -5 + 9 * Math.sin(cycleTime * 11) : -rearUpDegrees + leapT * 62,
          scale: [1.25, 1.25 * (1 - 0.06 * hop), 1.25],
        });
        const isUnderwater = cycleTime > 20 && cycleTime < 24;
        bodyBone.set(isUnderwater ? HIDDEN_PLACEMENT : sealMatrix);
        headBone.set(
          isUnderwater
            ? HIDDEN_PLACEMENT
            : sealMatrix.clone().multiply(
                placementMatrix({
                  y: 0.56,
                  z: 0.92,
                  pitch: cycleTime > 5 && cycleTime < 5.8 ? 16 * Math.sin((cycleTime - 5) * 8) : -8,
                  a: (cycleTime > 6.8 && cycleTime < 7) || cycleTime < 1.2 ? 24 * Math.sin(cycleTime * 2) : 0,
                }),
              ),
        );
        tailBone.set(
          isUnderwater
            ? HIDDEN_PLACEMENT
            : sealMatrix.clone().multiply(
                placementMatrix({
                  y: 0.12,
                  z: -0.95,
                  pitch: isSwimming ? 14 * Math.sin(cycleTime * 11) : 0,
                }),
              ),
        );
        flipperBones.forEach((flipperBone, i) => {
          const side = i ? -1 : 1;
          const isWaving = !i && cycleTime > 16.9 && cycleTime < 18.4;
          flipperBone.set(
            isUnderwater
              ? HIDDEN_PLACEMENT
              : sealMatrix.clone().multiply(
                  placementMatrix({
                    x: side * 0.42,
                    y: 0.3,
                    z: 0.36,
                    roll: side * (isWaving ? 55 + 28 * Math.sin(cycleTime * 11) : isSwimming ? -24 + 18 * Math.sin(cycleTime * 11) : -30),
                  }),
                ),
          );
        });
        const splashT = cycleTime - 19.35;
        cue(time, 's', 19.3, () => playSceneSound(stage, (sound) => sound.bump(0.4)));
        splashDrops.forEach((drop, i) => {
          const angle = i * 2.4;
          const splashSpeed = 1 + (i % 4) * 0.35;
          drop.set(
            splashT > 0 && splashT < 1.3 && time > 0
              ? {
                  x: 5.4 + Math.cos(angle) * splashSpeed * splashT,
                  z: 0.55 + Math.sin(angle) * splashSpeed * splashT,
                  y: Math.max(-0.4, (3.4 + (i % 3)) * splashT - 4.9 * splashT * splashT),
                  scale: 1.3,
                }
              : HIDDEN_PLACEMENT,
          );
        });
        const surprise =
          smoothStepPose(cycleTime, 8, 8.8) * (1 - smoothStepPose(cycleTime, 12.5, 13.2)) +
          smoothStepPose(cycleTime, 25, 25.6) * (1 - smoothStepPose(cycleTime, 33, 34));
        const farewell = smoothStepPose(cycleTime, 17, 17.6) * (1 - smoothStepPose(cycleTime, 24.4, 25));
        const wavingPose = {
          ...namedPoses.wave,
          rightArm: [158, 20 + 16 * Math.sin(cycleTime * 8), 0],
          rightElbow: 24,
        };
        keepers[0]
          .at(-1.1, -1.3, headingDegrees(sealX + 1.1, 2), 0.12)
          .pose(blendPoses(blendPoses(namedPoses.point, handsToHeadPose, surprise), wavingPose, farewell));
        keepers[1]
          .at(1.2, -1.5, headingDegrees(sealX - 1.2, 2.1), 0.12)
          .pose(blendPoses(blendPoses(namedPoses.relax, shrugPose, surprise), wavingPose, farewell));
      },
    };
  },
};

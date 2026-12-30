import {
  HIDDEN_PLACEMENT,
  PAPER_WHITE,
  addBoneMesh,
  addPolygon,
  addTwoSidedPanel,
  glossColor,
  handsToHeadPose,
  horizontalRing,
  localSpot,
  makeCueTrigger,
  placementMatrix,
  playSceneSound,
  signTexture,
  walkRoute,
} from '../street-scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const gazelScene: Scene = {
  id: 'gazel',
  title: 'Мост глупости',
  words: 'газель софийская низкий мост 2,7 фургон застрял',
  x: 9885,
  y: -16191,
  yaw: 167,
  see: 420,
  near: 48,
  r: 45,
  size: 60,
  clear: 34,
  dist: 20,
  from: localSpot(9885, -16191, 167, -6.2, 14.5, 1.1, 2.6, 5),
  note: 'Мост глупости на Софийской. Высота 2,7 метра. К 2021 году здесь застряли больше двухсот «Газелей». Мост ни разу',
  build(stage) {
    const concrete = glossColor('#8f8c84');
    const darkConcrete = glossColor('#6f6c66');
    const asphalt = glossColor('#3a3b3e');
    const slopeGreen = [0.052, 0.07, 0.024, 0];
    const warnYellow = glossColor('#f2b705');
    const matteBlack = glossColor('#15161a');
    const railSteel = glossColor('#9aa0a4', 0.1);
    const cue = makeCueTrigger();
    stage.mesh({}, (painter) => {
      painter.box(0, -0.2, 3, 7.4, 0.25, 92, asphalt);
      painter.box(16, -0.2, 45, 26, 0.246, 7.4, asphalt);
      for (let z = -40; z < 48; z += 6) {
        if (Math.abs(z) > 5) {
          painter.box(0, 0.05, z, 0.14, 0.012, 2.6, glossColor('#d8d6cc'));
        }
      }
      for (const side of [-1, 1]) {
        painter.box(side * 3.85, -0.1, 3, 0.3, 0.26, side > 0 ? 75 : 92, concrete);
      }
    });
    stage.mesh({}, (painter) => {
      painter.box(0, 2.7, 0, 11, 1.25, 8, concrete);
      for (const side of [-1, 1]) {
        painter.box(side * 4.8, 0, 0, 1.4, 2.75, 8.4, darkConcrete);
        const slopeFootX = side > 0 ? 25 : 34;
        for (const end of [-1, 1]) {
          addPolygon(
            painter,
            [
              [side * 5.4, 0, end * 7.5],
              [side * 12, 0, end * 6.6],
              [side * 12, 3.1, end * 4],
              [side * 5.4, 3.95, end * 4],
            ],
            slopeGreen,
          );
          addPolygon(
            painter,
            [
              [side * 12, 0, end * 6.6],
              [side * slopeFootX, -0.1, end * 4.4],
              [side * slopeFootX, 0.06, end * 4],
              [side * 12, 3.1, end * 4],
            ],
            slopeGreen,
          );
        }
        addPolygon(
          painter,
          [
            [side * 5.4, 0, -7.5],
            [side * 5.4, 0, 7.5],
            [side * 5.4, 3.95, 4],
            [side * 5.4, 3.95, -4],
          ],
          darkConcrete,
        );
        painter.loft(
          [
            [
              [side * 5, 3.9, -3.4],
              [side * 5, 3.99, -3.4],
              [side * 5, 3.99, 3.4],
              [side * 5, 3.9, 3.4],
            ],
            [
              [side * 12, 3.05, -3.4],
              [side * 12, 3.16, -3.4],
              [side * 12, 3.16, 3.4],
              [side * 12, 3.05, 3.4],
            ],
            [
              [side * slopeFootX, 0, -3.4],
              [side * slopeFootX, 0.12, -3.4],
              [side * slopeFootX, 0.12, 3.4],
              [side * slopeFootX, 0, 3.4],
            ],
          ],
          asphalt,
          1,
        );
        painter.loft(
          [
            [
              [side * 5.4, 0, 4.1],
              [side * 5.4, 3.6, 4.1],
              [side * 5.4, 3.6, 4.5],
              [side * 5.4, 0, 4.5],
            ],
            [
              [side * 7.4, 0, 6.1],
              [side * 7.4, 1.1, 6.1],
              [side * 7.4, 1.1, 6.5],
              [side * 7.4, 0, 6.5],
            ],
          ],
          darkConcrete,
          1,
        );
      }
      painter.box(0, 3.95, 0, 11, 0.05, 6.8, asphalt);
      for (const railZ of [-3.9, 3.9]) {
        painter.box(0, 4.85, railZ, 11, 0.09, 0.09, railSteel);
        painter.box(0, 4.4, railZ, 11, 0.05, 0.05, railSteel);
        for (let x = -5.4; x < 5.5; x += 1.2) {
          painter.box(x, 3.9, railZ, 0.07, 1, 0.07, railSteel);
        }
      }
      for (let i = 0; i < 14; i++) {
        painter.box(-4.55 + i * 0.7, 2.7, 4.02, 0.7, 0.42, 0.05, i % 2 ? matteBlack : warnYellow);
      }
      for (const [scratchX, scratchWidth] of [
        [-2.6, 0.9],
        [-1.2, 1.5],
        [0.7, 1.1],
        [2.2, 0.8],
      ]) {
        painter.box(scratchX, 2.68, 4.03, scratchWidth, 0.2, 0.06, glossColor('#c9b9a4'));
      }
    });
    const snowBone = stage.bone();
    stage.mesh(
      {
        bone: snowBone,
      },
      (painter) => {
        const snowWhite = glossColor('#e8edf2');
        const snowLift = 0.05;
        for (const side of [-1, 1]) {
          const slopeFootX = side > 0 ? 25 : 34;
          for (const end of [-1, 1]) {
            addPolygon(
              painter,
              [
                [side * 5.4, snowLift, end * (7.5 + snowLift)],
                [side * 12, snowLift, end * (6.6 + snowLift)],
                [side * 12, 3.1 + snowLift, end * (4 + snowLift)],
                [side * 5.4, 3.95 + snowLift, end * (4 + snowLift)],
              ],
              snowWhite,
            );
            addPolygon(
              painter,
              [
                [side * 12, snowLift, end * (6.6 + snowLift)],
                [side * slopeFootX, 0, end * (4.4 + snowLift)],
                [side * slopeFootX, 0.06 + snowLift, end * (4 + snowLift)],
                [side * 12, 3.1 + snowLift, end * (4 + snowLift)],
              ],
              snowWhite,
            );
          }
        }
      },
    );
    stage.panel(
      {
        x: -1.3,
        y: 4.05,
        z: 4.03,
      },
      7.6,
      0.95,
      signTexture(stage, 1000, 125, '#fff', [['ОПАСНО! НИЗКИЙ МОСТ. «Газель» не проедет!', 52, '#c4121a']], {
        borderColor: '#c4121a',
      }),
    );
    stage.panel(
      {
        x: 0,
        y: 3.14,
        z: 4.06,
      },
      0.8,
      0.8,
      stage.paintTexture(128, 128, (ctx, canvasWidth) => {
        ctx.fillStyle = '#c4121a';
        ctx.beginPath();
        ctx.arc(64, 64, 63, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(64, 64, 48, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.textAlign = 'center';
        ctx.font = '800 40px Arial';
        ctx.fillText('2,7м', 64, 78);
      }),
    );
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(4.7 + side * 1, 3.9, 3.6, 0.14, 1.2, 0.14, railSteel);
      }
      painter.box(4.7, 4.6, 3.7, 3.4, 2.9, 0.16, matteBlack);
    });
    stage.panel(
      {
        x: 4.7,
        y: 6.55,
        z: 3.8,
        glow: 0.7,
      },
      3.2,
      0.8,
      signTexture(stage, 420, 102, '#101216', [['ДНЕЙ БЕЗ «ГАЗЕЛИ»', 44, '#ffcf3a']]),
    );
    stage.panel(
      {
        x: 4.7,
        y: 4.68,
        z: 3.8,
      },
      3.2,
      0.46,
      signTexture(stage, 420, 60, '#101216', [['рекорд: 23 дня', 36, '#e8e6df']]),
    );
    const dayDigits = ['12', '0'].map((digits) => {
      const digitBone = stage.bone();
      stage.panel(
        {
          bone: digitBone,
          glow: 0.7,
        },
        2.4,
        1.4,
        signTexture(stage, 240, 140, '#e9e7e0', [[digits, 128, digits == '0' ? '#c4121a' : '#15161a']], {
          w: 900,
        }),
      );
      return digitBone;
    });
    const vanBone = stage.bone();
    const vanWhite = glossColor('#eceae4', 0.1);
    const glassDark = [0.01, 0.012, 0.016, 0.3];
    const cargoRearZ = -3.3;
    const cargoFrontZ = 1.05;
    const roofSlatCount = 13;
    const roofSlatLength = (cargoFrontZ - cargoRearZ) / roofSlatCount;
    stage.mesh(
      {
        bone: vanBone,
      },
      (painter) => {
        painter.loft(
          [
            [1, 0.35, 2.05],
            [1.5, 0.35, 2.12],
            [1.95, 0.35, 1.5],
            [2.6, 0.36, 1.18],
            [2.78, 0.42, 0.95],
          ].map(([z, bottomY, topY]) => [
            [-0.95, bottomY, z],
            [-0.98, (bottomY + topY) / 2, z],
            [-0.84, topY, z],
            [0.84, topY, z],
            [0.98, (bottomY + topY) / 2, z],
            [0.95, bottomY, z],
          ]),
          vanWhite,
          1,
        );
        painter.loft(
          [
            [
              [-0.78, 2, 1.6],
              [0.78, 2, 1.6],
              [0.8, 1.99, 1.55],
              [-0.8, 1.99, 1.55],
            ],
            [
              [-0.86, 1.5, 1.99],
              [0.86, 1.5, 1.99],
              [0.86, 1.48, 1.9],
              [-0.86, 1.48, 1.9],
            ],
          ],
          glassDark,
          1,
        );
        for (const side of [-1, 1]) {
          painter.box(side * 0.95, 1.35, 1.42, 0.05, 0.55, 0.75, glassDark);
          painter.box(side * 1.1, 1.3, 1.95, 0.16, 0.3, 0.08, matteBlack);
          painter.box(side * 0.68, 0.72, 2.72, 0.34, 0.2, 0.14, [1, 0.95, 0.8, 0.9]);
          painter.box(side * 0.8, 0.5, -3.32, 0.2, 0.2, 0.05, [0.9, 0.04, 0.03, 0.9]);
          for (const wheelZ of [1.95, -2.1]) {
            painter.loft(
              [-0.1, 0.1].map((across) => {
                const ring = [];
                for (let i = 0; i < 14; i++) {
                  const angle = (i / 14) * 6.2832;
                  ring.push([side * 0.9 + across * 1.3, 0.38 + Math.sin(angle) * 0.38, wheelZ + Math.cos(angle) * 0.38]);
                }
                return ring;
              }),
              glossColor('#101113'),
              1,
            );
            painter.box(side * 1.035, 0.24, wheelZ, 0.02, 0.28, 0.28, glossColor('#a9adb0', 0.1));
          }
        }
        painter.box(0, 0.45, 2.76, 1.9, 0.22, 0.12, matteBlack);
        painter.box(0, 0.5, -1.1, 1.7, 0.18, 4.4, matteBlack);
        painter.box(0, 0.62, (cargoRearZ + cargoFrontZ) / 2, 2.1, 1.95, cargoFrontZ - cargoRearZ, vanWhite);
        painter.box(0, 2.5, cargoRearZ + 0.03, 2.1, 0.6, 0.05, vanWhite);
      },
    );
    stage.panel(
      {
        bone: vanBone,
        x: 0,
        y: 0.7,
        z: cargoRearZ - 0.02,
        a: 180,
      },
      1.9,
      1.75,
      signTexture(stage, 190, 175, '#dedcd4', [
        ['ПРОЕДУ', 42, '#c4121a'],
        ['ТОЧНО', 42, '#c4121a'],
        ['ГОВОРЮ!', 34, '#c4121a'],
      ]),
    );
    for (const side of [-1, 1]) {
      stage.panel(
        {
          bone: vanBone,
          x: side * 1.065,
          y: 1,
          z: -1.1,
          a: side > 0 ? -90 : 90,
        },
        4,
        1.2,
        signTexture(stage, 400, 120, '#2f6fb0', [
          ['ПЕРЕЕЗДЫ', 54, '#fff'],
          ['недорого и с ветерком', 26, '#ffe36b'],
        ]),
      );
    }
    const roofSlats: Bone[] = [];
    for (let i = 0; i < roofSlatCount; i++) {
      const slatBone = stage.bone();
      roofSlats.push(slatBone);
      stage.mesh(
        {
          bone: slatBone,
        },
        (painter) => {
          const slatColor = i % 2 ? glossColor('#c9c6bc', 0.1) : vanWhite;
          painter.box(0, 0, 0, 2.1, 0.07, roofSlatLength * 1.04, slatColor);
          for (const side of [-1, 1]) {
            painter.box(side * 1.03, -0.42, 0, 0.05, 0.46, roofSlatLength * 1.02, slatColor);
          }
          if (!i) {
            painter.box(0, -0.3, -roofSlatLength / 2, 2.1, 0.34, 0.05, slatColor);
          }
          if (i == roofSlatCount - 1) {
            painter.box(0, -0.5, roofSlatLength / 2, 2.1, 0.54, 0.05, slatColor);
          }
        },
      );
    }
    const debrisPuffs: Bone[] = [];
    for (let i = 0; i < 7; i++) {
      debrisPuffs.push(
        addBoneMesh(
          stage,
          (painter) =>
            painter.loft(
              [
                horizontalRing(-0.8, 0, 0, 0.3, 0.3, 8),
                horizontalRing(-0.4, 0, 0, 0.85, 0.85, 8),
                horizontalRing(0.2, 0, 0, 0.95, 0.95, 8),
                horizontalRing(0.75, 0, 0, 0.45, 0.45, 8),
              ],
              glossColor('#b9b3a6'),
              1,
            ),
          HIDDEN_PLACEMENT,
        ),
      );
    }
    const driver = stage.man({
      top: '#c96a1f',
      pants: '#2b3040',
      hat: 'cap',
      hatc: '#8c1c1c',
      fat: 0.5,
      solid: false,
    });
    const judges = ([
      [5.6, 6.9, '9', '#7a2f2a'],
      [6.1, 8.3, '10', '#33415c'],
      [6.6, 9.7, '10', '#4b5a3a'],
    ] as [number, number, string, string][]).map(([judgeX, judgeZ, score, shirtColor], i) => {
      const judge = stage.man({
        x: judgeX,
        z: judgeZ,
        a: 62,
        top: shirtColor,
        pose: namedPoses.sit,
        rightHandPose: 1,
        hat: (['beanie', 'cap', 0] as const)[i],
        hatc: '#1c2030',
        isFemale: i == 2,
      });
      stage.mesh(
        {
          x: judgeX,
          z: judgeZ,
          a: 62,
        },
        (painter) => {
          painter.box(0, 0.4, -0.02, 0.46, 0.05, 0.44, glossColor('#2f5b87'));
          painter.box(0, 0.45, -0.24, 0.46, 0.5, 0.04, glossColor('#2f5b87'));
          for (const side of [-1, 1]) {
            for (const legSide of [-1, 1]) {
              painter.box(side * 0.2, 0, legSide * 0.18 - 0.02, 0.035, 0.42, 0.035, railSteel);
            }
          }
        },
      );
      const cardBone = stage.bone();
      stage.mesh(
        {
          bone: cardBone,
        },
        (painter) => {
          painter.box(0, -0.12, 0, 0.035, 0.5, 0.035, glossColor('#8a6a40'));
          painter.box(0, 0.3, -0.015, 0.62, 0.5, 0.02, glossColor(PAPER_WHITE));
        },
      );
      addTwoSidedPanel(
        stage,
        {
          bone: cardBone,
          y: 0.31,
          z: 0.025,
          gap: 0.07,
        },
        0.6,
        0.48,
        signTexture(stage, 120, 96, '#fffdf5', [[score, 80, '#c4121a']]),
      );
      return {
        man: judge,
        b: cardBone,
        index: i,
      };
    });
    for (const side of [-1, 1]) {
      for (let x = 7; x < 30; x += 3) {
        stage.solid(side * x, 0, x < 14 ? 5 : 3.6);
      }
      for (const z of [-3, 0, 3]) {
        stage.solid(side * 5.2, z, 1.2);
      }
    }
    let vanZ = 44;
    stage.solid(() => [0, vanZ + 1.4, 1.3]);
    stage.solid(() => [0, vanZ - 1.2, 1.3]);
    return {
      tick(time: number, frameDelta) {
        const season = stage.time();
        snowBone.set(season == 'frost' || season == 'winter' ? {} : HIDDEN_PLACEMENT);
        const stopZ = 4 + cargoFrontZ + 0.02;
        const cycleTime = time < 0 ? -1 : time % 36;
        let nextVanZ = 44;
        let crush = 0;
        let pitchKick = 0;
        if (cycleTime < 4.6) {
          nextVanZ = 44 - (44 - stopZ) * clamp01(cycleTime / 4.6);
        } else {
          crush = 1 - Math.pow(1 - clamp01((cycleTime - 4.6) / 0.45), 3);
          nextVanZ = stopZ - 1.75 * crush;
          pitchKick = 6 * Math.sin(clamp01((cycleTime - 4.6) / 0.9) * 3.14) * (1 - clamp01((cycleTime - 4.6) / 0.9));
          if (cycleTime > 24) {
            nextVanZ = lerp(nextVanZ, 44, smoothStepPose(cycleTime, 24, 34));
          }
        }
        vanZ = nextVanZ;
        const vanMatrix = placementMatrix({
          x: 0,
          y: 0.05 + (cycleTime < 4.6 && cycleTime > 0 ? 0.02 * Math.sin(cycleTime * 30) : 0),
          z: nextVanZ,
          a: 180,
          pitch: pitchKick,
        });
        vanBone.set(vanMatrix);
        const roofLength = cargoFrontZ - cargoRearZ - 1.9 * crush;
        const slatStep = roofLength / roofSlatCount;
        for (let i = 0; i < roofSlatCount; i++) {
          const peel = crush * clamp01((i + 2) / 4);
          const bendDegrees = peel * (i % 2 ? 62 : -62) * (0.8 + 0.35 * Math.sin(i * 2.7));
          const slatZ = cargoRearZ + (i + 0.5) * slatStep;
          roofSlats[i].set(
            vanMatrix.clone().multiply(
              placementMatrix({
                y: 3.08 + peel * (0.3 + 0.16 * Math.sin(i * 1.9)),
                z: slatZ,
                pitch: bendDegrees,
                roll: peel * 5 * Math.sin(i * 4.1),
              }),
            ),
          );
        }
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'b', 4.6, () =>
          playSceneSound(
            stage,
            (sound) => {
              sound.bump(1);
              sound.bump(0.9);
              sound.boom(8);
            },
            130,
          ),
        );
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'c', 4.6 + 1.1, () => playSceneSound(stage, (sound) => sound.sub1('chime')));
        debrisPuffs.forEach((puff, i) => {
          const puffT = (cycleTime - 4.6 - i * 0.05) / 1.5;
          puff.set(
            puffT <= 0 || puffT >= 1
              ? HIDDEN_PLACEMENT
              : {
                  x: (i - 3) * 0.75,
                  y: 2.5 + puffT * 1.5 + 0.4 * Math.sin(i * 3),
                  z: 4.8 + puffT * 1.8 + 0.5 * Math.cos(i * 5),
                  scale: (0.25 + 0.9 * puffT) * (1 - puffT * puffT),
                },
          );
        });
        const beforeImpact = time < 4.6 + 1;
        dayDigits[0].set(
          beforeImpact
            ? {
                x: 4.7,
                y: 5.16,
                z: 3.82,
              }
            : HIDDEN_PLACEMENT,
        );
        dayDigits[1].set(
          beforeImpact
            ? HIDDEN_PLACEMENT
            : {
                x: 4.7,
                y: 5.16,
                z: 3.82,
                scale: [1, smoothStepPose(cycleTime, 4.6 + 1, 4.6 + 1.25), 1],
              },
        );
        const driverExitAt = 4.6 + 2;
        if (cycleTime < driverExitAt || cycleTime > 23.4) {
          driver.at(0, 0, 0, -60).pose(namedPoses.relax);
        } else {
          driver.y = 0;
          const isWalking = walkRoute(
            driver,
            cycleTime,
            [
              [driverExitAt, -1.5, vanZ - 1.4],
              [driverExitAt + 1, -2.5, vanZ - 0.8],
              [driverExitAt + 3.6, -2.6, vanZ + 3.4, -140],
            ],
            blendPoses(namedPoses.relax, handsToHeadPose, smoothStepPose(cycleTime, driverExitAt + 3.8, driverExitAt + 4.6)),
          );
          if (cycleTime > 20) {
            walkRoute(
              driver,
              cycleTime,
              [
                [20, -2.6, vanZ + 3.4],
                [23, -1.5, vanZ - 1.4],
              ],
              namedPoses.relax,
            );
          } else if (!isWalking && cycleTime > driverExitAt + 5) {
            driver.pose({
              ...handsToHeadPose,
              torso: [-6, 7 * Math.sin(cycleTime * 1.3), 0],
              head: [-16, 9 * Math.sin(cycleTime * 1.3), 0],
            });
          }
        }
        for (const { man: judge, b: card, index: i } of judges) {
          const raise = smoothStepPose(cycleTime, 6.199999999999999 + i * 0.5, 6.6 + i * 0.5);
          judge.pose({
            ...namedPoses.sit,
            rightArm: [lerp(26, 162, raise), 6, 0],
            rightElbow: lerp(52, 14, raise) + (raise > 0.9 ? 5 * Math.sin(cycleTime * 5 + i) : 0),
            head: [-6, cycleTime > 1 && cycleTime < 4.6 ? 20 : 0, 0],
          });
          const hand = judge.hand('R');
          card.set(
            raise > 0.05
              ? {
                  x: hand.x,
                  y: hand.y,
                  z: hand.z,
                  a: 28,
                }
              : {
                  x: hand.x - 0.1,
                  y: hand.y - 0.2,
                  z: hand.z,
                  a: 62,
                  pitch: 80,
                },
          );
        }
      },
    };
  },
};

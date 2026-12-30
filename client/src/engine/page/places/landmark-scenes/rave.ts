import {
  DEG_TO_RAD,
  HIDDEN_PLACEMENT,
  addBoneMesh,
  glossColor,
  horizontalRing,
  makeCueTrigger,
  signTexture,
  verticalRing,
} from '../street-scene-kit.ts';
import { toLinearRgb } from '../../people/pose.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const raveScene: Scene = {
  id: 'rave',
  title: 'Рейв в промзоне',
  words: 'севкабель рейв танцы цех бабушка диджей',
  x: -4090,
  y: -1700,
  yaw: 200,
  see: 240,
  near: 55,
  r: 32,
  size: 22,
  clear: 9,
  dist: 10,
  pitch: 3,
  note: 'Был цех, стал танцпол, к утру откроется кофейня. За пультом Зинаида Петровна с первого этажа',
  build(stage) {
    const brick = glossColor('#7a3f30');
    const brickLight = glossColor('#8c4c3a');
    const speakerBlack = glossColor('#121316', 0.05);
    const steelDark = glossColor('#4a4d52');
    const cue = makeCueTrigger();
    stage.mesh(
      {
        z: -4.6,
      },
      (painter) => {
        painter.box(-4.1, 0, -0.3, 3, 4.6, 0.5, brick);
        painter.box(4.1, 0, -0.3, 3, 4.6, 0.5, brick);
        painter.box(0, 3.7, -0.3, 5.3, 0.9, 0.5, brick);
        painter.loft(
          [
            [
              [-5.6, 4.6, -0.55],
              [5.6, 4.6, -0.55],
              [5.6, 4.6, -0.05],
              [-5.6, 4.6, -0.05],
            ],
            [
              [-0.6, 6.3, -0.55],
              [0.6, 6.3, -0.55],
              [0.6, 6.3, -0.05],
              [-0.6, 6.3, -0.05],
            ],
          ],
          brickLight,
          1,
        );
        for (const side of [-1, 1]) {
          painter.box(side * 2.75, 0, -0.02, 0.3, 3.7, 0.2, brickLight);
          painter.box(side * 5.45, 0, -0.02, 0.36, 4.6, 0.24, brickLight);
        }
        painter.box(0, 3.62, -0.02, 5.8, 0.26, 0.22, steelDark);
        painter.box(0, 0, -1.6, 5.4, 3.7, 0.1, glossColor('#08080c'));
        for (let i = 0; i < 60; i++) {
          const side = i % 2 ? 1 : -1;
          painter.box(
            side * (2.95 + ((i * 0.618) % 1) * 2.3),
            0.2 + ((i * 0.381) % 1) * 4,
            -0.03,
            0.24,
            0.075,
            0.03,
            i % 3 ? brickLight : glossColor('#693324'),
          );
        }
      },
    );
    stage.mesh(
      {
        z: 0.4,
      },
      (painter) => painter.box(0, -0.05, 0, 8.2, 0.075, 4.2, glossColor('#0c0d10', 0.1)),
    );
    stage.panel(
      {
        x: 0,
        y: 4.12,
        z: -4.55,
        glow: 0.95,
      },
      5,
      1.03,
      signTexture(stage, 640, 132, '#15111c', [['ЦЕХ № 5 · СМЕНА ДО УТРА', 46, '#27b89c']], {
        borderColor: '#ff2d8a',
        borderWidth: 8,
      }),
    );
    const tileColors = [
      [1, 0.08, 0.45],
      [0.1, 0.35, 1],
      [0.1, 1, 0.45],
      [1, 0.7, 0.05],
    ];
    const floorTiles = tileColors.map((tileColor) => {
      const tileBone = stage.bone();
      stage.mesh(
        {
          bone: tileBone,
        },
        (painter) => {
          painter.box(0, 0.02, -6.1, 5.2, 3.6, 0.05, [...tileColor.map((channel) => channel * 0.3), 0.95]);
          for (let column = 0; column < 8; column++) {
            for (let row = 0; row < 4; row++) {
              if ((column + row + tileColors.indexOf(tileColor)) % 2) {
                painter.box(-3.5 + column, 0.03, -1.1 + row, 0.92, 0.02, 0.92, [...tileColor.map((channel) => channel * 0.1), 0.95]);
              }
            }
          }
        },
      );
      return tileBone;
    });
    const lightBeams = [0, 1, 2, 3, 4, 5].map((i) =>
      addBoneMesh(stage, (painter) => {
        const beamColor = tileColors[i % 4];
        painter.loft(
          [
            [
              [-0.02, 0, -0.02],
              [0.02, 0, -0.02],
              [0.02, 0, 0.02],
              [-0.02, 0, 0.02],
            ],
            [
              [-0.05, 9, -0.02],
              [0.05, 9, -0.02],
              [0.05, 9, 0.02],
              [-0.05, 9, 0.02],
            ],
          ],
          [...beamColor, 0.95],
        );
      }),
    );
    const speakerCones: [Bone, number, number][] = [];
    for (const side of [-1, 1]) {
      stage.mesh(
        {
          x: side * 2.75,
          z: -3.2,
          a: side * 14,
        },
        (painter) => {
          for (let i = 0; i < 3; i++) {
            painter.box(0, i * 1, 0, 1.05, 0.97, 0.8, speakerBlack);
          }
          for (let i = 0; i < 3; i++) {
            painter.cylinder(-0, i + 0.48, 0.4, [[0.001, 0]], speakerBlack, 3);
          }
        },
      );
      for (let coneRow = 0; coneRow < 3; coneRow++) {
        speakerCones.push([
          addBoneMesh(stage, (painter) =>
            painter.loft(
              [0, 0.03]
                .map((ringZ, ringIndex) => verticalRing(ringZ, 0, [0.4, 0.33][ringIndex], [0.4, 0.33][ringIndex], 16))
                .concat([verticalRing(-0.02, 0, 0.12, 0.12, 16), verticalRing(0.03, 0, 0.08, 0.08, 16)]),
              glossColor('#5a5e66', 0.1),
              1,
            ),
          ),
          side,
          coneRow,
        ]);
      }
      stage.solid(side * 2.55, -3.2, 0.7);
    }
    stage.mesh(
      {
        z: -3,
      },
      (painter) => {
        painter.box(0, 0, 0, 3.4, 0.6, 2.2, glossColor('#26272c'));
        painter.box(0, 0.52, 1.1, 3.44, 0.08, 0.04, glossColor('#ff2d8a', 0.95));
      },
    );
    stage.mesh(
      {
        y: 0.6,
        z: -2.5,
      },
      (painter) => {
        painter.box(0, 0, 0, 2.6, 1, 0.75, speakerBlack);
        painter.box(0, 1, 0, 2.7, 0.06, 0.8, glossColor('#33363c', 0.1));
        for (const side of [-1, 1]) {
          painter.cylinder(
            side * 0.75,
            1.06,
            0,
            [
              [0.3, 0],
              [0.3, 0.03],
              [0, 0.035],
            ],
            glossColor('#0a0a0c', 0.12),
            20,
          );
          painter.cylinder(
            side * 0.75,
            1.09,
            0,
            [
              [0.09, 0],
              [0.09, 0.008],
              [0, 0.008],
            ],
            glossColor('#ff2d8a', 0.95),
            12,
          );
        }
        painter.box(0, 1.06, 0, 0.42, 0.05, 0.5, glossColor('#d8dade'));
      },
    );
    stage.panel(
      {
        x: 0,
        y: 0.8,
        z: -2.1,
        glow: 0.9,
      },
      2.3,
      0.6,
      signTexture(stage, 360, 94, '', [['DJ БАБА ЗИНА', 62, '#e8ff38']]),
    );
    for (const x of [-1, 0, 1]) {
      stage.solid(x, -2.5, 0.55);
    }
    const grandmaDj = stage.man({
      x: 0,
      z: -3.1,
      y: 0.6,
      a: 0,
      isFemale: 1,
      top: '#c2478a',
      fat: 0.6,
      skirt: 2,
      skirtc: '#c2478a',
      hair: '#e6e4de',
      solid: false,
    });
    stage.mesh(
      {
        man: grandmaDj,
        hold: 'head',
      },
      (painter) => {
        painter.loft(
          [
            horizontalRing(-0.14, 0, -0.02, 0.07, 0.08),
            horizontalRing(-0.02, 0, -0.015, 0.1, 0.112),
            horizontalRing(0.08, 0, -0.02, 0.094, 0.108),
            horizontalRing(0.145, 0, -0.02, 0.04, 0.05),
          ],
          glossColor('#e8e24a'),
          1,
        );
        for (const side of [-1, 1]) {
          painter.box(side * 0.115, -0.07, 0, 0.05, 0.12, 0.11, glossColor('#ff2d8a', 0.7));
        }
        painter.box(0, 0.15, 0, 0.24, 0.03, 0.05, speakerBlack);
        painter.box(0, -0.03, 0.1, 0.17, 0.05, 0.03, [0.01, 0.01, 0.02, 0.3]);
      },
    );
    const dancers = ([
      [-2.9, -0.2, '#17181b', '#39ff9a'],
      [2.2, -0.5, '#1c1d22', '#ff2d8a'],
      [-1.6, 1, '#17181b', '#22b8ff'],
      [1.5, 1.2, '#202127', '#ffd21c'],
      [3.1, 1, '#dfe3e6', '#ff7a1c'],
    ] as [number, number, string, string][]).map(([spotX, spotZ, shirtColor, neonColor], i) => {
      const dancer = stage.man({
        x: spotX,
        z: spotZ,
        top: shirtColor,
        pants: '#15161a',
        isFemale: i % 2,
        hat: i == 2 ? 'hood' : 0,
        hatc: '#17181b',
        shoes: neonColor,
      });
      stage.mesh(
        {
          man: dancer,
          hold: 'head',
        },
        (painter) => painter.box(0, -0.01, 0.1, 0.17, 0.045, 0.04, [...toLinearRgb(neonColor), 0.95]),
      );
      for (const hand of ['L', 'R'] as const) {
        stage.mesh(
          {
            man: dancer,
            hold: hand,
          },
          (painter) =>
            painter.cylinder(
              0,
              0.03,
              0,
              [
                [0.05, 0],
                [0.05, 0.05],
              ],
              [...toLinearRgb(neonColor), 0.95],
              8,
            ),
        );
      }
      return {
        man: dancer,
        x: spotX,
        z: spotZ,
        index: i,
      };
    });
    stage.mesh(
      {
        man: dancers[4].man,
        hold: 'head',
      },
      (painter) => {
        painter.box(0, 0.06, 0, 0.4, 0.03, 0.4, glossColor('#e0592a'));
        painter.cylinder(
          0,
          0.08,
          0,
          [
            [0.16, 0],
            [0.04, 0.55],
          ],
          glossColor('#f0651f'),
          12,
        );
        painter.cylinder(
          0,
          0.27,
          0,
          [
            [0.112, 0],
            [0.082, 0.13],
          ],
          glossColor('#f4f4f2'),
          12,
        );
      },
    );
    let audioContext: AudioContext | null = null;
    let lastBeatIndex = -1;
    const playKick = (atTime: number) => {
      const beatIndex = Math.floor(atTime * 2.1);
      if (beatIndex != lastBeatIndex) {
        lastBeatIndex = beatIndex;
        try {
          const sound = globalThis.__spb?.citySound;
          const playerDistance = vectorLength(stage.player.x - stage.description.x, stage.player.y - stage.description.y);
          if (!sound?.on || !sound.level() || playerDistance > 55) {
            return;
          }
          audioContext = audioContext || new (globalThis.AudioContext || (globalThis as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          const audioNow = audioContext.currentTime;
          const volume = (0.16 * sound.volume.gain) / (1 + (playerDistance * playerDistance) / 260);
          oscillator.frequency.setValueAtTime(105, audioNow);
          oscillator.frequency.exponentialRampToValueAtTime(44, audioNow + 0.12);
          gainNode.gain.setValueAtTime(0.0001, audioNow);
          gainNode.gain.linearRampToValueAtTime(volume, audioNow + 0.008);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, audioNow + 0.3);
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          oscillator.start(audioNow);
          oscillator.stop(audioNow + 0.34);
        } catch {}
      }
    };
    return {
      tick(time: number) {
        const sceneTime = Math.max(0, time);
        const isPlaying = time >= 0;
        const beatPosition = sceneTime * 2.1;
        const kickPulse = Math.pow(1 - (beatPosition % 1), 2);
        const litTile = Math.floor(beatPosition / 2) % 4;
        if (isPlaying) {
          playKick(sceneTime);
        }
        floorTiles.forEach((tileBone, i) =>
          tileBone.set(
            isPlaying && i == litTile
              ? {
                  x: 0,
                }
              : HIDDEN_PLACEMENT,
          ),
        );
        lightBeams.forEach((beamBone, i) =>
          beamBone.set(
            isPlaying
              ? {
                  x: (i - 2.5) * 0.8,
                  y: 0.4,
                  z: -5.4,
                  pitch: 28 + 12 * Math.sin(beatPosition * 0.8 + i),
                  roll: (i - 2.5) * -11 + 16 * Math.sin(beatPosition * 0.6 + i * 2),
                  scale: [1, 1, 1],
                }
              : HIDDEN_PLACEMENT,
          ),
        );
        speakerCones.forEach(([coneBone, side, coneRow]) =>
          coneBone.set({
            x: side * 2.75 - side * 0.4 * Math.sin(14 * DEG_TO_RAD) * 1.02,
            y: coneRow + 0.48,
            z: -3.2 + 0.4 * Math.cos(14 * DEG_TO_RAD),
            a: side * 14,
            scale: 1 + (isPlaying ? 0.12 * kickPulse : 0),
          }),
        );
        grandmaDj.pose(
          isPlaying
            ? {
                ...namedPoses.relax,
                leftArm: [62 + 10 * Math.sin(beatPosition * 3.14), 24, 0],
                rightArm: [beatPosition % 16 < 8 ? 70 : 155 + 12 * Math.sin(beatPosition * 3.14), 20, 0],
                leftElbow: 40,
                rightElbow: beatPosition % 16 < 8 ? 42 : 14,
                head: [14 * kickPulse, 14 * Math.sin(beatPosition * 1.57), 0],
                torso: [8 + 4 * kickPulse, 0, 0],
              }
            : {
                ...namedPoses.relax,
                head: [16, 0, 0],
              },
        );
        for (const { man: dancer, x: spotX, z: spotZ, index: i } of dancers) {
          if (!isPlaying) {
            dancer.at(spotX, spotZ, 180).pose(namedPoses.relax);
            continue;
          }
          const swing = Math.sin(beatPosition * 3.1416 + i);
          const swingAbs = Math.abs(swing);
          const phaseShift = i * 1.3;
          const armMoves =
            i == 0
              ? {
                  leftArm: [150 + 20 * swing, 20, 0],
                  rightArm: [150 - 20 * swing, 20, 0],
                  leftElbow: 30,
                  rightElbow: 30,
                }
              : i == 1
                ? {
                    leftArm: [80, 50 * swingAbs, 0],
                    rightArm: [80, 50 * (1 - swingAbs), 0],
                    leftElbow: 90 * swingAbs,
                    rightElbow: 90 * (1 - swingAbs),
                  }
                : i == 2
                  ? {
                      leftArm: [40 + 40 * swing, 20, 0],
                      rightArm: [40 - 40 * swing, 20, 0],
                      leftElbow: 95,
                      rightElbow: 95,
                    }
                  : i == 3
                    ? {
                        leftArm: [100, 60, 0],
                        rightArm: [165, 10 + 20 * swing, 0],
                        leftElbow: 20,
                        rightElbow: 10,
                      }
                    : {
                        leftArm: [20, 80 + 18 * swing, 0],
                        rightArm: [20, 80 - 18 * swing, 0],
                        leftElbow: 30 + 30 * swing,
                        rightElbow: 30 - 30 * swing,
                      };
          dancer.at(spotX + 0.14 * swing, spotZ, 180 + 34 * Math.sin(beatPosition * 0.5 + phaseShift)).pose({
            ...armMoves,
            leftLeg: [12 + 16 * swingAbs, 8 + 6 * swing],
            rightLeg: [12 + 16 * (1 - swingAbs), 8 - 6 * swing],
            leftKnee: 24 + 34 * swingAbs,
            rightKnee: 24 + 34 * (1 - swingAbs),
            torso: [8, 14 * swing, 8 * swing],
            head: [16 * kickPulse, 0, -8 * swing],
          });
        }
      },
    };
  },
};

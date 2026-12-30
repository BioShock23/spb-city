// @ts-nocheck
import {
  HIDDEN_PLACEMENT,
  INK_BLACK,
  addBoneMesh,
  addPolygon,
  glossColor,
  headingDegrees,
  horizontalRing,
  makeCueTrigger,
  playSceneSound,
  signTexture,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const morzhScene: Scene = {
  id: 'morzh',
  title: 'Прорубь круглый год',
  words: 'петропавловская крепость пляж морж купание зима лёд',
  x: 14,
  y: 1001,
  yaw: 0,
  see: 220,
  near: 45,
  r: 28,
  size: 16,
  clear: 6,
  dist: 5.4,
  pitch: -8,
  note: 'Пляж у Петропавловской крепости. Моржи говорят: вода отличная, главное не заходить медленно',
  build(stage) {
    const cue = makeCueTrigger();
    const iceWhite = glossColor('#dcebf5', 0.1);
    const iceBlue = glossColor('#8fc4de', 0.1);
    const wood = glossColor('#a8763f');
    const holeX = -0.7;
    const holeZ = 0.2;
    stage.mesh(
      {
        x: holeX,
        z: holeZ,
      },
      (painter) => {
        const angleAt = (i: number) => (i / 20) * 6.2832;
        const outerPoint = (i: number) => {
          const jag = 1 + 0.09 * Math.sin(i * 2.3) + 0.06 * Math.sin(i * 4.7);
          return [Math.cos(angleAt(i)) * 3.5 * jag, Math.sin(angleAt(i)) * 2.2 * jag];
        };
        const innerPoint = (i: number) => [Math.cos(angleAt(i)) * 1.05, Math.sin(angleAt(i)) * 0.85];
        for (let i = 0; i < 20; i++) {
          const outerStart = outerPoint(i);
          const outerEnd = outerPoint(i + 1 == 20 ? 0 : i + 1);
          const innerStart = innerPoint(i);
          const innerEnd = innerPoint(i + 1);
          addPolygon(
            painter,
            [
              [innerStart[0], 0.3, innerStart[1]],
              [innerEnd[0], 0.3, innerEnd[1]],
              [outerEnd[0], 0.3, outerEnd[1]],
              [outerStart[0], 0.3, outerStart[1]],
            ],
            iceWhite,
          );
          addPolygon(
            painter,
            [
              [outerStart[0], 0.3, outerStart[1]],
              [outerEnd[0], 0.3, outerEnd[1]],
              [outerEnd[0] * 1.03, -0.1, outerEnd[1] * 1.03],
              [outerStart[0] * 1.03, -0.1, outerStart[1] * 1.03],
            ],
            iceBlue,
          );
          addPolygon(
            painter,
            [
              [innerEnd[0], 0.3, innerEnd[1]],
              [innerStart[0], 0.3, innerStart[1]],
              [innerStart[0], 0.05, innerStart[1]],
              [innerEnd[0], 0.05, innerEnd[1]],
            ],
            iceBlue,
          );
        }
        painter.cylinder(
          0,
          0.1,
          0,
          [
            [1.06, 0],
            [0, 0.001],
          ],
          glossColor('#0c3a4d', 0.12),
          24,
        );
      },
    );
    stage.mesh(
      {
        x: holeX - 1,
        z: holeZ - 0.35,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.cylinder(
            0,
            0.1,
            side * 0.22,
            [
              [0.03, 0],
              [0.03, 1.15],
            ],
            glossColor('#c9ced3', 0.1),
            7,
          );
        }
        for (let i = 0; i < 3; i++) {
          painter.box(0, 0.32 + i * 0.3, 0, 0.05, 0.05, 0.44, glossColor('#c9ced3', 0.1));
        }
      },
    );
    stage.mesh(
      {
        x: -2.9,
        z: -1.5,
        a: -10,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.95, 0, -0.03, 0.09, 2.5, 0.07, wood);
        }
        painter.box(0, 1.3, -0.02, 2.3, 1.2, 0.05, wood);
      },
    );
    stage.panel(
      {
        x: -2.9,
        y: 1.34,
        z: -1.46,
        a: -10,
      },
      2.2,
      1.12,
      signTexture(
        stage,
        440,
        224,
        '#17408c',
        [
          ['ПРОРУБЬ', 84, '#fff'],
          ['круглый год', 46, '#ffe36b'],
          ['вода +1, отличная', 42, '#fff'],
        ],
        {
          borderColor: '#fff',
          w: 900,
        },
      ),
    );
    stage.solid(-2.9, -1.5, 0.8);
    const swimmer = stage.man({
      x: holeX,
      z: holeZ,
      height: 1.95,
      top: '#e0a585',
      skin: '#e0a585',
      pants: '#c4121a',
      fat: 1,
      beard: 1,
      hair: '#e9e4da',
      bald: 1,
      sleeve: 0,
      solid: false,
    });
    stage.mesh(
      {
        man: swimmer,
        hold: 'head',
      },
      (painter) => {
        const hatBrown = glossColor('#7a5230');
        painter.loft(
          [
            horizontalRing(-0, 0, -0.01, 0.13, 0.145),
            horizontalRing(0.07, 0, -0.01, 0.145, 0.16),
            horizontalRing(0.17, 0, -0.01, 0.12, 0.13),
            horizontalRing(0.21, 0, -0.01, 0.03, 0.03),
          ],
          hatBrown,
          1,
        );
        painter.box(0, 0.02, 0.125, 0.2, 0.11, 0.05, glossColor('#a87a4d'));
        for (const side of [-1, 1]) {
          painter.box(side * 0.15, -0.13, -0.01, 0.06, 0.19, 0.13, glossColor('#a87a4d'));
        }
      },
    );
    const rubberDuck = addBoneMesh(stage, (painter) => {
      const duckYellow = glossColor('#ffd21c', 0.1);
      painter.loft(
        [
          horizontalRing(0, 0, 0, 0.13, 0.17),
          horizontalRing(0.08, 0, -0.01, 0.2, 0.26),
          horizontalRing(0.17, 0, -0.03, 0.15, 0.2),
          horizontalRing(0.2, 0, -0.05, 0.05, 0.06),
        ],
        duckYellow,
        1,
      );
      painter.loft(
        [
          horizontalRing(0.14, 0, 0.12, 0.07, 0.07),
          horizontalRing(0.24, 0, 0.14, 0.12, 0.12),
          horizontalRing(0.34, 0, 0.14, 0.1, 0.1),
          horizontalRing(0.39, 0, 0.14, 0.03, 0.03),
        ],
        duckYellow,
        1,
      );
      painter.box(0, 0.22, 0.28, 0.12, 0.04, 0.1, glossColor('#e8601a'));
      for (const side of [-1, 1]) {
        painter.box(side * 0.09, 0.28, 0.22, 0.03, 0.04, 0.03, glossColor(INK_BLACK));
      }
    });
    const friendBuild = {
      x: 3.4,
      z: 0.9,
      height: 1.9,
      fat: 1.1,
    };
    const friendDressed = stage.man({
      ...friendBuild,
      top: '#e0337a',
      pants: '#23262e',
      hat: 'hood',
      hatc: '#e0337a',
      glove: '#ffd21c',
      solid: false,
    });
    stage.mesh(
      {
        man: friendDressed,
        hold: 'head',
      },
      (painter) => {
        painter.loft([horizontalRing(-0.17, 0, 0, 0.13, 0.14), horizontalRing(-0.08, 0, 0.01, 0.14, 0.15)], glossColor('#ffd21c'));
      },
    );
    const frozenBlue = '#8fd0f0';
    const friendFrozen = stage.man({
      ...friendBuild,
      top: frozenBlue,
      pants: frozenBlue,
      skin: frozenBlue,
      shoes: frozenBlue,
      hair: frozenBlue,
      hat: 'hood',
      hatc: frozenBlue,
      glove: frozenBlue,
      solid: false,
    });
    const iceSpikes = addBoneMesh(stage, (painter) => {
      const ice = glossColor('#c8ecfb', 0.1);
      for (const [baseY, spikeX, spikeZ, spikeDrop] of [
        [1.05, 0.33, 0.1, 0.42],
        [1, -0.33, 0.1, 0.36],
        [1.62, 0, 0.2, 0.2],
        [0.9, 0.12, 0.26, 0.3],
        [0.9, -0.12, 0.26, 0.4],
      ]) {
        painter.loft(
          [horizontalRing(baseY, spikeX, spikeZ, 0.06, 0.06, 6), horizontalRing(baseY - spikeDrop, spikeX, spikeZ, 0.005, 0.005, 6)],
          ice,
          1,
        );
      }
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.62, 0],
          [0.5, 0.12],
          [0.36, 0.2],
        ],
        ice,
        9,
      );
    });
    const splashDrops: Bone[] = [];
    for (let i = 0; i < 10; i++) {
      splashDrops.push(
        addBoneMesh(stage, (painter) => painter.box(0, -0.08, 0, 0.16, 0.16, 0.16, glossColor('#d8f2fd', 0.1)), HIDDEN_PLACEMENT),
      );
    }
    return {
      loop: 1,
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 15;
        const arrive = smoothStepPose(cycleTime, 0.6, 2.6);
        const leave = smoothStepPose(cycleTime, 13.2, 14.8);
        const isFrozen = cycleTime >= 4.3 && cycleTime < 12.4;
        const friendX = lerp(3.4, 1.35, arrive) + leave * 2.05;
        const friendZ = lerp(0.9, 0.45, arrive);
        const friendHeading = headingDegrees(-1, -0.1);
        const bob = 0.06 * Math.sin(cycleTime * 2.2);
        const hop = cycleTime > 5.6 && cycleTime < 6.6 ? 0.5 * Math.sin((cycleTime - 5.6) * 3.14) : 0;
        const isShivering = cycleTime > 5.2 && cycleTime < 11;
        swimmer
          .at(
            holeX,
            holeZ,
            lerp(0, -70, smoothStepPose(cycleTime, 4.6, 5.2)) * (1 - smoothStepPose(cycleTime, 11.4, 12)),
            -0.86 + bob + hop,
          )
          .pose({
            ...namedPoses.relax,
            free: 1,
            leftArm: isShivering ? [24, 46, 0] : [70 + 16 * Math.sin(cycleTime * 2.4), 34, 0],
            rightArm: isShivering ? [24, 46, 0] : [70 - 16 * Math.sin(cycleTime * 2.4), 34, 0],
            leftElbow: isShivering ? 86 : 20,
            rightElbow: isShivering ? 86 : 20,
            head: [-4, 0, isShivering ? 10 * Math.sin(cycleTime * 4) : 4 * Math.sin(cycleTime * 2)],
            torso: [2, 0, 0],
          });
        rubberDuck.set({
          x: holeX + 0.62 + 0.05 * Math.sin(cycleTime),
          y: 0.09 + 0.03 * Math.sin(cycleTime * 2.6),
          z: holeZ + 0.5,
          a: 25 + 18 * Math.sin(cycleTime * 0.7),
          scale: 0.95,
        });
        const isWalking = (cycleTime > 0.6 && cycleTime < 2.6) || (cycleTime > 13.2 && cycleTime < 14.8);
        const bendDown = smoothStepPose(cycleTime, 2.9, 4.1);
        const friendPose = isWalking
          ? makeWalkPose(cycleTime * 1.1, 0.8)
          : {
              ...namedPoses.relax,
              torso: [bendDown * 46, 0, 0],
              rightArm: [6 + bendDown * 66, 8 - bendDown * 8, 0],
              rightElbow: 16 - bendDown * 12,
              leftArm: [6 - bendDown * 46, 10 + bendDown * 14, 0],
              leftElbow: 16 + bendDown * 14,
              head: [bendDown * -14, 0, 0],
              leftLeg: [bendDown * 20, 4],
              rightLeg: [bendDown * -6, 4],
              leftKnee: bendDown * 26,
              rightKnee: bendDown * 16,
            };
        const groundY = 0.3;
        const heading = cycleTime > 13.1 ? friendHeading + 180 * smoothStepPose(cycleTime, 13, 13.4) : friendHeading;
        const shake = cycleTime > 12.4 && cycleTime < 13.2 ? 0.03 * Math.sin(cycleTime * 70) : 0;
        (isFrozen ? friendFrozen : friendDressed)
          .at(friendX + shake, friendZ, heading, friendX > 2.6 ? lerp(0.3, 0, clamp01((friendX - 2.6) / 0.4)) : groundY)
          .pose(
            cycleTime > 12.4 && !isWalking
              ? {
                  ...namedPoses.relax,
                  leftArm: [60, -20, 0],
                  rightArm: [60, -20, 0],
                  leftElbow: 110,
                  rightElbow: 110,
                }
              : friendPose,
          );
        (isFrozen ? friendDressed : friendFrozen).at(0, 0, 0, -40).pose(namedPoses.relax);
        iceSpikes.set(
          isFrozen
            ? {
                x: friendX,
                y: 0.3,
                z: friendZ,
                a: friendHeading,
                scale: 1.05,
              }
            : HIDDEN_PLACEMENT,
        );
        for (const [cueAt, cueKey] of [
          [4.3, 'z'],
          [12.4, 'r'],
        ] as [number, string][]) {
          cue(time < 0 || cycleTime < 0.1 ? -1 : cycleTime, cueKey, cueAt, () =>
            playSceneSound(stage, (sound) => (cueKey == 'z' ? sound.sub1('chime') : sound.bump(0.4))),
          );
        }
        splashDrops.forEach((drop, i) => {
          const sinceSplash = cycleTime > 12 ? cycleTime - 12.4 : cycleTime - 4.3;
          const angle = i * 2.4;
          drop.set(
            time > 0 && sinceSplash > 0 && sinceSplash < 0.8
              ? {
                  x: friendX + Math.cos(angle) * (0.4 + sinceSplash * 1.9),
                  y: Math.max(0.02, 1.2 + (1.5 + (i % 3)) * sinceSplash - 5 * sinceSplash * sinceSplash),
                  z: friendZ + Math.sin(angle) * (0.4 + sinceSplash * 1.6),
                  pitch: sinceSplash * 400,
                  a: i * 50,
                }
              : HIDDEN_PLACEMENT,
          );
        });
      },
    };
  },
};

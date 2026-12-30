// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const belnochScene: Scene = {
  id: 'belnoch',
  title: 'Белая ночь и фольга',
  words: ['белые ночи', 'фольга', 'бессонница', 'балкон', 'мойка', 'окно'],
  x: -73.8,
  y: -661.8,
  yaw: 157.6,
  cameraView: [-0.4, 9.4, 0.1, -1, 10],
  clear: 6,
  note: 'Белые ночи прекрасны, если завтра не к девяти. Фольга держится до первого сквозняка.',
  build(stage) {
    const frameColor = linearColor('#e8e2d2');
    stage.mesh(
      {
        z: -0.75,
      },
      (bayWindow) => {
        bayWindow.box(0, 3.1, -0.32, 3.7, 2.5, 0.06, [1, 0.86, 0.6, 0.7]);
        bayWindow.box(0, 3.1 - 0.16, 0.05, 4.1, 0.16, 0.75, linearColor('#cfc7b6'));
        bayWindow.box(0, 3.1 + 2.4, 0.02, 4.1, 0.18, 0.62, linearColor('#cfc7b6'));
        for (const side of [-1, 1]) {
          bayWindow.box(side * 1.93, 3.1, 0, 0.16, 2.42, 0.6, frameColor);
        }
        for (const mullionX of [-0.62, 0.62]) {
          bayWindow.box(mullionX, 3.1, 0.2, 0.07, 2.4, 0.07, frameColor);
        }
        bayWindow.box(-1.2, 3.1 + 0.05, -0.24, 0.5, 1.7, 0.1, linearColor('#8a5a3a'));
        bayWindow.box(1.3, 3.1 + 1.1, -0.26, 0.7, 0.8, 0.04, linearColor('#3a6a8a'));
      },
    );
    addSignPanel(
      stage,
      {
        x: 0,
        y: 3.1 + 2.72,
        z: -0.75 + 0.2,
        glow: 0.95,
      },
      2.5,
      0.8,
      '03:15  светло',
      {
        background: '#101318',
        textColor: '#ffd23a',
      },
    );
    const sleeper = stage.man({
      x: 0,
      z: -0.75 - 0.02,
      y: 3.1,
      a: 0,
      top: '#8fb0e0',
      pants: '#8fb0e0',
      hair: '#3a2416',
      beard: 1,
      height: 1.78,
    });
    stage.mesh(
      {
        man: sleeper,
        hold: 'head',
      },
      (tousledHair) => {
        for (let i = 0; i < 7; i++) {
          addTubePath(
            tousledHair,
            [
              [0, 0.1, 0],
              [Math.cos(i * 0.9) * 0.09, 0.19 + 0.03 * (i % 2), Math.sin(i * 0.9) * 0.08],
            ],
            [0.04, 0.008],
            linearColor('#3a2416'),
            5,
          );
        }
      },
    );
    const sleepMaskBone = stage.bone();
    stage.mesh(
      {
        bone: sleepMaskBone,
      },
      (sleepMask) => {
        sleepMask.loft([ellipseRing(1.665, 0, 0.006, 0.083, 0.1), ellipseRing(1.72, 0, 0.004, 0.084, 0.102)], linearColor('#2a2f5a'));
        for (const side of [-1, 1]) {
          sleepMask.box(side * 0.036, 1.67, 0.1, 0.06, 0.05, 0.02, linearColor('#2a2f5a'));
        }
      },
    );
    const foilSheets: Bone[] = [];
    for (let i = 0; i < 3; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (foil) => {
          for (let column = 0; column < 5; column++) {
            for (let row = 0; row < 8; row++) {
              foil.box(
                -0.48 + column * 0.24,
                row * 0.295,
                0.012 * ((column * 3 + row * 5) % 4),
                0.245,
                0.3,
                0.012,
                linearColor(['#a4aebb', '#7f8a98', '#cdd5de', '#6d7885'][(column * 5 + row * 3) % 4], 0.1),
              );
            }
          }
        },
      );
      foilSheets.push(bone);
    }
    const neighbor = stage.man({
      x: 2.9,
      z: -0.75 + 0.05,
      y: 3.1,
      a: -20,
      isFemale: 1,
      height: 1.62,
      top: '#e0a030',
      hair: '#e8e4da',
      fat: 0.4,
    });
    stage.mesh(
      {
        x: 2.9,
        z: -0.75,
      },
      (neighborWindow) => {
        neighborWindow.box(0, 3.1, -0.3, 1.3, 2.2, 0.06, [1, 0.7, 0.4, 0.7]);
        neighborWindow.box(0, 3.1, 0.1, 1.5, 0.95, 0.4, linearColor('#b8a888'));
        for (let i = 0; i < 6; i++) {
          addSphereShape(neighborWindow, -0.6 + i * 0.24, 3.1 + 1, 0.22, 0.11, linearColor(i % 2 ? '#e0304a' : '#ff9ac0'), 6);
        }
        for (const side of [-1, 1]) {
          neighborWindow.box(side * 0.72, 3.1, 0, 0.12, 2.3, 0.5, frameColor);
        }
        neighborWindow.box(0, 3.1 + 2.2, 0, 1.6, 0.14, 0.55, frameColor);
      },
    );
    const snores = [0, 1, 2].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      addSignPanel(
        stage,
        {
          bone,
          glow: 2,
          two: 1,
        },
        0.5,
        0.55,
        'Z',
        {
          background: null,
          textColor: '#2a4aff',
          font: '900',
        },
      );
      return bone;
    });
    const earlyRiseBubble = createThoughtSign(
      stage,
      `\u041C\u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u0430\u0442\u044C
\u0432 \u0441\u0435\u043C\u044C!`,
      2.6,
    );
    const darknessBubble = createThoughtSign(stage, 'Темнота…', 1.9);
    const outrageBubble = createThoughtSign(stage, 'ДА КАК ТАК!', 2.4);
    const takeWalkBubble = createThoughtSign(
      stage,
      `\u0413\u0443\u043B\u044F\u0439\u0442\u0435,
\u043F\u043E\u043A\u0430 \u0441\u0432\u0435\u0442\u043B\u043E!`,
      2.4,
    );
    const smoothingPose = {
      handPoint: [-0.3, 1.8, 0.27],
      fingerDirection: [0, 1, 0],
      palmNormal: [0, 0, 1],
      elbowDirection: [-1, -0.8, 0],
    };
    const mugPose = {
      handPoint: [-0.17, 1.075, 0.24],
      fingerDirection: [0.55, 0, 1],
      palmNormal: [0, -1, 0],
      elbowDirection: [-1, -0.6, -0.3],
    };
    const foilXs = [-1.24, 0, 1.24];
    const foilTimes = [4, 6.4, 8.8];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const isAsleep = time > 9.6 && time < 15.6;
        const despair = rampUpDown(time, 16.4, 16.8, 20.6, 21.2);
        let unusedX = time < 3.6 ? 0 : time < 5.6 ? -1.24 : time < 8 ? 0 : time < 15.4 ? 1.24 * (time < 10 ? 1 : 0) : 0.1;
        unusedX = lerp(0, unusedX, 1);
        const sleeperX =
          time < 3.2
            ? 0
            : time < 5.4
              ? lerp(0, -1.1, smoothStepPose(time, 3.2, 3.9))
              : time < 7.8
                ? lerp(-1.1, 0.1, smoothStepPose(time, 5.4, 6.2))
                : time < 15.4
                  ? lerp(0.1, 1.1, smoothStepPose(time, 7.8, 8.6))
                  : lerp(1.1, 0.1, smoothStepPose(time, 15.4, 16.2));
        const smoothing = Math.max(
          ...foilTimes.map((foilTime) => rampUpDown(time, foilTime - 0.4, foilTime, foilTime + 0.6, foilTime + 1.1)),
        );
        sleeper.at(sleeperX, -0.75 - 0.02, 0, 3.1).pose(
          blendPoses(
            blendPoses(
              {
                ...namedPoses.relax,
                head: [14, 0, 6 * Math.sin(time)],
                torso: [8, 0, 3 * Math.sin(time * 0.9)],
              },
              {
                rightGrip: smoothingPose,
                leftGrip: mirrorHandPose(smoothingPose),
                head: [-10, 0, 0],
              },
              smoothing,
            ),
            {
              rightGrip: handPoses.handOnHead,
              leftGrip: mirrorHandPose(handPoses.handOnHead),
              head: [-14, 12 * Math.sin(time * 9), 0],
              torso: [-6, 0, 5 * Math.sin(time * 12)],
            },
            despair,
          ),
        );
        sleepMaskBone.set(sleeper.boneMatrices[2].clone());
        foilSheets.forEach((sheet, i) => {
          const hangTime = foilTimes[i];
          const peelTime = 15.6 + [0.5, 0, 0.9][i];
          const unroll = smoothStepPose(time, hangTime - 0.2, hangTime + 0.5);
          if (time < hangTime - 0.2 || time > 25.5) {
            return sheet.set(HIDDEN_PLACE);
          }
          if (time < peelTime) {
            const flutter = time > 14.6 ? 0.5 + 0.5 * Math.sin(time * 16 + i) : 0;
            return sheet.set({
              x: foilXs[i],
              y: 3.1 + 0.02 + (1 - unroll) * 0,
              z: -0.75 + 0.27 + 0.02 * i,
              scale: [1, Math.max(0.02, unroll), 1],
              pitch: 3 * flutter,
            });
          }
          const sincePeel = time - peelTime;
          const foilY = Math.max(0.05, 3.1 - 1.5 * sincePeel - 0.7 * sincePeel * sincePeel * 0.5 + 0.18 * Math.sin(sincePeel * 6));
          sheet.set({
            x: foilXs[i] + 0.35 * Math.sin(sincePeel * 3.4 + i),
            y: foilY,
            z: -0.75 + 0.5 + Math.min(1.1, sincePeel * 0.7) + 0.2 * i,
            pitch: foilY > 0.06 ? 40 * Math.sin(sincePeel * 4 + i) - 20 : -88,
            roll: foilY > 0.06 ? 25 * Math.sin(sincePeel * 3.1 + i) : 10 * i,
            scale: 1,
          });
        });
        snores.forEach((letter, i) => {
          const t = (time * 0.45 + i / 3) % 1;
          letter.set(
            isAsleep && time > 11.4 && time < 15
              ? {
                  x: 1 + t * 0.8,
                  y: 3.1 + 1.5 + t * 1.4,
                  z: -0.75 + 0.6,
                  scale: Math.sin(t * Math.PI) * 1.2 + 0.001,
                  roll: 12 * Math.sin(time * 3 + i),
                }
              : HIDDEN_PLACE,
          );
        });
        neighbor.at(2.9, -0.75 + 0.05, -20, 3.1).pose(
          blendPoses(
            {
              ...namedPoses.relax,
              rightGrip: mugPose,
              leftGrip: mirrorHandPose(mugPose),
              torso: [8, 0, 0],
            },
            namedPoses.wave,
            rampUpDown(time, 18.6, 19, 23.4, 23.8),
          ),
        );
        earlyRiseBubble.show(-0.5, 3.1 + 1.95, -0.75 + 0.7, rampUpDown(time, 0.6, 0.9, 3.4, 3.7));
        darknessBubble.show(0.2, 3.1 + 1.2, -0.75 + 0.7, rampUpDown(time, 10.2, 10.5, 14.2, 14.5));
        outrageBubble.show(-0.4, 3.1 + 1.95, -0.75 + 0.7, despair * 1.1);
        takeWalkBubble.show(2.8, 3.1 + 2, -0.75 + 0.7, rampUpDown(time, 18.6, 18.9, 23.6, 24));
      },
    };
  },
};

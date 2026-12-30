import { HIDDEN_PLACE, addSphereShape, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  addDisc,
  attachToHand,
  attachToHead,
  createCueTrigger,
  createPropBone,
  darkGrey,
  getShowWindow,
  hideBone,
  inkBlack,
  makeGuitarPose,
  metalGrey,
  mirrorGrip,
  paperWhite,
  placeBone,
  placeMan,
  relaxPose,
  walkRoute,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Vector3 } from 'three';
import type { HandSide } from '../../people/figure.ts';

/** сценка «Гаражный рок с бабушкой»: соседка стала гитаристкой */
export const garageRockGag: Scene = {
  id: 'garrok',
  title: 'Гаражный рок с бабушкой',
  words: 'гараж рок концерт группа бабушка гитара барабаны',
  x: -3444,
  y: -7666,
  yaw: 151,
  clear: 10,
  near: 50,
  r: 32,
  cameraView: [0, 7.4, 0, -1, 4],
  note: 'Пришла просить, чтобы потише. Осталась на второе отделение',
  build(stage) {
    const brick = linearColor('#8a4a34');
    const steelGrey = linearColor('#6f7276');
    const rust = linearColor('#7a3a22', 0.05);
    const black = linearColor('#15161a');
    const garageZ = -3.4;
    stage.mesh(
      {
        z: garageZ,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 2.75, 0, 0, 0.5, 3.1, 4.4, brick);
          painter.box(side * 4.35, 0, -0.1, 2.7, 2.9, 4, side < 0 ? steelGrey : rust);
          painter.box(side * 4.35, 2.9, -0.1, 2.9, 0.12, 4.3, darkGrey);
          painter.box(side * 4.35, 0.15, 1.95, 2.3, 2.3, 0.06, linearColor(side < 0 ? '#3f6b4f' : '#4a5a78', 0.06));
          for (let i = 0; i < 4; i++) {
            painter.box(side * 4.35, 0.4 + i * 0.55, 1.99, 2.2, 0.05, 0.02, darkGrey);
          }
          painter.box(side * 4.35 + 0.7, 1.15, 2.02, 0.16, 0.22, 0.05, inkBlack);
        }
        painter.box(0, 0, -2.1, 5, 3.1, 0.2, linearColor('#c9a878'));
        for (const side of [-1, 1]) {
          painter.box(side * 2.48, 0.05, 0, 0.04, 2.9, 4.2, linearColor('#a88a68'));
        }
        painter.box(0, 3, 0, 6.1, 0.18, 4.6, darkGrey);
        painter.box(0, -0.02, 0.1, 5, 0.06, 4.4, linearColor('#8a8c90', 0.06));
        painter.box(0, 2.45, 2.05, 5, 0.55, 0.12, linearColor('#c4291f'));
        for (const side of [-1, 1]) {
          for (let level = 0; level < 2; level++) {
            painter.box(side * 1.95, 0.03 + level * 0.92, -1.2, 0.86, 0.9, 0.6, black);
            const paintSpeaker = (radius: number, z: number, color: number[]) =>
              painter.loft(
                [0, 1].map((ring) =>
                  Array.from(
                    {
                      length: 14,
                    },
                    (unused, i) => [
                      side * 1.95 + Math.cos(i * 0.4488) * radius * (ring ? 0.2 : 1),
                      0.48 + level * 0.92 + Math.sin(i * 0.4488) * radius * (ring ? 0.2 : 1),
                      z,
                    ],
                  ),
                ),
                color,
              );
            paintSpeaker(0.36, -0.885, metalGrey);
            paintSpeaker(0.33, -0.88, linearColor('#2a2b30'));
          }
        }
        for (let i = 0; i < 3; i++) {
          painter.cylinder(
            -2.05,
            0.03 + i * 0.22,
            0.9,
            [
              [0.2, 0],
              [0.34, 0.02],
              [0.36, 0.11],
              [0.34, 0.2],
              [0.2, 0.22],
            ],
            linearColor('#1a1b1d'),
            12,
          );
        }
      },
    );
    stage.panel(
      {
        x: 0,
        y: 2.47,
        z: garageZ + 2.13,
        glow: 0.7,
      },
      4.7,
      0.5,
      stage.paintTexture(700, 76, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#c4291f';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#ffe9b0';
        ctx.textAlign = 'center';
        ctx.font = '900 58px Arial,sans-serif';
        ctx.fillText('ГРУППА «ЯМА СМОТРОВАЯ»', canvasWidth / 2, 59, canvasWidth - 20);
      }),
    );
    for (const x of [-4.4, -2.75, 2.75, 4.4]) {
      stage.solid(x, -2.6, 1.4);
    }
    stage.solid(0, -5, 2);
    stage.mesh(
      {
        x: 0,
        z: garageZ - 0.7,
      },
      (painter) => {
        const drumRed = linearColor('#c4291f', 0.14);
        const drumSkin = linearColor('#e8e4d8');
        const paintDrum = (x: number, y: number, z: number, radius: number, drumHeight: number) => {
          painter.cylinder(
            x,
            y,
            z,
            [
              [radius, 0],
              [radius, drumHeight],
            ],
            drumRed,
            14,
          );
          addDisc(painter, x, y + drumHeight, z, radius, drumSkin, 1, 1, 14);
        };
        painter.loft(
          [-0.25, 0.25].map((offsetZ) =>
            Array.from(
              {
                length: 18,
              },
              (unused, i) => [Math.cos(i * 0.349) * 0.42, 0.45 + Math.sin(i * 0.349) * 0.42, 0.35 + offsetZ],
            ),
          ),
          drumRed,
          1,
        );
        painter.loft(
          [0.605, 0.606].map((z, i) =>
            Array.from(
              {
                length: 18,
              },
              (unused, i2) => [Math.cos(i2 * 0.349) * (i ? 0 : 0.37), 0.45 + Math.sin(i2 * 0.349) * (i ? 0 : 0.37), z],
            ),
          ),
          drumSkin,
        );
        paintDrum(-0.62, 0.45, 0.2, 0.2, 0.2);
        paintDrum(0.3, 0.92, 0.25, 0.17, 0.16);
        paintDrum(-0.3, 0.92, 0.25, 0.17, 0.16);
        paintDrum(0.72, 0.05, 0.1, 0.27, 0.5);
        for (const side of [-1, 1]) {
          painter.cylinder(
            side * 0.95,
            0,
            0.35,
            [
              [0.015, 0],
              [0.015, 1.25],
            ],
            metalGrey,
            5,
          );
          painter.cylinder(
            side * 0.95,
            1.25,
            0.35,
            [
              [0.3, 0],
              [0.05, 0.03],
              [0, 0.04],
            ],
            linearColor('#d9a82a', 0.16),
            14,
          );
        }
      },
    );
    const makeGuitarPainter = (color: string) => (painter: PropShape) => {
      const bodyColor = linearColor(color, 0.14);
      painter.loft(
        [-0.03, 0.03].map((z) =>
          [
            [-0.34, 0.12],
            [-0.2, 0.2],
            [0.02, 0.1],
            [0.12, 0.19],
            [0.16, 0.08],
            [0.1, 0],
            [0.16, -0.1],
            [0.06, -0.17],
            [-0.1, -0.13],
            [-0.34, -0.2],
            [-0.28, 0],
          ].map(([x, y]) => [x, y, z]),
        ),
        bodyColor,
        1,
      );
      painter.box(0.5, -0.025, 0, 0.75, 0.05, 0.035, linearColor('#3a2010'));
      painter.box(0.92, -0.045, 0, 0.16, 0.09, 0.03, inkBlack);
      painter.box(-0.06, -0.05, 0.035, 0.12, 0.1, 0.01, inkBlack);
    };
    const drummer = stage.man({
      x: 0,
      z: garageZ - 1.15,
      top: '#17181b',
      sleeve: 0,
      pants: '#23262e',
      hair: '#c98f3a',
      isFemale: 0,
      height: 1.8,
      solid: false,
    });
    const guitarist = stage.man({
      top: '#17181b',
      pants: '#2b3a55',
      long: 1,
      isFemale: 0,
      hair: '#23262e',
      beard: 1,
      leftHandPose: 1,
      rightHandPose: 1,
      height: 1.84,
      solid: false,
    });
    const bassist = stage.man({
      top: '#5a2f7a',
      pants: '#17181b',
      hat: 'beanie',
      hatc: '#c4392a',
      hair: '#7a4a22',
      leftHandPose: 1,
      rightHandPose: 1,
      height: 1.76,
      solid: false,
    });
    const granny = stage.man({
      leftHandPose: 1,
      rightHandPose: 1,
      isFemale: 1,
      height: 1.56,
      top: '#d8a0b0',
      coat: 2,
      belt: '#f4f2ea',
      pants: '#6a5a4a',
      shoes: '#7a4a30',
      hair: '#e6e4de',
      solid: false,
    });
    const kerchiefBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: kerchiefBone,
      },
      (painter) => {
        painter.loft(
          [
            ellipseRing(-0.17, 0, -0.05, 0.08, 0.07),
            ellipseRing(-0.02, 0, -0.02, 0.105, 0.115),
            ellipseRing(0.08, 0, -0.01, 0.1, 0.115),
            ellipseRing(0.14, 0, 0, 0.05, 0.06),
          ],
          linearColor('#c4291f'),
          1,
        );
        for (let i = 0; i < 6; i++) {
          addSphereShape(painter, 0.1 * Math.cos(i), 0.02 + 0.08 * Math.sin(i * 2), -0.02 + 0.11 * Math.sin(i), 0.022, paperWhite, 5);
        }
      },
    );
    const blueGuitar = createPropBone(stage, makeGuitarPainter('#28b0c8'));
    const whiteGuitar = createPropBone(stage, makeGuitarPainter('#e8e4d8'));
    const rollingPin = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        -0.12,
        0,
        [
          [0.018, 0],
          [0.02, 0.12],
          [0.045, 0.13],
          [0.045, 0.42],
          [0.02, 0.43],
          [0.018, 0.55],
        ],
        woodBrown,
        8,
      );
    });
    const drumsticks = [0, 1].map(() =>
      createPropBone(stage, (painter) =>
        painter.cylinder(
          0,
          -0.05,
          0,
          [
            [0.014, 0],
            [0.009, 0.42],
          ],
          linearColor('#e0c088'),
          5,
        ),
      ),
    );
    const stageLamps = ['#ff3b6a', '#3bd0ff', '#ffd23a'].map((hexColor, i) =>
      createPropBone(stage, (painter) => {
        addSphereShape(
          painter,
          (i - 1) * 1.4,
          2.3,
          garageZ + 1.7,
          0.13,
          [...hexColor.match(/\w\w/g)!.map((channel) => Math.pow(parseInt(channel, 16) / 255, 2.2)), 0.95],
          8,
        );
        addDisc(
          painter,
          (i - 1) * 1.5,
          0.045,
          garageZ + 1.2,
          0.9,
          [...hexColor.match(/\w\w/g)!.map((channel) => Math.pow(parseInt(channel, 16) / 255, 2.2) * 0.35), 0.95],
          1,
          0.7,
          16,
        );
      }),
    );
    const noteTextures = ['♪', '♫'].map((glyph) =>
      stage.paintTexture(90, 90, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#fff';
        ctx.font = '900 84px Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#17181a';
        ctx.strokeText(glyph, canvasWidth / 2, 74);
        ctx.fillText(glyph, canvasWidth / 2, 74);
      }),
    );
    const noteBones = Array.from(
      {
        length: 10,
      },
      (unused, i) => {
        const bone = stage.bone(HIDDEN_PLACE);
        stage.panel(
          {
            bone,
            glow: 2,
            two: 1,
          },
          0.5,
          0.5,
          noteTextures[i % 2],
        );
        return bone;
      },
    );
    const soundRings = Array.from(
      {
        length: 5,
      },
      () =>
        createPropBone(stage, (painter) => {
          for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * 2 * Math.PI;
            const nextAngle = ((i + 1) / 20) * 2 * Math.PI;
            const ringPoint = (radius: number, angle: number) => [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
            painter.loft(
              [
                [ringPoint(1, angle), ringPoint(0.95, angle), ringPoint(0.95, angle)],
                [ringPoint(1, nextAngle), ringPoint(0.95, nextAngle), ringPoint(0.95, nextAngle)],
              ],
              linearColor('#f4f2ea', 2),
            );
          }
        }),
    );
    const whatMusicBubble = createThoughtSign(
      stage,
      `\u042D\u0442\u043E \u0447\u0442\u043E
\u0437\u0430 \u043C\u0443\u0437\u044B\u043A\u0430?!`,
      2.4,
    );
    const letMeBubble = createThoughtSign(
      stage,
      `\u041A\u0442\u043E \u0436 \u0442\u0430\u043A
\u0438\u0433\u0440\u0430\u0435\u0442? \u0414\u0430\u0439-\u043A\u0430`,
      2.6,
    );
    const goGrannyBubble = createThoughtSign(stage, 'Баб Зин, огонь!', 2.6);
    const fireCue = createCueTrigger();
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 33;
        const elapsed = Math.max(0, time);
        const isBandAlone = clock < 7.4 || clock > 29.6;
        const isGrannyRocking = clock > 12.6 && clock < 27.6;
        const isPlaying = isBandAlone || isGrannyRocking;
        const beat = isPlaying ? Math.abs(Math.sin(elapsed * Math.PI * 2)) : 0;
        const sway = isPlaying ? Math.sin(elapsed * Math.PI * 4) : 0;
        fireCue(clock, 'z', 13, () => withNearbyAudio(stage, (sound) => sound.boom(3)));
        drummer.at(0, garageZ - 1.15, 0, 0).pose({
          ...namedPoses.sit,
          leftLeg: [70, 14],
          rightLeg: [70, 14],
          leftArm: [52 + (isPlaying ? 26 * Math.sin(elapsed * Math.PI * 4) : 0), 12, 0],
          rightArm: [52 - (isPlaying ? 26 * Math.sin(elapsed * Math.PI * 4) : 0), 12, 0],
          leftElbow: 44,
          rightElbow: 44,
          head: [isPlaying ? 18 * beat : -4, isPlaying ? 10 * sway : 0, 0],
          torso: [10, 0, 0],
        });
        for (const [handIndex, hand] of ([
          ['L', 0],
          ['R', 1],
        ] as [HandSide, number][]).map(([side, i]): [number, Vector3] => [i, drummer.hand(side)])) {
          placeBone(
            drumsticks[handIndex],
            hand.x,
            hand.y,
            hand.z,
            0,
            isPlaying ? 60 + 26 * (handIndex ? -1 : 1) * Math.sin(elapsed * Math.PI * 4) : 70,
          );
        }
        const poseGuitarist = (player: PosedPerson, x: number, z: number, heading: number, hasGuitar: Flag) => {
          player.at(x, z, heading, 0).pose(
            isPlaying
              ? {
                  ...relaxPose,
                  leftLeg: [18, 12],
                  rightLeg: [-10, 12],
                  leftKnee: 14 + 14 * beat,
                  rightKnee: 10 + 10 * beat,
                  torso: [16 + 22 * beat, 0, 0],
                  head: [10 + 34 * beat, 0, 0],
                  ...(hasGuitar
                    ? makeGuitarPose(sway)
                    : {
                        rightArm: [158, 16, 0],
                        leftArm: [158, 16, 0],
                        leftElbow: 20 + 20 * beat,
                        rightElbow: 20 + 20 * beat,
                      }),
                }
              : {
                  ...relaxPose,
                  ...(hasGuitar ? makeGuitarPose() : {}),
                  head: [6, 0, 0],
                },
          );
        };
        const guitarHandover = smoothStepPose(clock, 9.8, 11.4) - smoothStepPose(clock, 28.2, 29.4);
        poseGuitarist(
          guitarist,
          -1.05 - 1 * guitarHandover,
          garageZ + 1.5 + 0.2 * guitarHandover,
          lerp(12, 40, guitarHandover),
          guitarHandover < 0.5,
        );
        poseGuitarist(bassist, 1.35, garageZ + 1.35, -14, 1);
        if (clock < 30) {
          walkRoute(
            granny,
            clock,
            [
              [0, 7.6, 1.9, -90],
              [1.2, 7.6, 1.9],
              [6.6, 1.6, 0.7],
              [7, 0.5, 0.5, -160],
              [9.8, 0.5, 0.5, -160],
              [10.6, -0.2, -0.35, 0],
              [27.8, -0.2, -0.35, 0],
              [28.4, 0.4, 0.6],
            ],
            relaxPose,
            {
              strideAmount: 0.9,
            },
          );
        } else {
          walkRoute(
            granny,
            clock,
            [
              [30, 0.4, 0.6],
              [32.9, 7.6, 1.9],
            ],
            relaxPose,
            {
              strideAmount: 1.1,
            },
          );
        }
        if (clock > 28.4 && clock < 30) {
          placeMan(granny, 0.4, 0.6, 0).pose({
            ...relaxPose,
            torso: [50 * getShowWindow(clock, 28.5, 29.9), 0, 0],
            rightArm: [20, 40, 0],
          });
        }
        if (clock > 6.8 && clock < 9.8) {
          granny.pose({
            ...relaxPose,
            rightArm: [130 + (clock < 8.4 ? 26 * Math.sin(clock * 12) : 0), 14, 0],
            rightElbow: 40,
            leftGrip: mirrorGrip(handPoses.handOnHip),
          });
        }
        if (isGrannyRocking || (clock > 10.6 && clock < 27.8)) {
          granny
            .at(
              -0.2 + (isGrannyRocking ? 0.12 * Math.sin(elapsed * 2) : 0),
              -0.35,
              isGrannyRocking ? 14 * Math.sin(elapsed * 1.4) : 0,
              isGrannyRocking && clock > 18 && clock < 24 ? 0.32 * Math.pow(beat, 0.7) : 0,
            )
            .pose({
              ...relaxPose,
              leftLeg: [isGrannyRocking ? 26 + 30 * (clock > 18 && clock < 24 ? beat : 0) : 4, 14],
              rightLeg: [-14, 14],
              leftKnee: 10 + 26 * beat,
              rightKnee: 12 + 20 * beat,
              torso: [isGrannyRocking ? -10 - 14 * Math.sin(elapsed * Math.PI) : 4, 0, 0],
              head: [isGrannyRocking ? -14 + 34 * beat : 0, 8 * sway, 0],
              ...makeGuitarPose(isGrannyRocking ? sway : 0),
            });
        } else if (guitarHandover >= 0.5) {
          granny.pose({
            ...granny.currentPose,
            ...makeGuitarPose(),
          });
        }
        const head = granny.head();
        placeBone(kerchiefBone, head.x, head.y + 0.02, head.z, granny.a, granny.currentPose.head[0] + granny.currentPose.torso[0]);
        const rightHand = granny.hand('R');
        if (clock < 10.2 || clock > 29.6) {
          attachToHand(rollingPin, granny, 0, 105, 0, 0, 0);
        } else {
          placeBone(rollingPin, 1.95, 0.95, garageZ - 0.6 + 3.1, 0, 90);
        }
        const attachGuitar = (guitar: PosedPerson, player: Bone) => attachToHead(player, guitar, -0.02, 1.075, 0.2, 0, 20);
        attachGuitar(guitarHandover < 0.5 ? guitarist : granny, blueGuitar);
        attachGuitar(bassist, whiteGuitar);
        stageLamps.forEach((lamp, i) => (isPlaying && Math.floor(elapsed * 4 + i) % 3 == 0 ? placeBone(lamp, 0, 0, 0) : hideBone(lamp)));
        soundRings.forEach((ring, i) => {
          const t = (elapsed * 1.6 + i / 5) % 1;
          if ((isGrannyRocking && i < 4) || (isBandAlone && i < 2)) {
            placeBone(ring, (i % 2 ? 1 : -1) * 1.95, 1, garageZ - 0.8 + 3.2 * t, 0, 0, 0, 0.35 + 1.1 * t);
          } else {
            hideBone(ring);
          }
        });
        noteBones.forEach((note, i) => {
          const t = (elapsed * 0.42 + i * 0.1) % 1;
          if (!isPlaying || (isBandAlone && i % 3)) {
            return hideBone(note);
          }
          note.set({
            x: i % 2 ? 2.95 + 1.6 * t + 0.3 * Math.sin(i * 7) : -4.1 - 1.2 * t + 0.3 * Math.sin(i * 7),
            y: 1.3 + 2.9 * t + 0.2 * Math.sin(elapsed * 5 + i),
            z: garageZ + 1.8 + 2.2 * t,
            a: 20 * Math.sin(elapsed * 3 + i),
            roll: 16 * Math.sin(elapsed * 4 + i),
            scale: (0.6 + 0.7 * t) * (1 - Math.pow(t, 6)),
          });
        });
        whatMusicBubble.show(1, 1.9, 0.9, getShowWindow(clock, 6.9, 8.9));
        letMeBubble.show(0.9, 1.9, 0.8, getShowWindow(clock, 9, 11.4));
        goGrannyBubble.show(-2.6, 3.25, -0.9, getShowWindow(clock, 16, 20.4));
      },
    };
  },
};

import {
  DEG_TO_RAD,
  HIDDEN_PLACEMENT,
  addBoneMesh,
  glossColor,
  horizontalRing,
  localSpot,
  makeCueTrigger,
  playSceneSound,
  signTexture,
  verticalRing,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { actorToWorldSpace, mirrorHandPose, poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { Pose } from '../../people/pose-library.ts';

export const tvgraveScene: Scene = {
  id: 'tvgrave',
  title: 'Могила телевизора',
  words: 'телевизор стачек кировский район венок',
  x: -2158.5,
  y: -4952.3,
  yaw: 276,
  see: 200,
  near: 38,
  r: 26,
  size: 14,
  clear: 5,
  from: localSpot(-2158.5, -4952.3, 276, 0.2, 5.6, 0.1, -0.7, -3),
  note: 'В 2018-м администрация района обшила телевизор чёрным и обставила цветами. Вышли похороны. Помним, смотрим в телефоне',
  build(stage) {
    const cue = makeCueTrigger();
    const blackCloth = glossColor('#141518');
    const greySteel = glossColor('#5a5c60', 0.1);
    stage.mesh({}, (painter) => {
      painter.loft(
        [
          horizontalRing(0, 0, 0.55, 1.05, 1.35, 16),
          horizontalRing(0.16, 0, 0.55, 0.95, 1.2, 16),
          horizontalRing(0.3, 0, 0.5, 0.6, 0.85, 16),
          horizontalRing(0.33, 0, 0.5, 0.1, 0.2, 16),
        ],
        glossColor('#4a3626'),
        1,
      );
      painter.box(0, 0, -0.75, 2.3, 0.25, 0.95, greySteel);
      painter.box(0, 0.25, -0.75, 1.7, 0.55, 0.7, blackCloth);
      painter.box(0, 0.8, -0.75, 1.6, 1.22, 0.62, glossColor('#6b3f22', 0.08));
      painter.box(0, 0.9, -1.15, 1.1, 0.85, 0.4, blackCloth);
      for (const side of [-1, 1]) {
        painter.loft(
          [
            [
              [side * 0.1, 2.02, -0.76],
              [side * 0.1 + 0.03, 2.02, -0.76],
              [side * 0.1 + 0.03, 2.02, -0.73],
              [side * 0.1, 2.02, -0.73],
            ],
            [
              [side * 0.75, 2.95, -0.76],
              [side * 0.75 + 0.02, 2.95, -0.76],
              [side * 0.75 + 0.02, 2.95, -0.73],
              [side * 0.75, 2.95, -0.73],
            ],
          ],
          glossColor('#c9ced3', 0.1),
        );
      }
      painter.cylinder(
        0,
        2,
        -0.75,
        [
          [0.16, 0],
          [0.1, 0.07],
          [0, 0.09],
        ],
        blackCloth,
        12,
      );
      for (const knobY of [1.75, 1.55]) {
        painter.cylinder(
          0.62,
          knobY,
          -0.44,
          [
            [0.06, 0],
            [0.06, 0.05],
          ],
          glossColor('#d8c9a0'),
          10,
        );
      }
      for (let i = 0; i < 5; i++) {
        painter.box(0.62, 0.98 + i * 0.07, -0.43, 0.2, 0.025, 0.02, blackCloth);
      }
      painter.box(0, 0.3, -0.39, 1.3, 0.4, 0.02, greySteel);
    });
    stage.panel(
      {
        x: 0,
        y: 0.32,
        z: -0.37,
      },
      1.26,
      0.36,
      signTexture(
        stage,
        360,
        102,
        '#101114',
        [
          ['ТЕЛЕВИЗОР', 48, '#e8c25a'],
          ['1939 — интернет', 34, '#e8c25a'],
        ],
        {
          font: 'Georgia,serif',
        },
      ),
    );
    const tvScreens = [stage.bone(), stage.bone(), stage.bone()];
    stage.panel(
      {
        bone: tvScreens[0],
      },
      1.14,
      0.94,
      signTexture(stage, 228, 188, '#15191c', [['×_×', 64, '#3b4449']]),
    );
    stage.panel(
      {
        bone: tvScreens[1],
        glow: 0.95,
      },
      1.14,
      0.94,
      stage.paintTexture(228, 188, (ctx, canvasWidth: number, canvasHeight: number) => {
        for (let x = 0; x < canvasWidth; x += 4) {
          for (let y = 0; y < canvasHeight; y += 4) {
            const shade = (Math.random() * 150) | 0;
            ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
            ctx.fillRect(x, y, 4, 4);
          }
        }
      }),
    );
    stage.panel(
      {
        bone: tvScreens[2],
        glow: 0.95,
      },
      1.14,
      0.94,
      signTexture(stage, 228, 188, '#17408c', [
        ['ПОГОДА', 34, '#ffe36b'],
        ['+4, дождь', 40, '#fff'],
        ['завтра: тоже', 32, '#cfe3ff'],
      ]),
    );
    ([
      [-1.5, -0.25, 18, 'ОТ ПУЛЬТА'],
      [1.5, -0.25, -18, 'ОТ ДИВАНА'],
    ] as [number, number, number, string][]).forEach(([wreathX, wreathZ, heading, ribbonText]) => {
      stage.mesh(
        {
          x: wreathX,
          z: wreathZ,
          a: heading,
        },
        (painter) => {
          for (let i = 0; i < 22; i++) {
            const angle = (i / 22) * 6.2832;
            const leafKind = i % 3;
            painter.loft(
              [verticalRing(-0.09, 0, 0.05, 0.05, 6), verticalRing(0, 0, 0.15, 0.15, 6), verticalRing(0.09, 0, 0.05, 0.05, 6)].map((ring) =>
                ring.map((point) => [point[0] + Math.cos(angle) * 0.5, point[1] + 1 + Math.sin(angle) * 0.6, point[2]]),
              ),
              glossColor(leafKind ? '#23572e' : ['#c4121a', '#e9e7e0'][i % 2]),
              1,
            );
          }
          for (const side of [-1, 1]) {
            painter.box(side * 0.3, 0, -0.12, 0.04, 1.3, 0.04, blackCloth);
          }
        },
      );
      stage.panel(
        {
          x: wreathX + 0.1 * Math.sin(heading * DEG_TO_RAD),
          y: 0.76,
          z: wreathZ + 0.13,
          a: heading,
        },
        1.15,
        0.27,
        signTexture(stage, 300, 70, '#15161a', [[ribbonText, 46, '#e8c25a']], {
          font: 'Georgia,serif',
        }),
      );
    });
    const mourners = ([
      [
        -2.5,
        1.2,
        125,
        {
          top: '#1c1d22',
          coat: 1,
          fat: 0.5,
          bald: 1,
        },
      ],
      [
        3.2,
        0.7,
        250,
        {
          top: '#23262e',
          coat: 2,
          isFemale: 1,
          skirt: 1,
          skirtc: '#23262e',
          hair: '#7a4a22',
          rightHandPose: 1,
        },
      ],
      [
        2.2,
        1.9,
        215,
        {
          top: '#1a1b20',
          coat: 1,
          pants: '#1a1b20',
          hair: '#8a8a86',
        },
      ],
    ] as [number, number, number, PersonSpec][]).map(([standX, standZ, heading, look]) => ({
      man: stage.man({
        ...look,
        x: standX,
        z: standZ,
        a: heading,
      }),
      x: standX,
      z: standZ,
      a: heading,
    }));
    const flatCaps = [0, 2].map(() =>
      addBoneMesh(stage, (painter) => {
        painter.loft(
          [
            horizontalRing(0, 0, 0, 0.17, 0.19),
            horizontalRing(0.012, 0, 0, 0.17, 0.19),
            horizontalRing(0.016, 0, 0, 0.1, 0.115),
            horizontalRing(0.12, 0, 0, 0.095, 0.11),
            horizontalRing(0.13, 0, 0, 0.02, 0.02),
          ],
          glossColor('#2a2b30'),
          1,
        );
      }),
    );
    const rabbitAntenna = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.1,
        0,
        [
          [0.02, 0],
          [0.02, 0.55],
        ],
        glossColor('#c9ced3', 0.1),
        6,
      );
      for (let i = 0; i < 4; i++) {
        painter.box(0, 0.16 + i * 0.09, 0, 0.4 - 0.07 * i, 0.015, 0.015, glossColor('#c9ced3', 0.1));
      }
    });
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 17;
        const channel = cycleTime > 3.6 && cycleTime < 11.5 ? (cycleTime < 5.2 || cycleTime > 10.9 ? 1 : 2) : 0;
        tvScreens.forEach((screenBone, i) =>
          screenBone.set(
            i == channel
              ? {
                  x: -0.12,
                  y: 0.94,
                  z: -0.42 + 0.002 * i,
                  scale: i == 1 && Math.floor(cycleTime * 14) % 2 ? [-1, 1, 1] : 1,
                }
              : HIDDEN_PLACEMENT,
          ),
        );
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'o', 3.6, () => playSceneSound(stage, (sound) => sound.bump(0.25)));
        const startle = smoothStepPose(cycleTime, 3.7, 4) * (1 - smoothStepPose(cycleTime, 5.4, 6.6));
        const unusedSlot = 1 - smoothStepPose(cycleTime, 8.6, 9.6);
        const bowDown = cycleTime > 7 && cycleTime < 8.6 ? Math.sin(((cycleTime - 7) / 1.6) * 3.14) : 0;
        const capGrip = {
          root: 1,
          handPoint: [-0.178, 1.02, 0.29],
          fingerDirection: [0.15, -0.5, 0.8],
          palmNormal: [1, 0, 0],
          elbowDirection: [-0.8, -1, -0.3],
        };
        const mourningPose = poseWithHands(
          {
            ...namedPoses.relax,
            head: [26, 0, 0],
            torso: [6, 0, 0],
          },
          capGrip,
          mirrorHandPose(capGrip),
        );
        const recoilPose = poseWithHands(
          {
            torso: [-16, 0, 0],
            head: [-6, 0, 0],
            leftLeg: [16, 8],
            rightLeg: [-8, 8],
          },
          capGrip,
          mirrorHandPose(handPoses.stopHand),
        );
        const antennaGrip = makeHandPose('R', [-0.07, 1.17, 0.31], [0.05, 1, 0.1]);
        const capAtChest = 1 - smoothStepPose(cycleTime, 6.4, 7.1) + smoothStepPose(cycleTime, 15.2, 15.8);
        const bowedPose = {
          ...namedPoses.relax,
          head: [8, 0, 6],
        };
        mourners.forEach(({ man: mourner, x: standX, z: standZ, a: heading }, i) => {
          const distance = vectorLength(standX, standZ + 0.7);
          mourner.at(standX + (standX / distance) * startle * 0.55, standZ + ((standZ + 0.7) / distance) * startle * 0.6, heading);
          let pose: Pose = blendPoses(
            blendPoses(mourningPose, recoilPose, startle),
            {
              ...bowedPose,
              torso: [4 + 10 * bowDown, 0, 0],
            },
            smoothStepPose(cycleTime, 6.4, 7.2) * (1 - smoothStepPose(cycleTime, 14.8, 15.8)),
          );
          if (i != 1 && cycleTime > 8.4 && cycleTime < 10) {
            const salute = Math.sin(clamp01((cycleTime - 8.4) / 1.4) * 3.14);
            pose = {
              ...pose,
              rightArm: [lerp(4, 150, salute), lerp(6, 14, salute), 0],
              rightElbow: lerp(14, 70, salute),
            };
          }
          if (i == 1) {
            pose = poseWithHands(pose, antennaGrip, cycleTime < 3.7 || cycleTime > 15.4 ? mirrorHandPose(handPoses.handOnHeart) : null);
          }
          mourner.pose(pose);
          if (i != 1) {
            const flatCap = flatCaps[i ? 1 : 0];
            const hand = mourner.hand('R');
            const chestPoint = actorToWorldSpace(mourner, [0, 1.02, 0.29]);
            const capInHand = {
              x: lerp(hand.x, chestPoint[0], capAtChest),
              y: lerp(hand.y, chestPoint[1], capAtChest),
              z: lerp(hand.z, chestPoint[2], capAtChest),
            };
            const headPoint = mourner.head();
            const capOnHead = smoothStepPose(cycleTime, 8.9, 9.3) * (1 - smoothStepPose(cycleTime, 14.6, 15.2));
            flatCap.set({
              x: lerp(capInHand.x, headPoint.x, capOnHead),
              y: lerp(capInHand.y - 0.04, headPoint.y + 0.03, capOnHead),
              z: lerp(capInHand.z + 0.02, headPoint.z, capOnHead),
              a: mourner.a,
              pitch: lerp(70, 0, capOnHead),
            });
          } else {
            setBoneToHand(rabbitAntenna, mourner, 'R');
          }
        });
      },
    };
  },
};

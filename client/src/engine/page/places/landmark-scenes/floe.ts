import {
  HIDDEN_PLACEMENT,
  addBoneMesh,
  addTwoSidedPanel,
  glossColor,
  headingDegrees,
  makeCueTrigger,
  playSceneSound,
  signTexture,
  verticalRing,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneOnActor } from '../scene-kit.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

export const floeScene: Scene = {
  id: 'floe',
  title: 'Рыбаки на льдине',
  words: 'залив лёд рыбалка корюшка мчс зима',
  x: -7678.6,
  y: 5206.8,
  yaw: 350,
  z: -2.12,
  see: 420,
  near: 75,
  r: 55,
  size: 60,
  dist: 10.2,
  pitch: -13,
  note: 'Лёд оторвало ещё в марте, но клёв отличный. Спасателей просят не шуметь: рыба пугается',
  build(stage) {
    const cue = makeCueTrigger();
    const snowWhite = glossColor('#e6eef4', 0.06);
    const iceBlue = glossColor('#9dc2d6', 0.1);
    const iceHoleBone = stage.bone();
    stage.mesh(
      {
        bone: iceHoleBone,
      },
      (painter) => {
        const holeRing = (y: number, scale: number) => {
          const ring = [];
          for (let i = 0; i < 22; i++) {
            const angle = (i / 22) * 6.2832;
            const jag = 1 + 0.1 * Math.sin(i * 2.3) + 0.07 * Math.sin(i * 4.7);
            ring.push([Math.cos(angle) * jag * 11 * scale, y, Math.sin(angle) * jag * 4.4 * scale]);
          }
          return ring;
        };
        painter.loft([holeRing(0.05, 0.02), holeRing(0.05, 1)], glossColor('#0b2530', 0.12), 0);
        painter.loft([holeRing(0.04, 0.98), holeRing(0.22, 1), holeRing(0.22, 1.05), holeRing(0.05, 1.1)], snowWhite, 0);
      },
    );
    const floeBone = stage.bone();
    stage.mesh(
      {
        bone: floeBone,
      },
      (painter) => {
        const floeRing = (y: number, scale: number) => {
          const ring = [];
          for (let i = 0; i < 15; i++) {
            const angle = (i / 15) * 6.2832;
            const radius = (3.6 + 0.5 * Math.sin(i * 2.3) + 0.3 * Math.sin(i * 5.1)) * scale;
            ring.push([Math.cos(angle) * radius * 1.1, y, Math.sin(angle) * radius * 0.72]);
          }
          return ring;
        };
        painter.loft([floeRing(-0.5, 0.93), floeRing(0.12, 1)], iceBlue, 0);
        painter.loft([floeRing(0.12, 1), floeRing(0.34, 0.985), floeRing(0.36, 0.9)], snowWhite, 1);
        for (const [holeX, holeZ] of [
          [-1.7, 1.15],
          [1.2, 1.15],
        ]) {
          painter.cylinder(
            holeX,
            0.355,
            holeZ,
            [
              [0, 0.012],
              [0.3, 0.012],
            ],
            glossColor('#12303e'),
            12,
          );
          painter.cylinder(
            holeX,
            0.35,
            holeZ,
            [
              [0.31, 0],
              [0.4, 0.07],
              [0.5, 0],
            ],
            glossColor('#ffffff'),
            12,
          );
        }
        for (const crateX of [-1.7, 1.2]) {
          painter.box(crateX, 0.36, -0.02, 0.56, 0.56, 0.48, glossColor('#c4121a'));
          painter.box(crateX, 0.92, -0.02, 0.6, 0.06, 0.52, glossColor('#8a1015'));
        }
        painter.loft(
          [
            [
              [-3.5, 0.34, -1.9],
              [-1.7, 0.34, -1.9],
              [-1.7, 0.34, -0.7],
              [-3.5, 0.34, -0.7],
            ],
            [
              [-2.65, 2.1, -1.35],
              [-2.55, 2.1, -1.35],
              [-2.55, 2.1, -1.25],
              [-2.65, 2.1, -1.25],
            ],
          ],
          glossColor('#124a2c', 0.7),
          1,
        );
        for (let i = 0; i < 16; i++) {
          const angle = i * 2.399;
          const radius = 0.09 * Math.sqrt(i);
          painter.box(
            -0.25 + Math.cos(angle) * radius * 1.4,
            0.37 + 0.05 * Math.max(0, 4 - radius * 9),
            0.55 + Math.sin(angle) * radius,
            0.42,
            0.08,
            0.13,
            glossColor(i % 2 ? '#b9c9d2' : '#93a9b6', 0.12),
            0.8,
            0.6,
          );
        }
      },
    );
    const fishermen = ([
      [
        -1.7,
        0.05,
        {
          top: '#5f7a3a',
          hat: 'hood',
          hatc: '#8a6a45',
          fat: 0.8,
          pants: '#3b4530',
          shoes: '#22201c',
        },
      ],
      [
        1.2,
        0.05,
        {
          top: '#e07a1a',
          hat: 'beanie',
          hatc: '#c4121a',
          fat: 0.8,
          pants: '#2b3040',
          beard: 1,
        },
      ],
    ] as [number, number, PersonSpec][]).map(([seatX, seatZ, look]) => ({
      man: stage.man({
        ...look,
        height: 2.55,
        x: seatX,
        z: seatZ,
        y: 0.36,
        glove: '#22201c',
        solid: false,
        rightHandPose: 1,
        leftHandPose: look.beard ? 3 : 0,
      }),
      x: seatX,
      z: seatZ,
    }));
    const fishingRods = fishermen.map(() =>
      addBoneMesh(stage, (painter) => {
        painter.box(0, 0, 0.22, 0.035, 0.035, 0.6, glossColor('#e8b62c'));
        painter.box(0, -0.86, 0.5, 0.012, 0.86, 0.012, glossColor('#ffffff'));
      }),
    );
    const signBone = stage.bone();
    stage.mesh(
      {
        bone: signBone,
      },
      (painter) => {
        painter.box(0, -0.5, 0, 0.06, 0.9, 0.06, glossColor('#8a6a40'));
        painter.box(0, 0.38, -0.02, 2.3, 1, 0.05, glossColor('#b98a53'));
      },
    );
    addTwoSidedPanel(
      stage,
      {
        bone: signBone,
        y: 0.42,
        z: 0.02,
        gap: 0.08,
      },
      2.2,
      0.92,
      signTexture(
        stage,
        440,
        184,
        '#fffdf5',
        [
          ['ТИШЕ!', 84, '#c4121a'],
          ['КЛЮЁТ', 84, '#15161a'],
        ],
        {
          borderColor: '#15161a',
          w: 900,
        },
      ),
    );
    const rescueBoatBone = stage.bone();
    const rescueOrange = glossColor('#e8601a', 0.1);
    stage.mesh(
      {
        bone: rescueBoatBone,
      },
      (painter) => {
        painter.loft(
          [
            [-1.9, 0.8, 0.62],
            [-0.8, 0.95, 0.6],
            [0.8, 0.85, 0.65],
            [1.8, 0.3, 0.85],
          ].map(([z, halfWidth, gunwaleHeight]) => [
            [-halfWidth * 0.5, -0.15, z],
            [-halfWidth, gunwaleHeight * 0.7, z],
            [-halfWidth, gunwaleHeight, z],
            [halfWidth, gunwaleHeight, z],
            [halfWidth, gunwaleHeight * 0.7, z],
            [halfWidth * 0.5, -0.15, z],
          ]),
          rescueOrange,
          1,
        );
        painter.box(0, 0.5, -1.95, 0.4, 0.8, 0.3, glossColor('#23262e'));
      },
    );
    for (const side of [-1, 1]) {
      stage.panel(
        {
          bone: rescueBoatBone,
          x: side * 0.99,
          y: 0.3,
          z: -0.3,
          a: side > 0 ? -90 : 90,
        },
        1.6,
        0.28,
        signTexture(stage, 300, 52, '#e8601a', [['СПАСАТЕЛИ', 44, '#fff']]),
      );
    }
    const rescuer = stage.man({
      x: 9,
      z: 0,
      height: 2.4,
      top: '#ff7a1c',
      pants: '#23262e',
      vest: '#ffd21c',
      stripe: '#e8e6df',
      hat: 'cap',
      hatc: '#c4121a',
      solid: false,
      rightHandPose: 1,
    });
    const megaphone = addBoneMesh(stage, (painter) =>
      painter.loft(
        [verticalRing(0, 0, 0.04, 0.04, 8), verticalRing(0.25, 0, 0.07, 0.07, 8), verticalRing(0.55, 0, 0.22, 0.22, 8)],
        glossColor('#f4f4f2'),
        1,
      ),
    );
    return {
      tick(time: number) {
        const season = stage.time();
        const isWinter = season == 'frost' || season == 'winter';
        const cycleTime = time < 0 ? 0 : time % 27;
        const driftX = 0.15 * Math.sin(cycleTime * 0.25);
        const bobY = 0.04 * Math.sin(cycleTime * 0.9);
        const roll = 0.7 * Math.sin(cycleTime * 0.7);
        const floatMotion = {
          x: driftX,
          y: bobY,
          roll,
        };
        iceHoleBone.set(
          isWinter
            ? {
                x: 1.4,
                z: 0.1,
              }
            : HIDDEN_PLACEMENT,
        );
        floeBone.set(floatMotion);
        const shush = smoothStepPose(cycleTime, 5.2, 5.7) * (1 - smoothStepPose(cycleTime, 14, 14.8));
        const unusedSlot = smoothStepPose(cycleTime, 8, 9);
        fishermen.forEach(({ man: fisherman, x: seatX, z: seatZ }, i) => {
          const isRaisingSign = !i && shush;
          fisherman.at(seatX + driftX, seatZ, isRaisingSign ? -22 * shush : 0, 0.36 + bobY).pose(
            blendPoses(
              poseWithHands(
                {
                  ...namedPoses.sit,
                  head: [20, 0, 0],
                  torso: [14, 0, 0],
                },
                makeHandPose('R', [-0.1, 1.17 + 0.035 * Math.sin(cycleTime * 5 + i * 2), 0.38], [0, 0.5, 0.85]),
                mirrorHandPose(handPoses.lapGrip),
              ),
              i
                ? poseWithHands(
                    {
                      ...namedPoses.sit,
                      head: [4, 42, 0],
                      torso: [4, 10, 0],
                    },
                    makeHandPose('R', [-0.1, 1.17, 0.38], [0, 0.5, 0.85]),
                    mirrorHandPose({
                      handPoint: [-0.03, 1.545, 0.17],
                      fingerDirection: [0.22, 1, -0.12],
                      palmNormal: [0.95, -0.2, -0.2],
                      elbowDirection: [-0.5, -1, 0.2],
                    }),
                  )
                : poseWithHands(
                    {
                      ...namedPoses.sit,
                      head: [-6, -30, 0],
                      torso: [0, 0, 0],
                    },
                    makeHandPose('R', [-0.16, 1.84, 0.22], [0, 1, 0.05], [0.85, 0, 0.5], [-0.8, -1, 0.3]),
                    mirrorHandPose(handPoses.lapGrip),
                  ),
              shush,
            ),
          );
          const hand = fisherman.hand('R');
          if (!i && shush > 0.05) {
            signBone.set({
              x: hand.x + 0.35 * 0,
              y: hand.y + 0.35 * shush,
              z: hand.z,
              a: -10,
              scale: lerp(0.5, 1, shush),
            });
            fishingRods[0].set({
              x: seatX + driftX - 0.2,
              y: 0.95,
              z: seatZ + 0.6,
            });
          } else {
            if (!i) {
              signBone.set(HIDDEN_PLACEMENT);
            }
            fishingRods[i].set({
              x: hand.x,
              y: hand.y,
              z: hand.z,
            });
          }
        });
        const boatApproach = smoothStepPose(cycleTime, 0.6, 4.4) * (1 - smoothStepPose(cycleTime, 20, 25));
        const boatX = lerp(11, 5.1, boatApproach) + 0.1 * Math.sin(cycleTime * 0.6);
        const boatZ = lerp(-0.3, 0.5, boatApproach);
        const boatY = 0.06 * Math.sin(cycleTime * 1.7);
        const boatHeading = headingDegrees(-1, 0.12);
        rescueBoatBone.set({
          x: boatX,
          y: boatY,
          z: boatZ,
          a: boatHeading,
        });
        const isShouting = cycleTime < 5.4 || (cycleTime > 18.5 && cycleTime < 21) ? 1 : 0;
        rescuer.at(boatX, boatZ, boatHeading + 28, 0.42 + boatY).pose(
          blendPoses(
            poseWithHands(
              {
                leftArm: [130 + 30 * Math.sin(cycleTime * 8) * isShouting, 34, 0],
                leftElbow: 20,
              },
              makeHandPose('R', [-0.04, 1.475, 0.36], [0, 1, 0.1]),
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [16, 0, 0],
              },
              {
                handPoint: [-0.02, 1.6, 0.15],
                fingerDirection: [0.8, 0.5, -0.15],
                palmNormal: [0.1, 0, -1],
                elbowDirection: [-0.7, -1, 0.2],
              },
            ),
            smoothStepPose(cycleTime, 6.2, 7) * (1 - smoothStepPose(cycleTime, 17.6, 18.4)),
          ),
        );
        if (cycleTime < 6.2 || cycleTime > 18) {
          setBoneOnActor(megaphone, rescuer, {
            x: -0.02,
            y: 1.575,
            z: 0.2,
            scale: 0.8 + 0.1 * Math.abs(Math.sin(cycleTime * 8)) * isShouting,
          });
        } else {
          megaphone.set({
            x: boatX + 0.5,
            y: 0.7 + boatY,
            z: boatZ + 0.5,
            a: boatHeading,
          });
        }
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'g', 5.5, () => playSceneSound(stage, (sound) => sound.bump(0.25)));
      },
    };
  },
};

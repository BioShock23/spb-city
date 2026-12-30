import { createSpeechSign, hashBySeed, lerpColor, setBoneFade, viewpointToward } from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, linearColor, rampUpDown } from '../scene-kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const siyanieScene: Scene = {
  id: 'siyanie',
  title: 'Северное сияние не снимается',
  words: 'северное сияние небо телефоны набережная дворцовая ночь толпа аврора',
  x: 7,
  y: 378,
  yaw: 180,
  see: 1500,
  seeg: 300,
  near: 260,
  r: 70,
  size: 2300,
  lastShadowCascade: 0,
  lit: 1,
  timeOfDay: 'night',
  when: (timeOfDay: string) => timeOfDay == 'night' || timeOfDay == 'white',
  from: viewpointToward(9, 360, -20, 700, 14),
  note: 'Сияние над городом бывает пару раз в год. Память телефона заканчивается чаще',
  build(scene) {
    const createAurora = (auroraZ: number, auroraY: number, auroraHeight: number, lowColor: string, midColor: string, highColor: string, seed: number) => {
      const bones = [...Array(10)].map(() => scene.bone(HIDDEN_PLACE));
      scene.mesh(
        {
          air: 1,
          skin: (vertexPos: number[]) => {
            const chainPosition = Math.min(8.999, Math.max(0, (vertexPos[0] / 2700 + 0.5) * 9));
            const boneIndex = Math.floor(chainPosition);
            return [bones[boneIndex].boneIndex, bones[boneIndex + 1].boneIndex, chainPosition - boneIndex];
          },
        },
        (builder) => {
          const colors = [lowColor, midColor, highColor].map((hex) => linearColor(hex).slice(0, 3));
          const rows = ([
            [0, 0, colors[0]],
            [0.045, 0.62, colors[0]],
            [0.16, 0.5, colors[0]],
            [0.42, 0.26, lerpColor(colors[0], colors[1], 0.7)],
            [0.72, 0.1, colors[2]],
            [1, 0, colors[2]],
          ] as [number, number, number[]][]).map(([heightShare, brightness, rowColor]) =>
            [...Array(151)].map((unusedPoint, i) => {
              const across = i / 150;
              const flicker = 0.55 + 0.45 * Math.sin(i * 0.9 + seed) * Math.sin(i * 0.37 + seed * 2) + 0.3 * (hashBySeed(i, seed) - 0.5);
              const edgeFade = Math.min(1, Math.min(across, 1 - across) * 6);
              const heightWave = 1 + 0.35 * Math.sin(i * 0.21 + seed);
              return builder.addVertex(
                [
                  (across - 0.5) * 2700,
                  auroraHeight * heightShare * heightWave + 26 * Math.sin(i * 0.33 + seed),
                  38 * Math.sin(i * 0.29 + seed) + 20 * Math.sin(i * 0.8),
                ],
                [0, 1, 0],
                [
                  ...rowColor.map((channel: number) => channel * 1.05),
                  1.005 + Math.min(0.8, brightness * edgeFade * clampUnit(0.35 + flicker) * 0.85),
                ],
              );
            }),
          );
          for (let rowIndex = 0; rowIndex < 5; rowIndex++) {
            for (let columnIndex = 0; columnIndex < 150; columnIndex++) {
              builder.indices.push(
                rows[rowIndex][columnIndex],
                rows[rowIndex][columnIndex + 1],
                rows[rowIndex + 1][columnIndex + 1],
                rows[rowIndex][columnIndex],
                rows[rowIndex + 1][columnIndex + 1],
                rows[rowIndex + 1][columnIndex],
              );
            }
          }
        },
      );
      return {
        bones,
        z: auroraZ,
        baseY: auroraY,
        seed,
      };
    };
    const auroras = [
      createAurora(-1500, 330, 640, '#38f08a', '#2fc8a8', '#b03ae0', 1),
      createAurora(-1850, 420, 760, '#58f078', '#3a90e0', '#e0409a', 4),
      createAurora(-1250, 300, 420, '#8af05a', '#38e0a0', '#6a4af0', 7),
    ];
    const palette = ['#7a2f3a', '#33507a', '#3f6a4a', '#c96a1f', '#54506a', '#23262e', '#8b3fb0', '#b89a4a', '#2f6f6a', '#a33b2c'];
    const watchers = [...Array(13)].map((unusedWatcher, watcherIndex) => {
      const watcherX = -9.6 + watcherIndex * 1.6 + 0.5 * (hashBySeed(watcherIndex) - 0.5);
      const watcherZ = -(4.6 + 0.15 * watcherX + 0.8 * hashBySeed(watcherIndex, 2) + (watcherIndex % 2) * 0.9);
      return {
        man: scene.man({
          x: watcherX,
          z: watcherZ,
          a: 180 + 12 * (hashBySeed(watcherIndex, 3) - 0.5),
          top: palette[watcherIndex % 10],
          isFemale: watcherIndex % 3 == 1 ? 1 : 0,
          hat: (['beanie', 'hood', 0, 'cap'] as const)[watcherIndex % 4],
          hatc: palette[(watcherIndex + 3) % 10],
          coat: watcherIndex % 2,
          height: 1.62 + 0.26 * hashBySeed(watcherIndex, 4),
          fat: hashBySeed(watcherIndex, 5) * 0.6,
          lite: 1,
          phone: 1,
        }),
        x: watcherX,
        z: watcherZ,
        index: watcherIndex,
      };
    });
    const faceHand = handPoses.toLeftHand({
      handPoint: [-0.34, 1.74, 0.4],
      fingerDirection: [-0.1, 0.8, 0.6],
      palmNormal: [0.6, -0.5, 0.6],
      elbowDirection: [-1, -0.8, 0],
    });
    const selfieGrip = {
      ...handPoses.phoneReadGrip,
      ...handPoses.phoneGripAt([-0.13, 1.13, 0.28], [0, 1.6, 0.05], [-0.6, -1, -0.2]),
    };
    const filmingPoses = [
      composePose(
        'relax',
        handPoses.phoneGripAt([-0.09, 1.56, 0.34], [-0.02, 1.7, 0], [-0.35, -1, -0.1]),
        handPoses.shiftGrip(handPoses.cameraGripLeft, -0.07, -0.04, -0.05),
      ),
      composePose('relax', handPoses.phoneGripAt([-0.17, 1.6, 0.33], [-0.03, 1.72, 0], [-0.35, -1, -0.1])),
    ];
    const regretPoses = [
      composePose('relax', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead)),
      composePose('relax', selfieGrip, handPoses.toLeftHand(handPoses.handOnFace)),
      composePose('relax', handPoses.shrugHand, handPoses.toLeftHand(handPoses.shrugHand)),
      composePose('relax', selfieGrip, handPoses.toLeftHand(handPoses.handOnHead)),
    ];
    const signs = [
      createSpeechSign(
        scene,
        `\u0421\u041D\u0418\u041C\u0410\u0419,
\u0421\u041D\u0418\u041C\u0410\u0419!`,
        2.2,
        0.9,
      ),
      createSpeechSign(scene, 'НЕ ПОНЯЛ', 2.6, 0.85),
      createSpeechSign(scene, 'ТОЛЬКО УБРАЛ!', 3.2, 0.85),
    ];
    return {
      tick(time: number, deltaTime) {
        const timeOfDay = scene.time();
        const isVisible = time >= 0 && (timeOfDay == 'night' || timeOfDay == 'white') && scene.getWeather() == 'clear';
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? -1 : time % 34;
        const unusedDim = smoothStepPose(cycle, 5.4, 7) * (1 - smoothStepPose(cycle, 8.9, 9.9));
        const brightness = isVisible
          ? cycle < 7.6
            ? 1
            : cycle < 8.5
              ? 1 - smoothStepPose(cycle, 7.6, 8.3) * (cycle > 7.9 && cycle < 8.05 ? 0.5 : 1)
              : cycle < 10.4
                ? 0
                : Math.min(1.35, smoothStepPose(cycle, 10.4, 11) * (1.35 - 0.35 * smoothStepPose(cycle, 14, 19)))
          : 0;
        for (const { bones, z: auroraZ, baseY: auroraY, seed } of auroras) {
          bones.forEach((bone, boneIndex) => {
            const drift = clock * 0.32;
            if (brightness < 0.02) {
              return bone.set(HIDDEN_PLACE);
            }
            bone.set({
              x: 60 * Math.sin(drift * 0.7 + boneIndex * 0.9 + seed),
              y: auroraY + 36 * Math.sin(drift * 1.2 + boneIndex * 1.3 + seed),
              z: auroraZ + 190 * Math.sin(drift + boneIndex * 0.85 + seed) + 80 * Math.sin(drift * 2.1 + boneIndex * 1.7),
              scale: [1, 0.8 + 0.28 * Math.sin(drift * 2.3 + boneIndex * 2.1 + seed) + 0.2 * (brightness - 1), 1],
            });
            setBoneFade(
              scene,
              bone,
              brightness * (timeOfDay == 'white' ? 0.45 : 1) * (0.62 + 0.38 * Math.sin(clock * 1.1 + boneIndex * 1.9 + seed)),
            );
          });
        }
        for (const { man: watcher, x: watcherX, z: watcherZ, index: watcherIndex } of watchers) {
          const delay = hashBySeed(watcherIndex, 8) * 0.8;
          const raisePhone =
            cycle < 0
              ? 0
              : smoothStepPose(cycle, 5.2 + delay, 6.2 + delay) * (1 - smoothStepPose(cycle, 8.9 + delay * 0.6, 9.7 + delay * 0.6));
          const isEarly = cycle >= 0 && cycle < 5 ? 1 : 0;
          const isRegretting = cycle > 10.7 && cycle < 16 ? 1 : 0;
          const filmingPose = filmingPoses[watcherIndex % 3 ? 0 : 1];
          filmingPose.head = [cycle > 8.3 && cycle < 9.6 ? 12 * Math.sin(cycle * 3 + watcherIndex) : -10, 0, 0];
          watcher.pose(
            isRegretting
              ? {
                  ...regretPoses[watcherIndex % 4],
                  head: [watcherIndex % 4 == 1 ? 14 : -20, 0, 0],
                }
              : blendPoses(
                  watcherIndex % 3 == 0 && isEarly
                    ? {
                        ...composePose('relax', selfieGrip, faceHand),
                        head: [-24, 0, 0],
                      }
                    : {
                        ...namedPoses.relax,
                        ...(watcherIndex % 3 == 1
                          ? {
                              leftGrip: handPoses.toLeftHand(handPoses.jacketPocketGrip),
                            }
                          : {}),
                        head: [-20, 6 * Math.sin(clock * 0.5 + watcherIndex), 0],
                      },
                  filmingPose,
                  raisePhone,
                ),
          );
        }
        const headOf = (index: number) => watchers[index].man.head();
        let headPos = headOf(4);
        signs[0].show(headPos.x, headPos.y + 0.3, headPos.z, rampUpDown(cycle, 3.4, 3.8, 6.6, 7));
        headPos = headOf(8);
        signs[1].show(headPos.x, headPos.y + 0.3, headPos.z, rampUpDown(cycle, 8.4, 8.6, 10.2, 10.5));
        headPos = headOf(6);
        signs[2].show(headPos.x, headPos.y + 0.3, headPos.z, rampUpDown(cycle, 11.6, 12, 16.4, 16.8));
      },
    };
  },
};

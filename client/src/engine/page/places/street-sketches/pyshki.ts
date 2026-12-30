import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  attachToManBone,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createCat } from '../scene-props.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const pyshkiScene: Scene = {
  id: 'pyshki',
  title: 'Очередь за пышками',
  words: ['пышечная', 'пышка', 'пудра', 'большая конюшенная'],
  x: 380.8,
  y: -182.9,
  yaw: 104,
  cameraView: [0.6, 7.5],
  clear: 9,
  note: 'Пышечная, с 1958 года. В чёрном сюда не ходят: сахарная пудра всё равно выиграет.',
  build(stage) {
    const powderColor = [0.92, 0.9, 0.86, 0];
    const looks: [string, number, HatKind][] = [
      ['#8a2438', 1, 'cap'],
      ['#1d3a5c', 0, 'beanie'],
      ['#141519', 0, 'none'],
      ['#3a4a2c', 1, 'none'],
      ['#5a2d6b', 1, 'beanie'],
      ['#141519', 0, 'cap'],
      ['#7a4a20', 0, 'none'],
    ];
    stage.mesh(
      {
        x: -1.9,
        z: -2.02,
      },
      (doorMesh) => {
        doorMesh.box(0, 0, 0, 1.5, 2.7, 0.12, linearColor('#e9e3d2'));
        doorMesh.box(0, 0.05, 0.05, 1.2, 2.4, 0.06, linearColor('#6d3b1e', 0.1));
        doorMesh.box(-0.02, 1, 0.09, 0.9, 1.2, 0.03, [1, 0.75, 0.35, 0.7]);
        doorMesh.box(0.45, 1.1, 0.12, 0.05, 0.2, 0.05, linearColor('#c9a14a', 0.1));
        doorMesh.box(0, 0, 0.35, 1.7, 0.14, 0.8, linearColor('#8d8a84'));
      },
    );
    addSignPanel(
      stage,
      {
        x: -1.9,
        y: 3,
        z: -1.9,
        glow: 0.7,
      },
      5.2,
      0.95,
      'ПЫШЕЧНАЯ',
      {
        background: '#0e4f8f',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    stage.mesh(
      {
        x: 0.1,
        z: -1.5,
      },
      (counterMesh) => {
        counterMesh.box(0, 0, 0, 1.1, 0.85, 0.55, linearColor('#d9d4c6'));
        counterMesh.box(0, 0.85, 0, 1.2, 0.05, 0.65, linearColor('#8d9094', 0.1));
        const addDonutPile = (x: number, y: number, z: number) => {
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * 2 * Math.PI;
            addSphereShape(counterMesh, x + Math.cos(angle) * 0.1, y, z + Math.sin(angle) * 0.1, 0.06, linearColor('#d99a45'), 5);
          }
        };
        ([
          [-0.35, 0.97, 0.1],
          [0, 0.97, 0.12],
          [0.35, 0.97, 0.08],
          [-0.18, 0.97, -0.15],
          [0.18, 0.97, -0.15],
          [-0.15, 1.09, 0],
          [0.17, 1.09, 0],
          [0, 1.2, 0],
        ] as Vec3[]).forEach((spot) => addDonutPile(...spot));
      },
    );
    const manInBlack = stage.man({
      x: -0.9,
      z: 0.7,
      a: 0,
      height: 1.86,
      top: '#0c0d10',
      pants: '#0c0d10',
      coat: 1,
      hat: 'none',
      fat: 0.7,
      beard: 1,
    });
    const queue = [
      manInBlack,
      ...looks.map(([color, female, headwear], i) =>
        stage.man({
          x: 1.6 + i * 0.95,
          z: -1.05,
          a: -90,
          isFemale: female,
          top: color,
          pants: '#1a1b20',
          coat: i % 3 != 1 ? 1 : 0,
          hat: headwear,
          hatc: '#22252e',
          skirt: female && i > 2 ? 1 : 0,
          phone: i % 3 == 2,
          height: female ? 1.6 + 0.03 * (i % 3) : 1.7 + 0.04 * (i % 4),
        }),
      ),
    ];
    const powderLayers = queue.map(() => [stage.bone(HIDDEN_PLACE), stage.bone(HIDDEN_PLACE)]);
    powderLayers.forEach(([torsoPowder, headPowder], i) => {
      stage.mesh(
        {
          bone: torsoPowder,
        },
        (torsoMesh) =>
          torsoMesh.loft(
            [
              ellipseRing(1, 0, 0, i ? 0.2 : 0.262, i ? 0.155 : 0.2),
              ellipseRing(1.26, 0, 0.01, i ? 0.205 : 0.25, i ? 0.152 : 0.19),
              ellipseRing(1.4, 0, 0, 0.215, 0.135),
              ellipseRing(1.47, 0, 0, 0.19, 0.11),
              ellipseRing(1.52, 0, 0, 0.08, 0.075),
            ],
            powderColor,
            1,
          ),
      );
      stage.mesh(
        {
          bone: headPowder,
        },
        (headMesh) => {
          headMesh.loft(
            [
              ellipseRing(1.76, 0, -0.004, 0.1, 0.118),
              ellipseRing(1.82, 0, -0.004, 0.09, 0.106),
              ellipseRing(1.88, 0, -0.01, 0.045, 0.055),
            ],
            powderColor,
            1,
          );
          addSphereShape(headMesh, 0, 1.66, 0.112, 0.034, powderColor, 6);
          for (const side of [-1, 1]) {
            addSphereShape(headMesh, side * 0.05, 1.655, 0.085, 0.03, powderColor, 5);
          }
        },
      );
    });
    const donut = stage.bone();
    stage.mesh(
      {
        bone: donut,
      },
      (donutMesh) => {
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * 2 * Math.PI;
          addSphereShape(
            donutMesh,
            Math.cos(angle) * 0.17,
            Math.sin(angle) * 0.17,
            0,
            0.085,
            i % 2 ? linearColor('#e0a24c') : linearColor('#d4923c'),
            7,
          );
          if (i < 7) {
            addSphereShape(donutMesh, Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, 0.03, 0.075, powderColor, 5);
          }
        }
      },
    );
    const clouds: [Bone, number, number, number][] = [];
    for (let i = 0; i < 18; i++) {
      const cloud = stage.bone(HIDDEN_PLACE);
      const size = 0.42 + (0.3 * ((i * 7) % 5)) / 5;
      stage.mesh(
        {
          bone: cloud,
        },
        (cloudMesh) => addSphereShape(cloudMesh, 0, 0, 0, size, [0.95, 0.94, 0.92, 0], 9, 0.85),
      );
      clouds.push([cloud, ((i * 37) % 100) / 100, ((i * 61) % 100) / 100, i]);
    }
    const cat = createCat(stage, {
      x: 4.1,
      y: 1.05,
      z: -1.85,
      scale: 0.8,
    });
    stage.mesh(
      {
        x: 4.1,
        z: -1.85,
      },
      (shelfMesh) => shelfMesh.box(0, 0.95, 0, 1.1, 0.1, 0.42, linearColor('#cfc9ba')),
    );
    const sneezeBubble = createThoughtSign(stage, 'Апчхи!', 1.7);
    const tenMoreBubble = createThoughtSign(stage, 'Мне ещё десять', 2.5);
    return {
      tick(time: number) {
        time = loopTime(time, 20);
        const elapsed = time < 0 ? 0 : time;
        const bite = rampUpDown(elapsed, 1.2, 2, 3.2, 3.8);
        const sneeze = rampUpDown(elapsed, 3, 3.35, 3.7, 4.1);
        manInBlack.pose(
          blendPoses(
            blendPoses(
              poseWithHands(
                {
                  ...namedPoses.relax,
                  head: [8, 0, 0],
                },
                makeHandPose('R', [-0.17, 1.13, 0.31], [0.25, 1, 0]),
              ),
              poseWithHands(
                {
                  ...namedPoses.relax,
                  head: [12, 0, 0],
                },
                makeHandPose('R', [-0.05, 1.41, 0.26], [0.2, 1, 0]),
              ),
              bite,
            ),
            poseWithHands(
              {
                torso: [30, 0, 0],
                head: [26, 0, 0],
              },
              makeHandPose('R', [-0.27, 1.13, 0.33], [0.1, 1, 0]),
              mirrorHandPose(handPoses.handOnFace),
            ),
            sneeze,
          ),
        );
        setBoneToHand(donut, manInBlack, 'R', {
          y: 0.17,
        });
        clouds.forEach(([cloud, speedSeed, driftSeed, i]) => {
          const t = clampUnit((elapsed - 3.3 - i * 0.09) / (2.6 + speedSeed * 1.6));
          if (elapsed < 3.3 || t <= 0 || t >= 1) {
            return cloud.set(HIDDEN_PLACE);
          }
          const x = -0.7 + Math.pow(t, 0.7) * (i % 4 == 0 ? -2.2 : 1.5 + i * 0.5);
          const z = 0.8 - 1.5 * t * driftSeed + 0.5 * (1 - t);
          cloud.set({
            x,
            y: 1.25 + t * (0.2 + speedSeed * 1.1),
            z: z + (driftSeed - 0.5) * 1.1,
            scale: Math.sin((Math.min(1, t * 1.6) * Math.PI) / 2) * (1 - smoothStepPose(t, 0.65, 1)) * 1.25,
          });
        });
        queue.forEach((person, i) => {
          const hitAt = i ? 3.7 + i * 0.33 : 3.5;
          const isPowdered = elapsed > hitAt && elapsed < 18.6;
          if (i) {
            const look = Math.sin((elapsed + i * 1.7) * 1.3) * 3;
            person.pose(
              elapsed > hitAt && elapsed < hitAt + 1.6
                ? blendPoses(
                    i % 3 == 0 ? namedPoses.phone : namedPoses.relax,
                    poseWithHands(
                      {
                        ...(i % 3 == 0 ? namedPoses.phone : namedPoses.relax),
                        head: [18, 0, 0],
                        torso: [10, 0, 0],
                      },
                      null,
                      mirrorHandPose(handPoses.handOnFace),
                    ),
                    rampUpDown(elapsed, hitAt, hitAt + 0.3, hitAt + 1, hitAt + 1.6),
                  )
                : i % 3 == 0
                  ? namedPoses.phone
                  : {
                      ...namedPoses.relax,
                      head: [0, look * 3 + (elapsed > 9 && elapsed < 12 ? -20 : 0), 0],
                    },
            );
          }
          attachToManBone(powderLayers[i][0], person, 1, isPowdered);
          attachToManBone(powderLayers[i][1], person, 2, isPowdered);
        });
        cat.set({}, -20 + 20 * Math.sin(elapsed * 0.7), Math.sin(elapsed * 2) * 20);
        sneezeBubble.show(-1.1, 2.15, 0.8, rampUpDown(elapsed, 3.1, 3.3, 4.2, 4.5));
        tenMoreBubble.show(1.9, 2, -0.9, rampUpDown(elapsed, 9, 9.3, 13, 13.4));
      },
    };
  },
};

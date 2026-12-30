import {
  HIDDEN_PLACE,
  addTubePath,
  createShaft,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
  slantedShaft,
  slantedShaftHands,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { addBroom, createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const leavesScene: Scene = {
  id: 'leaves',
  title: 'Дворник против листьев',
  words: ['дворник', 'листья', 'осень', 'михайловский сад', 'метла'],
  x: 932,
  y: 128,
  yaw: 20,
  cameraView: [-0.3, 7, -0.3, -2, 1],
  clear: 8,
  note: 'Михайловский сад. Счёт в этом сезоне: листья — 40 000, дворник — 0.',
  build(stage) {
    const leafColors = ['#e8a01e', '#d8641a', '#c8321e', '#f2c832', '#b5781e'].map((color) => linearColor(color));
    const addLeaf = (mesh: PropShape, x: number, y: number, z: number, colorIndex: number, scale = 1) =>
      mesh.box(x, y, z, 0.13 * scale, 0.016, 0.1 * scale, leafColors[colorIndex % 5], 0.5, 0.5);
    const clusterCount = 16;
    const clusters: [Bone, number, number][] = [];
    for (let i = 0; i < clusterCount; i++) {
      const cluster = stage.bone();
      stage.mesh(
        {
          bone: cluster,
        },
        (clusterMesh) => {
          for (let i2 = 0; i2 < 11; i2++) {
            const angle = i2 * 2.4;
            const radius = 0.17 * Math.sqrt(i2);
            addLeaf(clusterMesh, Math.cos(angle) * radius * 1.3, 0.01 + 0.012 * (i2 % 4), Math.sin(angle) * radius, i + i2, 1.15);
          }
        },
      );
      clusters.push([cluster, -4 + (i % 8) * 1.05 + ((i * 7) % 5) * 0.08, 0.2 + (i >> 3) * 1.15 + ((i * 3) % 4) * 0.12]);
    }
    const makeHeap = (leafCount: number, radius: number, height: number) => (mesh: PropShape) => {
      for (let i = 0; i < leafCount; i++) {
        const angle = i * 2.4;
        const spread = Math.sqrt(i / leafCount);
        const reach = radius * spread;
        const y = height * (1 - spread * spread) * (0.9 + (0.1 * ((i * 7) % 5)) / 4);
        mesh.box(Math.cos(angle) * reach, y, Math.sin(angle) * reach, 0.24, 0.03, 0.19, leafColors[(i * 3 + (i >> 2)) % 5], 0.5, 0.5);
      }
      mesh.loft(
        [
          ellipseRing(0, 0, 0, radius * 0.95, radius * 0.95, 12),
          ellipseRing(height * 0.5, 0, 0, radius * 0.68, radius * 0.68, 12),
          ellipseRing(height * 0.85, 0, 0, radius * 0.3, radius * 0.3, 12),
          ellipseRing(height * 0.93, 0, 0, 0.01, 0.01, 12),
        ],
        linearColor('#b5601a'),
        1,
      );
    };
    const smallHeap = stage.bone();
    const bigHeap = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: smallHeap,
      },
      makeHeap(90, 0.85, 0.6),
    );
    stage.mesh(
      {
        bone: bigHeap,
      },
      makeHeap(190, 1.5, 1.35),
    );
    const lastLeaf = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: lastLeaf,
      },
      (leafMesh) => addLeaf(leafMesh, 0, 0, 0, 3, 1.8),
    );
    const gusts: Bone[] = [];
    for (let i = 0; i < 14; i++) {
      const gust = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: gust,
        },
        (gustMesh) => {
          for (let i2 = 0; i2 < 12; i2++) {
            addLeaf(gustMesh, ((i2 * 37) % 17) / 8.5 - 1, ((i2 * 53) % 23) / 9, ((i2 * 29) % 13) / 6.5 - 1, i + i2, 1.3);
          }
        },
      );
      gusts.push(gust);
    }
    const sweeper = stage.man({
      x: -4.6,
      z: 1,
      a: 90,
      top: '#4a5560',
      vest: '#ff6a13',
      stripe: '#e8e8e0',
      pants: '#2b3038',
      hat: 'cap',
      hatc: '#33415c',
      beard: 1,
      glove: '#7a6a4a',
      rightHandPose: 1,
    });
    const broom = stage.bone();
    stage.mesh(
      {
        bone: broom,
      },
      (broomMesh) => addBroom(broomMesh),
    );
    stage.mesh(
      {
        x: 4.3,
        z: -0.8,
        a: -20,
      },
      (cartMesh) => {
        cartMesh.box(0, 0.3, 0, 0.75, 0.5, 1.1, linearColor('#2f7a4a'));
        for (const side of [-1, 1]) {
          addTubePath(
            cartMesh,
            [
              [side * 0.38, 0.24, 0.25],
              [side * 0.46, 0.24, 0.25],
            ],
            0.24,
            linearColor('#17181a'),
            12,
          );
          cartMesh.box(side * 0.3, 0.62, -0.8, 0.04, 0.04, 0.7, linearColor('#8a9094', 0.1));
        }
      },
    );
    const cat = createCat(stage, HIDDEN_PLACE, '#33363c');
    const cleanBubble = createThoughtSign(stage, 'Чисто!', 1.6);
    const ellipsisBubble = createThoughtSign(stage, '…', 1);
    const quitBubble = createThoughtSign(stage, 'В кочегары пойду', 2.6);
    const heapX = 2.2;
    const heapZ = 0.7;
    const leanAim = createShaft([-0.33, 0.4, 0.24], [0, 1, 0]);
    const shoulderAim = createShaft([-0.2, 1.8, -0.38], [0, -0.62, 0.72]);
    const despairHandTarget = makeHandPose('R', [-0.34, 1.84, 0.14], [0.12, 1, 0.05], [0.85, 0, 0.5], [-0.8, -1, 0.3]);
    return {
      tick(time: number) {
        time = loopTime(time, 24);
        const elapsed = Math.max(0, time);
        const sweeperX = elapsed < 8 ? lerp(-4.6, 1, elapsed / 8) : elapsed < 21 ? 1 : lerp(1, -4.6, smoothStepPose(elapsed, 21, 23.6));
        const sweep = Math.sin(elapsed * 4.2);
        const isDespairing = elapsed > 13.6 && elapsed < 20.8;
        clusters.forEach(([cluster, homeX, homeZ], i) => {
          const fallAt = 13 + (i % 5) * 0.12;
          if (elapsed < 13) {
            const broomX = sweeperX + 0.9;
            const pushedX = elapsed < 8 && broomX > homeX ? Math.min(heapX, broomX + 0.1 + 0.25 * Math.sin(elapsed * 4.2 - 1)) : homeX;
            cluster.set(
              elapsed >= 8 || pushedX > heapX - 0.3
                ? HIDDEN_PLACE
                : {
                    x: pushedX,
                    y: 0.02 + (broomX > homeX ? 0.05 * Math.abs(sweep) : 0),
                    z: broomX > homeX ? lerp(homeZ, heapZ, clampUnit((broomX - homeX) / 3)) : homeZ,
                    a: pushedX * 60,
                  },
            );
          } else {
            const fall = clampUnit((elapsed - fallAt) / 1.3);
            cluster.set(
              fall <= 0
                ? HIDDEN_PLACE
                : {
                    x: homeX + 0.3 * Math.sin(elapsed * 3 + i) * (1 - fall),
                    y: lerp(5.5, 0.02, fall),
                    z: homeZ,
                    a: i * 40 + (1 - fall) * 200,
                    pitch: (1 - fall) * 40,
                  },
            );
          }
        });
        const heapGrow = elapsed < 13 ? clampUnit((sweeperX - heapX + 4.8) / 4) : 0;
        smallHeap.set(
          heapGrow > 0.02 && elapsed < 13.9
            ? {
                x: heapX,
                z: heapZ,
                scale: [heapGrow, heapGrow, heapGrow],
              }
            : HIDDEN_PLACE,
        );
        const bigGrow = smoothStepPose(elapsed, 13.3, 14.6) * (1 - smoothStepPose(elapsed, 20.6, 21.6));
        bigHeap.set(
          bigGrow > 0.01
            ? {
                x: 1.2,
                z: 0.85,
                scale: [0.6 + 0.4 * bigGrow, bigGrow, 0.6 + 0.4 * bigGrow],
              }
            : HIDDEN_PLACE,
        );
        gusts.forEach((gust, i) => {
          const t = (elapsed - 12.7 - (i % 7) * 0.17) / 1.2;
          gust.set(
            t > 0 && t < 1
              ? {
                  x: -3.6 + (i % 7) * 1.05,
                  y: lerp(6, -2.2, t),
                  z: -0.6 + (i % 3) * 0.9,
                  a: t * 160 + i * 50,
                }
              : HIDDEN_PLACE,
          );
        });
        const leafFall = clampUnit((elapsed - 9.6) / 2.4);
        const unusedHead = sweeper.head();
        const lookUp = rampUpDown(elapsed, 8.4, 8.9, 11.6, 12);
        if (elapsed < 8) {
          sweeper.at(sweeperX, 1, 90).pose(
            poseWithHands(
              {
                ...makeWalkPose(sweeperX / 1.1, 0.55),
                torso: [12, -10 * sweep, 0],
                head: [12, 0, 0],
              },
              ...slantedShaftHands(sweep),
            ),
          );
        } else if (elapsed < 21) {
          sweeper.at(sweeperX, 1, lerp(90, 14, smoothStepPose(elapsed, 8, 8.6))).pose(
            elapsed < 13
              ? blendPoses(
                  poseWithHands('relax', leanAim.gripRight(0.8), mirrorHandPose(handPoses.handOnHip)),
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [-34, 0, 0],
                    },
                    leanAim.gripRight(0.8),
                    mirrorHandPose(handPoses.handOnHip),
                  ),
                  smoothStepPose(elapsed, 12, 12.4),
                )
              : poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [elapsed > 15.4 ? 10 : -20, 16 * Math.sin(elapsed * 1.2), 0],
                  },
                  despairHandTarget,
                  mirrorHandPose(handPoses.shrugHand),
                ),
          );
        } else {
          sweeper.at(sweeperX, 1, -90).pose(
            poseWithHands(
              {
                ...makeWalkPose(sweeperX / 0.8, 0.8),
                head: [24, 0, 0],
                torso: [10, 0, 0],
              },
              shoulderAim.gripRight(0.8, {
                up: -1,
              }),
            ),
          );
        }
        if (elapsed < 8) {
          slantedShaft(sweep).set(broom, sweeper);
        } else if (elapsed < 13) {
          leanAim.set(broom, sweeper);
        } else if (elapsed < 21) {
          setBoneToHand(broom, sweeper, 'R', {
            y: -0.5,
          });
        } else {
          shoulderAim.set(broom, sweeper);
        }
        const head = sweeper.head();
        lastLeaf.set(
          elapsed > 9.6 && elapsed < 13
            ? {
                x: head.x + 0.7 * Math.sin(leafFall * 9) * (1 - leafFall),
                y: lerp(4.6, head.y + 0.13, leafFall),
                z: head.z + 0.1,
                roll: 30 * Math.cos(leafFall * 9) * (1 - leafFall),
                a: leafFall * 200,
                pitch: 0,
              }
            : HIDDEN_PLACE,
        );
        const catShow = smoothStepPose(elapsed, 16, 16.6) * (1 - smoothStepPose(elapsed, 20, 20.6));
        cat.set(
          catShow > 0.02
            ? {
                x: 2,
                y: lerp(0.1, 0.78, catShow),
                z: 1.35,
                scale: 1.15,
                a: 10,
              }
            : HIDDEN_PLACE,
          24 * Math.sin(elapsed * 1.8),
          20 * Math.sin(elapsed * 3),
          10,
        );
        cleanBubble.show(1.1, 2.15, 1, rampUpDown(elapsed, 8.8, 9.1, 11.2, 11.5));
        ellipsisBubble.show(1.1, 2.15, 1, rampUpDown(elapsed, 12.1, 12.3, 12.9, 13.1));
        quitBubble.show(1, 2.1, 1.1, rampUpDown(elapsed, 16.8, 17.1, 20, 20.4));
      },
    };
  },
};

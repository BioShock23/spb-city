import {
  EYE_BLACK,
  addAirBone,
  addPaintedBone,
  addSoftPuff,
  attachToHand,
  createBoneChain,
  createFoamRing,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  floatOnWaves,
  gripOnShaft,
  hashBySeed,
  lerpColor,
  lerpPoint,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Vector3 } from 'three';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { MeshSpec } from '../scene-engine/stage.ts';

export const mamontScene: Scene = {
  id: 'mamont',
  win: 0,
  title: 'Мамонт из Зоомузея моется в Неве',
  words: 'мамонт зоологический музей дима березовский университетская набережная хобот душ',
  x: -588,
  y: 180,
  yaw: 140,
  z: -2.2,
  see: 950,
  seeg: 460,
  near: 360,
  r: 180,
  size: 60,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(-546, 122, -588, 180, 8),
  note: 'Берёзовский мамонт стоит в Зоомузее с 1903 года. Пыль протирают, но это не то же самое, что душ',
  build(scene) {
    const once = createOnceTrigger();
    const furDark = [0.17, 0.085, 0.04];
    const furLight = [0.32, 0.17, 0.08];
    const tuskColor = linearColor('#efe3c4', 0.12);
    const MAMMOTH_SCALE = 1.55;
    const addHairStrand = (builder: PropShape, x: number, y: number, z: number, strandLength: number, thickness: number, seed: number) => {
      const strandColor = lerpColor(furDark, furLight, hashBySeed(seed, 7));
      addTubePath(
        builder,
        [
          [x, y, z],
          [x * 1.04, y - strandLength * 0.5, z * 1.02],
          [x * 1 + 0.15 * Math.sin(seed), y - strandLength, z],
        ],
        [thickness, thickness * 0.8, 0.03],
        [...strandColor, 0],
        4,
      );
    };
    const bodyBone = scene.bone();
    const headBone = scene.bone();
    scene.mesh(
      {
        bone: bodyBone,
        scale: MAMMOTH_SCALE,
      },
      (bodyBuilder) => {
        loftRings(
          bodyBuilder,
          [
            [-5.6, 5, 0.5, 0.7],
            [-5, 5.1, 1.7, 2],
            [-3.4, 5.4, 2.3, 2.7],
            [-1, 5.8, 2.55, 3],
            [1, 6.6, 2.6, 3.4],
            [2.6, 6.9, 2.2, 3],
            [3.8, 6.7, 1.6, 2.2],
            [4.4, 6.6, 1.2, 1.5],
          ].map(([bodyX, bodyY, bodyWidth, bodyHeight]) => ellipseRing([bodyX, bodyY, 0], [0, bodyHeight, 0], [0, 0, bodyWidth], 40)),
          (share: number, angle: number, point) => [
            ...lerpColor(
              furDark.map((channel) => channel * 0.6),
              furLight,
              0.1 + 0.45 * hashBySeed(Math.round(angle * 6.366), 3 + Math.floor(share * 7)),
            ),
            0,
          ],
        );
        for (let hairIndex = 0; hairIndex < 64; hairIndex++) {
          const hairX = -5 + (hairIndex % 32) * 0.29;
          const hairSide = hairIndex < 32 ? -1 : 1;
          const hairArc = 1 - Math.pow((hairX + 0.4) / 5.4, 2);
          addHairStrand(
            bodyBuilder,
            hairX,
            4.6 + 0.4 * hashBySeed(hairIndex) + 0.5 * hairArc,
            hairSide * (1.2 + 1.35 * Math.max(0.1, hairArc)),
            2.6 + 1.4 * hashBySeed(hairIndex, 2),
            0.34,
            hairIndex,
          );
        }
        for (let flankIndex = 0; flankIndex < 108; flankIndex++) {
          const flankX = -4.9 + (flankIndex % 27) * 0.3 + 0.12 * hashBySeed(flankIndex, 4);
          const flankRow = (flankIndex / 54) | 0;
          const flankSide = flankIndex % 54 < 27 ? -1 : 1;
          const flankArc = 1 - Math.pow((flankX + 0.6) / 5.6, 2);
          const flankWidth = Math.sqrt(Math.max(0.12, flankArc));
          addHairStrand(
            bodyBuilder,
            flankX,
            6.1 + flankRow * 1.35 + 0.9 * Math.max(0, flankX) * 0.32 + 0.3 * hashBySeed(flankIndex),
            flankSide * (2.62 - flankRow * 0.62) * flankWidth,
            1.9 + 0.7 * hashBySeed(flankIndex, 5),
            0.3,
            flankIndex + 120,
          );
        }
        for (let ridgeIndex = 0; ridgeIndex < 14; ridgeIndex++) {
          addHairStrand(
            bodyBuilder,
            -0.6 + ridgeIndex * 0.24,
            9.4 + 0.5 * Math.sin(ridgeIndex * 0.5),
            (hashBySeed(ridgeIndex) - 0.5) * 2,
            1.2,
            0.36,
            ridgeIndex + 80,
          );
        }
        for (const [legX, legZ] of [
          [-3.8, -1.5],
          [-3.6, 1.5],
          [2.2, -1.6],
          [2.4, 1.6],
        ]) {
          loftRings(
            bodyBuilder,
            [
              [5, 1.35],
              [3, 1.2],
              [1, 0.95],
              [-0.6, 0.95],
              [-2, 1.05],
            ].map(([legY, legRadius]) => ellipseRing([legX, legY, legZ], [legRadius, 0, 0], [0, 0, legRadius], 10)),
            () => [...furDark, 0],
          );
        }
        addTubePath(
          bodyBuilder,
          [
            [-5.4, 5.8, 0],
            [-6.4, 4.6, 0],
            [-6.6, 3, 0],
          ],
          [0.3, 0.2, 0.3],
          [...furDark, 0],
          6,
        );
      },
    );
    scene.mesh(
      {
        bone: headBone,
        scale: MAMMOTH_SCALE,
      },
      (headBuilder) => {
        loftRings(
          headBuilder,
          [
            [-1.4, 0, 1.2, 1.6],
            [-0.2, 0.5, 1.75, 2.3],
            [1.1, 0.4, 1.75, 2.4],
            [2.2, -0.2, 1.35, 1.7],
            [3, -0.8, 0.8, 0.95],
            [3.3, -1, 0.3, 0.4],
          ].map(([skullX, skullY, skullWidth, skullHeight]) =>
            ellipseRing([skullX, skullY, 0], [0, skullHeight, 0], [0, 0, skullWidth], 32),
          ),
          (share, angle: number, point) => [
            ...lerpColor(
              furDark.map((channel) => channel * 0.6),
              furLight,
              0.15 + 0.8 * hashBySeed(Math.round(angle * 5.093), 5),
            ),
            0,
          ],
        );
        addSphereShape(headBuilder, 0.5, 2.5, 0, 1.25, [...furLight, 0], 12, 0.8);
        for (let tuftIndex = 0; tuftIndex < 10; tuftIndex++) {
          addHairStrand(headBuilder, 0.2 + 0.3 * Math.cos(tuftIndex), 3.3, Math.sin(tuftIndex * 0.63) * 1.1, 1.5, 0.34, tuftIndex + 40);
        }
        for (const faceSide of [-1, 1]) {
          loftRings(
            headBuilder,
            [
              ellipseRing([-0.4, 0.9, faceSide * 1.6], [0.7, 0, 0], [0, 0.9, 0], 8),
              ellipseRing([-0.7, 0.5, faceSide * 2.5], [0.8, 0, 0], [0, 1, 0], 8),
              ellipseRing([-1, 0.1, faceSide * 2.9], [0.1, 0, 0], [0, 0.2, 0], 8),
            ],
            () => [...furLight, 0],
          );
          addSphereShape(headBuilder, 2, 0.6, faceSide * 1.25, 0.2, EYE_BLACK, 8);
          addSphereShape(headBuilder, 2.02, 0.95, faceSide * 1.2, 0.3, [...furLight, 0], 7, 0.4);
          addTubePath(
            headBuilder,
            [
              [2.4, -1.3, faceSide * 0.85],
              [3.2, -2.8, faceSide * 1.6],
              [4.6, -3.9, faceSide * 2.3],
              [6.3, -3.8, faceSide * 2.3],
              [7.3, -2.5, faceSide * 1.7],
              [7.4, -1, faceSide * 0.9],
            ],
            [0.42, 0.42, 0.38, 0.32, 0.22, 0.04],
            tuskColor,
            9,
          );
        }
        for (let chinIndex = 0; chinIndex < 8; chinIndex++) {
          addHairStrand(headBuilder, 1.8 - 0.3 * (chinIndex % 4), -1.2, (chinIndex < 4 ? -1 : 1) * 0.6, 1.8, 0.3, chinIndex + 60);
        }
      },
    );
    const TRUNK_BONES = 9;
    const TRUNK_SEGMENT = 1 * MAMMOTH_SCALE;
    const trunk = createBoneChain(scene, TRUNK_BONES, TRUNK_SEGMENT);
    scene.mesh(
      {
        skin: trunk.skin,
      },
      (trunkBuilder) =>
        loftRings(
          trunkBuilder,
          [...Array(20)].map((unusedRing, ringIndex) => {
            const share = ringIndex / 19;
            const radius = lerp(0.95, 0.36, Math.pow(share, 0.7)) * MAMMOTH_SCALE * (1 + 0.05 * (ringIndex % 2));
            return ellipseRing([0, share * TRUNK_BONES * TRUNK_SEGMENT, 0], [radius, 0, 0], [0, 0, radius], 12);
          }),
          (along: number, angle) => [...lerpColor(furDark, furLight, 0.3 + 0.2 * Math.sin(along * 40)), 0.02],
        ),
    );
    const waterDrops = [...Array(22)].map((unusedDrop, dropIndex) =>
      addAirBone(scene, (dropBuilder) => {
        addSoftPuff(dropBuilder, 0, 0, 0, 1.15, [0.75, 0.88, 0.94, 0.8], 8);
        addSoftPuff(dropBuilder, 0.7, 0.4, 0.3, 0.75, [0.8, 0.92, 0.96, 0.75], 7);
      }),
    );
    const foamRing = createFoamRing(scene, 14, 0.7);
    const foamCapBone = addPaintedBone(scene, (foamCapBuilder) => {
      for (let bubbleIndex = 0; bubbleIndex < 30; bubbleIndex++) {
        const bubbleAngle = bubbleIndex * 2.4;
        const bubbleRadius = 1.9 * Math.sqrt(bubbleIndex / 30);
        addSphereShape(
          foamCapBuilder,
          Math.cos(bubbleAngle) * bubbleRadius * 1.5,
          -0.12 * bubbleRadius * bubbleRadius + 0.4 * hashBySeed(bubbleIndex),
          Math.sin(bubbleAngle) * bubbleRadius,
          0.55 + 0.4 * hashBySeed(bubbleIndex, 2),
          [0.93, 0.95, 0.97, 0.12],
          8,
        );
      }
    });
    const toyDuckBone = addPaintedBone(scene, (duckBuilder) => {
      const duckColor = linearColor('#ffcf1c', 0.12);
      addSphereShape(duckBuilder, 0, 0.5, 0, 0.8, duckColor, 10, 0.8, 1, 1.3);
      addSphereShape(duckBuilder, 0, 1.4, 0.6, 0.5, duckColor, 10);
      addTubePath(
        duckBuilder,
        [
          [0, 1.35, 1],
          [0, 1.3, 1.5],
        ],
        [0.2, 0.08],
        linearColor('#e8701a', 0.1),
        6,
      );
      for (const eyeSide of [-1, 1]) {
        addSphereShape(duckBuilder, eyeSide * 0.25, 1.55, 1, 0.08, EYE_BLACK, 6);
      }
    });
    const boatBone = scene.bone();
    scene.mesh(
      {
        bone: boatBone,
      },
      (boatBuilder) => {
        boatBuilder.loft(
          [
            [-3.4, 0.8, 1],
            [-2.6, 1.2, 0.8],
            [0, 1.4, 0.75],
            [2.2, 1, 0.9],
            [3.6, 0.08, 1.3],
          ].map(([hullX, hullHalfWidth, deckHeight]) => [
            [hullX, -0.3, -hullHalfWidth * 0.5],
            [hullX, deckHeight, -hullHalfWidth],
            [hullX, deckHeight, hullHalfWidth],
            [hullX, -0.3, hullHalfWidth * 0.5],
          ]),
          linearColor('#c4392a', 0.1),
          1,
        );
        boatBuilder.box(-0.8, 0.4, 0, 0.5, 0.12, 2.2, linearColor('#e8e0c8'));
      },
    );
    const attendant = scene.man({
      top: '#33507a',
      isFemale: 1,
      skirt: 2,
      skirtc: '#2a2f3a',
      fat: 0.5,
      hair: '#d8d4cc',
      height: 2.7,
      solid: false,
    });
    const basinBone = addPaintedBone(scene, (basinBuilder) =>
      basinBuilder.cylinder(
        0,
        -0.05,
        0,
        [
          [0.7, 0],
          [0.7, 0.1],
        ],
        linearColor('#d9a52a', 0.15),
        16,
      ),
    );
    addSignPanel(
      scene,
      {
        man: attendant,
        hold: 'back',
        y: 0,
        z: -0.1,
        a: 180,
      } as MeshSpec,
      0.42,
      0.2,
      'ЗООМУЗЕЙ',
      {
        pixelsPerMeter: 200,
      },
    );
    const exhibitSign = createSpeechSign(
      scene,
      `\u042D\u041A\u0421\u041F\u041E\u041D\u0410\u0422!
\u0412\u0415\u0420\u041D\u0418\u0422\u0415\u0421\u042C!`,
      6,
      2.6,
    );
    const unwashedSign = createSpeechSign(
      scene,
      `\u041F\u042F\u0422\u042C \u041C\u0418\u041D\u0423\u0422.
\u0421\u0422\u041E \u041B\u0415\u0422 \u041D\u0415 \u041C\u042B\u041B\u0421\u042F`,
      7.4,
      2.6,
    );
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = clock % 32;
        const isRunning = time < 0 ? 0 : 1;
        const wading = smoothStepPose(cycle, 0.2, 5) * (1 - smoothStepPose(cycle, 27, 31.6));
        const mammothX = lerp(-34, -2, wading);
        const mammothY =
          lerp(-11.5, -3.2, Math.min(1, wading * 1.6)) +
          0.2 * Math.sin(clock * 1.1) +
          (cycle < 5 || cycle > 27 ? 0.35 * Math.abs(Math.sin(cycle * 3)) : 0);
        const turningBack = cycle > 28 ? 1 : 0;
        const shakeOff = rampUpDown(cycle, 18.6, 19, 21.6, 22.2);
        const bodyMatrix = poseMatrix({
          x: mammothX,
          y: mammothY,
          z: 0,
          pitch: 0,
          roll: 1.2 * Math.sin(clock * 1.1) + 0,
          a: turningBack ? 180 * smoothStepPose(cycle, 26.6, 28) : 0,
        }).multiply(
          poseMatrix({
            pitch: shakeOff * 9 * Math.sin(cycle * 23),
          }),
        );
        bodyBone.set(
          isRunning
            ? bodyMatrix
            : poseMatrix({
                x: -34,
                y: -12,
              }),
        );
        const shower = rampUpDown(cycle, 8.6, 9.6, 16.8, 17.8);
        const dip = rampUpDown(cycle, 5.6, 6.6, 8, 8.8);
        const headMatrix = bodyMatrix.clone().multiply(
          poseMatrix({
            x: 4.6 * MAMMOTH_SCALE,
            y: 7.4 * MAMMOTH_SCALE,
            roll: lerp(-4, 16, shower) - dip * 14 + 3 * Math.sin(clock * 0.9),
            pitch: shakeOff * -14 * Math.sin(cycle * 23 + 1),
          }),
        );
        headBone.set(headMatrix);
        const trunkRoot = new Vector3(3 * MAMMOTH_SCALE, -1 * MAMMOTH_SCALE, 0).applyMatrix4(headMatrix);
        const headForward = new Vector3(1.5, 0, 0).transformDirection(headMatrix);
        const facingSign = headForward.x > 0 ? 1 : -1;
        const spine = [];
        const trunkLength = TRUNK_BONES * TRUNK_SEGMENT;
        for (let jointIndex = 0; jointIndex <= TRUNK_BONES; jointIndex++) {
          const share = jointIndex / TRUNK_BONES;
          const along = share * trunkLength;
          const restPoint = [
            trunkRoot.x + facingSign * (1.6 * Math.sin(share * 1.9) + 0.7 * share * Math.sin(clock * 1.3)),
            trunkRoot.y - along * 0.9,
            trunkRoot.z + 0.9 * share * Math.sin(clock * 0.9),
          ];
          const dipPoint = [trunkRoot.x + facingSign * (4.5 * Math.sin(share * 1.6)), trunkRoot.y - along * 0.94, trunkRoot.z];
          const curlShare = share * 3.6;
          const showerPoint = [
            trunkRoot.x + facingSign * (5.4 * Math.sin(Math.min(curlShare, 2.2) * 0.9) - Math.max(0, share - 0.5) * 9),
            trunkRoot.y - 1.2 + trunkLength * 0.92 * (share - 0.03) * (0.55 + share * 0.45),
            trunkRoot.z + 0.4 * Math.sin(clock * 3) * share,
          ];
          let trunkPoint = lerpPoint(restPoint, dipPoint, dip);
          trunkPoint = lerpPoint(trunkPoint, showerPoint, shower);
          spine.push(trunkPoint);
        }
        trunk.set(spine, [0, 0, 1]);
        const trunkTip = spine[TRUNK_BONES];
        const spraying = rampUpDown(cycle, 9.7, 10, 16.4, 16.8);
        waterDrops.forEach((drop, dropIndex) => {
          const dropPhase = fract(clock * 0.85 + dropIndex / 22);
          const dropTime = dropPhase * 1.9;
          if (spraying < 0.05) {
            return drop.set(HIDDEN_PLACE);
          }
          const spreadAngle = hashBySeed(dropIndex, 2) * 2 * Math.PI;
          const spreadRadius = 2.6 * dropPhase * (0.3 + hashBySeed(dropIndex, 3));
          const dropX = trunkTip[0] - facingSign * (2 + 5.4 * dropTime) * 0.9 + Math.cos(spreadAngle) * spreadRadius;
          const dropY = trunkTip[1] + 7.4 * dropTime - 4.9 * dropTime * dropTime + Math.sin(spreadAngle) * spreadRadius * 0.4;
          drop.set(
            dropY < 0.2
              ? HIDDEN_PLACE
              : {
                  x: dropX,
                  y: dropY,
                  z: trunkTip[2] + Math.sin(spreadAngle) * spreadRadius,
                  scale: 0.45 + 1.5 * dropPhase,
                },
          );
          setBoneFade(scene, drop, (1 - dropPhase) * spraying * 1.2);
        });
        for (let washSplash = 0; washSplash < 5; washSplash++) {
          once(isRunning ? cycle : -1, 'f' + washSplash, 0.5 + washSplash * 1.05, () =>
            splashAt(scene, mammothX + 3, (washSplash % 2 ? 1 : -1) * 2.4, 3 + 0.4 * washSplash, 2, washSplash ? 0.55 : 0.9, 3),
          );
        }
        for (let shakeSplash = 0; shakeSplash < 5; shakeSplash++) {
          once(isRunning ? cycle : -1, 'g' + shakeSplash, 18.7 + shakeSplash * 0.55, () =>
            splashAt(scene, mammothX, 0, 4.5, 6, shakeSplash ? 0 : 1, 6),
          );
        }
        once(isRunning ? cycle : -1, 'v', 30.2, () => splashAt(scene, mammothX, 0, 6, 5, 1.2, 6));
        once(isRunning ? cycle : -1, 's', 9.8, () => playSceneSound(scene, 300, (trumpetSounds) => trumpetSounds.boom(80)));
        once(isRunning ? cycle : -1, 'k', 18.8, () => playSceneSound(scene, 300, (shakeSounds) => shakeSounds.bump(0.8)));
        foamRing.at(mammothX - 1, 0, Math.min(1, wading * 1.4), 0.12, 1.2);
        const foamAmount = smoothStepPose(cycle, 11, 13.4) * (1 - smoothStepPose(cycle, 19, 20.6));
        foamCapBone.set(
          foamAmount > 0.02
            ? bodyMatrix.clone().multiply(
                poseMatrix({
                  x: 0.6 * MAMMOTH_SCALE,
                  y: 9.7 * MAMMOTH_SCALE,
                  scale: 1.35 * foamAmount,
                }),
              )
            : HIDDEN_PLACE,
        );
        toyDuckBone.set(
          floatOnWaves(scene, mammothX + 13 + 1.3 * Math.sin(clock * 0.6), 8, 30 * Math.sin(clock * 0.4), 1.2, 1.8).multiply(
            poseMatrix({
              scale: 1.4,
            }),
          ),
        );
        const boatX = lerp(27, 19, smoothStepPose(cycle, 3, 8));
        const boatMatrix = floatOnWaves(scene, boatX, 11, 180, 3, 1.6);
        const seatPoint = new Vector3(-0.4, 0.45, 0).applyMatrix4(boatMatrix);
        boatBone.set(boatMatrix);
        attendant.at(seatPoint.x, seatPoint.z, 75, seatPoint.y).pose(
          composePose(
            'relax',
            gripOnShaft(
              0,
              [-0.42, 1.84, 0.2],
              [-0.15 + 0.2 * Math.sin(clock * 5) * (cycle < 14 ? 1 : 0), 1, 0.12],
              [1, 0, 0.15],
              [-1, -0.7, 0],
            ),
            cycle > 14 && cycle < 26 ? handPoses.toLeftHand(handPoses.handOnHip) : 0,
            {
              head: [-14, 0, 0],
            },
          ),
        );
        basinBone.set(
          attachToHand(basinBone, attendant).multiply(
            poseMatrix({
              y: 0.66,
              pitch: 90,
            }),
          ),
        );
        const attendantHead = attendant.head();
        exhibitSign.show(attendantHead.x, attendantHead.y + 0.8, attendantHead.z, rampUpDown(cycle, 3.4, 3.8, 8, 8.5));
        unwashedSign.show(headMatrix.elements[12], headMatrix.elements[13] + 8.4, 2, rampUpDown(cycle, 20.6, 21.2, 26, 26.6));
      },
    };
  },
};

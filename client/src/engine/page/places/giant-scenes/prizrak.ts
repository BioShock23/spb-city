import {
  addAirBone,
  addPaintedBone,
  addTaperedTube,
  attachToHand,
  createBoneChain,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  lerpColor,
  lerpPoint,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Vector3 } from 'three';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { BoneChain } from '../giant-scene-kit.ts';

export const prizrakScene: Scene = {
  id: 'prizrak',
  title: 'Призрак Михайловского замка',
  words: 'призрак михайловский инженерный замок свеча треуголка ночь охранник прописка',
  x: 1225,
  y: 140,
  yaw: 162,
  z: 0,
  see: 1000,
  near: 330,
  r: 150,
  size: 70,
  lastShadowCascade: 0,
  lit: 0.4,
  timeOfDay: 'night',
  when: (timeOfDay: string) => timeOfDay == 'night' || timeOfDay == 'winter' || timeOfDay == 'white' || timeOfDay == 'dusk',
  from: viewpointToward(1264, 4, 1225, 140, 17),
  note: 'Хозяин прожил в замке всего сорок дней. Замок прошёл приёмку, а прописку оформить не успели',
  build(scene) {
    const once = createOnceTrigger();
    const robeColor = [0.1, 0.3, 0.26];
    const ghostColor = [0.26, 0.46, 0.42];
    const cloakBone = scene.bone();
    const headBone = scene.bone();
    const ghostTint = (color: number[], alpha: number) => [...color, 1.005 + alpha * 0.98];
    scene.mesh(
      {
        bone: cloakBone,
        air: 1,
      },
      (cloakBuilder) => {
        loftRings(
          cloakBuilder,
          [
            [0, 11],
            [5, 10.6],
            [11, 9.4],
            [18, 7.8],
            [24, 6.8],
            [29, 6.4],
            [32, 5.6],
            [34, 3],
          ].map(([cloakY, cloakRadius], levelIndex) => {
            const ring = [];
            for (let i = 0; i < 36; i++) {
              const angle = (i / 36) * 2 * Math.PI;
              const fold = 1 + 0.09 * (1 - levelIndex / 7) * Math.sin(angle * 9);
              ring.push([Math.cos(angle) * cloakRadius * fold, cloakY, Math.sin(angle) * cloakRadius * 0.72 * fold]);
            }
            return ring;
          }),
          (share, angle: number, point: number[]) =>
            ghostTint(
              lerpColor(robeColor, ghostColor, 0.25 + 0.25 * Math.sin(angle * 9)),
              0.52 * clampUnit(point[1] / 15) * (0.75 + 0.25 * Math.sin(angle * 9)),
            ),
        );
        for (let buttonIndex = 0; buttonIndex < 6; buttonIndex++) {
          addSphereShape(cloakBuilder, 0, 14 + buttonIndex * 2.6, 5.9 - buttonIndex * 0.12, 0.36, ghostTint([1, 0.92, 0.55], 0.8), 7);
        }
        addTaperedTube(
          cloakBuilder,
          [
            [-4.6, 31, 3.2],
            [-1, 24, 5.6],
            [4.4, 16, 5.3],
          ],
          [0.75, 0.85, 0.75],
          () => ghostTint([0.35, 0.6, 1], 0.55),
          6,
        );
        for (let rayIndex = 0; rayIndex < 8; rayIndex++) {
          const rayAngle = (rayIndex / 8) * 2 * Math.PI;
          addTaperedTube(
            cloakBuilder,
            [
              [3.1, 25, 5.5],
              [3.1 + Math.cos(rayAngle) * 1.3, 25 + Math.sin(rayAngle) * 1.3, 5.6],
            ],
            [0.3, 0.05],
            () => ghostTint([1, 0.95, 0.6], 0.8),
            4,
          );
        }
        for (const shoulderSide of [-1, 1]) {
          addSphereShape(cloakBuilder, shoulderSide * 5.7, 31.2, 0, 1.9, ghostTint([1, 0.92, 0.55], 0.5), 8, 0.6);
        }
      },
    );
    scene.mesh(
      {
        bone: headBone,
        air: 1,
      },
      (headBuilder) => {
        addSphereShape(headBuilder, 0, 3, 0, 3, ghostTint(ghostColor, 0.6), 16, 1.15);
        addSphereShape(headBuilder, 0, 2.6, 3.1, 0.72, ghostTint(ghostColor, 0.75), 8);
        for (const faceSide of [-1, 1]) {
          addSphereShape(headBuilder, faceSide * 1.15, 3.7, 2.6, 0.62, ghostTint([0.02, 0.1, 0.12], 0.95), 8);
          addSphereShape(headBuilder, faceSide * 1.15, 3.75, 3.05, 0.24, ghostTint([1, 1, 0.8], 0.98), 6);
          for (let curlIndex = 0; curlIndex < 3; curlIndex++) {
            addTaperedTube(
              headBuilder,
              [
                [faceSide * 2.6, 3.6 - curlIndex * 1.15, -1.1],
                [faceSide * 3.9, 3.6 - curlIndex * 1.15, 0.7],
              ],
              [0.72, 0.72],
              () => ghostTint(ghostColor, 0.55),
              8,
            );
          }
          addTubePath(
            headBuilder,
            [
              [faceSide * 0.5, 4.9, 2.9],
              [faceSide * 1.8, 4.7 + 0.3, 2.5],
            ],
            0.18,
            ghostTint([0.1, 0.3, 0.3], 0.8),
            4,
          );
        }
        addTaperedTube(
          headBuilder,
          [
            [-0.8, 1.35, 2.8],
            [0.8, 1.35, 2.8],
          ],
          0.18,
          () => ghostTint([0.05, 0.2, 0.2], 0.85),
          5,
        );
        addTaperedTube(
          headBuilder,
          [
            [0, 2, -3],
            [0, -2.5, -4],
          ],
          [1.1, 0.4],
          () => ghostTint(ghostColor, 0.5),
          8,
        );
        const HAT_SEGMENTS = 30;
        const brimRing = [];
        const crownRing = [];
        const innerRing = [];
        for (let i = 0; i < HAT_SEGMENTS; i++) {
          const angle = (i / HAT_SEGMENTS) * 2 * Math.PI + Math.PI / 6;
          const cornerRadius = 5.4 * (1 - 0.2 * Math.cos(3 * angle + Math.PI));
          const cornerHeight = 5.5 + 1.9 * (0.5 + 0.5 * Math.cos(3 * angle + Math.PI) * -1);
          brimRing.push(
            headBuilder.addVertex([Math.cos(angle) * 3.1, 5.3, Math.sin(angle) * 3.1], [0, 1, 0], ghostTint([0.1, 0.35, 0.38], 0.85)),
          );
          crownRing.push(
            headBuilder.addVertex(
              [Math.cos(angle - 0) * cornerRadius * 0.8, cornerHeight + 1, Math.sin(angle) * cornerRadius * 0.8],
              [Math.cos(angle), 0, Math.sin(angle)],
              ghostTint([0.6, 1, 0.8], 0.9),
            ),
          );
          innerRing.push(
            headBuilder.addVertex([Math.cos(angle) * 2.6, 7.4, Math.sin(angle) * 2.6], [0, 1, 0], ghostTint([0.1, 0.3, 0.35], 0.8)),
          );
        }
        const hatTop = headBuilder.addVertex([0, 7.9, 0], [0, 1, 0], ghostTint([0.1, 0.3, 0.35], 0.8));
        for (let faceIndex = 0; faceIndex < HAT_SEGMENTS; faceIndex++) {
          const nextFace = (faceIndex + 1) % HAT_SEGMENTS;
          headBuilder.indices.push(
            brimRing[faceIndex],
            brimRing[nextFace],
            crownRing[nextFace],
            brimRing[faceIndex],
            crownRing[nextFace],
            crownRing[faceIndex],
            brimRing[faceIndex],
            innerRing[faceIndex],
            innerRing[nextFace],
            brimRing[faceIndex],
            innerRing[nextFace],
            brimRing[nextFace],
            innerRing[faceIndex],
            hatTop,
            innerRing[nextFace],
          );
        }
      },
    );
    const arms = [0, 1].map(() => {
      const armChain = createBoneChain(scene, 6, 2.5);
      scene.mesh(
        {
          skin: armChain.skin,
          air: 1,
        },
        (armBuilder) => {
          loftRings(
            armBuilder,
            [
              [0, 2.1],
              [4, 2],
              [8, 2.2],
              [12, 2.7],
            ].map(([sleeveY, sleeveRadius]) => ellipseRing([0, sleeveY, 0], [sleeveRadius, 0, 0], [0, 0, sleeveRadius], 12)),
            () => ghostTint(robeColor, 0.42),
          );
          loftRings(
            armBuilder,
            [
              [11.5, 0.9],
              [13, 1.2],
              [14.4, 1.1],
              [15.2, 0.3],
            ].map(([handY, handRadius]) => ellipseRing([0, handY, 0], [handRadius, 0, 0], [0, 0, handRadius], 9)),
            () => ghostTint(ghostColor, 0.7),
          );
        },
      );
      return armChain;
    });
    const candlestickBone = addPaintedBone(scene, (candlestickBuilder) => {
      candlestickBuilder.cylinder(
        0,
        -3.4,
        0,
        [
          [2.6, 0],
          [2.8, 0.3],
          [0.6, 0.5],
          [0.5, 1.6],
          [1, 1.9],
        ],
        linearColor('#d9a52a', 0.15),
        14,
      );
      candlestickBuilder.cylinder(
        0,
        -1.6,
        0,
        [
          [0.7, 0],
          [0.62, 3.6],
        ],
        [0.95, 0.92, 0.8, 0.7],
        10,
      );
    });
    const flameBone = addAirBone(scene, (flameBuilder) => {
      addTaperedTube(
        flameBuilder,
        [
          [0, 0, 0],
          [0, 0.8, 0],
          [0, 2, 0],
          [0, 3.4, 0],
        ],
        [0.35, 0.62, 0.4, 0.02],
        () => [1, 0.78, 0.3, 1.95],
        9,
      );
      for (const [haloRadius, haloAlpha] of [
        [2, 0.07],
        [2.9, 0.04],
        [3.9, 0.028],
        [5, 0.02],
        [6.2, 0.013],
      ]) {
        addSphereShape(flameBuilder, 0, 1.2, 0, haloRadius, [0.8, 0.5, 0.2, 1.005 + haloAlpha], 14);
      }
    });
    const smokePuffs = [0, 1, 2, 3].map(() =>
      addAirBone(scene, (smokeBuilder) => addSphereShape(smokeBuilder, 0, 0, 0, 1, [0.8, 0.85, 0.88, 0.4], 8)),
    );
    const guard = scene.man({
      x: 4,
      z: 94,
      a: 180,
      top: '#17233f',
      vest: '#d8e02a',
      stripe: '#eee',
      hat: 'cap',
      hatc: '#17233f',
      fat: 0.7,
      height: 1.85,
      yawSign: 1,
    });
    const torchBeam = addAirBone(scene, (beamBuilder) =>
      addTaperedTube(
        beamBuilder,
        [
          [0, 0, 0.1],
          [0, 0, 34],
        ],
        [0.09, 3.6],
        (share: number) => [1, 0.97, 0.8, 1.2 - 0.19 * share],
        12,
      ),
    );
    const torchBone = addPaintedBone(scene, (torchBuilder) =>
      torchBuilder.cylinder(
        0,
        -0.12,
        0,
        [
          [0.03, 0],
          [0.03, 0.18],
          [0.05, 0.26],
        ],
        linearColor('#17181a', 0.1),
        8,
      ),
    );
    const closedSign = createSpeechSign(
      scene,
      `\u0417\u0410\u041A\u0420\u042B\u0422\u041E
\u0414\u041E \u0414\u0415\u0421\u042F\u0422\u0418`,
      2.7,
      1,
    );
    const liveHereSign = createSpeechSign(scene, 'Я ТУТ ЖИВУ', 13, 4);
    const registrationSign = createSpeechSign(scene, 'ПРОПИСКА?', 2.5, 0.75);
    const tooLateSign = createSpeechSign(scene, 'НЕ УСПЕЛ...', 13, 4);
    return {
      tick(time: number) {
        const timeOfDay = scene.time();
        const isHaunting = time >= 0 && timeOfDay != 'day' && timeOfDay != 'frost';
        const clock = time < 0 ? 0 : time;
        const cycle = isHaunting ? time % 36 : -1;
        const emerge = smoothStepPose(cycle, 1, 6) * (1 - smoothStepPose(cycle, 26, 32));
        const reach = rampUpDown(cycle, 8.5, 10.5, 17, 19);
        const sadness = smoothStepPose(cycle, 21, 22.5);
        const ghostY = lerp(-16, 29, emerge) + 1.1 * Math.sin(clock * 0.7);
        const cloakMatrix = poseMatrix({
          x: 7 * Math.sin(clock * 0.21),
          y: ghostY,
          z: 36,
          pitch: reach * 13 + sadness * 5,
          a: 9 * Math.sin(clock * 0.3),
        });
        const visibility = isHaunting ? Math.min(1, emerge * 1.6) * (timeOfDay == 'white' ? 0.8 : 1) : 0;
        const ghostBones = [cloakBone, headBone, flameBone, ...arms.flatMap((arm) => arm.bones)];
        if (visibility < 0.03) {
          for (const bone of ghostBones) {
            bone.set(HIDDEN_PLACE);
          }
          candlestickBone.set(HIDDEN_PLACE);
        } else {
          cloakBone.set(cloakMatrix);
          setBoneFade(scene, cloakBone, visibility);
          const headMatrix = cloakMatrix.clone().multiply(
            poseMatrix({
              y: 34,
              pitch: reach * 16 + sadness * 24,
              a: cycle > 6 && cycle < 9 ? 26 * Math.sin((cycle - 6) * 2) : 0,
              roll: sadness * 8,
            }),
          );
          headBone.set(headMatrix);
          setBoneFade(scene, headBone, visibility);
          const onGhost = (localX: number, localY: number, localZ: number) => {
            const ghostPoint = new Vector3(localX, localY, localZ).applyMatrix4(cloakMatrix);
            return [ghostPoint.x, ghostPoint.y, ghostPoint.z];
          };
          const bendArm = (armChain: BoneChain, startPoint: number[], endPoint: number[], elbowPoint: number[]) => {
            const spine = [];
            for (let jointIndex = 0; jointIndex <= 6; jointIndex++) {
              const share = jointIndex / 6;
              const unusedRest = 1 - share;
              spine.push(lerpPoint(lerpPoint(startPoint, elbowPoint, share), lerpPoint(elbowPoint, endPoint, share), share));
            }
            armChain.set(spine);
            for (const bone of armChain.bones) {
              setBoneFade(scene, bone, visibility);
            }
          };
          const candleHand = onGhost(12, 24 + 4 * reach, 9 + 4 * reach);
          bendArm(arms[0], onGhost(6, 30, 1), [candleHand[0], candleHand[1] - 2, candleHand[2]], onGhost(13, 21, 4));
          bendArm(
            arms[1],
            onGhost(-6, 30, 1),
            lerpPoint(onGhost(-9, 17, 5), onGhost(-3, 28, 8), rampUpDown(cycle, 12.5, 13.2, 16, 16.8)),
            onGhost(-13, 22, 3),
          );
          candlestickBone.set({
            x: candleHand[0],
            y: candleHand[1],
            z: candleHand[2],
            roll: 3 * Math.sin(clock),
          });
          const candleOut = cycle > 23.4;
          flameBone.set(
            candleOut
              ? HIDDEN_PLACE
              : {
                  x: candleHand[0],
                  y: candleHand[1] + 2,
                  z: candleHand[2],
                  scale: [1, 1 + 0.14 * Math.sin(clock * 17) + 0.08 * Math.sin(clock * 29), 1],
                  roll: 6 * Math.sin(clock * 5),
                },
          );
          if (!candleOut) {
            setBoneFade(scene, flameBone, visibility);
          }
          smokePuffs.forEach((smokePuff, smokeIndex) => {
            const smokeAge = cycle - 23.4 - smokeIndex * 0.25;
            if (smokeAge < 0 || smokeAge > 3) {
              return smokePuff.set(HIDDEN_PLACE);
            }
            smokePuff.set({
              x: candleHand[0] + Math.sin(smokeAge * 2 + smokeIndex),
              y: candleHand[1] + 2.4 + smokeAge * 4,
              z: candleHand[2],
              scale: 0.7 + smokeAge * 1.1,
            });
            setBoneFade(scene, smokePuff, 1 - smokeAge / 3);
          });
          liveHereSign.show(
            headMatrix.elements[12],
            headMatrix.elements[13] + 10,
            headMatrix.elements[14],
            rampUpDown(cycle, 12.8, 13.2, 16.6, 17),
          );
          tooLateSign.show(
            headMatrix.elements[12],
            headMatrix.elements[13] + 10,
            headMatrix.elements[14],
            rampUpDown(cycle, 21.6, 22, 25.6, 26),
          );
        }
        if (visibility < 0.03) {
          liveHereSign.show(0, 0, 0, 0);
          tooLateSign.show(0, 0, 0, 0);
          for (const smokePuff of smokePuffs) {
            smokePuff.set(HIDDEN_PLACE);
          }
        }
        once(cycle, 'a', 1.4, () => playSceneSound(scene, 240, (appearSounds) => appearSounds.boom(60)));
        once(cycle, 'c', 18.4, () => playSceneSound(scene, 160, (chimeSounds) => chimeSounds.sub1('chime')));
        const alert = smoothStepPose(cycle, 5, 6.4) * (1 - smoothStepPose(cycle, 27, 29));
        guard.pose(
          composePose(
            'relax',
            gripOnShaft(
              0,
              [-0.22, lerp(1.12, 1.5, alert), lerp(0.34, 0.36, alert)],
              [
                alert > 0.5 ? 0 : 0.24 * Math.sin(clock * 0.8),
                lerp(-0.24, 0.62, alert) + 0.02 * Math.sin(clock * 2),
                lerp(0.95, 0.8, alert),
              ],
              [1, 0, 0],
              [-0.8, -1, -0.2],
            ),
            cycle > 17.8 && cycle < 21 ? handPoses.toLeftHand(handPoses.giveHand) : 0,
            {
              head: [-26 * alert, 0, 0],
            },
          ),
        );
        const torchMatrix = attachToHand(torchBone, guard);
        const torchOn = timeOfDay != 'day' && timeOfDay != 'frost';
        torchBeam.set(
          torchOn
            ? torchMatrix.clone().multiply(
                poseMatrix({
                  pitch: -90,
                }),
              )
            : HIDDEN_PLACE,
        );
        setBoneFade(scene, torchBeam, 0.45);
        const guardHead = guard.head();
        closedSign.show(guardHead.x, guardHead.y + 0.4, guardHead.z, rampUpDown(cycle, 8.4, 8.8, 12, 12.4));
        registrationSign.show(guardHead.x, guardHead.y + 0.4, guardHead.z, rampUpDown(cycle, 18, 18.4, 21.2, 21.6));
      },
    };
  },
};

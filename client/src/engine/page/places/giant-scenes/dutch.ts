import {
  addAirBone,
  addSoftPuff,
  addSplashRings,
  addTaperedTube,
  createBigSplash,
  createFoamRing,
  createOnceTrigger,
  createSpeechSign,
  hashBySeed,
  lerpColor,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { Vector3 } from 'three';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const dutchScene: Scene = {
  id: 'dutch',
  title: 'Летучий голландец у Троицкого моста',
  words: 'летучий голландец корабль призрак троицкий мост развод ночь мачты',
  x: 643,
  y: 1102,
  yaw: 67,
  z: -2.2,
  see: 1000,
  near: 480,
  r: 220,
  size: 120,
  lastShadowCascade: 0,
  refl: 1,
  win: 0,
  lit: 0,
  timeOfDay: 'night',
  when: (timeOfDay: string) => timeOfDay == 'night' || timeOfDay == 'white' || timeOfDay == 'dusk',
  from: viewpointToward(663.3, 1016.7, 643, 1099, 6),
  note: 'Капитан проклят вечно плавать по морям. График разводки мостов его тоже не спасает',
  build(scene) {
    const once = createOnceTrigger();
    const hullColor = linearColor('#2c3a34').slice(0, 3);
    const mossColor = [0.12, 0.5, 0.36];
    const ghostGlow = [0.45, 1, 0.78];
    const hullBone = scene.bone();
    const hullProfile = [
      [-19, 3.6, 7.4],
      [-17, 4.3, 6.6],
      [-12, 4.6, 5.2],
      [-6, 4.7, 4.1],
      [2, 4.6, 3.9],
      [9, 3.9, 4.2],
      [14, 2.5, 4.9],
      [17.6, 0.7, 5.9],
      [18.6, 0.12, 6.2],
    ];
    scene.mesh(
      {
        bone: hullBone,
      },
      (hullBuilder) => {
        const hullRings = hullProfile.map(([sectionZ, halfWidth, deckHeight]) => [
          [0, -1.6, sectionZ],
          [-halfWidth * 0.62, -1, sectionZ],
          [-halfWidth * 0.96, 0.9, sectionZ],
          [-halfWidth * 0.93, deckHeight * 0.62, sectionZ],
          [-halfWidth, deckHeight, sectionZ],
          [-halfWidth * 0.9, deckHeight + 0.06, sectionZ],
          [-halfWidth * 0.86, deckHeight - 0.5, sectionZ],
          [halfWidth * 0.86, deckHeight - 0.5, sectionZ],
          [halfWidth * 0.9, deckHeight + 0.06, sectionZ],
          [halfWidth, deckHeight, sectionZ],
          [halfWidth * 0.93, deckHeight * 0.62, sectionZ],
          [halfWidth * 0.96, 0.9, sectionZ],
          [halfWidth * 0.62, -1, sectionZ],
        ]);
        loftRings(hullBuilder, hullRings, (share, angle, point: number[]) => [
          ...lerpColor(hullColor, mossColor, clampUnit(1.1 - point[1] * 0.42) * 0.75 + 0.18 * hashBySeed(point[2] * 3 + point[1], 2)),
          point[1] < 1.6 ? 0.62 : 0,
        ]);
        for (const [plankHeight, plankShade] of [
          [0.55, 0.8],
          [0.78, 0.55],
        ]) {
          for (let sectionIndex = 0; sectionIndex < hullProfile.length - 1; sectionIndex++) {
            const [section, nextSection] = [hullProfile[sectionIndex], hullProfile[sectionIndex + 1]];
            for (const side of [-1, 1]) {
              addTubePath(
                hullBuilder,
                [
                  [side * section[1] * 1, section[2] * plankHeight + 0.3, section[0]],
                  [side * nextSection[1] * 1, nextSection[2] * plankHeight + 0.3, nextSection[0]],
                ],
                0.13,
                [0.3 * plankShade, 0.24 * plankShade, 0.12 * plankShade, 0],
                4,
              );
            }
          }
        }
        for (let portIndex = 0; portIndex < 6; portIndex++) {
          for (const portSide of [-1, 1]) {
            const portZ = -10 + portIndex * 3.8;
            hullBuilder.box(portSide * 4.62, 1.7, portZ, 0.14, 1, 1.1, [...ghostGlow, 0.7]);
            addTaperedTube(
              hullBuilder,
              [
                [portSide * 4.4, 2.15, portZ],
                [portSide * 6, 2.2, portZ],
              ],
              [0.26, 0.3],
              () => [0.05, 0.06, 0.06, 0.1],
              7,
            );
          }
        }
        for (let windowIndex = 0; windowIndex < 4; windowIndex++) {
          hullBuilder.box(-2.5 + windowIndex * 1.66, 4.6, -19.05, 1.1, 1.4, 0.12, [1, 0.8, 0.35, 0.95]);
          hullBuilder.box(-2.5 + windowIndex * 1.66, 2.2, -18.6, 1, 1.1, 0.3, [...ghostGlow, 0.95]);
        }
        for (const lanternX of [-3, 0, 3]) {
          hullBuilder.cylinder(
            lanternX,
            7.4,
            -18.8,
            [
              [0.07, 0],
              [0.07, 1],
            ],
            linearColor('#1a1f1c'),
            5,
          );
          addSphereShape(hullBuilder, lanternX, 8.7, -18.8, 0.42, [...ghostGlow, 0.95], 8, 1.3);
        }
        hullBuilder.box(0, 5, -15.5, 8.6, 0.15, 6.6, [...hullColor, 0]);
        addTaperedTube(
          hullBuilder,
          [
            [0, 5.6, 17],
            [0, 7.4, 24],
          ],
          [0.34, 0.12],
          () => [...hullColor, 0],
          7,
        );
      },
    );
    const masts = [
      [-11, 17, 5],
      [-1, 22, 6.4],
      [9, 18.5, 5.4],
    ].map(([mastZ, mastHeight, yardWidth], mastIndex) => {
      const mastBone = scene.bone();
      scene.mesh(
        {
          bone: mastBone,
        },
        (mastBuilder) => {
          mastBuilder.cylinder(
            0,
            0,
            0,
            [
              [0.36, 0],
              [0.3, mastHeight * 0.6],
              [0.12, mastHeight],
            ],
            [...hullColor, 0],
            8,
          );
          for (const yardLevel of [0.28, 0.56, 0.82]) {
            addTubePath(
              mastBuilder,
              [
                [-yardWidth * (1.12 - yardLevel * 0.5), mastHeight * yardLevel, 0.25],
                [yardWidth * (1.12 - yardLevel * 0.5), mastHeight * yardLevel, 0.25],
              ],
              0.14,
              [...hullColor, 0],
              5,
            );
          }
          if (mastIndex == 1) {
            mastBuilder.box(0, mastHeight * 0.9, 0, 1.6, 0.8, 1.6, [...hullColor, 0]);
            mastBuilder.box(1.7, mastHeight + 0.1, 0, 3.2, 1.5, 0.05, [0.03, 0.035, 0.03, 0]);
            addSphereShape(mastBuilder, 1.6, mastHeight + 0.95, 0.05, 0.36, [...ghostGlow, 0.95], 8);
            for (const boneSide of [-1, 1]) {
              mastBuilder.box(1.6, mastHeight + 0.35, 0.05, 1.1, 0.13, 0.06, [...ghostGlow, 0.95]);
            }
          }
        },
      );
      scene.mesh(
        {
          bone: mastBone,
          air: 1,
        },
        (sailBuilder) => {
          for (const [sailBottom, sailTop] of [
            [0.3, 0.55],
            [0.58, 0.81],
          ]) {
            const sailVertices = [];
            for (let row = 0; row <= 6; row++) {
              for (let column = 0; column <= 12; column++) {
                const across = (column / 12) * 2 - 1;
                const upShare = row / 6;
                const sailHalfWidth = lerp(yardWidth * (1.08 - sailBottom * 0.5), yardWidth * (1.08 - sailTop * 0.5), upShare);
                const raggedEdge = upShare < 0.01 ? mastHeight * 0.05 * (hashBySeed(column, mastIndex + sailBottom) - 0.3) * 2 : 0;
                sailVertices.push(
                  sailBuilder.addVertex(
                    [
                      across * sailHalfWidth,
                      mastHeight * lerp(sailBottom, sailTop, upShare) + raggedEdge,
                      0.3 + 1.9 * Math.sin(Math.PI * Math.min(1, upShare + 0.12)) * (1 - across * across * 0.6),
                    ],
                    [0, 0.2, 1],
                    [
                      ...lerpColor([0.12, 0.42, 0.26], [0.2, 0.4, 0.34], upShare),
                      hashBySeed(column * 3 + row * 17, mastIndex + 7) > 0.9 && row < 6
                        ? 1.02
                        : 1.42 + 0.14 * hashBySeed(column + row, mastIndex),
                    ],
                  ),
                );
              }
            }
            for (let quadRow = 0; quadRow < 6; quadRow++) {
              for (let quadColumn = 0; quadColumn < 12; quadColumn++) {
                const vertexIndex = quadRow * 13 + quadColumn;
                sailBuilder.indices.push(
                  sailVertices[vertexIndex],
                  sailVertices[vertexIndex + 1],
                  sailVertices[vertexIndex + 12 + 2],
                  sailVertices[vertexIndex],
                  sailVertices[vertexIndex + 12 + 2],
                  sailVertices[vertexIndex + 12 + 1],
                );
              }
            }
          }
        },
      );
      return {
        b: mastBone,
        z: mastZ,
        height: mastHeight,
      };
    });
    const mistPuffs = [...Array(9)].map((unusedPuff, puffIndex) =>
      addAirBone(scene, (puffBuilder) => {
        addSoftPuff(puffBuilder, 0, 0, 0, 1.2, [0.16, 0.36, 0.28, 1.1], 14, 0.4);
        addSoftPuff(puffBuilder, 0.5, 0.1, 0.3, 0.95, [0.16, 0.36, 0.28, 1.09], 12, 0.4);
      }),
    );
    const mistDisc = addAirBone(scene, (discBuilder) =>
      addSplashRings(
        discBuilder,
        [
          [0, 0],
          [0.5, 0],
          [1, 0],
        ].map(([discRadius]) => [discRadius, 0]),
        8,
      ),
    );
    const foamRing = createFoamRing(scene, 5, 0.25);
    const captain = scene.man({
      top: '#1c2b28',
      coat: 2,
      pants: '#101816',
      skin: '#bfe8d4',
      hair: '#d8efe4',
      beard: 1,
      hat: 'top',
      hatc: '#0e1513',
      height: 2.7,
      solid: false,
    });
    const sailors = [
      [-2.4, -6],
      [2.2, -3.4],
      [-1.8, 3],
      [2.4, 6],
    ].map(([sailorX, sailorZ], sailorIndex) => ({
      x: sailorX,
      z: sailorZ,
      man: scene.man({
        top: ['#3a5a50', '#51443a', '#2f4a56', '#4a5a3a'][sailorIndex],
        pants: '#1c2422',
        skin: '#c8ecd8',
        hair: '#9fc8b4',
        lite: 1,
        height: 2.4,
        solid: false,
      }),
    }));
    const notRaisedSign = createSpeechSign(
      scene,
      `\u041E\u041F\u042F\u0422\u042C
\u041D\u0415 \u0420\u0410\u0417\u0412\u0415\u041B\u0418`,
      12,
      5.5,
    );
    const duckSign = createSpeechSign(scene, 'ПРИГНИСЬ!', 13, 4.6);
    const wasAllowedSign = createSpeechSign(
      scene,
      `\u0410 \u0422\u0410\u041A \u041C\u041E\u0416\u041D\u041E
\u0411\u042B\u041B\u041E?!`,
      14,
      5.8,
    );
    const bigSplash = createBigSplash(scene, 14, 26, 120);
    const shipBones = [hullBone, ...masts.map((mast) => mast.b), ...mistPuffs, mistDisc];
    const courseKeys = [
      [0, -72],
      [7, -40],
      [10.4, -37],
      [12, -33],
      [21, 38],
      [31.5, 86],
    ];
    return {
      tick(time: number) {
        const timeOfDay = scene.time();
        if (!(time >= 0 && timeOfDay != 'day' && timeOfDay != 'frost')) {
          for (const bone of shipBones) {
            bone.set(HIDDEN_PLACE);
          }
          foamRing.at(0, 0, 0);
          captain.at(0, 0, 0, -60);
          for (const sailor of sailors) {
            sailor.man.at(0, 0, 0, -60).pose(namedPoses.relax);
          }
          captain.pose(namedPoses.relax);
          for (const sign of [notRaisedSign, duckSign, wasAllowedSign]) {
            sign.show(0, 0, 0, 0);
          }
          return;
        }
        const cycle = time % 35;
        const sailorPoses = [
          composePose('relax', handPoses.shadeEyes, handPoses.toLeftHand(handPoses.handOnHip)),
          namedPoses.crossed,
          composePose('relax', {
            ...handPoses.waveHand,
            handPoint: [-0.36 + 0.07 * Math.sin(time * 5), 1.7, 0.2],
          }),
          composePose('relax', handPoses.handOnHip, handPoses.toLeftHand(handPoses.shadeEyes)),
        ];
        let keyIndex = 0;
        for (; keyIndex < courseKeys.length - 2 && cycle > courseKeys[keyIndex + 1][0];) {
          keyIndex++;
        }
        const leapHeight =
          cycle < 29
            ? 21 * smoothStepPose(cycle, 22.6, 25.6) + 0.8 * Math.sin(cycle * 2) * smoothStepPose(cycle, 24, 26)
            : 21 - 4.9 * (cycle - 29) ** 2 * 1.6;
        const shipZ =
          cycle > 31.5
            ? 86
            : lerp(
                courseKeys[keyIndex][1],
                courseKeys[keyIndex + 1][1],
                keyIndex == 0
                  ? 1 - Math.pow(1 - (cycle - courseKeys[keyIndex][0]) / 7, 1.6)
                  : clampUnit((cycle - courseKeys[keyIndex][0]) / (courseKeys[keyIndex + 1][0] - courseKeys[keyIndex][0])),
              );
        const surfaced = smoothStepPose(cycle, 0, 2.4) * (cycle > 30.4 ? 0 : 1);
        const shipY = cycle > 29 ? Math.max(-34, leapHeight) : leapHeight - 9 * (1 - surfaced) + 0.25 * Math.sin(time * 0.9);
        const shipRoll = 1.8 * Math.sin(time * 0.7);
        const shipMatrix = poseMatrix({
          x: 0,
          y: shipY,
          z: shipZ,
          roll: shipRoll,
          pitch:
            0.8 * Math.sin(time * 0.55) -
            smoothStepPose(cycle, 22.6, 24) * (1 - smoothStepPose(cycle, 24.6, 26)) * 9 +
            smoothStepPose(cycle, 29, 30.4) * 16,
        });
        hullBone.set(shipMatrix);
        bigSplash.at(0, shipZ, cycle - 30.35);
        once(cycle, 'd', 30.4, () => {
          splashAt(scene, 0, shipZ, 10, 9, 2.4, 7);
          playSceneSound(scene, 420, (sounds) => {
            sounds.bump(1);
            sounds.boom(60);
          });
        });
        masts.forEach(({ b: mastBone, z: mastZ, height: mastHeight }, mastIndex) => {
          const foldTime = cycle - 10.6 - mastIndex * 0.28;
          const riseTime = cycle - 22 - mastIndex * 0.3;
          let foldShare = foldTime < 0 ? 0 : Math.min(1, foldTime * foldTime * 1.5);
          if (foldShare >= 1) {
            const bounceTime = foldTime - 0.816;
            foldShare = 1 - 0.13 * Math.abs(Math.sin(bounceTime * 6)) * Math.exp(-bounceTime * 3);
          }
          if (riseTime > 0) {
            foldShare = Math.exp(-riseTime * 2.6) * Math.cos(riseTime * 7);
          }
          mastBone.set(
            shipMatrix.clone().multiply(
              poseMatrix({
                y: 4.2 + (1 - foldShare) * 0 + foldShare * 0.9,
                z: mastZ,
                pitch: -(foldShare * (mastIndex == 0 ? 84 : 86.5)),
                scale: [1, 1, lerp(1, 0.32, clampUnit(foldShare))],
              }),
            ),
          );
        });
        once(cycle, 'm', 11.4, () =>
          playSceneSound(scene, 420, (foldSounds) => {
            foldSounds.bump(1);
            foldSounds.boom(80);
          }),
        );
        once(cycle, 'a', 1, () => playSceneSound(scene, 420, (riseSounds) => riseSounds.boom(40)));
        mistPuffs.forEach((mistPuff, mistIndex) => {
          const mistAngle = (mistIndex / 9) * 2 * Math.PI;
          const mistPhase = fract(time * 0.09 + mistIndex * 0.37);
          mistPuff.set({
            x: Math.cos(mistAngle) * (5 + 4 * mistPhase),
            y: Math.max(0, leapHeight) + 1 + 1.6 * mistPhase,
            z: shipZ + Math.sin(mistAngle) * (15 + 7 * mistPhase) - 6 * mistPhase,
            scale: 3.4 + 4 * mistPhase,
          });
          setBoneFade(scene, mistPuff, Math.sin(Math.PI * mistPhase) * surfaced);
        });
        mistDisc.set(HIDDEN_PLACE);
        foamRing.at(0, shipZ - 15, (cycle < 7 || cycle > 12 ? surfaced * 0.8 : 0.25) * (cycle > 22.8 ? 0 : 1), 0.14, 1.2);
        const onShip = (localX: number, localY: number, localZ: number) => new Vector3(localX, localY, localZ).applyMatrix4(shipMatrix);
        const captainPoint = onShip(1.2, 5.1, -13.6);
        const captainDuck = rampUpDown(cycle, 11.8, 12.6, 20.6, 21.6);
        captain.at(captainPoint.x, captainPoint.z, 0, captainPoint.y - 0).pose(
          captainDuck > 0.5
            ? composePose('squat', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead), {
                head: [10, 0, 0],
              })
            : blendPoses(
                composePose('up', handPoses.handAtMouth, handPoses.toLeftHand(handPoses.handAtMouth)),
                composePose('relax', {
                  ...handPoses.waveHand,
                  handPoint: [-0.36 + 0.07 * Math.sin(time * 5), 1.7, 0.2],
                }),
                cycle < 7.2 || cycle > 22 ? 1 : 0,
              ),
        );
        sailors.forEach(({ man: sailor, x: sailorX, z: sailorZ }, sailorIndex) => {
          const sailorPoint = onShip(sailorX, 3.7, sailorZ);
          sailor
            .at(sailorPoint.x, sailorPoint.z, sailorIndex * 60, sailorPoint.y)
            .pose(
              cycle > 11 && cycle < 21.4
                ? composePose('squat', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead))
                : sailorPoses[sailorIndex],
            );
        });
        const signAnchor = onShip(0, 9.4, -13);
        notRaisedSign.show(0, signAnchor.y + 16, shipZ - 14, rampUpDown(cycle, 7, 7.4, 9.6, 10));
        duckSign.show(0, signAnchor.y + 1, shipZ - 6, rampUpDown(cycle, 10.1, 10.4, 12.4, 12.8));
        wasAllowedSign.show(0, signAnchor.y + 16, shipZ - 10, rampUpDown(cycle, 25.4, 25.8, 29, 29.3));
      },
    };
  },
};

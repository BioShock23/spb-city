// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { IRON_BLACK, addOpenUmbrella, addPropSet, addSceneProp, cityScenesState, hashNoise } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const mishkaScene: Scene = {
  id: 'mishka',
  title: 'Белому медведю жарко',
  words: ['зоопарк', 'белый медведь', 'погода', 'жара', 'петроградка', 'дождь'],
  x: -430.5,
  y: 1581,
  yaw: 180,
  cameraView: [0, 16.6, 0, -1, 1],
  clear: 9,
  see: 200,
  size: 36,
  note: 'Ленинградский зоопарк. Из всех жителей города погодой доволен один, и тот переехал с севера.',
  build(scene) {
    const fur = linearColor('#f4efe2');
    const furShade = linearColor('#e0d8c4');
    const bodyBone = scene.bone();
    const headBone = scene.bone();
    const armBones = [scene.bone(), scene.bone()];
    const legBones = [scene.bone(), scene.bone()];
    scene.mesh(
      {
        bone: bodyBone,
      },
      (painter) => {
        painter.loft(
          [
            ellipseRing(0, 0, 0.02, 0.42, 0.4, 14),
            ellipseRing(0.2, 0, 0.04, 0.62, 0.55, 14),
            ellipseRing(0.6, 0, 0.05, 0.66, 0.6, 14),
            ellipseRing(1.05, 0, 0, 0.52, 0.46, 14),
            ellipseRing(1.4, 0, -0.02, 0.4, 0.34, 14),
            ellipseRing(1.6, 0, 0, 0.24, 0.24, 14),
          ],
          fur,
          1,
        );
        addSphereShape(painter, 0, 0.55, 0.42, 0.36, furShade, 10, 1.1, 1, 0.5);
      },
    );
    scene.mesh(
      {
        bone: headBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.18, 0.02, 0.31, fur, 14, 0.9, 1, 1.05);
        addTubePath(
          painter,
          [
            [0, 0.13, 0.2],
            [0, 0.08, 0.46],
            [0, 0.07, 0.56],
          ],
          [0.2, 0.14, 0.09],
          fur,
          10,
        );
        addSphereShape(painter, 0, 0.12, 0.6, 0.065, IRON_BLACK, 8);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.21, 0.42, -0.02, 0.095, fur, 8);
          addSphereShape(painter, side * 0.21, 0.42, 0.045, 0.055, linearColor('#c8a89a'), 7);
          addSphereShape(painter, side * 0.115, 0.26, 0.29, 0.035, IRON_BLACK, 6);
        }
      },
    );
    armBones.forEach((bone, i) =>
      scene.mesh(
        {
          bone,
        },
        (painter) => {
          addTubePath(
            painter,
            [
              [0, 0.05, 0],
              [0, -0.35, 0.03],
              [0, -0.72, 0.06],
              [0, -0.86, 0.1],
            ],
            [0.17, 0.17, 0.15, 0.13],
            fur,
            9,
          );
          for (let claw = -1; claw < 2; claw++) {
            addSphereShape(painter, claw * 0.06, -0.94, 0.13, 0.03, IRON_BLACK, 5);
          }
        },
      ),
    );
    legBones.forEach((bone) =>
      scene.mesh(
        {
          bone,
        },
        (painter) => {
          addTubePath(
            painter,
            [
              [0, 0, 0],
              [0, -0.02, 0.42],
              [0, 0, 0.74],
            ],
            [0.25, 0.21, 0.17],
            fur,
            9,
          );
          addSphereShape(painter, 0, 0.08, 0.78, 0.16, fur, 9, 1.25, 1, 0.6);
          addSphereShape(painter, 0, 0.06, 0.86, 0.08, linearColor('#c8a89a'), 7, 1.1, 1, 0.4);
        },
      ),
    );
    const sunglasses = addSceneProp(scene, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.13, -0.07, 0, 0.2, 0.13, 0.03, linearColor('#101114', 0.1), 1, 0.85);
      }
      painter.box(0, 0.03, 0, 0.5, 0.03, 0.03, IRON_BLACK);
    });
    const cocktail = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.09, 0],
          [0.13, 0.32],
          [0.12, 0.32],
          [0.09, 0.05],
        ],
        linearColor('#ff9a3a', 0.1),
        10,
      );
      addTubePath(
        painter,
        [
          [0, 0.25, 0],
          [0.08, 0.55, 0],
        ],
        0.015,
        linearColor('#e0304a'),
        5,
      );
      addSphereShape(painter, 0.13, 0.34, 0, 0.07, linearColor('#f2e04a'), 7);
    });
    const handFan = addSceneProp(scene, (painter) => {
      for (let i = 0; i < 7; i++) {
        const angle = (-54 + i * 18) * DEGREE;
        painter.loft(
          [
            [
              [0, 0, -0.01],
              [0, 0, 0.01],
            ],
            [
              [Math.sin(angle - 0.16) * 0.7, Math.cos(angle - 0.16) * 0.7, 0],
              [Math.sin(angle + 0.16) * 0.7, Math.cos(angle + 0.16) * 0.7, 0.02],
            ],
          ].map((ring) => [...ring, [ring[1][0], ring[1][1], ring[1][2] + 0.01]]),
          linearColor(i % 2 ? '#e0304a' : '#ffffff'),
        );
      }
    });
    const deckChair = addSceneProp(
      scene,
      (painter) => {
        const wood = linearColor('#a8713c');
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.85, 0.55, 1.15],
              [side * 0.85, 0.5, -0.35],
              [side * 0.85, 1.65, -1.05],
            ],
            0.05,
            wood,
            6,
          );
          for (const z of [1, -0.3]) {
            painter.box(side * 0.85, 0, z, 0.08, 0.52, 0.08, wood);
          }
        }
        for (let i = 0; i < 9; i++) {
          painter.box(0, 0.52, 1.05 - i * 0.17, 1.66, 0.03, 0.15, linearColor(i % 2 ? '#2f8fd8' : '#ffffff'));
        }
        for (let i = 0; i < 8; i++) {
          const t = i / 8;
          painter.box(0, 0.53 + t * 1.1, -0.38 - t * 0.66, 1.66, 0.15, 0.04, linearColor(i % 2 ? '#2f8fd8' : '#ffffff'));
        }
      },
      {
        x: 0,
        z: 0,
        scale: 1.35,
      },
    );
    scene.mesh(
      {
        x: -3.6,
        z: -0.4,
        a: -10,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.25, 0, 0, 0.1, 3.6, 0.1, IRON_BLACK);
        }
        painter.box(0, 1.7, 0, 3, 1.9, 0.12, IRON_BLACK);
      },
    );
    const weatherBoards = [
      `+8 \xB0C
\u0414\u041E\u0416\u0414\u042C`,
      `+21 \xB0C
\u0421\u041E\u041B\u041D\u0426\u0415`,
    ].map((text, i) => {
      const bone = scene.bone(HIDDEN_PLACE);
      addSignPanel(
        scene,
        {
          bone,
        },
        2.8,
        1.7,
        text,
        {
          background: i ? '#f2b51e' : '#1f4f8f',
          textColor: i ? '#17181a' : '#ffffff',
        },
      );
      return bone;
    });
    const waterLevel = -2.75;
    const visitorXs = [-3.4, -2.2, 2.3, 3.5];
    const visitorColors = ['#f2c21a', '#3fae5a', '#e0503a', '#8a5ad0'];
    const visitors = visitorXs.map((x, i) =>
      scene.man({
        x,
        z: 10.9,
        a: 180,
        top: visitorColors[i],
        coat: 1,
        hat: 'hood',
        hatc: visitorColors[i],
        pants: '#2a2d36',
        isFemale: i % 2,
        height: i == 1 ? 1.2 : 1.75,
      }),
    );
    const umbrellas = visitors.map((unused, i) =>
      addSceneProp(scene, (painter) =>
        addOpenUmbrella(painter, ['#c8281e', '#2f6fd0', '#17181a', '#e0307a'][i], ['#ffffff', '#2f6fd0', '#17181a', '#ffffff'][i]),
      ),
    );
    const rainDrops = addPropSet(scene, 90, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.012, 0],
          [0.012, 0.5],
        ],
        linearColor('#b4d2e0', 0.1),
        4,
      ),
    );
    const splashDrops = addPropSet(scene, 30, (painter) => addSphereShape(painter, 0, 0, 0, 0.11, linearColor('#dcecf2', 0.1), 6));
    const sun = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.95, [1, 0.78, 0.15, 0.95], 16, 1, 1, 0.3);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, 0],
            [Math.cos(angle) * 1.75, Math.sin(angle) * 1.75, 0],
          ],
          [0.13, 0.03],
          [1, 0.7, 0.1, 0.95],
          5,
        );
      }
    });
    const niceWeatherBubble = createThoughtSign(scene, 'Погодка шепчет!', 2.7);
    const goHomeBubble = createThoughtSign(scene, 'Мы домой', 2.2);
    const unbearableBubble = createThoughtSign(scene, 'Это невыносимо!', 2.7);
    const summerBubble = createThoughtSign(scene, 'Лето!!!', 2);
    const bringBackBubble = createThoughtSign(scene, 'Верните как было', 3.6);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 26);
        const time = Math.max(0, sceneTime);
        const sunniness = smoothStepPose(time, 9, 10) * (1 - smoothStepPose(time, 20.4, 21.2));
        const isRaining = sunniness < 0.4;
        weatherBoards[0].set(
          sunniness < 0.5
            ? {
                x: -3.6 + 0,
                y: 1.8,
                z: -0.32,
                a: -10,
              }
            : HIDDEN_PLACE,
        );
        weatherBoards[1].set(
          sunniness >= 0.5
            ? {
                x: -3.6,
                y: 1.8,
                z: -0.32,
                a: -10,
              }
            : HIDDEN_PLACE,
        );
        sun.set(
          sunniness > 0.02
            ? {
                x: 3.6,
                y: lerp(1, 5.2, sunniness),
                z: -3.5,
                scale: sunniness,
                roll: time * 20,
              }
            : HIDDEN_PLACE,
        );
        const bearScale = 1.35;
        const lyingY = 0.42 * bearScale;
        const diveProgress = clampUnit((time - 13.4) / 1.1);
        const isSwimming = time > 14.5 && time < 21.4;
        const climbOut = smoothStepPose(time, 21.4, 23);
        let bearX = 0;
        let bearY = lyingY;
        let bearZ = -0.15;
        let bearPitch = -24;
        const unusedZero = 0;
        const heatDistress = smoothStepPose(time, 10.2, 11) * (1 - smoothStepPose(time, 22.6, 23.4));
        if (time > 12.4 && time < 13.4) {
          const standUp = smoothStepPose(time, 12.4, 13.4);
          bearY = lerp(lyingY, 0.1, standUp);
          bearZ = lerp(-0.15, 1.5, standUp);
          bearPitch = lerp(-24, 8, standUp);
        } else if (time >= 13.4 && diveProgress < 1) {
          bearZ = lerp(1.5, 5.6, diveProgress);
          bearY = lerp(0.1, waterLevel, diveProgress) + 4 * 1.7 * diveProgress * (1 - diveProgress);
          bearPitch = 8 + 70 * diveProgress;
        } else if (isSwimming) {
          bearZ = 5.6;
          bearY = waterLevel + 0.06 * Math.sin(time * 3);
          bearPitch = 0;
          bearX = 0.5 * Math.sin(time * 0.9);
        } else if (time >= 21.4 && time < 23.4) {
          const climb = smoothStepPose(time, 21.4, 22.9);
          bearZ = lerp(5.6, -0.15, climb);
          bearY = lerp(waterLevel, lyingY, climb) + 4 * 0.9 * climb * (1 - climb);
          bearPitch = lerp(20, -24, climb);
        }
        const cos = Math.cos(bearPitch * DEGREE);
        const sin = Math.sin(bearPitch * DEGREE);
        const bearPoint = (px: number, py: number, pz: number) => ({
          x: bearX + px * bearScale,
          y: bearY + (py * cos - pz * sin) * bearScale,
          z: bearZ + (py * sin + pz * cos) * bearScale,
          scale: bearScale,
        });
        bodyBone.set({
          x: bearX,
          y: bearY,
          z: bearZ,
          pitch: bearPitch,
          scale: bearScale,
        });
        const headPos = bearPoint(0, 1.55, 0.04);
        const headSway = 8 * Math.sin(time * 1.6);
        headBone.set({
          ...headPos,
          pitch: bearPitch * 0.4 + (heatDistress && !isSwimming ? 6 * Math.sin(time * 9) : -4),
          a: heatDistress && !isSwimming && time < 12.4 ? 26 * Math.sin(time * 5) : isSwimming ? 14 * Math.sin(time * 1.3) : headSway,
        });
        sunglasses.set({
          x: headPos.x,
          y: headPos.y + 0.27 * bearScale,
          z: headPos.z + 0.36 * bearScale,
          pitch: -6,
          scale: 1.05 * bearScale,
          a: heatDistress && !isSwimming && time < 12.4 ? 26 * Math.sin(time * 5) : 0,
        });
        const isGrounded = !isSwimming && !(diveProgress > 0 && diveProgress < 1);
        legBones.forEach((bone, i) => {
          const pos = bearPoint(i ? -0.36 : 0.36, 0.16, 0.36);
          bone.set({
            ...pos,
            pitch: isSwimming ? 60 : isGrounded ? 6 + 4 * Math.sin(time * 2 + i) : -30,
            a: i ? 14 : -14,
          });
        });
        armBones.forEach((bone, i) => {
          const pos = bearPoint(i ? -0.5 : 0.5, 1.28, 0.02);
          const side = i ? -1 : 1;
          bone.set({
            ...pos,
            pitch: isSwimming
              ? -150 + 20 * Math.sin(time * 4 + i * 3)
              : heatDistress
                ? -120 + 34 * Math.sin(time * (i ? 9 : 7))
                : i
                  ? -46 + 5 * Math.sin(time * 2)
                  : -150,
            roll: side * (heatDistress || isSwimming ? 24 : i ? 10 : 46),
          });
        });
        {
          const pos = bearPoint(-0.6, 0.62, 0.68);
          cocktail.set(
            heatDistress < 0.2 && !isSwimming
              ? {
                  x: pos.x - 0.05,
                  y: pos.y + 0.02,
                  z: pos.z + 0.12,
                  scale: bearScale,
                }
              : HIDDEN_PLACE,
          );
        }
        {
          const pos = bearPoint(-0.75, 1.9, 0.75);
          handFan.set(
            heatDistress > 0.6 && time < 12.6
              ? {
                  x: pos.x,
                  y: pos.y - 0.1,
                  z: pos.z,
                  scale: bearScale,
                  roll: 34 * Math.sin(time * 9),
                }
              : HIDDEN_PLACE,
          );
        }
        splashDrops.forEach((drop, i) => {
          const splashTime = i < 20 ? 14.45 : 21.45;
          const age = time - splashTime - hashNoise(i, 4) * 0.12;
          const speed = 4 + hashNoise(i) * 4;
          const angle = hashNoise(i, 2) * 6.28;
          const y = speed * age - 4.9 * age * age;
          drop.set(
            age > 0 && y > 0
              ? {
                  x: Math.cos(angle) * age * 2.4,
                  y: -2.35 + y,
                  z: 5.6 + Math.sin(angle) * age * 1.4,
                  scale: 1.4,
                }
              : HIDDEN_PLACE,
          );
        });
        rainDrops.forEach((streak, i) => {
          const fall = fract(time * 1.9 + hashNoise(i));
          streak.set(
            isRaining
              ? {
                  x: (hashNoise(i, 2) - 0.5) * 12 - fall * 0.9,
                  y: 5.4 * (1 - fall) - 0.6,
                  z: -1 + hashNoise(i, 3) * 13,
                  roll: -10,
                }
              : HIDDEN_PLACE,
          );
        });
        visitors.forEach((visitor, i) => {
          const isHappy = sunniness > 0.5;
          const wind = Math.sin(time * 3.1 + i);
          visitor.pose(
            isHappy
              ? {
                  ...namedPoses.hands,
                  leftArm: [164 + 12 * Math.sin(time * 8 + i), 20, 0],
                  rightArm: [164 - 12 * Math.sin(time * 8 + i), 20, 0],
                }
              : {
                  ...composePose(
                    'relax',
                    handPoses.umbrellaGrip,
                    i % 2 ? handPoses.toLeftHand(handPoses.strapGrip) : handPoses.toLeftHand(handPoses.jacketPocketGrip),
                  ),
                  torso: [14 + 3 * wind, 0, 0],
                  head: [10, 0, 0],
                  leftKnee: 10,
                  rightKnee: 10,
                },
          );
          const hand = visitor.hand('R');
          const isGust = !isHappy && (time * 0.7 + i * 0.9) % 4 < 1.3;
          umbrellas[i].set(
            isHappy
              ? HIDDEN_PLACE
              : {
                  x: hand.x,
                  y: hand.y + 0,
                  z: hand.z,
                  roll: -14 + 8 * wind,
                  pitch: -8,
                  scale: isGust ? [1, 0.98, 1] : 1.05,
                  ...(isGust
                    ? {
                        scale: [1.05, 1.05, 1.05],
                        roll: -34 + 14 * wind,
                      }
                    : {}),
                },
          );
        });
        niceWeatherBubble.show(headPos.x + 0.1, headPos.y + 1.2, headPos.z, 1.9 * rampUpDown(time, 1.4, 1.8, 5.6, 6));
        goHomeBubble.show(2.7, 2.35, 10.8, rampUpDown(time, 5, 5.3, 8.4, 8.7));
        unbearableBubble.show(headPos.x, headPos.y + 1.2, headPos.z, 1.9 * rampUpDown(time, 11.2, 11.4, 13.2, 13.4));
        summerBubble.show(-1.6, 2.45, 10.8, rampUpDown(time, 9.2, 9.4, 10.9, 11.1));
        bringBackBubble.show(bearX, waterLevel + 3.1, 5.6, rampUpDown(time, 16.4, 16.8, 20.4, 20.8));
      },
    };
  },
};

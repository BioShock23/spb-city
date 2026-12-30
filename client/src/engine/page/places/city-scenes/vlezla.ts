import { DEGREE, HIDDEN_PLACE, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown, yawToPlayer } from '../scene-kit.ts';
import { addPropSet, addSceneProp, cityScenesState, hashNoise, shrugPose } from './kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { BeastPlace } from '../scene-props.ts';

export const vlezlaScene: Scene = {
  id: 'vlezla',
  title: 'Башня не влезает в кадр',
  words: ['лахта', 'лахта центр', 'фото', 'турист', 'башня', 'яма', 'селфи'],
  x: -7483,
  y: 5278,
  yaw: 112,
  cameraView: [0.5, 7.7, 0.5, -1, 10],
  clear: 7,
  near: 30,
  note: 'Лахта Центр, 462 метра. Чтобы снять его целиком, одни уходят на мост, другие роют.',
  build(scene) {
    const soilDark = linearColor('#5a4028');
    const soilLight = linearColor('#6e5034');
    const girlModel = scene.man({
      x: -1.9,
      z: -1.6,
      a: 0,
      isFemale: 1,
      long: 1,
      hair: '#a8501a',
      top: '#f2c21a',
      skirt: 1,
      height: 1.7,
      shoes: '#d8245a',
    });
    const photographer = scene.man({
      x: -0.2,
      z: 1.4,
      a: 180,
      top: '#2f8fd8',
      pants: '#3a4a3a',
      hat: 'cap',
      hatc: '#e0503a',
      height: 1.84,
    });
    const phoneProp = addSceneProp(scene, (painter) => {
      painter.box(0, 0, 0, 0.36, 0.2, 0.025, linearColor('#101114', 0.1));
      painter.box(0, 0.01, 0.014, 0.33, 0.17, 0.002, [0.45, 0.75, 1, 0.95]);
    });
    scene.mesh(
      {
        man: photographer,
        hold: 'back',
      },
      (painter) => painter.box(0, -0.25, -0.07, 0.36, 0.5, 0.22, linearColor('#e0503a')),
    );
    const shovel = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.02, 0],
          [0.02, 1.1],
        ],
        linearColor('#a8713c'),
        6,
      );
      painter.box(0, -0.32, 0, 0.26, 0.34, 0.03, linearColor('#8d9499', 0.1), 1, 0.8);
      painter.box(0, 1.1, 0, 0.16, 0.035, 0.035, linearColor('#a8713c'));
    });
    const pit = addSceneProp(scene, (painter) => {
      const pitRings = [];
      for (const [radius, y] of [
        [1.12, 0],
        [1, 0.09],
        [0.86, 0.02],
        [0, 0.015],
      ]) {
        const ring = [];
        for (let i = 0; i < 20; i++) {
          const angle = (i / 20) * 2 * Math.PI;
          ring.push([
            Math.cos(angle) * radius * (1 + 0.08 * Math.sin(angle * 3)),
            y,
            Math.sin(angle) * radius * (1 + 0.08 * Math.sin(angle * 3)),
          ]);
        }
        pitRings.push(ring);
      }
      painter.loft(pitRings.slice(0, 3), soilLight);
      painter.loft(pitRings.slice(2), linearColor('#1c130c'));
    });
    const dirtHeap = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0, 0, 1, soilDark, 12, 0.75);
      addSphereShape(painter, 0.7, -0.1, 0.3, 0.6, soilLight, 10, 0.7);
      addSphereShape(painter, -0.6, -0.1, 0.35, 0.65, soilLight, 10, 0.7);
    });
    const dirtClods = addPropSet(scene, 16, (painter, i: number) =>
      addSphereShape(painter, 0, 0, 0, 0.08 + 0.07 * hashNoise(i, 3), i % 2 ? soilDark : soilLight, 5),
    );
    const cameraFlash = addSceneProp(scene, (painter) => addSphereShape(painter, 0, 0, 0, 0.18, [1, 1, 1, 0.95], 8));
    const passerby = scene.man({
      x: 3.3,
      z: -0.4,
      a: -70,
      top: '#4a4a52',
      coat: 1,
      pants: '#22242a',
      beard: 1,
      hair: '#8a8680',
      hat: 'cap',
      hatc: '#33363c',
    });
    const cat = createCat(
      scene,
      {
        x: 4,
        z: 0.2,
        a: -60,
        scale: 1.15,
        stand: 1,
      } as BeastPlace,
      '#2a2a2e',
      {
        stand: 1,
      },
    );
    const photoCards = [0, 1, 2].map((cardIndex) => {
      const bone = scene.bone(HIDDEN_PLACE);
      const cardTexture = scene.paintTexture(230, 270, (ctx, texWidth: number, texHeight: number) => {
        ctx.scale(texWidth / 230, texHeight / 270);
        ctx.fillStyle = '#17181a';
        ctx.fillRect(0, 0, 230, 270);
        ctx.fillStyle = '#fff';
        ctx.fillRect(4, 4, 222, 262);
        ctx.save();
        ctx.beginPath();
        ctx.rect(16, 16, 198, 196);
        ctx.clip();
        ctx.fillStyle = '#8cc4ee';
        ctx.fillRect(0, 0, 230, 230);
        ctx.fillStyle = '#5f9a48';
        ctx.fillRect(0, 178, 230, 50);
        const towerHeight = [430, 205, 150][cardIndex];
        const towerHalfWidth = [46, 24, 17][cardIndex];
        const towerX = 150;
        ctx.fillStyle = '#2b5fa8';
        ctx.beginPath();
        ctx.moveTo(towerX - towerHalfWidth, 182);
        ctx.quadraticCurveTo(towerX - towerHalfWidth * 0.95, 182 - towerHeight * 0.6, towerX, 182 - towerHeight);
        ctx.quadraticCurveTo(towerX + towerHalfWidth * 0.95, 182 - towerHeight * 0.6, towerX + towerHalfWidth, 182);
        ctx.fill();
        ctx.fillStyle = '#7fb0e6';
        ctx.beginPath();
        ctx.moveTo(towerX - towerHalfWidth * 0.2, 182);
        ctx.quadraticCurveTo(towerX - towerHalfWidth * 0.3, 182 - towerHeight * 0.6, towerX, 182 - towerHeight);
        ctx.quadraticCurveTo(towerX + towerHalfWidth * 0.3, 182 - towerHeight * 0.6, towerX + towerHalfWidth * 0.35, 182);
        ctx.fill();
        const faceY = cardIndex == 2 ? 120 : 140;
        const faceRadius = cardIndex == 2 ? 27 : 20;
        const faceX = 68;
        ctx.fillStyle = '#a8501a';
        ctx.beginPath();
        ctx.arc(faceX, faceY, faceRadius * 1.25, 0, 7);
        ctx.fill();
        ctx.fillRect(faceX - faceRadius * 1.25, faceY, faceRadius * 2.5, faceRadius * 1.5);
        ctx.fillStyle = '#f2c21a';
        ctx.fillRect(faceX - faceRadius * 1.3, faceY + faceRadius * 1.05, faceRadius * 2.6, 120);
        ctx.fillStyle = '#f0c8a4';
        ctx.beginPath();
        ctx.arc(faceX, faceY + 2, faceRadius, 0, 7);
        ctx.fill();
        ctx.strokeStyle = ctx.fillStyle = '#17181a';
        ctx.lineWidth = 4;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          if (cardIndex == 2) {
            ctx.moveTo(faceX + side * 11 - 7, faceY - 2);
            ctx.quadraticCurveTo(faceX + side * 11, faceY + 5, faceX + side * 11 + 7, faceY - 2);
            ctx.stroke();
          } else {
            ctx.arc(faceX + side * 8, faceY, 3, 0, 7);
            ctx.fill();
          }
        }
        ctx.beginPath();
        ctx.arc(faceX, faceY + faceRadius * 0.35, faceRadius * 0.35, 0.2, 2.9);
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.strokeStyle = cardIndex < 2 ? '#e0303a' : '#2fa84a';
        ctx.beginPath();
        if (cardIndex < 2) {
          ctx.moveTo(178, 28);
          ctx.lineTo(202, 52);
          ctx.moveTo(202, 28);
          ctx.lineTo(178, 52);
        } else {
          ctx.moveTo(176, 40);
          ctx.lineTo(186, 52);
          ctx.lineTo(204, 28);
        }
        ctx.stroke();
        ctx.fillStyle = '#17181a';
        ctx.textAlign = 'center';
        ctx.font = '800 27px Arial';
        ctx.fillText(['не влезла', 'почти', 'ВЛЕЗЛА!'][cardIndex], 115, 246);
      });
      scene.panel(
        {
          bone,
          glow: 2,
        },
        1.45,
        1.7,
        cardTexture,
      );
      return (cardScale: number, x: number, y: number, z: number) =>
        bone.set(
          cardScale < 0.02
            ? HIDDEN_PLACE
            : {
                x,
                y,
                z,
                scale: cardScale,
                a: yawToPlayer(scene, x, z),
                roll: -5 + 5 * cardScale,
              },
        );
    });
    const lowerBubble = createThoughtSign(scene, 'Чуть ниже!', 2);
    const bitMoreBubble = createThoughtSign(scene, 'Ещё чуть-чуть…', 2.5);
    const blinkedBubble = createThoughtSign(scene, 'А я моргнула', 2.2);
    const metroBubble = createThoughtSign(scene, 'Метро копают?', 2.4);
    const zShift = 1.5;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 27);
        const time = Math.max(0, sceneTime);
        const stepBack = smoothStepPose(time, 1.6, 3.4);
        const isDigging = time > 8 && time < 15;
        const pitDepth = smoothStepPose(time, 8.6, 15) * (1 - smoothStepPose(time, 23.4, 25));
        const climbOut = smoothStepPose(time, 23.4, 25);
        const backZ = lerp(0.2, 1.5, stepBack);
        let sink = 0;
        let pose;
        const phoneGrip = {
          handPoint: [-0.185, 1.6, 0.4],
          fingerDirection: [0.45, 0.85, 0.1],
          palmNormal: [0.45, 0, -1],
          elbowDirection: [-0.8, -1, 0.1],
        };
        const aimPose = {
          rightGrip: phoneGrip,
          leftGrip: handPoses.toLeftHand(phoneGrip),
          head: [-16, 0, 0],
          torso: [-8, 0, 0],
        };
        const digPhase = 0.5 + 0.5 * Math.sin(time * 7);
        const standZ = (time > 25 ? lerp(1.5, 0.2, smoothStepPose(time, 25, 27)) : backZ) - zShift;
        if (time < 3.4) {
          pose =
            time > 1.6
              ? makeWalkPose(-stepBack * 1.6, 0.8, {
                  ...namedPoses.relax,
                  ...aimPose,
                })
              : {
                  ...namedPoses.relax,
                  ...aimPose,
                };
        } else if (time < 5.4) {
          pose = blendPoses(
            {
              ...namedPoses.relax,
              ...aimPose,
            },
            {
              ...namedPoses.squat,
              ...aimPose,
              torso: [-4, 0, 0],
            },
            smoothStepPose(time, 3.6, 4.3),
          );
        } else if (time < 8) {
          pose = blendPoses(
            {
              ...namedPoses.squat,
              ...aimPose,
              torso: [-4, 0, 0],
            },
            {
              tilt: -86,
              dy: 0.12,
              free: 1,
              rightGrip: phoneGrip,
              leftGrip: handPoses.toLeftHand(phoneGrip),
              leftKnee: 40,
              leftLeg: [40, 6],
            },
            smoothStepPose(time, 5.4, 6.2),
          );
        } else if (isDigging) {
          sink = -1.95 * pitDepth;
          const stroke = digPhase;
          pose = {
            ...namedPoses.relax,
            torso: [34 - 26 * stroke, 18 * stroke, 0],
            leftKnee: 20,
            rightKnee: 20,
            leftLeg: [16, 6],
            rightLeg: [-10, 6],
            free: 1,
          };
        } else {
          sink = -1.95 * pitDepth;
          pose =
            climbOut > 0
              ? {
                  ...namedPoses.relax,
                  ...(climbOut < 1 ? namedPoses.hands : aimPose),
                }
              : {
                  ...namedPoses.stand,
                  rightGrip: {
                    ...phoneGrip,
                    handPoint: [-0.185, 1.88, 0.2],
                  },
                  leftGrip: handPoses.toLeftHand({
                    ...phoneGrip,
                    handPoint: [-0.185, 1.88, 0.2],
                  }),
                  head: [-30, 0, 0],
                };
        }
        if (time >= 5.4 && time < 8) {
          photographer.at(-0.2, lerp(backZ, backZ - 0.9, smoothStepPose(time, 5.4, 6.2)) - zShift, 180);
        } else {
          photographer.at(-0.2, (time > 25 ? lerp(1.5, 0.2, smoothStepPose(time, 25, 27)) : backZ) - zShift, 180);
        }
        photographer.y = sink;
        if (time > 25 && time < 27) {
          photographer.pose(
            makeWalkPose(time * 1.1, 0.8, {
              ...namedPoses.relax,
              ...aimPose,
            }),
          );
        } else {
          if (isDigging) {
            const shovelAngle = (20 + 50 * digPhase) * DEGREE;
            const shaftDir = [-Math.sin(shovelAngle), Math.cos(shovelAngle) * 0.94, Math.cos(shovelAngle) * 0.34];
            const shovelBase = [-0.1 + 0.35 * digPhase, sink + 0.42 + 0.55 * digPhase, standZ - 0.42];
            const pointOnShaft = (along: number) => shovelBase.map((coord, axis) => coord + shaftDir[axis] * along);
            const palmNormal = shaftDir.map((coord) => -coord);
            photographer.at(-0.2, standZ, 180);
            pose.rightGrip = handPoses.hold(photographer, 0, pointOnShaft(0.2), palmNormal, [
              0.3 * (1 - digPhase),
              0.5 + 0.5 * digPhase,
              1 - 0.7 * digPhase,
            ]);
            pose.leftGrip = handPoses.hold(photographer, 1, pointOnShaft(0.85), palmNormal, [0, -1, 0.4]);
            shovel.set({
              x: shovelBase[0],
              y: shovelBase[1],
              z: shovelBase[2],
              roll: shovelAngle / DEGREE,
              pitch: 20,
            });
          }
          photographer.pose(pose);
        }
        const leftHand = photographer.hand('L');
        const rightHand = photographer.hand('R');
        phoneProp.set(
          isDigging
            ? HIDDEN_PLACE
            : {
                x: (leftHand.x + rightHand.x) / 2,
                y: (leftHand.y + rightHand.y) / 2 - 0.1,
                z: (leftHand.z + rightHand.z) / 2,
                pitch: time > 5.6 && time < 8 ? -70 : -14,
                a: 180,
              },
        );
        if (!isDigging) {
          shovel.set(
            time >= 15 && time < 25
              ? {
                  x: 1.2,
                  y: 0.32,
                  z: 1.2 - zShift,
                  roll: 8,
                }
              : HIDDEN_PLACE,
          );
        }
        pit.set(
          pitDepth > 0.01
            ? {
                x: -0.2,
                z: 1.5 - zShift,
                scale: [0.5 + 0.35 * Math.min(1, pitDepth * 4), Math.min(1, pitDepth * 8), 0.5 + 0.35 * Math.min(1, pitDepth * 4)],
              }
            : HIDDEN_PLACE,
        );
        dirtHeap.set(
          pitDepth > 0.01
            ? {
                x: 1.75,
                y: -0.1,
                z: 1.9 - zShift,
                scale: 0.25 + 0.75 * pitDepth,
              }
            : HIDDEN_PLACE,
        );
        dirtClods.forEach((clod, i) => {
          const progress = fract(time * 1.114 + i * 0.03);
          const unusedScaled = progress * 1.05;
          clod.set(
            isDigging && progress > 0.02 && progress < 0.9
              ? {
                  x: lerp(-0.1, 1.7 + 0.4 * hashNoise(i), progress),
                  y: Math.max(0, sink + 1.4) + 4 * progress * (1 - progress) * (1 + 0.5 * hashNoise(i, 2)) - 0.8 * (1 - progress) * 0,
                  z: 1.5 - zShift + 0.4 * progress + (hashNoise(i, 4) - 0.5) * 0.5,
                  a: progress * 400,
                }
              : HIDDEN_PLACE,
          );
        });
        const isPosing = time < 8 || (time > 16 && time < 19);
        const isWatchingDig = isDigging;
        girlModel.at(-1.9, -1.6, time > 20 && time < 24 ? 20 : 0).pose(
          isPosing
            ? {
                ...namedPoses.relax,
                rightGrip: {
                  handPoint: [-0.62, 1.46, 0.16],
                  fingerDirection: [-1, 0.05, 0.25],
                  palmNormal: [0, 1, 0],
                  elbowDirection: [-0.2, -1, -0.2],
                },
                torso: [0, 0, -6],
                head: [-4, -24, -6],
              }
            : isWatchingDig
              ? {
                  ...composePose('crossed', time % 4 < 2 ? handPoses.handOnChin : 0),
                  torso: [0, 0, 2 * Math.sin(time * 2)],
                  head: [time % 4 < 2 ? 18 : 0, 14 * Math.sin(time * 1.4), 0],
                }
              : {
                  ...shrugPose,
                  head: [6, 0, 10],
                },
        );
        cameraFlash.set(
          time > 17.5 && time < 17.68
            ? {
                x: phoneProp ? leftHand.x * 0.5 + rightHand.x * 0.5 : 0,
                y: (leftHand.y + rightHand.y) / 2 + 0.15,
                z: (leftHand.z + rightHand.z) / 2 - 0.1,
                scale: 1 + 6 * (time - 17.5),
              }
            : HIDDEN_PLACE,
        );
        passerby.at(3.3, -0.4, isDigging || (time > 15 && time < 23) ? -60 : -20).pose({
          ...namedPoses.pockets,
          head: [isDigging || time > 14 ? 22 : -10, 0, 8 * Math.sin(time)],
          torso: [8, 0, 0],
        });
        cat.set({}, time > 8 && time < 24 ? 20 : -10, 24 * Math.sin(time * 3));
        photoCards[0](1.15 * rampUpDown(time, 0.7, 1, 3.5, 3.8), 1.5, 1.85, -0.6);
        photoCards[1](1.15 * rampUpDown(time, 6.2, 6.5, 8.3, 8.6), 1.5, 1.85, -0.6);
        photoCards[2](1.3 * rampUpDown(time, 17.7, 18, 23.6, 23.9), 1.6, 1.75, -0.6);
        lowerBubble.show(-0.3, 1.75, 1.3 - zShift, 1.2 * rampUpDown(time, 3.9, 4.2, 5.9, 6.1));
        bitMoreBubble.show(-0.3, Math.max(1.1, 2.15 + sink), 1.7 - zShift, 1.2 * rampUpDown(time, 9.4, 9.7, 12.6, 12.9));
        metroBubble.show(3.2, 2.15, -0.2, rampUpDown(time, 13, 13.3, 15.4, 15.7));
        blinkedBubble.show(-1.8, 2.1, -1.4, 1.2 * rampUpDown(time, 19.4, 19.7, 23.2, 23.5));
      },
    };
  },
};

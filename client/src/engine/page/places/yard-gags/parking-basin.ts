// @ts-nocheck
import { addSignPanel, addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  addGroundSlab,
  attachToHand,
  bothHands,
  createPropBone,
  getShowWindow,
  handsOnHips,
  hideBone,
  hideMan,
  mirrorGrip,
  placeBone,
  placeMan,
  relaxPose,
  shrugHands,
  throwBone,
  walkRoute,
  woodBrown,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Место занято хризантемой»: таз держит парковку */
export const parkingBasinGag: Scene = {
  id: 'taz',
  title: 'Место занято хризантемой',
  words: 'парковка таз хризантема тапки сосед двор место',
  x: 9015,
  y: -1767,
  yaw: -115,
  pad: [22, 8.6, 0, -1.6],
  clear: 11,
  near: 45,
  r: 30,
  cameraView: [-0.4, 9.6, 0.4, -1, 3],
  note: 'Парковочное право двора: кто поставил таз, того и место. Наличие машины не требуется',
  build(stage) {
    const markingWhite = linearColor('#dcdcd4');
    addGroundSlab(stage, 22, 8.6, '#4a4b4f', 0, -1.6);
    stage.mesh({}, (painter) => {
      for (const lineX of [-9.3, -3.3, 3.3, 9.3]) {
        painter.box(lineX, 0.03, -0.6, 0.12, 0.006, 2.6, markingWhite);
      }
      painter.box(0, 0.03, 0.75, 18.7, 0.006, 0.12, markingWhite);
      painter.box(0, 0, 1, 22, 0.18, 0.24, linearColor('#8d8b86'));
    });
    stage.put('cars', {
      variant: 1,
      x: -6.3,
      z: -0.6,
      y: 0.03,
      a: 90,
      tint: '#3f6f8f',
    });
    stage.put('cars', {
      variant: 0,
      x: 6.4,
      z: -0.6,
      y: 0.03,
      a: 90,
      tint: '#c9c4b8',
    });
    for (const parkedX of [-7.6, -6.3, -5, 5.1, 6.4, 7.7]) {
      stage.solid(parkedX, -0.6, 1);
    }
    stage.mesh(
      {
        x: 0,
        z: -0.5,
        y: 0.03,
      },
      (painter) => {
        const enamelWhite = linearColor('#cfe0e6', 0.12);
        painter.box(0, 0, 0, 0.05, 0.05, 0.05, enamelWhite);
        painter.box(0, 0.4, 0, 0.62, 0.05, 0.62, woodBrown);
        for (const legSideX of [-1, 1]) {
          for (const legSideZ of [-1, 1]) {
            painter.box(legSideX * 0.25, 0, legSideZ * 0.25, 0.05, 0.4, 0.05, woodBrown);
          }
        }
        painter.cylinder(
          0,
          0.45,
          0,
          [
            [0.34, 0],
            [0.46, 0.26],
            [0.49, 0.27],
            [0.44, 0.25],
            [0.33, 0.04],
            [0, 0.04],
          ],
          enamelWhite,
          20,
        );
        painter.cylinder(
          0,
          0.6,
          0,
          [
            [0.42, 0],
            [0, 0.03],
          ],
          linearColor('#3a2818'),
          14,
        );
      },
    );
    addSignPanel(
      stage,
      {
        x: 0,
        y: 0.52,
        z: -0.02,
      },
      0.5,
      0.16,
      'НЕ ТРОГАТЬ',
      {
        background: '#fff',
        textColor: '#c4121a',
      },
    );
    const chrysanthemums = createPropBone(stage, (painter) => {
      const leafGreen = linearColor('#3f6b2f');
      for (let i = 0; i < 13; i++) {
        const angle = i * 2.4;
        const spread = 0.07 + 0.026 * i;
        const stemHeight = 0.75 - 0.022 * i;
        addTubePath(
          painter,
          [
            [0, 0, 0],
            [Math.cos(angle) * spread * 0.6, stemHeight * 0.6, Math.sin(angle) * spread * 0.6],
            [Math.cos(angle) * spread, stemHeight, Math.sin(angle) * spread],
          ],
          0.014,
          leafGreen,
          4,
        );
        painter.box(Math.cos(angle) * spread * 0.7, stemHeight * 0.5, Math.sin(angle) * spread * 0.7, 0.14, 0.015, 0.09, leafGreen);
        const bloomColor = linearColor(i % 3 ? '#e0407e' : '#ffd23a');
        addSphereShape(painter, Math.cos(angle) * spread, stemHeight + 0.03, Math.sin(angle) * spread, 0.115, bloomColor, 9, 0.62);
      }
    });
    const carBone = stage.bone();
    stage.put('cars', {
      variant: 0,
      bone: carBone,
      tint: '#b02a22',
    });
    const headlights = createPropBone(stage, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.68, 0.76, -2.07, 0.2, 0.1, 0.05, [1, 0.96, 0.85, 0.95]);
      }
    });
    const neighbor = stage.man({
      rightHandPose: 1,
      top: '#7a2f3a',
      coat: 2,
      pants: '#b9c4cc',
      shoes: '#d8a23a',
      belt: '#e6d8b8',
      fat: 0.6,
      bald: 1,
      solid: false,
    });
    const driver = stage.man({
      top: '#33415c',
      hat: 'cap',
      hatc: '#23262e',
      solid: false,
    });
    const wateringCan = createPropBone(stage, (painter) => {
      const canGreen = linearColor('#2f8f6a', 0.1);
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.13, 0],
          [0.13, 0.24],
          [0.1, 0.26],
        ],
        canGreen,
        10,
      );
      addTubePath(
        painter,
        [
          [0, 0.05, 0.12],
          [0, 0.2, 0.3],
          [0, 0.28, 0.4],
        ],
        0.025,
        canGreen,
      );
      addTubePath(
        painter,
        [
          [0, 0.24, -0.1],
          [0, 0.34, 0],
          [0, 0.24, 0.1],
        ],
        0.018,
        canGreen,
      );
    });
    const drops = Array.from(
      {
        length: 10,
      },
      () => createPropBone(stage, (painter) => addSphereShape(painter, 0, 0, 0, 0.028, linearColor('#bfe0ee', 0.1), 5)),
    );
    const occupiedBubble = createThoughtSign(
      stage,
      `\u0422\u0443\u0442 \u0437\u0430\u043D\u044F\u0442\u043E!
\u0422\u0443\u0442 \u0440\u0430\u0441\u0442\u0451\u0442!`,
      2.4,
    );
    const whereCarBubble = createThoughtSign(
      stage,
      `\u0410 \u043C\u0430\u0448\u0438\u043D\u0430
\u0432\u0430\u0448\u0430 \u0433\u0434\u0435?`,
      2.2,
    );
    const whichCarBubble = createThoughtSign(stage, 'Какая машина?', 2.4);
    stage.solid(0, -0.5, 0.6);
    let carX = 9;
    let carZ = 3;
    stage.solid(() => [carX, carZ, 1.5]);
    const makeCanGrip = (shiftX: number) =>
      bothHands({
        handPoint: [-0.6 + shiftX, 1.36, 0.3],
        fingerDirection: [-0.75, 0.75, 0.1],
        palmNormal: [0.1, 0.05, 1],
        elbowDirection: [-0.5, -1, -0.2],
      });
    const showCanGrip = handPoses.grip(0, [-0.13, 1.12, 0.5], [0, -0.42, 0.9], [1, 0.05, 0], [-0.7, -0.8, -0.2]);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 30;
        const retreat = smoothStepPose(clock, 4, 6.2) - smoothStepPose(clock, 20.6, 22.4);
        const x =
          lerp(-24, 5.4, clock < 3.6 ? 1 - Math.pow(1 - clampUnit(clock / 3.6), 2) : 1) -
          2.7 * retreat +
          26 * Math.pow(clampUnit((clock - 22.2) / 3.6), 2);
        const z = -3.9 + 1.55 * retreat;
        const carHeading = 90 + 27 * Math.sin((retreat * Math.PI) / 2);
        const areLightsOn = clock > 3.8 && clock < 6.3;
        const honkTime = 6.2;
        placeBone(
          carBone,
          x,
          0.03,
          z,
          carHeading,
          clock > honkTime && clock < honkTime + 0.5 ? 1.5 * Math.sin((clock - honkTime) * 12) : 0,
        );
        if (areLightsOn) {
          placeBone(headlights, x, 0.03, z, carHeading);
        } else {
          hideBone(headlights);
        }
        carX = x;
        carZ = z;
        if (clock < 21.5) {
          walkRoute(
            neighbor,
            clock,
            [
              [0, -8.6, 2.9, 60],
              [4.4, -8.6, 2.9, 60],
              [7.2, -0.5, 1.5],
              [7.6, 1.15, 0.1, 120],
            ],
            clock < 13.4
              ? {
                  ...relaxPose,
                  ...makeCanGrip(0.05 * Math.sin(clock * 9)),
                  head: [-8, 10 * Math.sin(clock * 4), 0],
                  leftLeg: [0, 14],
                  rightLeg: [0, 14],
                }
              : {
                  ...relaxPose,
                  ...handsOnHips,
                  head: [0, 0, 8],
                },
            {
              strideAmount: 1.45,
            },
          );
        }
        if (clock > 13.4 && clock < 21.5) {
          neighbor.at(1.15, 0.1, lerp(120, 60, smoothStepPose(clock, 13.4, 13.9))).pose({
            ...relaxPose,
            ...handsOnHips,
            head: [0, 0, 8],
          });
        }
        if (clock >= 21.5 && clock < 27) {
          placeMan(neighbor, 0.95, 0, -118).pose({
            ...relaxPose,
            rightGrip: showCanGrip,
            leftGrip: mirrorGrip(handPoses.handOnHip),
            head: [16, 0, 0],
            torso: [10, 0, 0],
          });
        } else if (clock >= 27) {
          walkRoute(
            neighbor,
            clock,
            [
              [27, 0.95, 0],
              [27.4, 0.7, 1.7],
              [29.7, -8.6, 2.9, 60],
            ],
            relaxPose,
            {
              strideAmount: 1.4,
            },
          );
        }
        if (clock > 8.2 && clock < 20.4) {
          const approach = smoothStepPose(clock, 8.2, 9.4) * (1 - smoothStepPose(clock, 19.4, 20.4));
          placeMan(driver, lerp(4, 3.5, approach), lerp(-3, -0.2, approach), approach < 0.9 ? -10 : -72).pose(
            approach < 0.95
              ? makeWalkPose(clock * 1.4, 0.6)
              : {
                  ...relaxPose,
                  ...(clock > 13.4
                    ? shrugHands
                    : clock > 10.4
                      ? {
                          rightGrip: handPoses.showHand,
                        }
                      : {}),
                },
          );
        } else {
          hideMan(driver);
        }
        const isWatering = clock > 21.8 && clock < 27;
        const rightHand = neighbor.hand('R');
        if (isWatering) {
          attachToHand(wateringCan, neighbor, 0, 0, 0, -0.335, 0);
        } else {
          hideBone(wateringCan);
        }
        const spoutPoint = isWatering
          ? neighbor
              .hand()
              .set(-0.206, 0.815 - 0.055, 0.018 + 0.42)
              .applyMatrix4(neighbor.boneMatrices[14])
          : rightHand;
        drops.forEach((drop, i) => {
          const fall = ((clock * 1.9 + i / 10) % 1) * 0.36;
          if (isWatering && clock > 22.2) {
            throwBone(drop, [spoutPoint.x, spoutPoint.y, spoutPoint.z], [-0.5, -0.1, -0.3], fall);
          } else {
            hideBone(drop);
          }
        });
        const bloomScale = 1 + 0.45 * (smoothStepPose(clock, 22.4, 25.4) - smoothStepPose(clock, 28.6, 30));
        chrysanthemums.set({
          x: 0,
          y: 0.63,
          z: -0.5,
          scale: bloomScale * 1.15,
          roll: 4 * Math.sin(clock * 1.3),
        });
        occupiedBubble.show(1, 1.98, 0.2, getShowWindow(clock, 7.5, 10.4));
        whereCarBubble.show(3.6, 1.98, 0, getShowWindow(clock, 10.6, 13.4));
        whichCarBubble.show(1, 1.98, 0.2, getShowWindow(clock, 13.8, 17.4));
      },
    };
  },
};

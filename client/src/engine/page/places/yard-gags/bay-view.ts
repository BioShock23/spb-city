// @ts-nocheck
import { addSignPanel, addSphereShape, addTubePath, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  attachToHand,
  bothHands,
  carryHands,
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  handsOnHead,
  hideBone,
  mirrorGrip,
  paperWhite,
  placeBone,
  relaxPose,
  walkRoute,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Вид на залив»: баннер падает, за ним труба */
export const bayViewGag: Scene = {
  id: 'truba',
  title: 'Вид на залив',
  words: 'жк новостройка труба риелтор шушары вид пентхаус маяк',
  x: 3268,
  y: -15134,
  yaw: 146,
  clear: 12,
  near: 42,
  r: 34,
  see: 380,
  size: 36,
  cameraView: [-1.5, 9.8, -0.8, 0, 14],
  note: 'Застройщик не обманул. Просто не уточнил, вид чего именно',
  build(stage) {
    const white = linearColor('#ece9e2');
    const red = linearColor('#c4392a');
    const dark = linearColor('#23262b');
    const chimneyHeight = 10.5;
    stage.mesh(
      {
        x: 1.2,
        z: -5.6,
      },
      (painter) => {
        for (let i = 0; i < 9; i++) {
          const lowerRadius = 1.25 - 0.055 * i;
          const upperRadius = 1.25 - 0.055 * (i + 1);
          painter.cylinder(
            0,
            (i * 7) / 6,
            0,
            [
              [lowerRadius, 0],
              [upperRadius, 7 / 6],
            ],
            i % 2 ? white : red,
            20,
          );
        }
        painter.cylinder(
          0,
          chimneyHeight,
          0,
          [
            [0.86, 0],
            [0.86, 0.14],
            [0.55, 0.14],
            [0.55, 0],
          ],
          dark,
          20,
        );
        painter.cylinder(
          0,
          0,
          0,
          [
            [1.7, 0],
            [1.7, 0.5],
            [1.3, 0.6],
          ],
          linearColor('#8a8c90'),
          20,
        );
        for (let rungY = 1; rungY < 10; rungY += 0.45) {
          painter.box(0, rungY, 1.34 - 0.047 * rungY, 0.4, 0.04, 0.04, dark);
        }
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.2, 0.6, 1.36],
              [side * 0.2, 10.2, 0.9],
            ],
            0.022,
            dark,
            4,
          );
        }
      },
    );
    stage.solid(1.2, -5.6, 1.7);
    const smokePuffs = createPuffCloud(stage, 26, '#c9ccd0');
    const beaconBone = createPropBone(stage, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.42, [1, 0.9, 0.55, 0.95], 10);
      painter.cylinder(
        0,
        -0.45,
        0,
        [
          [0.55, 0],
          [0.55, 0.12],
        ],
        dark,
        12,
      );
      painter.cylinder(
        0,
        0.4,
        0,
        [
          [0.62, 0],
          [0, 0.5],
        ],
        red,
        12,
      );
    });
    const beamBone = createPropBone(stage, (painter) => {
      for (const side of [-1, 1]) {
        painter.loft(
          [
            [side * 0.4, 0.16],
            [side * 7, 1],
          ].map(([x, beamSpread]) => [
            [x, -beamSpread, -beamSpread * 0.5],
            [x, beamSpread, -beamSpread * 0.5],
            [x, beamSpread, beamSpread * 0.5],
            [x, -beamSpread, beamSpread * 0.5],
          ]),
          [1, 0.86, 0.4, 0.95],
          1,
        );
      }
    });
    const viewTexture = stage.paintTexture(620, 360, (ctx, canvasWidth: number, canvasHeight: number) => {
      const skyGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
      skyGradient.addColorStop(0, '#5fb8ef');
      skyGradient.addColorStop(0.5, '#d8f0f8');
      skyGradient.addColorStop(0.52, '#1f7fae');
      skyGradient.addColorStop(1, '#4fc0c8');
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = '#ffe25a';
      ctx.beginPath();
      ctx.arc(480, 80, 38, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      for (const [x, y, sailScale] of [
        [150, 235, 1],
        [330, 212, 0.6],
        [420, 262, 1.3],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 70 * sailScale);
        ctx.lineTo(x + 44 * sailScale, y - 8 * sailScale);
        ctx.fill();
        ctx.fillRect(x - 24 * sailScale, y, 60 * sailScale, 9 * sailScale);
      }
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      for (const [x, y] of [
        [230, 70],
        [280, 96],
        [560, 130],
      ]) {
        ctx.beginPath();
        ctx.arc(x - 14, y, 14, 3.4, 6.1);
        ctx.arc(x + 14, y, 14, 3.3, 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8cf96';
      ctx.beginPath();
      ctx.ellipse(80, canvasHeight + 10, 210, 70, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#6a4a2a';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(64, canvasHeight - 44);
      ctx.quadraticCurveTo(60, canvasHeight - 130, 96, canvasHeight - 190);
      ctx.stroke();
      ctx.strokeStyle = '#2f8f3a';
      ctx.lineWidth = 13;
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.9;
        ctx.beginPath();
        ctx.moveTo(96, canvasHeight - 190);
        ctx.quadraticCurveTo(
          96 + Math.cos(angle) * 40,
          canvasHeight - 216 + Math.sin(angle) * 24,
          96 + Math.cos(angle) * 70,
          canvasHeight - 180 + Math.sin(angle) * 40,
        );
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(16,40,80,.88)';
      ctx.fillRect(150, canvasHeight - 66, canvasWidth - 150, 66);
      ctx.fillStyle = '#fff';
      ctx.font = '900 40px Arial,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ВИД ИЗ ВАШИХ ОКОН', (canvasWidth + 150) / 2, canvasHeight - 20, canvasWidth - 180);
    });
    const billboardBone = createPropBone(stage, (painter) => {
      painter.box(0, 0, -0.05, 4.9, 2.95, 0.08, white);
      for (const side of [-1, 1]) {
        painter.box(side * 1.9, -0.5, -0.05, 0.12, 0.55, 0.12, woodBrown);
      }
    });
    stage.panel(
      {
        bone: billboardBone,
        y: 0.07,
        z: 0,
      },
      4.75,
      2.8,
      viewTexture,
    );
    addSignPanel(
      stage,
      {
        x: -5.3,
        y: 1.5,
        z: -1.6,
      },
      2.9,
      1.15,
      `ZALIV VIEW
RESIDENCE`,
      {
        background: '#12304a',
        textColor: '#ffe9b0',
        edge: '#ffe9b0',
      },
    );
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(-5.3 + side * 1.1, 0, -1.68, 0.1, 1.6, 0.1, dark);
      }
      painter.box(-5.3, 1.48, -1.66, 3, 1.2, 0.06, dark);
    });
    stage.solid(-5.3, -1.6, 1.2);
    const realtor = stage.man({
      rightHandPose: 1,
      isFemale: 1,
      height: 1.7,
      top: '#e8e6e0',
      skirt: 1,
      skirtc: '#12304a',
      legs: '#c9a58a',
      shoes: '#c4291f',
      hair: '#5a2a16',
      long: 1,
      solid: false,
    });
    const buyer = stage.man({
      x: -3.2,
      z: 2.1,
      a: 150,
      top: '#4f9fe8',
      pants: '#a08a68',
      hair: '#3a2a1e',
      solid: false,
    });
    const buyerWife = stage.man({
      x: -2.5,
      z: 2.35,
      a: 155,
      isFemale: 1,
      long: 1,
      top: '#f2be2c',
      pants: '#2b3a55',
      hair: '#23262e',
      solid: false,
    });
    const clicker = createPropBone(stage, (painter) => {
      painter.box(0, -0.04, 0, 0.07, 0.18, 0.04, dark);
      painter.box(0, 0.1, 0.01, 0.04, 0.03, 0.04, [1, 0.1, 0.05, 0.95]);
    });
    const brochure = createPropBone(stage, (painter) => {
      painter.box(0, 0, 0, 0.3, 0.4, 0.015, paperWhite);
      for (let i = 0; i < 5; i++) {
        painter.box(0, 0.1 + i * 0.05, 0.01, 0.22, 0.015, 0.002, linearColor('#6a6a70'));
      }
    });
    const dustPuffs = createPuffCloud(stage, 14, '#a89f90');
    const fallingLeaves = Array.from(
      {
        length: 14,
      },
      (unused, i) =>
        createPropBone(stage, (painter) => painter.box(0, 0, 0, 0.13, 0.01, 0.08, linearColor(['#d8932a', '#7a8f3a', '#c4562a'][i % 3]))),
    );
    const panoramaViewBubble = createThoughtSign(
      stage,
      `\u041F\u0430\u043D\u043E\u0440\u0430\u043C\u043D\u044B\u0439 \u0432\u0438\u0434
\u043D\u0430 \u0437\u0430\u043B\u0438\u0432!`,
      2.8,
    );
    const itsChimneyBubble = createThoughtSign(
      stage,
      `\u042D\u0442\u043E \u0436\u0435
\u0442\u0440\u0443\u0431\u0430!`,
      2.1,
    );
    const itsLighthouseBubble = createThoughtSign(stage, 'Это маяк!', 2.2);
    const takeItBubble = createThoughtSign(stage, 'Берём!', 1.8);
    const fireCue = createCueTrigger();
    const clickerGrip = handPoses.grip(0, [-0.25, 1.14, 0.3], [0.1, 0.5, 0.85], [1, 0.1, 0]);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 34;
        const elapsed = Math.max(0, time);
        const fall = clock < 8.4 ? 0 : clampUnit((clock - 8.4) / 0.95);
        const fallAngle =
          90 * fall * fall + (fall >= 1 && clock < 10.2 ? -5 * Math.exp(-(clock - 9.35) * 5) * Math.abs(Math.sin((clock - 9.35) * 13)) : 0);
        const raiseBack = smoothStepPose(clock, 29, 32.6);
        const billboardAngle = Math.max(0, fallAngle * (1 - raiseBack));
        const wobble = clock > 5.8 && clock < 8.4 ? (clock - 5.8) * 1.5 * Math.sin(clock * 9) : 0;
        fireCue(clock, 'f', 9.35, () => withNearbyAudio(stage, (sound) => sound.bump(1)));
        placeBone(billboardBone, 1.2, lerp(0.55, 0.12, fall * fall * (1 - raiseBack)), -1, 0, billboardAngle + wobble);
        dustPuffs.forEach((puff, i) => {
          const age = clock - 9.3;
          if (age < 0 || age > 1.7) {
            hideBone(puff);
          } else {
            placeBone(
              puff,
              1.2 + (i / 13 - 0.5) * 5.6 * (1 + 0.2 * age),
              0.15 + 0.35 * age,
              2.1 + 0.9 * age * ((i % 3) - 0.3),
              0,
              0,
              0,
              (0.1 + 0.34 * age) * (1 - age / 1.7),
            );
          }
        });
        fallingLeaves.forEach((leaf, i) => {
          const t = (clock - 5.6 - i * 0.22) / 2.4;
          if (t < 0 || t > 1) {
            hideBone(leaf);
          } else {
            placeBone(leaf, -7 + 14 * t, 1 + 0.18 * i + 0.5 * Math.sin(t * 9 + i), 1.6 - 0.4 * (i % 4), clock * 300, clock * 200, 40);
          }
        });
        smokePuffs.forEach((smokePuff, i) => {
          const t = (elapsed * 0.105 + i / 26) % 1;
          placeBone(
            smokePuff,
            1.2 + 5.2 * t * t + 0.25 * Math.sin(i * 3),
            chimneyHeight + 0.3 + 5.2 * t,
            -5.6 + 0.3 * Math.sin(i * 5),
            i * 50,
            0,
            0,
            (0.45 + 1.35 * t) * (1 - Math.pow(t, 5)),
          );
        });
        const beaconGlow = smoothStepPose(clock, 17.4, 18) * (1 - smoothStepPose(clock, 28.2, 29));
        if (beaconGlow > 0.02) {
          placeBone(beaconBone, 1.2, chimneyHeight + 0.7 * beaconGlow, -5.6, 0, 0, 0, beaconGlow);
          beamBone.set({
            x: 1.2,
            y: chimneyHeight + 0.7,
            z: -5.6,
            a: clock * 95,
            scale: beaconGlow,
          });
        } else {
          hideBone(beaconBone);
          hideBone(beamBone);
        }
        const presenting = getShowWindow(clock, 1, 5.6);
        const clicking = getShowWindow(clock, 15.6, 18.4);
        const persuading = getShowWindow(clock, 17.6, 23);
        walkRoute(
          realtor,
          clock,
          [
            [0, -1.6, -0.35, -40],
            [9.6, -1.6, -0.35, -40],
            [28.8, -1.6, -0.35, -40],
            [29.6, -1.7, 0.6, 90],
            [32.8, -1.7, 0.6, 90],
            [33.6, -1.6, -0.35, -40],
          ],
          presenting > 0.1 || (persuading > 0.1 && clicking < 0.1)
            ? {
                ...relaxPose,
                leftGrip: mirrorGrip(
                  presenting > 0.1
                    ? handPoses.showHand
                    : {
                        ...handPoses.showHand,
                        handPoint: [-0.34, 1.52, 0.42],
                        fingerDirection: [-0.4, 0.7, 0.8],
                      },
                ),
                rightGrip: presenting > 0.1 ? handPoses.handOnHip : clickerGrip,
                head: [-6, 0, 0],
              }
            : clock > 9.4 && clock < 13
              ? {
                  ...relaxPose,
                  ...handsOnHead,
                  head: [0, 60, 0],
                }
              : clicking > 0.1
                ? {
                    ...relaxPose,
                    rightGrip: handPoses.grip(0, [-0.24, 1.48, 0.46], [-0.1, 0.45, 0.9], [1, 0.1, 0.05]),
                    leftGrip: mirrorGrip(handPoses.handOnHip),
                    head: [-14, 50, 0],
                  }
                : clock > 29.4 && clock < 33
                  ? {
                      ...relaxPose,
                      ...bothHands(handPoses.stopHand),
                      torso: [14, 0, 0],
                    }
                  : clock > 13 && clock < 28
                    ? {
                        ...relaxPose,
                        rightGrip: clickerGrip,
                        leftGrip: mirrorGrip(handPoses.handOnHip),
                      }
                    : {
                        ...relaxPose,
                        ...carryHands,
                      },
        );
        const rightHand = realtor.hand('R');
        if (clock > 13 && clock < 28) {
          attachToHand(clicker, realtor, 0, 90, 0, 0, 0.03);
        } else {
          hideBone(clicker);
        }
        const hop = clock > 9.3 && clock < 9.9 ? 0.22 * Math.sin(((clock - 9.3) / 0.6) * Math.PI) : 0;
        const admiring = getShowWindow(clock, 10.6, 14.6);
        const cheering = getShowWindow(clock, 23.2, 28);
        buyer.at(-3.2 - 0.5 * hop, 2.1 + 0 + 0.6 * smoothStepPose(clock, 9, 9.4), 155, hop).pose(
          admiring > 0.1
            ? {
                ...relaxPose,
                rightGrip: {
                  handPoint: [-0.22, 1.66, 0.5],
                  fingerDirection: [-0.05, 0.55, 0.9],
                  palmNormal: [0.8, -0.4, 0],
                  elbowDirection: [-0.6, -1, -0.2],
                },
                leftGrip: mirrorGrip(handPoses.handOnHip),
                head: [-26, 0, 0],
                torso: [-8, 0, 0],
              }
            : cheering > 0.1
              ? {
                  ...relaxPose,
                  leftArm: [164, 24, 0],
                  rightArm: [164, 24, 0],
                  leftElbow: 20,
                  rightElbow: 20,
                  leftKnee: 20 * Math.abs(Math.sin(clock * 7)),
                  rightKnee: 20 * Math.abs(Math.sin(clock * 7)),
                }
              : {
                  ...relaxPose,
                  ...carryHands,
                  head: [clock > 18 ? -24 : -6, 0, 8 * Math.sin(clock * 0.8)],
                },
        );
        buyerWife.at(-2.5 - 0.5 * hop, 2.3 + 0.6 * smoothStepPose(clock, 9, 9.4), 170, hop).pose(
          admiring > 0.1
            ? {
                ...relaxPose,
                ...bothHands(handPoses.handOnCheek),
                head: [-24, 0, 0],
              }
            : cheering > 0.1
              ? {
                  ...relaxPose,
                  leftArm: [164, 24, 0],
                  rightArm: [164, 24, 0],
                  leftElbow: 20,
                  rightElbow: 20,
                  leftKnee: 20 * Math.abs(Math.cos(clock * 7)),
                  rightKnee: 20 * Math.abs(Math.cos(clock * 7)),
                }
              : {
                  ...relaxPose,
                  rightGrip: handPoses.handOnChin,
                  leftGrip: handPoses.crossedArmLeft,
                  head: [clock > 18 ? -24 : -8, 0, -8 * Math.sin(clock * 0.9)],
                },
        );
        hideBone(brochure);
        panoramaViewBubble.show(-1.6, 2.05, -0.2, getShowWindow(clock, 1.2, 5.4));
        itsChimneyBubble.show(-3.1, 2.05, 2.4, getShowWindow(clock, 10.4, 14.2));
        itsLighthouseBubble.show(-1.6, 2.05, -0.2, getShowWindow(clock, 18.2, 22.6));
        takeItBubble.show(-2.8, 2.2, 2.5, getShowWindow(clock, 23.4, 27.4));
      },
    };
  },
};

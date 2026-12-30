// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { IRON_BLACK, PAINT_WHITE, addPropSet, addSceneProp, cityScenesState, hashNoise, shrugPose, walkRoute } from './kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { fract } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const solnceScene: Scene = {
  id: 'solnce',
  title: 'Сеанс солнца в планетарии',
  words: ['планетарий', 'солнце', 'загар', 'очередь', 'александровский парк', 'петроградка'],
  x: -218.6,
  y: 1762.4,
  yaw: 162,
  cameraView: [0, 8.2, 0, -1, 6],
  clear: 6,
  near: 34,
  note: 'Александровский парк, планетарий. Сеанс «Солнце» идёт сорок минут, многие берут абонемент.',
  build(scene) {
    const wallSand = linearColor('#e8dcc0');
    const wallNavy = linearColor('#1f2f6a');
    const paleSkin = '#f0dcd0';
    const tanSkin = '#a8501c';
    scene.mesh(
      {
        z: -0.5,
      },
      (painter) => {
        painter.box(0, 3.6, 0, 6.4, 0.9, 0.5, wallNavy);
        painter.box(-2.35, 0, 0, 1.7, 3.7, 0.4, wallSand);
        painter.box(2.35, 0, 0, 1.7, 3.7, 0.4, wallSand);
        painter.box(0, 2.75, 0, 3.1, 0.9, 0.4, wallSand);
        painter.box(0, 0, -0.16, 3.1, 2.8, 0.05, [1, 0.74, 0.2, 0.95]);
        for (const side of [-1, 1]) {
          painter.box(side * 1.52, 0, 0.18, 0.1, 2.8, 0.12, linearColor('#d8a13a', 0.1));
        }
        addSphereShape(painter, 0, 4.45, -0.85, 1.8, wallNavy, 18, 1, 1, 0.32);
        for (let i = 0; i < 22; i++) {
          const angle = i * 2.4;
          const starElevation = 0.25 + hashNoise(i) * 1.1;
          addSphereShape(
            painter,
            Math.cos(angle) * Math.cos(starElevation) * 1.7,
            4.45 + Math.sin(starElevation) * 1.8,
            -0.83 + Math.abs(Math.sin(angle) * Math.cos(starElevation)) * 0.58,
            0.05,
            [1, 0.95, 0.6, 0.95],
            4,
          );
        }
      },
    );
    addSignPanel(
      scene,
      {
        y: 3.72,
        z: -0.23,
        glow: 0.7,
      },
      6.1,
      0.68,
      'ПЛАНЕТАРИЙ. СЕАНС «СОЛНЦЕ»',
      {
        background: '#1f2f6a',
        textColor: '#ffd84a',
      },
    );
    scene.panel(
      {
        x: -2.35,
        y: 0.95,
        z: -0.28,
      },
      1.35,
      1.7,
      scene.paintTexture(270, 340, (ctx, width: number, height: number) => {
        ctx.scale(width / 400, height / 504);
        width = 400;
        height = 504;
        ctx.fillStyle = '#f2701a';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#ffd84a';
        ctx.beginPath();
        ctx.arc(width / 2, 190, 92, 0, 7);
        ctx.fill();
        for (let i = 0; i < 12; i++) {
          ctx.save();
          ctx.translate(width / 2, 190);
          ctx.rotate((i * Math.PI) / 6);
          ctx.fillRect(-8, -150, 16, 44);
          ctx.restore();
        }
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '900 52px Arial';
        ctx.fillText('ЕДИНСТВЕННОЕ', width / 2, 390, 370);
        ctx.fillText('В ГОРОДЕ', width / 2, 455, 370);
      }),
    );
    const paleVisitors = ([
      ['#5a6a7a', 0],
      ['#4a5560', 1],
      ['#6a5a6a', 0],
    ] as [string, number][]).map(([color, isFemale]) =>
      scene.man({
        isFemale,
        long: 1,
        top: color,
        coat: 1,
        skin: paleSkin,
        pants: '#2a2d36',
        hat: 'hood',
        hatc: color,
        solid: false,
        height: isFemale ? 1.66 : 1.78,
      }),
    );
    const tannedVisitors = ([
      ['#f2c21a', 0, '#2f8fd8'],
      ['#e0307a', 1, '#e0307a'],
      ['#3fae5a', 0, '#f2701a'],
    ] as [string, number, string][]).map(([color, isFemale, pantsColor]) =>
      scene.man({
        isFemale,
        long: 1,
        top: isFemale ? color : tanSkin,
        sleeve: 0,
        skin: tanSkin,
        pants: isFemale ? tanSkin : pantsColor,
        legs: tanSkin,
        skirt: isFemale ? 1 : 0,
        skirtc: color,
        hair: isFemale ? '#e8c86a' : '#2a1a12',
        solid: false,
        shoes: '#f4f4f2',
        height: isFemale ? 1.66 : 1.78,
      }),
    );
    tannedVisitors.forEach((sunbather) =>
      scene.mesh(
        {
          man: sunbather,
          hold: 'head',
        },
        (painter) => {
          for (const side of [-1, 1]) {
            painter.box(side * 0.036, -0.02, 0.103, 0.056, 0.036, 0.012, IRON_BLACK);
          }
          painter.box(0, 0, 0.103, 0.12, 0.01, 0.012, IRON_BLACK);
        },
      ),
    );
    const swimRings = tannedVisitors.map((unused, i) =>
      addSceneProp(scene, (painter) => {
        const points = [];
        for (let i = 0; i <= 16; i++) {
          const angle = (i / 16) * 2 * Math.PI;
          points.push([Math.cos(angle) * 0.36, 0, Math.sin(angle) * 0.33]);
        }
        addTubePath(painter, points, 0.115, linearColor(['#e0304a', '#ffffff', '#2f8fd8'][i]), 8);
        for (let i2 = 0; i2 < 4; i2++) {
          const angle = (i2 * Math.PI) / 2 + 0.4;
          addSphereShape(
            painter,
            Math.cos(angle) * 0.37,
            0,
            Math.sin(angle) * 0.34,
            0.125,
            linearColor(['#ffffff', '#f2c21a', '#ffffff'][i]),
            7,
          );
        }
      }),
    );
    const ticketLady = scene.man({
      x: 2.45,
      z: 0.6,
      a: -30,
      isFemale: 1,
      height: 1.6,
      top: '#8a2a3a',
      coat: 1,
      skirt: 1,
      hair: '#d8d4cc',
      fat: 0.6,
    });
    const charredMan = scene.man({
      x: 0,
      z: -60,
      top: '#0e0e10',
      pants: '#101012',
      skin: '#161416',
      hair: '#0a0a0a',
      shoes: '#0a0a0a',
      solid: false,
    });
    scene.mesh(
      {
        man: charredMan,
        hold: 'head',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.031, -0.005, 0.098, 0.019, PAINT_WHITE, 6);
        }
        for (let i = 0; i < 7; i++) {
          addTubePath(
            painter,
            [
              [(i - 3) * 0.02, 0.08, -0.01],
              [(i - 3) * 0.055, 0.22 + 0.03 * (i % 2), -0.04],
            ],
            [0.02, 0.004],
            IRON_BLACK,
            4,
          );
        }
      },
    );
    const smoke = addPropSet(scene, 8, (painter) => addSphereShape(painter, 0, 0, 0, 0.16, linearColor('#c8c8c6'), 7));
    const sunRays = addPropSet(scene, 7, (painter, i) => painter.box(0, 0.7, 0, 0.07, 1.3, 0.02, [1, 0.8, 0.25, 0.95]));
    const isItRealBubble = createThoughtSign(scene, 'А оно настоящее?', 2.6);
    const betterBubble = createThoughtSign(scene, 'Лучше настоящего!', 2.7);
    const oneMoreBubble = createThoughtSign(scene, 'Ещё билетик!', 2.2);
    const overdoneBubble = createThoughtSign(scene, 'Пересидел', 2);
    const creamBubble = createThoughtSign(scene, 'Крем надо брать', 2.5);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 24);
        const time = Math.max(0, sceneTime);
        paleVisitors.forEach((visitor, i) => {
          const delay = i * 5.2;
          const cycleTime = (((time - delay) % 15.6) + 15.6) % 15.6;
          const enterRoute = [
            [0, -5.6, 1.6],
            [2.6, -1.6, 1.3],
            [3.6, -0.8, 0.9, 150],
            [4.4, -0.8, 0.9, 150],
            [5.6, -0.55, -0.62],
          ];
          if (!(cycleTime < 5.6 && !(time > 16.5 && i != 1 && cycleTime < 0.5))) {
            visitor.at(-60, 0, 0);
            visitor.y = -9;
            visitor.pose('stand');
            return;
          }
          visitor.y = 0;
          walkRoute(
            visitor,
            cycleTime,
            enterRoute,
            {
              ...namedPoses.crossed,
              torso: [8, Math.sin(time * 38) * 1.2, 0],
            },
            {
              carry: {
                ...namedPoses.crossed,
                torso: [12, 0, 0],
                head: [10, 0, 0],
              },
              strideAmount: 0.7,
            },
          );
        });
        tannedVisitors.forEach((visitor, i) => {
          const delay = 3 + i * 5.2;
          const cycleTime = (((time - delay) % 15.6) + 15.6) % 15.6;
          const leaveRoute = [
            [0, 0.6, -0.62],
            [1.2, 0.8, 1.1, 10],
            [3.4, 0.8, 1.1, 10],
            [6.6, 5.8, 1.9],
          ];
          if (!(cycleTime < 6.6 && time > 0.4)) {
            visitor.at(60, 0, 0);
            visitor.y = -9;
            visitor.pose('stand');
            swimRings[i].set(HIDDEN_PLACE);
            return;
          }
          visitor.y = 0;
          walkRoute(
            visitor,
            cycleTime,
            leaveRoute,
            {
              ...namedPoses.hands,
              leftArm: [166, 24 + 10 * Math.sin(time * 6), 0],
              rightArm: [166, 24 - 10 * Math.sin(time * 6), 0],
            },
            {
              carry: {
                ...namedPoses.relax,
                leftArm: [24, 34, 0],
                rightArm: [24, 34, 0],
                leftElbow: 30,
                rightElbow: 30,
                torso: [-4, 8 * Math.sin(time * 6), 0],
              },
              strideAmount: 1,
            },
          );
          swimRings[i].set({
            x: visitor.x,
            y: 0.98,
            z: visitor.z,
            a: -visitor.a,
            roll: 5 * Math.sin(time * 7),
          });
        });
        const charredTime = time - 17.6;
        if (charredTime > 0 && charredTime < 6.2) {
          charredMan.y = 0;
          walkRoute(
            charredMan,
            charredTime,
            [
              [0, 0.2, -0.62],
              [1.4, -0.1, 1.3, 0],
              [4.2, -0.1, 1.3, 0],
              [6.2, -5, 1.8],
            ],
            {
              ...namedPoses.stand,
              leftArm: [4, 28, 0],
              rightArm: [4, 28, 0],
              head: [0, 14 * Math.sin(time * 1.6), 0],
            },
            {
              strideAmount: 0.6,
              carry: {
                ...namedPoses.stand,
                leftArm: [4, 28, 0],
                rightArm: [4, 28, 0],
              },
            },
          );
          smoke.forEach((puff, i) => {
            const progress = fract(time * 0.7 + i / 8);
            puff.set({
              x: charredMan.x + 0.12 * Math.sin(i * 3),
              y: 1.75 + progress * 1.5,
              z: charredMan.z,
              scale: (0.4 + progress * 1.5) * (1 - progress) + 0.01,
            });
          });
        } else {
          charredMan.at(0, -60, 0);
          charredMan.y = -9;
          charredMan.pose('stand');
          smoke.forEach((puff) => puff.set(HIDDEN_PLACE));
        }
        ticketLady
          .at(2.45, 0.7, charredTime > 0 && charredTime < 5 ? -60 : -25 + 10 * Math.sin(time))
          .pose(
            charredTime > 1 && charredTime < 5
              ? shrugPose
              : composePose(
                  'relax',
                  handPoses.shiftGrip(handPoses.showHand, 0, 0.06 * Math.sin(time * 3), 0),
                  handPoses.toLeftHand(handPoses.handOnHip),
                ),
          );
        sunRays.forEach((ray, i) => {
          const angle = (i - 3) * 19 + 4 * Math.sin(time * 1.3);
          ray.set({
            x: 0,
            y: 5.6,
            z: -1.1,
            roll: angle,
            scale: [1.2, 1 + 0.14 * Math.sin(time * 4 + i), 1],
          });
        });
        isItRealBubble.show(-0.9, 2.15, 1.2, Math.max(rampUpDown(time, 3.4, 3.6, 4.7, 4.9)));
        betterBubble.show(0.45, 2, 1.3, rampUpDown(time, 5, 5.3, 7.2, 7.5));
        oneMoreBubble.show(2.4, 2, 0.9, rampUpDown(time, 9, 9.3, 11.6, 11.9));
        overdoneBubble.show(-0.1, 2.35, 1.4, rampUpDown(time, 19.2, 19.5, 21.8, 22.1));
        creamBubble.show(2.4, 2, 0.9, rampUpDown(time, 20.6, 20.9, 23.2, 23.5));
      },
    };
  },
};

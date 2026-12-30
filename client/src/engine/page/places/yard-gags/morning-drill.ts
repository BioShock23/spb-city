import { HIDDEN_PLACE, addSphereShape, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  inkBlack,
  metalGrey,
  placeBone,
  relaxPose,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

/** сценка «Дрель в восемь утра»: подъезд отвечает оркестром кастрюль */
export const morningDrillGag: Scene = {
  id: 'drel',
  title: 'Дрель в восемь утра',
  words: 'дрель сосед перфоратор ремонт кастрюли оркестр батарея',
  x: 130.91,
  y: -8660.63,
  yaw: 178.5,
  clear: 9,
  near: 50,
  r: 34,
  see: 260,
  cameraView: [0, 11.5, 0, 0, 13],
  note: 'Воскресенье, восемь утра. Сосед начал один, закончили всем подъездом',
  build(stage) {
    const wallSand = linearColor('#c9b48f');
    const wallBrick = linearColor('#b98a62');
    const trimGrey = linearColor('#6f7674');
    const frameWhite = linearColor('#f0efe9');
    const unusedDark = linearColor('#1c1712');
    const paneShade = [0.42, 0.27, 0.12, 0.62];
    const windowWidth = 1.55;
    const windowHeight = 1.5;
    const floorHeights = [0.35, 3.15, 5.95];
    const windowColumns = [-3.1, 0, 3.1];
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 4.72, 0, -1.15, 0.16, 8.8, 2.1, wallSand);
      }
      painter.box(0, 0, -1.1, 9.4, 0.2, 2, trimGrey);
      for (let floor = 0; floor < 3; floor++) {
        const floorY = floorHeights[floor];
        painter.box(0, floorY + 2.55, -1.2, 9.3, 0.12, 1.9, trimGrey);
        painter.box(0, floorY - 0.35, -0.12, 9.6, 1.22, 0.26, floor % 2 ? wallBrick : wallSand);
        painter.box(0, floorY + 0.9 + windowHeight - 0.03, -0.12, 9.6, 0.46, 0.26, floor % 2 ? wallBrick : wallSand);
        for (const pierX of [-4.32, -1.55, 1.55, 4.32]) {
          painter.box(pierX, floorY + 0.87, -0.12, Math.abs(pierX) > 4 ? 0.96 : 1.56, windowHeight, 0.26, floor % 2 ? wallBrick : wallSand);
        }
        painter.box(0, floorY - 0.37, 0.015, 9.6, 0.05, 0.02, trimGrey);
        for (const windowX of windowColumns) {
          painter.box(windowX, floorY + 0.84, 0.1, windowWidth + 0.12, 0.05, 0.3, frameWhite);
          for (const side of [-1, 1]) {
            painter.box(windowX + (side * windowWidth) / 2, floorY + 0.87, 0, 0.07, windowHeight, 0.1, frameWhite);
          }
          painter.box(windowX, floorY + 0.87 + windowHeight - 0.06, 0, windowWidth, 0.07, 0.1, frameWhite);
          painter.box(
            windowX,
            floorY + 0.6,
            -0.72,
            windowWidth + 0.6,
            2,
            0.05,
            linearColor(['#7a5a3a', '#5a6a4a', '#6a4a5a'][(floor + ((windowX > 0) as unknown as number) + ((windowX < 0) as unknown as number) * 2) % 3]),
          );
        }
      }
      for (const x of [-1.55, 1.55]) {
        painter.box(x, 0, 0.015, 0.05, 8.9, 0.02, trimGrey);
      }
      painter.box(0, 8.8, -1.05, 9.9, 0.16, 2.4, trimGrey);
    });
    const flats: number[][] = [];
    for (let floor = 0; floor < 3; floor++) {
      for (const windowX of windowColumns) {
        flats.push([windowX, floorHeights[floor]]);
      }
    }
    const drillFlat = 3;
    const windowSashes = flats.map(([x, y]) =>
      [1, -1].map((side) =>
        createPropBone(stage, (painter) => {
          painter.box((side * windowWidth) / 4, 0, 0, windowWidth / 2 - 0.05, 0.05, 0.05, frameWhite);
          painter.box((side * windowWidth) / 4, windowHeight - 0.13, 0, windowWidth / 2 - 0.05, 0.05, 0.05, frameWhite);
          for (const stileX of [0.02, windowWidth / 2 - 0.05]) {
            painter.box(side * stileX, 0, 0, 0.05, windowHeight - 0.08, 0.05, frameWhite);
          }
          painter.box((side * windowWidth) / 4, 0.05, 0, windowWidth / 2 - 0.1, windowHeight - 0.18, 0.012, linearColor('#9fb8c4', 0.3));
        }),
      ),
    );
    const darkPanes = flats.map(([x, y]) =>
      createPropBone(stage, (painter) => painter.box(x, y + 0.62, -0.68, windowWidth + 0.5, 1.95, 0.03, paneShade)),
    );
    const residentLooks: [string, number, number][] = [
      ['#e8e6e0', 0, 0.6],
      ['#d8a0b0', 1, 0.3],
      ['#5a8fb0', 0, 0],
      ['#eceae4', 0, 0.4],
      ['#c4392a', 1, 0.6],
      ['#6a8f3a', 0, 0.8],
      ['#f2be2c', 1, 0],
      ['#7a4fb0', 0, 0],
      ['#2f8f8a', 1, 0.4],
    ];
    const residents = flats.map(([x, y], i) =>
      stage.man({
        x,
        z: -0.36,
        y,
        lite: i != drillFlat && i != 4,
        top: residentLooks[i][0],
        isFemale: residentLooks[i][1],
        fat: residentLooks[i][2],
        sleeve: i % 2 ? undefined : 0,
        height: residentLooks[i][1] ? 1.64 : 1.78,
        hair: ['#3a2a1e', '#c4562a', '#23262e', '#7a4a22', '#e6e4de', '#8a8a8a', '#d9b45a', '#23262e', '#b9b6b0'][i],
        bald: i == 5,
        beard: i == 2 || i == 5,
        long: i == 6,
        solid: false,
        pose: {
          ...relaxPose,
          free: 1,
        },
      }),
    );
    const pots = flats.map((flat, i) =>
      createPropBone(stage, (painter) => {
        const potColor = linearColor(
          ['#c9d2d4', '#c4291f', '#4a90c0', '#000000', '#e0913a', '#c9d2d4', '#3a3b3e', '#c9d2d4', '#6fb04a'][i],
          0.14,
        );
        if (i != drillFlat) {
          if (i % 3 == 2) {
            painter.loft(
              [-0.02, 0.02].map((z) =>
                Array.from(
                  {
                    length: 14,
                  },
                  (unused, i) => [Math.cos(i * 0.449) * 0.18, Math.sin(i * 0.449) * 0.18, z],
                ),
              ),
              potColor,
              1,
            );
            painter.box(0, -0.42, 0, 0.05, 0.26, 0.03, inkBlack);
          } else {
            painter.cylinder(
              0,
              -0.13,
              0,
              [
                [0, 0],
                [0.17, 0],
                [0.18, 0.24],
                [0.19, 0.25],
                [0.16, 0.24],
                [0.15, 0.03],
                [0, 0.03],
              ],
              potColor,
              12,
            );
            for (const side of [-1, 1]) {
              painter.box(side * 0.21, 0.05, 0, 0.08, 0.03, 0.05, inkBlack);
            }
          }
        }
      }),
    );
    const ladles = flats.map((flat, i) =>
      i == drillFlat
        ? 0
        : createPropBone(stage, (painter) => {
            painter.cylinder(
              0,
              -0.05,
              0,
              [
                [0.012, 0],
                [0.012, 0.3],
              ],
              i % 2 ? woodBrown : metalGrey,
              5,
            );
            addSphereShape(painter, 0, 0.3, 0, 0.045, i % 2 ? woodBrown : metalGrey, 6);
          }),
    );
    const drill = createPropBone(stage, (painter) => {
      const drillGreen = linearColor('#1f8f6a', 0.12);
      painter.box(0, -0.05, 0.12, 0.1, 0.13, 0.3, drillGreen);
      painter.box(0, -0.22, 0.02, 0.07, 0.2, 0.09, inkBlack);
      painter.cylinder(0, 0, 0, [[0, 0]], inkBlack, 4);
      painter.loft(
        [
          [0.27, 0.035],
          [0.36, 0.022],
        ].map(([z, radius]) =>
          Array.from(
            {
              length: 8,
            },
            (unused, i) => [Math.cos(i * 0.785) * radius, 0.015 + Math.sin(i * 0.785) * radius, z],
          ),
        ),
        metalGrey,
        1,
      );
      painter.box(0, 0.008, 0.5, 0.016, 0.016, 0.3, metalGrey);
    });
    const plasterDust = createPuffCloud(stage, 16, '#d8d2c4');
    const noteTextures = ['♪', '♫'].map((glyph) =>
      stage.paintTexture(90, 90, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.font = '900 84px Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#17181a';
        ctx.strokeText(glyph, canvasWidth / 2, 74);
        ctx.fillStyle = '#ffe36b';
        ctx.fillText(glyph, canvasWidth / 2, 74);
      }),
    );
    const noteBones = Array.from(
      {
        length: 12,
      },
      (unused, i) => {
        const bone = stage.bone(HIDDEN_PLACE);
        stage.panel(
          {
            bone,
            glow: 2,
            two: 1,
          },
          0.55,
          0.55,
          noteTextures[i % 2],
        );
        return bone;
      },
    );
    const drillBubble = createThoughtSign(stage, 'ДР-Р-Р-Р!', 2.4);
    const eightAmBubble = createThoughtSign(stage, 'Восемь утра!', 2.3);
    const countInBubble = createThoughtSign(stage, 'И-и… раз!', 2);
    const encoreBubble = createThoughtSign(stage, 'Бис!', 1.4);
    const fireCue = createCueTrigger();
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 32;
        const unusedClock = clock;
        const isOrchestra = clock > 10.4 && clock < 25.6;
        const beatLength = 0.5;
        const beats = (clock - 10.4) / beatLength;
        const drillRhythm = [
          [0, 0.45],
          [2, 0.45],
          [3, 0.2],
          [3.5, 0.2],
        ];
        const barBeat = beats % 4;
        const isDrilling =
          clock < 7 || (isOrchestra && drillRhythm.some(([start, duration]) => barBeat >= start && barBeat < start + duration * 1.6));
        for (let i = 0; i < 12; i++) {
          fireCue(clock, 'b' + i, 10.4 + i * 1, () => withNearbyAudio(stage, (sound) => sound.bump(0.45)));
        }
        const openTimes = [2.4, 3.6, 4.8, 0, 2, 5.4, 4.2, 3, 5.9];
        flats.forEach(([x, y], i) => {
          const openness =
            i == drillFlat
              ? 1
              : smoothStepPose(clock, openTimes[i] + 0.6, openTimes[i] + 1.1) * (1 - smoothStepPose(clock, 29.4 + 0.15 * i, 30 + 0.15 * i));
          if (openness > 0.02) {
            placeBone(darkPanes[i], 0, 0, 0);
          } else {
            hideBone(darkPanes[i]);
          }
          windowSashes[i].forEach((sash, i) =>
            placeBone(sash, x + (i ? 1 : -1) * (windowWidth / 2 - 0.04), y + 0.93, 0.06, (i ? -1 : 1) * -openness * 105),
          );
          const resident = residents[i];
          const strike = isOrchestra ? Math.pow(Math.abs(Math.cos(((beats + (i % 3 == 1 ? 0.5 : 0)) * Math.PI) % Math.PI)), 3) : 0;
          const isOut = openness > 0.3;
          if (i == drillFlat) {
            const shake = isDrilling ? 0.02 * Math.sin(clock * 95) : 0;
            resident.at(x + 0.2 + shake, -0.42, -58, y + 0.16).pose({
              ...relaxPose,
              free: 1,
              torso: [24, 0, 0],
              rightArm: [80 + (isDrilling ? 3 * Math.sin(clock * 80) : 0), -6, 0],
              leftArm: [70, -18, 0],
              rightElbow: 16,
              leftElbow: 30,
              head: [-6, isOrchestra ? 20 * Math.sin(clock * 3) : clock > 7 && clock < 10.4 ? 40 : 0, 0],
            });
            const rightHand = resident.hand('R');
            placeBone(drill, rightHand.x - 0.02, rightHand.y + 0.05, rightHand.z, -70, -4 + shake * 200);
          } else {
            resident.at(x, lerp(-0.62, -0.3, openness), 0, isOut ? y : -30).pose(
              i == 4 && !isOrchestra
                ? {
                    ...relaxPose,
                    free: 1,
                    rightArm: [clock > 8.4 && clock < 10.4 ? 150 : 120 + 20 * Math.sin(clock * 10), 12, 0],
                    rightElbow: 30,
                    leftArm: [62, 0, 0],
                    leftElbow: 40,
                    torso: [14, 0, 0],
                  }
                : {
                    ...relaxPose,
                    free: 1,
                    torso: [8 + 6 * strike, isOrchestra ? 10 * Math.sin(clock * Math.PI) : 0, 0],
                    head: [14 * strike, 0, 0],
                    leftArm: [88, 6, 0],
                    leftElbow: 30,
                    rightArm: [lerp(128, 84, strike), lerp(24, 0, strike), 0],
                    rightElbow: lerp(60, 36, strike),
                  },
            );
            if (!isOut) {
              hideBone(pots[i]);
              hideBone(ladles[i] as Bone);
              return;
            }
            const leftHand = resident.hand('L');
            const rightHand = resident.hand('R');
            placeBone(pots[i], leftHand.x - 0.02, leftHand.y + 0.1, leftHand.z + 0.04, 0, i % 3 == 2 ? -10 : 62);
            placeBone(ladles[i] as Bone, rightHand.x, rightHand.y, rightHand.z, 0, lerp(-20, 75, strike), 20);
          }
        });
        plasterDust.forEach((dust, i) => {
          const age = (clock * 1.3 + i / 16) % 1;
          const drillSpot = flats[drillFlat];
          if (isDrilling) {
            placeBone(
              dust,
              drillSpot[0] - 0.95 - 0.5 * age * ((i % 3) - 0.4),
              drillSpot[1] + 1.45 - 0.9 * age * age + 0.3 * age * (i % 2),
              0.12 + 0.9 * age,
              0,
              0,
              0,
              (0.05 + 0.22 * age) * (1 - age * age),
            );
          } else {
            hideBone(dust);
          }
        });
        noteBones.forEach((note, i) => {
          const t = (clock * 0.4 + i / 12) % 1;
          if (!isOrchestra) {
            return hideBone(note);
          }
          const sourceFlat = flats[(i * 5) % 9];
          note.set({
            x: sourceFlat[0] + 0.6 * Math.sin(i * 3 + clock),
            y: sourceFlat[1] + 1.6 + 1.9 * t,
            z: 0.5 + 1.6 * t,
            roll: 16 * Math.sin(clock * 4 + i),
            scale: (0.7 + 0.7 * t) * (1 - Math.pow(t, 5)),
          });
        });
        const drillSpot = flats[drillFlat];
        drillBubble.show(drillSpot[0] - 0.5, drillSpot[1] + 2.45, 0.6, getShowWindow(clock, 0.4, 3.6) * (1 + 0.05 * Math.sin(clock * 60)));
        eightAmBubble.show(0, floorHeights[1] + 2.45, 0.6, getShowWindow(clock, 3.6, 7.2));
        countInBubble.show(0, floorHeights[1] + 2.45, 0.6, getShowWindow(clock, 8.4, 10.6));
        encoreBubble.show(3.1, floorHeights[2] + 2.45, 0.6, getShowWindow(clock, 26, 29));
      },
    };
  },
};

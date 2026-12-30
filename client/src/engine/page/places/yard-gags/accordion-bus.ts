// @ts-nocheck
import { HIDDEN_PLACE, addSignPanel, createThoughtSign, linearColor } from '../scene-kit.ts';
import {
  addGroundSlab,
  bothHands,
  createCueTrigger,
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  makeWaveGrip,
  metalGrey,
  mirrorGrip,
  paperWhite,
  placeBone,
  placeMan,
  relaxPose,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

/** сценка «Автобус-гармошка»: растянутый автобус и баянист */
export const accordionBusGag: Scene = {
  id: 'garmoshka',
  title: 'Автобус-гармошка',
  words: 'автобус гармошка баян сочленённый остановка парнас',
  x: 739,
  y: 13455,
  yaw: 41,
  pad: [31, 4.6, -0.3, -1.2],
  clear: 16,
  near: 60,
  r: 36,
  size: 36,
  see: 300,
  cameraView: [0, 12.6, 0, 0, 4],
  note: 'Кабина уже на Парнасе, хвост ещё в Озерках. Зато какой звук',
  build(stage) {
    const white = linearColor('#f0efe9', 0.12);
    const busBlue = linearColor('#2f6fb5', 0.12);
    const glassTint = [0.012, 0.016, 0.02, 0.3];
    const black = linearColor('#1b1c20');
    const busWidth = 2.4;
    addGroundSlab(stage, 31, 4.6, '#4a4b4f', -0.3, -1.2);
    const cabBone = stage.bone();
    const tailBone = stage.bone();
    const buildBusSection = (bone: Bone, sectionLength: number, isCab: number) =>
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const centerX = (sectionLength / 2) * (isCab ? 1 : -1);
          painter.box(centerX, 0.42, 0, sectionLength, 0.95, busWidth, busBlue);
          painter.box(centerX, 1.37, 0, sectionLength, 0.12, busWidth, white);
          painter.box(centerX, 2.55, 0, sectionLength, 0.45, busWidth, white);
          painter.box(centerX, 3, 0, sectionLength * 0.92, 0.12, busWidth * 0.86, white);
          painter.box(centerX, 1.47, 0, sectionLength - 0.1, 1.1, busWidth - 0.06, glassTint);
          const windowCount = Math.round(sectionLength / 1.25);
          for (let i = 0; i <= windowCount; i++) {
            painter.box(
              centerX - sectionLength / 2 + 0.06 + ((sectionLength - 0.12) * i) / windowCount,
              1.45,
              0,
              0.12,
              1.12,
              busWidth + 0.01,
              white,
            );
          }
          painter.box(centerX, 0.3, 0, sectionLength - 0.1, 0.14, busWidth - 0.1, black);
          for (const doorX of isCab ? [2.2] : [-1.5, -3.6]) {
            for (const side of [-1, 1]) {
              painter.box(doorX, 0.62, side * (busWidth / 2 + 0.012), 0.9, 1.98, 0.02, black);
              for (const leafSide of [-1, 1]) {
                painter.box(doorX + leafSide * 0.215, 0.75, side * (busWidth / 2 + 0.025), 0.38, 1.75, 0.02, glassTint);
              }
            }
          }
          if (isCab) {
            painter.box(sectionLength + 0.02, 1.35, 0, 0.05, 1.2, busWidth - 0.25, glassTint);
            for (const side of [-1, 1]) {
              painter.box(sectionLength + 0.03, 0.72, side * 0.85, 0.05, 0.2, 0.34, [1, 0.96, 0.85, 0.95]);
            }
            painter.box(sectionLength + 0.02, 2.62, 0, 0.05, 0.3, 1.7, black);
            for (const side of [-1, 1]) {
              painter.box(sectionLength + 0.12, 1.9, side * 1.28, 0.1, 0.5, 0.16, black);
            }
          } else {
            for (const side of [-1, 1]) {
              painter.box(-sectionLength - 0.01, 0.8, side * 0.95, 0.04, 0.4, 0.2, [0.9, 0.04, 0.03, 0.9]);
            }
          }
        },
      );
    buildBusSection(cabBone, 7.2, 1);
    buildBusSection(tailBone, 5.6, 0);
    const routeSignTexture = stage.paintTexture(400, 60, (ctx, canvasWidth: number, canvasHeight) => {
      ctx.fillStyle = '#101216';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = '#ffcf3a';
      ctx.textAlign = 'center';
      ctx.font = '800 40px Arial,sans-serif';
      ctx.fillText('Парнас — Озерки', canvasWidth / 2, 44, canvasWidth - 16);
    });
    stage.panel(
      {
        bone: cabBone,
        x: 4.6,
        y: 2.6,
        z: busWidth / 2 + 0.02,
        glow: 0.9,
      },
      2.4,
      0.36,
      routeSignTexture,
    );
    const foldCount = 17;
    const bellowsFolds = Array.from(
      {
        length: foldCount,
      },
      (unused, i) =>
        createPropBone(stage, (painter) => {
          const isOdd = i % 2;
          const ridge = isOdd ? 1 : 0.93;
          const foldColor = linearColor(isOdd ? '#3a3c42' : '#c4291f');
          const foldRing = (x: number, ringScale: number) => [
            [x, 1.72 - 1.27 * ringScale, (-busWidth / 2) * ringScale],
            [x, 1.72 - 1.27 * ringScale, (busWidth / 2) * ringScale],
            [x, 1.72 + 1.33 * ringScale, (busWidth / 2) * ringScale],
            [x, 1.72 + 1.33 * ringScale, (-busWidth / 2) * ringScale],
          ];
          painter.loft([foldRing(-0.5, 0.9), foldRing(0, ridge), foldRing(0.5, 0.9)], foldColor);
        }),
    );
    const axleWheels = Array.from(
      {
        length: 3,
      },
      () =>
        [1, -1].map((side) =>
          createPropBone(stage, (painter) => {
            const wheelZ = side * (busWidth / 2 - 0.12);
            painter.loft(
              [-0.14, 0.14].map((offsetZ) =>
                Array.from(
                  {
                    length: 18,
                  },
                  (unused, i) => [Math.cos(i * 0.349) * 0.48, Math.sin(i * 0.349) * 0.48, wheelZ + offsetZ],
                ),
              ),
              linearColor('#141517'),
              1,
            );
            for (let i = 0; i < 5; i++) {
              const angle = i * 1.2566;
              painter.box(Math.cos(angle) * 0.15, Math.sin(angle) * 0.15 - 0.05, wheelZ + side * 0.145, 0.1, 0.1, 0.02, metalGrey);
            }
          }),
        ),
    );
    const busDriver = stage.man({
      top: '#8fb0c8',
      hat: 'cap',
      hatc: '#23262e',
      beard: 1,
      solid: false,
    });
    const grannyPassenger = stage.man({
      isFemale: 1,
      height: 1.6,
      top: '#6a4a7a',
      hat: 'hood',
      hatc: '#e6d8c0',
      solid: false,
    });
    const accordionist = stage.man({
      x: 3.3,
      z: 2.8,
      a: -24,
      top: '#c4392a',
      vest: '#3a2a1e',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#3a3b3e',
      beard: 1,
      fat: 0.4,
    });
    const waitingWoman = stage.man({
      x: 7,
      z: 2.4,
      a: -40,
      isFemale: 1,
      height: 1.58,
      top: '#2f8f6a',
      coat: 1,
      hat: 'hood',
      hatc: '#c4291f',
      skirt: 2,
      skirtc: '#7a3f5a',
      solid: false,
    });
    stage.mesh(
      {
        x: 3.3,
        z: 2.55,
        a: 24,
      },
      (painter) => {
        painter.box(0, 0, -0.05, 0.42, 0.45, 0.36, woodBrown);
      },
    );
    stage.mesh({}, (painter) => {
      painter.box(-8.4, 0, 2.4, 0.1, 2.9, 0.1, metalGrey);
    });
    addSignPanel(
      stage,
      {
        x: -8.4,
        y: 2.3,
        z: 2.48,
      },
      0.8,
      0.55,
      `\u0410
\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430`,
      {
        background: '#f2be2c',
      },
    );
    const bayanEnds = [1, -1].map((side) =>
      createPropBone(stage, (painter) => {
        painter.box(side * 0.09, -0.2, 0, 0.16, 0.42, 0.24, linearColor('#8c1c1c', 0.14));
        for (let i = 0; i < 5; i++) {
          painter.box(side * 0.09 + side * 0.05, -0.16 + i * 0.075, 0.125, 0.05, 0.05, 0.02, paperWhite);
        }
      }),
    );
    const bayanPleats = Array.from(
      {
        length: 9,
      },
      (unused, i) =>
        createPropBone(stage, (painter) =>
          painter.box(
            0,
            -0.19 - 0.01 * (i % 2),
            0,
            1,
            0.4 + 0.02 * (i % 2),
            0.21 + 0.03 * (i % 2),
            linearColor(i % 2 ? '#17181b' : '#e8e4d8'),
          ),
        ),
    );
    const noteTextures = ['♪', '♫'].map((glyph) =>
      stage.paintTexture(90, 90, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.font = '900 84px Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#17181a';
        ctx.strokeText(glyph, canvasWidth / 2, 74);
        ctx.fillStyle = '#fff';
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
          0.6,
          0.6,
          noteTextures[i % 2],
        );
        return bone;
      },
    );
    const letsGoBubble = createThoughtSign(stage, 'Поехали!', 2);
    const andUsBubble = createThoughtSign(stage, 'А мы?!', 1.7);
    const soulStretchedBubble = createThoughtSign(
      stage,
      `\u042D\u0445, \u0440\u0430\u0441\u0442\u044F\u043D\u0443\u043B\u0430\u0441\u044C
\u0434\u0443\u0448\u0430!`,
      2.7,
    );
    const allHereBubble = createThoughtSign(stage, 'Все здесь!', 2);
    const exhaustPuffs = createPuffCloud(stage, 10, '#8f8a80');
    const fireCue = createCueTrigger();
    const springEase = (time: number, start: number, duration = 0.75) =>
      time < start
        ? 0
        : time < start + duration
          ? Math.pow((time - start) / duration, 2)
          : 1 + 0.12 * Math.exp(-(time - start - duration) * 3.2) * Math.sin((time - start - duration) * 13);
    const unusedZero = 0;
    for (const x of [-3, 0, 3]) {
      stage.solid(() => [x, -1.4, 1.7]);
    }
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 31;
        const cabShift = 8.2 * (smoothStepPose(clock, 2, 7) - springEase(clock, 22.6));
        const tailShift = 8.2 * (springEase(clock, 8.4) - smoothStepPose(clock, 17.4, 22));
        const cabX = -4 + cabShift;
        const tailX = -5.4 + tailShift;
        const bellowsSpan = cabX - tailX;
        fireCue(clock, 's', 9.1, () => withNearbyAudio(stage, (sound) => sound.bump(1)));
        fireCue(clock, 's2', 23.3, () => withNearbyAudio(stage, (sound) => sound.bump(1)));
        const jolt =
          clock > 9.1 && clock < 10.4
            ? Math.exp(-(clock - 9.1) * 4) * Math.sin((clock - 9.1) * 22)
            : clock > 23.3 && clock < 24.6
              ? -Math.exp(-(clock - 23.3) * 4) * Math.sin((clock - 23.3) * 22)
              : 0;
        const busZ = -1.5;
        placeBone(cabBone, cabX, 0.03 + 0.03 * Math.abs(jolt), busZ, 0, 0, 1.6 * jolt);
        placeBone(tailBone, tailX, 0.03, busZ, 0, 0, -1.8 * jolt);
        const foldWidth = bellowsSpan / foldCount;
        const ripple = 0.04 * Math.sin(clock * 9) * (bellowsSpan > 3 ? 1 : 0);
        bellowsFolds.forEach((fold, i) => {
          const share = (i + 0.5) / foldCount;
          const sag = -Math.max(0, bellowsSpan - 2) * 0.045 * 4 * share * (1 - share);
          fold.set({
            x: tailX + foldWidth * (i + 0.5),
            y: 0.03 + sag + ripple * Math.sin(i * 1.4 + clock * 8),
            z: busZ,
            scale: [foldWidth, 1 - Math.max(0, bellowsSpan - 2) * 0.012 * 4 * share * (1 - share), 1],
          });
        });
        [
          [cabX + 5.6, cabX],
          [tailX - 2.55, tailX],
          [cabX + 0.75, cabX],
        ].forEach(([wheelX], axleIndex) =>
          axleWheels[axleIndex].forEach((wheel) =>
            placeBone(wheel, wheelX, 0.51, busZ, 0, 0, (-(axleIndex == 1 ? tailShift : cabShift) / 0.48) * 57.3),
          ),
        );
        busDriver.at(cabX + 6.4, busZ - 0.5, 90, 0.45).pose({
          ...namedPoses.sit,
          leftArm: [70, 10, 0],
          rightArm: [70, 10, 0],
          leftElbow: 20,
          rightElbow: 20,
        });
        grannyPassenger.at(tailX - 2.6, busZ + 0.75, clock > 4 && clock < 9 ? 70 : 0, 0.55).pose(
          (clock > 4.6 && clock < 9) || (clock > 18 && clock < 23)
            ? {
                ...relaxPose,
                rightGrip: makeWaveGrip(Math.sin(clock * 10)),
                leftGrip: mirrorGrip(handPoses.stopHand),
              }
            : relaxPose,
        );
        const stretch = clampUnit((bellowsSpan - 1.4) / 8.2);
        const bayanSpan = 0.14 + 0.6 * stretch;
        const handHalfSpan = bayanSpan / 2 + 0.185;
        accordionist.pose({
          ...namedPoses.sit,
          free: 1,
          torso: [4, 6 * Math.sin(clock * 1.5), 6 * stretch * Math.sin(clock * 2)],
          head: [-10 * stretch, 0, 10 * Math.sin(clock * 2.2)],
          ...bothHands({
            handPoint: [-handHalfSpan, 1.13 + 0.03 * stretch * Math.cos(clock * 3), 0.33],
            fingerDirection: [0.25, 0.25, 1],
            palmNormal: [1, 0, -0.1],
            elbowDirection: [-0.8, -1, -0.2],
          }),
          leftLeg: [84, 14],
          rightLeg: [84, 14],
          leftKnee: 86 - Math.abs(Math.sin(clock * 6)) * 8,
          rightKnee: 86,
        });
        const leftHand = accordionist.hand('L');
        const rightHand = accordionist.hand('R');
        const dx = rightHand.x - leftHand.x;
        const dz = rightHand.z - leftHand.z;
        const handDistance = vectorLength(dx, dz) || 1;
        const pleatsLength = Math.max(0.1, handDistance - 0.31);
        const handAngle = (Math.atan2(dz, dx) / Math.PI) * 180;
        const midX = (leftHand.x + rightHand.x) / 2;
        const midZ = (leftHand.z + rightHand.z) / 2;
        const midY = (leftHand.y + rightHand.y) / 2;
        const dirX = dx / handDistance;
        const dirZ = dz / handDistance;
        bayanEnds.forEach((bayanEnd, i) => {
          const offset = (i ? 1 : -1) * (pleatsLength / 2);
          bayanEnd.set({
            x: midX + dirX * offset,
            y: midY,
            z: midZ + dirZ * offset,
            a: handAngle,
          });
        });
        bayanPleats.forEach((pleat, i) => {
          const along = (i + 0.5) / 9 - 0.5;
          pleat.set({
            x: midX + dirX * along * pleatsLength,
            y: midY - 0.12 * stretch * (1 - 4 * along * along),
            z: midZ + dirZ * along * pleatsLength,
            a: handAngle,
            scale: [pleatsLength / 9, 1, 1],
          });
        });
        const isStretched = bellowsSpan > 3;
        placeMan(waitingWoman, 7 + (isStretched ? 0.25 * Math.sin(clock * 4) : 0), 2.4, isStretched ? (clock * 150) % 360 : -40).pose(
          isStretched
            ? {
                ...relaxPose,
                rightArm: [165, 14, 0],
                rightElbow: 24,
                leftGrip: mirrorGrip(handPoses.handOnHip),
                leftLeg: [18 * Math.sin(clock * 8), 6],
                rightLeg: [-18 * Math.sin(clock * 8), 6],
                leftKnee: 20,
                rightKnee: 20,
              }
            : relaxPose,
        );
        noteBones.forEach((note, i) => {
          const t = (clock * 0.38 + i / 12) % 1;
          if (bellowsSpan < 2.2) {
            return hideBone(note);
          }
          note.set({
            x: tailX + (bellowsSpan * ((i % 6) + 0.5)) / 6 + 0.3 * Math.sin(i * 5 + clock * 2),
            y: 3.2 + 2.6 * t,
            z: busZ + 0.6 + 1.4 * t,
            roll: 18 * Math.sin(clock * 4 + i),
            scale: (0.7 + 0.7 * t) * (1 - Math.pow(t, 5)),
          });
        });
        exhaustPuffs.forEach((puff, i) => {
          const age = clock - (i < 5 ? 9.1 : 23.3);
          if (age < 0 || age > 1.4) {
            hideBone(puff);
          } else {
            placeBone(
              puff,
              (i < 5 ? tailX - 3 : cabX + 1) + ((i % 5) - 2) * 0.5,
              0.2 + 0.7 * age,
              busZ + 1.3 + 0.5 * age,
              0,
              0,
              0,
              (0.12 + 0.35 * age) * (1 - age / 1.4),
            );
          }
        });
        letsGoBubble.show(cabX + 6.2, 3.35, busZ + 1, getShowWindow(clock, 1.2, 4));
        andUsBubble.show(tailX - 2.6, 3.35, busZ + 1.2, getShowWindow(clock, 4.6, 8));
        soulStretchedBubble.show(3.3, 1.75, 2.9, getShowWindow(clock, 11.4, 15.4));
        allHereBubble.show(tailX - 2.4, 3.35, busZ + 1.2, getShowWindow(clock, 24.6, 28));
      },
    };
  },
};

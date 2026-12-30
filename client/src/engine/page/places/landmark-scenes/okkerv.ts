// @ts-nocheck
import {
  DEG_TO_RAD,
  addBoneMesh,
  addTwoSidedPanel,
  glossColor,
  handsToHeadPose,
  makeCueTrigger,
  playSceneSound,
  signTexture,
  walkRoute,
} from '../street-scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { createThoughtSign } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const okkervScene: Scene = {
  id: 'okkerv',
  title: 'Курьер ищет корпус',
  words: 'кудрово новый оккервиль человейник доставка',
  x: 10708,
  y: -2600,
  yaw: 180,
  see: 220,
  near: 45,
  r: 28,
  size: 18,
  clear: 7,
  dist: 8.5,
  note: 'Кудрово: 3708 квартир и 35 парадных в одном доме. Курьер ищет подъезд с 2015 года',
  build(stage) {
    const cue = makeCueTrigger();
    const poleSteel = glossColor('#6d7378', 0.1);
    const cardboard = glossColor('#b98a53');
    const packingTape = glossColor('#e2c48f');
    stage.mesh(
      {
        x: 1.1,
        z: -1.2,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.09, 0],
            [0.07, 5.45],
          ],
          poleSteel,
          8,
        );
        painter.box(0, 0, 0, 0.7, 0.12, 0.7, glossColor('#8f8c84'));
        painter.cylinder(
          0,
          5.45,
          0,
          [
            [0.1, 0],
            [0.2, 0.1],
            [0.17, 0.32],
            [0, 0.4],
          ],
          [1, 0.8, 0.42, 0.7],
          10,
        );
      },
    );
    const signTexts = [
      'корп. 1',
      'корп. 34, лит. Б',
      'парадная 35',
      'корп. 7к2 стр. 3',
      'кв. 3708',
      'корп. 12 (снесён)',
      'корп. 1А, не тот',
      'ЛИФТ: 4 км',
      'вход с другой стороны',
      'корп. 3½',
      'Мурино',
      'выхода нет',
    ];
    const signColors = [
      '#2f5bb7',
      '#1f7a4a',
      '#c4121a',
      '#2f5bb7',
      '#d08a10',
      '#666b70',
      '#2f5bb7',
      '#c4121a',
      '#1f7a4a',
      '#2f5bb7',
      '#d08a10',
      '#111318',
    ];
    signTexts.forEach((signText, i) => {
      const side = i % 2 ? 1 : -1;
      const signAngle = [-14, 18, -34, 8, 26, -8, -22, 34, 4, -18, 12, -4][i];
      const signY = 4.95 - i * 0.34;
      const signWidth = 1.75 + ((i * 37) % 5) * 0.09;
      const arrowTexture = (direction: number) =>
        signTexture(stage, 300, 56, signColors[i], [[signText, 38, '#fff']], {
          prepare: (ctx, canvasWidth: number, canvasHeight: number) => {
            ctx.clearRect(direction > 0 ? canvasWidth - 24 : 0, 0, 24, canvasHeight);
            ctx.fillStyle = signColors[i];
            ctx.beginPath();
            ctx.moveTo(direction > 0 ? canvasWidth - 24 : 24, 0);
            ctx.lineTo(direction > 0 ? canvasWidth : 0, canvasHeight / 2);
            ctx.lineTo(direction > 0 ? canvasWidth - 24 : 24, canvasHeight);
            ctx.fill();
          },
        });
      addTwoSidedPanel(
        stage,
        {
          x: 1.1 + side * signWidth * 0.44 * Math.cos(signAngle * DEG_TO_RAD),
          z: -1.1 + side * signWidth * 0.44 * Math.sin(signAngle * DEG_TO_RAD) + 0.02 * i,
          y: signY,
          a: signAngle,
          glow: i == 7 || i == 11 ? 0.7 : 0,
        },
        signWidth,
        0.325,
        arrowTexture(side),
        arrowTexture(-side),
      );
    });
    const courier = stage.man({
      x: -4,
      z: 0.6,
      top: '#f07a1a',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#f07a1a',
      solid: false,
    });
    const parcelSizes = [
      [0.74, 0.42, 0.56],
      [0.62, 0.34, 0.5],
      [0.7, 0.3, 0.46],
      [0.5, 0.4, 0.44],
      [0.56, 0.26, 0.4],
      [0.4, 0.34, 0.36],
      [0.44, 0.22, 0.32],
      [0.28, 0.26, 0.26],
    ];
    const parcels = parcelSizes.map(([boxWidth, boxHeight, boxDepth], i) =>
      addBoneMesh(stage, (painter) => {
        painter.box(0, 0, 0, boxWidth, boxHeight, boxDepth, i % 3 == 1 ? glossColor('#a87a45') : cardboard);
        painter.box(0, -0.002, 0, 0.07, boxHeight + 0.004, boxDepth + 0.006, packingTape);
      }),
    );
    const stackHeights = [0];
    parcelSizes.forEach((size, i) => (stackHeights[i + 1] = stackHeights[i] + size[1]));
    const skeleton = stage.man({
      x: -2.7,
      z: -1.9,
      a: -18,
      pose: namedPoses.sit,
      top: '#8a5a2a',
      pants: '#2c2c30',
      hat: 'cap',
      hatc: '#8a5a2a',
      skin: '#e6dfcc',
      shoes: '#3a3a3a',
    });
    skeleton.pose({
      ...namedPoses.sit,
      head: [22, 0, 12],
      torso: [10, 0, 6],
    });
    stage.mesh(
      {
        man: skeleton,
        hold: 'head',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.032, -0.045, 0.09, 0.042, 0.045, 0.03, [0.005, 0.005, 0.006, 0]);
        }
        painter.box(0, -0.075, 0.11, 0.02, 0.03, 0.02, [0.005, 0.005, 0.006, 0]);
        for (let i = 0; i < 6; i++) {
          painter.box(-0.035 + i * 0.014, -0.115, 0.1, 0.009, 0.028, 0.01, glossColor('#ffffff'));
        }
        painter.box(0, -0.105, 0.096, 0.09, 0.045, 0.008, [0.02, 0.02, 0.02, 0]);
      },
    );
    stage.mesh(
      {
        x: -2.7,
        z: -2.05,
        a: -18,
      },
      (painter) => {
        painter.box(0, 0.38, 0.05, 1.7, 0.06, 0.44, glossColor('#7b5d3a'));
        for (const side of [-1, 1]) {
          painter.box(side * 0.7, 0, 0.05, 0.08, 0.4, 0.4, glossColor('#3a3d40'));
        }
        painter.box(0, 0.62, -0.2, 1.7, 0.3, 0.05, glossColor('#7b5d3a'));
        painter.box(0.62, 0.44, 0.05, 0.4, 0.34, 0.36, glossColor('#8d7350'));
      },
    );
    stage.panel(
      {
        x: -2.05,
        y: 0.47,
        z: -1.67,
        a: -18,
      },
      0.34,
      0.24,
      signTexture(stage, 100, 70, '#e9e4d2', [['2015', 44, '#444']]),
    );
    const askBubble = createThoughtSign(stage, 'Парадная 35?');
    const wrongBubble = createThoughtSign(
      stage,
      `\u041E\u043F\u044F\u0442\u044C \u043D\u0435 \u0442\u043E\u0442
\u043A\u043E\u0440\u043F\u0443\u0441!`,
    );
    const sinceBubble = createThoughtSign(
      stage,
      `\u042F \u0442\u0443\u0442
\u0441 2015-\u0433\u043E`,
      1.6,
    );
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 21;
        const gatherProgress = smoothStepPose(cycleTime, 16.5, 19.5);
        const carryPose = {
          ...namedPoses.bag,
          torso: [-8, 0, 0],
          leftArm: [52, 2, 0],
          rightArm: [52, 2, 0],
          leftElbow: 40,
          rightElbow: 40,
        };
        const isDropped = cycleTime > 9.6;
        askBubble.show(-1.35, 2.3, 1.7, time < 0 ? 0 : smoothStepPose(cycleTime, 5.2, 5.5) * (1 - smoothStepPose(cycleTime, 8.6, 8.9)));
        wrongBubble.show(0.2, 2.35, 1.3, smoothStepPose(cycleTime, 10.3, 10.6) * (1 - smoothStepPose(cycleTime, 14.6, 14.9)));
        sinceBubble.show(-2.7, 1.75, -1.7, smoothStepPose(cycleTime, 15, 15.3) * (1 - smoothStepPose(cycleTime, 19.6, 19.9)));
        const isWalking = walkRoute(
          courier,
          cycleTime,
          [
            ...(time < 21
              ? [[0.6, -5, 0.9]]
              : [
                  [0, 0.2, 1.3],
                  [2.2, -2.6, 1.7],
                ]),
            [4.2, -0.2, 1.1, -150],
            [5.2, -0.2, 1.1, -150],
            [6.4, 1.9, 0.9],
            [7.6, 0.2, 1.3, -60],
          ],
          carryPose,
          {
            carry: carryPose,
            strideAmount: 0.8,
            stepLength: 0.7,
          },
        );
        const swayStrength = cycleTime > 4.2 ? 0.05 + 0.03 * cycleTime : 0.03;
        const facingVector = [Math.sin(-courier.a * DEG_TO_RAD), Math.cos(courier.a * DEG_TO_RAD)];
        if (isDropped) {
          courier
            .at(0.2, 1.3, -20)
            .pose(
              cycleTime < 16
                ? blendPoses(carryPose, handsToHeadPose, smoothStepPose(cycleTime, 9.8, 10.5))
                : blendPoses(
                    handsToHeadPose,
                    namedPoses.reach,
                    smoothStepPose(cycleTime, 16, 16.6) * (1 - smoothStepPose(cycleTime, 20, 20.8)),
                  ),
            );
        }
        parcels.forEach((parcel, i) => {
          const stackY = 0.98 + stackHeights[i];
          const swayX = swayStrength * Math.sin(cycleTime * 3.1 + i * 0.32) * i * i * 0.045;
          const frontX = courier.x - Math.sin(courier.a * DEG_TO_RAD) * 0.5;
          const frontZ = courier.z + Math.cos(courier.a * DEG_TO_RAD) * 0.5;
          if (!isDropped) {
            parcel.set({
              x: frontX + swayX,
              z: frontZ,
              y: stackY,
              a: courier.a + 4 * Math.sin(i * 7),
              roll: -swayX * 22,
            });
          } else {
            const fallT = cycleTime - 9.6 - i * 0.03;
            const scatterX = (i - 3) * 0.42 + (i % 2 ? 0.5 : -0.3);
            const parcelY = Math.max(0, stackY + 0.6 * fallT - 4.9 * fallT * fallT);
            const flightT = Math.min(fallT, Math.sqrt((stackY + 0.3) / 4.9) + 0.06);
            const gather = smoothStepPose(gatherProgress, i * 0.1, i * 0.1 + 0.28);
            parcel.set({
              x: lerp(0.4 + scatterX * flightT * 1.7, 0.37, gather),
              z: lerp(1.75 + (0.5 + ((i * 31) % 5) * 0.28) * flightT, 1.77, gather),
              y: lerp(parcelY, 0.98 + stackHeights[i], gather) + 0.5 * gather * (1 - gather),
              a: 20 + i * 47 * flightT,
              pitch: parcelY > 0 ? fallT * 180 * (i % 2 ? 1 : -1) : 0,
              roll: 0,
            });
          }
        });
        cue(cycleTime < 0.5 ? -1 : cycleTime, 'f', 10.4, () => playSceneSound(stage, (sound) => sound.bump(0.5)));
      },
    };
  },
};

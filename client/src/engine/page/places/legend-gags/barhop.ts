import { HIDDEN_PLACE, addSignPanel, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { legendNoise, lyingPose } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const barhopScene: Scene = {
  id: 'barhop',
  title: 'Один бокал на Думской',
  words: ['думская', 'бары', 'барная улица', 'один бокал', 'ночная жизнь'],
  x: 684.55,
  y: -645.9,
  yaw: 121.6,
  cameraView: [0.6, 7.6, 0.1, -1, 3],
  clear: 9,
  size: 40,
  len: 30,
  note: 'План был на один бокал. План выполнен семь раз.',
  build(stage) {
    const barSigns = [
      `\u041E\u0414\u0418\u041D
\u0411\u041E\u041A\u0410\u041B`,
      `\u0415\u0429\u0401 \u041F\u041E
\u041E\u0414\u041D\u041E\u0419`,
      `\u0422\u041E\u0427\u041D\u041E
\u041F\u041E\u0421\u041B\u0415\u0414\u041D\u042F\u042F`,
      `\u041D\u0410
\u041F\u041E\u0421\u041E\u0428\u041E\u041A`,
      `\u0410 \u0414\u0410\u0412\u0410\u0419
\u0421\u042E\u0414\u0410`,
      `\u0413\u0414\u0415
\u042F?`,
      `\u041E\u0414\u0418\u041D
\u0411\u041E\u041A\u0410\u041B`,
    ];
    const neonColors = ['#ff3d6e', '#ffb020', '#2fd0ff', '#b05cff', '#46e070', '#ff7a30', '#ff3d6e'];
    const getBarX = (index: number) => -5.25 + index * 1.75;
    const doors: Bone[] = [];
    stage.mesh(
      {
        z: -1.05,
      },
      (facade) => {
        facade.box(0, 0, -0.06, 12.6, 3.5, 0.12, linearColor('#2a2622'));
        for (let i = 0; i < 7; i++) {
          facade.box(getBarX(i), 0.02, 0.02, 1, 2.12, 0.08, [0.004, 0.003, 0.004, 0]);
          const neon = [...linearColor(neonColors[i]).slice(0, 3), 0.95];
          facade.box(getBarX(i) - 0.56, 0, 0.06, 0.07, 2.25, 0.07, neon);
          facade.box(getBarX(i) + 0.56, 0, 0.06, 0.07, 2.25, 0.07, neon);
          facade.box(getBarX(i), 2.18, 0.06, 1.19, 0.07, 0.07, neon);
          facade.box(getBarX(i), 0, 0.2, 1.1, 0.1, 0.4, linearColor('#6a6460'));
        }
        for (let i = 0; i < 8; i++) {
          facade.box(-6.125 + i * 1.75, 0, 0.05, 0.14, 3.5, 0.1, linearColor('#3a342e'));
        }
      },
    );
    barSigns.forEach((signText, i) =>
      addSignPanel(
        stage,
        {
          x: getBarX(i),
          y: 2.4,
          z: -0.94,
          glow: 0.95,
        },
        1.56,
        0.88,
        signText,
        {
          background: '#120e10',
          textColor: neonColors[i],
          edge: neonColors[i],
          pixelsPerMeter: 95,
        },
      ),
    );
    for (let i = 0; i < 7; i++) {
      const bone = stage.bone({
        x: getBarX(i) - 0.5,
        z: -0.9,
      });
      stage.mesh(
        {
          bone,
        },
        (door) => {
          door.box(0.5, 0.04, 0, 0.98, 2.06, 0.06, linearColor(['#6a2a1e', '#1f4a3a', '#2a3a6a'][i % 3]));
          door.box(0.5, 1.2, 0.035, 0.6, 0.6, 0.01, [1, 0.75, 0.35, 0.7]);
          door.box(0.88, 1.02, 0.06, 0.05, 0.18, 0.05, linearColor('#d8b050', 0.1));
        },
      );
      doors.push(bone);
    }
    const reveller = stage.man({
      x: -8,
      z: 0.7,
      a: 90,
      top: '#f0eee8',
      pants: '#23304a',
      shoes: '#5a3018',
      hair: '#4a2f1a',
      beard: 0,
      height: 1.8,
    });
    const souvenirs: [Bone, number][] = [];
    const addSouvenir = (buildMesh: DrawProp, bodyPartIndex = 'head' as unknown as number) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        buildMesh,
      );
      souvenirs.push([bone, bodyPartIndex]);
    };
    addSouvenir((tie) => {
      tie.box(0, 1.12, 0.15, 0.08, 0.34, 0.02, linearColor('#c8202c'));
      tie.box(0, 1.42, 0.12, 0.07, 0.06, 0.03, linearColor('#a01822'));
    }, 1);
    addSouvenir((glasses) => {
      for (const side of [-1, 1]) {
        glasses.box(side * 0.045, 1.67, 0.105, 0.075, 0.05, 0.02, linearColor('#ff2d8a', 0.1));
      }
      glasses.box(0, 1.69, 0.105, 0.16, 0.012, 0.02, linearColor('#ff2d8a', 0.1));
    }, 2);
    addSouvenir((flowerGarland: PropShape) => {
      for (let i = 0; i < 14; i++) {
        const angle = (i / 7) * Math.PI;
        addSphereShape(
          flowerGarland,
          Math.cos(angle) * 0.17,
          1.46 + 0.02 * Math.sin(angle),
          Math.sin(angle) * 0.15,
          0.05,
          linearColor(['#ff4fa0', '#ffd23a', '#4fc0ff'][i % 3]),
          6,
        );
      }
    }, 1);
    addSouvenir((trafficCone) => {
      trafficCone.cylinder(
        0,
        1.78,
        0,
        [
          [0.2, 0],
          [0.2, 0.03],
          [0.13, 0.035],
          [0.03, 0.5],
          [0, 0.5],
        ],
        linearColor('#ff6a1a'),
        14,
      );
      trafficCone.cylinder(
        0,
        1.9,
        0,
        [
          [0.113, 0],
          [0.092, 0.09],
        ],
        linearColor('#ffffff'),
        14,
      );
    }, 2);
    addSouvenir((backpack) => {
      backpack.box(0, 1, -0.24, 0.5, 0.5, 0.14, linearColor('#e8c040'));
      backpack.box(0, 1.08, -0.32, 0.34, 0.1, 0.02, linearColor('#17181a'));
    }, 1);
    const dizzyPuffs: Bone[] = [];
    for (let i = 0; i < 10; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.09 + 0.05 * legendNoise(i), [1, 0.95, 0.8, 0.1], 7),
      );
      dizzyPuffs.push(bone);
    }
    const bubbles = [
      createThoughtSign(
        stage,
        `\u041E\u0434\u0438\u043D \u0431\u043E\u043A\u0430\u043B
\u0438 \u0434\u043E\u043C\u043E\u0439`,
        2.5,
      ),
      createThoughtSign(
        stage,
        `\u041D\u0443 \u0435\u0449\u0451
\u043E\u0434\u0438\u043D`,
        1.8,
      ),
      createThoughtSign(
        stage,
        `\u042F \u0442\u0435\u0431\u044F
\u0443\u0432\u0430\u0436\u0430\u044E`,
        1.9,
      ),
      createThoughtSign(
        stage,
        `\u0410 \u0433\u0434\u0435
\u0442\u0440\u0435\u0442\u0438\u0439 \u0431\u0430\u0440?`,
        2.4,
      ),
      createThoughtSign(
        stage,
        `\u041E\u0434\u0438\u043D \u0431\u043E\u043A\u0430\u043B
\u0438 \u0434\u043E\u043C\u043E\u0439`,
        2.5,
      ),
    ];
    const bubbleSchedule = [
      [0, 0.4, 2.6],
      [1, 4.6, 6.4],
      [3, 11.4, 13.4],
      [4, 16.8, 19],
      [6, 25, 28.2],
    ];
    const barDuration = 3.55;
    return {
      tick(clock: number) {
        clock = loopTime(clock, 30.5);
        const time = Math.max(0, clock);
        const barIndex = Math.min(6, (time / barDuration) | 0);
        const sinceBar = time - barIndex * barDuration;
        const swayLevel = Math.min(1, barIndex / 5.4);
        const passedOut = smoothStepPose(time, 26.9, 27.4) * (barIndex == 6 ? 1 : 0);
        let x;
        let z;
        let heading;
        let stepPhase = 0;
        let isWalking: Flag = 0;
        const previousBarX = barIndex ? getBarX(barIndex - 1) : -7;
        const stagger = swayLevel * Math.sin(time * 3.1) * 0.55;
        if (sinceBar < 1.75) {
          const t = clampUnit(sinceBar / 1.75);
          x = lerp(previousBarX, getBarX(barIndex), t);
          z = 0.75 + stagger * Math.sin(t * Math.PI);
          heading = 90 + swayLevel * 40 * Math.sin(time * 4);
          stepPhase = (barIndex * 2.1 + t * 2.1) / walkCycleLength;
          isWalking = 1;
        } else if (sinceBar < 2.25) {
          const t = clampUnit((sinceBar - 1.75) / 0.5);
          x = getBarX(barIndex);
          z = lerp(0.75, -1.35, t);
          heading = 180;
          stepPhase = t * 1.4;
          isWalking = 1;
        } else if (sinceBar < 3.05 || (barIndex == 6 && time < 24)) {
          x = getBarX(barIndex);
          z = -1.6;
          heading = 0;
        } else {
          const t = barIndex == 6 ? smoothStepPose(time, 24, 25) : clampUnit((sinceBar - 3.05) / 0.5);
          x = getBarX(barIndex);
          z = lerp(-1.35, 0.75, t);
          heading = 0;
          stepPhase = t * 1.4;
          isWalking = barIndex < 6 || t < 1;
          if (barIndex == 6) {
            const t = clampUnit((time - 25) / 1.9);
            x = lerp(getBarX(6), 2.7, t);
            heading = t > 0 ? -90 : 0;
            isWalking = 1;
          }
        }
        const drunkenness = Math.min(1, (barIndex + (sinceBar > 2.3 ? 1 : 0)) / 6);
        const rollAngle = drunkenness * 14;
        const isCrawling = barIndex >= 5 && !(barIndex == 5 && sinceBar < 2.3);
        let pose = isWalking
          ? makeWalkPose(stepPhase, 0.9 + 0.3 * drunkenness)
          : {
              ...namedPoses.relax,
            };
        pose = {
          ...pose,
          roll: rollAngle * Math.sin(time * 3.7),
          torso: [4 + 18 * drunkenness, 10 * drunkenness * Math.sin(time * 2.3), 8 * drunkenness * Math.sin(time * 2.9)],
          head: [-6 * drunkenness, 20 * drunkenness * Math.sin(time * 1.7), 12 * drunkenness * Math.sin(time * 2.2)],
          leftArm: [pose.leftArm![0], 6 + 50 * drunkenness, 0],
          rightArm: [pose.rightArm![0], 6 + 50 * drunkenness, 0],
        };
        if (isCrawling) {
          pose = {
            torso: [72, 0, 4 * Math.sin(time * 5)],
            head: [-50, 0, 0],
            leftArm: [84 + 22 * Math.sin(time * 6), 8, 0],
            rightArm: [84 - 22 * Math.sin(time * 6), 8, 0],
            leftElbow: 6,
            rightElbow: 6,
            leftLeg: [16 + 16 * Math.sin(time * 6), 6],
            rightLeg: [16 - 16 * Math.sin(time * 6), 6],
            leftKnee: 96,
            rightKnee: 96,
          };
        }
        reveller.at(x, z, heading).pose(
          blendPoses(
            pose,
            {
              ...lyingPose,
              tilt: 86,
              leftArm: [150, 30, 0],
              rightArm: [20, 30, 0],
              head: [0, 60, 0],
            },
            passedOut,
          ),
        );
        if (time > 29.2) {
          reveller.at(-7, 0.75, 90).pose(namedPoses.relax);
        }
        const souvenirCount = barIndex + (sinceBar > 2.4 ? 1 : 0);
        souvenirs.forEach(([bone, bodyPart], i) =>
          bone.set(souvenirCount > i && time < 29.2 ? reveller.boneMatrices[bodyPart].clone() : HIDDEN_PLACE),
        );
        doors.forEach((door, i) => {
          const doorOpen =
            i == barIndex
              ? Math.max(
                  rampUpDown(sinceBar, 1.4, 1.7, 2.3, 2.6),
                  barIndex == 6 ? rampUpDown(time, 23.6, 23.9, 25, 25.4) : rampUpDown(sinceBar, 2.85, 3.05, 3.4, 3.6),
                )
              : 0;
          door.set({
            x: getBarX(i) - 0.5,
            z: -0.9,
            a: 100 * doorOpen,
          });
        });
        dizzyPuffs.forEach((puff, i) => {
          const rise = (time * 0.6 + i / 10) % 1;
          puff.set(
            souvenirCount > 2 && !passedOut
              ? {
                  x: reveller.head().x + 0.3 * Math.sin(i * 5 + time),
                  y: reveller.head().y + 0.2 + rise * 0.9,
                  z: reveller.head().z,
                  scale: Math.sin(rise * Math.PI) + 0.001,
                }
              : HIDDEN_PLACE,
          );
        });
        bubbles.forEach((bubble, i) => {
          const timing = bubbleSchedule[i];
          bubble.show(
            clampUnit(reveller.x, -4.4, 3.2) + 0.1,
            isCrawling ? 0.85 : 2.1,
            reveller.z + 0.5,
            rampUpDown(time, timing[1], timing[1] + 0.25, timing[2], timing[2] + 0.3),
          );
        });
      },
    };
  },
};

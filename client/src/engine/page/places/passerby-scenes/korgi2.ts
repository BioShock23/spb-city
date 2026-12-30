import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  createThoughtSign,
  isWinterScene,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { createCorgi } from './create-corgi.ts';
import { headingDegrees, lerpAngle } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Stage } from '../scene-engine/stage.ts';

const createLeash = (scene: Stage, radius: number, color: number[], sides = 5) => {
  const leashBone = scene.bone(HIDDEN_PLACE);
  scene.mesh(
    {
      bone: leashBone,
    },
    (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [radius, 0],
          [radius, 1],
        ],
        color,
        sides,
      ),
  );
  return (start: number[] | null, end?: number[]) => {
    if (!start) {
      return leashBone.set(HIDDEN_PLACE);
    }
    const dx = end![0] - start[0];
    const dy = end![1] - start[1];
    const dz = end![2] - start[2];
    const span = vectorLength(dx, dy, dz) || 0.001;
    leashBone.set({
      x: start[0],
      y: start[1],
      z: start[2],
      a: -Math.atan2(dx, dz) / DEGREE,
      pitch: Math.acos(clampUnit(dy / span, -1, 1)) / DEGREE,
      scale: [1, span, 1],
    });
  };
};

export const korgi2Scene: Scene = {
  id: 'korgi2',
  title: 'Корги не идёт домой',
  words: ['корги', 'собака', 'мурино', 'ручьёвский проспект', 'парадная', 'прогулка', 'сырники'],
  x: 7106.6,
  y: 14066,
  yaw: 122.3,
  cameraView: [0.1, 7.2, 0, -1, 1],
  clear: 6,
  near: 40,
  r: 26,
  note: 'Мурино, Ручьёвский, 4/26. Гуляли сорок минут, из них тридцать пять лежали.',
  build(scene) {
    const brickDark = linearColor('#33373c');
    const steel = linearColor('#8d9399', 0.1);
    scene.mesh(
      {
        z: -2.42,
      },
      (painter) => {
        for (const [wallX, wallWidth] of [
          [-2.05, 0.9],
          [0.62, 2.04],
        ]) {
          painter.box(wallX + ((wallX < 0) as boolean, 0), 0, 0, wallWidth, 3, 0.16, brickDark);
        }
        painter.box(-1 - 0.02, 2.3, 0, 1.24, 0.7, 0.16, brickDark);
        painter.box(-1, 0, -0.06, 1.2, 2.3, 0.03, linearColor('#0c0d10'));
        painter.box(-0.4, 3, 0.5, 4.3, 0.14, 1.25, linearColor('#5a6066'));
        painter.box(-0.4, 2.98, 0.5, 4.1, 0.02, 1.1, [1, 0.93, 0.78, 0.7]);
        painter.box(-0.4, 0, 0.6, 4.3, 0.05, 1.2, linearColor('#a8a49c'));
        painter.box(0.62, 0.75, 0.09, 1.5, 1.7, 0.03, [0.55, 0.72, 0.8, 0.3]);
        for (const mullionX of [-0.14, 0.62, 1.38]) {
          painter.box(mullionX, 0.72, 0.1, 0.05, 1.76, 0.05, steel);
        }
        painter.box(-0.24, 1.25, 0.1, 0.13, 0.24, 0.03, steel);
        painter.box(-0.24, 1.4, 0.12, 0.07, 0.05, 0.01, [0.3, 0.8, 0.4, 0.95]);
      },
    );
    for (let solidX = -2.4; solidX < 1.7; solidX += 0.4) {
      scene.solid(solidX, -2.42 - 0.05, 0.25);
    }
    addSignPanel(
      scene,
      {
        x: -2.05,
        y: 1.55,
        z: -2.42 + 0.09,
      },
      0.74,
      0.42,
      `\u041F\u0410\u0420\u0410\u0414\u041D\u0410\u042F 2
\u043A\u0432. 290\u2013544`,
      {
        background: '#f4f2ea',
        textColor: '#17181a',
        pixelsPerMeter: 300,
      },
    );
    const doorBone = scene.bone();
    scene.mesh(
      {
        bone: doorBone,
      },
      (painter) => {
        painter.box(0.57, 0.06, 0, 1.12, 2.2, 0.06, linearColor('#5e3527'));
        painter.box(0.57, 1.1, 0.035, 0.5, 0.9, 0.01, [0.55, 0.72, 0.8, 0.3]);
        painter.cylinder(
          1.02,
          0.85,
          0.07,
          [
            [0.015, 0],
            [0.015, 0.5],
          ],
          steel,
          6,
        );
      },
    );
    scene.mesh(
      {
        x: 1.95,
        z: -1.35,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.19, 0],
            [0.24, 0.6],
            [0.26, 0.62],
            [0.22, 0.62],
            [0.2, 0.3],
          ],
          linearColor('#4a4f55', 0.1),
          12,
        );
      },
    );
    scene.solid(1.95, -1.35, 0.28);
    const isCold = isWinterScene(scene);
    const corgi = createCorgi(scene, {
      collarColor: '#2f8fd8',
    });
    const redCorgi = createCorgi(scene, {
      coatColor: '#b5642a',
      collarColor: '#e0304a',
    });
    const owner = scene.man({
      x: -0.35,
      z: 0.2,
      a: 60,
      top: '#7d3344',
      coat: 1,
      pants: '#5f7fa8',
      shoes: '#d8c8a8',
      hair: '#4a3222',
      style: 'curly',
      hat: isCold ? 'beanie' : 'none',
      hatc: '#e0a81e',
      rightHandPose: 1,
      height: 1.76,
    });
    const leash = createLeash(scene, 0.009, linearColor('#2f8fd8'));
    const cupBone = scene.bone();
    scene.mesh(
      {
        bone: cupBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.05,
          0,
          [
            [0.038, 0],
            [0.042, 0.1],
            [0.036, 0.1],
            [0.034, 0.02],
          ],
          linearColor('#f2c21a', 0.1),
          12,
        );
      },
    );
    const goHomeSpeech = createThoughtSign(scene, 'Пойдём домой?', 2.3);
    const stillWalkingSpeech = createThoughtSign(scene, 'Я ещё гуляю', 2);
    const syrnikiSpeech = createThoughtSign(scene, 'Дома сырники', 2.2);
    const everyEveningSpeech = createThoughtSign(scene, 'И так каждый вечер', 2.7);
    const pointAlongPath = (path: number[][], fraction: number) => {
      let totalLength = 0;
      for (let i = 1; i < path.length; i++) {
        totalLength += vectorLength(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      }
      let remaining = clampUnit(fraction) * totalLength;
      for (let segment = 1; ; segment++) {
        const dx = path[segment][0] - path[segment - 1][0];
        const dz = path[segment][1] - path[segment - 1][1];
        const segmentLength = vectorLength(dx, dz);
        if (remaining <= segmentLength || segment == path.length - 1) {
          const t = remaining / segmentLength;
          return [path[segment - 1][0] + dx * t, path[segment - 1][1] + dz * t, headingDegrees(dx, dz), clampUnit(fraction) * totalLength];
        }
        remaining -= segmentLength;
      }
    };
    const corgiPath = [
      [0.95, 1],
      [0.7, 0.1],
      [-0.6, -1.1],
      [-1, -1.8],
      [-1, -3.6],
    ];
    const redCorgiPath = [
      [-1.75, -0.9],
      [-1.3, -1.4],
      [-1, -1.9],
      [-1, -3.6],
    ];
    const ownerPath = [
      [-0.35, 0.2],
      [-0.75, -0.9],
      [-1, -1.7],
      [-1, -3.7],
    ];
    const reversedPath = (path: number[][]) => [...path].reverse();
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 28;
        const doorOpen = rampUpDown(cycleTime, 10.9, 11.4, 19, 19.6) + rampUpDown(cycleTime, 20.4, 20.9, 26.2, 26.8);
        doorBone.set({
          x: -1 - 0.57,
          z: -2.42 + 0.02,
          a: 104 * doorOpen,
        });
        {
          const redCorgiStep =
            cycleTime > 11.5 && cycleTime < 12.8
              ? pointAlongPath(redCorgiPath, (cycleTime - 11.5) / 1.3)
              : cycleTime > 21.2 && cycleTime < 23.6
                ? pointAlongPath(reversedPath(redCorgiPath), (cycleTime - 21.2) / 2.4)
                : null;
          if (redCorgiStep) {
            redCorgi.set({
              x: redCorgiStep[0],
              z: redCorgiStep[1],
              a: redCorgiStep[2],
              gaitPhase: cycleTime * 15,
            });
          } else if (cycleTime >= 12.8 && cycleTime <= 21.2) {
            redCorgi.off();
          } else {
            const settle = cycleTime >= 23.6 ? smoothStepPose(cycleTime, 23.6, 24.4) : 1;
            redCorgi.set({
              x: redCorgiPath[0][0],
              z: redCorgiPath[0][1],
              a: lerpAngle(headingDegrees(-0.45, 0.5), cycleTime > 10.2 && cycleTime < 11.5 ? 150 : 38, settle),
              sit: settle * (1 - smoothStepPose(cycleTime, 10.8, 11.2)),
              headYaw: cycleTime < 10 ? 26 * Math.sin(cycleTime * 0.7) : 0,
              headPitch: -6,
              headRoll: cycleTime > 4.6 && cycleTime < 8 ? 14 : 0,
            });
          }
        }
        {
          const corgiStep =
            cycleTime > 11.7 && cycleTime < 13.3
              ? pointAlongPath(corgiPath, (cycleTime - 11.7) / 1.6)
              : cycleTime > 22.2 && cycleTime < 25.2
                ? pointAlongPath(reversedPath(corgiPath), (cycleTime - 22.2) / 3)
                : null;
          if (corgiStep) {
            corgi.set({
              x: corgiStep[0],
              z: corgiStep[1],
              a: corgiStep[2],
              gaitPhase: cycleTime * (cycleTime < 14 ? 17 : 12),
            });
          } else if (cycleTime >= 13.3 && cycleTime <= 22.2) {
            corgi.off();
          } else {
            const lieAmount = cycleTime >= 25.2 ? smoothStepPose(cycleTime, 25.6, 26.3) : 1 - smoothStepPose(cycleTime, 11.1, 11.5);
            const isProtesting = cycleTime > 9.4 && cycleTime < 11.6;
            corgi.set({
              x: 0.95,
              z: 1,
              a: cycleTime >= 25.2 ? lerpAngle(headingDegrees(0.25, 0.9), -24, smoothStepPose(cycleTime, 25.2, 25.9)) : -24,
              lie: lieAmount,
              headPitch: isProtesting ? -12 : cycleTime > 4.4 && cycleTime < 7.6 ? 2 : 14 * lieAmount,
              headYaw: isProtesting ? -34 : cycleTime > 4.4 && cycleTime < 7.6 ? -24 : 8 * Math.sin(cycleTime * 0.5),
              headRoll: isProtesting ? 10 * Math.sin(cycleTime * 9) : 0,
            });
          }
        }
        const pleading = cycleTime > 1 && cycleTime < 7.6 ? 0.5 + 0.5 * Math.sin(cycleTime * 2.6) : 0;
        let ownerPose;
        let holdsCup = 1;
        if (cycleTime > 17 && cycleTime < 19.2) {
          const step = pointAlongPath(ownerPath, (cycleTime - 17) / 2.2);
          owner.at(step[0], step[1], step[2]);
          ownerPose = makeWalkPose(step[3] / walkCycleLength, 0.9);
        } else if (cycleTime >= 19.2 && cycleTime <= 22.9) {
          owner.at(-1, -4.5, 0);
          ownerPose = namedPoses.relax;
          holdsCup = 0;
        } else if (cycleTime > 22.9 && cycleTime < 25.3) {
          const step = pointAlongPath(reversedPath(ownerPath), (cycleTime - 22.9) / 2.4);
          owner.at(step[0], step[1], step[2]);
          ownerPose = makeWalkPose(step[3] / walkCycleLength, 0.9);
        } else {
          const ownerHeading =
            cycleTime >= 25.3
              ? lerpAngle(headingDegrees(0.4, 1.1), 62, smoothStepPose(cycleTime, 25.3, 26))
              : cycleTime > 13.2
                ? lerpAngle(62, 4, smoothStepPose(cycleTime, 13.2, 14))
                : 62;
          owner.at(-0.35, 0.2, ownerHeading);
          ownerPose = {
            ...namedPoses.relax,
            head: [
              cycleTime < 13 ? 20 : 0,
              cycleTime > 14 ? 10 * Math.sin(cycleTime * 1.3) : 0,
              cycleTime > 13.5 && cycleTime < 16.5 ? 6 : 0,
            ],
            torso: [cycleTime < 8 ? 2 - 7 * pleading : 2, 0, 0],
          };
        }
        const shrug = rampUpDown(cycleTime, 13.6, 14, 16, 16.5);
        ownerPose = poseWithHands(
          ownerPose,
          shrug > 0.5
            ? handPoses.shrugHand
            : {
                handPoint: [-0.12, 1.05 - 0.03 * pleading, 0.36 - 0.09 * pleading],
                fingerDirection: [0.1, -0.2, 1],
                palmNormal: [0.9, -0.2, 0],
                elbowDirection: [-0.5, -1, -0.4],
              },
          mirrorHandPose(cycleTime % 9 > 5.4 && cycleTime % 9 < 7 && cycleTime < 17 ? handPoses.sipCup : handPoses.holdCup),
        );
        owner.pose(ownerPose);
        if (holdsCup) {
          setBoneToHand(cupBone, owner, 'L');
        } else {
          cupBone.set(HIDDEN_PLACE);
        }
        const hand = owner.hand('R');
        const corgiNeck = corgi.neck();
        if (holdsCup && (cycleTime < 11.7 || cycleTime > 25)) {
          leash([hand.x, hand.y, hand.z], corgiNeck);
        } else if (cycleTime < 13.3 || (cycleTime > 22.4 && cycleTime <= 25)) {
          const heading = corgi.heading * DEGREE;
          leash(corgiNeck, [corgiNeck[0] - Math.sin(heading) * 0.95, 0.05, corgiNeck[2] - Math.cos(heading) * 0.95]);
        } else {
          leash(null);
        }
        goHomeSpeech.show(-0.35, 2.1, 0.3, rampUpDown(cycleTime, 0.9, 1.2, 3.8, 4.1));
        stillWalkingSpeech.show(0.95, 0.95, 1, rampUpDown(cycleTime, 4.6, 4.9, 7.6, 7.9));
        syrnikiSpeech.show(-0.35, 2.1, 0.3, rampUpDown(cycleTime, 8.3, 8.6, 11, 11.3));
        everyEveningSpeech.show(-0.35, 2.1, 0.3, rampUpDown(cycleTime, 13.8, 14.1, 16.8, 17.1));
      },
    };
  },
};

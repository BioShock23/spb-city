// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createShaft,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { createCat } from '../scene-props.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const lampScene: Scene = {
  id: 'lamp',
  title: 'Фонарщик без работы',
  words: ['фонарщик', 'фонари', 'одесская', 'электричество'],
  x: 3992.5,
  y: 749,
  yaw: 270,
  cameraView: [0.2, 7.4, 0.1, -2, 5],
  clear: 8,
  note: 'Одесская улица: в 1873-м тут зажгли первые электрические фонари. Фонарщик до сих пор переживает.',
  build(stage) {
    const lampXs = [-3.6, 0, 3.6];
    const lampZ = 0.2;
    const ironColor = linearColor('#1f2a26');
    const lampGlow = [1, 0.78, 0.42, 0.95];
    const glassColor = [0.42, 0.43, 0.42, 0.1];
    const lamps = lampXs.map((x) => {
      stage.mesh(
        {
          x,
          z: lampZ,
        },
        (postMesh) => {
          postMesh.cylinder(
            0,
            0,
            0,
            [
              [0.2, 0],
              [0.2, 0.25],
              [0.13, 0.4],
              [0.13, 0.95],
              [0.08, 1.05],
              [0.055, 3.2],
              [0.09, 3.3],
              [0.03, 3.5],
            ],
            ironColor,
          );
          postMesh.box(0, 3.05, 0, 0.7, 0.05, 0.05, ironColor);
          postMesh.cylinder(
            0,
            3.55,
            0,
            [
              [0.12, 0],
              [0.24, 0.55],
              [0.24, 0.57],
            ],
            glassColor,
            6,
          );
          postMesh.cylinder(
            0,
            4.12,
            0,
            [
              [0.28, 0],
              [0.14, 0.18],
              [0.03, 0.4],
            ],
            ironColor,
            6,
          );
        },
      );
      stage.solid(x, lampZ, 0.25);
      const light = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: light,
        },
        (lightMesh) => {
          lightMesh.cylinder(
            0,
            3.54,
            0,
            [
              [0.13, 0],
              [0.255, 0.56],
              [0.255, 0.59],
            ],
            lampGlow,
            6,
          );
          addSphereShape(lightMesh, 0, 3.85, 0, 0.15, [1, 0.9, 0.65, 0.95], 8);
        },
      );
      return light;
    });
    const halos = lampXs.map(() => {
      const halo = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: halo,
        },
        (haloMesh) => {
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * 2 * Math.PI;
            addTubePath(
              haloMesh,
              [
                [Math.cos(angle) * 0.42, 3.85 + Math.sin(angle) * 0.42, 0.02],
                [Math.cos(angle) * 0.72, 3.85 + Math.sin(angle) * 0.72, 0.02],
              ],
              [0.03, 0.008],
              lampGlow,
              4,
            );
          }
        },
      );
      return halo;
    });
    const lamplighter = stage.man({
      x: -6,
      z: 0.9,
      a: 90,
      height: 1.78,
      top: '#5a4a3a',
      coat: 1,
      pants: '#3a342c',
      hat: 'top',
      hatc: '#1c1a18',
      hair: '#b8b2a6',
      beard: 1,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const pole = stage.bone();
    const flame = stage.bone();
    stage.mesh(
      {
        man: lamplighter,
        hold: 'back',
      },
      (scarfMesh) => scarfMesh.loft([ellipseRing(0.1, 0, 0.12, 0.17, 0.14), ellipseRing(0.2, 0, 0.12, 0.15, 0.13)], linearColor('#c8302a')),
    );
    stage.mesh(
      {
        bone: pole,
      },
      (poleMesh) => {
        poleMesh.cylinder(
          0,
          -0.6,
          0,
          [
            [0.02, 0],
            [0.016, 2.75],
          ],
          linearColor('#8a6a42'),
          6,
        );
        poleMesh.cylinder(
          0,
          2.12,
          0,
          [
            [0.035, 0],
            [0.05, 0.1],
          ],
          linearColor('#b0863a', 0.1),
          8,
        );
      },
    );
    stage.mesh(
      {
        bone: flame,
      },
      (flameMesh) =>
        flameMesh.cylinder(
          0,
          2.2,
          0,
          [
            [0.045, 0],
            [0.065, 0.08],
            [0, 0.3],
          ],
          [1, 0.6, 0.12, 0.95],
          7,
        ),
    );
    stage.mesh(
      {
        x: -5.9,
        z: -1.3,
        a: 20,
      },
      (ladderMesh) => {
        for (const side of [-1, 1]) {
          ladderMesh.box(side * 0.28, 0, 0, 0.06, 2.6, 0.06, linearColor('#8a6236'));
        }
        for (let i = 0; i < 8; i++) {
          ladderMesh.box(0, 0.25 + i * 0.3, 0, 0.56, 0.045, 0.05, linearColor('#8a6236'));
        }
      },
    );
    const electrician = stage.man({
      x: 5.2,
      z: -0.9,
      a: -60,
      top: '#1f5fb5',
      pants: '#1f5fb5',
      vest: '#f0d020',
      stripe: '#e8e8e0',
      height: 1.76,
      hat: 'none',
    });
    stage.mesh(
      {
        man: electrician,
        hold: 'head',
      },
      (helmetMesh) => {
        helmetMesh.cylinder(
          0,
          0.01,
          -0.004,
          [
            [0.13, 0],
            [0.125, 0.05],
            [0.1, 0.11],
            [0.05, 0.145],
            [0, 0.15],
          ],
          linearColor('#f2f2ee', 0.1),
          12,
          0.95,
          1.1,
        );
        helmetMesh.box(0, 0.015, 0.13, 0.16, 0.015, 0.08, linearColor('#f2f2ee', 0.1));
      },
    );
    stage.mesh(
      {
        x: 5,
        z: -1.75,
      },
      (boxMesh) => {
        boxMesh.box(0, 0, 0, 0.9, 1.5, 0.4, linearColor('#7a8a8a'));
        boxMesh.box(0, 0.1, 0.205, 0.8, 1.3, 0.02, linearColor('#8c9c9c'));
        boxMesh.box(0.3, 0.75, 0.23, 0.06, 0.12, 0.04, linearColor('#c8281e'));
      },
    );
    const warningTexture = stage.paintTexture(100, 100, (painter) => {
      painter.fillStyle = '#f6c915';
      painter.beginPath();
      painter.moveTo(50, 4);
      painter.lineTo(98, 92);
      painter.lineTo(2, 92);
      painter.fill();
      painter.fillStyle = '#17181a';
      painter.beginPath();
      painter.moveTo(56, 24);
      painter.lineTo(36, 60);
      painter.lineTo(50, 60);
      painter.lineTo(42, 86);
      painter.lineTo(66, 50);
      painter.lineTo(52, 50);
      painter.fill();
    });
    stage.panel(
      {
        x: 4.85,
        y: 0.75,
        z: -1.52,
      },
      0.5,
      0.5,
      warningTexture,
    );
    const cat = createCat(
      stage,
      {
        x: 1.6,
        z: 1.3,
        scale: 1.1,
      },
      '#33363c',
    );
    const againBubble = createThoughtSign(stage, 'Опять сами…', 2.1);
    const mineBubble = createThoughtSign(stage, 'А этот — мой!', 2.3);
    const doneBubble = createThoughtSign(stage, 'Готово, дед', 2.1);
    const sighBubble = createThoughtSign(stage, 'Эх', 1.1);
    return {
      tick(time: number) {
        time = loopTime(time, 24);
        const elapsed = Math.max(0, time);
        const litAt = [3.6, 8.2, 15.4];
        lampXs.forEach((x, i) => {
          const isOn = elapsed > litAt[i] && elapsed < 22.6 - i * 0.25;
          const isShining =
            (isOn && !(elapsed < litAt[i] + 0.35 && Math.sin(elapsed * 50) > 0.2)) ||
            (i == 2 && elapsed > 13.6 && elapsed < 15 && Math.sin(elapsed * 26) > 0.72);
          lamps[i].set(
            isShining
              ? {
                  x,
                  z: lampZ,
                }
              : HIDDEN_PLACE,
          );
          const sinceLit = elapsed - litAt[i];
          halos[i].set(
            isOn && sinceLit < 1.4
              ? {
                  x,
                  z: lampZ + 0.3,
                }
              : HIDDEN_PLACE,
          );
        });
        const stopXs = [-4.5, -0.95, 2.65];
        const walkLegs = [
          [0, 2.4, -6, stopXs[0]],
          [5.4, 7.4, stopXs[0], stopXs[1]],
          [9.9, 12, stopXs[1], stopXs[2]],
          [19.4, 24, stopXs[2], -6],
        ];
        let lamplighterX = -6;
        let isWalking = 0;
        for (const [start, end, fromX, toX] of walkLegs) {
          if (elapsed >= start) {
            lamplighterX = lerp(fromX, toX, clampUnit((elapsed - start) / (end - start)));
            isWalking = elapsed < end ? 1 : 0;
          }
        }
        const isLeaving = elapsed > 19.4;
        const raise = clampUnit(
          rampUpDown(elapsed, 2.4, 3.3, 4, 4.8) + rampUpDown(elapsed, 7.4, 8, 8.6, 9.4) + rampUpDown(elapsed, 12, 13, 15.6, 16.4),
        );
        const despair = clampUnit(
          rampUpDown(elapsed, 4, 4.6, 5, 5.5) + rampUpDown(elapsed, 8.6, 9.1, 9.6, 10) + rampUpDown(elapsed, 15.8, 16.4, 19, 19.5),
        );
        const poleAngle = (4 + 10 * raise) * DEGREE;
        const poleAim = createShaft([-0.16 + 0.08 * raise, lerp(1.12, 1.36, raise), 0.36], [0, Math.cos(poleAngle), Math.sin(poleAngle)]);
        lamplighter.at(lamplighterX, 0.95, isLeaving ? -90 : lerp(90, 135, raise));
        {
          const basePose = {
            ...namedPoses.relax,
            torso: [lerp(-4, 18, despair), 0, 0],
            head: [lerp(-26 * raise, 30, despair), 0, 0],
          };
          lamplighter.pose(
            isWalking
              ? poseWithHands(
                  {
                    ...makeWalkPose(elapsed * 1.1, 0.8),
                    torso: [isLeaving ? 18 : 4, 0, 0],
                    head: [isLeaving ? 22 : 0, 0, 0],
                  },
                  poleAim.gripRight(0.12),
                )
              : blendPoses(
                  poseWithHands(basePose, poleAim.gripRight(0.12)),
                  poseWithHands(basePose, poleAim.gripRight(0.12), poleAim.gripLeft(-0.22)),
                  raise,
                ),
          );
        }
        poleAim.set(pole, lamplighter);
        if (isLeaving) {
          flame.set(HIDDEN_PLACE);
        } else {
          poleAim.set(flame, lamplighter);
        }
        const kick = rampUpDown(elapsed, 14.9, 15.2, 15.35, 15.7);
        const toBox = smoothStepPose(elapsed, 13.4, 14.2) * (1 - smoothStepPose(elapsed, 17.6, 18.6));
        electrician.at(lerp(5.2, 4.3, toBox), lerp(-0.9, 0.1, toBox), elapsed < 17.6 ? -80 : 60).pose(
          (elapsed > 13.4 && elapsed < 14.2) || (elapsed > 17.6 && elapsed < 18.6)
            ? makeWalkPose(elapsed * 1.2, 1)
            : kick > 0.02
              ? {
                  ...namedPoses.relax,
                  rightLeg: [70 * kick, 4],
                  rightKnee: 20 * kick,
                  torso: [-14 * kick, 0, 0],
                  leftArm: [20, 40, 0],
                  rightArm: [20, 40, 0],
                }
              : elapsed > 15.7 && elapsed < 17.6
                ? poseWithHands('relax', handPoses.showHand, mirrorHandPose(handPoses.handOnHip))
                : {
                    ...namedPoses.crossed,
                    head: [0, -10 + 16 * Math.sin(elapsed * 0.6), 0],
                  },
        );
        cat.set({}, 30 * Math.sin(elapsed * 0.5), 20 * Math.sin(elapsed * 1.7), 20);
        againBubble.show(lamplighterX, 2.25, 1, rampUpDown(elapsed, 4.2, 4.5, 5.4, 5.7) + rampUpDown(elapsed, 8.8, 9.1, 10, 10.2));
        mineBubble.show(2.4, 2.3, 1, rampUpDown(elapsed, 12.3, 12.6, 14.6, 14.9));
        doneBubble.show(4.6, 2.1, 0.3, rampUpDown(elapsed, 15.8, 16.1, 17.8, 18.1));
        sighBubble.show(2.5, 2.25, 1, rampUpDown(elapsed, 17.8, 18, 19.3, 19.6));
      },
    };
  },
};

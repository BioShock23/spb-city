// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  STEEL_GREY,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cameraPose,
  cityScenesState,
  hashNoise,
} from './kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const WATER_BLUE = linearColor('#5b8fa6', 0.1);

/** фигурка самоката с колёсами и рулём */
const addKickScooter = (painter: PropShape, color = '#2fb457') => {
  const frameColor = linearColor(color, 0.1);
  const addWheel = (x: number) => {
    const tyre = [-0.035, 0.035].map((z) => {
      const ring = [];
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * 2 * Math.PI;
        ring.push([x + Math.cos(angle) * 0.13, 0.13 + Math.sin(angle) * 0.13, z]);
      }
      return ring;
    });
    painter.loft(tyre, IRON_BLACK, 1);
    painter.loft(
      tyre.map((ring) => ring.map(([px, py, pz]) => [x + (px - x) * 0.4, 0.13 + (py - 0.13) * 0.4, pz * 1.2])),
      STEEL_GREY,
      1,
    );
  };
  addWheel(-0.52);
  addWheel(0.52);
  painter.box(-0.05, 0.13, 0, 0.82, 0.07, 0.17, frameColor);
  addTubePath(
    painter,
    [
      [0.52, 0.13, 0],
      [0.42, 0.4, 0],
      [0.34, 1.12, 0],
    ],
    0.032,
    frameColor,
    7,
  );
  addTubePath(
    painter,
    [
      [0.34, 1.1, -0.24],
      [0.34, 1.13, 0],
      [0.34, 1.1, 0.24],
    ],
    0.022,
    IRON_BLACK,
    6,
  );
  painter.box(0.36, 1.13, 0, 0.08, 0.05, 0.12, IRON_BLACK);
  painter.box(0.45, 0.3, 0, 0.03, 0.16, 0.13, PAINT_WHITE);
};

export const ulovScene: Scene = {
  id: 'ulov',
  title: 'Клюёт самокат',
  words: ['самокат', 'рыбак', 'рыбалка', 'макарова', 'улов', 'прокат'],
  x: -1100,
  y: 726.6,
  yaw: 184,
  cameraView: [0.5, 6.9, 0.5, -1, 2],
  clear: 7,
  note: 'Корюшка ловится весной, самокаты — весь сезон. Берут на любую наживку.',
  build(scene) {
    const fisherman = scene.man({
      x: -1.1,
      z: -0.1,
      a: 180,
      rightHandPose: 1,
      leftHandPose: 1,
      top: '#5a6a3a',
      coat: 1,
      pants: '#2f3330',
      shoes: '#22301f',
      hat: 'cap',
      hatc: '#33362a',
      beard: 1,
      fat: 0.35,
      height: 1.8,
    });
    const rodBone = scene.bone();
    scene.mesh(
      {
        bone: rodBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.35,
          0,
          [
            [0.026, 0],
            [0.02, 1.6],
          ],
          IRON_BLACK,
          7,
        );
        addTubePath(
          painter,
          [
            [0, 0.05, 0.03],
            [0, 0.05, 0.11],
          ],
          0.055,
          STEEL_GREY,
          8,
        );
      },
    );
    const rodSegments = [0, 1, 2].map(() => addStretchRod(scene, IRON_BLACK, 0.014));
    const fishingLine = addStretchRod(scene, [0.92, 0.94, 0.95, 2], 0.008, 4);
    const caughtScooter = addSceneProp(scene, (painter) => addKickScooter(painter));
    const scooterRider = scene.man({
      x: 0,
      z: -60,
      top: '#f2b51e',
      pants: '#33415c',
      hat: 'cap',
      hatc: '#f4f4f2',
      solid: false,
      height: 1.76,
    });
    scene.mesh(
      {
        man: scooterRider,
        hold: 'head',
      },
      (painter) => addSphereShape(painter, 0, 0.08, -0.01, 0.145, linearColor('#f4f4f2', 0.1), 12, 0.8),
    );
    scene.mesh(
      {
        man: scooterRider,
        hold: 'back',
      },
      (painter) => {
        painter.box(0, -0.3, -0.09, 0.4, 0.44, 0.24, linearColor('#e0307a'));
        for (let i = 0; i < 4; i++) {
          addTubePath(
            painter,
            [
              [-0.12 + i * 0.09, -0.3, -0.15],
              [-0.14 + i * 0.1, -0.75, -0.14],
            ],
            [0.035, 0.01],
            linearColor('#3f8a3a'),
            5,
          );
        }
      },
    );
    scene.mesh(
      {
        x: 3.1,
        z: -0.2,
        a: 12,
      },
      (painter) => {
        painter.box(0, 0, 0, 2.6, 0.62, 1.1, linearColor('#3a6fa8'));
        painter.box(0, 0.62, 0, 2.7, 0.05, 1.2, linearColor('#dfe6ea', 0.1));
        for (let i = 0; i < 44; i++) {
          painter.box(
            (hashNoise(i) - 0.5) * 2.5,
            0.66,
            (hashNoise(i, 2) - 0.5) * 1.05,
            0.13,
            0.09,
            0.11,
            linearColor('#e6f2f8', 0.1),
            0.7,
            0.8,
          );
        }
      },
    );
    for (const [i, color] of ['#2fb457', '#f2c21a', '#e0307a'].entries()) {
      scene.mesh(
        {
          x: 2.45 + i * 0.62,
          y: 0.78,
          z: 0.05 - i * 0.08,
          a: 102,
          pitch: 0,
          roll: 82,
        },
        (painter) => {
          addKickScooter(painter, color);
        },
      );
    }
    addSignPanel(
      scene,
      {
        x: 3.1,
        y: 0.03,
        z: 0.42,
        a: 12,
      },
      2.3,
      0.5,
      'СВЕЖИЙ УЛОВ',
      {
        background: '#ffffff',
        textColor: '#0f4f8f',
        edge: '#0f4f8f',
      },
    );
    addSignPanel(
      scene,
      {
        x: 3.1,
        y: 1.75,
        z: -0.9,
        a: 12,
      },
      1.9,
      0.62,
      `\u0421\u0410\u041C\u041E\u041A\u0410\u0422\u042B
\u041E\u0425\u041B\u0410\u0416\u0414\u0401\u041D\u041D\u042B\u0415`,
      {
        background: '#0f4f8f',
        textColor: '#ffffff',
      },
    );
    scene.mesh(
      {
        x: 3.1,
        z: -0.93,
        a: 12,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.85, 0, 0, 0.06, 2.4, 0.05, IRON_BLACK);
        }
      },
    );
    scene.mesh(
      {
        x: -2.1,
        z: 0.3,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.15, 0],
            [0.19, 0.32],
          ],
          linearColor('#3a6fa8', 0.1),
          12,
        );
        painter.cylinder(
          0.02,
          0.2,
          0,
          [
            [0, 0],
            [0.17, 0],
          ],
          WATER_BLUE,
          12,
        );
      },
    );
    const cat = createCat(
      scene,
      {
        x: -3.7,
        z: 0.35,
        a: 70,
        scale: 1.05,
      },
      '#d07a2c',
    );
    const splashDrops = addPropSet(scene, 26, (painter) => addSphereShape(painter, 0, 0, 0, 0.05, linearColor('#a8cfe0', 0.1), 5));
    const ripples = addPropSet(scene, 3, (painter) =>
      painter.loft(
        [ellipseRing(0, 0, 0, 0.94, 0.94, 20), ellipseRing(0.02, 0, 0, 1, 1, 20), ellipseRing(0, 0, 0, 1.06, 1.06, 20)],
        linearColor('#a8c4ce', 0.1),
      ),
    );
    const biteBubble = createThoughtSign(scene, 'Клюёт!', 1.7);
    const pullBubble = createThoughtSign(scene, 'Крупный! Тяни!', 2.4);
    const rentBubble = createThoughtSign(scene, 'Аренда ещё идёт!', 2.7);
    const lodgerBubble = createThoughtSign(scene, 'Опять с жильцом', 2.6);
    const waterLevel = -2.32;
    const passerby = scene.man({
      x: 0.3,
      z: 1.2,
      a: 200,
      phone: 1,
      isFemale: 1,
      long: 1,
      top: '#5a8ad0',
      skirt: 1,
      hair: '#6a3a1a',
    });
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 19);
        const time = Math.max(0, sceneTime);
        const unusedPhase = time < 2.6 ? 0 : time < 7.4 ? 1 : 0;
        const struggle = smoothStepPose(time, 2.6, 3.4) * (1 - smoothStepPose(time, 7.2, 8));
        const jerk = struggle * Math.sin(time * 17) * 0.6;
        const haulProgress = clampUnit((time - 7) / 2);
        const haulEase = smoothStepPose(time, 7, 9);
        let catchX = 0.25;
        let catchY = waterLevel - 1.6;
        let catchZ = -4.2;
        let catchRoll = 0;
        if (time >= 7) {
          catchX = lerp(0.25, 0.6, haulProgress);
          catchZ = lerp(-4.2, -0.2, haulProgress);
          catchY = haulProgress < 1 ? lerp(waterLevel - 1.4, 0, haulProgress) + 4 * 2.6 * haulProgress * (1 - haulProgress) : 0;
          catchRoll = haulProgress < 1 ? 24 * Math.sin(haulProgress * Math.PI) : 0;
        }
        const rideTime = time > 13 ? time - 13 : 0;
        if (rideTime) {
          catchX = 0.6 + 0.9 * rideTime + 0.55 * rideTime * rideTime;
          catchZ = -0.2 + 1.75 * smoothStepPose(rideTime, 0.1, 1.3);
        }
        const isCatchVisible = time >= 7 && time < 17.4;
        caughtScooter.set(
          isCatchVisible
            ? {
                x: catchX,
                y: catchY,
                z: catchZ,
                roll: catchRoll + ((haulProgress < 1) as boolean, 0),
              }
            : HIDDEN_PLACE,
        );
        if (isCatchVisible) {
          const landingBounce = haulProgress >= 1 && time < 9.7 ? Math.sin(((time - 9) / 0.7) * Math.PI) * 0.14 : 0;
          scooterRider.at(
            catchX - 0.08,
            catchZ,
            rideTime
              ? lerp(60, 90, smoothStepPose(rideTime, 0.3, 1.3))
              : lerp(90, 30, smoothStepPose(time, 9.6, 10.2) * (1 - smoothStepPose(time, 12.3, 12.8))),
          );
          scooterRider.y = catchY + 0.19 - landingBounce * 0.4;
          const isWaving = time > 9.8 && time < 12.6;
          scooterRider.pose({
            ...namedPoses.stand,
            leftKnee: 14 + landingBounce * 160,
            rightKnee: 22 + landingBounce * 160,
            leftLeg: [12 + landingBounce * 90, 3],
            rightLeg: [-10 + landingBounce * 90, 3],
            roll: -catchRoll * 0.6,
            torso: [8, 0, 0],
            leftGrip: handPoses.to(scooterRider, [catchX + 0.36, catchY + 1.12, catchZ - 0.2], [0, -0.3, 1], [0, -1, -0.3]),
            rightGrip: isWaving
              ? handPoses.shiftGrip(handPoses.waveHand, 0.05 * Math.sin(time * 9), 0, 0)
              : handPoses.to(scooterRider, [catchX + 0.36, catchY + 1.12, catchZ + 0.2], [0, -0.3, 1], [0, -1, -0.3]),
            head: [-4, 0, 0],
            free: 1,
          });
        } else {
          scooterRider.at(0, -60, 0);
          scooterRider.y = -9;
          scooterRider.pose('stand');
        }
        const unused = [0, 0, 0];
        const rodAngle = lerp(-62, -24, Math.max(struggle * 0.7, haulEase * (1 - smoothStepPose(time, 10, 12)))) + jerk * 3;
        const rodDirection = [0, Math.cos(rodAngle * DEGREE), -Math.sin(rodAngle * DEGREE)];
        const rightGrip = {
          ...handPoses.grip(0, [-0.02, 1.17, 0.34], rodDirection, [1, 0, 0]),
          root: 1,
        };
        const leftGrip = {
          ...handPoses.grip(1, [0.02, 1.17 - 0.27 * rodDirection[1], 0.34 - 0.27 * rodDirection[2]], rodDirection, [-1, 0, 0]),
          root: 1,
        };
        fisherman
          .at(
            -1.1,
            -0.1,
            time > 9.4 && time < 16 ? lerp(180, 90, smoothStepPose(time, 9.4, 10) * (1 - smoothStepPose(time, 15.2, 16))) : 180,
          )
          .pose(
            time > 12.8 && time < 15.4
              ? composePose('relax', rightGrip, handPoses.toLeftHand(handPoses.shrugHand), {
                  head: [0, 0, -10],
                })
              : {
                  ...namedPoses.relax,
                  rightGrip,
                  leftGrip,
                  torso: [6 - 22 * struggle, 0, 0],
                  leftLeg: [22 * struggle, 5],
                  rightLeg: [-14 * struggle, 5],
                  leftKnee: 22 * struggle,
                  head: [4, 0, 0],
                },
          );
        const hand = fisherman.hand('R');
        const heading = fisherman.a * DEGREE;
        const rodPitch = -rodAngle * DEGREE;
        const unusedFlag = !(time > 12.8 && time < 15.4);
        const dirX = Math.sin(heading) * Math.sin(rodPitch);
        const dirZ = Math.cos(heading) * Math.sin(rodPitch);
        const dirY = Math.cos(rodPitch);
        let joint = [hand.x + dirX * 1.2, hand.y + dirY * 1.2, hand.z + dirZ * 1.2];
        rodBone.set({
          x: hand.x,
          y: hand.y,
          z: hand.z,
          a: -fisherman.a,
          pitch: -rodAngle,
        });
        const bend = 0.5 * struggle + 0.45 * (isCatchVisible && time < 9 ? 1 : 0);
        rodSegments.forEach((segment, i) => {
          const t = (i + 1) / 3;
          const nextJoint = [
            hand.x + dirX * (1.2 + 1.1 * t),
            hand.y + dirY * (1.2 + 1.1 * t) - bend * t * t * 1.4,
            hand.z + dirZ * (1.2 + 1.1 * t) + (heading ? -1 : 0) * 0,
          ];
          segment.set(joint, nextJoint);
          joint = nextJoint;
        });
        const lineEnd =
          time < 7
            ? [0.25 + 0.2 * struggle * Math.sin(time * 9), waterLevel, -4.2]
            : time < 9.8
              ? [catchX + 0.34, catchY + 1.12, catchZ]
              : [joint[0] + 0.1, joint[1] - 1.1, joint[2]];
        fishingLine.set(joint, lineEnd);
        ripples.forEach((ripple, i) => {
          const spread = fract(time * (0.5 + struggle) + i / 3);
          ripple.set(
            time < 8.2
              ? {
                  x: lineEnd[0] * (time < 7 ? 1 : 0) + (time < 7 ? 0 : 0.25),
                  y: waterLevel + 0.02,
                  z: -4.2,
                  scale: [0.15 + spread * (0.6 + struggle), 1, 0.15 + spread * (0.6 + struggle)],
                }
              : HIDDEN_PLACE,
          );
        });
        splashDrops.forEach((drop, i) => {
          if (time > 6.9 && time < 8.6) {
            const age = time - 7 - hashNoise(i, 4) * 0.4;
            const speed = 2.5 + hashNoise(i) * 3;
            const angle = hashNoise(i, 2) * 6.28;
            const y = waterLevel + speed * age - 4.9 * age * age;
            drop.set(
              age > 0 && y > waterLevel
                ? {
                    x: 0.25 + Math.cos(angle) * age * 1.3,
                    y,
                    z: -4.2 + Math.sin(angle) * age * 1.3,
                    scale: 1.5,
                  }
                : HIDDEN_PLACE,
            );
          } else if (time > 8.6 && time < 14) {
            const progress = fract(time * 1.4 + hashNoise(i));
            drop.set({
              x: catchX + (hashNoise(i, 2) - 0.5) * 0.8,
              y: Math.max(0.02, catchY + 1.1 * (1 - progress * progress * 1.4)),
              z: catchZ + (hashNoise(i, 3) - 0.5) * 0.3,
              scale: 0.8,
            });
          } else {
            drop.set(HIDDEN_PLACE);
          }
        });
        const unusedTen = time > 7 && time < 13 ? 10 : 0;
        passerby.at(-2.75 + 0.25 * smoothStepPose(time, 3, 4), 1.1, time > 3 ? 150 : 165).pose(
          time > 7 && time < 9.6
            ? composePose('phone', 0, handPoses.toLeftHand(handPoses.handOnCheek), {
                head: [-6, 0, 0],
              })
            : time > 9.6 && time < 15
              ? cameraPose()
              : namedPoses.phone,
        );
        cat.set({}, time > 7 && time < 10 ? -20 : 20 * Math.sin(time * 0.8), 20 * Math.sin(time * 2), time > 7 && time < 10 ? -16 : 0);
        biteBubble.show(-1.1, 2.2, 0.1, rampUpDown(time, 2.6, 2.8, 4.4, 4.6));
        pullBubble.show(-1.1, 2.2, 0.1, rampUpDown(time, 4.8, 5, 7, 7.2));
        rentBubble.show(catchX - 0.1, 2.35, catchZ + 0.2, rampUpDown(time, 9.8, 10.1, 12.7, 12.9));
        lodgerBubble.show(-1.1, 2.2, 0.1, rampUpDown(time, 13.4, 13.7, 16.4, 16.7));
      },
    };
  },
};

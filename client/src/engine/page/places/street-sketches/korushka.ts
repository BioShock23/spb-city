// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  actorToWorldSpace,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createShaft,
  createThoughtSign,
  isWinterScene,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const korushkaScene: Scene = {
  id: 'korushka',
  title: 'Корюшка пахнет огурцом',
  words: ['корюшка', 'огурец', 'рыбаки', 'весна', 'рыба'],
  x: -830.5,
  y: 82.9,
  yaw: 330,
  cameraView: [-1.8, 5.6, 0.6, -2, 0],
  clear: 7,
  note: 'Пахнет огурцом, плавает как рыба. Корюшка пошла, значит, весна.',
  build(stage) {
    const silver = linearColor('#b9c8d2', 0.1);
    const darkSilver = linearColor('#5f7a86', 0.1);
    const cucumberGreen = linearColor('#3f8a2e');
    const addSmelt = (mesh: PropShape, x: number, y: number, z: number, scale = 1, yaw = 0) => {
      const cosine = Math.cos(yaw);
      const sine = Math.sin(yaw);
      const spine = [-0.17, -0.1, 0.02, 0.1, 0.15].map((along) => [x + along * scale * cosine, y, z + along * scale * sine]);
      addTubePath(mesh, spine, [0.012 * scale, 0.03 * scale, 0.038 * scale, 0.028 * scale, 0.006 * scale], silver, 7);
      mesh.box(
        x - 0.19 * scale * cosine,
        y - 0.03 * scale,
        z - 0.19 * scale * sine,
        0.05 * scale,
        0.06 * scale,
        0.05 * scale,
        darkSilver,
        0.6,
      );
    };
    stage.mesh(
      {
        x: 2.6,
        z: 0.2,
        a: -14,
      },
      (stallMesh) => {
        stallMesh.box(0, 0.72, 0, 2.1, 0.05, 0.85, linearColor('#8a6236'));
        for (const x of [-0.95, 0.95]) {
          for (const z of [-0.36, 0.36]) {
            stallMesh.box(x, 0, z, 0.06, 0.72, 0.06, linearColor('#6b4a28'));
          }
        }
        stallMesh.box(0, 0.775, 0, 1.9, 0.008, 0.78, linearColor('#dcd8cc'));
        for (let i = 0; i < 7; i++) {
          stallMesh.box(-0.7 + (i % 4) * 0.4, 0.784, -0.2 + (i >> 2) * 0.36, 0.3, 0.002, 0.1, linearColor('#9a978e'));
        }
        for (let i = 0; i < 26; i++) {
          addSmelt(
            stallMesh,
            -0.75 + (i % 9) * 0.19,
            0.81 + 0.045 * ((i / 9) | 0),
            -0.16 + ((i * 7) % 5) * 0.09,
            1.05,
            (((i * 13) % 7) - 3) * 0.16,
          );
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 2.6,
        y: 0,
        z: 0.66,
        a: -14,
      },
      1.9,
      0.62,
      'КОРЮШКА',
      {
        background: '#0f4f8f',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const seller = stage.man({
      x: 2.7,
      z: -0.55,
      a: -12,
      isFemale: 1,
      height: 1.6,
      top: '#5a7a9a',
      coat: 1,
      skirt: 1,
      hair: '#d8d4cc',
      hat: 'beanie',
      hatc: '#e0467a',
      fat: 0.8,
    });
    stage.mesh(
      {
        man: seller,
        hold: 'hip',
      },
      (apronMesh) => apronMesh.box(0, -0.5, 0.27, 0.4, 0.6, 0.02, linearColor('#f4f0e4'), 1, 1.1),
    );
    const fishers = ([
      ['#4a5a3a', -3.6],
      ['#6a5a3a', -2.2],
      ['#33415c', 5.2],
    ] as [string, number][]).map(([color, x], i) =>
      stage.man({
        x,
        z: -1.1,
        a: 180,
        top: color,
        pants: '#2f3330',
        hat: i == 1 ? 'hood' : 'beanie',
        hatc: i == 1 ? undefined : '#3a3f33',
        coat: i == 0 ? 1 : 0,
        fat: 0.4,
        height: 1.7 + 0.07 * i,
        rightHandPose: 1,
        leftHandPose: 1,
      }),
    );
    const rods = fishers.map(() => {
      const rod = stage.bone();
      stage.mesh(
        {
          bone: rod,
        },
        (rodMesh) =>
          rodMesh.cylinder(
            0,
            0,
            0,
            [
              [0.018, 0],
              [0.007, 3],
            ],
            linearColor('#2a2320'),
            6,
          ),
      );
      return rod;
    });
    const lines = fishers.map(() => {
      const line = stage.bone();
      stage.mesh(
        {
          bone: line,
        },
        (lineMesh) =>
          lineMesh.cylinder(
            0,
            0,
            0,
            [
              [0.007, -1],
              [0.007, 0],
            ],
            [0.9, 0.9, 0.9, 2],
            4,
          ),
      );
      return line;
    });
    const iceHoles = fishers.map(() => {
      const iceHole = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: iceHole,
        },
        (holeMesh) => {
          holeMesh.cylinder(
            0,
            0,
            0,
            [
              [0.62, 0],
              [0.55, 0.09],
              [0.4, 0.07],
              [0.36, 0.02],
              [0, 0.02],
            ],
            linearColor('#e6f0f6'),
            14,
          );
          holeMesh.cylinder(
            0,
            0.03,
            0,
            [
              [0.37, 0],
              [0, 0.004],
            ],
            [0.01, 0.03, 0.05, 0.1],
            14,
          );
        },
      );
      return iceHole;
    });
    for (const x of [-4.2, -1.4]) {
      stage.mesh(
        {
          x,
          z: -1.1 + 0.5,
        },
        (bucketMesh) => {
          bucketMesh.cylinder(
            0,
            0,
            0,
            [
              [0.15, 0],
              [0.19, 0.34],
            ],
            linearColor('#c8ccd0', 0.1),
            12,
          );
          for (let i = 0; i < 8; i++) {
            addSmelt(bucketMesh, Math.cos(i * 2.4) * 0.07, 0.32 + 0.02 * (i % 3), Math.sin(i * 2.4) * 0.07, 0.8, i);
          }
        },
      );
    }
    const giantCucumber = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: giantCucumber,
      },
      (cucumberMesh) => {
        addTubePath(
          cucumberMesh,
          [
            [0, 0.55, 0],
            [0.05, 0.4, 0],
            [0.08, 0.1, 0],
            [0.05, -0.3, 0],
            [-0.02, -0.5, 0],
          ],
          [0.03, 0.13, 0.16, 0.14, 0.03],
          cucumberGreen,
          12,
        );
        for (let i = 0; i < 20; i++) {
          const angle = i * 2.4;
          const y = -0.35 + i * 0.037;
          addSphereShape(cucumberMesh, 0.06 + Math.cos(angle) * 0.145, y, Math.sin(angle) * 0.145, 0.024, linearColor('#7ac04a'), 5);
        }
        cucumberMesh.cylinder(
          0,
          0.54,
          0,
          [
            [0.02, 0],
            [0.012, 0.12],
          ],
          linearColor('#6b8a3a'),
          5,
        );
      },
    );
    const taster = stage.man({
      x: 0.3,
      z: 0.5,
      a: 0,
      top: '#c8302a',
      pants: '#33415c',
      hair: '#3a2414',
      height: 1.8,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const handFish = stage.bone();
    const handCucumber = stage.bone();
    stage.mesh(
      {
        bone: handFish,
      },
      (fishMesh) => addSmelt(fishMesh, 0, 0, 0, 2.4, 0),
    );
    stage.mesh(
      {
        bone: handCucumber,
      },
      (handCucumberMesh) =>
        addTubePath(
          handCucumberMesh,
          [
            [-0.22, 0, 0],
            [-0.14, 0, 0],
            [0.1, 0.02, 0],
            [0.22, 0, 0],
          ],
          [0.02, 0.055, 0.06, 0.015],
          cucumberGreen,
          10,
        ),
    );
    const cucumberBubble = createThoughtSign(stage, 'Огурец?..', 1.8);
    const fishBubble = createThoughtSign(stage, 'Рыба?..', 1.6);
    const bigOneBubble = createThoughtSign(stage, 'Крупная пошла!', 2.4);
    const troubleBubble = createThoughtSign(stage, 'Да что ж такое', 2.1);
    return {
      tick(time: number) {
        time = loopTime(time, 18);
        const isWinter = isWinterScene(stage);
        const elapsed = Math.max(0, time);
        const sniffSide = elapsed < 9 ? Math.floor(elapsed / 1.5) % 2 : -1;
        const sniffAmount = elapsed < 9 ? Math.sin(((elapsed % 1.5) / 1.5) * Math.PI) : 0;
        const lookBack = elapsed > 9 && elapsed < 16.4 ? smoothStepPose(elapsed, 9.4, 10) * (1 - smoothStepPose(elapsed, 15.8, 16.4)) : 0;
        const sniffPose = {
          ...namedPoses.relax,
          head: [8 * sniffAmount, sniffSide == 0 ? 10 * sniffAmount : sniffSide == 1 ? -10 * sniffAmount : 0, 0],
        };
        const lowHand = makeHandPose('R', [-0.21, 1.13, 0.33], [0.55, 1, 0.1]);
        const noseHand = makeHandPose('R', [-0.13, 1.5, 0.25], [1, 0.12, 0], [0, -0.1, 1], [-0.8, -1, 0.1]);
        taster.at(0.3, 0.5, lookBack * -150).pose(
          blendPoses(
            blendPoses(
              poseWithHands(sniffPose, lowHand, mirrorHandPose(lowHand)),
              poseWithHands(sniffPose, sniffSide == 1 ? noseHand : lowHand, mirrorHandPose(sniffSide == 0 ? noseHand : lowHand)),
              sniffAmount,
            ),
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [-14, 0, 0],
                torso: [-6, 0, 0],
              },
              makeHandPose('R', [-0.36, 1.12, 0.27], [-0.1, 1, 0.3]),
              mirrorHandPose(makeHandPose('R', [-0.36, 1.12, 0.27], [-0.1, 1, 0.3])),
            ),
            lookBack,
          ),
        );
        setBoneToHand(handCucumber, taster, 'L', {
          roll: 90,
          y: 0.05,
        });
        setBoneToHand(handFish, taster, 'R', {
          roll: 90,
          y: 0.1,
        });
        const catchAmount = smoothStepPose(elapsed, 9.2, 10.6) * (1 - smoothStepPose(elapsed, 16.6, 17.8));
        const bite = rampUpDown(elapsed, 8.2, 8.8, 9.2, 9.6);
        fishers.forEach((fisher, i) => {
          const pull = i == 1 ? catchAmount : 0;
          const jerk = i == 1 ? bite * 4 * Math.sin(elapsed * 30) : 0;
          const rodPitch = lerp(-68, -34, pull) + 3 * Math.sin(elapsed * 0.9 + i) + jerk;
          const rodTurn = i == 1 ? 40 * pull : 0;
          const rodAim = createShaft(
            [-0.06, 1 + 0.06 * pull, 0.15],
            [
              Math.sin(rodPitch * DEGREE) * Math.sin(rodTurn * DEGREE),
              Math.cos(rodPitch * DEGREE),
              -Math.sin(rodPitch * DEGREE) * Math.cos(rodTurn * DEGREE),
            ],
          );
          fisher.pose(
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [4 - 12 * pull - 6 * (i == 1 ? bite : 0), 0, 0],
                head: [14 - 20 * pull, i != 1 && elapsed > 10.4 && elapsed < 16 ? (i ? -60 : 60) : 0, 0],
              },
              rodAim.gripRight(0.08),
              rodAim.gripLeft(0.42),
            ),
          );
          rodAim.set(rods[i], fisher);
          const tip = (([x, y, z]) => ({
            x,
            y,
            z,
          }))(actorToWorldSpace(fisher, rodAim.origin));
          const reach = 3 * Math.sin(rodPitch * DEGREE);
          const lineY = tip.y + 3 * Math.cos(rodPitch * DEGREE);
          const lineZ = tip.z + reach * Math.cos(rodTurn * DEGREE);
          const lineX = tip.x - reach * Math.sin(rodTurn * DEGREE);
          const hookY = i == 1 ? lerp(-2.4, 1.75, catchAmount) : -2.4;
          lines[i].set({
            x: lineX,
            y: lineY,
            z: lineZ,
            scale: [1, Math.max(0.05, lineY - hookY), 1],
          });
          iceHoles[i].set(
            isWinter
              ? {
                  x: tip.x,
                  y: -2.32,
                  z: tip.z - 2.78,
                }
              : HIDDEN_PLACE,
          );
          if (i == 1) {
            giantCucumber.set(
              catchAmount > 0.02
                ? {
                    x: lineX + 0.06 * Math.sin(elapsed * 2.6) * catchAmount,
                    y: hookY - 0.62,
                    z: lineZ,
                    scale: 1.25,
                    a: elapsed * 50,
                    roll: 8 * Math.sin(elapsed * 2.6),
                  }
                : HIDDEN_PLACE,
            );
          }
        });
        {
          const sellerPose = {
            ...namedPoses.relax,
            head: [2, elapsed > 10.4 && elapsed < 16 ? -60 : 10 * Math.sin(elapsed * 0.8), 0],
          };
          seller.pose(
            blendPoses(
              poseWithHands(sellerPose, handPoses.handOnHip, mirrorHandPose(handPoses.handOnHip)),
              poseWithHands(sellerPose, handPoses.showHand, mirrorHandPose(handPoses.handOnHip)),
              smoothStepPose(Math.sin(elapsed * 1.1), 0.1, 0.7),
            ),
          );
        }
        cucumberBubble.show(0.75, 2.05, 0.5, elapsed < 9 && sniffSide == 0 ? rampUpDown(elapsed % 1.5, 0.35, 0.5, 1.15, 1.35) : 0);
        fishBubble.show(-0.15, 2.05, 0.5, elapsed < 9 && sniffSide == 1 ? rampUpDown(elapsed % 1.5, 0.35, 0.5, 1.15, 1.35) : 0);
        bigOneBubble.show(-2.2, 3, -1, rampUpDown(elapsed, 10.6, 10.9, 14, 14.4));
        troubleBubble.show(0.6, 2.05, 0.5, rampUpDown(elapsed, 12.4, 12.7, 15.6, 16));
      },
    };
  },
};

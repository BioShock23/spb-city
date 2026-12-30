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
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  tossInArc,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const chizhikScene: Scene = {
  id: 'chizhik',
  title: 'Чижик-Пыжик и рюмка на верёвочке',
  words: ['чижик', 'пыжик', 'монетка', 'свадьба', 'фонтанка'],
  x: 1226.5,
  y: 283,
  yaw: 125,
  cameraView: [1.2, 2.7, -0.8, -2.2, 1],
  clear: 7,
  note: 'Чижик, 11 сантиметров бронзы. Его крали столько раз, что пора вешать не табличку, а сигнализацию.',
  build(stage) {
    const groom = stage.man({
      x: -0.5,
      z: -2.6,
      a: 180,
      top: '#101114',
      coat: 0,
      pants: '#101114',
      hair: '#2a1a10',
      height: 1.84,
      rightHandPose: 1,
    });
    const bride = stage.man({
      x: 0.75,
      z: -2.6 + 0.3,
      a: 235,
      isFemale: 1,
      top: '#f6f4ee',
      skirt: 1,
      hair: '#8a5a2a',
      long: 1,
      height: 1.68,
    });
    stage.mesh(
      {
        man: bride,
        hold: 'hip',
      },
      (gownMesh) => {
        const white = linearColor('#f6f4ee');
        gownMesh.loft(
          [
            ellipseRing(-0.94, 0, -0.08, 0.78, 0.8, 18),
            ellipseRing(-0.6, 0, -0.05, 0.62, 0.62, 18),
            ellipseRing(-0.2, 0, 0, 0.36, 0.32, 18),
            ellipseRing(0.06, 0, 0, 0.17, 0.13, 18),
          ],
          white,
        );
      },
    );
    stage.mesh(
      {
        man: bride,
        hold: 'head',
      },
      (veilMesh) =>
        veilMesh.loft(
          [
            ellipseRing(-1, 0, -0.3, 0.34, 0.1, 10),
            ellipseRing(-0.3, 0, -0.16, 0.2, 0.08, 10),
            ellipseRing(0.1, 0, -0.07, 0.12, 0.09, 10),
            ellipseRing(0.17, 0, -0.02, 0.05, 0.05, 10),
          ],
          linearColor('#ffffff'),
        ),
    );
    const coinCatcher = stage.man({
      x: -3.9,
      z: -2.6,
      a: 180,
      top: '#5a6a3a',
      pants: '#3a3a34',
      hat: 'beanie',
      hatc: '#c23a2a',
      coat: 1,
      fat: 0.5,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const thrower = stage.man({
      x: 2.5,
      z: -2.6 + 0.4,
      a: 200,
      top: '#2a7fc4',
      pants: '#cdbb90',
      hat: 'cap',
      hatc: '#f0f0f0',
      height: 1.72,
    });
    const photoGirl = stage.man({
      x: 3.5,
      z: -2.6 + 0.2,
      a: 190,
      isFemale: 1,
      top: '#e0467a',
      pants: '#33415c',
      long: 1,
      hair: '#d8b060',
      height: 1.6,
      phone: 1,
    });
    const rod = stage.bone();
    const groomString = stage.bone();
    const shotGlass = stage.bone();
    const coinCup = stage.bone();
    const coins: Bone[] = [];
    const catcherString = stage.bone();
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
            [0.02, 0],
            [0.008, 2.4],
          ],
          linearColor('#3a2a1a'),
          6,
        ),
    );
    stage.mesh(
      {
        bone: groomString,
      },
      (stringMesh) =>
        stringMesh.cylinder(
          0,
          0,
          0,
          [
            [0.012, -1],
            [0.012, 0],
          ],
          [0.95, 0.95, 0.9, 2],
          4,
        ),
    );
    stage.mesh(
      {
        bone: catcherString,
      },
      (lineMesh) =>
        lineMesh.cylinder(
          0,
          0,
          0,
          [
            [0.009, -1],
            [0.009, 0],
          ],
          [0.9, 0.9, 0.9, 2],
          4,
        ),
    );
    stage.mesh(
      {
        bone: shotGlass,
      },
      (glassMesh) => {
        glassMesh.cylinder(
          0,
          -0.3,
          0,
          [
            [0.09, 0],
            [0.09, 0.015],
            [0.015, 0.03],
            [0.015, 0.13],
            [0.08, 0.17],
            [0.1, 0.3],
          ],
          [0.75, 0.85, 0.95, 0.1],
          10,
        );
        glassMesh.cylinder(
          0,
          -0.12,
          0,
          [
            [0, 0],
            [0.085, 0.01],
            [0.095, 0.07],
            [0, 0.07],
          ],
          [0.95, 0.6, 0.1, 0.1],
          10,
        );
      },
    );
    stage.mesh(
      {
        bone: coinCup,
      },
      (cupMesh) => {
        cupMesh.cylinder(
          0,
          -0.16,
          0,
          [
            [0.08, 0],
            [0.08, 0.12],
            [0.02, 0.16],
          ],
          linearColor('#c8281e', 0.1),
          10,
        );
        for (let i = 0; i < 9; i++) {
          cupMesh.cylinder(
            Math.cos(i * 2.4) * 0.08,
            -0.2 - (i % 3) * 0.03,
            Math.sin(i * 2.4) * 0.08,
            [
              [0.045, 0],
              [0.045, 0.012],
            ],
            linearColor('#e0b040', 0.1),
            8,
          );
        }
      },
    );
    for (let i = 0; i < 7; i++) {
      const coin = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: coin,
        },
        (coinMesh) =>
          coinMesh.cylinder(
            0,
            -0.01,
            0,
            [
              [0, 0],
              [0.06, 0],
              [0.06, 0.02],
              [0, 0.02],
            ],
            linearColor('#f2c440', 0.1),
            10,
          ),
      );
      coins.push(coin);
    }
    stage.mesh(
      {
        x: -4.7,
        z: -2.6 + 0.45,
      },
      (bucketMesh) => {
        bucketMesh.cylinder(
          0,
          0,
          0,
          [
            [0.16, 0],
            [0.19, 0.32],
          ],
          linearColor('#4a5a66', 0.1),
          12,
        );
        addSphereShape(bucketMesh, 0, 0.3, 0, 0.17, linearColor('#e0b040', 0.1), 10, 0.5);
      },
    );
    const nicheX = -2.3;
    const nicheY = 1.72;
    const nicheZ = -2.1;
    const bronze = linearColor('#a8742c', 0.1);
    const frameColor = linearColor('#b98a35', 0.1);
    stage.mesh(
      {
        x: nicheX,
        z: nicheZ,
      },
      (standMesh) => {
        standMesh.cylinder(
          0,
          0,
          0,
          [
            [0.3, 0],
            [0.3, 0.06],
            [0.07, 0.1],
            [0.06, 0.95],
          ],
          linearColor('#33424c', 0.1),
          12,
        );
        for (let i = 0; i < 28; i++) {
          const angle = (i / 28) * 2 * Math.PI;
          const nextAngle = ((i + 1) / 28) * 2 * Math.PI;
          addTubePath(
            standMesh,
            [
              [Math.cos(angle) * 0.8, nicheY + Math.sin(angle) * 0.8, 0.12],
              [Math.cos(nextAngle) * 0.8, nicheY + Math.sin(nextAngle) * 0.8, 0.12],
            ],
            0.065,
            frameColor,
            6,
          );
        }
      },
    );
    stage.mesh(
      {
        x: nicheX,
        y: nicheY,
        z: nicheZ,
        pitch: 90,
      },
      (waterDisc) =>
        waterDisc.cylinder(
          0,
          0,
          0,
          [
            [0, 0],
            [0.79, 0],
          ],
          [0.16, 0.33, 0.4, 2],
          28,
        ),
    );
    stage.mesh(
      {
        x: nicheX,
        y: nicheY,
        z: nicheZ,
      },
      (chizhikMesh) => {
        chizhikMesh.box(0, -0.62, 0.12, 1, 0.2, 0.2, linearColor('#8d8a86'));
        addSphereShape(chizhikMesh, -0.12, -0.12, 0.14, 0.24, bronze, 14, 0.95, 1.2, 0.6);
        addSphereShape(chizhikMesh, 0.13, 0.17, 0.14, 0.15, bronze, 12, 1, 1, 0.75);
        chizhikMesh.cylinder(
          0.27,
          0.16,
          0.14,
          [
            [0.045, -0.03],
            [0.045, 0.03],
          ],
          linearColor('#5a3a18', 0.1),
          6,
          1.6,
          0.8,
        );
        addSphereShape(chizhikMesh, 0.17, 0.21, 0.25, 0.022, [0.01, 0.01, 0.01, 0.1], 6);
        addTubePath(
          chizhikMesh,
          [
            [-0.32, -0.14, 0.14],
            [-0.62, -0.3, 0.14],
          ],
          [0.08, 0.03],
          bronze,
        );
        addSphereShape(chizhikMesh, -0.16, -0.1, 0.27, 0.13, linearColor('#8a5a20', 0.1), 8, 0.7, 1.4, 0.4);
        for (const x of [-0.12, 0.02]) {
          chizhikMesh.cylinder(
            x,
            -0.44,
            0.16,
            [
              [0.018, 0],
              [0.018, 0.14],
            ],
            linearColor('#5a3a18', 0.1),
            5,
          );
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: nicheX,
        y: 0.98,
        z: nicheZ + 0.17,
      },
      1.25,
      0.24,
      'ЧИЖИК ×20',
      {
        background: '#0f5c9c',
        textColor: '#ffffff',
      },
    );
    stage.solid(nicheX, nicheZ, 0.4);
    const ledgeGlass = stage.bone();
    stage.mesh(
      {
        bone: ledgeGlass,
      },
      (ledgeGlassMesh) => {
        ledgeGlassMesh.cylinder(
          0,
          -0.22,
          0,
          [
            [0.1, 0],
            [0.1, 0.015],
            [0.018, 0.03],
            [0.018, 0.13],
            [0.1, 0.19],
            [0.12, 0.36],
          ],
          [0.85, 0.92, 1, 0.1],
          10,
          1,
          0.4,
        );
        ledgeGlassMesh.cylinder(
          0,
          -0.03,
          0,
          [
            [0, 0],
            [0.108, 0.01],
            [0.114, 0.08],
            [0, 0.08],
          ],
          linearColor('#c0202c', 0.1),
          10,
          1,
          0.45,
        );
        ledgeGlassMesh.cylinder(
          0,
          0.14,
          0,
          [
            [0.007, 0],
            [0.007, 0.5],
          ],
          [0.9, 0.9, 0.85, 2],
          4,
        );
      },
    );
    const bitterBubble = createThoughtSign(stage, 'Горько!', 1.6);
    const clinkBubble = createThoughtSign(stage, 'Дзынь!', 1.5);
    const fareBubble = createThoughtSign(stage, 'На проезд набрал', 2.6);
    return {
      tick(time: number) {
        time = loopTime(time, 18);
        const elapsed = Math.max(0, time);
        const lean = smoothStepPose(elapsed, 0.6, 3.6) * (1 - smoothStepPose(elapsed, 8.5, 10.5));
        const clink = elapsed > 4 && elapsed < 5.4 ? Math.sin((elapsed - 4) * 9) * 0.1 : 0;
        const kiss = rampUpDown(elapsed, 5.2, 5.6, 8, 8.6);
        groom.pose({
          torso: [lerp(8, 38, lean), 0, 0],
          rightArm: [lerp(60, 96, lean), 2, 0],
          rightElbow: 12,
          leftArm: [40, 8, 0],
          leftElbow: 20,
          head: [lerp(6, 24, lean), 0, 0],
        });
        const hand = groom.hand('R');
        const glassY = lerp(hand.y - 0.35, -0.75, lean) + clink * 0.4;
        shotGlass.set({
          x: hand.x + clink * 0.5,
          y: glassY,
          z: hand.z - 0.05,
          scale: 1.5,
        });
        groomString.set({
          x: hand.x,
          y: hand.y,
          z: hand.z - 0.05,
          scale: [1, Math.max(0.05, hand.y - glassY), 1],
        });
        bride.pose(
          blendPoses(
            poseWithHands(
              {
                torso: [14, 0, 0],
                head: [16, 0, 0],
              },
              handPoses.handOnHeart,
              mirrorHandPose({
                ...handPoses.handOnHeart,
                handPoint: [-0.02, 1.25, 0.17],
              }),
            ),
            {
              ...namedPoses.hands,
              torso: [-4, 0, 0],
            },
            kiss,
          ),
        );
        thrower.pose(
          blendPoses(
            {
              leftArm: [4, 8, 0],
              rightArm: [lerp(-30, 140, smoothStepPose(elapsed % 3, 0.9, 1.2)), 10, 0],
              rightElbow: lerp(80, 10, smoothStepPose(elapsed % 3, 0.9, 1.2)),
              torso: [8, 0, 0],
              head: [18, 0, 0],
            },
            namedPoses.hands,
            kiss,
          ),
        );
        photoGirl.pose(
          blendPoses(
            namedPoses.phone,
            {
              ...namedPoses.hands,
              leftArm: [150 + 20 * Math.sin(elapsed * 9), 14, 0],
              rightArm: [150 - 20 * Math.sin(elapsed * 9), 14, 0],
            },
            kiss,
          ),
        );
        coins.forEach((coin, i) => {
          const t = (elapsed - 1.1 - i * 0.05 - (i % 2) * 3 - (i > 4 ? 6 : 0)) / 0.9;
          tossInArc(coin, [2.35, 1.9, -2.6 - 0.1], [1.2 - i * 0.35, -1.1, -2.6 - 1.7], t, 0.9, {
            pitch: t * 900,
            scale: 1.3,
          });
        });
        const lowering = smoothStepPose(elapsed, 9, 11) * (1 - smoothStepPose(elapsed, 16.5, 17.8));
        const rodAngle = lerp(74, 52, lowering) * DEGREE;
        const rodAim = createShaft([-0.08, lerp(1, 1.06, lowering), 0.16], [0.02, Math.cos(rodAngle), Math.sin(rodAngle)]);
        coinCatcher.pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              torso: [lerp(14, 2, lowering), 0, 0],
              head: [lerp(20, -6, lowering), 0, 0],
            },
            rodAim.gripRight(0.08),
            rodAim.gripLeft(0.4),
          ),
        );
        rodAim.set(rod, coinCatcher);
        const [tipX, tipY, tipZ] = actorToWorldSpace(coinCatcher, rodAim.at(2.4));
        const cupY = lerp(-1.6, 1.3, lowering);
        coinCup.set({
          x: tipX + 0.03 * Math.sin(elapsed * 3) * lowering,
          y: cupY,
          z: tipZ,
          scale: 1.5,
        });
        catcherString.set({
          x: tipX,
          y: tipY,
          z: tipZ,
          scale: [1, Math.max(0.05, tipY - cupY), 1],
        });
        {
          const height = lean < 0.98 ? lerp(1, 0.12, smoothStepPose(lean, 0.55, 1)) : 0.12;
          ledgeGlass.set(
            lean < 0.6
              ? HIDDEN_PLACE
              : {
                  x: nicheX + 0.46 + clink * 1,
                  y: nicheY + height - 0.02,
                  z: nicheZ + 0.2,
                  roll: clink * 60,
                },
          );
        }
        clinkBubble.show(nicheX + 0.2, 2.62, nicheZ + 0.2, rampUpDown(elapsed, 4.1, 4.3, 5.1, 5.3));
        bitterBubble.show(3, 2.05, -2.6 + 0.3, rampUpDown(elapsed, 5.5, 5.8, 8, 8.4));
        fareBubble.show(-5.2, 2.15, -2.6 + 0.3, rampUpDown(elapsed, 11.2, 11.5, 15, 15.4));
      },
    };
  },
};

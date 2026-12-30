// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const paradScene: Scene = {
  id: 'parad',
  title: 'Это не подъезд',
  words: ['парадная', 'подъезд', 'бабушка', 'жуковского', 'двор'],
  x: 2226,
  y: -317,
  yaw: 100,
  cameraView: [0.3, 4.2, 0.5, -4, 4],
  near: 30,
  clear: 7,
  note: 'Подъезд в Петербурге есть, но бабушка с кисточкой уже вышла.',
  build(stage) {
    const doorColor = linearColor('#5a2c1a');
    const stoneColor = linearColor('#cfc6b4');
    stage.mesh(
      {
        x: 0.9,
        z: -6.35,
        a: 7.9,
      },
      (porchMesh) => {
        porchMesh.box(0, 0, -0.1, 2.6, 3.5, 0.6, stoneColor);
        porchMesh.box(0, 3.5, 0, 3.1, 0.18, 1, linearColor('#6e7478', 0.1));
        for (const side of [-1, 1]) {
          porchMesh.box(side * 1.05, 2.75, 0.34, 0.05, 0.3, 0.16, linearColor('#2a2d31', 0.1));
          addSphereShape(porchMesh, side * 1.05, 2.72, 0.46, 0.13, [1, 0.8, 0.45, 0.7], 8);
        }
        porchMesh.box(0, 0, 0.75, 2.8, 0.16, 1.2, linearColor('#8d8a84'));
        porchMesh.box(0, 0.16, 0.19, 1.7, 2.5, 0.04, [0.02, 0.015, 0.01, 0]);
        for (const side of [-1, 1]) {
          porchMesh.box(side * 1.05, 0.16, 0.24, 0.3, 3.2, 0.12, linearColor('#e2dac8'));
          porchMesh.box(side * 1.05, 3.1, 0.26, 0.4, 0.2, 0.16, linearColor('#e2dac8'));
        }
        porchMesh.box(1.05, 1.35, 0.33, 0.18, 0.28, 0.05, linearColor('#8a9094', 0.1));
        for (let i = 0; i < 9; i++) {
          porchMesh.box(1 + (i % 3) * 0.05, 1.4 + ((i / 3) | 0) * 0.05, 0.36, 0.03, 0.03, 0.01, linearColor('#22252a'));
        }
      },
    );
    const atPorch = (x: number, y: number, z: number) => ({
      x: 0.9 + x * Math.cos(-7.9 * DEGREE) - z * Math.sin(-7.9 * DEGREE),
      y,
      z: -6.35 + x * Math.sin(-7.9 * DEGREE) + z * Math.cos(-7.9 * DEGREE),
    });
    const door = stage.bone();
    stage.mesh(
      {
        bone: door,
      },
      (doorMesh) => {
        doorMesh.box(0.84, 0, 0.02, 1.66, 2.48, 0.08, doorColor);
        for (const y of [0.2, 1.35]) {
          for (const x of [0.45, 1.22]) {
            doorMesh.box(x, y, 0.07, 0.6, 0.95, 0.03, linearColor('#73402a'));
          }
        }
        doorMesh.box(1.52, 1.1, 0.12, 0.05, 0.3, 0.07, linearColor('#d0a040', 0.1));
      },
    );
    const entranceSign = stage.bone();
    const paradnayaSign = stage.bone(HIDDEN_PLACE);
    const redStroke = stage.bone(HIDDEN_PLACE);
    addSignPanel(
      stage,
      {
        bone: entranceSign,
      },
      2.3,
      0.52,
      'ПОДЪЕЗД',
      {
        background: '#1f5fa8',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    addSignPanel(
      stage,
      {
        bone: paradnayaSign,
      },
      2.5,
      0.6,
      'ПАРАДНАЯ',
      {
        background: '#7a1c24',
        textColor: '#ffd97a',
        edge: '#ffd97a',
      },
    );
    stage.mesh(
      {
        bone: redStroke,
      },
      (strokeMesh) => {
        strokeMesh.box(0.5, -0.05, 0, 1, 0.1, 0.03, [0.9, 0.05, 0.03, 2]);
      },
    );
    const caller = stage.man({
      x: -1.6,
      z: -1.6,
      a: 150,
      top: '#1f7fd5',
      pants: '#cdbb90',
      shoes: '#f0f0f0',
      hat: 'cap',
      hatc: '#f0f0f0',
      height: 1.78,
      phone: 1,
    });
    const granny = stage.man({
      x: 0,
      z: -99,
      isFemale: 1,
      height: 1.6,
      top: '#8a4a8a',
      skirt: 2,
      coat: 1,
      hair: '#d8d4cc',
      hat: 'beret',
      hatc: '#7a1c24',
      fat: 0.6,
      rightHandPose: 1,
    });
    const brush = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: brush,
      },
      (brushMesh) => {
        brushMesh.cylinder(
          0,
          -0.3,
          0,
          [
            [0.016, 0],
            [0.013, 1.5],
          ],
          linearColor('#b08a55'),
          6,
        );
        brushMesh.cylinder(
          0,
          1.2,
          0,
          [
            [0.05, 0],
            [0.07, 0.08],
            [0.05, 0.22],
          ],
          linearColor('#d8261c'),
          8,
        );
      },
    );
    stage.mesh(
      {
        x: -2.6,
        z: -1.2,
        a: 20,
      },
      (suitcaseMesh) => {
        suitcaseMesh.box(0, 0.08, 0, 0.5, 0.72, 0.28, linearColor('#f2b81e'));
        for (const side of [-1, 1]) {
          suitcaseMesh.box(side * 0.12, 0.8, 0, 0.02, 0.3, 0.02, linearColor('#8a9094', 0.1));
        }
        suitcaseMesh.box(0, 1.09, 0, 0.28, 0.03, 0.03, linearColor('#17181a'));
      },
    );
    stage.mesh(
      {
        x: 3.4,
        z: -5.4,
      },
      (benchMesh) => {
        benchMesh.box(0, 0.42, 0, 1.7, 0.06, 0.42, linearColor('#7a5430'));
        benchMesh.box(0, 0.72, -0.2, 1.7, 0.3, 0.05, linearColor('#7a5430'));
        for (const side of [-1, 1]) {
          benchMesh.box(side * 0.7, 0, 0, 0.07, 0.42, 0.38, linearColor('#33373b'));
        }
      },
    );
    const cat = createCat(
      stage,
      {
        x: 3.4,
        y: 0.48,
        z: -5.35,
        scale: 1.15,
      },
      '#c8702a',
    );
    const brushHandTarget = makeHandPose('R', [-0.27, 1.12, 0.28], [-0.05, 1, 0.12]);
    const paintHandTarget = makeHandPose('R', [-0.22, 1.24, 0.42], [0.05, 0.75, 0.7]);
    const herePhoneBubble = createThoughtSign(stage, 'Я у подъезда!', 2.5);
    const whereBubble = createThoughtSign(stage, 'У КОГО?', 1.8);
    const paradnayaBubble = createThoughtSign(stage, 'У парадной…', 2.2);
    const satisfiedBubble = createThoughtSign(stage, 'То-то же', 1.8);
    return {
      tick(time: number) {
        time = loopTime(time, 22);
        const elapsed = Math.max(0, time);
        const doorOpen = rampUpDown(elapsed, 3.4, 3.8, 5, 5.4) + rampUpDown(elapsed, 15.6, 16.2, 17.6, 18.2);
        door.set({
          ...atPorch(-0.84, 0.16, 0.22),
          a: 7.9 + clampUnit(doorOpen) * 96 * 1,
        });
        const doorway = atPorch(0, 0, 0.1);
        const paintSpot = atPorch(-0.2, 0, 1.6);
        const walkOut = smoothStepPose(elapsed, 3.9, 5) * (1 - smoothStepPose(elapsed, 16, 17.4));
        const isWalking = (elapsed > 3.9 && elapsed < 5) || (elapsed > 16 && elapsed < 17.4);
        const isCrossingOut = elapsed > 5.6 && elapsed < 9.6;
        if (elapsed < 3.7 || elapsed > 17.5) {
          granny.at(0, -99);
        } else {
          const painting = rampUpDown(elapsed, 11.4, 11.7, 15, 15.4);
          granny
            .at(
              lerp(doorway.x, paintSpot.x, walkOut),
              lerp(doorway.z, paintSpot.z, walkOut),
              elapsed < 5 ? -8 : elapsed < 9.8 ? 170 : elapsed < 16 ? -24 : 172,
            )
            .pose(
              isWalking
                ? poseWithHands(makeWalkPose(elapsed * 1.6, 0.8), brushHandTarget)
                : isCrossingOut
                  ? poseWithHands(
                      {
                        ...namedPoses.relax,
                        head: [-34, 0, 0],
                        torso: [-6, 0, 0],
                      },
                      makeHandPose(
                        'R',
                        [lerp(-0.02, -0.36, clampUnit((elapsed - 6) / 3)), 1.8, 0.28],
                        [lerp(0.25, -0.22, clampUnit((elapsed - 6) / 3)), 1, 0.3],
                        [0.6, 0, 0.8],
                        [-0.8, -1, 0.2],
                      ),
                      mirrorHandPose(handPoses.handOnHip),
                    )
                  : blendPoses(
                      poseWithHands(
                        {
                          ...namedPoses.relax,
                          head: [-6, 0, 0],
                        },
                        brushHandTarget,
                        mirrorHandPose(handPoses.handOnHip),
                      ),
                      poseWithHands(
                        {
                          ...namedPoses.relax,
                          head: [6 * Math.sin(elapsed * 5), 0, 0],
                        },
                        paintHandTarget,
                        mirrorHandPose(handPoses.handOnHip),
                      ),
                      painting,
                    ),
            );
        }
        if (elapsed >= 3.7 && elapsed <= 17.5) {
          setBoneToHand(brush, granny, 'R', {
            y: isCrossingOut ? 0.12 : 0,
          });
        } else {
          brush.set(HIDDEN_PLACE);
        }
        const signShown = smoothStepPose(elapsed, 8.6, 9.2) * (1 - smoothStepPose(elapsed, 20.6, 21.2));
        const signSpot = atPorch(0, 2.72, 0.42);
        entranceSign.set({
          ...signSpot,
          a: 7.9,
        });
        const stroke = clampUnit((elapsed - 5.8) / 1.5) * 2.2;
        redStroke.set(
          stroke > 0.01 && signShown < 0.6 && elapsed < 20
            ? {
                ...atPorch(-1.1, 2.98, 0.46),
                a: 7.9,
                scale: [stroke, 1.4, 1],
                roll: 0,
              }
            : HIDDEN_PLACE,
        );
        paradnayaSign.set(
          signShown > 0.01
            ? {
                ...atPorch(0, 2.68 + (1 - signShown) * 0.7, 0.52),
                a: 7.9,
                scale: signShown,
                roll: (1 - signShown) * 14 + (elapsed < 10 ? 6 * Math.sin(elapsed * 16) * (1 - smoothStepPose(elapsed, 9, 10)) : 0),
              }
            : HIDDEN_PLACE,
        );
        const shock = rampUpDown(elapsed, 5, 5.3, 9.4, 10);
        caller.at(-1.6 - 0.5 * shock, -1.6 + 0.2 * shock, lerp(150, 155, shock)).pose(
          blendPoses(
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [0, 0, 8],
                leftArm: [lerp(8, 40, 0.5 + 0.5 * Math.sin(elapsed * 2)), 24, 0],
                leftElbow: lerp(20, 70, 0.5 + 0.5 * Math.sin(elapsed * 2)),
              },
              handPoses.phoneAtEar,
            ),
            poseWithHands(
              {
                torso: [-14, 0, 0],
                head: [-6, 0, 0],
                leftLeg: [-12, 6],
                rightLeg: [12, 6],
              },
              handPoses.phoneReadGrip,
              mirrorHandPose(handPoses.stopHand),
            ),
            shock,
          ),
        );
        cat.set({}, -30 + 16 * Math.sin(elapsed * 0.7), 20 * Math.sin(elapsed * 1.6), 4);
        herePhoneBubble.show(-1.5, 2.15, -1.5, rampUpDown(elapsed, 0.8, 1.1, 3.4, 3.7));
        whereBubble.show(paintSpot.x + 1.4, 1.95, paintSpot.z + 0.3, rampUpDown(elapsed, 4.6, 4.8, 6.6, 7));
        paradnayaBubble.show(-1.7, 2.15, -1.4, rampUpDown(elapsed, 10.4, 10.7, 13, 13.3));
        satisfiedBubble.show(paintSpot.x + 1.5, 1.95, paintSpot.z + 0.3, rampUpDown(elapsed, 12.8, 13.1, 15.4, 15.8));
      },
    };
  },
};

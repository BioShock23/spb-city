import {
  HIDDEN_PLACE,
  addSphereShape,
  createThoughtSign,
  linearColor,
  loopTime,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
  walkAlongPath,
} from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';

export const roofersScene: Scene = {
  id: 'roofers',
  title: 'Экскурсия по крышам',
  words: ['руферы', 'крыша', 'крыши', 'экскурсия по крышам', 'конюшенная'],
  x: 621.8,
  y: -92,
  z: 25.1,
  roof: 1,
  yaw: 194.6,
  cameraView: [0, 6.2, 0.1, -2, -3],
  near: 40,
  note: 'Крыши Петербурга: вид лучший в городе, кровельщик и участковый против.',
  build(stage) {
    const guide = stage.man({
      x: 0,
      z: 0,
      y: 0,
      top: '#17181c',
      pants: '#22252b',
      hat: 'hood',
      height: 1.8,
      leftHandPose: 1,
    });
    const flag = stage.bone();
    stage.mesh(
      {
        bone: flag,
      },
      (flagMesh) => {
        flagMesh.cylinder(
          0,
          -0.5,
          0,
          [
            [0.014, 0],
            [0.014, 1.5],
          ],
          linearColor('#c4c9cd', 0.1),
          6,
        );
        flagMesh.box(0.22, 0.68, 0, 0.42, 0.3, 0.02, linearColor('#ff2d8a'));
      },
    );
    const tourists = ([
      ['#e0a81e', 1],
      ['#1f7fd5', 0],
      ['#c8302a', 1],
      ['#1d8a5a', 0],
    ] as [string, number][]).map(([color, female], i) => {
      const tourist = stage.man({
        x: 0,
        z: 0,
        y: 0,
        isFemale: female,
        top: color,
        pants: '#33363c',
        hat: i % 2 ? 'cap' : 'beanie',
        hatc: ['#f2ece0', '#22252e', '#22252e', '#f2b81e'][i],
        long: female,
        height: 1.62 + 0.06 * i,
      });
      stage.mesh(
        {
          man: tourist,
          hold: 'back',
        },
        (backpackMesh) => backpackMesh.box(0, -0.25, -0.08, 0.3, 0.44, 0.18, linearColor(['#6a3a7a', '#22252e', '#e8e2d2', '#c8702a'][i])),
      );
      return tourist;
    });
    stage.mesh(
      {
        x: 1.75,
        z: -2.3,
      },
      (chimneyMesh) => {
        chimneyMesh.box(0, -0.6, 0, 0.95, 1.75, 0.75, linearColor('#a85a3a'));
        for (let i = 0; i < 7; i++) {
          chimneyMesh.box(0, -0.5 + i * 0.22, 0.378, 0.96, 0.02, 0.01, linearColor('#cbb8a4'));
        }
        chimneyMesh.box(0, 1.15, 0, 1.1, 0.12, 0.9, linearColor('#8d8a84'));
      },
    );
    stage.solid(1.75, -2.3, 0.6);
    const cat = createCat(
      stage,
      {
        x: 1.75,
        y: 1.27,
        z: -2.2,
        scale: 1.3,
      },
      '#c8702a',
    );
    stage.mesh(
      {
        x: -1.8,
        z: -3.6,
      },
      (antennaMesh) => {
        antennaMesh.cylinder(
          0,
          -0.6,
          0,
          [
            [0.03, 0],
            [0.022, 3.6],
          ],
          linearColor('#6a7078', 0.1),
          6,
        );
        for (let i = 0; i < 4; i++) {
          antennaMesh.box(0, 2.1 + i * 0.22, 0, 1.1 - 0.16 * i, 0.025, 0.025, linearColor('#6a7078', 0.1));
        }
      },
    );
    const pigeon = stage.bone();
    stage.mesh(
      {
        bone: pigeon,
      },
      (pigeonMesh) => {
        addSphereShape(pigeonMesh, 0, 0.12, 0, 0.1, linearColor('#7a8290'), 8, 0.85, 0.85, 1.45);
        addSphereShape(pigeonMesh, 0, 0.25, 0.11, 0.05, linearColor('#2f6b5c', 0.1), 6);
        pigeonMesh.box(0, 0.24, 0.17, 0.018, 0.018, 0.04, linearColor('#e07b1e'));
        pigeonMesh.box(0, 0.1, -0.17, 0.08, 0.02, 0.14, linearColor('#3f4654'));
      },
    );
    const quietBubble = createThoughtSign(
      stage,
      `\u0422\u0438\u0445\u043E. \u0418\u0434\u0451\u043C
\u043A\u0430\u043A \u0433\u043E\u043B\u0443\u0431\u0438`,
      2.1,
    );
    const heyBubble = createThoughtSign(stage, 'ЭЙ, НА КРЫШЕ!', 2.6);
    const statueBubble = createThoughtSign(stage, 'Мы статуи', 1.8);
    const ellipsisBubble = createThoughtSign(stage, '…', 1);
    const statuePoses: Pose[] = [
      {
        rightArm: [165, 20, 0],
        rightElbow: 6,
        leftArm: [10, 40, 0],
        leftElbow: 80,
        head: [-14, 30, 0],
        rightLeg: [-20, 6],
        rightKnee: 20,
        torso: [-4, 14, 0],
      },
      {
        leftArm: [88, 60, 0],
        rightArm: [88, 60, 0],
        leftElbow: 4,
        rightElbow: 4,
        head: [-6, -40, 0],
        leftLeg: [30, 4],
        leftKnee: 40,
      },
      {
        rightArm: [60, -10, 0],
        rightElbow: 134,
        leftArm: [50, -10, 0],
        leftElbow: 60,
        torso: [34, 0, 0],
        head: [14, 0, 0],
        leftKnee: 34,
        rightKnee: 34,
        leftLeg: [24, 4],
        rightLeg: [4, 4],
      },
      {
        leftArm: [150, 10, 0],
        leftElbow: 70,
        rightArm: [20, 30, 0],
        rightElbow: 100,
        head: [0, 60, 0],
        torso: [0, -20, 8],
        leftLeg: [10, 10],
      },
      {
        rightArm: [92, 4, 0],
        rightElbow: 2,
        leftArm: [-20, 12, 0],
        leftElbow: 50,
        head: [-10, 0, 0],
        leftLeg: [24, 4],
        leftKnee: 10,
        rightLeg: [-18, 4],
        torso: [-2, 0, 0],
      },
    ];
    const roofRoute = [
      [-1.2, -9],
      [-1.9, -5.5],
      [-1.8, -3.2],
      [1.7, -0.5],
      [1.2, 1],
      [-1.6, 3.2],
    ];
    const crouchPose = {
      torso: [36, 0, 0],
      leftArm: [44, 22, 0],
      rightArm: [6, 24, 0],
      leftElbow: 80,
      rightElbow: 46,
    };
    const flagHandTarget = makeHandPose('L', [0.25, 1.18, 0.32], [0, 1, 0.15]);
    const guidePose = poseWithHands(
      {
        ...crouchPose,
        rightArm: [14, 30, 0],
      },
      null,
      flagHandTarget,
    );
    statuePoses[0] = poseWithHands(statuePoses[0], null, flagHandTarget);
    return {
      tick(time: number) {
        time = loopTime(time, 24);
        const elapsed = Math.max(0, time);
        const isFrozen = elapsed > 7 && elapsed < 14.4;
        const walkClock = elapsed < 7 ? elapsed + 3.6 : elapsed < 14.4 ? 10.6 : 10.6 + (elapsed - 14.4) * 0.75;
        [guide, ...tourists].forEach((person, i) => {
          const walked = clampUnit(walkClock - i * 1.15, 0, 14.8 - i * 1.15);
          const basePose = i ? crouchPose : guidePose;
          walkAlongPath(person, roofRoute, walked, basePose, 0.8);
          if (walked <= 0) {
            person.at(-1.2, -9 - 0.9 * i, 0);
          }
          if (isFrozen) {
            const freeze = smoothStepPose(elapsed, 7, 7.15);
            person.at(person.x, person.z, lerp(person.a, [-20, 40, 10, -30, 25][i], freeze)).pose(
              blendPoses(
                {
                  ...basePose,
                  head: [-20, 0, 0],
                },
                statuePoses[i],
                freeze,
              ),
            );
          } else {
            person.pose(
              walked > 0 && walked < 14.7 - i * 1.15
                ? {
                    ...makeWalkPose(walked / 0.95, 0.8, basePose),
                    head: [-26, 0, 0],
                  }
                : {
                    ...basePose,
                    head: [-26, 0, 0],
                    leftKnee: 30,
                    rightKnee: 30,
                    leftLeg: [20, 4],
                    rightLeg: [10, 4],
                  },
            );
          }
        });
        setBoneToHand(flag, guide, 'L');
        const pigeonArrive = smoothStepPose(elapsed, 9, 10.4) * (1 - smoothStepPose(elapsed, 14.4, 15.6));
        const head = tourists[0].head();
        pigeon.set(
          pigeonArrive < 0.01
            ? HIDDEN_PLACE
            : {
                x: lerp(head.x + 6, head.x, pigeonArrive),
                y: head.y + 0.13 + 3 * (1 - pigeonArrive),
                z: lerp(head.z - 5, head.z, pigeonArrive),
                a: 40,
                roll: pigeonArrive < 0.98 ? 24 * Math.sin(elapsed * 30) : 0,
                scale: 1.1,
              },
        );
        cat.set({}, isFrozen ? -30 : 20 + 20 * Math.sin(elapsed * 0.6), 20 * Math.sin(elapsed * 1.5), -14);
        quietBubble.show(guide.x + 0.2, 1.95, guide.z + 0.2, rampUpDown(elapsed, 1.6, 1.9, 5, 5.3));
        heyBubble.show(-2.4, 0.3, 1.6, rampUpDown(elapsed, 6.4, 6.6, 9, 9.3));
        statueBubble.show(guide.x - 0.2, 2.35, guide.z, rampUpDown(elapsed, 10, 10.3, 13, 13.4));
        ellipsisBubble.show(1.75, 2.15, -2, rampUpDown(elapsed, 13.4, 13.7, 15.4, 15.8));
      },
    };
  },
};

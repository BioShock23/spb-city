import {
  HIDDEN_PLACE,
  actorToWorldSpace,
  addSignPanel,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  pathLength,
  poseWithHands,
  rampUpDown,
  walkAlongPath,
} from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handsUpPose, lyingPose } from './kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';

const gesturingPose = {
  rightArm: [92, 14, 0],
  rightElbow: 30,
  leftArm: [20, 20, 0],
  leftElbow: 60,
  torso: [14, 0, 0],
  head: [-6, 0, 0],
};

export const porebrikScene: Scene = {
  id: 'porebrik',
  title: 'Поребрик против бордюра',
  words: ['поребрик', 'бордюр', 'москва и питер', 'спор', 'невский'],
  x: 1179.2,
  y: -575.6,
  yaw: 284,
  cameraView: [0.4, 7.4, 0, -1, 2],
  clear: 7,
  note: 'Спору больше лет, чем этому камню. Как его ни назови, запинаются об него одинаково.',
  build(stage) {
    stage.mesh({}, (curb) => {
      for (let i = 0; i < 7; i++) {
        curb.box(0, 0, -5 + i * 1.24, 0.34, 0.2, 1.2, linearColor(i % 2 ? '#a89f98' : '#b3aaa2'), 0.94, 1);
      }
      curb.box(0.95, 0.005, -1.3, 1.6, 0.03, 8.6, linearColor('#3a3c40'));
    });
    const makeArguer = (side: number, spot: number, topColor: string) =>
      stage.man({
        x: side * (1.15 + (spot % 2) * 0.95),
        z: -3.9 + (spot >> 1) * 1.9 + (spot % 2) * 0.7,
        a: -side * 90,
        isFemale: spot % 3 == 1,
        height: 1.66 + 0.05 * ((spot * 3) % 5),
        top: topColor,
        coat: side < 0 ? 1 : 0,
        pants: side < 0 ? '#17181c' : '#31405e',
        hat: side < 0 ? (['beanie', 'none', 'cap'] as const)[spot % 3] : (['none', 'none', 'cap'] as const)[spot % 3],
        hatc: side < 0 ? '#23262e' : '#f2c21a',
        long: 1,
        beard: spot == 4,
        rightHandPose: spot == 5 ? 1 : 0,
        hair: ['#3a2a1e', '#8a5a2a', '#17120e'][spot % 3],
      });
    const petersburgers = ['#1c2433', '#3a3f46', '#20262e', '#2b2f4a', '#33363b', '#14161b'].map((color, i) => makeArguer(-1, i, color));
    const muscovites = ['#e0301e', '#f29a1e', '#1f8fd5', '#ff4f8a', '#f2e01e', '#2fae4e'].map((color, i) => makeArguer(1, i, color));
    const placardBones = [stage.bone(), stage.bone()];
    placardBones.forEach((bone, placardSide) => {
      stage.mesh(
        {
          bone,
        },
        (stick) =>
          stick.cylinder(
            0,
            -0.5,
            -0.03,
            [
              [0.025, 0],
              [0.025, 1.1],
            ],
            linearColor('#b08a5a'),
            6,
          ),
      );
      addSignPanel(
        stage,
        {
          bone,
          y: 0.5,
        },
        2.15,
        0.68,
        placardSide ? 'БОРДЮР' : 'ПОРЕБРИК',
        {
          background: placardSide ? '#e08a1e' : '#12305e',
          textColor: '#ffffff',
          edge: '#ffffff',
        },
      );
    });
    const granny = stage.man({
      x: 0,
      z: -7,
      isFemale: 1,
      height: 1.55,
      top: '#7a3a5a',
      coat: 2,
      skirt: 2,
      hat: 'beanie',
      hatc: '#d8c8b0',
      hair: '#d8d8d8',
      leftHandPose: 1,
    });
    const cartHandPose = makeHandPose('L', [0.27, 0.9, -0.17], [-1, 0, 0], [0, 0, -1], [0.5, -0.4, -1], {
      root: 1,
    });
    const cartBone = stage.bone();
    stage.mesh(
      {
        bone: cartBone,
      },
      (cart) => {
        cart.box(0, 0.16, 0, 0.36, 0.6, 0.26, linearColor('#2f6f4e'));
        cart.box(0, 0.5, 0.135, 0.3, 0.1, 0.01, linearColor('#e8c040'));
        for (const side of [-1, 1]) {
          cart.cylinder(
            side * 0.2,
            0.09,
            0,
            [
              [0.09, -0.02],
              [0.09, 0.02],
            ],
            linearColor('#17181a'),
            10,
            1,
            1,
          );
        }
        addTubePath(
          cart,
          [
            [0, 0.7, -0.1],
            [0, 1, -0.3],
          ],
          0.015,
          linearColor('#8d9094', 0.1),
        );
      },
    );
    const porebrikBubble = createThoughtSign(stage, 'ПОРЕБРИК!', 2.3);
    const bordyurBubble = createThoughtSign(stage, 'БОРДЮР!', 2);
    const bortikiBubble = createThoughtSign(
      stage,
      `\u041F\u043E\u043D\u0430\u0441\u0442\u0430\u0432\u0438\u043B\u0438
\u0411\u041E\u0420\u0422\u0418\u041A\u041E\u0412!`,
      2.6,
    );
    const chantTimes = [1.2, 2.9, 4.6, 6.1, 7.3, 8.3, 9.2, 10, 10.7, 11.3, 11.9];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 26);
        const time = Math.max(0, clock);
        const heat = smoothStepPose(time, 1, 11);
        const hush = smoothStepPose(time, 12.2, 12.6);
        const chants = [0, 0];
        chantTimes.forEach((startTime, i) => {
          const endTime = chantTimes[i + 1] || 12.4;
          chants[i % 2] = Math.max(chants[i % 2], rampUpDown(time, startTime, startTime + 0.2, endTime - 0.15, endTime + 0.12));
        });
        const getStumble = (delay: number) => {
          const startTime = 17.6 + delay * 0.16;
          return smoothStepPose(time, startTime, startTime + 0.55) * (1 - smoothStepPose(time, 22.4 + delay * 0.1, 23.6 + delay * 0.1));
        };
        [petersburgers, muscovites].forEach((crowd, crowdIndex) =>
          crowd.forEach((arguer, i) => {
            const side = crowdIndex ? 1 : -1;
            const homeX = side * (1.15 + (i % 2) * 0.95);
            const z = -3.9 + (i >> 1) * 1.9 + (i % 2) * 0.7;
            const chant = chants[crowdIndex];
            const hop = Math.abs(Math.sin(time * 9 + i * 1.3)) * chant * (0.4 + 0.6 * heat);
            const x = homeX - side * (0.22 * heat + 0.3 * chant) * (1 - hush * 0.8);
            const fallen = getStumble(i + crowdIndex * 3);
            arguer.at(x, z, -side * 90, hop * 0.16);
            const shoutPose =
              i % 2
                ? {
                    ...handsUpPose,
                    rightArm: [150 + 20 * Math.sin(time * 11 + i), 14, 0],
                    leftArm: [130 - 20 * Math.sin(time * 10 + i), 20, 0],
                  }
                : {
                    ...gesturingPose,
                    rightArm: [80 + 25 * Math.sin(time * 8 + i), 10, 0],
                  };
            let pose: Pose = blendPoses(
              {
                ...namedPoses.relax,
                torso: [3 + 4 * heat, 0, 2 * Math.sin(time * 2 + i)],
              },
              shoutPose,
              chant,
            );
            if (i == 5) {
              pose = poseWithHands(pose, makeHandPose('R', [-0.24, 1.8, 0.26], [0, 1, 0.05]));
            }
            const watching = smoothStepPose(time, 12.8, 13.4) * (1 - smoothStepPose(time, 17, 17.5));
            pose = blendPoses(
              pose,
              {
                ...namedPoses.relax,
                head: [4, -side * (z > lerp(-7, 1.5, clampUnit((time - 12.6) / 5)) ? -50 : 40), 0],
              },
              watching,
            );
            if (fallen > 0) {
              pose = blendPoses(
                pose,
                {
                  ...lyingPose,
                  roll: 0,
                },
                fallen,
              );
            }
            arguer.pose(pose);
            if (i == 5) {
              const hand = arguer.hand('R');
              placardBones[crowdIndex].set(
                fallen > 0.02
                  ? {
                      x: hand.x,
                      y: Math.max(0.15, hand.y),
                      z: hand.z,
                      pitch: -70 * fallen,
                    }
                  : {
                      x: hand.x,
                      y: hand.y,
                      z: hand.z,
                      roll: 6 * Math.sin(time * 9) * chant,
                    },
              );
            }
          }),
        );
        const grannyPath = [
          [0.05, -7.5],
          [0.05, -0.6],
          [0.3, 6],
        ];
        const walkIn = clampUnit((time - 11.6) / 3.6) * pathLength(grannyPath.slice(0, 2));
        const walkOn = time > 18.6 ? (time - 18.6) * 1.15 : 0;
        const trip = rampUpDown(time, 15.1, 15.4, 15.7, 16.1);
        walkAlongPath(
          granny,
          grannyPath,
          walkIn + walkOn,
          {
            leftGrip: cartHandPose,
          },
          0.7,
        );
        if (walkIn >= 6.8 && !walkOn) {
          granny.pose(
            blendPoses(
              blendPoses(
                poseWithHands(namedPoses.relax, null, cartHandPose),
                {
                  torso: [50, 0, 0],
                  head: [-20, 0, 0],
                  leftGrip: cartHandPose,
                  rightArm: [70, 20, 0],
                  leftKnee: 40,
                },
                trip,
              ),
              poseWithHands(
                {
                  ...namedPoses.relax,
                  head: [-10, 30 * Math.sin(time * 3), 0],
                  rightArm: [95 + 20 * Math.sin(time * 9), 20, 0],
                  rightElbow: 30,
                },
                null,
                cartHandPose,
              ),
              smoothStepPose(time, 16, 16.3),
            ),
          );
        }
        if (time > 24.8 || time < 11.4) {
          granny.at(0, -30, 0);
        }
        const cartPoint = actorToWorldSpace(granny, cartHandPose.handPoint);
        cartBone.set(
          time > 24.8 || time < 11.4
            ? HIDDEN_PLACE
            : {
                x: cartPoint[0],
                y: cartPoint[1] - 0.9,
                z: cartPoint[2] - 0.53,
                a: 180,
                pitch: -14,
              },
        );
        porebrikBubble.show(-1.9, 3.3 + 0.1 * Math.sin(time * 20), -0.2, chants[0] * (0.8 + 0.5 * heat));
        bordyurBubble.show(1.95, 3.3 + 0.1 * Math.sin(time * 20), -0.1, chants[1] * (0.8 + 0.5 * heat));
        bortikiBubble.show(0.2, 3.35, 0.5, rampUpDown(time, 16, 16.25, 20, 20.4) * 1.15);
      },
    };
  },
};

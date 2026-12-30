import { BELOW_GROUND, createSpeechBubble, fadeWindow, mirrorHandPose, poseWithHands, sampleTrack, setBoneToHand } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { TrackPoint } from '../scene-kit.ts';

/** сценка: Раскольников с топором идёт к старухе */
export const raskolnikovScene: Scene = {
  id: 'raskolnikov',
  title: 'Раскольников идёт к старухе',
  words: 'достоевский преступление и наказание топор столярный переулок гражданская процентщица',
  x: -238.85,
  y: -1285.4,
  yaw: 62.5,
  dist: 7,
  aimOffset: -1.6,
  near: 36,
  r: 26,
  clear: 8,
  note: 'От каморки Раскольникова до старухи семьсот тридцать шагов: Достоевский посчитал. Обернулась бы она раньше, роман вышел бы короче.',
  build(stage) {
    const pawnbroker = stage.man({
      isFemale: 1,
      height: 1.52,
      top: '#8a7fa8',
      skirt: 2,
      skirtc: '#8a7fa8',
      hat: 'hood',
      hatc: '#c9483c',
      hair: '#8d8a86',
      skin: '#cfa58a',
      shoes: '#1b1512',
      leftHandPose: 1,
    });
    const raskolnikov = stage.man({
      height: 1.8,
      top: '#b98a52',
      coat: 2,
      pants: '#3a322b',
      hat: 'top',
      hatc: '#2a1d14',
      hair: '#4a3120',
      skin: '#dcb79c',
      shoes: '#241a13',
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: pawnbroker,
        hold: 'L',
      },
      (keysMesh) => {
        keysMesh.cylinder(
          0,
          -0.36,
          0,
          [
            [0.03, 0],
            [0.14, 0.08],
            [0.15, 0.18],
            [0.05, 0.29],
            [0.02, 0.33],
          ],
          stage.color('#c9b48a').concat(0),
          8,
        );
        keysMesh.box(0.05, -0.05, 0, 0.12, 0.05, 0.03, stage.color('#c9b48a').concat(0));
        keysMesh.box(-0.05, -0.05, 0, 0.12, 0.05, 0.03, stage.color('#c9b48a').concat(0));
      },
    );
    const axe = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        bone: axe,
      },
      (axeMesh) => {
        const woodColor = [0.42, 0.24, 0.1, 0];
        const steelColor = [0.5, 0.52, 0.55, 0.1];
        axeMesh.box(0, -0.018, 0.16, 0.032, 0.036, 0.72, woodColor);
        axeMesh.box(0, -0.05, 0.44, 0.05, 0.09, 0.1, steelColor);
        axeMesh.box(0, -0.2, 0.44, 0.022, 0.17, 0.17, steelColor, 1);
        axeMesh.box(0, -0.215, 0.44, 0.012, 0.03, 0.22, [0.8, 0.82, 0.85, 0.1]);
      },
    );
    const loopSeconds = 26;
    const studentRoute = [
      [0, 9.3, 0.75],
      [7.2, -0.8, 0.35],
      [10, -0.8, 0.35],
      [13.2, -4.4, 0.35],
      [16.6, -4.4, 0.35],
      [21.4, -9.3, 0.75],
      [22, -9.3, 0.75],
    ];
    const talkSpans = [
      [7.5, 9.7],
      [13.5, 16.2],
    ];
    const womanRoute = [
      [0, 2.2, -0.35],
      [5.8, 2.2, -0.35],
      [7.5, 1.3, 0.1],
      [10, 1.3, 0.1],
      [13.3, -2, 0.1],
      [17, -2, 0.1],
      [18, -2.2, -0.35],
      [19, -2.2, -0.35],
    ];
    const mutterBubble = createSpeechBubble(stage, 'Опять этот|студент…', 1.9);
    const whoBubble = createSpeechBubble(stage, 'Кто здесь?!', 1.8);
    const walkBubble = createSpeechBubble(stage, 'Я просто гуляю', 2.3);
    const trembleBubble = createSpeechBubble(stage, 'Тварь я дрожащая…', 2.6);
    const sneakPose = (step: { travelled: number }) =>
      poseWithHands(
        {
          ...makeWalkPose((step.travelled / walkCycleLength) * 1.5, 0.62),
          torso: [24, 0, 0],
          head: [-14, 0, 0],
          leftArm: [34, 16, 0],
          leftElbow: 70,
        },
        makeHandPose('R', [-0.25, 1.17, 0.27], [0.05, 0.75, 0.65]),
      );
    const listenPose = poseWithHands(
      {
        torso: [-4, 0, 0],
        head: [-30, -24, 8],
        leftLeg: [2, 3],
        rightLeg: [-2, 3],
      },
      makeHandPose('R', [-0.03, 1.02, -0.23], [-0.12, -0.9, -0.4], [0, 0, 1], [-1, -0.1, -0.5]),
      mirrorHandPose(handPoses.handOnHead),
    );
    const cowerPose = poseWithHands(
      {
        ...namedPoses.squat,
        torso: [34, 0, 0],
        head: [22, 0, 0],
      },
      handPoses.handOnCheek,
      mirrorHandPose(handPoses.handOnCheek),
    );
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time) + 6.4;
        const loopTime = elapsed % loopSeconds;
        const mirror = Math.floor(elapsed / loopSeconds) % 2 ? -1 : 1;
        const mirrored = (point: TrackPoint) => ({
          ...point,
          x: point.x * mirror,
          a: point.a * mirror,
        });
        const studentAt = mirrored(sampleTrack(studentRoute, loopTime));
        const womanAt = mirrored(sampleTrack(womanRoute, loopTime));
        let talking = 0;
        let alarmed = 0;
        for (const [from, to] of talkSpans) {
          talking = Math.max(talking, smoothStepPose(loopTime, from, from + 0.5) * (1 - smoothStepPose(loopTime, to - 0.6, to)));
          alarmed = Math.max(
            alarmed,
            smoothStepPose(loopTime, from - 0.1, from + 0.25) * (1 - smoothStepPose(loopTime, to - 0.1, to + 0.5)),
          );
        }
        const stride = studentAt.isMoving ? makeWalkPose((studentAt.travelled / walkCycleLength) * 1.35, 0.55) : namedPoses.relax;
        pawnbroker
          .at(
            studentAt.x,
            studentAt.z,
            loopTime > 21.4
              ? lerpDegrees(90 * mirror, -90 * mirror, smoothStepPose(loopTime, 22.5, 24.5))
              : lerpDegrees(90 * mirror, -90 * mirror, talking * 0.86),
          )
          .pose({
            ...stride,
            torso: [16 - 8 * talking, 0, 0],
            head: [-6, 18 * talking * Math.sin(loopTime * 2.4), 0],
            leftArm: [8, 8, 0],
            leftElbow: 16,
            ...(talking > 0.6 && loopTime > 13
              ? {
                  rightArm: [92, 10, 0],
                  rightElbow: 46 + 22 * Math.sin(loopTime * 11),
                }
              : {}),
          });
        const fear = loopTime < 9 ? 1 - smoothStepPose(loopTime, 5, 5.8) : smoothStepPose(loopTime, 17.4, 18.8);
        raskolnikov.at(womanAt.x, womanAt.z, lerpDegrees(lerpDegrees(90 * mirror, 60 * mirror, alarmed), 0, fear)).pose(
          blendPoses(
            blendPoses(
              womanAt.isMoving
                ? sneakPose(womanAt)
                : {
                    ...sneakPose({
                      travelled: 0,
                    }),
                    leftLeg: [16, 3],
                    rightLeg: [-12, 3],
                  },
              {
                ...listenPose,
                head: [-30, (-24 + 14 * Math.sin(loopTime * 3)) * mirror, 8],
              },
              alarmed,
            ),
            {
              ...cowerPose,
              head: [22 + ((loopTime < 3) as boolean, 0), 8 * Math.sin(loopTime * 1.3), 0],
            },
            fear,
          ),
        );
        if (fear > 0.5) {
          axe.set({
            x: womanAt.x + 0.7,
            y: 0.05,
            z: womanAt.z + 0.35,
            a: 40,
            roll: 88,
            scale: 1.35,
          });
        } else {
          setBoneToHand(axe, raskolnikov, 'R', {
            pitch: -90,
            scale: 1.35,
          });
        }
        mutterBubble(studentAt.x + 0.1, 1.75, studentAt.z + 0.1, fadeWindow(loopTime, 3.6, 6));
        whoBubble(studentAt.x, 1.75, studentAt.z + 0.1, Math.max(fadeWindow(loopTime, 7.7, 9.6), fadeWindow(loopTime, 13.7, 16)));
        walkBubble(womanAt.x + 0.1 * mirror, 2.05, womanAt.z + 0.1, fadeWindow(loopTime, 14.4, 17));
        trembleBubble(womanAt.x, 1.45, womanAt.z + 0.2, Math.max(fadeWindow(loopTime, 19.4, 23.5), 0));
      },
    };
  },
};

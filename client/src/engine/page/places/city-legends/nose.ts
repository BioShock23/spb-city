import { BELOW_GROUND, createSpeechBubble, fadeWindow, mirrorHandPose, poseWithHands, sampleTrack } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { TrackPoint } from '../scene-kit.ts';

/** сценка по Гоголю: Нос в мундире и майор Ковалёв */
export const noseScene: Scene = {
  id: 'nose',
  title: 'Нос у Казанского собора',
  words: 'гоголь нос майор ковалёв казанский собор',
  x: 509,
  y: -485.5,
  yaw: 14,
  dist: 7.5,
  near: 45,
  r: 28,
  clear: 8,
  note: 'У Гоголя Нос в мундире молился в Казанском соборе и гулял по Невскому. Майор Ковалёв до сих пор просит его вернуться.',
  build(stage) {
    const gold = stage.color('#d9a441').concat(0.1);
    const nose = stage.man({
      top: '#1f4a35',
      coat: 1,
      pants: '#e8dfc8',
      shoes: '#101012',
      belt: '#d9a441',
      hat: 'none',
      skin: '#e0a184',
      height: 1.86,
    });
    const major = stage.man({
      top: '#3a4a6b',
      coat: 1,
      pants: '#2a2c33',
      hair: '#6b4a2c',
      height: 1.72,
    });
    stage.mesh(
      {
        man: nose,
        hold: 'head',
      },
      (noseMesh) => {
        const noseSkin = stage.color('#e39f80').concat(0);
        const noseRing = (y: number, halfWidth: number, backDepth: number, frontDepth: number) =>
          Array.from(
            {
              length: 12,
            },
            (unusedElement, i) => {
              const angle = (i / 12) * 6.2832;
              const sine = Math.sin(angle);
              return [Math.cos(angle) * halfWidth * (sine > 0 ? 1 - 0.25 * sine : 1), y, sine > 0 ? sine * frontDepth : sine * backDepth];
            },
          );
        noseMesh.loft(
          [
            noseRing(-0.3, 0.12, 0.12, 0.2),
            noseRing(-0.24, 0.25, 0.16, 0.36),
            noseRing(-0.12, 0.29, 0.17, 0.43),
            noseRing(0.02, 0.22, 0.16, 0.36),
            noseRing(0.2, 0.15, 0.15, 0.24),
            noseRing(0.38, 0.13, 0.14, 0.17),
            noseRing(0.46, 0.06, 0.08, 0.09),
          ],
          noseSkin,
          1,
        );
        for (const side of [-1, 1]) {
          noseMesh.cylinder(
            side * 0.21,
            -0.31,
            0.1,
            [
              [0.03, 0],
              [0.13, 0.05],
              [0.15, 0.14],
              [0.1, 0.24],
              [0.02, 0.28],
            ],
            noseSkin,
            9,
          );
          noseMesh.cylinder(
            side * 0.12,
            -0.315,
            0.17,
            [
              [0.001, 0],
              [0.062, 0],
              [0.055, 0.03],
            ],
            [0.03, 0.01, 0.01, 0],
            9,
          );
        }
        noseMesh.loft(
          [-0.42, -0.2, 0, 0.2, 0.42].map((x) => {
            const taper = 1 - Math.abs(x) / 0.46;
            return [
              [x, 0.36 + 0.08 * (1 - taper), -0.12 * taper - 0.02],
              [x, 0.36 + 0.08 * (1 - taper), 0.12 * taper + 0.02],
              [x, 0.46 + 0.2 * taper, 0.04],
              [x, 0.46 + 0.2 * taper, -0.04],
            ];
          }),
          [0.015, 0.016, 0.02, 0],
          1,
        );
        noseMesh.box(0, 0.44, 0.13, 0.05, 0.12, 0.02, gold);
        noseMesh.cylinder(
          0,
          0.6,
          0,
          [
            [0.03, 0],
            [0.09, 0.12],
            [0.02, 0.3],
          ],
          [0.85, 0.83, 0.78, 0],
          7,
        );
      },
    );
    stage.mesh(
      {
        man: nose,
        hold: 'back',
      },
      (uniformMesh) => {
        for (const side of [-1, 1]) {
          uniformMesh.box(side * 0.19, 0.13, 0.13, 0.15, 0.035, 0.17, gold);
          for (let i = 0; i < 4; i++) {
            uniformMesh.box(side * 0.07, -0.24 + i * 0.1, 0.255 - 0.012 * i, 0.03, 0.03, 0.02, gold);
          }
        }
        uniformMesh.box(0, 0.13, 0.24, 0.16, 0.06, 0.03, gold);
      },
    );
    stage.mesh(
      {
        man: nose,
        hold: 'hip',
        x: 0.2,
        y: -0.05,
        z: -0.1,
        pitch: 28,
      },
      (swordMesh) => {
        swordMesh.box(0, -0.7, 0, 0.03, 0.75, 0.04, [0.05, 0.05, 0.06, 0.1]);
        swordMesh.box(0, 0.05, 0, 0.05, 0.16, 0.05, gold);
      },
    );
    const paperHandTarget = mirrorHandPose({
      handPoint: [-0.015, 1.6, 0.155],
      fingerDirection: [0.8, 0.5, -0.15],
      palmNormal: [0.1, 0, -1],
      elbowDirection: [-0.7, -1, 0.2],
    });
    const paper = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        bone: paper,
      },
      (paperMesh) => paperMesh.box(0, -0.09, 0, 0.2, 0.2, 0.015, [0.85, 0.84, 0.8, 0]),
    );
    const comeBackBubble = createSpeechBubble(stage, 'Вернитесь,|сударь!', 1.7);
    const mistakenBubble = createSpeechBubble(stage, 'Вы ошибаетесь,|я сам по себе.', 2.3);
    const goneBubble = createSpeechBubble(stage, 'Мой нос…|ушёл!', 1.8);
    const loopSeconds = 23;
    const noseRoute = [
      [0, 7.4, 0.9],
      [5, 1.5, 0.3],
      [11, 1.5, 0.3],
      [18, -7.4, 0.9],
      [19, -7.4, 0.9],
    ];
    const majorRoute = [
      [0, -0.5, 0.1],
      [13.6, -0.5, 0.1],
      [14.6, 0.5, 0.1],
      [15, 0.5, 0.1],
    ];
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time) + 1.2;
        const loopTime = elapsed % loopSeconds;
        const mirror = Math.floor(elapsed / loopSeconds) % 2 ? -1 : 1;
        const mirrored = (point: TrackPoint) => ({
          ...point,
          x: point.x * mirror,
          a: point.a * mirror,
        });
        const noseAt = mirrored(sampleTrack(noseRoute, loopTime));
        const majorAt = mirrored(sampleTrack(majorRoute, loopTime));
        const stopped = smoothStepPose(loopTime, 4.8, 5.4) * (1 - smoothStepPose(loopTime, 10.4, 11));
        const haughty = smoothStepPose(loopTime, 8, 8.5) * (1 - smoothStepPose(loopTime, 10, 10.5));
        nose
          .at(
            noseAt.x,
            noseAt.z,
            loopTime > 19
              ? lerpDegrees(90 * mirror, -90 * mirror, smoothStepPose(loopTime, 20, 22))
              : lerpDegrees(noseAt.a, 48 * mirror, stopped),
          )
          .pose({
            ...(noseAt.isMoving ? makeWalkPose(noseAt.travelled / walkCycleLength, 0.85) : namedPoses.belt),
            torso: [-8 + haughty * 22, 0, 0],
            ...(noseAt.isMoving
              ? {
                  rightArm: [-20, 10, 0],
                  rightElbow: 60,
                }
              : {}),
          });
        const pleading = smoothStepPose(loopTime, 4.8, 5.3) * (1 - smoothStepPose(loopTime, 11.4, 12));
        const despair = loopTime < 9 ? 1 - smoothStepPose(loopTime, 2.2, 3.4) : smoothStepPose(loopTime, 15.4, 16.6);
        major
          .at(
            majorAt.x,
            majorAt.z,
            majorAt.isMoving ? majorAt.a : lerpDegrees(-90 * mirror, 90 * mirror, smoothStepPose(loopTime, 12.4, 13.6)),
          )
          .pose(
            blendPoses(
              poseWithHands(
                majorAt.isMoving ? makeWalkPose((majorAt.travelled / walkCycleLength) * 0.8, 1.25) : namedPoses.relax,
                null,
                paperHandTarget,
              ),
              despair > 0
                ? poseWithHands(
                    {
                      ...namedPoses.kneel,
                      rightArm: [112 + 14 * Math.sin(loopTime * 3), 8, 0],
                      rightElbow: 10,
                    },
                    null,
                    paperHandTarget,
                  )
                : poseWithHands(
                    {
                      ...namedPoses.relax,
                      torso: [22, 0, 0],
                      leftLeg: [14, 4],
                      rightLeg: [-8, 4],
                      rightArm: [74 + 12 * Math.sin(loopTime * 5), 6, 0],
                      rightElbow: 22,
                    },
                    null,
                    paperHandTarget,
                  ),
              Math.max(pleading, despair),
            ),
          );
        const hand = major.hand('L');
        paper.set({
          x: hand.x,
          y: hand.y - 0.02,
          z: hand.z,
          a: major.a,
          scale: 0.9,
        });
        comeBackBubble(majorAt.x - 0.3 * mirror, 2, 0.35, fadeWindow(loopTime, 5.3, 7.7));
        mistakenBubble(noseAt.x + 0.2 * mirror, 2.75, 0.3, fadeWindow(loopTime, 7.8, 10.8));
        goneBubble(majorAt.x, 1.65, 0.4, fadeWindow(loopTime, 17, 21));
      },
    };
  },
};

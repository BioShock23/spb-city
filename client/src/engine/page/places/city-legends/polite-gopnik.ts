// @ts-nocheck
import { BELOW_GROUND, createSpeechBubble, fadeWindow, mirrorHandPose, poseWithHands, sampleTrack, shiftHandPose } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка: интеллигентные гопники читают стихи */
export const politeGopnikScene: Scene = {
  id: 'gopnik',
  title: 'Интеллигентные гопники',
  words: 'гопники культурная столица невский 88 двор шахматы бродский',
  x: 2006,
  y: -708,
  yaw: 195,
  dist: 7,
  near: 40,
  r: 26,
  clear: 6,
  note: 'Культурная столица. Сначала прочтут Бродского, потом попросят закурить. На «вы» и в рифму.',
  build(stage) {
    const addStripes = (man: PosedPerson, side?) =>
      stage.mesh(
        {
          man,
          hold: 'hip',
        },
        (stripesMesh) => {
          for (const side of [-1, 1]) {
            stripesMesh.box(side * 0.178, -0.42, 0, 0.012, 0.4, 0.03, [0.85, 0.85, 0.85, 0]);
          }
        },
      );
    const squatter = stage.man({
      x: -1.6,
      z: -0.3,
      a: -75,
      top: '#1c2a5a',
      pants: '#15192c',
      shoes: '#e8e6e0',
      hatc: '#1a1b20',
      hat: 'cap',
      pose: 'squat',
    });
    const reader = stage.man({
      x: 0.3,
      z: -0.3,
      top: '#1b1c20',
      pants: '#1b1c20',
      shoes: '#e8e6e0',
      bald: 1,
    });
    const intellectual = stage.man({
      top: '#b9a88a',
      coat: 1,
      pants: '#4a4038',
      hair: '#7a5a3a',
      beard: 1,
    });
    addStripes(squatter);
    addStripes(reader);
    stage.mesh(
      {
        x: -0.68,
        z: -0.28,
      },
      (stoolMesh) => {
        const wood = [0.42, 0.27, 0.13, 0];
        for (let i = 0; i < 4; i++) {
          stoolMesh.box(0, 0.03 + i * 0.11, 0, 0.46, 0.085, 0.42, wood);
        }
        stoolMesh.box(0, 0.46, 0, 0.44, 0.03, 0.44, [0.3, 0.16, 0.07, 0.1]);
        for (let i = 0; i < 36; i++) {
          if ((i + Math.floor(i / 6)) % 2) {
            stoolMesh.box(-0.18 + (i % 6) * 0.072, 0.49, -0.18 + Math.floor(i / 6) * 0.072, 0.072, 0.004, 0.072, [0.8, 0.7, 0.5, 0]);
          }
        }
        for (const [x, z, isWhite, height] of [
          [-0.18, -0.1, 1, 0.1],
          [-0.18, 0.04, 1, 0.12],
          [-0.1, 0.12, 1, 0.08],
          [0.18, -0.04, 0, 0.12],
          [0.11, 0.11, 0, 0.08],
          [0.18, 0.17, 0, 0.1],
          [0.04, -0.17, 0, 0.08],
        ]) {
          stoolMesh.cylinder(
            x,
            0.49,
            z,
            [
              [0.026, 0],
              [0.014, 0.03],
              [0.02, height * 0.8],
              [0.004, height],
            ],
            isWhite ? [0.85, 0.8, 0.68, 0.1] : [0.04, 0.035, 0.03, 0.1],
            6,
          );
        }
      },
    );
    const bookColor = [0.42, 0.03, 0.05, 0];
    stage.mesh(
      {
        man: reader,
        hold: 'L',
        pitch: 135,
      },
      (bookMesh) => {
        bookMesh.box(-0.022, -0.1, 0, 0.035, 0.2, 0.15, bookColor);
        bookMesh.box(-0.026, -0.095, 0.004, 0.034, 0.19, 0.143, [0.85, 0.82, 0.74, 0]);
      },
    );
    const unusedBone = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        man: intellectual,
        hold: 'head',
      },
      (glassesMesh) => {
        for (const side of [-1, 1]) {
          glassesMesh.box(side * 0.036, -0.025, 0.1, 0.05, 0.035, 0.012, [0.02, 0.02, 0.025, 0.1]);
        }
      },
    );
    stage.mesh(
      {
        x: -1.3,
        z: -1.35,
      },
      (booksMesh) => {
        for (let i = 0; i < 5; i++) {
          booksMesh.box(
            0.02 * (i % 2),
            i * 0.055,
            0,
            0.26,
            0.05,
            0.19,
            [
              [0.42, 0.03, 0.05],
              [0.05, 0.15, 0.3],
              [0.5, 0.36, 0.1],
              [0.08, 0.2, 0.1],
              [0.3, 0.28, 0.25],
            ][i].concat(0),
          );
        }
      },
    );
    const rhymeBubble = createSpeechBubble(stage, 'Сударь, рифмы|не найдётся?', 2.2);
    const loveBubble = createSpeechBubble(stage, '«Любовь» — «вновь»?', 3);
    const friendBubble = createSpeechBubble(stage, 'Свой человек.|Садись!', 2.4);
    const lightBubble = createSpeechBubble(stage, 'Огоньку?|Не курю-с', 2.1);
    const guestRoute = [
      [0, 7, 1],
      [4, 2, 0.7],
      [22, 2, 0.7],
      [26, 7, 1],
      [28, 8.4, 1.1],
      [29.6, 7, 1],
      [30, 7, 1],
    ];
    const listenPose = poseWithHands(
      {
        ...namedPoses.squat,
        head: [22, 0, 0],
      },
      null,
      mirrorHandPose(handPoses.phoneReadGrip),
    );
    return {
      tick(time: number) {
        const loopTime = Math.max(0, time) % 30;
        const at = sampleTrack(guestRoute, loopTime);
        const attention = smoothStepPose(loopTime, 3.2, 4.4) * (1 - smoothStepPose(loopTime, 12.4, 13.6));
        const reading = smoothStepPose(loopTime, 4.8, 5.4) * (1 - smoothStepPose(loopTime, 6.6, 7.2));
        const sitting = smoothStepPose(loopTime, 13.2, 14.4) * (1 - smoothStepPose(loopTime, 20.4, 21.6));
        squatter.pose({
          ...namedPoses.squat,
          rightArm: [70 + 10 * Math.sin(loopTime * 0.8), 2, 0],
          rightElbow: 36,
          head: [24 - 30 * attention, -34 * attention, 0],
        });
        reader.at(0.3, -0.3, lerpDegrees(75, -68, attention)).pose(
          blendPoses(
            listenPose,
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [36 * reading, 0, 0],
                head: [16 * reading, 0, 0],
              },
              handPoses.handOnHeart,
              mirrorHandPose(shiftHandPose(handPoses.phoneReadGrip, -0.05, -0.08, 0)),
            ),
            attention,
          ),
        );
        intellectual
          .at(at.x - 0.5 * sitting, at.z - 0.2 * sitting, lerpDegrees(at.a, at.isMoving ? at.a : 98, smoothStepPose(loopTime, 3.6, 4.2)))
          .pose(
            at.isMoving
              ? makeWalkPose(at.travelled / walkCycleLength, 0.9)
              : blendPoses(
                  blendPoses(
                    poseWithHands(
                      {
                        ...namedPoses.relax,
                        torso: [-8 * reading, 0, 0],
                      },
                      handPoses.handOnHeart,
                      mirrorHandPose(handPoses.jacketPocketGrip),
                    ),
                    poseWithHands(
                      {
                        ...namedPoses.relax,
                        head: [-10, 0, 8 * Math.sin(loopTime * 2)],
                      },
                      handPoses.handOnChin,
                      mirrorHandPose(handPoses.jacketPocketGrip),
                    ),
                    fadeWindow(loopTime, 7.2, 10.4),
                  ),
                  {
                    ...namedPoses.squat,
                    head: [14, 0, 0],
                  },
                  sitting,
                ),
          );
        rhymeBubble(0.5, 2.05, 0.2, fadeWindow(loopTime, 4.9, 7.6));
        loveBubble(2, 2.05, 0.5, fadeWindow(loopTime, 8, 10.2));
        friendBubble(0.4, 2.05, 0.2, fadeWindow(loopTime, 10.4, 13.4));
        lightBubble(1.8, 1.7, 0.6, fadeWindow(loopTime, 17, 20.2));
      },
    };
  },
};

// @ts-nocheck
import {
  DEG_TO_RAD,
  HIDDEN_PLACEMENT,
  addBoneMesh,
  addPolygon,
  glossColor,
  headingDegrees,
  makeCueTrigger,
  playSceneSound,
  signTexture,
} from '../street-scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { mirrorHandPose, poseWithHands, setBoneOnActor } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const larekScene: Scene = {
  id: 'larek',
  title: 'Ларёк ушёл от проверки',
  words: 'девяткино ларёк киоск продукты круглосуточно снос',
  x: 7006,
  y: 12341,
  yaw: 290,
  see: 220,
  near: 42,
  r: 28,
  size: 18,
  clear: 7,
  dist: 8.6,
  pitch: -3,
  note: 'Девяткино. По документам ларёк давно снесли. По факту он каждый раз отходит на пять метров',
  build(stage) {
    const cue = makeCueTrigger();
    const kioskWhite = glossColor('#e9e7e0');
    const kioskRed = glossColor('#c4121a');
    const kioskDark = glossColor('#17181b');
    stage.mesh({}, (painter) => {
      painter.box(0, -0.06, 0.2, 11, 0.1, 6.4, glossColor('#55565a'));
      painter.box(-2.7, 0.04, -0.9, 2.7, 0.02, 1.9, glossColor('#8d8a80'));
      for (let i = 0; i < 4; i++) {
        painter.box(-3.8 + i * 0.7, 0.06, -0.3 - 0.3 * (i % 2), 0.12, 0.03, 0.12, glossColor('#c39a63'));
      }
      painter.cylinder(
        -1.6,
        0.04,
        -1.5,
        [
          [0.05, 0],
          [0.05, 0.35],
          [0.02, 0.36],
        ],
        glossColor('#f2be2c'),
        8,
      );
    });
    const kioskBone = stage.bone();
    stage.mesh(
      {
        bone: kioskBone,
      },
      (painter) => {
        painter.box(0, 0, -1, 2.6, 0.12, 1.9, kioskDark);
        painter.box(0, 0.12, -1.9, 2.6, 2.3, 0.1, kioskWhite);
        for (const side of [-1, 1]) {
          painter.box(side * 1.25, 0.12, -1, 0.1, 2.3, 1.9, kioskWhite);
        }
        painter.box(0, 0.12, -0.1, 2.6, 0.95, 0.1, kioskWhite);
        painter.box(0, 1.05, 0.08, 2.4, 0.07, 0.4, glossColor('#c39a63'));
        painter.box(0, 2.1, -0.1, 2.6, 0.32, 0.1, kioskWhite);
        for (const x of [-1.05, 1.05]) {
          painter.box(x, 1.07, -0.1, 0.5, 1.05, 0.1, kioskWhite);
        }
        painter.box(0, 2.42, -1, 2.8, 0.12, 2.1, kioskRed);
        for (let i = 0; i < 8; i++) {
          const stripeX = -1.4 + i * 0.35;
          const stripeColor = i % 2 ? kioskWhite : kioskRed;
          addPolygon(
            painter,
            [
              [stripeX, 2.42, -0.05],
              [stripeX, 2.08, 0.75],
              [stripeX + 0.35, 2.08, 0.75],
              [stripeX + 0.35, 2.42, -0.05],
            ],
            stripeColor,
          );
          addPolygon(
            painter,
            [
              [stripeX, 2.08, 0.75],
              [stripeX, 1.96, 0.75],
              [stripeX + 0.35, 1.96, 0.75],
              [stripeX + 0.35, 2.08, 0.75],
            ],
            stripeColor,
          );
        }
        for (let shelfRow = 0; shelfRow < 2; shelfRow++) {
          painter.box(0, 1.35 + shelfRow * 0.4, -1.7, 2.2, 0.04, 0.24, glossColor('#8a5a30'));
          for (let i = 0; i < 9; i++) {
            painter.box(
              -0.95 + i * 0.24,
              1.39 + shelfRow * 0.4,
              -1.68,
              0.16,
              0.2 + 0.06 * ((i + shelfRow) % 3),
              0.12,
              glossColor(['#c4121a', '#f2be2c', '#2f8a3a', '#2f5bb7'][(i + shelfRow) % 4]),
            );
          }
        }
        for (let i = 0; i < 4; i++) {
          painter.cylinder(
            0.35 + i * 0.14,
            1.12,
            0.12,
            [
              [0.05, 0],
              [0.05, 0.17],
              [0.02, 0.22],
            ],
            glossColor(['#c4121a', '#f2be2c', '#2f8a3a', '#2f5bb7'][i], 0.1),
            8,
          );
        }
        painter.box(0, 2.54, -1, 2.5, 0.62, 0.08, kioskDark);
      },
    );
    stage.panel(
      {
        bone: kioskBone,
        x: 0,
        y: 2.56,
        z: -0.94,
        glow: 0.95,
      },
      2.46,
      0.58,
      signTexture(stage, 500, 118, '#c4121a', [['ПРОДУКТЫ 24', 74, '#fff']]),
    );
    stage.panel(
      {
        bone: kioskBone,
        x: 0,
        y: 0.25,
        z: -0.03,
      },
      2.3,
      0.72,
      signTexture(stage, 400, 126, '#ffd21c', [
        ['МЫ НЕ ЗАКРЫТЫ,', 42, '#15161a'],
        ['МЫ ОТОШЛИ', 48, '#c4121a'],
      ]),
    );
    const kioskLegs = [0, 1].map(() => [
      addBoneMesh(stage, (painter) => {
        painter.cylinder(
          0,
          -0.62,
          0,
          [
            [0.15, 0],
            [0.2, 0.62],
          ],
          glossColor('#1f3a6e'),
          10,
        );
        for (const side of [-1, 1]) {
          painter.box(side * 0.18, -0.6, 0, 0.02, 0.56, 0.05, kioskWhite);
        }
      }),
      addBoneMesh(stage, (painter) => {
        painter.cylinder(
          0,
          -0.6,
          0,
          [
            [0.11, 0.04],
            [0.155, 0.6],
          ],
          glossColor('#1f3a6e'),
          10,
        );
        painter.box(0, -0.66, 0.1, 0.24, 0.14, 0.5, kioskWhite);
        painter.box(0, -0.68, 0.1, 0.26, 0.05, 0.52, kioskRed);
      }),
    ]);
    const seller = stage.man({
      x: 0,
      z: -1.1,
      top: '#2f8a3a',
      hat: 'cap',
      hatc: '#c4121a',
      beard: 1,
      solid: false,
    });
    const inspector = stage.man({
      x: 0.9,
      z: 1.9,
      top: '#33507a',
      coat: 1,
      pants: '#22252c',
      hat: 'cap',
      hatc: '#22252c',
    });
    const clipboard = addBoneMesh(stage, (painter) => {
      painter.box(0, 0.08, 0.1, 0.34, 0.03, 0.46, glossColor('#8a5a30'));
      painter.box(0, 0.1, 0.1, 0.29, 0.012, 0.4, glossColor('#ffffff'));
    });
    const clipboardGrip = mirrorHandPose({
      root: 1,
      handPoint: [-0.165, 1.085, 0.36],
      fingerDirection: [0.45, 0.1, 1],
      palmNormal: [0, 1, -0.1],
      elbowDirection: [-0.6, -1, -0.5],
    });
    const questionBone = stage.bone();
    stage.panel(
      {
        bone: questionBone,
      },
      0.55,
      0.7,
      signTexture(stage, 110, 140, '', [['?', 130, '#ffd21c']], {
        w: 900,
      }),
    );
    return {
      loop: 1,
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 18;
        const walkAway = smoothStepPose(cycleTime, 2.6, 3.1) * (1 - smoothStepPose(cycleTime, 5.6, 5.9));
        const walkBack = smoothStepPose(cycleTime, 11, 11.5) * (1 - smoothStepPose(cycleTime, 14, 14.3));
        const standUp = Math.max(walkAway, walkBack);
        const kioskX = lerp(lerp(-2.7, 2.9, smoothStepPose(cycleTime, 3, 5.7)), -2.7, smoothStepPose(cycleTime, 11.4, 14.1));
        const walkDirection = cycleTime < 9 ? 1 : -1;
        const stepPhase = cycleTime * 9;
        const isStepping = standUp > 0.6 ? 1 : 0;
        const rise = 1.12 * standUp;
        const kioskLift = rise + 0.05 * standUp * Math.abs(Math.sin(stepPhase));
        kioskBone.set({
          x: kioskX,
          y: kioskLift + 0.02,
          z: 0,
          roll: standUp * 3.5 * Math.sin(stepPhase),
        });
        kioskLegs.forEach(([thigh, shin], i) => {
          if (standUp < 0.03) {
            thigh.set(HIDDEN_PLACEMENT);
            shin.set(HIDDEN_PLACEMENT);
            return;
          }
          const swing = Math.sin(stepPhase + i * 3.1416);
          const hipX = kioskX + (i ? 0.55 : -0.55);
          const hipY = kioskLift + 0.08;
          const footLift = Math.max(0, Math.cos(stepPhase + i * 3.1416));
          const thighDegrees = (30 * swing + 20 * footLift) * isStepping;
          const kneeDegrees = (10 + 55 * footLift) * isStepping;
          const legHeading = walkDirection * -90;
          thigh.set({
            x: hipX,
            y: hipY,
            z: -1,
            a: legHeading,
            pitch: -thighDegrees,
            scale: [1, standUp, 1],
          });
          const kneeX = hipX + walkDirection * Math.sin(thighDegrees * DEG_TO_RAD) * 0.62 * standUp;
          const kneeY = hipY - Math.cos(thighDegrees * DEG_TO_RAD) * 0.62 * standUp;
          shin.set({
            x: kneeX,
            y: kneeY,
            z: -1,
            a: legHeading,
            pitch: kneeDegrees - thighDegrees,
            scale: [1, standUp, 1],
          });
        });
        seller.at(kioskX - 0.35, -1.1, 0, kioskLift + 0.14).pose(
          blendPoses(
            {
              ...namedPoses.crossed,
              head: [6, 20 * Math.sin(cycleTime), 0],
            },
            poseWithHands(
              {
                ...namedPoses.relax,
                head: [0, kioskX < 0.9 ? -40 : 40, 0],
              },
              handPoses.handOnCheek,
              mirrorHandPose(handPoses.handOnCheek),
            ),
            smoothStepPose(standUp, 0.3, 0.7),
          ),
        );
        const headingToKiosk = headingDegrees(-3.6, -2.2);
        const headingKeys = [
          [0, headingToKiosk],
          [1.7, headingToKiosk],
          [2.4, -10],
          [6.2, -10],
          [6.9, headingToKiosk],
          [8.6, headingToKiosk],
          [9.2, -10],
          [14.8, -10],
          [15.5, headingToKiosk],
          [18, headingToKiosk],
        ];
        let inspectorHeading = headingToKiosk;
        for (let i = 0; i < headingKeys.length - 1; i++) {
          if (cycleTime >= headingKeys[i][0]) {
            inspectorHeading = lerp(
              headingKeys[i][1],
              headingKeys[i + 1][1],
              smoothStepPose(cycleTime, headingKeys[i][0], headingKeys[i + 1][0]),
            );
          }
        }
        const isPuzzled = (cycleTime > 6.9 && cycleTime < 9) || (cycleTime > 15.5 && cycleTime < 17.6);
        inspector.at(0.9, 1.9, inspectorHeading).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [!isPuzzled && Math.abs(inspectorHeading) < 60 ? 24 : isPuzzled ? -4 : 4, 0, isPuzzled ? 10 : 0],
            },
            isPuzzled
              ? handPoses.handOnHead
              : {
                  root: 1,
                  handPoint: [-0.03 + 0.045 * Math.sin(cycleTime * 9), 1.185 + 0.01 * Math.sin(cycleTime * 13), 0.42],
                  fingerDirection: [0.55, -0.55, 0.6],
                  palmNormal: [0.35, -0.8, -0.4],
                  elbowDirection: [-0.7, -1, -0.2],
                },
            clipboardGrip,
          ),
        );
        setBoneOnActor(clipboard, inspector, {
          x: 0.06,
          y: 1.03,
          z: 0.3,
          pitch: -14,
        });
        const headPoint = inspector.head();
        questionBone.set(
          isPuzzled
            ? {
                x: headPoint.x,
                y: headPoint.y + 0.42 + 0.04 * Math.sin(cycleTime * 5),
                z: headPoint.z,
              }
            : HIDDEN_PLACEMENT,
        );
        cue(time < 0 || cycleTime < 0.1 ? -1 : cycleTime, 'd', 5.85, () => playSceneSound(stage, (sound) => sound.bump(0.5)));
        cue(time < 0 || cycleTime < 0.1 ? -1 : cycleTime, 'e', 14.2, () => playSceneSound(stage, (sound) => sound.bump(0.5)));
      },
    };
  },
};

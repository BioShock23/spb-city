import {
  HIDDEN_PLACEMENT,
  INK_BLACK,
  PAPER_WHITE,
  addBoneMesh,
  addTwoSidedPanel,
  glossColor,
  handsToHeadPose,
  localSpot,
  makeCueTrigger,
  signTexture,
  walkRoute,
} from '../street-scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneOnActor } from '../scene-kit.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

export const bridgeScene: Scene = {
  id: 'bridge',
  lit: 0.3,
  title: 'Не успели до развода',
  words: 'дворцовый мост развод белые ночи опоздал',
  x: -291.7,
  y: 173,
  yaw: 125,
  see: 200,
  near: 45,
  r: 30,
  size: 26,
  clear: 8,
  from: localSpot(-291.7, 173, 125, 1.6, 6.6, -0.4, 0, -2),
  when: (timeMode: string) => timeMode == 'night' || timeMode == 'white' || timeMode == 'winter',
  note: 'До дома четыреста метров. Мост разведён, метро закрыто. Встречаемся в пять утра',
  build(stage) {
    const cue = makeCueTrigger();
    const addFriend = (look: PersonSpec, startPose: Pose) =>
      stage.man({
        ...look,
        pose: startPose,
      });
    const friends = [
      addFriend(
        {
          x: -2.6,
          z: -1.2,
          a: 185,
          top: '#ffffff',
          pants: '#7fa3d8',
          isFemale: 1,
          long: 1,
          hair: '#7a4a22',
        },
        namedPoses.wave,
      ),
      addFriend(
        {
          x: -1.7,
          z: -1.4,
          a: 175,
          phone: 1,
          top: '#8fc7e8',
          pants: '#c9b48a',
        },
        namedPoses.phone,
      ),
      addFriend(
        {
          x: 1.6,
          z: 0.2,
          a: 190,
          top: '#b9d48a',
          pants: '#c9b48a',
          shoes: '#e04a7a',
          bald: 1,
          fat: 0.4,
        },
        namedPoses.relax,
      ),
      addFriend(
        {
          x: 2.5,
          z: 0.5,
          a: 205,
          top: '#f08a5a',
          isFemale: 1,
          skirt: 1,
          skirtc: '#f08a5a',
          hair: '#f0d68a',
        },
        namedPoses.crossed,
      ),
    ];
    stage.mesh(
      {
        man: friends[2],
        hold: 'L',
      },
      (painter) => {
        painter.box(0, -0.32, 0.02, 0.14, 0.26, 0.1, glossColor(PAPER_WHITE));
        painter.box(0, -0.2, 0.075, 0.12, 0.09, 0.01, glossColor('#2f6fb0'));
      },
    );
    const latecomer = stage.man({
      x: 7,
      z: 5,
      top: '#f2be2c',
      coat: 1,
      pants: '#5d6a86',
      hair: '#2a1d14',
      solid: false,
    });
    const suitcase = addBoneMesh(stage, (painter) => {
      painter.box(0, 0.08, 0, 0.5, 0.62, 0.27, glossColor('#e0452a', 0.1));
      for (let i = 0; i < 4; i++) {
        painter.box(-0.18 + i * 0.12, 0.1, 0.137, 0.03, 0.58, 0.012, glossColor('#b5311c'));
      }
      painter.box(0, 0.7, -0.08, 0.26, 0.03, 0.03, glossColor(INK_BLACK));
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.2,
          0,
          0,
          [
            [0.045, 0],
            [0.045, 0.09],
          ],
          glossColor(INK_BLACK),
          8,
        );
      }
    });
    const flowerSeller = stage.man({
      x: 0,
      z: 0,
      solid: false,
      isFemale: 1,
      top: '#c98a9a',
      skirt: 1,
      skirtc: '#c98a9a',
    });
    const bouquet = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.12,
        0,
        [
          [0.02, 0],
          [0.1, 0.24],
        ],
        glossColor('#efe8d8'),
        8,
      );
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.9;
        painter.box(
          Math.cos(angle) * 0.07 * (i ? 1 : 0),
          0.12,
          Math.sin(angle) * 0.07 * (i ? 1 : 0),
          0.07,
          0.07,
          0.07,
          glossColor(i % 2 ? '#e0337a' : '#f4d13a'),
        );
      }
    });
    const signBone = addBoneMesh(stage, (unusedPainter) => 0, HIDDEN_PLACEMENT);
    stage.mesh(
      {
        bone: signBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          for (const side2 of [-1, 1]) {
            painter.box(side * 0.75, -0.38, side2 * 0.12, 0.05, 0.5, 0.05, glossColor('#8a6b45'));
          }
        }
      },
    );
    addTwoSidedPanel(
      stage,
      {
        bone: signBone,
      },
      1.7,
      0.62,
      signTexture(
        stage,
        330,
        120,
        '#fffdf5',
        [
          ['ДО 4:55', 62, '#c4121a'],
          ['никуда не едем', 34, '#15161a'],
        ],
        {
          borderColor: '#15161a',
        },
      ),
    );
    stage.mesh(
      {
        x: -0.5,
        z: -1.5,
      },
      (painter) => {
        const lampIron = glossColor('#22262a', 0.1);
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.2, 0],
            [0.17, 0.35],
            [0.07, 0.5],
            [0.055, 3.5],
          ],
          lampIron,
          10,
        );
        painter.cylinder(
          0,
          3.5,
          0,
          [
            [0.1, 0],
            [0.2, 0.1],
            [0.24, 0.5],
            [0.22, 0.52],
          ],
          [1, 0.78, 0.42, 0.95],
          8,
        );
        painter.cylinder(
          0,
          4,
          0,
          [
            [0.28, 0],
            [0.1, 0.2],
            [0, 0.34],
          ],
          lampIron,
          8,
        );
      },
    );
    stage.solid(-0.5, -1.5, 0.25);
    const farBankPoint = stage.at(-560, 430);
    const farBeacon = addBoneMesh(stage, (painter) => painter.box(0, 0, 0, 0.9, 0.9, 0.9, [1, 0.75, 0.3, 0.95]), HIDDEN_PLACEMENT);
    let bridgeRaise = 0;
    let isRaiseStarted = 0;
    const setBridgeRaise = (raiseAmount: number) => {
      try {
        globalThis.__spb!.bridge(raiseAmount);
        document.querySelector('#bbr')?.classList.toggle('on', raiseAmount > 0);
      } catch {}
    };
    return {
      reset() {
        if (isRaiseStarted) {
          setBridgeRaise(0);
          isRaiseStarted = 0;
        }
        bridgeRaise = 0;
      },
      tick(time: number, frameDelta) {
        const sceneTime = Math.max(0, time);
        if (time >= 0 && bridgeRaise < 1) {
          if (!isRaiseStarted) {
            isRaiseStarted = 1;
          }
          bridgeRaise = smoothStepPose(sceneTime, 0.5, 10);
          setBridgeRaise(bridgeRaise);
        }
        farBeacon.set(
          time < 0
            ? HIDDEN_PLACEMENT
            : {
                x: farBankPoint[0],
                z: farBankPoint[1],
                y: 5 + 2.4 * Math.sin(sceneTime * 4),
                scale: Math.sin(sceneTime * 9) > -0.3 ? 1 : 0.01,
              },
        );
        friends[0].pose({
          ...namedPoses.wave,
          rightArm: [152, 22 + 18 * Math.sin(sceneTime * 6), 0],
          leftArm: [14, 10, 0],
        });
        friends[1].pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [-4, 0, 0],
            },
            handPoses.cameraGripRight,
            handPoses.cameraGripLeft,
          ),
        );
        friends[2].pose({
          ...namedPoses.relax,
          head: [-6, 10 * Math.sin(sceneTime * 0.6), 0],
          leftArm: [4, 8, 0],
        });
        friends[3].pose(namedPoses.crossed);
        const isRunning = walkRoute(
          latecomer,
          sceneTime,
          [
            [0.4, 8.5, 7.5],
            [3.6, 0.3, 1.1, 172],
          ],
          'relax',
          {
            strideAmount: 1.45,
            stepLength: 1.5,
            adjustPose: (runPose) =>
              poseWithHands(
                runPose,
                null,
                makeHandPose('L', [0.29, 0.925, -0.07], [0, 0, 1], [-1, 0, 0], [0.4, -0.5, -1], {
                  root: 1,
                }),
              ),
          },
        );
        const sitDown = smoothStepPose(sceneTime, 6.6, 7.8);
        if (isRunning) {
          setBoneOnActor(suitcase, latecomer, {
            x: 0.29,
            y: 0.205,
            z: 0.01,
          });
        } else if (time < 0) {
          suitcase.set({
            x: 8.8,
            z: 7.8,
          });
        } else {
          suitcase.set({
            x: 0.3,
            z: lerp(1.85, 1.62, sitDown),
            a: 172,
          });
          const waitingPose = blendPoses(
            blendPoses(namedPoses.relax, handsToHeadPose, smoothStepPose(sceneTime, 3.7, 4.2)),
            poseWithHands(
              {
                ...namedPoses.sit,
                dy: -0.2,
                head: [24, 0, 0],
                torso: [24, 0, 0],
              },
              handPoses.handOnCheek,
              mirrorHandPose(handPoses.handOnCheek),
            ),
            sitDown,
          );
          latecomer.at(0.3, lerp(1.1, 1.62, sitDown), 172 + sitDown * 150).pose(waitingPose);
        }
        flowerSeller.at(0, 0, 0, -60).pose(namedPoses.relax);
        bouquet.set(HIDDEN_PLACEMENT);
        signBone.set(
          sceneTime > 8.4
            ? {
                x: -0.9,
                y: lerp(-0.6, 0.37, smoothStepPose(sceneTime, 8.4, 8.9)),
                z: 2.1,
                a: 8,
              }
            : HIDDEN_PLACEMENT,
        );
      },
    };
  },
};

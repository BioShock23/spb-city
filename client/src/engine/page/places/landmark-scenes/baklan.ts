// @ts-nocheck
import {
  HIDDEN_PLACEMENT,
  INK_BLACK,
  PAPER_WHITE,
  addBoneMesh,
  buildBird,
  glossColor,
  handsToHeadPose,
  horizontalRing,
  makeCueTrigger,
  signTexture,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneOnActor, setBoneToHand } from '../scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const baklanScene: Scene = {
  id: 'baklan',
  title: 'Баклан против крыши',
  words: 'стадион газпром арена птица протечка крестовский',
  x: -5277,
  y: 3508,
  yaw: 180,
  see: 900,
  near: 190,
  r: 75,
  size: 260,
  clear: 12,
  dist: 6.8,
  pitch: 13,
  note: 'В протечках стадиона за 43 миллиарда в 2017 году обвинили баклана. Вину не признал, клюёт дальше',
  build(stage) {
    const cue = makeCueTrigger();
    const cormorant = buildBird(stage, {
      neck: 0.26,
      up: 52,
      beakLength: 0.2,
      beak: '#c9b27a',
      patch: '#f08a1c',
      eye: '#39d6c4',
    });
    const roofPerch = {
      x: 1,
      y: 47.6,
      z: -128,
      a: 10,
      scale: 48,
    };
    const workers = ([
      ['#e8b80c', -1.6, 0.4, -150],
      ['#e8b80c', 1.7, -0.5, 170],
      ['#33415c', 0.2, -1.4, 180],
    ] as [string, number, number, number][]).map(([unusedColor, standX, standZ, heading], i) => {
      const worker = stage.man({
        x: standX,
        z: standZ,
        a: heading,
        top: i < 2 ? '#2b3547' : '#1c2433',
        vest: i < 2 ? '#d8e000' : undefined,
        stripe: '#dddddd',
        hat: 'none',
        coat: i == 2 ? 1 : 0,
        fat: i == 2 ? 0.5 : 0,
        rightHandPose: [0, 1, 3][i],
      });
      stage.mesh(
        {
          man: worker,
          hold: 'head',
        },
        (painter) =>
          painter.loft(
            [
              horizontalRing(0.02, 0, 0, 0.125, 0.145),
              horizontalRing(0.09, 0, 0, 0.12, 0.14),
              horizontalRing(0.16, 0, 0, 0.07, 0.085),
              horizontalRing(0.185, 0, 0, 0.02, 0.02),
            ],
            glossColor(i == 2 ? '#f4f4f2' : '#f26a1b', 0.1),
            1,
          ),
      );
      return worker;
    });
    const paperSheet = addBoneMesh(stage, (painter) => painter.box(0, 0, 0, 0.26, 0.34, 0.02, glossColor(PAPER_WHITE)));
    const umbrella = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.1,
        0,
        [
          [0.015, 0],
          [0.015, 1.05],
        ],
        glossColor(INK_BLACK),
        5,
      );
      painter.cylinder(
        0,
        0.75,
        0,
        [
          [0.95, 0],
          [0.8, 0.17],
          [0.45, 0.32],
          [0.02, 0.4],
        ],
        glossColor('#c4121a'),
        10,
      );
    });
    const bucket = addBoneMesh(stage, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.17, 0],
          [0.23, 0.36],
          [0.21, 0.36],
          [0.16, 0.04],
          [0, 0.04],
        ],
        glossColor('#2f6fb0', 0.1),
        12,
      ),
    );
    const waterDrops: Bone[] = [];
    for (let i = 0; i < 12; i++) {
      waterDrops.push(
        addBoneMesh(
          stage,
          (painter) =>
            painter.cylinder(
              0,
              -0.18,
              0,
              [
                [0, 0],
                [0.09, 0.1],
                [0.08, 0.2],
                [0, 0.5],
              ],
              [0.45, 0.72, 0.95, 0.1],
              7,
            ),
          HIDDEN_PLACEMENT,
        ),
      );
    }
    const roofPanels = [];
    for (let i = 0; i < 5; i++) {
      roofPanels.push(addBoneMesh(stage, (painter) => painter.box(0, 0, 0, 1.6, 0.12, 1.2, glossColor('#f4f5f5')), HIDDEN_PLACEMENT));
    }
    stage.panel(
      {
        x: -3.5,
        y: 0.9,
        z: -0.6,
        a: -14,
      },
      1.7,
      1,
      signTexture(
        stage,
        330,
        190,
        '#fff',
        [
          ['БАКЛАНА', 50, '#c4121a'],
          ['НЕ КОРМИТЬ', 50, '#15161a'],
        ],
        {
          borderColor: '#c4121a',
        },
      ),
    );
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(-3.5 + side * 0.7, 0, -0.68, 0.06, 1.2, 0.06, glossColor('#777777'));
      }
    });
    return {
      tick(time: number) {
        const sceneTime = Math.max(0, time);
        const cycleTime = sceneTime % 19;
        const isPecking = cycleTime > 1.5 && cycleTime < 8.5;
        const wingSpread = smoothStepPose(cycleTime, 9.5, 11) * (1 - smoothStepPose(cycleTime, 17, 18.5));
        const peck = isPecking ? Math.pow(Math.abs(Math.sin((cycleTime - 1.5) * 3.14 * 1)), 3) : 0;
        cormorant.set(roofPerch, {
          bow: peck * 52,
          nod: lerp(-6, 46, peck) + wingSpread * -10,
          flap: wingSpread * (0.82 + 0.06 * Math.sin(sceneTime * 3)),
          turn: isPecking ? 0 : 28 * Math.sin(sceneTime * 0.7),
        });
        if (isPecking) {
          const peckIndex = Math.floor(cycleTime - 1.5 + 0.5);
          cue(time, 'k' + Math.floor(sceneTime / 19) + peckIndex, 0, () => 0);
        }
        for (let i = 0; i < 5; i++) {
          const flightTime = cycleTime - 2.05 - i * 1.4;
          roofPanels[i].set(
            flightTime > 0 && flightTime < 3.4
              ? {
                  x: roofPerch.x - 5 - flightTime * 2.2 * (i % 2 ? 1 : 0.4),
                  y: roofPerch.y + 4 + flightTime * 5 - 4.9 * flightTime * flightTime,
                  z: roofPerch.z + 8 + flightTime * 3,
                  pitch: flightTime * 200,
                  a: flightTime * 120,
                }
              : HIDDEN_PLACEMENT,
          );
        }
        const isLeaking = sceneTime > 3;
        waterDrops.forEach((drop, i) => {
          const t = (sceneTime * 0.33 + i / 12) % 1;
          drop.set(
            isLeaking
              ? {
                  x: lerp(roofPerch.x - 3, 0.6, t) + 0.12 * Math.sin(i * 9),
                  y: lerp(roofPerch.y + 3, 2.1, t) + 4 * t * (1 - t) * 7,
                  z: lerp(roofPerch.z + 9, -0.95, t),
                  scale: lerp(17, 1.5, Math.pow(t, 0.6)),
                }
              : HIDDEN_PLACEMENT,
          );
        });
        workers[0].pose({
          ...handsToHeadPose,
          head: [-24, 0, 0],
          torso: [-10, 0, 0],
        });
        workers[2].pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [-30, 0, 0],
              rightArm: blendPoses(namedPoses.relax, namedPoses.point, smoothStepPose(sceneTime, 2, 3)).rightArm.map((angle: number, axis) =>
                axis ? angle : angle * 1.5,
              ),
              rightElbow: 6,
            },
            null,
            mirrorHandPose({
              root: 1,
              handPoint: [-0.225, 1.1, 0.41],
              fingerDirection: [0.1, 0.3, 1],
              palmNormal: [1, 0, 0],
              elbowDirection: [-0.6, -1, -0.5],
            }),
          ),
        );
        setBoneOnActor(paperSheet, workers[2], {
          x: 0.09,
          y: 1,
          z: 0.33,
          pitch: 40,
        });
        const stepOver = smoothStepPose(sceneTime, 3.2, 4.4);
        workers[1].at(lerp(1.7, 0.95, stepOver), lerp(-0.5, -0.75, stepOver), lerp(170, 120, stepOver)).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [-30 * (1 - stepOver), 0, 0],
            },
            makeHandPose('R', [-0.14, 1.4, 0.4], [0, 1, 0.12]),
          ),
        );
        setBoneToHand(umbrella, workers[1], 'R', {
          roll: 3 * Math.sin(sceneTime),
        });
        bucket.set({
          x: 0.55,
          z: -0.95,
        });
      },
    };
  },
};

import {
  INK_BLACK,
  addBoneMesh,
  addGradientPolygon,
  glossColor,
  headingDegrees,
  horizontalRing,
  makeCueTrigger,
  walkRoute,
} from '../street-scene-kit.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Sunbather {
  man: PosedPerson;
  x: number;
  z: number;
  a: number;
  restPose: Pose;
  /** ползёт за солнцем лёжа */
  crawl: Flag | undefined;
}

export const sunScene: Scene = {
  id: 'sun',
  title: 'Солнечный день, один из шестидесяти',
  words: 'марсово поле солнце загорают',
  x: 875,
  y: 421,
  yaw: 180,
  see: 260,
  near: 60,
  r: 36,
  size: 40,
  clear: 12,
  dist: 11.5,
  pitch: 6,
  note: 'Говорят, солнечных дней здесь шестьдесят в году. За лето 2026-го ясных насчитали двадцать',
  build(stage) {
    const cue = makeCueTrigger();
    const sunPatchBone = stage.bone();
    const patchRadius = 3.1;
    const sunburnSkin = '#e8a884';
    stage.mesh(
      {
        bone: sunPatchBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0.03,
          0,
          [
            [0, 0.03],
            [patchRadius, 0.02],
            [patchRadius + 0.12, 0],
          ],
          [0.62, 0.6, 0.1, 0.95],
          36,
        );
        for (let i = 0; i < 13; i++) {
          const angle = (i / 13) * 6.2832;
          const cloudRadius = 1.35 + 0.35 * Math.sin(i * 5.1);
          const holeRadius = 2.7 + 0.5 * Math.sin(i * 2.3);
          painter.loft(
            [
              horizontalRing(8.2, Math.cos(angle) * holeRadius, Math.sin(angle) * holeRadius - 1, cloudRadius * 0.6, cloudRadius * 0.6, 10),
              horizontalRing(8.6, Math.cos(angle) * holeRadius, Math.sin(angle) * holeRadius - 1, cloudRadius, cloudRadius, 10),
              horizontalRing(
                9.4,
                Math.cos(angle) * holeRadius,
                Math.sin(angle) * holeRadius - 1,
                cloudRadius * 0.95,
                cloudRadius * 0.95,
                10,
              ),
              horizontalRing(
                10.1,
                Math.cos(angle) * holeRadius,
                Math.sin(angle) * holeRadius - 1,
                cloudRadius * 0.4,
                cloudRadius * 0.4,
                10,
              ),
            ],
            glossColor(i % 2 ? '#7f8791' : '#6b737e'),
            1,
          );
        }
        painter.cylinder(
          0,
          9,
          -1,
          [
            [0, 0],
            [1.5, 0],
          ],
          [1, 0.86, 0.25, 0.95],
          20,
        );
      },
    );
    const sunbeamBone = stage.bone();
    stage.mesh(
      {
        bone: sunbeamBone,
        air: 1,
      },
      (painter) => {
        const beamColor = [1, 0.86, 0.42];
        const beamTopRadius = 1.1;
        for (let i = 0; i < 7; i++) {
          const halfWidth = 0.5 + 0.16 * Math.sin(i * 2.7);
          const edgeAngles = [(-(i + 0.5 - halfWidth) / 7) * 3.1416, (-(i + 0.5) / 7) * 3.1416, (-(i + 0.5 + halfWidth) / 7) * 3.1416];
          for (let j = 0; j < 2; j++) {
            const angle = edgeAngles[j];
            const nextAngle = edgeAngles[j + 1];
            const vertexColor = (edgeIndex: number, isTop?: Flag) => [...beamColor, edgeIndex == 1 ? (isTop ? 1.42 : 1.07) : 1.002];
            addGradientPolygon(
              painter,
              [
                [Math.cos(angle) * patchRadius, 0.05, Math.sin(angle) * patchRadius],
                [Math.cos(nextAngle) * patchRadius, 0.05, Math.sin(nextAngle) * patchRadius],
                [Math.cos(nextAngle) * beamTopRadius, 8.5, Math.sin(nextAngle) * beamTopRadius - 0.6],
                [Math.cos(angle) * beamTopRadius, 8.5, Math.sin(angle) * beamTopRadius - 0.6],
              ],
              [vertexColor(j), vertexColor(j + 1), vertexColor(j + 1, 1), vertexColor(j, 1)],
            );
          }
        }
      },
    );
    const rainLayers = [0, 1, 2].map((layer) =>
      addBoneMesh(stage, (painter) => {
        for (let i = layer; i < 60; i += 3) {
          const angle = i * 2.399;
          const radius = 3.5 + ((i * 0.618) % 1) * 1.5;
          painter.box(
            Math.cos(angle) * radius,
            ((i * 0.381) % 1) * 8.4,
            Math.sin(angle) * radius,
            0.018,
            0.5,
            0.018,
            [0.35, 0.5, 0.65, 0.1],
          );
        }
      }),
    );
    const umbrellaMan = stage.man({
      x: -4.4,
      z: 1.2,
      a: -30,
      top: '#5b6470',
      coat: 2,
      pants: '#33363c',
      solid: false,
      rightHandPose: 1,
    });
    const umbrella = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.15,
        0,
        [
          [0.014, 0],
          [0.014, 1],
        ],
        glossColor(INK_BLACK),
        5,
      );
      painter.cylinder(
        0,
        0.68,
        0,
        [
          [0.72, 0],
          [0.6, 0.14],
          [0.33, 0.25],
          [0.02, 0.32],
        ],
        glossColor('#23262e'),
        10,
      );
    });
    const sunbathers: Sunbather[] = [];
    const addSunbather = (x: number, z: number, heading: number, pose: Pose, look: PersonSpec, isCrawler?: Flag) => {
      const bather = stage.man({
        ...look,
        x,
        z,
        a: heading,
        pose,
        solid: false,
      });
      sunbathers.push({
        man: bather,
        x,
        z,
        a: heading,
        restPose: pose,
        crawl: isCrawler,
      });
    };
    const sunLyingPose = {
      ...namedPoses.lie,
      leftArm: [172, 20, 0],
      rightArm: [172, 20, 0],
      leftElbow: 100,
      rightElbow: 100,
    };
    addSunbather(
      -1.4,
      0.9,
      80,
      sunLyingPose,
      {
        top: sunburnSkin,
        skin: sunburnSkin,
        sleeve: 0,
        pants: '#c4121a',
        legs: sunburnSkin,
        hair: '#5a3a20',
      },
      1,
    );
    addSunbather(
      -0.2,
      1.7,
      95,
      sunLyingPose,
      {
        isFemale: 1,
        top: '#2f5bb7',
        sleeve: 0,
        skirt: 1,
        skirtc: '#2f5bb7',
        skin: '#e6b090',
        long: 1,
        hair: '#d9b04a',
      },
      1,
    );
    addSunbather(
      1.4,
      0.9,
      100,
      namedPoses.prone,
      {
        top: sunburnSkin,
        skin: sunburnSkin,
        sleeve: 0,
        pants: '#1f7a4a',
        fat: 0.7,
        bald: 1,
      },
      1,
    );
    addSunbather(-1.8, -1.1, 170, namedPoses.hands, {
      top: sunburnSkin,
      skin: sunburnSkin,
      sleeve: 0,
      pants: '#23262e',
      beard: 1,
    });
    addSunbather(
      0,
      -1.7,
      190,
      {
        ...namedPoses.up,
        leftArm: [6, 40, 0],
        rightArm: [6, 40, 0],
      },
      {
        isFemale: 1,
        top: '#f2be2c',
        skirt: 1,
        skirtc: '#f2be2c',
        hair: '#7a2f1a',
        long: 1,
      },
    );
    addSunbather(
      1.7,
      -0.8,
      150,
      {
        ...namedPoses.up,
        leftArm: [20, 50, 0],
        rightArm: [20, 50, 0],
      },
      {
        top: '#8a8f98',
        coat: 1,
        pants: '#33363c',
        hat: 'hood',
        hatc: '#8a8f98',
      },
    );
    const latecomer = stage.man({
      top: '#33415c',
      pants: '#7a6a4a',
      hair: '#222222',
      solid: false,
    });
    const towel = addBoneMesh(stage, (painter) => {
      for (let i = 0; i < 4; i++) {
        painter.box(-0.45 + i * 0.3, 0, 0, 0.3, 0.05, 0.7, glossColor(i % 2 ? '#c4121a' : '#e9e7e0'));
      }
    });
    return {
      tick(time: number) {
        const sceneTime = Math.max(0, time);
        const sunXAt = (atTime: number) => {
          const cycleTime = atTime % 24;
          return cycleTime < 11 ? lerp(-3.5, 3.5, smoothStepPose(cycleTime, 3, 10)) : lerp(3.5, -3.5, smoothStepPose(cycleTime, 14, 21));
        };
        const sunX = sunXAt(sceneTime);
        const sunSpeed = (sunXAt(sceneTime + 0.05) - sunXAt(sceneTime - 0.05)) / 0.1;
        sunPatchBone.set({
          x: sunX,
        });
        {
          const [playerX, playerZ] = stage.at(stage.player.x, stage.player.y);
          sunbeamBone.set({
            x: sunX,
            a: headingDegrees(playerX - sunX, playerZ),
          });
        }
        rainLayers.forEach((rain, i) => {
          const t = (sceneTime * 1.1 + i / 3) % 1;
          rain.set({
            x: sunX,
            y: -8.4 * t * 0 - ((sceneTime * 7 + i * 2.8) % 8.4) * 0,
            scale: [1, 1, 1],
            a: i * 40 + Math.floor(sceneTime * 9 + i) * 31,
          });
        });
        umbrellaMan.at(sunX - 4.35, 1.3, -30).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [6, -28, 0],
            },
            handPoses.umbrellaGrip,
          ),
        );
        setBoneToHand(umbrella, umbrellaMan, 'R');
        sunbathers.forEach((sunbather, i) => {
          const lagTime = sceneTime - 0.5 - 0.12 * i;
          const shiftX = sunXAt(Math.max(0, lagTime));
          const shiftSpeed = (sunXAt(Math.max(0, lagTime) + 0.05) - sunXAt(Math.max(0, lagTime) - 0.05)) / 0.1;
          sunbather.man.at(
            sunbather.x + shiftX,
            sunbather.z,
            sunbather.crawl ? sunbather.a : Math.abs(shiftSpeed) > 0.15 ? headingDegrees(shiftSpeed, 0) : sunbather.a,
          );
          if (sunbather.crawl) {
            sunbather.man.pose({
              ...sunbather.restPose,
              roll: Math.abs(shiftSpeed) > 0.15 ? 9 * Math.sin(sceneTime * 7 + i) : 0,
              torso: [Math.abs(shiftSpeed) > 0.15 ? -8 : 0, 0, Math.abs(shiftSpeed) > 0.15 ? 14 * Math.sin(sceneTime * 7) : 0],
              leftKnee: Math.abs(shiftSpeed) > 0.15 ? 40 + 30 * Math.sin(sceneTime * 7) : 4,
              rightKnee: Math.abs(shiftSpeed) > 0.15 ? 40 - 30 * Math.sin(sceneTime * 7) : 4,
              leftLeg: [Math.abs(shiftSpeed) > 0.15 ? 30 : 0, 8],
              rightLeg: [Math.abs(shiftSpeed) > 0.15 ? 30 : 0, 8],
            });
          } else {
            sunbather.man.pose(
              Math.abs(shiftSpeed) > 0.15 ? makeWalkPose((shiftX / walkCycleLength) * 1.6, 0.5, sunbather.restPose) : sunbather.restPose,
            );
          }
        });
        const isWalking = walkRoute(
          latecomer,
          sceneTime,
          [
            [1, 9, 5.5],
            [4.6, -1.2, 3.9, 150],
            [6, -1.2, 3.9, 150],
            [9.6, 3.4, 3.6, 180],
          ],
          'relax',
          {
            strideAmount: 1.4,
            stepLength: 1.4,
            carry: 0,
          },
        );
        const hand = latecomer.hand('R');
        if (!isWalking && sceneTime > 9.6) {
          const lieDown = smoothStepPose(sceneTime, 9.8, 10.8);
          latecomer
            .at(3.4 + (sunXAt(sceneTime) - 3.5) * (sceneTime > 9.6 ? 1 : 0), 2.35 + 1.25 * (1 - lieDown), 90)
            .pose(blendPoses(namedPoses.relax, sunLyingPose, lieDown));
          towel.set({
            x: 3.4 + (sunXAt(sceneTime) - 3.5),
            z: 2.35,
            y: 0.02,
            scale: [1.6, 1, 1],
          });
        } else {
          towel.set({
            x: hand.x,
            y: hand.y - 0.1,
            z: hand.z,
            a: latecomer.a,
            pitch: 80,
            scale: 0.7,
          });
        }
      },
    };
  },
};

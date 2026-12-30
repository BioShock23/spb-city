import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  addOpenUmbrella,
  addPropSet,
  addSceneProp,
  cityScenesState,
  hashNoise,
  manLocalToWorld,
  rightGripAt,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

export const kinoScene: Scene = {
  id: 'kino',
  title: 'Кино ждёт солнца с сентября',
  words: ['ленфильм', 'кино', 'съёмки', 'режиссёр', 'солнце', 'киностудия', 'актриса'],
  x: 1.5,
  y: 2108,
  yaw: 182,
  cameraView: [0, 9.2, 0, -1, 3],
  clear: 8,
  note: 'Двор киностудии на Каменноостровском. По сценарию — жаркий полдень. Снимаем с сентября.',
  build(scene) {
    const director = scene.man({
      x: -2.6,
      z: 0.8,
      a: 70,
      pose: 'sit',
      top: '#2a2c34',
      hat: 'cap',
      hatc: '#1c1d22',
      beard: 1,
      hair: '#d8d4cc',
      pants: '#4a3a2a',
    });
    const cameraman = scene.man({
      x: -0.9,
      z: 1.9,
      a: 150,
      top: '#4a5a3a',
      pants: '#22242a',
      hat: 'cap',
      hatc: '#4a5a3a',
      vest: '#33362a',
    });
    const actress = scene.man({
      x: 1.7,
      z: -1.1,
      a: -20,
      isFemale: 1,
      long: 1,
      hair: '#d8a83a',
      top: '#f4f4f2',
      skirt: 1,
      sleeve: 0,
      height: 1.72,
    });
    const actor = scene.man({
      x: 2.9,
      z: -1.2,
      a: -30,
      top: '#f2c21a',
      sleeve: 0,
      pants: '#e8e2d2',
      hair: '#2a1a12',
    });
    const clapperGirl = scene.man({
      x: 4.3,
      z: 0.9,
      a: -70,
      top: '#e0307a',
      isFemale: 1,
      pants: '#22242a',
      hair: '#1c1412',
    });
    const lightAssistant = scene.man({
      x: 0.6,
      z: -2.4,
      a: 0,
      top: '#33363c',
      hat: 'hood',
      hatc: '#33363c',
    });
    scene.mesh(
      {
        x: -2.6,
        z: 0.72,
        a: -70,
      },
      (painter) => {
        const wood = linearColor('#8a5a30');
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.32, 0, -0.22],
              [-side * 0 + side * 0.32, 0.45, 0.24],
            ],
            0.022,
            wood,
            5,
          );
          addTubePath(
            painter,
            [
              [side * 0.32, 0, 0.22],
              [side * 0.32, 0.45, -0.24],
            ],
            0.022,
            wood,
            5,
          );
          painter.box(side * 0.33, 0.62, 0.02, 0.05, 0.03, 0.5, wood);
          painter.box(side * 0.33, 0.42, -0.22, 0.03, 0.65, 0.03, wood);
        }
        painter.box(0, 0.4, 0, 0.6, 0.03, 0.46, IRON_BLACK);
        painter.box(0, 0.78, -0.24, 0.62, 0.28, 0.02, IRON_BLACK);
      },
    );
    const megaphone = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.05, 0],
          [0.06, 0.12],
          [0.17, 0.38],
          [0.19, 0.4],
        ],
        linearColor('#e0503a', 0.1),
        12,
      );
    });
    scene.mesh(
      {
        x: -0.45,
        z: 1.2,
      },
      (painter) => {
        for (let i = 0; i < 3; i++) {
          const angle = i * 2.1 + 0.5;
          addTubePath(
            painter,
            [
              [0, 1.2, 0],
              [Math.cos(angle) * 0.5, 0, Math.sin(angle) * 0.5],
            ],
            0.022,
            IRON_BLACK,
            5,
          );
        }
      },
    );
    const filmCamera = addSceneProp(scene, (painter) => {
      painter.box(0, 0, 0, 0.24, 0.3, 0.52, linearColor('#22242a', 0.1));
      addTubePath(
        painter,
        [
          [0, 0.14, 0.26],
          [0, 0.14, 0.48],
        ],
        [0.1, 0.13],
        IRON_BLACK,
        12,
      );
      addTubePath(
        painter,
        [
          [0, 0.14, 0.48],
          [0, 0.14, 0.49],
        ],
        0.11,
        linearColor('#2a4a7a', 0.1),
        12,
      );
      for (const reelZ of [-0.16, 0.12]) {
        painter.loft(
          [-0.035, 0.035].map((reelX) => {
            const reelRing = [];
            for (let i = 0; i < 14; i++) {
              const angle = (i / 14) * 2 * Math.PI;
              reelRing.push([reelX, 0.42 + Math.sin(angle) * 0.16, reelZ + Math.cos(angle) * 0.16]);
            }
            return reelRing;
          }),
          linearColor('#33363c', 0.1),
          1,
        );
      }
    });
    const clapStick = scene.bone();
    const clapBoard = addSceneProp(scene, (painter) => painter.box(0, 0, 0, 0.56, 0.4, 0.03, IRON_BLACK));
    scene.mesh(
      {
        bone: clapStick,
      },
      (painter) => {
        for (let i = 0; i < 5; i++) {
          painter.box(0.05 + i * 0.11, 0, 0, 0.11, 0.08, 0.035, i % 2 ? IRON_BLACK : PAINT_WHITE);
        }
      },
    );
    scene.panel(
      {
        x: 2.3,
        y: 0.1,
        z: -2.9,
      },
      6.2,
      3.1,
      scene.paintTexture(512, 256, (ctx, width: number, height: number) => {
        ctx.scale(width / 900, height / 450);
        width = 900;
        height = 450;
        const skyGradient = ctx.createLinearGradient(0, 0, 0, height);
        skyGradient.addColorStop(0, '#3fa8e8');
        skyGradient.addColorStop(0.55, '#bfe8f8');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#1f8fb8';
        ctx.fillRect(0, height * 0.55, width, height * 0.22);
        ctx.fillStyle = '#e8cf94';
        ctx.fillRect(0, height * 0.77, width, height * 0.23);
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 9; i++) {
          ctx.fillRect(i * 110 + 20, height * 0.6 + (i % 3) * 22, 60, 4);
        }
        ctx.fillStyle = '#4a8a3a';
        ctx.beginPath();
        ctx.moveTo(560, height * 0.56);
        ctx.quadraticCurveTo(700, height * 0.3, 860, height * 0.56);
        ctx.fill();
      }),
    );
    scene.mesh(
      {
        x: 2.3,
        z: -2.98,
      },
      (painter) => {
        for (const postX of [-3.1, 0, 3.1]) {
          painter.box(postX, 0, 0, 0.1, 3.3, 0.08, linearColor('#8a6a42'));
        }
      },
    );
    scene.mesh(
      {
        x: 4.6,
        z: -1.9,
      },
      (painter) => {
        addTubePath(
          painter,
          [
            [0, 0, 0],
            [0.12, 1.2, 0],
            [0.05, 2.5, 0],
          ],
          [0.14, 0.1, 0.08],
          linearColor('#8a6238'),
          8,
        );
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          addTubePath(
            painter,
            [
              [0.05, 2.5, 0],
              [0.05 + Math.cos(angle) * 0.6, 2.8, Math.sin(angle) * 0.6],
              [0.05 + Math.cos(angle) * 1.15, 2.35, Math.sin(angle) * 1.15],
            ],
            [0.03, 0.13, 0.02],
            linearColor('#3f9a3a'),
            5,
          );
        }
      },
    );
    scene.mesh(
      {
        x: -3.7,
        z: -1.6,
        a: -18,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.85, 0, 0, 0.08, 2.6, 0.08, IRON_BLACK);
        }
        painter.box(0, 1.05, 0, 2, 1.55, 0.08, IRON_BLACK);
      },
    );
    addSignPanel(
      scene,
      {
        x: -3.685,
        y: 2.02,
        z: -1.55,
        a: -18,
      },
      1.85,
      0.5,
      'ЖДЁМ СОЛНЦЕ',
      {
        background: '#17181a',
        textColor: '#f2c21a',
      },
    );
    const dayBoards = ['ДЕНЬ 94', 'ДЕНЬ 95'].map((dayText) => {
      const bone = scene.bone(HIDDEN_PLACE);
      addSignPanel(
        scene,
        {
          bone,
        },
        1.85,
        0.8,
        dayText,
        {
          background: '#f4f2ea',
          textColor: '#c8241c',
        },
      );
      return bone;
    });
    const rainCloud = addSceneProp(scene, (painter) => {
      for (const [x, y, z, radius] of [
        [-1.7, 0, 0, 0.75],
        [-0.8, 0.4, 0.1, 1],
        [0.4, 0.5, 0, 1.1],
        [1.5, 0.2, 0.1, 0.85],
        [2.2, 0, 0, 0.55],
        [-0.2, -0.1, 0.4, 0.85],
      ]) {
        addSphereShape(painter, x, y, z, radius, linearColor(y > 0.3 ? '#7a828c' : '#626a74'), 12, 0.8);
      }
    });
    const sun = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.95, [1, 0.76, 0.12, 0.95], 16, 1, 1, 0.3);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, 0],
            [Math.cos(angle) * 1.7, Math.sin(angle) * 1.7, 0],
          ],
          [0.13, 0.03],
          [1, 0.7, 0.1, 0.95],
          5,
        );
      }
    });
    const blackUmbrella = addSceneProp(scene, (painter) => addOpenUmbrella(painter, '#17181a'));
    const pinkUmbrella = addSceneProp(scene, (painter) => addOpenUmbrella(painter, '#e0307a', '#f4f4f2'));
    const rainDrops = addPropSet(scene, 60, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.011, 0],
          [0.011, 0.4],
        ],
        linearColor('#a8cfe0', 0.1),
        4,
      ),
    );
    const beachBall = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.3, PAINT_WHITE, 12);
      for (let i = 0; i < 4; i++) {
        addSphereShape(
          painter,
          Math.cos(i * 1.6) * 0.12,
          Math.sin(i * 1.6) * 0.12,
          0,
          0.21,
          linearColor(['#e0304a', '#f2c21a', '#2f8fd8', '#3fae5a'][i]),
          9,
        );
      }
    });
    const waitingBubble = createThoughtSign(scene, 'Ждём…', 1.6);
    const actionBubble = createThoughtSign(scene, 'СОЛНЦЕ! МОТОР!', 2.8);
    const hotBubble = createThoughtSign(scene, 'Жарко-то как!', 2.3);
    const wrapBubble = createThoughtSign(
      scene,
      `\u0421\u0442\u043E\u043F. \u0421\u043D\u044F\u0442\u043E\u2026
\u043F\u043E\u043B\u0441\u0435\u043A\u0443\u043D\u0434\u044B`,
      2.5,
    );
    const tomorrowBubble = createThoughtSign(scene, 'Завтра в шесть', 2.4);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 26);
        const time = Math.max(0, sceneTime);
        const sunniness = smoothStepPose(time, 6.6, 8.2) * (1 - smoothStepPose(time, 13.4, 14.4));
        const isShooting = time > 8 && time < 14;
        const isRaining = sunniness < 0.3;
        rainCloud.set({
          x: lerp(0.2, -5.4, smoothStepPose(time, 6.2, 8.4) * (1 - smoothStepPose(time, 12.6, 14.6))),
          y: 5.3 + 0.06 * Math.sin(time),
          z: -2.2,
        });
        sun.set(
          sunniness > 0.01
            ? {
                x: 1.1,
                y: 5.2,
                z: -3.2,
                scale: 0.35 + 0.75 * sunniness,
                roll: time * 22,
              }
            : HIDDEN_PLACE,
        );
        dayBoards[0].set(
          time < 19
            ? {
                x: -3.685,
                y: 1.14,
                z: -1.55,
                a: -18,
              }
            : HIDDEN_PLACE,
        );
        dayBoards[1].set(
          time >= 19
            ? {
                x: -3.685,
                y: 1.14,
                z: -1.55,
                a: -18,
                scale: 1 + 0.25 * rampUpDown(time, 19, 19.2, 19.3, 19.6),
              }
            : HIDDEN_PLACE,
        );
        const standUp = smoothStepPose(time, 7.6, 8.1) * (1 - smoothStepPose(time, 16.4, 17.2));
        director.at(-2.6, lerp(0.8, 1.15, standUp), 70).pose(
          blendPoses(
            {
              ...namedPoses.sit,
              ...(time < 6.6
                ? {
                    head: [20 + 8 * Math.sin(time * 1.2), 0, 10],
                    torso: [14, 0, 0],
                  }
                : {}),
              rightGrip: {
                ...handPoses.handOnChin,
                handPoint: [-0.01, 1.56, 0.15],
              },
            },
            {
              ...namedPoses.stand,
              rightGrip: isShooting ? rightGripAt(-0.03, 1.55, 0.24) : handPoses.handOnHead,
              leftGrip: isShooting
                ? handPoses.shiftGrip(handPoses.toLeftHand(handPoses.waveHand), 0.06 * Math.sin(time * 9), 0, 0)
                : handPoses.toLeftHand(handPoses.handOnHead),
              leftLeg: [14, 5],
              rightLeg: [-10, 5],
              head: [isShooting ? -10 : 20, 0, 0],
            },
            standUp,
          ),
        );
        megaphone.set(
          isShooting
            ? {
                ...manLocalToWorld(director, 0, 1.585, 0.13),
                a: -director.a,
                pitch: 84,
              }
            : {
                x: -2.1,
                y: 0,
                z: 1.35,
              },
        );
        cameraman.at(-0.75, 1.74, 150).pose(
          isShooting
            ? {
                ...namedPoses.relax,
                leftKnee: 14,
                rightKnee: 14,
                leftLeg: [14, 5],
                rightLeg: [4, 5],
                torso: [12, 0, 0],
                head: [6, 0, 0],
                ...((cameraGrip) => ({
                  rightGrip: cameraGrip,
                  leftGrip: handPoses.toLeftHand(cameraGrip),
                }))({
                  root: 1,
                  handPoint: [-0.14, 1.36, 0.46],
                  fingerDirection: [0.05, 0.1, 1],
                  palmNormal: [1, 0, 0],
                  elbowDirection: [-0.7, -1, -0.3],
                }),
              }
            : {
                ...namedPoses.pockets,
                head: [-26 * (time < 6 ? 1 : 0), 0, 4 * Math.sin(time)],
              },
        );
        filmCamera.set({
          x: -0.45,
          y: 1.18,
          z: 1.2,
          a: -(150 + 8 * Math.sin(time * 0.9) * (isShooting ? 1 : 0)),
          pitch: 0,
        });
        const shiver = 0.8 * Math.sin(time * 38);
        actress.at(1.2 + (isShooting ? 0 : shiver * 0.01), -1, isShooting ? 60 : -10).pose(
          isShooting
            ? {
                ...namedPoses.relax,
                leftArm: [130 + 40 * Math.sin(time * 5), 20, 0],
                rightArm: [130 + 40 * Math.sin(time * 5), 20, 0],
                leftLeg: [14 * Math.sin(time * 5), 6],
                head: [-10, 0, 0],
                torso: [-6, 0, 0],
              }
            : {
                ...composePose('crossed', handPoses.umbrellaGrip),
                torso: [12, shiver * 2, 0],
                head: [10, 0, shiver * 2],
                leftKnee: 12,
                rightKnee: 12,
              },
        );
        actor.at(3.5, -1, isShooting ? -60 : -20).pose(
          isShooting
            ? {
                ...namedPoses.relax,
                leftArm: [130 - 40 * Math.sin(time * 5), 20, 0],
                rightArm: [130 - 40 * Math.sin(time * 5), 20, 0],
                rightLeg: [14 * Math.sin(time * 5), 6],
                head: [-10, 0, 0],
              }
            : {
                ...composePose('crossed', handPoses.umbrellaGrip),
                torso: [14, -shiver * 2, 0],
                head: [10, 0, -shiver * 2],
                leftKnee: 12,
                rightKnee: 12,
              },
        );
        {
          const juggle = fract(time / 1.26);
          const juggleWay = Math.floor(time / 1.26) % 2;
          const t = juggleWay ? 1 - juggle : juggle;
          beachBall.set(
            isShooting
              ? {
                  x: lerp(1.6, 3.1, t),
                  y: 2 + 4 * 0.8 * juggle * (1 - juggle),
                  z: -0.8,
                  roll: time * 200,
                }
              : {
                  x: 2.35,
                  y: 0.3,
                  z: -0.5,
                },
          );
        }
        for (const [performer, umbrella, i] of [
          [actress, pinkUmbrella, 0],
          [actor, blackUmbrella, 1],
        ] as [PosedPerson, Bone, number][]) {
          const hand = performer.hand('R');
          const age = time - 7.8;
          umbrella.set(
            isShooting
              ? age < 1.4
                ? {
                    x: hand.x + (i ? 1 : -1) * age * 1.6,
                    y: hand.y + age * 3 - 4.9 * age * age * 0.5,
                    z: hand.z - age * 0.5,
                    roll: age * 200,
                  }
                : HIDDEN_PLACE
              : {
                  x: hand.x,
                  y: hand.y,
                  z: hand.z,
                  roll: 3 * Math.sin(time * 2 + i),
                },
          );
        }
        const isClapping = time > 8.2 && time < 9.6;
        const clapAngle = isClapping && time < 8.9 ? 36 * smoothStepPose(time, 8.2, 8.6) * (1 - smoothStepPose(time, 8.82, 8.9)) : 0;
        clapperGirl.at(isClapping ? 1.4 : 4, isClapping ? 1.7 : 0.9, isClapping ? -10 : -70);
        const boardHeight = isClapping ? 1.42 : 1.12;
        const boardGrip = {
          root: 1,
          handPoint: [-0.285, boardHeight, 0.4],
          fingerDirection: [0.9, 0.35, 0.15],
          palmNormal: [0, 0.1, -1],
          elbowDirection: [-0.6, -1, -0.1],
        };
        clapperGirl.pose({
          ...namedPoses.relax,
          rightGrip: boardGrip,
          leftGrip: handPoses.toLeftHand(boardGrip),
        });
        clapBoard.set({
          ...manLocalToWorld(clapperGirl, 0, boardHeight - 0.2, 0.43),
          a: -clapperGirl.a,
        });
        clapStick.set({
          ...manLocalToWorld(clapperGirl, -0.28, boardHeight + 0.225, 0.43),
          a: -clapperGirl.a,
          roll: clapAngle,
        });
        lightAssistant.at(0.2, -2.2, 0).pose(
          isRaining
            ? {
                ...namedPoses.relax,
                head: [-30, 0, 0],
              }
            : {
                ...namedPoses.hands,
              },
        );
        rainDrops.forEach((drop, i) => {
          const fall = fract(time * 1.8 + hashNoise(i));
          drop.set(
            isRaining
              ? {
                  x: 0.2 + (hashNoise(i, 2) - 0.3) * 7.4,
                  y: 5 * (1 - fall),
                  z: -2.6 + hashNoise(i, 3) * 4.4,
                }
              : HIDDEN_PLACE,
          );
        });
        waitingBubble.show(-2.5, 1.75, 1, rampUpDown(time, 1, 1.4, 5.4, 5.8));
        actionBubble.show(-2.4, 2.3, 1.2, rampUpDown(time, 7.7, 7.9, 10.6, 10.9));
        hotBubble.show(1.4, 2.45, -0.8, rampUpDown(time, 10.4, 10.7, 13, 13.3));
        wrapBubble.show(-2.4, 2.3, 1.2, rampUpDown(time, 14.6, 14.9, 18.4, 18.7));
        tomorrowBubble.show(-2.5, 1.75, 1, rampUpDown(time, 19.8, 20.1, 23.6, 23.9));
      },
    };
  },
};

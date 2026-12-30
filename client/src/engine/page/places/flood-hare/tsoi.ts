import {
  DEGREE,
  HIDDEN_PLACE,
  actorToWorldSpace,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
  tiltedShaft,
} from '../scene-kit.ts';
import { addGuitar } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const tsoiScene: Scene = {
  id: 'tsoi',
  title: 'Котельная на Блохина',
  words: ['котельная', 'камчатка', 'цой', 'кочегар', 'блохина', 'рок'],
  x: -835.5,
  y: 1432.3,
  yaw: 207,
  cameraView: [0.2, 5.8, 0, -2, 3],
  clear: 7,
  note: 'Котельная на Блохина. Кочегар тут работал с 1986 года, автографы на угле просят до сих пор.',
  build(stage) {
    const brick = linearColor('#7a4632');
    const ironDark = linearColor('#2f3338', 0.1);
    const fireOrange = [1, 0.3, 0.04, 0.95];
    const fireYellow = [1, 0.72, 0.15, 0.95];
    stage.mesh(
      {
        x: -1.2,
        z: -1.95,
      },
      (painter) => {
        painter.box(0, 0, 0.35, 3.4, 2.5, 1, brick);
        for (let row = 0; row < 11; row++) {
          painter.box(0, 0.2 + row * 0.21, 0.855, 3.4, 0.02, 0.01, linearColor('#5a3325'));
        }
        painter.box(0, 2.5, 0.35, 3.7, 0.14, 1.3, linearColor('#4a4d50', 0.1));
        painter.box(-0.5, 0.5, 0.87, 1.5, 1.4, 0.08, ironDark);
        for (let i = 0; i < 8; i++) {
          for (const rivetRow of [0, 1]) {
            addSphereShape(painter, -1.17 + i * 0.19, 0.56 + rivetRow * 1.28, 0.92, 0.03, linearColor('#5a6068', 0.1), 5);
          }
        }
        for (let i = 0; i < 4; i++) {
          painter.box(-0.98 + i * 0.32, 0.72, 0.905, 0.12, 0.28, 0.02, fireOrange);
        }
        painter.cylinder(
          1.2,
          2.55,
          0.35,
          [
            [0.28, 0],
            [0.26, 0.1],
            [0.24, 2.6],
            [0.3, 2.62],
            [0.3, 2.8],
          ],
          linearColor('#6a6e72', 0.1),
          12,
        );
        painter.cylinder(
          1.05,
          1.6,
          0.9,
          [
            [0.17, -0.02],
            [0.17, 0.04],
            [0, 0.04],
          ],
          linearColor('#e8e4d8'),
          12,
          1,
          1,
        );
      },
    );
    const furnaceDoorBone = stage.bone();
    const flameBone = stage.bone();
    stage.mesh(
      {
        bone: flameBone,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.92, 0.72, 0.03, fireOrange);
        for (let i = 0; i < 5; i++) {
          painter.cylinder(
            -0.32 + i * 0.16,
            0.02,
            0.04,
            [
              [0.1, 0],
              [0.08, 0.2],
              [0, 0.5 + 0.12 * (i % 2)],
            ],
            fireYellow,
            5,
            1,
            0.3,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: furnaceDoorBone,
      },
      (painter) => {
        painter.box(0.5, 0, 0.03, 1, 0.8, 0.07, linearColor('#3f454b', 0.1));
        for (const boltX of [0.1, 0.9]) {
          for (const boltY of [0.1, 0.7]) {
            addSphereShape(painter, boltX, boltY, 0.08, 0.03, linearColor('#7a8088', 0.1), 5);
          }
        }
        painter.box(0.85, 0.38, 0.12, 0.16, 0.05, 0.05, linearColor('#b0763a', 0.1));
      },
    );
    addSignPanel(
      stage,
      {
        x: -1.2,
        y: 2.02,
        z: -1.95 + 0.88,
      },
      2.9,
      0.42,
      'КОТЕЛЬНАЯ',
      {
        background: null,
        textColor: '#f4f0e6',
      },
    );
    stage.mesh(
      {
        x: -3.7,
        z: -0.5,
      },
      (painter) => {
        for (let i = 0; i < 46; i++) {
          const angle = i * 2.4;
          const radius = 0.13 * Math.sqrt(i) * 1.05;
          const heapHeight = Math.max(0, 0.75 - radius * 0.75);
          painter.box(
            Math.cos(angle) * radius,
            heapHeight * (0.75 + (0.25 * ((i * 7) % 5)) / 5),
            Math.sin(angle) * radius * 0.8,
            0.26 + 0.05 * (i % 3),
            0.2,
            0.24,
            linearColor(i % 5 ? '#15161a' : '#2c2f36', 0.1),
            0.7,
            0.7,
          );
        }
        addSphereShape(painter, 0, 0.05, 0, 0.75, linearColor('#0f1013'), 10, 0.75, 1, 0.8);
      },
    );
    const stoker = stage.man({
      x: -2.35,
      z: -0.1,
      a: -100,
      top: '#4a5560',
      pants: '#2b2d31',
      hair: '#15110f',
      glove: '#7a6a4a',
      height: 1.83,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const shovelBone = stage.bone();
    const shovelCoalBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: shovelBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.022, -0.75],
            [0.022, 0.62],
          ],
          linearColor('#a5814e'),
          7,
        );
        painter.box(0, -1.12, 0, 0.3, 0.4, 0.05, linearColor('#6a7078', 0.1), 1, 0.85);
        painter.box(0, 0.6, 0, 0.16, 0.04, 0.04, linearColor('#a5814e'));
      },
    );
    stage.mesh(
      {
        bone: shovelCoalBone,
      },
      (painter) => {
        for (let i = 0; i < 5; i++) {
          painter.box(((i % 3) - 1) * 0.09, 0, (i % 2) * 0.08, 0.13, 0.1, 0.12, linearColor('#15161a', 0.1), 0.7, 0.7);
        }
      },
    );
    stage.mesh(
      {
        x: 1.55,
        y: 0.55,
        z: -1.95 + 0.42,
        roll: 78,
        pitch: -12,
      },
      (painter) => addGuitar(painter, '#c07a30'),
    );
    stage.mesh(
      {
        x: 1.75,
        z: -1.15,
      },
      (painter) => {
        for (let i = 0; i < 18; i++) {
          const angle = i * 2.4;
          const radius = 0.1 * Math.sqrt(i) * 1.2;
          const stemX = Math.cos(angle) * radius;
          const stemZ = Math.sin(angle) * radius * 0.6;
          addTubePath(
            painter,
            [
              [stemX, 0.03, stemZ],
              [stemX + 0.1 * Math.cos(angle), 0.34 + 0.05 * (i % 3), stemZ + 0.06],
            ],
            0.012,
            linearColor('#3a6b34'),
            4,
          );
          addSphereShape(
            painter,
            stemX + 0.1 * Math.cos(angle),
            0.37 + 0.05 * (i % 3),
            stemZ + 0.06,
            0.06,
            linearColor(['#c8281e', '#f2ece0', '#c8281e', '#e0a81e'][i % 4]),
            6,
          );
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 3.45,
        y: 1.75,
        z: -1.95 + 0.35,
      },
      2.7,
      0.95,
      `\u0410\u0412\u0422\u041E\u0413\u0420\u0410\u0424\u042B \u041D\u0410 \u0423\u0413\u041B\u0415
\u0421\u041E \u0421\u0412\u041E\u0418\u041C \u041A\u0423\u0421\u041A\u041E\u041C`,
      {
        background: '#f2c12e',
        textColor: '#17181a',
        edge: '#17181a',
      },
    );
    stage.mesh(
      {
        x: 3.45,
        z: -1.95 + 0.32,
      },
      (painter) => {
        for (const postX of [-1.1, 1.1]) {
          painter.cylinder(
            postX,
            0,
            0,
            [
              [0.035, 0],
              [0.035, 2.7],
            ],
            linearColor('#4a4d50', 0.1),
            6,
          );
        }
      },
    );
    const fans = ([
      ['#e6e0d2', 0, 'none', 1],
      ['#c0304a', 1, 'none', 1],
      ['#2f6fc0', 0, 'beanie', 0],
    ] as [string, number, HatKind, number][]).map(([shirtColor, isWoman, hatKind, hasLongHair], i) =>
      stage.man({
        x: 1.95 + i * 1.05,
        z: 0.35 + i * 0.1,
        a: -88,
        top: shirtColor,
        isFemale: isWoman,
        hat: hatKind,
        hatc: '#e0a81e',
        long: hasLongHair,
        pants: '#22252b',
        hair: ['#4a2f1a', '#c8a050', '#2a1a10'][i],
      }),
    );
    const buildCoalLump = (painter: PropShape) => {
      painter.box(0, -0.2, 0, 0.56, 0.42, 0.36, linearColor('#1b1d23', 0.1), 0.78, 0.8);
      painter.box(0.08, -0.12, 0.02, 0.5, 0.26, 0.4, linearColor('#2a2e36', 0.1), 0.7, 0.7);
    };
    const autographTexture = stage.paintTexture(150, 90, (ctx, canvasWidth, canvasHeight) => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(14, 60);
      ctx.bezierCurveTo(30, -10, 58, 8, 40, 62);
      ctx.bezierCurveTo(60, 20, 74, 24, 72, 58);
      ctx.bezierCurveTo(88, 22, 100, 34, 96, 58);
      ctx.lineTo(138, 34);
      ctx.moveTo(20, 78);
      ctx.lineTo(128, 70);
      ctx.stroke();
    });
    const heldCoals = fans.map(() => {
      const coalBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: coalBone,
        },
        buildCoalLump,
      );
      return coalBone;
    });
    const autographBone = stage.bone(HIDDEN_PLACE);
    stage.panel(
      {
        bone: autographBone,
        y: -0.19,
        z: 0.225,
        two: 1,
      },
      0.56,
      0.36,
      autographTexture,
    );
    const markerBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: markerBone,
      },
      (painter) => painter.box(0, -0.1, 0, 0.05, 0.16, 0.05, linearColor('#ffffff')),
    );
    const holdCoalGesture = {
      root: 1,
      handPoint: [-0.215, 1.02, 0.42],
      fingerDirection: [0.2, -0.15, 1],
      palmNormal: [0.85, 0.55, 0],
      elbowDirection: [-1, -1, -0.5],
    };
    const smokePuffs: Bone[] = [];
    for (let i = 0; i < 7; i++) {
      const puffBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: puffBone,
        },
        (painter) => {
          addSphereShape(painter, 0, 0, 0, 0.3, linearColor('#b9b4ac'), 8);
          addSphereShape(painter, 0.22, 0.08, 0.05, 0.2, linearColor('#c9c4bc'), 7);
        },
      );
      smokePuffs.push(puffBone);
    }
    const nextBubble = createThoughtSign(stage, 'Следующий!', 1.9);
    const pityBubble = createThoughtSign(stage, 'Топить жалко!', 2.3);
    return {
      tick(time: number) {
        time = loopTime(time, 19.2);
        const sceneTime = Math.max(0, time);
        const shovelPeriod = 3.2;
        const isSigning = sceneTime >= 6.4 && sceneTime < 12.8;
        const shovelPhase = isSigning ? 0 : sceneTime % shovelPeriod;
        const scoop = rampUpDown(shovelPhase, 0.1, 0.7, 1, 1.5);
        const toss = rampUpDown(shovelPhase, 1.45, 1.85, 2.1, 2.8);
        const doorOpen = clampUnit(rampUpDown(shovelPhase, 1.1, 1.45, 2.3, 2.8));
        const bendHeading = lerp(lerp(50, 28, scoop), 66, toss);
        const furnaceX = -1.7;
        const furnaceY = 1.15;
        const furnaceZ = -1.95 + 0.95;
        if (isSigning) {
          const signTime = sceneTime - 6.4;
          const walkOver = smoothStepPose(signTime, 0, 1.7);
          const walkBack = smoothStepPose(signTime, 4.6, 6.3);
          const stokerX = lerp(-2.35, 1.15, walkOver - walkBack);
          const signing = rampUpDown(signTime, 1.8, 2.1, 3.6, 3.9);
          stoker.at(stokerX, lerp(-0.1, 0.4, walkOver - walkBack), signTime < 1.7 ? 86 : signTime < 4.5 ? 88 : -88);
          stoker.pose(
            signTime < 1.7 || (signTime > 4.6 && signTime < 6.3)
              ? makeWalkPose(signTime * 1.35, 0.95)
              : {
                  ...namedPoses.relax,
                  rightArm: [lerp(10, 72 + 9 * Math.sin(sceneTime * 13) * signing, signing), -12, 0],
                  rightElbow: lerp(20, 46, signing),
                  leftArm: [lerp(8, 40, signing), 0, 0],
                  leftElbow: 50,
                  head: [14 * signing, 0, 0],
                  torso: [10 * signing, 0, 0],
                },
          );
          shovelBone.set({
            x: -3,
            y: 1.35,
            z: 0.25,
            roll: -14,
          });
          shovelCoalBone.set(HIDDEN_PLACE);
          if (signing > 0.3) {
            setBoneToHand(markerBone, stoker, 'R', {
              y: 0.12,
              scale: 1.3,
            });
          } else {
            markerBone.set(HIDDEN_PLACE);
          }
        } else {
          markerBone.set(HIDDEN_PLACE);
          stoker.at(-2.35, -0.1, lerp(-100, 150, smoothStepPose(shovelPhase, 1, 1.6) * (1 - smoothStepPose(shovelPhase, 2.5, 3.1))));
          const shovelGrip = tiltedShaft(bendHeading, 1.02 - 0.14 * scoop + 0.12 * toss, 0.38 + 0.06 * Math.max(scoop, toss));
          stoker.pose(
            poseWithHands(
              {
                torso: [lerp(14, 40, scoop) - 8 * toss, 0, 0],
                leftLeg: [18, 5],
                rightLeg: [-14, 5],
                leftKnee: lerp(12, 40, scoop),
                rightKnee: lerp(8, 30, scoop),
                head: [8, 0, 0],
              },
              shovelGrip.gripRight(0.36),
              shovelGrip.gripLeft(-0.2),
            ),
          );
          shovelGrip.set(shovelBone, stoker);
          const yawRad = stoker.a * DEGREE;
          const [gripX, gripY, gripZ] = actorToWorldSpace(stoker, shovelGrip.origin);
          const bladeX = gripX + Math.sin(yawRad) * Math.sin(bendHeading * DEGREE) * 1.2;
          const bladeY = gripY - Math.cos(bendHeading * DEGREE) * 1.2;
          const bladeZ = gripZ + Math.cos(yawRad) * Math.sin(bendHeading * DEGREE) * 1.2;
          if (shovelPhase > 0.75 && shovelPhase < 1.85) {
            shovelCoalBone.set({
              x: bladeX,
              y: bladeY + 0.08,
              z: bladeZ,
            });
          } else if (shovelPhase >= 1.85 && shovelPhase < 2.25) {
            const flightT = (shovelPhase - 1.85) / 0.4;
            shovelCoalBone.set({
              x: lerp(bladeX, furnaceX, flightT),
              y: lerp(bladeY, furnaceY, flightT) + 0.35 * flightT * (1 - flightT) * 2,
              z: lerp(bladeZ, furnaceZ, flightT),
              pitch: flightT * 300,
            });
          } else {
            shovelCoalBone.set(HIDDEN_PLACE);
          }
        }
        const flameFlare = 1 + 0.5 * rampUpDown(shovelPhase, 2.2, 2.35, 2.6, 3);
        flameBone.set({
          x: furnaceX,
          y: 0.82,
          z: -1.95 + 0.93,
          scale: [1, flameFlare * (1 + 0.06 * Math.sin(sceneTime * 17)), 1],
        });
        furnaceDoorBone.set({
          x: furnaceX - 0.5,
          y: 0.8,
          z: -1.95 + 0.95,
          a: doorOpen * 112,
        });
        smokePuffs.forEach((puff, i) => {
          const riseT = (sceneTime * 0.22 + i / 7) % 1;
          puff.set(
            time < 0
              ? HIDDEN_PLACE
              : {
                  x: 0 + riseT * riseT * 1.6 + 0.1 * Math.sin(riseT * 9 + i),
                  y: 5.4 + riseT * 2.6,
                  z: -1.95 + 0.35,
                  scale: 0.5 + riseT * 1.9 * (1 - smoothStepPose(riseT, 0.75, 1)),
                },
          );
        });
        const cheer = rampUpDown(sceneTime, 10.4, 10.9, 17.6, 18.2);
        const hopHeight = cheer * Math.abs(Math.sin(sceneTime * 6.5)) * 0.17;
        fans.forEach((fan, i) => {
          const fanCheer = i ? 0 : cheer;
          fan.y = stage.ground(fan.x, fan.z) + (i ? 0 : hopHeight);
          fan.a = lerp(-88, -6, fanCheer);
          fan.pose(
            blendPoses(
              poseWithHands(
                {
                  ...namedPoses.relax,
                  torso: [-4, 0, 0],
                  head: [i ? 0 : 4, i * 6 * Math.sin(sceneTime * 1.3 + i), 0],
                },
                holdCoalGesture,
                mirrorHandPose(holdCoalGesture),
              ),
              {
                ...namedPoses.hands,
                leftArm: [166, 10, 0],
                rightArm: [166, 10, 0],
                leftElbow: 14,
                rightElbow: 14,
                head: [-12, 0, 0],
              },
              fanCheer,
            ),
          );
          const leftHand = fan.hand('L');
          const rightHand = fan.hand('R');
          const chestPoint = actorToWorldSpace(fan, [0, 1.17, 0.44]);
          const coalPlacement = {
            x: lerp(chestPoint[0], (leftHand.x + rightHand.x) / 2, fanCheer),
            y: lerp(chestPoint[1], (leftHand.y + rightHand.y) / 2 + 0.2, fanCheer),
            z: lerp(chestPoint[2], (leftHand.z + rightHand.z) / 2, fanCheer),
            scale: 1.15,
          };
          heldCoals[i].set(coalPlacement);
          if (!i) {
            autographBone.set(sceneTime > 8.9 && sceneTime < 18.6 ? coalPlacement : HIDDEN_PLACE);
          }
        });
        nextBubble.show(1, 2.2, 0.5, rampUpDown(sceneTime, 11.1, 11.3, 12.4, 12.7));
        pityBubble.show(2.2, 2.75, 0.4, rampUpDown(sceneTime, 13.2, 13.5, 17, 17.4));
      },
    };
  },
};

import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  pathLength,
  rampUpDown,
  walkAlongPath,
} from '../scene-kit.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const evgenyScene: Scene = {
  id: 'evgeny',
  title: 'Евгений убегает от Медного всадника',
  words: ['евгений', 'пушкин', 'ужо тебе', 'сенатская'],
  x: -761.1,
  y: -286.1,
  yaw: 298,
  cameraView: [-3.6, 8.4, -2.6, -2, 2],
  clear: 9,
  note: '«Ужо тебе!» Двести лет назад тут уже спорили с начальством. Начальство на месте, а тень поскакала следом.',
  build(stage) {
    const evgeny = stage.man({
      x: 2,
      z: -1,
      a: 150,
      top: '#5a4a35',
      coat: 1,
      pants: '#8a7a5a',
      shoes: '#1b1714',
      hair: '#2a1a12',
      skin: '#dcb49a',
      height: 1.8,
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: evgeny,
        hold: 'back',
      },
      (coatMesh) => {
        coatMesh.box(0, 0.1, 0.2, 0.16, 0.16, 0.12, [0.9, 0.88, 0.82, 0]);
        for (const side of [-1, 1]) {
          coatMesh.box(side * 0.1, -0.95, 0.05, 0.13, 0.5, 0.04, linearColor('#5a4a35'), 1, 1);
        }
      },
    );
    const hat = stage.bone();
    stage.mesh(
      {
        bone: hat,
      },
      (hatMesh) =>
        hatMesh.cylinder(
          0,
          0,
          0,
          [
            [0.17, 0],
            [0.17, 0.015],
            [0.1, 0.02],
            [0.11, 0.24],
            [0, 0.24],
          ],
          linearColor('#1c1714'),
          14,
        ),
    );
    const hoofCount = 9;
    const hoofprints: Bone[] = [];
    const dustClouds: Bone[] = [];
    for (let i = 0; i < hoofCount; i++) {
      const hoofprint = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: hoofprint,
        },
        (hoofMesh) => {
          const arcPoints = [];
          const offsetX = (i % 2 ? 1 : -1) * 0.4;
          for (let i = 0; i <= 10; i++) {
            const angle = (-0.2 + (i / 10) * 1.4) * Math.PI;
            arcPoints.push([offsetX + Math.cos(angle) * (0.3 - 0.05 * Math.max(0, -Math.sin(angle))), 0.03, -Math.sin(angle) * 0.5]);
          }
          addTubePath(hoofMesh, arcPoints, 0.05, [1, 0.34, 0.05, 0.95], 6);
        },
      );
      hoofprints.push(hoofprint);
      const dust = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: dust,
        },
        (dustMesh) => {
          for (let i = 0; i < 7; i++) {
            const angle = i * 0.9;
            addSphereShape(
              dustMesh,
              Math.cos(angle) * 0.75,
              0.18 + 0.1 * (i % 3),
              Math.sin(angle) * 0.75,
              0.2 + 0.05 * (i % 3),
              linearColor('#b8ab98'),
              7,
              0.8,
            );
          }
        },
      );
      dustClouds.push(dust);
    }
    const defyBubble = createThoughtSign(stage, 'Ужо тебе!', 2);
    const thudBubble = createThoughtSign(stage, 'БУХ!', 1.5);
    const imaginedBubble = createThoughtSign(stage, 'Показалось…', 2.2);
    const lastThudBubble = createThoughtSign(stage, 'БУХ!', 1.7);
    stage.mesh(
      {
        z: -2.5,
      },
      (fenceMesh) => {
        for (let i = 0; i < 9; i++) {
          const x = -12.1 + i * 1.5;
          fenceMesh.box(x, 0.12, 0, 1.46, 3.5, 0.05, linearColor(i % 2 ? '#5f7d62' : '#58745b'));
          fenceMesh.box(x - 0.75, 0, -0.05, 0.09, 3.75, 0.09, linearColor('#3f5342'));
        }
        fenceMesh.box(0.65, 0, -0.05, 0.09, 3.75, 0.09, linearColor('#3f5342'));
        fenceMesh.box(-6.1, 3.6, 0, 13.5, 0.08, 0.12, linearColor('#3f5342'));
      },
    );
    for (let x = -12.4; x < 1; x += 1.1) {
      stage.solid(x, -2.5, 0.5);
    }
    addSignPanel(
      stage,
      {
        x: -0.65,
        y: 1.35,
        z: -2.46,
      },
      2.3,
      1.15,
      `\u041F\u0410\u041C\u042F\u0422\u041D\u0418\u041A \u041D\u0410 \u041C\u0415\u0421\u0422\u0415
\u0422\u0415\u041D\u042C \u0421\u041A\u041E\u0420\u041E \u0412\u0415\u0420\u041D\u0401\u0422\u0421\u042F`,
      {
        background: '#0f5c9c',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const shadow = stage.bone(HIDDEN_PLACE);
    stage.panel(
      {
        bone: shadow,
      },
      3.3,
      3.7,
      stage.paintTexture(560, 640, (painter) => {
        painter.fillStyle = painter.strokeStyle = '#0b1509';
        painter.lineCap = painter.lineJoin = 'round';
        const fillOval = (x: number, y: number, radiusX: number, radiusY: number, tilt = 0) => {
          painter.beginPath();
          painter.ellipse(x, y, radiusX, radiusY, tilt, 0, 7);
          painter.fill();
        };
        const strokeLine = (width: number, ...points: number[]) => {
          painter.lineWidth = width;
          painter.beginPath();
          painter.moveTo(points[0], points[1]);
          for (let i = 2; i < points.length; i += 2) {
            painter.lineTo(points[i], points[i + 1]);
          }
          painter.stroke();
        };
        fillOval(300, 390, 150, 72, 0.35);
        fillOval(205, 330, 80, 66, 0.5);
        strokeLine(74, 190, 310, 140, 220);
        strokeLine(46, 130, 205, 70, 238);
        strokeLine(16, 140, 190, 150, 150);
        strokeLine(34, 190, 370, 110, 390, 90, 450);
        strokeLine(30, 215, 395, 150, 440, 150, 500);
        strokeLine(48, 410, 430, 440, 510);
        strokeLine(28, 440, 510, 410, 560, 430, 620);
        strokeLine(44, 370, 440, 370, 520);
        strokeLine(26, 370, 520, 330, 565, 345, 622);
        strokeLine(30, 435, 400, 510, 430, 520, 540);
        fillOval(300, 220, 52, 80, -0.1);
        fillOval(292, 118, 34, 38);
        strokeLine(34, 280, 190, 180, 150, 110, 130);
        strokeLine(40, 310, 270, 270, 340, 255, 400);
        painter.beginPath();
        painter.moveTo(320, 160);
        painter.lineTo(450, 330);
        painter.lineTo(330, 340);
        painter.fill();
        strokeLine(12, 262, 92, 322, 88);
      }),
    );
    const hoofSpot = (i: number) => [1.2 - i * 1.35, -0.7 + 0.16 * i];
    const fleeRoute = [
      [2, -1],
      [-7.6, 0.75],
    ];
    const startleEnd = 4.6;
    const fleeSpeed = 3.6;
    const routeLength = pathLength(fleeRoute);
    const unusedPose = {
      leftArm: [-60, 20, 0],
      rightArm: [64, 20, 0],
      leftElbow: 60,
      rightElbow: 80,
      torso: [22, 0, 0],
    };
    return {
      tick(time: number) {
        time = loopTime(time, 20);
        const elapsed = Math.max(0, time);
        const walked = (elapsed - startleEnd) * fleeSpeed;
        if (elapsed < 3.6) {
          evgeny.at(2, -1, 150).pose(
            blendPoses(
              namedPoses.relax,
              {
                rightArm: [128 + 16 * Math.sin(elapsed * 11), 14, 0],
                rightElbow: 52,
                leftArm: [10, 16, 0],
                leftElbow: 40,
                torso: [10, 0, 0],
                head: [-22, 0, 0],
                leftLeg: [14, 4],
                rightLeg: [-12, 4],
              },
              smoothStepPose(elapsed, 0.5, 1),
            ),
          );
        } else if (elapsed < startleEnd) {
          evgeny.at(2, -1, lerp(150, -90, smoothStepPose(elapsed, 4.1, 4.6))).pose({
            ...namedPoses.hands,
            leftArm: [60, 60, 0],
            rightArm: [60, 60, 0],
            leftElbow: 60,
            rightElbow: 60,
            torso: [-10, 0, 0],
            head: [10, 0, 0],
            leftKnee: 20,
            rightKnee: 20,
            leftLeg: [14, 8],
            rightLeg: [10, 8],
          });
        } else if (walked < routeLength) {
          walkAlongPath(evgeny, fleeRoute, walked);
          evgeny.pose({
            ...makeWalkPose(walked / 2.1, 1.5),
            leftArm: [60 * Math.sin(walked * 3), 14, 0],
            rightArm: [-60 * Math.sin(walked * 3), 14, 0],
            leftElbow: 70,
            rightElbow: 70,
            torso: [20, Math.sin(walked * 3) * 10, 0],
            head: [0, walked % 3.2 > 1.6 ? 88 : 0, 0],
          });
        } else if (elapsed < 13.4) {
          const settle = smoothStepPose(elapsed, 8, 8.6);
          evgeny.at(-7.6, 0.75, lerp(-90, 60, settle)).pose({
            leftArm: [34, 10, 0],
            rightArm: [34, 10, 0],
            leftElbow: 20,
            rightElbow: 20,
            torso: [34 + 4 * Math.sin(elapsed * 7), 0, 0],
            head: [-26, lerp(0, 20 * Math.sin(elapsed * 2), settle), 0],
            leftKnee: 16,
            rightKnee: 16,
            leftLeg: [10, 6],
            rightLeg: [8, 6],
          });
        } else {
          const ran = (elapsed - 13.4) * 4.6;
          if (ran < 7) {
            evgeny.at(-7.6 - ran, 0.75 + ran * 0.25, -75).pose({
              ...makeWalkPose(ran / 2.1, 1.6),
              leftArm: [150, 20, 0],
              rightArm: [150, 20, 0],
              leftElbow: 20,
              rightElbow: 20,
              torso: [20, 0, 0],
            });
          } else if (elapsed < 18.5) {
            evgeny.at(0, -99);
          } else {
            evgeny.at(2, -1, 150).pose(namedPoses.relax);
          }
        }
        const hatTime = elapsed - 4.9;
        if (elapsed < 4.9 || elapsed > 19) {
          const head = evgeny.head();
          hat.set(
            evgeny.z < -50
              ? HIDDEN_PLACE
              : {
                  x: head.x,
                  y: head.y + 0.05,
                  z: head.z,
                  a: evgeny.a,
                },
          );
        } else {
          const t = clampUnit(hatTime / 0.9);
          hat.set({
            x: 1.2 + 0.7 * t,
            y: 1.75 + 1.3 * t - 3 * t * t,
            z: -0.9 + 0.6 * t,
            pitch: t * 360,
            roll: 12,
          });
        }
        let lastPrint = -9;
        for (let i = 0; i < hoofCount; i++) {
          const appearAt = i == hoofCount - 1 ? 13 : 3.7 + i * 0.52;
          const age = elapsed - appearAt;
          const [x, z] = i == hoofCount - 1 ? [-6.2, 0.7] : hoofSpot(i);
          const isVisible = age > 0 && elapsed < 18.8;
          if (isVisible) {
            lastPrint = i;
          }
          hoofprints[i].set(
            isVisible
              ? {
                  x,
                  z,
                  a: -90,
                  y: 0.01,
                  scale: 1.15 * (1 - smoothStepPose(elapsed, 17.8, 18.8)) || 0.0001,
                }
              : HIDDEN_PLACE,
          );
          dustClouds[i].set(
            age > 0 && age < 1.1
              ? {
                  x,
                  z,
                  y: age * 0.5,
                  scale: 0.25 + 0.6 * smoothStepPose(age, 0, 0.5) * (1 - smoothStepPose(age, 0.5, 1.1)),
                }
              : HIDDEN_PLACE,
          );
        }
        const shadowAppear = smoothStepPose(elapsed, 3.6, 4.8);
        const shadowX = elapsed < 13 ? -7.2 * smoothStepPose(elapsed, 4.6, 8.6) : -7.2 - 2.8 * smoothStepPose(elapsed, 13.4, 14.6);
        const gallop = (elapsed > 4.6 && elapsed < 8.6) || (elapsed > 13.4 && elapsed < 14.6) ? 1 : 0.15;
        const rear = rampUpDown(elapsed, 9.4, 10.4, 12.6, 13);
        const shadowSize = shadowAppear * (1 - smoothStepPose(elapsed, 14.4, 14.9));
        shadow.set(
          shadowSize < 0.02
            ? HIDDEN_PLACE
            : {
                x: -0.4 + shadowX - 0.5 * rear,
                y: 0.12 + gallop * 0.16 * Math.abs(Math.sin(elapsed * 9)),
                z: -2.42,
                roll: gallop * 7 * Math.sin(elapsed * 9) + 13 * rear,
                scale: [shadowSize, shadowSize * (0.94 + 0.05 * gallop * Math.sin(elapsed * 9)), 1],
              },
        );
        defyBubble.show(2, 2.05, -0.8, rampUpDown(elapsed, 0.8, 1.1, 3.2, 3.5));
        thudBubble.show(1.4, 1.5, -0.6, rampUpDown(elapsed, 3.7, 3.8, 4.7, 5));
        imaginedBubble.show(-4.7, 1.7, 1.2, rampUpDown(elapsed, 9.2, 9.5, 12.4, 12.7));
        lastThudBubble.show(-6.2, 1.3, 1.1, rampUpDown(elapsed, 13, 13.1, 14.2, 14.5));
      },
    };
  },
};

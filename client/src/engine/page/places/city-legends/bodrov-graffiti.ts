// @ts-nocheck
import { BELOW_GROUND, paintDots, paintShape, poseWithHands } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { fract } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** рисует на холсте граффити с портретом Бодрова */
function paintBodrovMural(painter: OffscreenCanvasRenderingContext2D, width: number, height: number) {
  painter.fillStyle = '#c9e0d8';
  painter.fillRect(0, 0, width, height);
  painter.translate(0, 56);
  height -= 56;
  const ink = '#18233c';
  const teal = '#3f7f86';
  const cream = '#f3e7cd';
  const orange = '#e4633a';
  const skinColor = '#e9b48c';
  painter.fillStyle = '#d9d2bd';
  painter.fillRect(0, 0, width, height);
  painter.fillStyle = '#c9e0d8';
  painter.fillRect(0, 0, width, height * 0.72);
  painter.fillStyle = teal;
  painter.fillRect(0, height * 0.72, width, height * 0.28);
  painter.fillStyle = orange;
  painter.beginPath();
  painter.arc(655, 170, 158, 0, 7);
  painter.fill();
  paintShape(painter, ink, [40, 270], [60, 250], [60, 210], [250, 70], [262, 82], [110, 232], [112, 300], [40, 300]);
  paintShape(painter, ink, [452, 300], [452, 240], [300, 96], [312, 84], [500, 212], [500, 300]);
  for (let i = 0; i < 6; i++) {
    painter.fillStyle = cream;
    painter.fillRect(20 + i * 78, 306 + (i % 3) * 16, 64, 5);
  }
  for (const [x, y, scale] of [
    [150, 60, 1],
    [330, 40, 0.8],
    [905, 70, 1.1],
    [950, 130, 0.8],
  ]) {
    painter.strokeStyle = ink;
    painter.lineWidth = 6 * scale;
    painter.beginPath();
    painter.moveTo(x - 26 * scale, y - 8 * scale);
    painter.quadraticCurveTo(x - 10 * scale, y - 14 * scale, x, y);
    painter.quadraticCurveTo(x + 10 * scale, y - 14 * scale, x + 26 * scale, y - 8 * scale);
    painter.stroke();
  }
  const traceShoulders = () => {
    painter.beginPath();
    painter.moveTo(410, height);
    painter.quadraticCurveTo(430, 292, 560, 264);
    painter.lineTo(600, 240);
    painter.lineTo(712, 240);
    painter.lineTo(752, 264);
    painter.quadraticCurveTo(880, 292, 900, height);
    painter.closePath();
  };
  painter.fillStyle = ink;
  traceShoulders();
  painter.fill();
  painter.save();
  traceShoulders();
  painter.clip();
  painter.fillStyle = '#2c4a63';
  painter.beginPath();
  painter.moveTo(400, height);
  painter.quadraticCurveTo(430, 280, 580, 254);
  painter.lineTo(620, height);
  painter.fill();
  paintShape(painter, cream, [598, 244], [714, 244], [690, 340], [676, height + 20], [636, height + 20], [622, 340]);
  paintShape(painter, orange, [560, 262], [600, 238], [634, 318], [606, 330]);
  paintShape(painter, orange, [752, 262], [712, 238], [678, 318], [706, 330]);
  painter.restore();
  paintShape(painter, skinColor, [614, 205], [698, 205], [704, 250], [656, 272], [608, 250]);
  paintShape(painter, teal, [660, 205], [698, 205], [704, 250], [670, 264]);
  paintShape(
    painter,
    skinColor,
    [590, 88],
    [588, 150],
    [592, 196, 628, 232],
    [656, 248, 686, 232],
    [722, 196, 726, 150],
    [724, 88],
    [656, 40, 590, 88],
  );
  painter.fillStyle = skinColor;
  painter.beginPath();
  painter.ellipse(584, 146, 11, 22, 0, 0, 7);
  painter.ellipse(730, 146, 11, 22, 0, 0, 7);
  painter.fill();
  paintShape(
    painter,
    teal,
    [726, 96],
    [728, 150],
    [722, 198, 686, 233],
    [670, 243, 652, 242],
    [690, 222, 694, 186],
    [700, 160, 690, 140],
    [706, 120, 700, 92],
  );
  paintShape(
    painter,
    ink,
    [584, 132],
    [574, 70, 612, 40],
    [660, 10, 712, 42],
    [744, 72, 730, 134],
    [724, 130],
    [722, 98, 700, 84],
    [660, 92, 620, 80],
    [596, 98, 592, 134],
  );
  paintShape(painter, ink, [606, 122], [626, 110, 648, 119], [648, 127], [626, 119, 606, 130]);
  paintShape(painter, ink, [668, 119], [690, 110, 710, 122], [710, 130], [690, 119, 668, 127]);
  for (const eyeX of [628, 688]) {
    paintShape(painter, cream, [eyeX - 17, 142], [eyeX, 130, eyeX + 17, 142], [eyeX, 152, eyeX - 17, 142]);
    painter.fillStyle = ink;
    painter.beginPath();
    painter.arc(eyeX + 1, 141, 7, 0, 7);
    painter.fill();
    painter.strokeStyle = ink;
    painter.lineWidth = 4;
    painter.beginPath();
    painter.moveTo(eyeX - 19, 143);
    painter.quadraticCurveTo(eyeX, 127, eyeX + 19, 142);
    painter.stroke();
  }
  paintShape(painter, teal, [660, 128], [668, 130], [672, 166], [680, 180], [668, 186], [660, 176]);
  paintShape(painter, ink, [642, 182], [656, 188, 674, 182], [668, 192], [656, 194, 648, 190]);
  paintShape(painter, ink, [630, 206], [644, 201, 656, 205], [670, 201, 686, 205], [670, 213, 656, 212], [642, 213, 630, 206]);
  painter.fillStyle = teal;
  painter.fillRect(642, 220, 30, 5);
  paintDots(painter, 500, 60, 60, orange, 50);
  paintDots(painter, 840, 220, 70, ink, 60);
  paintDots(painter, 60, 330, 60, cream, 50);
  for (const [x, dashLength] of [
    [470, 40],
    [596, 26],
    [812, 52],
    [880, 30],
  ]) {
    painter.fillStyle = x > 800 ? ink : cream;
    painter.fillRect(x, height - 60, 4, dashLength);
  }
}

/** сценка у граффити с Бодровым: прохожие фотографируются */
export const bodrovGraffitiScene: Scene = {
  id: 'bodrov',
  title: 'Граффити с Бодровым',
  words: 'бодров граффити площадь александра невского портрет',
  x: 4033.86,
  y: -1730.11,
  yaw: 67.2,
  dist: 7.5,
  near: 45,
  r: 30,
  clear: 5,
  note: 'На этой площади с 2014 года есть граффити с Бодровым. Его закрашивали, завешивали и возвращали. Здесь своя версия.',
  build(stage) {
    const muralTexture = stage.paintTexture(1000, 446, paintBodrovMural);
    stage.panel(
      {
        x: 0,
        y: 0.35,
        z: -4.58,
      },
      7.3,
      3.26,
      muralTexture,
    );
    stage.mesh(
      {
        x: 0,
        y: 0,
        z: -4.86,
      },
      (wallMesh) => wallMesh.box(0, 0.33, 0.1, 7.34, 3.3, 0.3, [0.5, 0.47, 0.4, 0]),
    );
    const boy = stage.man({
      x: -1.9,
      z: -3.7,
      top: '#d8d2c2',
      pants: '#2b3a55',
      hair: '#5a3a22',
    });
    const photographer = stage.man({
      x: -0.6,
      z: 0.4,
      a: 170,
      isFemale: 1,
      long: 1,
      phone: 1,
      hair: '#b5813f',
      top: '#c0392f',
      pants: '#22242c',
    });
    const passerby = stage.man({
      x: 2.9,
      z: -1.2,
      a: -150,
      top: '#4b5a3a',
      pants: '#23262e',
      hat: 'beanie',
      hatc: '#20242e',
      pose: 'pockets',
    });
    stage.mesh(
      {
        man: boy,
        hold: 'back',
      },
      (backpackMesh) => backpackMesh.box(0, -0.25, -0.06, 0.34, 0.46, 0.2, [0.05, 0.09, 0.16, 0]),
    );
    const flash = stage.bone(BELOW_GROUND);
    stage.mesh(
      {
        bone: flash,
      },
      (flashMesh) => flashMesh.box(0, -0.04, 0, 0.12, 0.08, 0.02, [1, 1, 0.95, 0.95]),
    );
    const poses = [
      namedPoses.crossed,
      {
        ...namedPoses.relax,
        rightArm: [150, 34, 0],
        rightElbow: 36,
        torso: [0, 0, -6],
      },
      {
        ...namedPoses.pockets,
        head: [-10, 30, 0],
      },
      {
        ...namedPoses.guard,
        torso: [4, 0, 0],
      },
    ];
    const unusedOne = 1;
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        const phase = elapsed / 3.2;
        const step = Math.floor(phase);
        const fraction2 = fract(phase);
        boy.at(-2.7, -3.6, -14).pose(blendPoses(poses[step % 4], poses[(step + 1) % 4], smoothStepPose(fraction2, 0.72, 0.95)));
        const crouch = smoothStepPose(elapsed % 12.8, 6.2, 6.9) * (1 - smoothStepPose(elapsed % 12.8, 11.8, 12.6));
        const shootPose = poseWithHands(
          {
            ...namedPoses.relax,
            torso: [-2, 0, 0],
          },
          handPoses.cameraGripRight,
          handPoses.cameraGripLeft,
        );
        photographer.at(-2 + 0.5 * Math.sin(elapsed * 0.24), 0.2, 188).pose(
          blendPoses(
            shootPose,
            poseWithHands(
              {
                ...namedPoses.squat,
                torso: [8, 0, 0],
                head: [-8, 0, 0],
              },
              handPoses.cameraGripRight,
              handPoses.cameraGripLeft,
            ),
            crouch,
          ),
        );
        const rightHand = photographer.hand('R');
        flash.set(
          time >= 0 && fraction2 > 0.5 && fraction2 < 0.54
            ? {
                x: rightHand.x + 0.1,
                y: rightHand.y + 0.05,
                z: rightHand.z - 0.08,
                scale: 1.6,
              }
            : BELOW_GROUND,
        );
        passerby.pose({
          ...namedPoses.pockets,
          head: [-6, 8 * Math.sin(elapsed * 0.5), 4 * Math.sin(elapsed * 0.31)],
        });
      },
    };
  },
};

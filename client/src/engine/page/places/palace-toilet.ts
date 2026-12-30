import { smoothStepPose } from '../people/pose-math.ts';
import { namedPoses } from '../people/pose-library.ts';
import { addSignPanel, createThoughtSign, isWinterScene, linearColor, pathLength, walkAlongPath } from './scene-kit.ts';
import { prepareScenes } from './scene-props.ts';
import type { PersonLook, PosedPerson } from '../people/figure.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { PersonSpec } from './scene-engine/stage.ts';

const toiletQueueSpots = [
  [-2.15, 0.1],
  [-3.1, 0.3],
  [-4.05, 0.15],
];

const toiletExitPath = [[-0.75, -1.25], [-0.75, 0.75], [-1.6, 1.6], [-4.9, 1.55], [-5, 0.3], toiletQueueSpots[2]];

const toiletEnterPath = [toiletQueueSpots[0], [-1, 0.7], [-0.75, 0.3], [-0.75, -1.25]];

const TOILET_TURN_SECONDS = 9;

const TOILET_WALK_SPEED = 1.35;

/** синяя кабинка биотуалета, дверь по желанию */
const drawToiletCabin = (painter: PropShape, cabinX: number, isDoorClosed?: Flag) => {
  const cabinBlue = linearColor('#2f6fb0');
  const roofWhite = linearColor('#e8ecef');
  const cabinZ = -1.25;
  painter.box(cabinX, 0, cabinZ, 1.2, 0.12, 1.2, linearColor('#3a4048'));
  for (const side of [1, -1]) {
    painter.box(cabinX + side * 0.57, 0.12, cabinZ, 0.05, 2.1, 1.16, cabinBlue);
  }
  painter.box(cabinX, 0.12, cabinZ - 0.56, 1.1, 2.1, 0.05, cabinBlue);
  painter.box(cabinX, 2.05, cabinZ + 0.56, 1.1, 0.18, 0.05, cabinBlue);
  painter.box(cabinX, 2.22, cabinZ, 1.24, 0.08, 1.24, roofWhite);
  painter.box(cabinX, 2.3, cabinZ, 0.95, 0.1, 0.95, roofWhite);
  painter.cylinder(
    cabinX + 0.42,
    2.3,
    cabinZ - 0.42,
    [
      [0.05, 0],
      [0.05, 0.45],
    ],
    linearColor('#3a4048'),
    8,
  );
  painter.box(cabinX, 0.12, cabinZ - 0.3, 0.8, 0.42, 0.45, linearColor('#24507f'));
  if (isDoorClosed) {
    painter.box(cabinX, 0.12, cabinZ + 0.56, 1.08, 1.92, 0.04, linearColor('#3a7cc0'));
  }
};

/** сценка очередь в туалет на Дворцовой */
export const palaceToiletScenes = prepareScenes([
  {
    id: 'tualet',
    title: 'Туалет на Дворцовой',
    words: 'туалет кабинка биотуалет уборная очередь дворцовая площадь wc',
    x: -154,
    y: 17,
    yaw: 140,
    see: 170,
    near: 45,
    r: 14,
    size: 9,
    clear: 6,
    cameraView: [-2.4, 6.2, -1.6, 0, -2],
    note: 'Их две на всю площадь, и одна не работает. Кто вышел, сразу встаёт в конец очереди',
    build(scene) {
      scene.mesh({}, (painter) => {
        drawToiletCabin(painter, -0.75);
        drawToiletCabin(painter, 0.75, 1);
        painter.box(1.18, 1.05, -0.655, 0.05, 0.16, 0.05, linearColor('#c9ced2', 0.1));
      });
      scene.solid(-0.75, -1.3, 0.8);
      scene.solid(0.75, -1.3, 0.8);
      const door = scene.bone({
        x: -1.29,
        z: -0.69,
      });
      scene.mesh(
        {
          bone: door,
        },
        (painter) => {
          painter.box(0.54, 0.14, 0, 1.06, 1.9, 0.04, linearColor('#3a7cc0'));
          painter.box(0.96, 1.05, 0.04, 0.05, 0.16, 0.05, linearColor('#c9ced2', 0.1));
        },
      );
      addSignPanel(
        scene,
        {
          x: -0.75,
          y: 2.52,
          z: -0.6,
        },
        1.15,
        0.4,
        'ТУАЛЕТ 60 ₽',
        {
          background: '#ffffff',
          textColor: '#17408c',
          edge: '#17408c',
        },
      );
      addSignPanel(
        scene,
        {
          x: 0.75,
          y: 1.5,
          z: -0.66,
        },
        0.8,
        0.4,
        `\u041D\u0415
\u0420\u0410\u0411\u041E\u0422\u0410\u0415\u0422`,
        {
          background: '#fff3c4',
          textColor: '#a3231a',
        },
      );
      const isCold = isWinterScene(scene);
      const dressForWeather = (look: PersonSpec): PersonSpec =>
        isCold
          ? {
              ...look,
              coat: 1,
              hat: 'beanie',
              glove: '#23262e',
            }
          : look;
      const queue = ([
        {
          isFemale: 1,
          height: 1.68,
          top: '#c4483a',
          pants: '#2b3346',
          long: 1,
          hair: '#5a3a22',
        },
        {
          height: 1.82,
          top: '#3d6b4f',
          pants: '#4a4238',
          beard: 1,
        },
        {
          isFemale: 1,
          height: 1.63,
          top: '#e0b33c',
          pants: '#26282e',
          hair: '#1d1a18',
          bag: 1,
        },
        {
          height: 1.76,
          top: '#6d7fa8',
          pants: '#2c2f36',
          hat: 'cap',
          hatc: '#8a2f2a',
        },
      ] as PersonSpec[]).map((look) => scene.man(dressForWeather(look)));
      const againSpeech = createThoughtSign(scene, 'Я ещё разок', 1.9);
      const longWaitSpeech = createThoughtSign(scene, 'Там долго ещё?', 2.1);
      const exitPathLength = pathLength(toiletExitPath);
      const enterPathLength = pathLength(toiletEnterPath);
      const poseWaiting = (person: PosedPerson, spot: number[], queuePlace: number, time: number) => {
        person.at(spot[0], spot[1], queuePlace ? 86 : 70);
        person.pose({
          ...namedPoses.relax,
          head: [queuePlace == 1 ? 26 : 4, queuePlace ? 0 : -14 + 14 * Math.sin(time * 0.9), 0],
          leftLeg: [4 + 4 * Math.sin(time * 3 + queuePlace), 4],
          dy: -0.008 * Math.abs(Math.sin(time * 3 + queuePlace)),
        });
      };
      return {
        loop: 1,
        tick(time: number) {
          const cycleTime = Math.max(0, time) % (TOILET_TURN_SECONDS * 4);
          const turn = Math.floor(cycleTime / TOILET_TURN_SECONDS);
          const turnTime = cycleTime - turn * TOILET_TURN_SECONDS;
          const doorOpen = smoothStepPose(turnTime, 0, 0.6) * (1 - smoothStepPose(turnTime, 5.1, 5.7));
          door.set({
            x: -1.29,
            z: -0.69,
            a: 100 * doorOpen,
          });
          againSpeech.show(0, 0, 0, 0);
          queue.forEach((person, personIndex) => {
            const role = (personIndex + 4 - turn) % 4;
            if (role == 0) {
              const walked = Math.max(0, turnTime - 0.55) * TOILET_WALK_SPEED;
              if (walked <= 0) {
                person.at(-0.75, -1.25, 0);
                person.pose(namedPoses.relax);
              } else if (walkAlongPath(person, toiletExitPath, walked)) {
                poseWaiting(person, toiletQueueSpots[2], 2, time);
              }
              if (turnTime > 3 && turnTime < 6.4) {
                againSpeech.show(
                  person.x,
                  person.heightScale ? person.heightScale + 0.45 : 2.2,
                  person.z,
                  smoothStepPose(turnTime, 3, 3.3) * (1 - smoothStepPose(turnTime, 6, 6.4)),
                );
              }
            } else if (role == 1) {
              const walked = Math.max(0, turnTime - 2.9) * TOILET_WALK_SPEED;
              if (walked <= 0) {
                poseWaiting(person, toiletQueueSpots[0], 0, time);
              } else if (walkAlongPath(person, toiletEnterPath, walked)) {
                person.at(-0.75, -1.25, 0);
                person.pose(namedPoses.relax);
              }
              if (turnTime < 2.9) {
                longWaitSpeech.show(
                  toiletQueueSpots[0][0],
                  2.2,
                  0.1,
                  smoothStepPose(turnTime, 0.2, 0.5) * (1 - smoothStepPose(turnTime, 2.3, 2.7)),
                );
              }
            } else {
              const fromSpot = toiletQueueSpots[role - 1];
              const toSpot = toiletQueueSpots[role - 2];
              const walked = Math.max(0, turnTime - 3.4 - (role - 2) * 0.35) * TOILET_WALK_SPEED;
              if (walked <= 0) {
                poseWaiting(person, fromSpot, role - 1, time);
              } else if (walkAlongPath(person, [fromSpot, toSpot], walked)) {
                poseWaiting(person, toSpot, role - 2, time);
              }
            }
          });
          if (turnTime >= 2.9) {
            longWaitSpeech.show(0, 0, 0, 0);
          }
        },
      };
    },
  },
]);

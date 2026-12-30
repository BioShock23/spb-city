import {
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  pathLength,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
  walkAlongPath,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { addChair } from '../scene-props.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

export const rubinScene: Scene = {
  id: 'rubin',
  title: 'Рубинштейна, вечер',
  words: ['рубинштейна', 'бар', 'пьяная улица', 'пить'],
  x: 1578,
  y: -1067,
  yaw: 105,
  cameraView: [0.4, 7.6, 0, -2, 3],
  clear: 8,
  note: 'Рубинштейна. Приходят на один бокал, уходят, когда свели мосты.',
  build(stage) {
    const wood = linearColor('#6b4423');
    addSignPanel(
      stage,
      {
        x: 2.2,
        y: 2.95,
        z: -2.65,
        glow: 0.9,
      },
      4.6,
      0.95,
      'ЕЩЁ ПО ОДНОЙ',
      {
        background: '#1a0a16',
        textColor: '#ff5aa5',
        edge: '#ff2d8a',
      },
    );
    stage.mesh({}, (tablesMesh) => {
      tablesMesh.box(2.2, 2.9, -2.72, 4.8, 1.05, 0.1, linearColor('#1a0a16'));
      for (const x of [1, 3.4]) {
        tablesMesh.cylinder(
          x,
          0,
          -1.6,
          [
            [0.2, 0],
            [0.05, 0.05],
            [0.04, 1.02],
            [0.36, 1.04],
            [0.36, 1.09],
          ],
          wood,
          12,
        );
      }
      for (const [x, color] of [
        [0.85, '#d9a531'],
        [1.15, '#b3202a'],
        [3.3, '#d9a531'],
        [3.55, '#e8e0c8'],
      ] as [number, string][]) {
        tablesMesh.cylinder(
          x,
          1.1,
          -1.55,
          [
            [0.05, 0],
            [0.055, 0.2],
          ],
          linearColor(color, 0.1),
          8,
        );
      }
    });
    const bluecoatDrinker = stage.man({
      x: 0.5,
      z: -1.5,
      a: 75,
      top: '#2a3a5a',
      pants: '#1b1c20',
      coat: 1,
      rightHandPose: 1,
    });
    const womanInRed = stage.man({
      x: 1.55,
      z: -1.7,
      a: -75,
      isFemale: 1,
      top: '#a8262c',
      skirt: 1,
      long: 1,
      hair: '#1c1310',
      rightHandPose: 1,
    });
    const beardedDrinker = stage.man({
      x: 2.75,
      z: -1.5,
      a: 80,
      top: '#e8e2d2',
      pants: '#33415c',
      beard: 1,
      rightHandPose: 1,
    });
    const redHairedWoman = stage.man({
      x: 4.05,
      z: -1.6,
      a: -80,
      isFemale: 1,
      top: '#3d6b52',
      pants: '#17181c',
      hair: '#b5562a',
      rightHandPose: 1,
    });
    const glasses = [bluecoatDrinker, womanInRed, beardedDrinker, redHairedWoman].map((drinker, i): [Bone, PosedPerson] => {
      const glass = stage.bone();
      stage.mesh(
        {
          bone: glass,
        },
        (glassMesh) => {
          glassMesh.cylinder(
            0,
            -0.08,
            0,
            [
              [0.045, 0],
              [0.055, 0.2],
            ],
            i % 2 ? linearColor('#b3202a', 0.1) : linearColor('#e0a430', 0.1),
            8,
          );
          if (i % 2 == 0) {
            addSphereShape(glassMesh, 0, 0.13, 0, 0.055, linearColor('#fff8ea'), 6, 0.6);
          }
        },
      );
      return [glass, drinker];
    });
    const lampX = -2.9;
    const lampZ = 0.6;
    const lampPost = stage.bone({
      x: lampX,
      z: lampZ,
    });
    stage.mesh(
      {
        bone: lampPost,
      },
      (postMesh) => {
        const iron = linearColor('#1f2a26');
        postMesh.cylinder(
          0,
          0,
          0,
          [
            [0.2, 0],
            [0.2, 0.25],
            [0.13, 0.4],
            [0.13, 0.95],
            [0.08, 1.05],
            [0.055, 3.4],
            [0.09, 3.5],
            [0.03, 3.7],
          ],
          iron,
        );
        postMesh.cylinder(
          0,
          4.18,
          0,
          [
            [0.2, 0],
            [0.1, 0.14],
            [0.02, 0.3],
          ],
          iron,
          6,
        );
      },
    );
    const lampLight = stage.bone({
      x: lampX,
      z: lampZ,
    });
    stage.mesh(
      {
        bone: lampLight,
      },
      (lightMesh) =>
        lightMesh.cylinder(
          0,
          3.75,
          0,
          [
            [0.09, 0],
            [0.17, 0.42],
            [0.17, 0.44],
          ],
          [1, 0.78, 0.42, 0.95],
          6,
        ),
    );
    stage.solid(lampX, lampZ, 0.25);
    const drunk = stage.man({
      x: -6,
      z: 1,
      a: 90,
      top: '#c9a24a',
      pants: '#3a3f4a',
      hair: '#5a3a20',
      height: 1.8,
      rightHandPose: 1,
    });
    const wineGlass = stage.bone();
    stage.mesh(
      {
        bone: wineGlass,
      },
      (wineMesh) => {
        wineMesh.cylinder(
          0,
          0,
          0,
          [
            [0.055, 0],
            [0.055, 0.01],
            [0.01, 0.02],
            [0.01, 0.12],
            [0.06, 0.17],
            [0.07, 0.27],
          ],
          [0.8, 0.9, 0.95, 0.1],
          10,
        );
        wineMesh.cylinder(
          0,
          0.17,
          0,
          [
            [0, 0],
            [0.058, 0.01],
            [0.064, 0.06],
            [0, 0.06],
          ],
          linearColor('#a01828', 0.1),
          10,
        );
      },
    );
    stage.mesh(
      {
        x: -0.95,
        z: -0.6,
        a: 15,
      },
      (chairMesh) => addChair(chairMesh),
    );
    const sleeper = stage.man({
      x: -0.95,
      z: -0.6,
      a: 15,
      pose: {
        ...namedPoses.sit,
      },
      top: '#5a5f8a',
      pants: '#22252b',
      rightHandPose: 1,
    });
    const beerGlass = stage.bone();
    stage.mesh(
      {
        bone: beerGlass,
      },
      (beerMesh) => {
        beerMesh.cylinder(
          0,
          0,
          0,
          [
            [0.055, 0],
            [0.055, 0.01],
            [0.01, 0.02],
            [0.01, 0.12],
            [0.06, 0.17],
            [0.07, 0.27],
          ],
          [0.8, 0.9, 0.95, 0.1],
          10,
        );
        beerMesh.cylinder(
          0,
          0.17,
          0,
          [
            [0, 0],
            [0.058, 0.01],
            [0.064, 0.06],
            [0, 0.06],
          ],
          linearColor('#e0a430', 0.1),
          10,
        );
      },
    );
    const restHandTarget = {
      ...makeHandPose('R', [-0.17, 1.2, 0.32], [0.1, 1, 0.1]),
      hip: 1,
    };
    const listeningBubble = createThoughtSign(stage, 'Ты меня слушаешь?', 2.7);
    const understandBubble = createThoughtSign(stage, 'Вот ты понимаешь!', 2.7);
    const snoreBubble = createThoughtSign(stage, 'Х-р-р…', 1.4);
    const drunkRoute = [
      [-6.4, 1.7],
      [-5.4, 0.9],
      [-4.5, 1.5],
      [lampX - 0.55, lampZ + 0.05],
    ];
    const routeLength = pathLength(drunkRoute);
    return {
      tick(time: number) {
        time = loopTime(time, 22);
        const elapsed = Math.max(0, time);
        const walked = Math.min(routeLength, elapsed * 1.05);
        const hasArrived = walked >= routeLength;
        const sway = Math.sin(elapsed * 2.3);
        const confiding = rampUpDown(elapsed, 9.5, 10.6, 19, 20);
        if (elapsed > 20.2) {
          const back = (elapsed - 20.2) * 1.6;
          walkAlongPath(
            drunk,
            [
              [lampX - 0.55, lampZ + 0.05],
              [-6.4, 1.7],
            ],
            back,
            poseWithHands(
              {
                leftArm: [14, 24, 0],
                leftElbow: 10,
              },
              handPoses.holdCup,
            ),
          );
        } else if (!hasArrived && walkAlongPath(drunk, drunkRoute, walked) === false) {
          const stride = makeWalkPose(
            walked / 1.3,
            0.8,
            poseWithHands(
              {
                leftArm: [20, 40, 0],
                leftElbow: 10,
              },
              handPoses.holdCup,
            ),
          );
          drunk.pose({
            ...stride,
            roll: sway * 13,
            torso: [8 + 6 * sway, 0, -sway * 10],
          });
        } else {
          drunk.at(lampX - 0.55 + 0.2 * confiding, lampZ + 0.05, 90).pose(
            blendPoses(
              poseWithHands(
                {
                  torso: [8, 0, 0],
                  head: [-22, 0, 0],
                  roll: sway * 4,
                },
                {
                  ...handPoses.holdCup,
                  handPoint: [-0.16, 1.22 + 0.05 * Math.sin(elapsed * 2), 0.33],
                },
                mirrorHandPose({
                  ...handPoses.showHand,
                  handPoint: [-0.26, 1.26 + 0.05 * Math.sin(elapsed * 2.6), 0.4],
                }),
              ),
              poseWithHands(
                {
                  torso: [8, 0, 0],
                  head: [10, 60, 14],
                  roll: 0,
                },
                {
                  ...handPoses.holdCup,
                  handPoint: [-0.24, 1.24, 0.3],
                },
                mirrorHandPose({
                  root: 1,
                  handPoint: [-0.03, 1.3, 0.5],
                  fingerDirection: [0.85, 0.1, -0.5],
                  palmNormal: [-0.35, 0, -1],
                  elbowDirection: [-1, -0.4, 0.1],
                }),
              ),
              confiding,
            ),
          );
        }
        setBoneToHand(wineGlass, drunk, 'R', {
          y: -0.1,
          scale: 1.35,
        });
        const unusedNod = elapsed > 12 && elapsed < 13.6;
        lampLight.set({
          x: lampX,
          z: lampZ,
          scale: elapsed > 8 && elapsed < 8.9 && Math.sin(elapsed * 30) > 0 ? 0.0001 : 1,
        });
        lampPost.set({
          x: lampX,
          z: lampZ,
          pitch: 0,
          roll: 0,
        });
        sleeper.pose({
          ...namedPoses.sit,
          torso: [14 + 2 * Math.sin(elapsed * 1.4), 0, 8],
          head: [44 + 3 * Math.sin(elapsed * 1.4), 0, 20],
          rightGrip: restHandTarget,
        });
        setBoneToHand(beerGlass, sleeper, 'R', {
          y: -0.1,
          scale: 1.35,
        });
        glasses.forEach(([glass, person], i) => {
          const sip = rampUpDown(elapsed % 7, 1.5 + i * 0.9, 2 + i * 0.9, 2.7 + i * 0.9, 3.2 + i * 0.9);
          const basePose = {
            ...namedPoses.relax,
            head: [lerp(4, -12, sip), Math.sin(elapsed * 0.8 + i * 2) * 12 * (1 - sip), 0],
          };
          person.pose(blendPoses(poseWithHands(basePose, handPoses.holdCup), poseWithHands(basePose, handPoses.sipCup), sip));
          setBoneToHand(glass, person, 'R', {
            y: -0.03,
            scale: 1.15,
          });
        });
        listeningBubble.show(lampX - 0.5, 2.15, lampZ + 0.2, rampUpDown(elapsed, 6, 6.3, 9, 9.3));
        understandBubble.show(lampX - 0.4, 2.15, lampZ + 0.2, rampUpDown(elapsed, 11, 11.3, 15, 15.4));
        snoreBubble.show(-1, 1.75, -0.4, 0.9 + 0.1 * Math.sin(elapsed * 1.4));
      },
    };
  },
};

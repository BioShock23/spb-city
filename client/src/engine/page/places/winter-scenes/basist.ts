// @ts-nocheck
import { addBystander, addWinterProp, dressForSeason, headingFromOffset } from './kit.ts';
import { addGuitar } from '../scene-props.ts';
import { addSignPanel, linearColor, mirrorHandPose, poseWithHands, setBoneOnActor, setBoneToHand } from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';

export const basistScene: Scene = {
  id: 'basist',
  hidden: 1,
  win: 2,
  loop: 1,
  x: 89,
  y: -85,
  yaw: 322,
  see: 220,
  near: 90,
  r: 15,
  size: 9,
  lastShadowCascade: 0,
  clear: 4,
  note: 'Контрабас живёт на пятом без лифта. Кидайте, сколько не жалко спины',
  build(scene) {
    const bassist = scene.man({
      lite: 1,
      ...dressForSeason(scene, {
        x: 0,
        z: 0,
        height: 1.8,
        top: '#2a2d3a',
        pants: '#1b1c22',
        hat: 'cap',
        hatc: '#8a2430',
        beard: 1,
        hair: '#5a3a22',
        rightHandPose: 1,
        leftHandPose: 1,
      }),
    });
    const doubleBass = addWinterProp(scene, (painter) => {
      addGuitar(painter, '#8a4a20');
    });
    const bow = addWinterProp(scene, (painter) => painter.box(0, 0, 0.3, 0.02, 0.03, 0.8, linearColor('#e8dcc0')));
    scene.mesh(
      {
        x: -2,
        z: 1.2,
        a: 14,
      },
      (painter) => {
        const caseDark = linearColor('#1d1f26');
        const caseLining = linearColor('#8a1c28');
        for (const [y, height, sizeScale, color] of [
          [0, 0.16, 1, caseDark],
          [0.161, 0.01, 0.9, caseLining],
        ] as [number, number, number, number[]][]) {
          painter.box(0, y, 0, 2.1 * sizeScale, height, 0.8 * sizeScale, color);
        }
        for (let i = 0; i < 9; i++) {
          painter.box(-0.7 + i * 0.17, 0.172, 0.12 * Math.sin(i * 5), 0.12, 0.012, 0.12, linearColor(i % 2 ? '#e8b62c' : '#6fa06a', 0.1));
        }
      },
    );
    addSignPanel(
      scene,
      {
        x: -2,
        y: 0.17,
        z: 0.72,
        a: 14,
      },
      1.7,
      0.9,
      `\u041D\u0410 \u041B\u0418\u0424\u0422
5-\u0439 \u044D\u0442\u0430\u0436`,
      {
        background: '#f4f2ea',
        textColor: '#17181a',
        edge: '#17181a',
      },
    );
    const dancingMan = addBystander(scene, {
      top: '#e9e7e0',
      pants: '#33415c',
      height: 1.82,
    });
    const dancingWoman = addBystander(scene, {
      top: '#d8433a',
      isFemale: 1,
      long: 1,
      hair: '#6a4020',
      skirt: 1,
      skirtc: '#d8433a',
    });
    let time = 0;
    const leaderPose = poseWithHands(
      'relax',
      {
        handPoint: [-0.175, 1.13, 0.4],
        fingerDirection: [0.12, -0.12, 1],
        palmNormal: [1, 0, 0.1],
        elbowDirection: [-0.8, -1, -0.2],
      },
      mirrorHandPose({
        handPoint: [-0.42, 1.36, 0.19],
        fingerDirection: [-0.1, 1, 0.15],
        palmNormal: [0.2, -0.1, 1],
        elbowDirection: [-0.6, -1, -0.2],
      }),
    );
    const followerPose = poseWithHands(
      'relax',
      {
        handPoint: [-0.46, 1.49, 0.205],
        fingerDirection: [-0.1, 1, 0.1],
        palmNormal: [0.2, -0.1, 1],
        elbowDirection: [-0.6, -1, -0.2],
      },
      mirrorHandPose({
        handPoint: [-0.17, 1.59, 0.43],
        fingerDirection: [0.12, 0.1, 1],
        palmNormal: [0, -1, 0.1],
        elbowDirection: [-0.9, -0.7, 0],
      }),
    );
    return {
      tick(sceneTime, dt) {
        time += Math.min(0.1, dt || 0);
        const bowSwing = Math.sin(time * 3.2);
        bassist.at(0, 0, -8 + 4 * Math.sin(time * 1.6)).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              torso: [6, 4 * bowSwing, 0],
              head: [14, 0, 8 * Math.sin(time * 1.6)],
            },
            makeHandPose('R', [-0.36 + 0.09 * bowSwing, 1.04, 0.43], [1, 0, 0.04], [0, -1, -0.3], [-1, -0.5, -0.2], {
              root: 1,
            }),
            makeHandPose('L', [0.155, 1.5 + 0.09 * Math.sin(time * 1.1), 0.245], [0, 1, -0.1], [-0.7, 0, 0.7], [1, -0.7, -0.2], {
              root: 1,
            }),
          ),
        );
        setBoneOnActor(doubleBass, bassist, {
          x: 0.14,
          y: 0.63,
          z: 0.32,
          roll: 90,
          pitch: -6,
          scale: 2.04,
        });
        setBoneToHand(bow, bassist, 'R', {
          pitch: -90,
        });
        const spinAngle = time * 0.7;
        const danceX = 3.6;
        const danceZ = 1.6;
        dancingMan
          .at(
            danceX + Math.cos(spinAngle) * 0.21,
            danceZ + Math.sin(spinAngle) * 0.21,
            headingFromOffset(-Math.cos(spinAngle), -Math.sin(spinAngle)),
          )
          .pose({
            ...leaderPose,
            leftLeg: [8 * Math.sin(time * 3.2), 4],
            rightLeg: [-8 * Math.sin(time * 3.2), 4],
          });
        dancingWoman
          .at(
            danceX - Math.cos(spinAngle) * 0.21,
            danceZ - Math.sin(spinAngle) * 0.21,
            headingFromOffset(Math.cos(spinAngle), Math.sin(spinAngle)),
          )
          .pose({
            ...followerPose,
            head: [0, 24, 14],
            leftLeg: [-8 * Math.sin(time * 3.2), 4],
            rightLeg: [8 * Math.sin(time * 3.2), 4],
          });
      },
    };
  },
};

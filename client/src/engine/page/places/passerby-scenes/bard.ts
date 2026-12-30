// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSphereShape,
  createThoughtSign,
  isWinterScene,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneOnTorso,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { addGuitar, createCat } from '../scene-props.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const bardScene: Scene = {
  id: 'bard',
  title: 'Бард у Карповки',
  words: ['бард', 'гитара', 'песня', 'карповка', 'концерт', 'врач', 'медицинский'],
  x: 326,
  y: 3221.4,
  yaw: 173,
  cameraView: [0.2, 6.6, 0, -1, 2],
  clear: 5.5,
  near: 42,
  r: 26,
  note: 'Карповка, рядом Первый медицинский. Отсюда выходят врачи, а иногда и барды.',
  build(scene) {
    const isCold = isWinterScene(scene);
    const granite = linearColor('#a3968c');
    const bard = scene.man({
      x: -0.5,
      z: -0.5,
      a: 8,
      top: '#22252b',
      wear: isCold ? 'puff' : 'knit',
      pants: '#33363c',
      shoes: '#1a1512',
      shoe: 'boot',
      bald: 1,
      must: 1,
      hair: '#6a6660',
      skin: '#d9a684',
      fat: 0.35,
      height: 1.8,
    });
    const guitarBone = scene.bone();
    scene.mesh(
      {
        bone: guitarBone,
      },
      (painter) => addGuitar(painter, '#c07a30'),
    );
    scene.mesh(
      {
        x: -0.5,
        z: -0.62,
        a: 8,
      },
      (painter) => {
        painter.box(0, 0, 0, 1.15, 0.43, 0.5, granite);
        painter.box(0, 0.43, 0, 1.2, 0.03, 0.54, linearColor('#b3a79d'));
      },
    );
    scene.solid(-0.5, -0.6, 0.5);
    scene.mesh(
      {
        x: 0.75,
        z: 0.35,
        a: -16,
      },
      (painter) => {
        painter.box(0, 0.01, 0, 1.15, 0.08, 0.42, linearColor('#22252b'));
        painter.box(0, 0.09, 0, 1.05, 0.01, 0.34, linearColor('#7a2230'));
        painter.box(0, 0.03, -0.4, 1.15, 0.08, 0.36, linearColor('#22252b'));
        for (let coin = 0; coin < 14; coin++) {
          painter.cylinder(
            -0.4 + ((coin * 37) % 80) / 100,
            0.1 + 0.004 * (coin % 3),
            -0.12 + ((coin * 53) % 100) / 400,
            [
              [0, 0],
              [0.03, 0],
              [0.03, 0.008],
              [0, 0.01],
            ],
            linearColor(coin % 3 ? '#e0b040' : '#c4c9cd', 0.1),
            7,
          );
        }
      },
    );
    scene.mesh(
      {
        x: -1.45,
        z: -0.2,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.055, 0.02],
            [0.055, 0.2],
            [0.035, 0.23],
            [0.035, 0.29],
            [0, 0.3],
          ],
          linearColor('#3f7a5a', 0.1),
          12,
        );
      },
    );
    const doctor = scene.man({
      x: 1.75,
      z: -0.5,
      a: -62,
      isFemale: 1,
      top: '#f0f0ec',
      coat: 1,
      pants: '#4a7a9a',
      shoes: '#ffffff',
      long: 1,
      hair: '#7a3a1e',
      height: 1.67,
    });
    const student = scene.man({
      x: -2.15,
      z: 0.1,
      a: 58,
      top: isCold ? '#33506a' : '#5a8a8a',
      wear: isCold ? 'puff' : 'zip',
      pants: '#2a2d33',
      beard: 1,
      hair: '#2a1c14',
      bag: 1,
      height: 1.82,
    });
    const granny = scene.man({
      x: 2.5,
      z: 0.45,
      a: -74,
      isFemale: 1,
      height: 1.56,
      top: '#8a5a7a',
      coat: 1,
      hat: 'platok',
      hatc: '#e8dcc0',
      pants: '#3a3a40',
      hair: '#c9c4bb',
    });
    const cat = createCat(
      scene,
      {
        x: -1.35,
        z: 0.75,
        a: 35,
        scale: 0.72,
      },
      '#8d8a86',
    );
    const noteBones: Bone[] = [];
    for (let i = 0; i < 5; i++) {
      const noteBone = scene.bone(HIDDEN_PLACE);
      scene.mesh(
        {
          bone: noteBone,
        },
        (painter) => {
          const noteColor = linearColor(['#f2be2c', '#de7356', '#2f5bb7'][i % 3], 2);
          addSphereShape(painter, 0, 0, 0, 0.07, noteColor, 8, 0.8);
          painter.box(0.063, 0, 0, 0.02, 0.3, 0.02, noteColor);
          painter.box(0.11, 0.24, 0, 0.11, 0.06, 0.02, noteColor);
        },
      );
      noteBones.push(noteBone);
    }
    const oneMoreSpeech = createThoughtSign(
      scene,
      `\u0415\u0449\u0451 \u043E\u0434\u043D\u0443 \u2014
\u0438 \u043D\u0430 \u0434\u0435\u0436\u0443\u0440\u0441\u0442\u0432\u043E`,
      2.5,
    );
    const thenTwoSpeech = createThoughtSign(scene, 'Тогда две', 1.7);
    const soulfulSpeech = createThoughtSign(scene, 'Душевно…', 1.8);
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 25;
        const timeWindow = (from: number, to: number) => rampUpDown(cycleTime, from, from + 0.3, to - 0.3, to);
        const isPlaying = 1 - timeWindow(9.4, 14.6);
        const strumPhase = cycleTime * 2 * Math.PI * 0.62;
        const strumWave = Math.sin(strumPhase);
        const chordShift = 0.04 * Math.round(Math.sin(cycleTime * 1.1) * 2);
        const neckDirection = [0.93, 0.36, 0];
        const fretOffset = 0.5 + chordShift;
        bard.pose({
          ...poseWithHands(
            {
              ...namedPoses.sit,
              torso: [6 + 1.5 * strumWave, 0, 1.5 * strumWave],
              head: [isPlaying > 0.5 ? -6 + 5 * Math.sin(strumPhase / 2) : 2, isPlaying > 0.5 ? 12 * Math.sin(strumPhase / 4) : -42, 0],
            },
            {
              handPoint: [-0.1, 1.17 + 0.05 * Math.sin(strumPhase * 2) * isPlaying, 0.325],
              fingerDirection: [0.85, -0.42, -0.12],
              palmNormal: [-0.1, 0.05, -1],
              elbowDirection: [-1, 0.1, -0.2],
            },
            makeHandPose(
              'L',
              [-0.09 + fretOffset * neckDirection[0], 1.135 + fretOffset * neckDirection[1], 0.25],
              neckDirection,
              [0, 0.25, -1],
              [0.6, -1, 0.1],
            ),
          ),
          rightLeg: [84, 9],
          leftLeg: [84, 7],
        });
        setBoneOnTorso(guitarBone, bard, {
          x: -0.09,
          y: 1.14,
          z: 0.23,
          roll: 21,
        });
        doctor.pose(
          timeWindow(9.4, 14.6) > 0.5
            ? poseWithHands(
                {
                  ...namedPoses.relax,
                  torso: [6, 0, 0],
                },
                handPoses.handOnHeart,
              )
            : {
                ...poseWithHands(
                  {
                    ...namedPoses.relax,
                    torso: [2, 0, 3 * strumWave],
                    head: [0, 0, 7 * strumWave],
                  },
                  handPoses.handOnBelly,
                  mirrorHandPose(handPoses.handOnBelly),
                ),
              },
        );
        student.pose({
          ...namedPoses.pockets,
          torso: [4, 0, 2 * Math.sin(strumPhase / 2)],
          head: [6 * Math.abs(strumWave), 0, 0],
        });
        {
          const touched = timeWindow(18, 23.4);
          granny.pose(
            touched > 0.4
              ? poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [4, 0, 6 * strumWave],
                  },
                  handPoses.handOnCheek,
                )
              : poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [0, 0, 5 * strumWave],
                  },
                  handPoses.handOnBelly,
                  mirrorHandPose(handPoses.handOnBelly),
                ),
          );
        }
        cat.set({}, 24 * Math.sin(cycleTime * 0.6), 26 * Math.sin(cycleTime * 1.6), 6);
        noteBones.forEach((note, noteIndex) => {
          const rise = (cycleTime * 0.36 + noteIndex / 5) % 1;
          note.set(
            isPlaying > 0.6 && time >= 0
              ? {
                  x: -0.35 + 0.55 * Math.sin(noteIndex * 2.4 + rise * 3),
                  y: 1.55 + rise * 1.25,
                  z: -0.1,
                  scale: 0.9 * rampUpDown(rise, 0, 0.15, 0.75, 1) + 0.001,
                  roll: 10 * Math.sin(cycleTime * 3 + noteIndex),
                }
              : HIDDEN_PLACE,
          );
        });
        oneMoreSpeech.show(1.7, 2, -0.3, timeWindow(9.4, 12.4));
        thenTwoSpeech.show(-0.5, 1.75, -0.3, timeWindow(12.5, 14.8));
        soulfulSpeech.show(2.4, 1.9, 0.5, timeWindow(19, 22.4));
      },
    };
  },
};

// @ts-nocheck
import { addGuitar, createHorse } from '../scene-props.ts';
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  ellipseRing,
  linearColor,
  poseWithHands,
  rampUpDown,
  setBoneOnActor,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const konScene: Scene = {
  id: 'kon',
  title: 'Конь в пальто на Невском',
  words: ['конь в пальто', 'музыкант', 'уличный музыкант', 'невский', 'танцы', 'гитарист'],
  x: 612.5,
  y: -400.5,
  yaw: 190,
  cameraView: [0.3, 6.8, 0.2, -2, 2],
  clear: 8,
  note: 'Невский, выходные. Танцуют все: дама, конь в пальто, двое полицейских притворяются, что нет.',
  build(stage) {
    const guitarist = stage.man({
      x: -2.2,
      z: -1.1,
      a: 14,
      top: '#2b2d33',
      coat: 1,
      pants: '#1b1c20',
      hair: '#5a3a1e',
      beard: 1,
      hat: 'beanie',
      hatc: '#6a3a2a',
    });
    const guitar = stage.bone();
    stage.mesh(
      {
        bone: guitar,
      },
      (guitarMesh) => addGuitar(guitarMesh, '#c8702a'),
    );
    stage.mesh(
      {
        x: -3.5,
        z: -1.1 - 0.1,
        a: 18,
      },
      (ampMesh) => {
        ampMesh.box(0, 0, 0, 0.8, 0.85, 0.42, linearColor('#1c1d20'));
        ampMesh.box(0, 0.05, 0.215, 0.7, 0.62, 0.01, linearColor('#3a3c42'));
        ampMesh.box(0, 0.72, 0.216, 0.7, 0.08, 0.01, linearColor('#c8a050'));
        for (let i = 0; i < 6; i++) {
          addSphereShape(ampMesh, -0.27 + i * 0.1, 0.76, 0.23, 0.02, linearColor('#e8e8e0'), 5);
        }
      },
    );
    stage.mesh(
      {
        x: -1.8,
        z: 0.5,
        a: 8,
      },
      (caseMesh) => {
        caseMesh.box(0, 0.01, 0, 1.3, 0.07, 0.48, linearColor('#8a1f2a'));
        caseMesh.box(0, 0.02, -0.42, 1.3, 0.07, 0.4, linearColor('#17181a'), 1, 0.9);
        for (let i = 0; i < 22; i++) {
          caseMesh.cylinder(
            -0.5 + ((i * 37) % 100) / 100,
            0.085 + 0.008 * (i % 3),
            -0.16 + ((i * 53) % 100) / 300,
            [
              [0, 0],
              [0.035, 0],
              [0.035, 0.01],
              [0, 0.01],
            ],
            linearColor(i % 3 ? '#e0b040' : '#c4c9cd', 0.1),
            7,
          );
        }
        for (let i = 0; i < 4; i++) {
          caseMesh.box(
            -0.4 + i * 0.26,
            0.09,
            0.05 - 0.1 * (i % 2),
            0.17,
            0.006,
            0.08,
            linearColor(['#7ab08a', '#b08a7a', '#8a9ac0', '#7ab08a'][i]),
          );
        }
      },
    );
    const horse = createHorse(
      stage,
      {
        x: 1.4,
        z: -1.1 - 0.2,
        a: -32,
        scale: 1.08,
      },
      '#7a4a2a',
      '#1c1512',
    );
    const coatColor = linearColor('#c09a62');
    const buttonColor = linearColor('#3a2414', 0.1);
    stage.mesh(
      {
        bone: horse.b,
      },
      (coatMesh) => {
        const coatRing = (z: number, halfWidth: number, bottomY: number, topY: number) => {
          const ring = [];
          for (let i = 0; i < 14; i++) {
            const angle = (i / 14) * 2 * Math.PI;
            const sine = Math.sin(angle);
            ring.push([
              Math.cos(angle) * halfWidth * (sine < 0 ? 1.16 : 1),
              sine > 0 ? 1.24 + sine * (topY - 1.24) : 1.24 + sine * (1.24 - bottomY),
              z,
            ]);
          }
          return ring;
        };
        coatMesh.loft(
          [
            coatRing(-0.9, 0.24, 0.82, 1.52),
            coatRing(-0.72, 0.33, 0.62, 1.62),
            coatRing(-0.2, 0.35, 0.6, 1.59),
            coatRing(0.4, 0.34, 0.6, 1.62),
            coatRing(0.68, 0.27, 0.72, 1.62),
            coatRing(0.8, 0.18, 0.95, 1.58),
          ],
          coatColor,
          1,
        );
        for (let i = 0; i < 4; i++) {
          for (const side of [-1, 1]) {
            addSphereShape(coatMesh, side * 0.352, 1.32, -0.55 + i * 0.28, 0.045, buttonColor, 6);
          }
        }
        for (const side of [-1, 1]) {
          coatMesh.box(side * 0.37, 0.9, -0.25, 0.03, 0.16, 0.32, linearColor('#a07c48'));
          coatMesh.box(side * 0.2, 1.5, 0.66, 0.18, 0.16, 0.26, linearColor('#a07c48'));
        }
      },
    );
    stage.mesh(
      {
        bone: horse.neckBone,
      },
      (headMesh) => {
        headMesh.loft([ellipseRing(0.02, 0, 0, 0.24, 0.24, 12), ellipseRing(0.2, 0, 0.06, 0.23, 0.23, 12)], linearColor('#c8281e'));
        headMesh.box(0.12, -0.35, 0.2, 0.14, 0.45, 0.05, linearColor('#c8281e'));
        headMesh.cylinder(
          0,
          0.76,
          0.33,
          [
            [0.24, 0],
            [0.24, 0.025],
            [0.15, 0.03],
            [0.14, 0.2],
            [0, 0.22],
          ],
          linearColor('#3a2a1e'),
          14,
        );
        headMesh.cylinder(
          0,
          0.79,
          0.33,
          [
            [0.153, 0],
            [0.15, 0.05],
          ],
          linearColor('#c8281e'),
          14,
        );
      },
    );
    stage.solid(1.4, -1.1 - 0.2, 0.9);
    stage.mesh(
      {
        x: 2.9,
        z: 0.5,
      },
      (standMesh) =>
        standMesh.cylinder(
          0,
          0,
          0,
          [
            [0.18, 0],
            [0.18, 0.04],
            [0.025, 0.05],
            [0.025, 1.2],
          ],
          linearColor('#5a5f63', 0.1),
          10,
        ),
    );
    addSignPanel(
      stage,
      {
        x: 2.9,
        y: 0.9,
        z: 0.54,
        two: 1,
      },
      1.7,
      0.75,
      `\u041A\u041E\u041D\u042C \u0412 \u041F\u0410\u041B\u042C\u0422\u041E
\u0424\u041E\u0422\u041E 300 \u20BD`,
      {
        background: '#f6c915',
        edge: '#17181a',
      },
    );
    const dancer = stage.man({
      x: -0.4,
      z: 0.6,
      a: 20,
      isFemale: 1,
      height: 1.6,
      top: '#e0206a',
      pants: '#c89a7a',
      shoes: '#e0206a',
      hair: '#e8e4da',
      skin: '#e0b498',
    });
    const skirt = stage.bone();
    stage.mesh(
      {
        bone: skirt,
      },
      (skirtMesh) => {
        skirtMesh.loft(
          [
            [-0.5, 0.62],
            [-0.3, 0.5],
            [0.02, 0.2],
            [0.08, 0.16],
          ].map(([y, radius]) => {
            const ring = [];
            for (let i = 0; i < 20; i++) {
              const angle = (i / 20) * 2 * Math.PI;
              const flare = radius * (1 + (radius > 0.4 ? 0.09 * Math.cos(angle * 5) : 0));
              ring.push([Math.cos(angle) * flare, y, Math.sin(angle) * flare]);
            }
            return ring;
          }),
          linearColor('#e0206a'),
        );
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.4;
          addSphereShape(
            skirtMesh,
            Math.cos(angle) * 0.47,
            -0.32 - 0.06 * (i % 2),
            Math.sin(angle) * 0.47,
            0.05,
            linearColor('#ffffff'),
            5,
          );
        }
      },
    );
    const viewers = ([
      ['#1f5fb5', 0, -4.6, 1.6, 140],
      ['#1d8a5a', 1, -3.3, 2.7, 160],
      ['#8a6a3a', 0, 4.7, 1.5, -115],
    ] as [string, number, number, number, number][]).map(([color, female, x, z, yaw], i) =>
      stage.man({
        x,
        z,
        a: yaw,
        isFemale: female,
        top: color,
        phone: 1,
        pants: '#23262e',
        hat: ['none', 'none', 'cap'][i],
        hatc: '#22252e',
        long: female,
        hair: ['#2a1a10', '#c8a050', '#3a2414'][i],
      }),
    );
    const policemen = [4.7, 5.5].map((x, i) =>
      stage.man({
        x,
        z: -1.5 + i * 0.15,
        a: -35,
        top: '#1c2030',
        pants: '#1c2030',
        hat: 'police',
        hatc: '#1d2740',
        belt: '#e8e8e8',
        height: 1.78 + 0.06 * i,
      }),
    );
    const musicNotes: Bone[] = [];
    for (let i = 0; i < 7; i++) {
      const musicNote = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: musicNote,
        },
        (noteMesh) => {
          const color = linearColor(['#ff2d8a', '#1f7fd5', '#f2a81e'][i % 3], 2);
          addSphereShape(noteMesh, 0, 0, 0, 0.09, color, 8, 0.8);
          noteMesh.box(0.08, 0, 0, 0.025, 0.38, 0.025, color);
          noteMesh.box(0.14, 0.3, 0, 0.14, 0.08, 0.025, color);
          if (i % 2) {
            addSphereShape(noteMesh, 0.26, -0.04, 0, 0.09, color, 8, 0.8);
            noteMesh.box(0.33, -0.04, 0, 0.025, 0.4, 0.025, color);
          }
        },
      );
      musicNotes.push(musicNote);
    }
    const neighBubble = createThoughtSign(stage, 'Иго-го!', 1.5);
    const dutyBubble = createThoughtSign(stage, 'Мы на службе', 2.1);
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        const loopTime = elapsed % 20;
        const beat = elapsed * 2 * Math.PI * 0.95;
        const horseDance = rampUpDown(loopTime, 10, 10.8, 14.2, 15);
        const swing = Math.sin(beat);
        {
          const fretShift = 0.04 * Math.round(Math.sin(beat / 4) * 2);
          const neckDirection = [0.93, 0.36, 0];
          const fretDistance = 0.5 + fretShift;
          guitarist.pose(
            poseWithHands(
              {
                torso: [4, 0, 2 * swing],
                head: [10 + 6 * swing, 14 + 8 * Math.sin(beat / 2), 0],
                leftLeg: [6, 5],
                rightLeg: [-4, 5],
                leftKnee: 4 + 6 * Math.max(0, swing),
                rightKnee: 4,
              },
              {
                root: 1,
                handPoint: [-0.1, 1.09 + 0.055 * Math.sin(beat * 2), 0.335],
                fingerDirection: [0.85, -0.42, -0.12],
                palmNormal: [-0.1, 0.05, -1],
                elbowDirection: [-1, 0.1, -0.2],
              },
              makeHandPose(
                'L',
                [-0.09 + fretDistance * neckDirection[0], 1.055 + fretDistance * neckDirection[1], 0.255],
                neckDirection,
                [0, 0.25, -1],
                [0.6, -1, 0.1],
                {
                  root: 1,
                },
              ),
            ),
          );
          setBoneOnActor(guitar, guitarist, {
            x: -0.09,
            y: 1.06,
            z: 0.235,
            roll: 21,
          });
        }
        const dancerX = -0.4 + 0.5 * Math.sin(elapsed * 0.7);
        const dancerZ = 0.7 + 0.25 * Math.cos(elapsed * 0.9);
        dancer.at(dancerX, dancerZ, 20 + 40 * Math.sin(elapsed * 0.9) + (loopTime > 5 && loopTime < 8 ? (loopTime - 5) * 240 : 0)).pose({
          leftArm: [110 + 30 * swing, 50, 0],
          rightArm: [110 - 30 * swing, 50, 0],
          leftElbow: 40 + 30 * swing,
          rightElbow: 40 - 30 * swing,
          torso: [0, 20 * swing, 10 * swing],
          roll: 3 * swing,
          leftLeg: [20 * Math.max(0, swing), 8],
          rightLeg: [20 * Math.max(0, -swing), 8],
          leftKnee: 50 * Math.max(0, swing),
          rightKnee: 50 * Math.max(0, -swing),
          head: [0, 0, 8 * swing],
        });
        skirt.set({
          x: dancerX,
          y: dancer.boneMatrices[0].elements[13] + 0.93,
          z: dancerZ,
          a: dancer.a + 10 * swing,
          roll: 5 * swing,
        });
        horse.set(
          {
            a: -32 + 10 * Math.sin(beat / 4),
          },
          8 + 9 * swing - 10 * horseDance,
          horseDance > 0.02 || time < 0 ? null : (elapsed * 0.95) / 2,
          44 * horseDance,
        );
        viewers.forEach((viewer, i) =>
          viewer.pose({
            ...poseWithHands(
              {
                ...namedPoses.relax,
                torso: [3, 0, 3 * Math.sin(beat + i)],
              },
              i == 1 ? handPoses.phoneReadGrip : handPoses.cameraGripRight,
              i == 1 ? null : handPoses.cameraGripLeft,
            ),
            leftKnee: 4 + 8 * Math.max(0, Math.sin(beat + i)),
          }),
        );
        const isPoliceLooking = loopTime > 15.5 && loopTime < 19;
        policemen.forEach((officer, i) => {
          const dancing = isPoliceLooking ? 0 : 1;
          officer.pose({
            ...namedPoses.belt,
            head: [isPoliceLooking ? 0 : 6 * swing, isPoliceLooking ? -50 * (i ? 1 : -1) : 0, 0],
            torso: [0, 0, dancing * 6 * Math.sin(beat + i * Math.PI)],
            leftKnee: dancing * 24 * Math.max(0, swing),
            leftLeg: [dancing * 16 * Math.max(0, swing), 7],
            rightLeg: [0, 7],
          });
        });
        musicNotes.forEach((musicNote, i) => {
          const t = (elapsed * 0.28 + i / 7) % 1;
          musicNote.set(
            time < 0
              ? HIDDEN_PLACE
              : {
                  x: -2.6 + t * (1.5 + (i % 3)) + 0.2 * Math.sin(t * 8 + i),
                  y: 1.6 + t * 2.3,
                  z: -1.1 + 0.5 + 0.3 * (i % 3),
                  scale: Math.max(0.0001, 1.5 * Math.sin(t * Math.PI)),
                  roll: 12 * Math.sin(t * 9),
                },
          );
        });
        neighBubble.show(1.1, 3.2, -1.1 + 0.4, rampUpDown(loopTime, 11, 11.2, 13.4, 13.8));
        dutyBubble.show(5.1, 2.15, -1.1, rampUpDown(loopTime, 15.8, 16.1, 18.6, 19));
      },
    };
  },
};

import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  attachToManBone,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.js';
import { handPoses } from '../scene-kit/hand-poses.js';
import { addCapWithHair } from '../scene-props.js';
import { blendPoses, namedPoses } from '../../people/pose-library.js';
import { smoothStepPose } from '../../people/pose-math.js';
import { clampUnit, lerp } from '../../../shared/math/scalar.js';

export const walrusScene = {
  id: 'walrus',
  t: 'Загорают стоя у Петропавловки',
  words: ['загорают', 'пляж', 'петропавловская крепость', 'моржи', 'солнце'],
  x: -60.5,
  y: 1057,
  yaw: 176.7,
  cam: [-0.7, 7.4, -0.7, -2, 3],
  clear: 9,
  note: 'Плюс три. Слева пуховики, справа голые торсы. Так в Петербурге начинается лето.',
  build(stage) {
    const skinTones = ['#e8b896', '#d99a78', '#efc7a8', '#c98a66', '#e6ae8c', '#dfa07c'];
    const shortsColors = ['#d8262c', '#1f5fb5', '#f2b81e', '#1d8a5a', '#e0467a', '#1c2030'];
    const sunbathers = [];
    const ushankas = [];
    for (let i = 0; i < 6; i++) {
      const man = stage.man({
        x: -1.4 + i * 1.25,
        z: -1.4 + (i % 2) * 0.12,
        top: skinTones[i],
        pants: skinTones[i],
        shoes: i % 2 ? '#1f6fb5' : '#c8302a',
        skin: skinTones[i],
        hair: ['#3a2a1e', '#c9c4bb', '#17120f', '#8a5a2a', '#c9c4bb', '#3a2a1e'][i],
        bald: i == 3,
        lite: i > 3 ? 1 : 0,
        beard: i % 3 == 1,
        fat: [0.1, 1.1, 0, 0.6, 0.2, 0.9][i],
        h: [1.8, 1.72, 1.88, 1.7, 1.78, 1.75][i],
      });
      const belly = 1 + 0.45 * [0.1, 1.1, 0, 0.6, 0.2, 0.9][i];
      stage.mesh(
        {
          man,
          hold: 'hip',
        },
        (shortsMesh) =>
          shortsMesh.loft(
            [
              ellipseRing(-0.2, 0, 0, 0.185 * Math.sqrt(belly) + 0.02, 0.14 * belly),
              ellipseRing(-0.06, 0, 0, 0.182 * belly, 0.138 * belly),
              ellipseRing(0.06, 0, 0.004, 0.172 * belly, 0.13 * belly),
            ],
            linearColor(shortsColors[i]),
          ),
      );
      const ushanka = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: ushanka,
        },
        (ushankaMesh) => addCapWithHair(ushankaMesh, ['#6b4a30', '#3a3a40', '#8a6a4a'][i % 3]),
      );
      sunbathers.push(man);
      ushankas.push(ushanka);
    }
    const black = linearColor('#121316');
    const addShorts = (man, belly, color) =>
      stage.mesh(
        {
          man,
          hold: 'hip',
        },
        (shortsMesh) =>
          shortsMesh.loft(
            [
              ellipseRing(-0.2, 0, 0, 0.185 * Math.sqrt(belly) + 0.02, 0.14 * belly),
              ellipseRing(-0.06, 0, 0, 0.184 * belly, 0.14 * belly),
              ellipseRing(0.06, 0, 0.004, 0.172 * belly, 0.131 * belly),
            ],
            color,
          ),
      );
    const addBather = (look, fat) => {
      const bather = stage.man({
        hair: '#d6d2ca',
        shoes: look.skin,
        top: look.skin,
        pants: look.skin,
        fat,
        solid: false,
        ...look,
      });
      addShorts(bather, 1 + 0.45 * fat, black);
      return bather;
    };
    const addGrandma = (look) => {
      const grandma = stage.man({
        f: 1,
        h: 1.6,
        fat: 0.8,
        hair: '#d8d4cc',
        style: 'bun',
        pants: look.skin,
        shoes: look.skin,
        sleeve: 0,
        wear: 'tee',
        solid: false,
        ...look,
      });
      addShorts(grandma, 1.3, linearColor(look.top));
      return grandma;
    };
    const standingUncle = addBather(
      {
        x: -2.35,
        z: -1.4,
        a: 4,
        skin: '#b9764e',
        must: 1,
        style: 'bald',
        h: 1.7,
      },
      1,
    );
    const lyingBather = addBather(
      {
        x: 2.05,
        z: 1.95,
        a: 84,
        skin: '#c98660',
        y: 0.04,
        h: 1.72,
        lite: 1,
        pose: {
          ...namedPoses.lie,
          aL: [6, 10, 0],
          aR: [6, 10, 0],
          lR: [38, 4],
          kR: 70,
        },
      },
      0.7,
    );
    const proneGrandma = addGrandma({
      x: -2.3,
      z: 1.5,
      a: 92,
      y: 0.04,
      lite: 1,
      top: '#22407a',
      skin: '#dba27e',
      hat: 'panama',
      hatc: '#f2ece0',
      pose: {
        ...namedPoses.prone,
        head: [-8, 60, 0],
      },
    });
    const chairGrandma = addGrandma({
      x: -3.5,
      z: 1.15,
      a: 38,
      top: '#7a2348',
      skin: '#d99a78',
      glasses: 2,
      h: 1.58,
    });
    stage.mesh({}, (matsMesh) => {
      const addMat = (x, z, width, color, stripeColor) => {
        matsMesh.box(x, 0.015, z, width, 0.025, 0.8, linearColor(color));
        for (const dx of [-0.42, 0.42]) {
          matsMesh.box(x + dx * width, 0.016, z, 0.12, 0.027, 0.81, linearColor(stripeColor));
        }
      };
      addMat(-1.45, 1.5, 2, '#f2ece0', '#2f8fd8');
      addMat(1.15, 1.95, 2, '#d8e4c8', '#1d8a5a');
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) {
          addTubePath(
            matsMesh,
            [
              [-3.5 + i * 0.2, 0, 1.1 + j * 0.2],
              [-3.5 - i * 0.2, 0.42, 1.1 + j * 0.2],
            ],
            0.014,
            linearColor('#8f969c', 0.1),
            5,
          );
        }
      }
      matsMesh.box(-3.5, 0.415, 1.1, 0.44, 0.025, 0.42, linearColor('#2f5bb7'));
    });
    const openBook = stage.bone();
    stage.mesh(
      {
        bone: openBook,
      },
      (bookMesh) => {
        for (const side of [-1, 1]) {
          bookMesh.loft(
            [
              [
                [side * 0.002, 0, -0.15],
                [side * 0.002, 0, 0.15],
                [side * 0.002, 0.008, 0.15],
                [side * 0.002, 0.008, -0.15],
              ],
              [
                [side * 0.17, -0.05, -0.15],
                [side * 0.17, -0.05, 0.15],
                [side * 0.17, -0.042, 0.15],
                [side * 0.17, -0.042, -0.15],
              ],
            ],
            linearColor('#e4e0d4'),
          );
        }
        for (let i = 0; i < 4; i++) {
          for (const side of [-1, 1]) {
            bookMesh.box(side * 0.085, -0.018, -0.1 + i * 0.06, 0.1, 0.006, 0.012, linearColor('#8a8780'), 1, 1);
          }
        }
      },
    );
    const sinceMayBubble = createThoughtSign(stage, 'С мая стоим', 1.9);
    const flipBubble = createThoughtSign(stage, 'Переворачиваемся!', 2.7);
    const jacketWearers = [
      ['#b3202a', 1.8, 0, -5],
      ['#2a6a8a', 1.68, 1, -4.1],
      ['#e0a81e', 1.15, 0, -3.3],
    ].map(([color, height, female, x], i) => {
      const person = stage.man({
        x,
        z: -0.9999999999999999,
        a: 35,
        f: female,
        h: height,
        top: color,
        fat: i == 2 ? 1 : 0.9,
        hat: 'beanie',
        hatc: ['#22252e', '#f0ece0', '#c8302a'][i],
        glove: '#22252e',
        pants: '#22252e',
        gR: i == 2 ? 3 : 1,
      });
      stage.mesh(
        {
          man: person,
          hold: 'back',
        },
        (jacketMesh) => {
          for (let i = 0; i < 5; i++) {
            jacketMesh.loft(
              [
                ellipseRing(-0.36 + i * 0.1, 0, 0.13, 0.235, 0.2, 12),
                ellipseRing(-0.31 + i * 0.1, 0, 0.13, 0.275, 0.235, 12),
                ellipseRing(-0.26 + i * 0.1, 0, 0.13, 0.235, 0.2, 12),
              ],
              linearColor(color),
            );
          }
          jacketMesh.loft(
            [ellipseRing(0.13, 0, 0.12, 0.16, 0.15), ellipseRing(0.2, 0, 0.12, 0.17, 0.16), ellipseRing(0.26, 0, 0.12, 0.13, 0.13)],
            linearColor(['#8a5a3a', '#f0ece0', '#8a5a3a'][i]),
          );
        },
      );
      return person;
    });
    const thermosCup = stage.bone();
    stage.mesh(
      {
        bone: thermosCup,
      },
      (cupMesh) => {
        cupMesh.cyl(
          0,
          -0.06,
          0,
          [
            [0.04, 0],
            [0.05, 0.13],
          ],
          linearColor('#d8dcdf', 0.1),
          8,
        );
      },
    );
    const cloud = stage.bone();
    stage.mesh(
      {
        bone: cloud,
      },
      (cloudMesh) => {
        for (const [x, y, z, radius] of [
          [-2.2, 0, 0, 0.8],
          [-1.1, 0.35, 0.1, 1.05],
          [0.2, 0.5, 0, 1.25],
          [1.5, 0.25, 0.1, 1],
          [2.5, -0.05, 0, 0.7],
          [-0.3, -0.2, 0.3, 0.95],
          [1, -0.25, 0.3, 0.85],
          [-1.6, -0.25, 0.2, 0.75],
        ]) {
          addSphereShape(cloudMesh, x, y, z, radius, linearColor('#6d7683'), 12, 0.72);
        }
      },
    );
    stage.mesh(
      {
        x: 3,
        z: 0.3,
      },
      (towelMesh) => {
        towelMesh.box(-1.6, 0.02, 0, 1.1, 0.03, 0.65, linearColor('#f2b81e'));
        for (let i = 0; i < 4; i++) {
          towelMesh.box(-2 + i * 0.27, 0.03, 0, 0.1, 0.03, 0.66, linearColor('#d8262c'));
        }
      },
    );
    const signPost = stage.bone({
      x: -6.6,
      z: -0.6,
    });
    stage.mesh(
      {
        bone: signPost,
      },
      (postMesh) =>
        postMesh.cyl(
          0,
          0,
          0,
          [
            [0.025, 0],
            [0.025, 1.3],
          ],
          linearColor('#8a6a42'),
          6,
        ),
    );
    addSignPanel(
      stage,
      {
        x: -6.6,
        y: 1.05,
        z: -0.56,
      },
      1.5,
      0.75,
      `\u0412\u041E\u0414\u0410 +3
\u0412\u041E\u0417\u0414\u0423\u0425 +3`,
      {
        bg: '#ffffff',
        fg: '#0f4f8f',
        edge: '#0f4f8f',
      },
    );
    const summerBubble = createThoughtSign(stage, 'Лето!', 1.4);
    const promisedSunBubble = createThoughtSign(stage, 'Обещали солнце…', 2.6);
    const basking = {
      tor: [-6, 0, 0],
      head: [-22, 0, 0],
      lL: [0, 8],
      lR: [0, 8],
    };
    const poses = [
      {
        ...basking,
        aL: [-8, 38, 0],
        aR: [-8, 38, 0],
        eL: 4,
        eR: 4,
      },
      poseWithHands(basking, handPoses.HIP, mirrorHandPose(handPoses.HIP)),
      poseWithHands(basking, handPoses.NAPE, mirrorHandPose(handPoses.NAPE)),
    ];
    const shiverPose = poseWithHands(
      {
        tor: [14, 0, 0],
        head: [14, 0, 0],
        lL: [0, 3],
        lR: [0, 3],
        kL: 8,
        kR: 8,
      },
      handPoses.SHLD,
      mirrorHandPose({
        ...handPoses.SHLD,
        g: [0.15, 1.25, 0.15],
      }),
    );
    return {
      tick(time) {
        time = loopTime(time, 20);
        const elapsed = Math.max(0, time);
        const cloudX = elapsed < 7 ? lerp(-15, 1.6, smoothStepPose(elapsed, 2, 7)) : lerp(1.6, 17, smoothStepPose(elapsed, 11.5, 16.5));
        const isClouded = elapsed > 1.6 && elapsed < 16.8;
        cloud.set(
          isClouded
            ? {
                x: cloudX,
                y: 4.7 + 0.1 * Math.sin(elapsed),
                z: -1.1,
                s: 1.15,
              }
            : HIDDEN_PLACE,
        );
        sunbathers.forEach((bather, i) => {
          const unusedX = -1.4 + i * 1.25;
          const cold = rampUpDown(elapsed, 6.2 + i * 0.02, 6.8 + i * 0.02, 12.6 + i * 0.02, 13.4 + i * 0.02);
          const putOn = rampUpDown(elapsed, 6, 6.35, 6.5, 6.9) + rampUpDown(elapsed, 12.5, 12.8, 12.9, 13.3);
          const shiver = cold > 0.9 ? Math.sin(elapsed * 38 + i) * 2.5 : 0;
          let pose = blendPoses(poses[i % 3], shiverPose, cold);
          pose = blendPoses(
            pose,
            {
              ...namedPoses.reach,
              head: [0, 0, 0],
              eL: 80,
              eR: 80,
              aL: [150, 10, 0],
              aR: [150, 10, 0],
            },
            clampUnit(putOn),
          );
          pose.tor = [pose.tor[0], shiver, shiver];
          bather.pose(pose);
          attachToManBone(ushankas[i], bather, 2, cold > 0.35);
          if (cold > 0.35) {
            const headMatrix = bather.m[2].clone();
            ushankas[i].set(headMatrix);
          }
        });
        jacketWearers.forEach((person, i) =>
          person.pose(
            i == 0
              ? blendPoses(
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [0, -20, 0],
                    },
                    {
                      ...handPoses.CUP,
                      g: [-0.16, 1.17, 0.38],
                    },
                  ),
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [-8, 0, 0],
                    },
                    {
                      ...handPoses.SIP,
                      g: [-0.03, 1.495, 0.245],
                    },
                  ),
                  rampUpDown(elapsed % 6, 2, 2.6, 3.6, 4.2),
                )
              : i == 1
                ? {
                    ...namedPoses.pockets,
                    head: [0, -30 + 20 * Math.sin(elapsed * 0.8), 0],
                  }
                : {
                    ...namedPoses.relax,
                    aL: [4, 24, 0],
                    aR: [elapsed > 9 ? 90 : 4, 24, 0],
                    head: [-6, -20, 0],
                  },
          ),
        );
        setBoneToHand(thermosCup, jacketWearers[0], 'R', {
          y: -0.02,
          s: 1.2,
        });
        {
          const breathe = Math.sin(elapsed * 1.3);
          standingUncle.pose(
            poseWithHands(
              {
                ...basking,
                tor: [-7 + breathe, 0, 0],
              },
              handPoses.HIP,
              mirrorHandPose(handPoses.HIP),
            ),
          );
          lyingBather.pose({
            ...namedPoses.lie,
            aL: [6, 12, 0],
            aR: [6, 12, 0],
            lR: [38, 4],
            kR: 70 + 4 * breathe,
            head: [4, 0, 0],
          });
          proneGrandma.pose({
            ...namedPoses.prone,
            head: [-8, 60, 0],
            kL: 20 + 16 * Math.max(0, Math.sin(elapsed * 1.1)),
            kR: 20 + 16 * Math.max(0, -Math.sin(elapsed * 1.1)),
          });
          chairGrandma.pose(
            poseWithHands(
              {
                ...namedPoses.sit,
                head: [-20, -10 + 14 * Math.sin(elapsed * 0.5), 0],
              },
              elapsed > 14.4 && elapsed < 18.2 ? handPoses.SHOW : null,
            ),
          );
          const head = lyingBather.head();
          openBook.set({
            x: head.x,
            y: head.y + 0.13,
            z: head.z,
            a: 4 + 2 * breathe,
          });
        }
        sinceMayBubble.show(-2.35, 2, -1.2, rampUpDown(elapsed, 4, 4.3, 6.2, 6.5));
        flipBubble.show(-3.4, 1.6, 1.1, rampUpDown(elapsed, 14.4, 14.7, 17.4, 17.7));
        summerBubble.show(1.4, 2.1, -1, rampUpDown(elapsed, 0.5, 0.8, 3.4, 3.7) + rampUpDown(elapsed, 14.2, 14.5, 18.5, 19));
        promisedSunBubble.show(2.4, 2.1, -1, rampUpDown(elapsed, 8, 8.3, 11.4, 11.8));
      },
    };
  },
};

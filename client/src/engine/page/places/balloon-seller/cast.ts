import { buildOfficer } from '../police-scenes/kit.ts';
import { createThoughtSign } from '../scene-kit.ts';
import { randomLook, skinTones } from '../dumskaya.ts';
import { balloonColors, createBalloon, createBalloonBunch, drawHeliumTank, heliumLabelTexture } from './balloon-models.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** баллоны, продавцы, покупатели, прохожие девушки, шары и полиция сценки */
export const createBalloonCast = (scene: Stage, hasPoliceRaid: number) => {
  const labelTexture = heliumLabelTexture(scene);
  const tanks = [
    [-1.15, -0.55],
    [1.5, -0.75],
  ].map(([x, z], tankIndex) => {
    const tankBone = scene.bone({
      x,
      z,
    });
    drawHeliumTank(scene, {
      bone: tankBone,
    });
    scene.panel(
      {
        bone: tankBone,
        y: 0.735,
        z: 0.124,
      },
      0.2,
      0.07,
      labelTexture,
    );
    return {
      b: tankBone,
      x,
      z,
    };
  });
  scene.solid(-1.15, -0.55, 0.25);
  scene.solid(1.5, -0.75, 0.25);
  const sellers = [
    scene.man({
      top: '#e8502a',
      pants: '#22252c',
      hat: 'hood',
      hatc: '#e8502a',
      x: -0.75,
      z: -0.4,
      rightHandPose: 1,
      skin: skinTones[1],
    }),
    scene.man({
      ...randomLook(3, 0),
      x: 1.05,
      z: -0.55,
      rightHandPose: 1,
    }),
  ];
  const buyers = [
    [-1.9, 0.75, 125],
    [0.2, -0.95, 0],
    [2.35, 0.25, -105],
  ].map(([x, z, heading], buyerIndex) => ({
    x,
    z,
    a: heading,
    man: scene.man({
      ...randomLook([1, 4, 5][buyerIndex], 0),
      x,
      z,
      a: heading,
      rightHandPose: 1,
    }),
    b: createBalloon(scene, balloonColors[buyerIndex + 1]),
  }));
  const passingGirls: PassingGirl[] = [
    scene.man({
      ...randomLook(0, 1),
      solid: false,
    }),
    scene.man({
      ...randomLook(2, 1),
      solid: false,
    }),
  ];
  const sellerBalloons = sellers.map((seller, sellerIndex) => createBalloon(scene, balloonColors[(sellerIndex * 4) % 5]));
  const looseBalloons = [0, 1, 2, 3].map((colorIndex) => createBalloon(scene, balloonColors[colorIndex]));
  const bunchBone = createBalloonBunch(scene);
  const police = hasPoliceRaid
    ? [
        buildOfficer(
          scene,
          {
            x: 9,
            z: 3,
            solid: false,
          },
          0,
        ),
        buildOfficer(
          scene,
          {
            x: 10,
            z: 3.6,
            solid: false,
          },
          2,
        ),
      ]
    : [];
  return { tanks, sellers, buyers, passingGirls, sellerBalloons, looseBalloons, bunchBone, police };
};

export type BalloonCast = ReturnType<typeof createBalloonCast>;

/** девушка помнит, когда остановилась у продавца */
interface PassingGirl extends PosedPerson {
  stopTime?: number;
}

/** облачка с репликами, ширина по самой длинной строке */
export const createSpeeches = (scene: Stage, phrases: string[]) =>
  phrases.map((phrase: string) =>
    createThoughtSign(
      scene,
      phrase,
      Math.min(
        2.6,
        0.75 +
          0.15 *
            Math.max(
              ...phrase
                .split(
                  `
`,
                )
                .map((line) => line.length),
            ),
      ),
    ),
  );

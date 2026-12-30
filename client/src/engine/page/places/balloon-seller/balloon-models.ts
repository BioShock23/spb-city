import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor } from '../scene-kit.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { MeshSpec } from '../scene-engine/stage.ts';

export const balloonColors = ['#ff4f7a', '#ffd23a', '#4fc0ff', '#7ae06a', '#c58cff'];

/** баллон гелия с вентилем */
export const drawHeliumTank = (scene: Stage, placement: MeshSpec, unusedScale = 1) =>
  scene.mesh(placement, (painter: PropShape) => {
    const tankBrown = linearColor('#7a4a2c', 0.1);
    painter.cylinder(
      0,
      0,
      0,
      [
        [0.115, 0],
        [0.12, 0.04],
        [0.12, 1.02],
        [0.1, 1.12],
        [0.045, 1.18],
        [0.045, 1.22],
      ],
      tankBrown,
      18,
    );
    painter.cylinder(
      0,
      0.72,
      0,
      [
        [0.1215, 0],
        [0.1215, 0.1],
      ],
      linearColor('#f0ece0'),
      18,
    );
    painter.cylinder(
      0,
      1.22,
      0,
      [
        [0.03, 0],
        [0.03, 0.09],
      ],
      linearColor('#c8a040', 0.1),
      8,
    );
    painter.cylinder(
      0,
      1.31,
      0,
      [
        [0.055, 0],
        [0.055, 0.02],
      ],
      linearColor('#2f5bb7'),
      10,
    );
    addTubePath(
      painter,
      [
        [0.03, 1.27, 0],
        [0.1, 1.27, 0.03],
        [0.13, 1.29, 0.08],
      ],
      0.012,
      linearColor('#c8a040', 0.1),
      6,
    );
  });

export const heliumLabelTexture = (scene: Stage) =>
  scene.paintTexture(150, 46, (ctx, width: number, height: number) => {
    ctx.fillStyle = '#f0ece0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#7a4a2c';
    ctx.font = '800 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ГЕЛИЙ', width / 2, height / 2 + 2);
  });

/** надутый шарик на своей кости */
export const createBalloon = (scene: Stage, color: string) => {
  const balloonBone = scene.bone(HIDDEN_PLACE);
  scene.mesh(
    {
      bone: balloonBone,
    },
    (painter: PropShape) => {
      const rubber = linearColor(color, 0.1);
      addSphereShape(painter, 0, 0.2, 0, 0.17, rubber, 14, 1.18);
      painter.cylinder(
        0,
        -0.03,
        0,
        [
          [0.022, 0],
          [0.008, 0.035],
        ],
        rubber,
        7,
      );
    },
  );
  return balloonBone;
};

/** связка готовых шаров, привязанная к правому баллону */
export const createBalloonBunch = (scene: Stage) => {
  const bunchBone = scene.bone();
  scene.mesh(
    {
      bone: bunchBone,
    },
    (painter: PropShape) => {
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.1;
        const radius = 0.16 + 0.07 * (i % 3);
        const x = 1.5 + Math.cos(angle) * radius * 1.6;
        const y = 2.1 + 0.16 * (i % 3);
        const z = -0.75 + Math.sin(angle) * radius * 1.4;
        addSphereShape(painter, x, y + 0.2, z, 0.155, linearColor(balloonColors[i % 5], 0.1), 12, 1.18);
        addTubePath(
          painter,
          [
            [x, y, z],
            [1.5, 1.28, -0.75],
          ],
          0.004,
          linearColor('#d8d4c8'),
          4,
        );
      }
    },
  );
  return bunchBone;
};

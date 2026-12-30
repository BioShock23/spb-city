import { HIDDEN_PLACE, addTubePath, linearColor } from '../scene-kit.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const seededNoise = (seed: number) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const getPhase = (time: number, start: number, end: number) => clampUnit((time - start) / (end - start));

/** зонт на кости: целый или вывернутый ветром */
export const createUmbrella = (stage: Stage, color: string, isBroken?: Flag) => {
  const bone = stage.bone(HIDDEN_PLACE);
  stage.mesh(
    {
      bone,
    },
    (umbrella) => {
      const getRim = (radius: number, y: number, sag: number) => {
        const ring = [];
        for (let i = 0; i < 16; i++) {
          const angle = (i / 8) * Math.PI;
          const scallop = i % 2 ? 0.93 : 1;
          ring.push([Math.cos(angle) * radius * scallop, y - (i % 2 ? sag : 0), Math.sin(angle) * radius * scallop]);
        }
        return ring;
      };
      const canopyColor = linearColor(color);
      if (isBroken) {
        umbrella.loft(
          [getRim(0.03, 0, 0), getRim(0.3, 0.1, 0), getRim(0.5, 0.34, 0.02), getRim(0.6, 0.62, 0.05)].map((ring) =>
            ring.map(([x, y, z]) => [x, y + 0.72, z]),
          ),
          canopyColor,
          1,
        );
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * 2 * Math.PI;
          addTubePath(
            umbrella,
            [
              [0, 0.72, 0],
              [Math.cos(angle) * 0.52, 1.08, Math.sin(angle) * 0.52],
              [Math.cos(angle + 0.2) * 0.7, 1.42 - 0.3 * (i % 3), Math.sin(angle + 0.2) * 0.7],
            ],
            0.011,
            linearColor('#8d9094', 0.1),
            4,
          );
        }
      } else {
        umbrella.loft([getRim(0.74, 0.72, -0.05), getRim(0.6, 0.88, -0.02), getRim(0.32, 1, 0), getRim(0.02, 1.04, 0)], canopyColor, 1);
        umbrella.loft([getRim(0.735, 0.715, -0.05), getRim(0.3, 0.97, 0), getRim(0.02, 1, 0)], linearColor('#17181a'), 1);
      }
      umbrella.cylinder(
        0,
        -0.05,
        0,
        [
          [0.013, 0],
          [0.013, 1.1],
        ],
        linearColor('#6a6f76', 0.1),
        6,
      );
      addTubePath(
        umbrella,
        [
          [0, -0.05, 0],
          [0, -0.14, 0.02],
          [0, -0.15, 0.08],
          [0, -0.09, 0.1],
        ],
        0.018,
        linearColor('#3a2416'),
        6,
      );
    },
  );
  return bone;
};

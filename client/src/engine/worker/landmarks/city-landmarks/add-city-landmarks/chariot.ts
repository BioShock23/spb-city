import { monumentBronze } from './colors.ts';
import type { MeshBuilder, Color } from '../../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';
import type { StatueOptions } from '../../../../shared/landmarks/statues/kit.ts';

export interface ChariotStyle {
  bronzeColor?: Color;
  /** кони веером: крайние позади */
  isFanned?: Flag;
  driverOptions?: StatueOptions;
}

export type AddChariot = ReturnType<typeof createChariotBuilder>;

/** готовит функцию, которая ставит колесницу с упряжкой и возницей */
export function createChariotBuilder(mesh: MeshBuilder) {
  return (x: number, y: number, turn: number, frontX: number, baseY: number, horseCount: number, scale: number, style: ChariotStyle = {}) => {
    mesh.at(x, y, turn);
    for (let i = 0; i < horseCount; i++) {
      mesh.horse(
        frontX + (style.isFanned ? -Math.abs(i - (horseCount - 1) / 2) * 0.25 * scale : 0),
        baseY,
        (i - (horseCount - 1) / 2) * 0.95 * scale,
        scale,
        0.08,
        23,
        style.bronzeColor || monumentBronze,
        {
          step: 1,
        },
      );
    }
    mesh
      .box(frontX - 2.6 * scale, baseY + 0.35 * scale, 0, 1.5 * scale, 0.75 * scale, 1.5 * scale, 23, style.bronzeColor || monumentBronze)
      .box(frontX - 1.95 * scale, baseY + 0.35 * scale, 0, 0.2 * scale, 1.2 * scale, 1.5 * scale, 23, style.bronzeColor || monumentBronze);
    for (const side of [1, -1]) {
      mesh
        .bar(
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.72 * scale,
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.9 * scale,
          0.52 * scale,
          23,
          style.bronzeColor || monumentBronze,
        )
        .bar(
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.9 * scale,
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.94 * scale,
          0.52 * scale,
          23,
          style.bronzeColor || monumentBronze,
          0.01,
        );
    }
    mesh.hero(frontX - 2.5 * scale, baseY + 1.05 * scale, 0, 1.35 * scale, 0, 23, style.bronzeColor || monumentBronze, {
      robe: 1,
      arm: 'up',
      ...style.driverOptions,
    });
  };
}

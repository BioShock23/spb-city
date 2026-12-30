import type { Road } from '../../src/engine/shared/city/decode/roads-and-water.ts';

export interface RoadLook {
  width?: number;
  kind?: number;
}

export const road = (points: number[][], { width = 10, kind = 1 }: RoadLook = {}): Road => (({ points: points.flat(), w: width, roadClass: kind }) as unknown as Road);

/** Сетка улиц с перекрёстками через step метров: линии вдоль обеих осей от -size до size. */
export const createGrid = ({ step = 80, size = 400, ...look }: { step?: number; size?: number } & RoadLook = {}) => {
  const marks = Array.from({ length: (size * 2) / step + 1 }, (_, i) => i * step - size);
  return marks.flatMap((fixed) => [road(marks.map((mark) => [mark, fixed]), look), road(marks.map((mark) => [fixed, mark]), look)]);
};

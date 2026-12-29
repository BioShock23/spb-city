// @ts-nocheck
export const road = (points, { width = 10, kind = 1 } = {}) => ({ points: points.flat(), w: width, roadClass: kind });

/** Сетка улиц с перекрёстками через step метров: линии вдоль обеих осей от -size до size. */
export const createGrid = ({ step = 80, size = 400, ...look } = {}) => {
  const marks = Array.from({ length: (size * 2) / step + 1 }, (_, i) => i * step - size);
  return marks.flatMap((fixed) => [road(marks.map((mark) => [mark, fixed]), look), road(marks.map((mark) => [fixed, mark]), look)]);
};

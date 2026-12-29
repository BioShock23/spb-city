// @ts-nocheck
const REACH = 62;

export const CELL = 1.5;
export const SIDE = Math.ceil(REACH / CELL);
export const WIDTH = SIDE * 2 + 1;
/** Сначала четыре прямых шага, потом четыре по диагонали. */
export const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export const inside = (column: number, row: number) => column >= 0 && row >= 0 && column < WIDTH && row < WIDTH;
export const columnAndRow = (cell: number) => [cell % WIDTH, Math.floor(cell / WIDTH)];

export const cellAt = ({ left, low }, x: number, y: number) => {
  const [column, row] = [Math.floor(x / CELL) - left, Math.floor(y / CELL) - low];
  return inside(column, row) ? row * WIDTH + column : -1;
};

export const placeOf = ({ left, low }, cell: number) => {
  const [column, row] = columnAndRow(cell);
  return [(column + left + 0.5) * CELL, (row + low + 0.5) * CELL];
};

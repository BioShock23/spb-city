import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.ts';

const CELL_SIZE = 20;

const COLUMNS = (TILE_COLUMNS * TILE_SIZE) / CELL_SIZE;

const ROWS = (TILE_ROWS * TILE_SIZE) / CELL_SIZE;

/** расстояние от середины клетки до угла, с запасом на округление */
const HALF_DIAGONAL = (CELL_SIZE / 2) * Math.SQRT2 + 0.01;

/** Середина клетки и расстояние, дальше которого от середины клетка уже кончилась. */
export interface CityCell {
  x: number;
  y: number;
  reach: number;
}

/**
 * Помнит посчитанное для каждой клетки города 20 на 20 метров: describe зовётся один раз, когда клетка впервые понадобилась.
 * За городом отвечает null.
 */
export const rememberByCell = <Found>(describe: (cell: CityCell) => Found) => {
  const known = new Map<number, Found>();
  return (x: number, y: number): Found | null => {
    const column = Math.floor((x - CITY_MIN_X) / CELL_SIZE);
    const row = Math.floor((y - CITY_MIN_Y) / CELL_SIZE);
    if (!(column >= 0 && row >= 0 && column < COLUMNS && row < ROWS)) {
      return null;
    }
    const key = row * COLUMNS + column;
    let found = known.get(key);
    if (found === undefined) {
      found = describe({
        x: CITY_MIN_X + (column + 0.5) * CELL_SIZE,
        y: CITY_MIN_Y + (row + 0.5) * CELL_SIZE,
        reach: HALF_DIAGONAL,
      });
      known.set(key, found);
    }
    return found;
  };
};

/** Расстояние от точки до отрезка, заданного началом и вектором. */
export const distanceToSegment = (x: number, y: number, startX: number, startY: number, dx: number, dy: number) => {
  const t = Math.max(0, Math.min(1, ((x - startX) * dx + (y - startY) * dy) / (dx * dx + dy * dy + 1e-9)));
  const awayX = startX + dx * t - x;
  const awayY = startY + dy * t - y;
  return Math.sqrt(awayX * awayX + awayY * awayY);
};

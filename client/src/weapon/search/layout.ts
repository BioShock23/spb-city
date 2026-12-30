import type { Size } from '../projection.ts';

export type CellKind = 'thing' | 'all' | 'close';

/** плитка меню, в точках от его левого верхнего угла. index: какая по счёту вещь */
export interface Cell extends Size {
  kind: CellKind;
  index: number;
  x: number;
  y: number;
}

export interface Layout extends Size {
  cells: Cell[];
}

const TILE = { width: 128, height: 76 };
const [GAP, EDGE, FOOT] = [8, 14, 46];
const FEWEST = 2;
/** Насколько мимо плитки можно промахнуться. */
const SLACK = 14;
const ROOM = { width: 0.94, height: 0.6 };

const spanOf = (count: number) => count * TILE.width + (count - 1) * GAP;

/** Меню рюкзака: сверху оружие широкими плитками, ниже мелочь, под ними «забрать всё» и выход. narrow: экран стоит боком к высоте. */
export const layOut = (guns: number, small: number, narrow = false): Layout => {
  const most = narrow ? 3 : 4;
  const wide = narrow ? most : most / 2;
  const columns = Math.max(FEWEST, Math.min(most, Math.max(guns * wide, small)));
  const perRow = Math.floor(columns / Math.min(wide, columns));
  const step = TILE.height + GAP;
  const top = EDGE + Math.ceil(guns / perRow) * step;
  const bottom = top + Math.ceil(small / columns) * step;
  const width = spanOf(columns) + EDGE * 2;
  const place = (index: number, inRow: number, span: number, from: number) => ({
    kind: 'thing' as const, index, width: spanOf(span), height: TILE.height,
    x: EDGE + (index % inRow) * (spanOf(span) + GAP), y: from + Math.floor(index / inRow) * step,
  });
  return {
    width,
    height: bottom + FOOT + EDGE,
    cells: [
      ...Array.from({ length: guns }, (_, i) => place(i, perRow, Math.min(wide, columns), EDGE)),
      ...Array.from({ length: small }, (_, i) => ({ ...place(i, columns, 1, top), index: guns + i })),
      { kind: 'all', index: -1, x: EDGE, y: bottom, width: width - EDGE * 2 - FOOT - GAP, height: FOOT },
      { kind: 'close', index: -1, x: width - EDGE - FOOT, y: bottom, width: FOOT, height: FOOT },
    ],
  };
};

/** Во сколько раз уменьшить меню, чтобы оно влезло на экран. */
export const scaleFor = ({ width, height }: Size, screen: Size) => Math.min(1, (screen.width * ROOM.width) / width, (screen.height * ROOM.height) / height);

/** Плитка под курсором, почти попал тоже считается. */
export const cellAt = ({ cells }: Layout, [x, y]: number[]) => {
  const miss = (cell: Cell) => Math.hypot(Math.max(cell.x - x, 0, x - cell.x - cell.width), Math.max(cell.y - y, 0, y - cell.y - cell.height));
  const best = cells.reduce((near, cell) => (miss(cell) < miss(near) ? cell : near));
  return miss(best) <= SLACK ? best : null;
};

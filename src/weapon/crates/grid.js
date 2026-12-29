/** Клетки те же, что на сервере: server/src/crates.rs. */
const CELL = 90;
const ORIGIN = 2000;
const TRIES = 8;
const ROOM = 0.8;
const ROADSIDE = 10;
/** Чем больше доля, тем чаще оружие попадается. */
const SHARES = { rifle: 3, shotgun: 3, mp9: 3, apc9: 3, scar: 2, beretta: 2, aa12: 2, mrad: 1, barrett: 1 };
export const FOUND = Object.keys(SHARES);
const KINDS = Object.entries(SHARES).flatMap(([name, share]) => Array(share).fill(name));

export const keyOf = ({ column, row }) => `${column}:${row}`;

const cellAt = (x, y) => ({ column: Math.floor(x / CELL) + ORIGIN, row: Math.floor(y / CELL) + ORIGIN });

/** Клетки вокруг места, ближние впереди. */
export const cellsAround = (x, y, reach) => {
  const { column, row } = cellAt(x, y);
  const steps = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
  return steps
    .flatMap((right) => steps.map((up) => ({ column: column + right, row: row + up, away: Math.hypot(right, up) })))
    .sort((a, b) => a.away - b.away)
    .map(({ away, ...cell }) => cell);
};

/** Число от 0 до 1, одинаковое в любом браузере. */
const chance = ({ column, row }, salt) => {
  let value = Math.imul(column, 0x9e3779b1) ^ Math.imul(row, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
};

/** Ящик клетки. Место зависит только от города, поэтому у всех игроков оно одно. null: в клетке нет улицы. */
export const placeCrate = (game, cell) => {
  for (let i = 0; i < TRIES; i++) {
    const at = [cell.column, cell.row].map((index, axis) => (index - ORIGIN + chance(cell, i * 2 + axis)) * CELL);
    const spot = game.freeAt(...at, ROOM);
    if (!spot || keyOf(cellAt(...spot)) !== keyOf(cell) || !game.streetAt(...spot, ROADSIDE)) continue;
    const [x, y] = spot;
    return { ...cell, x, y, weapon: KINDS[Math.floor(chance(cell, 100) * KINDS.length)], height: game.ground(x, y, 3) ?? 0, yaw: chance(cell, 101) * Math.PI };
  }
  return null;
};

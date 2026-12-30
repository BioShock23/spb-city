import { SEALED } from './sealed.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Vec2 } from '../../engine/shared/math/vec3.ts';
import type { Take } from '../../net/protocol.ts';
import type { WeaponName } from '../catalog.ts';

const ORIGIN = 2000;
const TRIES = 8;
const ROOM = 0.8;
const ROADSIDE = 10;
export const MEDKIT = 'medkit';
export const MODULE = 'module';

/** что лежит в ящике */
export type CrateKind = WeaponName | typeof MEDKIT | typeof MODULE;

/** клетка сетки ящиков */
export type Cell = Take;

export interface Crate extends Cell {
  x: number;
  y: number;
  weapon: CrateKind;
  height: number;
  yaw: number;
}

export type CrateGrid = ReturnType<typeof createGrid>;

export const keyOf = ({ column, row }: Cell) => `${column}:${row}`;

/** Число от 0 до 1, одинаковое в любом браузере. */
export const chance = ({ column, row }: Cell, salt: number) => {
  let value = Math.imul(column, 0x9e3779b1) ^ Math.imul(row, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
};

/**
 * Сетка ящиков: size, сторона клетки в метрах, та же, что на сервере (server/src/crates.rs).
 * shares: что бывает в ящиках. Чем больше доля, тем чаще попадается. yards: ящики стоят и во дворах, куда можно войти.
 */
export const createGrid = ({ size, shares, yards = false }: { size: number; shares: Partial<Record<CrateKind, number>>; yards?: boolean }) => {
  const kinds = Object.entries(shares).flatMap(([name, share]) => Array<CrateKind>(share).fill(name as CrateKind));
  const cellAt = (x: number, y: number) => ({ column: Math.floor(x / size) + ORIGIN, row: Math.floor(y / size) + ORIGIN });

  return {
    found: Object.keys(shares) as CrateKind[],
    cellAt,

    /** Клетки вокруг места, ближние впереди. */
    cellsAround(x: number, y: number, reach: number) {
      const { column, row } = cellAt(x, y);
      const steps = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
      return steps
        .flatMap((right) => steps.map((up) => ({ column: column + right, row: row + up, away: Math.hypot(right, up) })))
        .sort((a, b) => a.away - b.away)
        .map(({ away, ...cell }) => cell);
    },

    /** Ящик клетки. Место зависит только от города, поэтому у всех игроков оно одно. null: ставить негде. */
    placeCrate(game: Pick<Game, 'freeAt' | 'streetAt' | 'ground'>, cell: Cell): Crate | null {
      const anywhere = yards && !SEALED.has(keyOf(cell));
      for (let i = 0; i < TRIES; i++) {
        const at = [cell.column, cell.row].map((index, axis) => (index - ORIGIN + chance(cell, i * 2 + axis)) * size);
        const spot = game.freeAt(...(at as Vec2), ROOM);
        if (!spot || keyOf(cellAt(...(spot as Vec2))) !== keyOf(cell) || !(anywhere || game.streetAt(...(spot as Vec2), ROADSIDE))) continue;
        const [x, y] = spot;
        return { ...cell, x, y, weapon: kinds[Math.floor(chance(cell, 100) * kinds.length)], height: game.ground(x, y, 3) ?? 0, yaw: chance(cell, 101) * Math.PI };
      }
      return null;
    },
  };
};

export const CITY = createGrid({ size: 90, shares: { rifle: 3, shotgun: 3, mp9: 3, apc9: 3, scar: 2, beretta: 2, aa12: 2, mrad: 1, barrett: 1 } });

/** В бою почти половина ящиков с оружием, снайперское редкое, в остальных модули и аптечки: их боты и люди собирают всю игру. */
export const BATTLE = createGrid({
  size: 50,
  yards: true,
  shares: { rifle: 11, mp9: 8, apc9: 8, shotgun: 8, scar: 6, pistol: 5, beretta: 4, aa12: 4, mrad: 1, barrett: 1, [MEDKIT]: 24, [MODULE]: 40 },
});

export const { cellsAround, placeCrate, found: FOUND } = CITY;

import { SEALED } from './sealed.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Vec2 } from '../../engine/shared/math/vec3.ts';
import type { Stock, Take } from '../../net/protocol.ts';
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

/** где в клетке стоит ящик */
export interface Place extends Cell {
  x: number;
  y: number;
  height: number;
  yaw: number;
}

/** weapon: что в нём, а если вещей несколько, то главная */
export interface Crate extends Place {
  weapon: CrateKind;
}

/** ящик боя: вещи в нём перечислены в pack */
export type PackedCrate = Crate & Omit<Stock, 'cell'>;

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
 * yards: ящики стоят и во дворах, куда можно войти.
 */
export const createGrid = ({ size, yards = false }: { size: number; yards?: boolean }) => {
  const cellAt = (x: number, y: number) => ({ column: Math.floor(x / size) + ORIGIN, row: Math.floor(y / size) + ORIGIN });

  return {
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
    placeCrate(game: Pick<Game, 'freeAt' | 'streetAt' | 'ground'>, cell: Cell): Place | null {
      const anywhere = yards && !SEALED.has(keyOf(cell));
      for (let i = 0; i < TRIES; i++) {
        const at = [cell.column, cell.row].map((index, axis) => (index - ORIGIN + chance(cell, i * 2 + axis)) * size);
        const spot = game.freeAt(...(at as Vec2), ROOM);
        if (!spot || keyOf(cellAt(...(spot as Vec2))) !== keyOf(cell) || !(anywhere || game.streetAt(...(spot as Vec2), ROADSIDE))) continue;
        const [x, y] = spot;
        return { ...cell, x, y, height: game.ground(x, y, 3) ?? 0, yaw: chance(cell, 101) * Math.PI };
      }
      return null;
    },
  };
};

export const CITY = createGrid({ size: 90 });

export const BATTLE = createGrid({ size: 50, yards: true });

/** Что бывает в ящиках города. Чем больше доля, тем чаще попадается. */
const SHARES: [name: WeaponName, share: number][] = [['rifle', 3], ['shotgun', 3], ['mp9', 3], ['apc9', 3], ['scar', 2], ['beretta', 2], ['aa12', 2], ['mrad', 1], ['barrett', 1], ['ak12', 3], ['akm', 2], ['vityaz', 3], ['pp2000', 3], ['saiga', 2], ['svch', 1]];
const ARMS = SHARES.flatMap(([name, share]) => Array<WeaponName>(share).fill(name));

export const FOUND = SHARES.map(([name]) => name);

/** Что лежит в этой клетке города. */
export const armsIn = (cell: Cell) => ARMS[Math.floor(chance(cell, 100) * ARMS.length)];

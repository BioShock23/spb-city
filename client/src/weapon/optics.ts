import { forwardOf, lensFor, pointOn, rotate, seenAt, toWorld } from './projection.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Held } from './projection.ts';

/** Переводит точки и направления оружия в мир через камеру игры. place: как оружие держат, offset и turn. */
export const createOptics = (game: Pick<Game, 'camera'>) => ({
  eye: () => toWorld(game.camera, [0, 0, 0]),
  point: (place: Held, point: number[]) => seenAt(game.camera, lensFor({ width: innerWidth, height: innerHeight }), pointOn(place, point)),
  barrel: (place: Held) => toWorld(game.camera, forwardOf(place), 0),
  axes: ({ turn }: Pick<Held, 'turn'>) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => toWorld(game.camera, rotate(axis, turn), 0)),
  /** Направление через точку экрана, сдвинутую от прицела. */
  through(shift: number[]) {
    const direction = toWorld(game.camera, [...shift, -1], 0);
    const length = Math.hypot(...direction);
    return direction.map((value) => value / length);
  },
});

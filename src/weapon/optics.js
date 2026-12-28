import { forwardOf, lensFor, pointOn, rotate, seenAt, toWorld } from './projection.js';

/** Переводит точки и направления оружия в мир через камеру игры. place: как оружие держат, offset и turn. */
export const createOptics = (game) => ({
  eye: () => toWorld(game.cam, [0, 0, 0]),
  point: (place, point) => seenAt(game.cam, lensFor({ width: innerWidth, height: innerHeight }), pointOn(place, point)),
  barrel: (place) => toWorld(game.cam, forwardOf(place), 0),
  axes: ({ turn }) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => toWorld(game.cam, rotate(axis, turn), 0)),
  /** Направление через точку экрана, сдвинутую от прицела. */
  through(shift) {
    const direction = toWorld(game.cam, [...shift, -1], 0);
    const length = Math.hypot(...direction);
    return direction.map((value) => value / length);
  },
});

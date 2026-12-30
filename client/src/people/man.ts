import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { CrowdPerson } from '../engine/page/people/walkers/kit.ts';

export const isChild = (man: Pick<CrowdPerson, 'kid' | 'heightScale' | 'appearance'>) => man.kid || man.heightScale < 0.8 || (man.appearance && man.appearance.heightScale < 0.8);

/** Куда человек может ступить: не в дом и не в воду. */
export const createFooting = (game: Game) => {
  const canStand = (x: number, y: number) => !game.isInsideBuilding(x, y) && game.ground(x, y, 1) !== null;
  return {
    canStand,
    shift(man: CrowdPerson, dx: number, dy: number) {
      if (canStand(man.x + dx, man.y + dy)) Object.assign(man, { x: man.x + dx, y: man.y + dy });
      else if (canStand(man.x + dx, man.y)) man.x += dx;
      else if (canStand(man.x, man.y + dy)) man.y += dy;
    },
  };
};

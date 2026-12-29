// @ts-nocheck
export const isChild = (man) => man.kid || man.heightScale < 0.8 || (man.appearance && man.appearance.heightScale < 0.8);

/** Куда человек может ступить: не в дом и не в воду. */
export const createFooting = (game) => {
  const canStand = (x, y) => !game.isInsideBuilding(x, y) && game.ground(x, y, 1) !== null;
  return {
    canStand,
    shift(man, dx, dy) {
      if (canStand(man.x + dx, man.y + dy)) Object.assign(man, { x: man.x + dx, y: man.y + dy });
      else if (canStand(man.x + dx, man.y)) man.x += dx;
      else if (canStand(man.x, man.y + dy)) man.y += dy;
    },
  };
};

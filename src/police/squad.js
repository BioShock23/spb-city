import { createSquadPlace, NEVER, SLOTS, UNDERGROUND } from './squad/place.js';
import { aimPose, walkPose } from './squad/poses.js';

const SEE = 400;
const FAR = 250;

/** Фигуры полицейских в сцене движка. */
export const createSquad = (game, people) => {
  const place = createSquadPlace();
  const entry = { d: place, on: false, S: null, t: -1, away: 0, seen: 0 };
  let base = 0;

  const scene = () => (entry.S && !entry.S.bad ? entry.S : null);
  const man = (slot) => scene()?.men[slot];

  const settle = (x, y) => {
    Object.assign(place, { x, y, see: SEE });
    entry.B = null;
    base = Math.max(0, game.ground(x, y, 0) ?? 0);
  };

  const revive = (slot) => {
    const figure = man(slot);
    if (!figure) return;
    people.fallen.delete(figure);
    if (Object.hasOwn(figure, 'pose')) delete figure.pose;
  };

  return {
    SLOTS,
    man,
    call({ x, y }) {
      const { SCN } = game;
      if (!SCN) return false;
      if (!SCN.L.includes(entry)) SCN.L.push(entry);
      if (scene() && Math.hypot(x - place.x, y - place.y) > FAR) place.see = NEVER;
      else if (!scene() && place.see === NEVER) settle(x, y);
      return Boolean(scene()) && place.see === SEE;
    },
    dismiss: () => (place.see = NEVER),
    get figures() {
      return scene();
    },
    isDown: (slot) => people.fallen.has(man(slot)),
    revive,
    hide(slot) {
      revive(slot);
      man(slot)?.at(slot, 0, 0, UNDERGROUND).pose({});
    },
    show(slot, cop) {
      const [x, z] = scene().at(cop.x, cop.y);
      const pose = cop.aiming ? aimPose(cop) : walkPose(cop);
      man(slot).at(x, z, (cop.yaw * 180) / Math.PI, cop.height - base).pose(pose);
    },
    muzzle(slot, { yaw }) {
      const hand = man(slot).hand('R');
      const [x, y] = scene().world(hand.x, hand.z);
      return [x + Math.sin(yaw) * 0.24, hand.y + base + 0.05, -y - Math.cos(yaw) * 0.24];
    },
  };
};

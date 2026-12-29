// @ts-nocheck
import { createStage } from '../shared/stage.ts';
import { createSquadPlace, SLOTS } from './squad/place.ts';
import { aimPose, walkPose } from './squad/poses.ts';

/** Фигуры полицейских в сцене движка. */
export const createSquad = (game, people) => {
  const stage = createStage(game, createSquadPlace());
  const { man, scene } = stage;

  const revive = (slot) => {
    const figure = man(slot);
    if (!figure) return;
    people.fallen.delete(figure);
    if (Object.hasOwn(figure, 'pose')) delete figure.pose;
  };

  return {
    SLOTS,
    man,
    call: stage.call,
    dismiss: stage.dismiss,
    get figures() {
      return scene();
    },
    isDown: (slot) => people.fallen.has(man(slot)),
    revive,
    hide(slot) {
      revive(slot);
      stage.hide(slot);
    },
    show: (slot, cop) => stage.show(slot, cop, cop.aiming ? aimPose(cop) : walkPose(cop)),
    muzzle(slot, { yaw }) {
      const hand = man(slot).hand('R');
      const [x, y] = scene().world(hand.x, hand.z);
      return [x + Math.sin(yaw) * 0.24, hand.y + stage.base + 0.05, -y - Math.cos(yaw) * 0.24];
    },
  };
};

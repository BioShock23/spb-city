import { createStage } from '../shared/stage.ts';
import { createSquadPlace, SLOTS } from './squad/place.ts';
import { aimPose, walkPose } from './squad/poses.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { People } from '../people/index.ts';
import type { Cop } from './patrol/cop.ts';

/** как стоит полицейский, которого показывает фигура */
export type CopStance = Pick<Cop, 'x' | 'y' | 'yaw' | 'height' | 'phase' | 'pace' | 'pitch' | 'kick' | 'aiming'>;

export type Squad = ReturnType<typeof createSquad>;

/** Фигуры полицейских в сцене движка. */
export const createSquad = (game: Game, people: Pick<People, 'fallen'>) => {
  const stage = createStage(game, createSquadPlace());
  const { man, scene } = stage;

  const revive = (slot: number) => {
    const figure = man(slot);
    if (!figure) return;
    people.fallen.delete(figure);
    if (Object.hasOwn(figure, 'pose')) delete (figure as { pose?: unknown }).pose;
  };

  return {
    SLOTS,
    man,
    call: stage.call,
    dismiss: stage.dismiss,
    get figures() {
      return scene();
    },
    isDown: (slot: number) => people.fallen.has(man(slot)!),
    revive,
    hide(slot: number) {
      revive(slot);
      stage.hide(slot);
    },
    show: (slot: number, cop: CopStance) => stage.show(slot, cop, cop.aiming ? aimPose(cop) : walkPose(cop)),
    muzzle(slot: number, { yaw }: { yaw: number }) {
      const hand = man(slot)!.hand('R');
      const [x, y] = scene()!.world(hand.x, hand.z);
      return [x + Math.sin(yaw) * 0.24, hand.y + stage.base + 0.05, -y - Math.cos(yaw) * 0.24];
    },
  };
};

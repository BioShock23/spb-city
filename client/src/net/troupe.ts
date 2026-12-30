import { FALL_TIME } from '../people/body.ts';
import { createStage } from '../shared/stage.ts';
import { bodyHeight } from '../shared/stance.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Pose } from '../engine/page/people/pose-library.ts';
import type { GuestTarget } from '../people/targets.ts';
import type { StagePlace, StandingFigure } from '../shared/stage.ts';

/** тот, кем управляет другая игра */
export interface Actor extends StandingFigure {
  id: number;
  pitch: number;
  /** секунд после смерти, 0 у живого */
  dead: number;
  lowered?: number;
  /** насколько тело повёрнуто от взгляда вправо, в радианах */
  turn?: number;
}

/** Тело стоит по тазу, а yaw остаётся взглядом: по нему летят пули. */
const placed = <One extends Actor>(actor: One) => (actor.turn ? { ...actor, yaw: actor.yaw + actor.turn } : actor);

interface TroupeOptions<One> {
  place: StagePlace;
  slots: number;
  poseOf: (actor: One) => Pose;
  dress?: (slot: number, actor: One | null) => void;
  /** упал: пора лить кровь */
  onFall?: (actor: One) => void;
}

/**
 * Фигуры тех, кем управляет другая игра. Место в сцене закреплено за каждым, пока он виден.
 * poseOf ставит позу, dress(slot, actor) одевает, actor = null раздевает.
 */
export const createTroupe = <One extends Actor>(game: Game, { place, slots, poseOf, dress = () => {}, onFall }: TroupeOptions<One>) => {
  const owners: (number | null)[] = new Array(slots).fill(null);
  const bleeding = new Set<number>();
  const stage = createStage(game, place);
  let shown = new Map<number, One>();

  const seat = (id: number) => {
    if (owners.includes(id)) return;
    const wanted = id % slots;
    const slot = owners[wanted] === null ? wanted : owners.indexOf(null);
    if (slot >= 0) owners[slot] = id;
  };

  const hide = (slot: number) => {
    stage.hide(slot);
    dress(slot, null);
  };

  const show = (slot: number, actor: One) => {
    stage.show(slot, placed(actor), poseOf(actor));
    dress(slot, actor);
  };

  const bleed = (actor: One) => {
    if (!actor.dead) bleeding.delete(actor.id);
    else if (actor.dead > FALL_TIME && !bleeding.has(actor.id)) {
      bleeding.add(actor.id);
      if (actor.dead < FALL_TIME * 3) onFall?.(actor);
    }
  };

  return {
    man: stage.man,
    /** В кого можно попасть: живые, кого сейчас видно на экране. */
    targets: (): GuestTarget[] =>
      owners.flatMap((id) => {
        const actor = shown.get(id!);
        return actor && !actor.dead ? [{ kind: 'player', id: id!, x: actor.x, z: -actor.y, bottom: actor.height, height: bodyHeight(actor.lowered), radius: 0.3 }] : [];
      }),
    /** Конец ствола длиной reach или null, если фигуры сейчас нет. */
    muzzle(id: number, reachOf: (actor: One) => number) {
      const [slot, actor] = [owners.indexOf(id), shown.get(id)];
      if (slot < 0 || !actor) return null;
      const hand = stage.man(slot)!.hand('R');
      const [x, y] = stage.scene()!.world(hand.x, hand.z);
      const [reach, flat] = [reachOf(actor), Math.cos(actor.pitch)];
      return [x + Math.sin(actor.yaw) * flat * reach, hand.y + stage.base + 0.05 + Math.sin(actor.pitch) * reach, -y - Math.cos(actor.yaw) * flat * reach];
    },
    /** expected: кто-то может появиться, фигуры стоит подготовить, даже если рядом пока никого. */
    show(actors: One[], expected = true) {
      const present = new Map(actors.map((actor) => [actor.id, actor]));
      shown = new Map();
      const leaving = owners.flatMap((id, slot) => (id === null || present.has(id) ? [] : [slot]));
      for (const slot of leaving) owners[slot] = null;
      if (stage.scene()) leaving.forEach(hide);
      if (!present.size && !expected) return;
      for (const id of present.keys()) seat(id);
      if (!stage.call(game.player)) return;
      shown = present;
      actors.forEach(bleed);
      owners.forEach((id, slot) => (id === null ? hide(slot) : show(slot, present.get(id)!)));
    },
    /** Переставляет одного из показанных, не трогая остальных. */
    move(actor: One) {
      const slot = owners.indexOf(actor.id);
      if (slot >= 0 && shown.has(actor.id) && stage.man(slot)) stage.show(slot, placed(actor), poseOf(actor));
    },
    /** Рисует ли движок фигуры сейчас: с большой высоты он их убирает. */
    drawn: () => Boolean(stage.scene()?.sceneMesh?.userData.on),
    dismiss: stage.dismiss,
  };
};

import { between } from '../shared/random.ts';
import { createField } from './field.ts';
import { createArrival, NEAR } from './patrol/arrival.ts';
import { createBehavior, REACTION } from './patrol/behavior.ts';
import { createMovement } from './patrol/movement.ts';
import { createRivals } from './patrol/rivals.ts';
import { createShooting } from './patrol/shooting.ts';
import { EYES } from './sight.ts';
import { createSquad } from './squad.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { PoliceShot } from '../net/fight.ts';
import type { Rival } from '../net/peers.ts';
import type { Man } from '../people/targets.ts';
import type { Health } from '../player/health.ts';
import type { Gun } from '../weapon/index.ts';
import type { Cop } from './patrol/cop.ts';
import type { Sight } from './sight.ts';
import type { Squad } from './squad.ts';
import type { Suspect } from './suspect.ts';
import type { Wanted } from './wanted.ts';

const RANGE = 26;
const FORGOTTEN = 200;
const RUNNING = 3;
const FLINCH = 0.4;
const STEP_LENGTH = { run: 2.7, walk: 1.45 };

interface PatrolParts {
  game: Game;
  weapon: Gun;
  health: Health;
  wanted: Wanted;
  suspect: Suspect;
  sight: Sight;
  onWound: (from: { x: number; y: number }) => void;
  onShot?: (shot: PoliceShot) => void;
  onKill?: () => void;
  rivals: () => Rival[];
}

/** Пешие полицейские: держит живой список cops и ведёт каждого по кадрам, пока идёт розыск. */
export const createPatrol = ({ game, weapon, health, wanted, suspect, sight, onWound, onShot, onKill, rivals }: PatrolParts) => {
  const field = createField(game);
  const squad = createSquad(game, weapon.people);
  const cops: (Cop | null)[] = Array.from({ length: squad.SLOTS }, () => null);
  const alive = () => cops.filter((cop) => cop && !cop.down) as Cop[];
  const { state } = wanted;
  const movement = createMovement(game, field);
  const shooting = createShooting({ game, weapon, health, squad, wanted, onWound, onShot });
  const { fight, search, leave } = createBehavior({ game, field, sight, wanted, movement, shooting });

  const others = createRivals({ sight, rivals, alive, range: RANGE });

  /** Раненый сбивается с прицела. Отвечает, выжил ли он. */
  const wound = (cop: Cop, damage: number) => {
    Object.assign(cop, { health: Math.max(0, cop.health - damage), ready: Math.min(cop.ready, REACTION - FLINCH), kick: 0.7 });
    return cop.health > 0;
  };

  const enlist = (cop: Cop) => {
    cops[cop.slot] = cop;
    weapon.people.tough.set(squad.man(cop.slot)!, (damage: number) => {
      const survived = wound(cop, damage);
      if (!survived) onKill?.();
      return survived;
    });
  };

  const arrival = createArrival({ game, field, squad, sight, wanted, suspect, cops, alive, enlist });
  let figures: Squad['figures'] = null;

  const remove = (slot: number) => {
    squad.hide(slot);
    cops[slot] = null;
  };

  const look = (cop: Cop, dt: number) => {
    cop.watch -= dt;
    if (cop.watch <= 0) Object.assign(cop, { watch: between(0.22, 0.34), sight: suspect.present() && sight.seesPlayer(cop, cop.height + EYES) });
    cop.lost = cop.sight ? 0 : cop.lost + dt;
    if (cop.sight) wanted.seen(suspect.spot());
  };

  /** Стреляет в того, кто в розыске и на виду, иначе ищет своего игрока. Возвращает true, когда полицейского можно убрать. */
  const chase = (cop: Cop, distance: number, dt: number) => {
    if (state.level) look(cop, dt);
    const ready = state.level > 0 && suspect.present() && cop.lost < 0.5 && distance < RANGE;
    const rival = others.target(cop, ready ? distance : Infinity, dt);
    if (rival) {
      fight(cop, rival, Math.hypot(rival.x - cop.x, rival.y - cop.y), dt);
      return distance > FORGOTTEN;
    }
    if (!state.level) return leave(cop, dt);
    if (ready) fight(cop, suspect.target(), distance, dt);
    else search(cop, dt);
    return distance > NEAR.to * 2 || (cop.stuck > 3 && !sight.onScreen(cop, cop.height));
  };

  const act = (cop: Cop, dt: number) => {
    if (cop.down) return;
    if (squad.isDown(cop.slot)) {
      Object.assign(cop, { down: true, age: 0, health: 0 });
      arrival.replace();
      return;
    }
    const distance = Math.hypot(game.player.x - cop.x, game.player.y - cop.y);
    cop.kick *= Math.exp(-dt * 12);
    const gone = chase(cop, distance, dt);
    movement.keepApart(cop, alive(), dt);
    cop.phase += (cop.pace * dt * Math.PI * 2) / (cop.pace > RUNNING ? STEP_LENGTH.run : STEP_LENGTH.walk);
    if (gone) remove(cop.slot);
    else squad.show(cop.slot, cop);
  };

  const bury = (dt: number) => {
    for (const cop of cops) {
      if (!cop?.down) continue;
      cop.age += dt;
      const body = weapon.people.fallen.get(squad.man(cop.slot)!);
      if (!body || body.buried) remove(cop.slot);
    }
  };

  const gather = () => {
    const ready = squad.call(game.player);
    if (figures !== squad.figures) {
      figures = squad.figures;
      cops.fill(null);
    }
    return ready;
  };

  return {
    cops, field, squad, alive,
    get deployed() {
      return cops.some(Boolean);
    },
    /** Номер полицейского с этой фигурой или 0. */
    numberOf: (man: Man) => cops.find((cop) => cop && squad.man(cop.slot) === man)?.number ?? 0,
    /** В полицейского попал другой игрок с этого места. */
    struck(number: number, damage: number, from: { x: number; y: number }) {
      const cop = alive().find((one) => one.number === number);
      if (!cop || cop.health <= 0) return;
      const [dx, dy] = [cop.x - from.x, cop.y - from.y];
      const length = Math.hypot(dx, dy) || 1;
      if (!wound(cop, damage)) weapon.people.fell(squad.man(cop.slot)!, [dx / length, 0, -dy / length]);
    },
    has: (man: Man) => cops.some((cop) => cop && squad.man(cop.slot) === man),
    summon: arrival.start,
    dismiss() {
      cops.forEach((cop, slot) => cop && squad.hide(slot));
      cops.fill(null);
    },
    step(dt: number) {
      if (!state.level && !cops.some(Boolean)) {
        field.reset();
        squad.dismiss();
        return;
      }
      const ready = gather();
      if (state.level) field.step(state.spot!, dt);
      if (!ready) return;
      bury(dt);
      if (state.level) arrival.step(dt);
      for (const cop of cops) if (cop) act(cop, dt);
    },
  };
};

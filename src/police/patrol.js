import { between } from '../shared/random.js';
import { createField } from './field.js';
import { createArrival, NEAR } from './patrol/arrival.js';
import { createBehavior } from './patrol/behavior.js';
import { createMovement } from './patrol/movement.js';
import { createShooting } from './patrol/shooting.js';
import { EYES } from './sight.js';
import { createSquad } from './squad.js';

const RANGE = 26;
const RUNNING = 3;
const STEP_LENGTH = { run: 2.7, walk: 1.45 };

/** Пешие полицейские: держит живой список cops и ведёт каждого по кадрам, пока идёт розыск. */
export const createPatrol = ({ game, weapon, health, wanted, suspect, sight, onWound }) => {
  const field = createField(game);
  const squad = createSquad(game, weapon.people);
  const cops = Array.from({ length: squad.SLOTS }, () => null);
  const alive = () => cops.filter((cop) => cop && !cop.down);
  const { state } = wanted;
  const movement = createMovement(game, field);
  const shooting = createShooting({ game, weapon, health, squad, wanted, suspect, onWound });
  const { fight, search, leave } = createBehavior({ game, field, sight, wanted, movement, shooting });
  const arrival = createArrival({ game, field, squad, sight, wanted, suspect, cops, alive });
  let figures = null;

  const remove = (slot) => {
    squad.hide(slot);
    cops[slot] = null;
  };

  const look = (cop, dt) => {
    cop.watch -= dt;
    if (cop.watch <= 0) Object.assign(cop, { watch: between(0.22, 0.34), sight: suspect.present() && sight.seesPlayer(cop, cop.height + EYES) });
    cop.lost = cop.sight ? 0 : cop.lost + dt;
    if (cop.sight) wanted.seen(suspect.spot());
  };

  const chase = (cop, distance, dt) => {
    look(cop, dt);
    if (suspect.present() && cop.lost < 0.5 && distance < RANGE) fight(cop, distance, dt);
    else search(cop, dt);
    return distance > NEAR.to * 2 || (cop.stuck > 3 && !sight.onScreen(cop, cop.height));
  };

  const act = (cop, dt) => {
    if (cop.down) return;
    if (squad.isDown(cop.slot)) {
      Object.assign(cop, { down: true, age: 0 });
      arrival.replace();
      return;
    }
    const distance = Math.hypot(game.pl.x - cop.x, game.pl.y - cop.y);
    cop.kick *= Math.exp(-dt * 12);
    const gone = state.level ? chase(cop, distance, dt) : leave(cop, dt);
    movement.keepApart(cop, alive(), dt);
    cop.phase += (cop.pace * dt * Math.PI * 2) / (cop.pace > RUNNING ? STEP_LENGTH.run : STEP_LENGTH.walk);
    if (gone) remove(cop.slot);
    else squad.show(cop.slot, cop);
  };

  const bury = (dt) => {
    for (const cop of cops) {
      if (!cop?.down) continue;
      cop.age += dt;
      const body = weapon.people.fallen.get(squad.man(cop.slot));
      if (!body || body.buried) remove(cop.slot);
    }
  };

  const gather = () => {
    const ready = squad.call(game.pl);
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
    has: (man) => cops.some((cop) => cop && squad.man(cop.slot) === man),
    summon: arrival.start,
    dismiss() {
      cops.forEach((cop, slot) => cop && squad.hide(slot));
      cops.fill(null);
    },
    step(dt) {
      if (!state.level && !cops.some(Boolean)) {
        field.reset();
        squad.dismiss();
        return;
      }
      const ready = gather();
      if (state.level) field.step(state.spot, dt);
      if (!ready) return;
      bury(dt);
      if (state.level) arrival.step(dt);
      for (const cop of cops) if (cop) act(cop, dt);
    },
  };
};

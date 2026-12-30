import { between } from '../../shared/random.ts';
import { TRAIL } from '../wanted.ts';
import { createCop } from './cop.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Field } from '../field.ts';
import type { Sight } from '../sight.ts';
import type { Squad } from '../squad.ts';
import type { Suspect } from '../suspect.ts';
import type { LastSeen, Wanted } from '../wanted.ts';
import type { Cop } from './cop.ts';

const COPS = [0, 2, 3, 4, 5, 6];
const FIRST = 3;
const REPLACEMENT = 5;
const APART = 5;
const TRIES = 6;
const TOO_FAST = 5;

/** Расстояние по пути от игрока, на котором появляются полицейские. */
export const NEAR = { from: 26, to: 58 };

interface ArrivalParts {
  game: Game;
  field: Field;
  squad: Pick<Squad, 'revive'>;
  sight: Sight;
  wanted: Wanted;
  suspect: Suspect;
  /** по месту на каждую фигуру, null: свободно */
  cops: (Cop | null)[];
  alive: () => Cop[];
  enlist: (cop: Cop) => void;
}

export const createArrival = ({ game, field, squad, sight, wanted, suspect, cops, alive, enlist }: ArrivalParts) => {
  const { state } = wanted;
  let wait = 0;

  const drivesOff = () => game.mode === 'car' && suspect.motion.speed > TOO_FAST;

  const freeSlot = () => {
    const empty = cops.indexOf(null);
    if (empty >= 0) return empty;
    const bodies = (cops as Cop[]).filter((cop) => cop.down && !sight.onScreen(cop, cop.height)).sort((a, b) => b.age - a.age);
    return bodies[0]?.slot ?? -1;
  };

  const suits = ({ x, y, height }: { x: number; y: number; height: number | null }) => {
    const crowded = alive().some((cop) => Math.hypot(cop.x - x, cop.y - y) < APART);
    return (
      height !== null &&
      !crowded &&
      Math.hypot(x - game.player.x, y - game.player.y) >= NEAR.from * 0.8 &&
      !sight.onScreen({ x, y }, height)
    );
  };

  const spawn = () => {
    const slot = freeSlot();
    if (slot < 0) return false;
    for (let i = 0; i < TRIES; i++) {
      const found = field.sample(NEAR.from, NEAR.to);
      if (!found) return false;
      const [x, y] = found;
      const place = { x, y, height: game.ground(x, y, (state.spot!.height || 0) + 1) };
      if (!suits(place)) continue;
      squad.revive(slot);
      enlist(createCop(slot, place as LastSeen, game.player));
      return true;
    }
    return false;
  };

  return {
    start: () => (wait = FIRST),
    replace: () => (wait = Math.max(wait, REPLACEMENT - state.level * 0.6)),
    step(dt: number) {
      wait -= dt;
      if (wait > 0 || drivesOff() || state.unseen > TRAIL || !field.ready || alive().length >= COPS[state.level]) return;
      wait = spawn() ? between(0.5, 1.4) : 0.25;
    },
  };
};

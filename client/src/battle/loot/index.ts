// @ts-nocheck
import { WEAPONS } from '../../weapon/catalog.ts';
import { createHealing } from './healing.ts';
import { createScreen } from './screen.ts';
import { surfaceBelow } from './surface.ts';

const KEY = 'Digit4';
const HEAL = 50;
const FULL = 100;
const NEARBY = 150;
const FEET = new Set(['walk', 'roof']);
const OPEN = new Set(['flight', 'fight']);

const isTyped = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('input');

/** Аптечки, сумки погибших и здоровье игрока в бою. */
export const startLoot = (game, { round, net, weapon, health }) => {
  if (!weapon) return {};
  const { kits, bags } = weapon;
  const healing = createHealing();

  const isAble = () => Boolean(net.link?.ready) && health.state.value > 0 && FEET.has(game.mode) && OPEN.has(round.phase);
  const isUseful = () => isAble() && kits.count > 0 && health.state.value < FULL;

  const toggle = () => {
    if (healing.active) healing.stop();
    else if (isUseful()) healing.start(weapon.shots);
  };

  const screen = createScreen(toggle);
  addEventListener('keydown', (event) => {
    if (event.code === KEY && !event.repeat && !isTyped(event) && !document.body.matches('.menu')) toggle();
  });

  bags.askWith((number) => {
    if (!net.link?.ready) return false;
    net.link.lift(number);
    return true;
  });

  const applyPhase = () => {
    const open = OPEN.has(round.phase);
    weapon.allowLoot({ shown: open || round.phase === 'over', open, yards: round.tight });
    health.protect(!open);
  };

  applyPhase();

  /** Место крыши известно, только когда дома вокруг загружены, поэтому сумка ложится на неё, когда игрок рядом. */
  const settle = (bag) => {
    if (bag.settled || Math.hypot(bag.x - game.player.x, bag.y - game.player.y) > NEARBY) return;
    Object.assign(bag, { settled: true, height: surfaceBelow(game, bag) });
  };

  const learn = ({ by, number, weapon: name, x, y, height }) => {
    if (by) bags.has(number) && bags.empty(number, by === net.peers.own);
    else if (!bags.has(number) && WEAPONS[name]) bags.add({ number, weapon: name, x, y, height });
  };

  const receive = {
    welcome() {
      healing.stop();
      weapon.reset();
      health.reset();
      applyPhase();
    },
    round: applyPhase,
    bags: (message) => message.bags.forEach(learn),
    healed: ({ left }) => health.heal(left),
  };

  return {
    receive: (message) => receive[message.type]?.(message),
    pause() {
      healing.stop();
      weapon.keepCalm(false);
    },
    step(now: number, dt: number) {
      bags.all().forEach(settle);
      if (healing.step(dt, { able: isAble(), shots: weapon.shots })) {
        kits.spend();
        net.link.heal(HEAL);
      }
      weapon.keepCalm(healing.active);
      if (healing.active && game.mode === 'roof') game.keys.ShiftLeft = game.keys.ShiftRight = false;
      kits.offer(isUseful() && !healing.active);
      screen.show(healing, { useful: isUseful(), count: kits.count });
    },
  };
};

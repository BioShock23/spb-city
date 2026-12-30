import { NOTHING } from '../../weapon/pack.ts';
import { createHealing } from './healing.ts';
import { createScreen } from './screen.ts';
import { surfaceBelow } from './surface.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Link } from '../../net/link.ts';
import type { Peers } from '../../net/peers.ts';
import type { Bag, Pack, ServerMessage } from '../../net/protocol.ts';
import type { Health } from '../../player/health.ts';
import type { LyingBag } from '../../weapon/bags.ts';
import type { Gun } from '../../weapon/index.ts';
import type { BattleRound } from '../round.ts';

interface LootParts {
  round: Pick<BattleRound, 'phase'>;
  net: { link?: Pick<Link, 'ready' | 'lift' | 'heal' | 'pack'> | null; peers: Pick<Peers, 'own'> };
  weapon?: Pick<Gun, 'kits' | 'bags' | 'owned' | 'stash' | 'shots' | 'allowLoot' | 'keepCalm' | 'reset' | 'fillCrates'> | null;
  health: Pick<Health, 'heal' | 'reset' | 'protect'> & { state: Pick<Health['state'], 'value'> };
}

/** settled: уже лежит на крыше или земле под собой */
type FallenBag = LyingBag & { settled?: boolean };

type Receivers = { [Kind in ServerMessage['type']]?: (message: Extract<ServerMessage, { type: Kind }>) => unknown };

const KEY = 'Digit4';
const HEAL = 50;
const FULL = 100;
const NEARBY = 150;
const FEET = new Set<string>(['walk', 'roof']);
const OPEN = new Set<string | null>(['flight', 'fight']);

const isTyped = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).matches?.('input');

/** Ящики, аптечки, рюкзаки погибших и здоровье игрока в бою. */
export const startLoot = (game: Game, { round, net, weapon, health }: LootParts) => {
  if (!weapon) return {};
  const { kits, bags } = weapon;
  const healing = createHealing();
  let told = JSON.stringify(NOTHING);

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

  bags.askWith((number, pack, left) => {
    if (!net.link?.ready) return false;
    net.link.lift(number, pack, left);
    return true;
  });

  const applyPhase = () => {
    const open = OPEN.has(round.phase);
    weapon.allowLoot({ shown: open || round.phase === 'over', open });
    health.protect(!open);
  };

  applyPhase();

  /** Место крыши известно, только когда дома вокруг загружены, поэтому сумка ложится на неё, когда игрок рядом. */
  const settle = (bag: FallenBag) => {
    if (bag.settled || Math.hypot(bag.x - game.player.x, bag.y - game.player.y) > NEARBY) return;
    Object.assign(bag, { settled: true, height: surfaceBelow(game, bag) });
  };

  const learn = (bag: Bag) => bags.add({ ...bag });

  /** Что игрок несёт: сервер положит это в его рюкзак, если игрок погибнет. */
  const tellPack = () => {
    const pack: Pack = { weapons: weapon.owned(), kits: kits.count, modules: weapon.stash.found() };
    const known = JSON.stringify(pack);
    if (known === told || !isAble()) return;
    told = known;
    net.link!.pack(pack);
  };

  const receive: Receivers = {
    welcome({ back }) {
      healing.stop();
      told = JSON.stringify(NOTHING);
      if (back) return;
      weapon.reset();
      health.reset();
      applyPhase();
    },
    round: applyPhase,
    crates: (message) => weapon.fillCrates(message.crates),
    bags: (message) => message.bags.forEach(learn),
    lifted: ({ number, by, pack, left }) => bags.lifted(number, pack, by === net.peers.own, left),
    healed: ({ left }) => health.heal(left),
  };

  return {
    receive: (message: ServerMessage) => (receive as Record<string, ((message: ServerMessage) => unknown) | undefined>)[message.type]?.(message),
    pause() {
      healing.stop();
      weapon.keepCalm(false);
    },
    step(now: number, dt: number) {
      bags.all().forEach(settle);
      if (healing.step(dt, { able: isAble(), shots: weapon.shots })) {
        kits.spend();
        net.link!.heal(HEAL);
      }
      tellPack();
      weapon.keepCalm(healing.active);
      if (healing.active && game.mode === 'roof') game.keys.ShiftLeft = game.keys.ShiftRight = false;
      kits.offer(isUseful() && !healing.active);
      screen.show(healing, { useful: isUseful(), count: kits.count });
    },
  };
};

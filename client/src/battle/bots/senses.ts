import { isInAir } from '../../shared/air-mode.ts';
import { chestOf } from './marksmanship.ts';
import type { Ballistics } from '../../world/ballistics.ts';
import type { Bot } from './bot.ts';
import type { Ground, Point } from './ground.ts';
import type { Standing } from './marksmanship.ts';

/** кого можно заметить; ground: высота земли под ним */
interface Visible extends Standing {
  id: number;
  human?: boolean;
  ground?: number;
}

interface Surroundings {
  ground: Pick<Ground, 'sees'>;
  hunters: (id: number) => number;
}

const EYES = 1.62;
const VIEW = 95;
const FOCUS = 0.45;
const SENSE = 7;
const LOW_GLIDER = 14;
const TALL_GAP = 3;
const CROWD = 3;
const CROWDED = 45;
const KEEP = 0.75;

const isTarget = ({ mode, height, ground = 0 }: Visible) => mode === 'walk' || mode === 'car' || (isInAir(mode) && height - ground < LOW_GLIDER);

export const isInView = (bot: Pick<Bot, 'x' | 'y' | 'yaw'>, { x, y }: Point) => {
  const [dx, dy] = [x - bot.x, y - bot.y];
  const distance = Math.hypot(dx, dy);
  if (distance < SENSE) return true;
  return distance < VIEW && (dx * Math.sin(bot.yaw) + dy * Math.cos(bot.yaw)) / distance > FOCUS;
};

/** Дома между ними нет. Высокую цель, например на крыше, проверяет только точный луч. */
export const isInSight = (ground: Pick<Ground, 'sees'>, bot: Pick<Bot, 'x' | 'y' | 'height'>, target: Pick<Bot, 'x' | 'y' | 'height'>) => Math.abs(target.height - bot.height) > TALL_GAP || ground.sees(bot, target);

/**
 * Кого бот замечает: ближайшего на виду. Прежнюю цель меняет неохотно, а на человека не набрасываются всей толпой.
 * hunters(id): сколько ботов уже целится в этого бойца.
 */
export const spotTarget = <Seen extends Visible>(bot: Pick<Bot, 'id' | 'x' | 'y' | 'height' | 'yaw' | 'target'>, fighters: Seen[], { ground, hunters }: Surroundings) => {
  const seen: { fighter: Seen; cost: number }[] = [];
  for (const fighter of fighters) {
    if (fighter.id === bot.id || !isTarget(fighter) || !isInView(bot, fighter)) continue;
    const distance = Math.hypot(fighter.x - bot.x, fighter.y - bot.y);
    const own = bot.target === fighter.id;
    const crowd = fighter.human && !own && hunters(fighter.id) >= CROWD ? CROWDED : 0;
    seen.push({ fighter, cost: distance * (own ? KEEP : 1) + crowd });
  }
  seen.sort((a, b) => a.cost - b.cost);
  return seen.find(({ fighter }) => isInSight(ground, bot, fighter))?.fighter ?? null;
};

/** Точная проверка тем же лучом, что и у пуль: видно ли грудь цели из-за углов, машин и крыш. */
export const createAim = (world?: Pick<Ballistics, 'trace'> | null) => ({
  isFree(bot: Pick<Bot, 'x' | 'y' | 'height'>, target: Standing) {
    if (!world) return Math.abs(target.height - bot.height) <= TALL_GAP;
    const [from, to] = [[bot.x, bot.height + EYES, -bot.y], [target.x, chestOf(target), -target.y]];
    const way = to.map((value, i) => value - from[i]);
    const length = Math.hypot(...way);
    const near = target.mode === 'car' ? 3.5 : 0.7;
    if (length < near + 0.5) return true;
    return !world.trace(from, way.map((value) => value / length), length - near, { people: false }).surface;
  },
});

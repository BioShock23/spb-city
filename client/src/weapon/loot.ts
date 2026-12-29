// @ts-nocheck
import { markPlace, toClip } from '../shared/clip.ts';
import { createMapPlace, fillMark } from '../shared/map-place.ts';
import { WEAPONS } from './catalog.ts';
import { keyOf, MEDKIT } from './crates/grid.ts';

const REACH = 2.2;
const STEP_UP = 2.5;
const MARK_HEIGHT = 0.95;
const REFILL = 180_000;
const DOUBLE_PRESS = 600;
const ANSWER_TIME = 1500;
const NEWS_TIME = 1800;
const DOT = 7;
const [YELLOW, GREEN, ORANGE] = ['#ffce54', '#2fc774', '#ff8a3c'];

/** mark и map: как далеко видна метка ящика и точка на миникарте. */
const RULES = {
  city: { mark: Infinity, map: Infinity, refill: REFILL },
  battle: { mark: 60, map: 70, refill: Infinity },
};

const titleOf = (name: number) => WEAPONS[name].title.replace(/^[А-Я](?=[а-я])/, (letter: string) => letter.toLowerCase());

const DEALS = {
  ammo: () => 'Взять патроны',
  new: ({ name }) => `Взять ${titleOf(name)}`,
  swap: ({ name, drop }) => `Сменить ${titleOf(drop)} на ${titleOf(name)}`,
  kit: () => 'Взять аптечку',
};

const isBag = ({ number }) => number !== undefined;
const idOf = (find) => (isBag(find) ? `bag:${find.number}` : keyOf(find));

/**
 * Ящики и сумки под рукой: что в них предложить, как их взять и куда ведёт метка.
 * ask(cell) спрашивает сервер про ящик, lift(number) про сумку, оба возвращают true, если тот ответит. Без сервера находка достаётся сразу.
 */
export const createLoot = (game, { arsenal, crates, bags, kits, hud, voice, held, hold, usable, ask, lift, battle = false }) => {
  const rules = RULES[battle ? 'battle' : 'city'];
  let time = 0;
  let asked = null;
  let news = null;
  let access = { shown: true, open: true };

  const offerOf = (find) => {
    if (find.weapon === MEDKIT) return kits.hasRoom ? { kind: 'kit' } : null;
    return arsenal.offer(find.weapon, held(), { bag: isBag(find) });
  };

  const isReachable = (find) =>
    crates.distance(find) < REACH && (isBag(find) ? Math.abs(find.height - game.player.g) < STEP_UP : game.mode === 'walk');

  const nearest = (finds) => finds.reduce((best, find) => (!best || crates.distance(find) < crates.distance(best) ? find : best), null);

  const within = () => {
    if (!access.open || !['walk', 'roof'].includes(game.mode) || !usable()) return null;
    return nearest([...crates.all(), ...bags.all()].filter((find) => isReachable(find) && offerOf(find)));
  };

  const collect = (name: string, from?) => {
    if (name === MEDKIT) {
      kits.add();
      voice.play('pickup');
      return;
    }
    const deal = arsenal.take(name, held(), from);
    if (!deal) return;
    voice.play('pickup');
    if (deal.kind !== 'ammo') hold(name);
  };

  const answer = (find) => {
    const mine = asked?.id === idOf(find);
    if (mine) asked = null;
    return mine;
  };

  const showMissed = () => (news = { text: 'Тебя опередили', until: time + NEWS_TIME });

  /** Ящик открыт на wait миллисекунд. own: открыл его сам игрок. */
  const open = (cell, wait: number, own: boolean) => {
    const mine = answer(cell);
    if (!crates.isFull(cell)) return;
    crates.open(cell, wait);
    if (own) collect(crates.at(cell)?.weapon);
    else if (mine) showMissed();
  };

  /** Сумку забрали. own: забрал её сам игрок. */
  const empty = (number, own: boolean) => {
    const mine = answer({ number });
    const bag = bags.remove(number);
    if (own && bag) collect(bag.weapon, { bag: true });
    else if (mine) showMissed();
  };

  const isAsking = () => asked !== null && time < asked.until;

  const request = (find) => (isBag(find) ? lift?.(find.number) : ask?.({ column: find.column, row: find.row }));

  /** Второе быстрое нажатие относится к той же находке, а не к спуску с крыши. */
  let deaf = 0;

  const take = () => {
    const find = within();
    if (!find) return time < deaf;
    deaf = time + DOUBLE_PRESS;
    if (isAsking()) return true;
    if (request(find)) asked = { id: idOf(find), until: time + ANSWER_TIME };
    else if (isBag(find)) empty(find.number, true);
    else open(find, rules.refill, true);
    return true;
  };

  const showPrompt = () => {
    if (news && time > news.until) news = null;
    const find = within();
    if (find) hud.showLoot(DEALS[offerOf(find).kind](offerOf(find)), true);
    else if (news && usable()) hud.showLoot(news.text, false);
    else hud.hideLoot();
  };

  const isLowOnAmmo = (name: number) => Boolean(name) && arsenal.ammo[name].reserve < WEAPONS[name].capacity;
  const isWanting = () => (battle ? !arsenal.owned().length : arsenal.slots.includes(null)) || isLowOnAmmo(held());

  /** Метка ведёт к ближайшему полезному оружию, пока его не хватает или кончаются патроны. */
  const showMark = () => {
    const looking = access.open && game.mode === 'walk' && usable() && isWanting();
    const find = looking ? nearest([...crates.all(), ...bags.all()].filter((one) => one.weapon !== MEDKIT && offerOf(one))) : null;
    const distance = find ? crates.distance(find) : 0;
    if (!find || distance < REACH || distance > rules.mark) hud.hideCrate();
    else hud.showCrate(find.weapon, markPlace(toClip(game.camera, [find.x, find.height + MARK_HEIGHT, -find.y])), distance);
  };

  const drawDot = (canvas, [x, y]: number[], find) => {
    canvas.beginPath();
    if (isBag(find)) canvas.arc(x, y, DOT, 0, Math.PI * 2);
    else canvas.rect(x - DOT, y - DOT, DOT * 2, DOT * 2);
    fillMark(canvas, isBag(find) ? ORANGE : find.weapon === MEDKIT ? GREEN : YELLOW);
  };

  return {
    take,
    open,
    empty,
    /** shown: ящики видны, open: их можно открывать, yards: они стоят и во дворах. */
    allow(next) {
      crates.openYards(Boolean(next.yards));
      if (next.shown && !access.shown) crates.settle();
      access = next;
    },
    reset() {
      [asked, news] = [null, null];
      crates.reset();
      bags.reset();
      kits.reset();
    },
    step(now: number) {
      time = now;
      crates.step(now);
      showPrompt();
      showMark();
    },
    draw(kit) {
      crates.draw(kit, access.shown);
      bags.draw(kit);
    },
    drawMap(canvas, scale: number, edge: number) {
      const place = createMapPlace(game.player, scale, edge);
      for (const find of [...(access.shown ? crates.all() : []), ...bags.all()]) {
        const distance = crates.distance(find);
        if (distance * scale <= edge && distance <= rules.map) drawDot(canvas, place(find), find);
      }
    },
  };
};

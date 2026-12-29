import { markPlace, toClip } from '../shared/clip.js';
import { createMapPlace, fillMark } from '../shared/map-place.js';
import { WEAPONS } from './catalog.js';

const REACH = 2.2;
const MARK_HEIGHT = 0.95;
const REFILL = 180_000;
const ANSWER_TIME = 1500;
const NEWS_TIME = 1800;
const DOT = 7;
const YELLOW = '#ffce54';

const titleOf = (name) => WEAPONS[name].title.replace(/^[А-Я](?=[а-я])/, (letter) => letter.toLowerCase());

const DEALS = {
  ammo: () => 'Взять патроны',
  new: ({ name }) => `Взять ${titleOf(name)}`,
  swap: ({ name, drop }) => `Сменить ${titleOf(drop)} на ${titleOf(name)}`,
};

/**
 * Ящики под рукой: что в них предложить, как их открыть и куда ведёт метка.
 * ask(cell) спрашивает сервер и возвращает true, если тот ответит. Без сервера ящик открывается сразу.
 */
export const createLoot = (game, { arsenal, crates, hud, voice, held, hold, usable, ask }) => {
  let time = 0;
  let asked = null;
  let news = null;

  const offerOf = (crate) => arsenal.offer(crate.weapon, held());
  const within = () => {
    if (game.mode !== 'walk' || !usable()) return null;
    const crate = crates.nearest(offerOf);
    return crate && crates.distance(crate) < REACH ? crate : null;
  };

  const collect = (weapon) => {
    const deal = arsenal.take(weapon, held());
    if (!deal) return;
    voice.play('pickup');
    if (deal.kind !== 'ammo') hold(weapon);
  };

  /** Ящик открыт на wait миллисекунд. own: открыл его сам игрок. */
  const open = (cell, wait, own) => {
    const mine = asked && asked.column === cell.column && asked.row === cell.row;
    if (mine) asked = null;
    if (!crates.isFull(cell)) return;
    crates.open(cell, wait);
    if (own) collect(crates.at(cell).weapon);
    else if (mine) news = { text: 'Тебя опередили', until: time + NEWS_TIME };
  };

  const isAsking = () => asked !== null && time < asked.until;

  const take = () => {
    const crate = within();
    if (!crate) return false;
    if (isAsking()) return true;
    const { column, row } = crate;
    if (ask?.({ column, row })) asked = { column, row, until: time + ANSWER_TIME };
    else open(crate, REFILL, true);
    return true;
  };

  const showPrompt = () => {
    if (news && time > news.until) news = null;
    const crate = within();
    if (crate) hud.showLoot(DEALS[offerOf(crate).kind](offerOf(crate)), true);
    else if (news && usable()) hud.showLoot(news.text, false);
    else hud.hideLoot();
  };

  /** Метка ведёт к ближайшему полезному ящику, пока есть свободное место или кончаются патроны. */
  const showMark = () => {
    const name = held();
    const wanting = arsenal.slots.includes(null) || (name && arsenal.ammo[name].reserve < WEAPONS[name].capacity);
    const crate = wanting && game.mode === 'walk' && usable() ? crates.nearest(offerOf) : null;
    if (!crate || crates.distance(crate) < REACH) hud.hideCrate();
    else hud.showCrate(crate.weapon, markPlace(toClip(game.cam, [crate.x, crate.height + MARK_HEIGHT, -crate.y])), crates.distance(crate));
  };

  return {
    take,
    open,
    step(now) {
      time = now;
      crates.step(now);
      showPrompt();
      showMark();
    },
    draw: crates.draw,
    drawMap(canvas, scale, edge) {
      const place = createMapPlace(game.pl, scale, edge);
      for (const crate of crates.all()) {
        if (crates.distance(crate) * scale > edge) continue;
        const [x, y] = place(crate);
        canvas.beginPath();
        canvas.rect(x - DOT, y - DOT, DOT * 2, DOT * 2);
        fillMark(canvas, YELLOW);
      }
    },
  };
};

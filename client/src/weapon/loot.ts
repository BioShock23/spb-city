import { markPlace, toClip } from '../shared/clip.ts';
import { createMapPlace, fillMark } from '../shared/map-place.ts';
import { WEAPONS } from './catalog.ts';
import { keyOf, MEDKIT, MODULE } from './crates/grid.ts';
import { FINDS } from './modules/stash.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { DrawKit } from '../world/instances.ts';
import type { Arsenal, Deal } from './arsenal.ts';
import type { Bags } from './bags.ts';
import type { WeaponName } from './catalog.ts';
import type { Cell, Crate, CrateKind } from './crates/grid.ts';
import type { Kits } from './crates/kits.ts';
import type { Crates } from './crates.ts';
import type { Hud } from './hud.ts';
import type { FindName, Stash } from './modules/stash.ts';
import type { GunVoice } from './voice.ts';

/** находка: ящик, у него клетка, или сумка, у неё номер */
export interface Find extends Partial<Cell> {
  number?: number;
  weapon: CrateKind;
  x: number;
  y: number;
  height: number;
}

interface Offer extends Partial<Omit<Deal, 'kind'>> {
  kind: Deal['kind'] | 'kit' | 'module';
  find?: FindName;
}

/** видны ли ящики, можно ли их открывать и стоят ли они во дворах */
export interface LootAccess {
  shown: boolean;
  open: boolean;
  yards?: boolean;
}

interface LootParts {
  arsenal: Arsenal;
  crates: Crates;
  bags: Bags;
  kits: Kits;
  stash: Stash;
  hud: Hud;
  voice: GunVoice;
  held: () => WeaponName | null;
  hold: (name: WeaponName) => void;
  /** игрок нашёл модуль, ответ: что ему об этом сказать */
  onModule: (find: FindName) => string;
  usable: () => boolean;
  ask?: (cell: Cell) => unknown;
  lift?: (number: number) => unknown;
  battle?: boolean;
}

const REACH = 2.2;
const STEP_UP = 2.5;
const MARK_HEIGHT = 0.95;
const REFILL = 180_000;
const DOUBLE_PRESS = 600;
const ANSWER_TIME = 1500;
const NEWS_TIME = 1800;
const MODULE_NEWS_TIME = 3500;
const DOT = 7;
const [YELLOW, ORANGE] = ['#ffce54', '#ff8a3c'];
const DOTS: Record<string, string> = { [MEDKIT]: '#2fc774', [MODULE]: '#4aa8ff' };

/** mark и map: как далеко видна метка ящика и точка на миникарте. */
const RULES = {
  city: { mark: Infinity, map: Infinity, refill: REFILL },
  battle: { mark: 60, map: 70, refill: Infinity },
};

const titleOf = (name: WeaponName) => WEAPONS[name].title.replace(/^[А-Я](?=[а-я])/, (letter: string) => letter.toLowerCase());

const DEALS: Record<Offer['kind'], (offer: Offer) => string> = {
  ammo: () => 'Взять патроны',
  new: ({ name }) => `Взять ${titleOf(name!)}`,
  swap: ({ name, drop }) => `Сменить ${titleOf(drop!)} на ${titleOf(name!)}`,
  kit: () => 'Взять аптечку',
  module: ({ find }) => `Взять ${FINDS[find!].take}`,
};

const isBag = ({ number }: Pick<Find, 'number'>) => number !== undefined;
const idOf = (find: Pick<Find, 'number' | 'column' | 'row'>) => (isBag(find) ? `bag:${find.number}` : keyOf(find as Cell));

/**
 * Ящики и сумки под рукой: что в них предложить, как их взять и куда ведёт метка.
 * ask(cell) спрашивает сервер про ящик, lift(number) про сумку, оба возвращают true, если тот ответит. Без сервера находка достаётся сразу.
 */
export const createLoot = (game: Game, { arsenal, crates, bags, kits, stash, onModule, hud, voice, held, hold, usable, ask, lift, battle = false }: LootParts) => {
  const rules = RULES[battle ? 'battle' : 'city'];
  let time = 0;
  let asked: { id: string; until: number } | null = null;
  let news: { text: string; until: number } | null = null;
  let access: LootAccess = { shown: true, open: true };

  const offerOf = (find: Find): Offer | null => {
    if (find.weapon === MEDKIT) return kits.hasRoom ? { kind: 'kit' } : null;
    if (find.weapon === MODULE) {
      const inside = stash.inside(find as Cell);
      return inside && { kind: 'module', find: inside };
    }
    return arsenal.offer(find.weapon, held(), { bag: isBag(find) });
  };

  const isReachable = (find: Find) =>
    crates.distance(find) < REACH && (isBag(find) ? Math.abs(find.height - game.player.g) < STEP_UP : game.mode === 'walk');

  const nearest = (finds: Find[]) => finds.reduce<Find | null>((best, find) => (!best || crates.distance(find) < crates.distance(best) ? find : best), null);

  const within = () => {
    if (!access.open || !['walk', 'roof'].includes(game.mode) || !usable()) return null;
    return nearest(([...crates.all(), ...bags.all()] as Find[]).filter((find) => isReachable(find) && offerOf(find)));
  };

  const tell = (text: string, period = NEWS_TIME) => (news = { text, until: time + period });

  const collectModule = (cell: Cell) => {
    const find = stash.take(cell);
    if (!find) return;
    voice.play('pickup');
    tell(onModule(find), MODULE_NEWS_TIME);
  };

  const collect = (name: Exclude<CrateKind, typeof MODULE>, from?: { bag: boolean }) => {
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

  const answer = (find: Pick<Find, 'number' | 'column' | 'row'>) => {
    const mine = asked?.id === idOf(find);
    if (mine) asked = null;
    return mine;
  };

  const showMissed = () => tell('Тебя опередили');

  /** Ящик открыт на wait миллисекунд. own: открыл его сам игрок. */
  const open = (cell: Cell, wait: number, own: boolean) => {
    const mine = answer(cell);
    if (!crates.isFull(cell)) return;
    crates.open(cell, wait);
    const kind = crates.at(cell)?.weapon;
    if (own && kind === MODULE) collectModule(cell);
    else if (own) collect(kind as Exclude<CrateKind, typeof MODULE>);
    else if (mine) showMissed();
  };

  /** Сумку забрали. own: забрал её сам игрок. */
  const empty = (number: number, own: boolean) => {
    const mine = answer({ number });
    const bag = bags.remove(number);
    if (own && bag) collect(bag.weapon, { bag: true });
    else if (mine) showMissed();
  };

  const isAsking = () => asked !== null && time < asked.until;

  const request = (find: Find) => (isBag(find) ? lift?.(find.number!) : ask?.({ column: find.column!, row: find.row! }));

  /** Второе быстрое нажатие относится к той же находке, а не к спуску с крыши. */
  let deaf = 0;

  const take = () => {
    const find = within();
    if (!find) return time < deaf;
    deaf = time + DOUBLE_PRESS;
    if (isAsking()) return true;
    if (request(find)) asked = { id: idOf(find), until: time + ANSWER_TIME };
    else if (isBag(find)) empty(find.number!, true);
    else open(find as Crate, rules.refill, true);
    return true;
  };

  const showPrompt = () => {
    if (news && time > news.until) news = null;
    const find = within();
    if (find) hud.showLoot(DEALS[offerOf(find)!.kind](offerOf(find)!), true);
    else if (news && usable()) hud.showLoot(news.text, false);
    else hud.hideLoot();
  };

  const isLowOnAmmo = (name: WeaponName | null) => Boolean(name) && arsenal.ammo[name!].reserve < WEAPONS[name!].capacity;
  const isWanting = () => (battle ? !arsenal.owned().length : arsenal.slots.includes(null)) || isLowOnAmmo(held());

  /** Метка ведёт к ближайшему полезному оружию, пока его не хватает или кончаются патроны. */
  const showMark = () => {
    const looking = access.open && game.mode === 'walk' && usable() && isWanting();
    const find = looking ? nearest(([...crates.all(), ...bags.all()] as Find[]).filter((one) => one.weapon in WEAPONS && offerOf(one))) : null;
    const distance = find ? crates.distance(find) : 0;
    if (!find || distance < REACH || distance > rules.mark) hud.hideCrate();
    else hud.showCrate(find.weapon as WeaponName, markPlace(toClip(game.camera, [find.x, find.height + MARK_HEIGHT, -find.y])), distance);
  };

  const drawDot = (canvas: CanvasRenderingContext2D, [x, y]: number[], find: Find) => {
    canvas.beginPath();
    if (isBag(find)) canvas.arc(x, y, DOT, 0, Math.PI * 2);
    else canvas.rect(x - DOT, y - DOT, DOT * 2, DOT * 2);
    fillMark(canvas, isBag(find) ? ORANGE : DOTS[find.weapon] ?? YELLOW);
  };

  return {
    take,
    open,
    empty,
    /** shown: ящики видны, open: их можно открывать, yards: они стоят и во дворах. */
    allow(next: LootAccess) {
      crates.openYards(Boolean(next.yards));
      if (next.shown && !access.shown) crates.settle();
      access = next;
    },
    reset() {
      [asked, news] = [null, null];
      crates.reset();
      bags.reset();
      kits.reset();
      stash.reset();
    },
    step(now: number) {
      time = now;
      crates.step(now);
      showPrompt();
      showMark();
    },
    draw(kit: DrawKit) {
      crates.draw(kit, access.shown);
      bags.draw(kit);
    },
    drawMap(canvas: CanvasRenderingContext2D, scale: number, edge: number) {
      const place = createMapPlace(game.player, scale, edge);
      for (const find of [...(access.shown ? crates.all() : []), ...bags.all()] as Find[]) {
        const distance = crates.distance(find);
        if (distance * scale <= edge && distance <= rules.map) drawDot(canvas, place(find), find);
      }
    },
  };
};

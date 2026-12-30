import { markPlace, toClip } from '../shared/clip.ts';
import { createMapPlace, fillMark } from '../shared/map-place.ts';
import { WEAPONS } from './catalog.ts';
import { isPacked } from './crates.ts';
import { keyOf, MEDKIT, MODULE } from './crates/grid.ts';
import { describe } from './offers.ts';
import { isEmpty } from './pack.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Pack } from '../net/protocol.ts';
import type { DrawKit } from '../world/instances.ts';
import type { Arsenal } from './arsenal.ts';
import type { Bags, LyingBag } from './bags.ts';
import type { WeaponName } from './catalog.ts';
import type { Cell, Crate, CrateKind, PackedCrate } from './crates/grid.ts';
import type { Kits } from './crates/kits.ts';
import type { Crates } from './crates.ts';
import type { Hud } from './hud.ts';
import type { FindName, Stash } from './modules/stash.ts';
import type { Offers, Thing } from './offers.ts';
import type { Search } from './search.ts';
import type { GunVoice } from './voice.ts';

/** в чём роются через меню: рюкзак погибшего или ящик боя */
type Store = LyingBag | PackedCrate;

/** что под рукой: ящик города, который открывают сразу, или то, в чём роются */
type Near = { crate: Crate; store?: undefined } | { store: Store; crate?: undefined };

/** видны ли ящики и можно ли их открывать */
export interface LootAccess {
  shown: boolean;
  open: boolean;
}

interface LootParts {
  arsenal: Arsenal;
  crates: Crates;
  bags: Bags;
  kits: Kits;
  stash: Stash;
  offers: Offers;
  search: Search;
  hud: Hud;
  voice: GunVoice;
  held: () => WeaponName | null;
  hold: (name: WeaponName) => void;
  /** игрок нашёл модуль */
  onModule: () => void;
  usable: () => boolean;
  ask?: (cell: Cell) => unknown;
  lift?: (number: number, pack: Pack) => unknown;
  battle?: boolean;
}

const REACH = 2.2;
const STEP_UP = 2.5;
const MARK_HEIGHT = 0.95;
const REFILL = 180_000;
const DOUBLE_PRESS = 600;
const ANSWER_TIME = 1500;
const NEWS_TIME = 1800;
const DOT = 7;
/** Сколько мс держать клавишу, чтобы забрать всё, и сколько из них это ещё просто нажатие. */
const [HOLD, TAP] = [600, 120];

const [YELLOW, ORANGE] = ['#ffce54', '#ff8a3c'];
const DOTS: Record<string, string> = { [MEDKIT]: '#2fc774', [MODULE]: '#4aa8ff' };

/** mark и map: как далеко видна метка ящика и точка на миникарте. */
const RULES = {
  city: { mark: Infinity, map: Infinity, refill: REFILL },
  battle: { mark: 60, map: 70, refill: Infinity },
};

const storeId = (number: number) => `store:${number}`;

const isBag = (store: Store) => !('weapon' in store);

/**
 * Ящики и рюкзаки под рукой: что в них предложить, как это взять и куда ведёт метка.
 * ask(cell) спрашивает сервер про ящик города, lift(number, pack) про вещи из рюкзака или ящика боя, оба возвращают true, если тот ответит. Без сервера находка достаётся сразу.
 */
export const createLoot = (game: Game, { arsenal, crates, bags, kits, stash, offers, search, onModule, hud, voice, held, hold, usable, ask, lift, battle = false }: LootParts) => {
  const rules = RULES[battle ? 'battle' : 'city'];
  let time = 0;
  let asked: { id: string; until: number } | null = null;
  let news: { text: string; until: number } | null = null;
  let access: LootAccess = { shown: true, open: true };
  /** когда нажали клавишу у рюкзака или ящика: если держать, заберётся всё */
  let pressed: { at: number; number: number; opens: boolean } | null = null;

  const things = (store: Store) => offers.ofPack(store.pack, { bag: isBag(store) });

  const stores = (): Store[] => [...bags.all(), ...crates.all().filter(isPacked)];

  const storeOf = (number: number): Store | undefined => bags.get(number) ?? crates.get(number);

  const isAtHand = (store: Store) => crates.distance(store) < REACH && Math.abs(store.height - game.player.g) < STEP_UP && things(store).length > 0;

  const nearest = <Found extends { x: number; y: number }>(finds: Found[]) => finds.reduce<Found | null>((best, find) => (!best || crates.distance(find) < crates.distance(best) ? find : best), null);

  const canLoot = () => access.open && ['walk', 'roof'].includes(game.mode) && usable();

  const within = (): Near | null => {
    if (!canLoot()) return null;
    if (battle) {
      const store = nearest(stores().filter(isAtHand));
      return store && { store };
    }
    const crate = nearest(crates.all().filter((one) => crates.distance(one) < REACH && game.mode === 'walk' && offers.ofCrate(one)));
    return crate && { crate };
  };

  const collectModules = (finds: readonly FindName[]) => {
    finds.forEach(stash.add);
    voice.play('pickup');
    onModule();
  };

  const collectKits = (count: number) => {
    for (let i = 0; i < count; i++) kits.add();
    voice.play('pickup');
  };

  const collectWeapon = (name: WeaponName, from?: { bag: boolean }) => {
    const deal = arsenal.take(name, held(), from);
    if (!deal) return;
    voice.play('pickup');
    if (deal.kind !== 'ammo') hold(name);
  };

  const collectPack = ({ weapons, kits: count, modules }: Pack, from: { bag: boolean }) => {
    if (modules.length) collectModules(modules);
    if (count) collectKits(count);
    for (const name of weapons) collectWeapon(name as WeaponName, from);
  };

  const answer = (id: string) => {
    const mine = asked?.id === id;
    if (mine) asked = null;
    return mine;
  };

  const showMissed = () => (news = { text: 'Тебя опередили', until: time + NEWS_TIME });

  /** Ящик города открыт на wait миллисекунд. own: открыл его сам игрок. */
  const open = (cell: Cell, wait: number, own: boolean) => {
    const mine = answer(keyOf(cell));
    if (!crates.isFull(cell)) return;
    crates.open(cell, wait);
    const name = own && crates.at(cell)?.weapon;
    if (name) collectWeapon(name as WeaponName);
    else if (mine) showMissed();
  };

  /** Из рюкзака или ящика боя забрали got. own: забрал сам игрок, пустой got значит, что его опередили. */
  const lifted = (number: number, got: Pack, own: boolean) => {
    if (own) answer(storeId(number));
    if (own && isEmpty(got)) return showMissed();
    const bag = !crates.lift(number, got);
    if (bag) bags.lift(number, got);
    if (own) collectPack(got, { bag });
  };

  const isAsking = () => asked !== null && time < asked.until;

  const requestThings = ({ number }: Store, pack: Pack) => {
    if (isEmpty(pack)) return;
    if (lift?.(number, pack)) asked = { id: storeId(number), until: time + ANSWER_TIME };
    else lifted(number, pack, true);
  };

  const requestCrate = ({ column, row }: Crate) => {
    if (ask?.({ column, row })) asked = { id: keyOf({ column, row }), until: time + ANSWER_TIME };
    else open({ column, row }, rules.refill, true);
  };

  const askAll = (store: Store) => requestThings(store, offers.allOf(things(store)));

  /** Берёт то, что в меню под курсором. */
  const choose = () => {
    const { bag: store, choice } = search;
    if (!store || !choice || isAsking()) return;
    if (choice === 'close') search.close();
    else if (choice === 'all') askAll(store);
    else requestThings(store, choice.pack);
  };

  /** Одну вещь берут сразу, ради нескольких открывают меню. */
  const reachInto = (store: Store) => {
    pressed = { at: time, number: store.number, opens: search.bag !== store };
    if (!pressed.opens) return;
    const inside = things(store);
    if (inside.length === 1) requestThings(store, inside[0].pack);
    else search.open(store, inside);
  };

  /** Второе быстрое нажатие относится к той же находке, а не к спуску с крыши. */
  let deaf = 0;

  const take = () => {
    const find: Near | null = search.bag ? { store: search.bag } : within();
    if (!find) return time < deaf;
    deaf = time + DOUBLE_PRESS;
    if (isAsking()) return true;
    if (find.store) reachInto(find.store);
    else requestCrate(find.crate);
    return true;
  };

  /** Клавишу отпустили, не додержав: в открытом меню берётся вещь под курсором. */
  const release = () => {
    const chosen = pressed && !pressed.opens && search.bag;
    pressed = null;
    if (!chosen) return;
    if (search.choice) choose();
    else search.close();
  };

  /** Клавишу держат: забирается всё полезное, кроме обмена оружия. */
  const takeAll = () => {
    if (!pressed || time - pressed.at < HOLD || isAsking()) return;
    const store = storeOf(pressed.number);
    pressed = null;
    if (store && canLoot() && isAtHand(store)) askAll(store);
  };

  const promptOf = ({ crate, store }: Near) => {
    if (crate) return describe(offers.ofCrate(crate)!);
    const inside: Thing[] = things(store);
    if (inside.length === 1) return describe(inside[0].offer);
    return isBag(store) ? 'Обыскать рюкзак' : 'Открыть ящик';
  };

  const showPrompt = () => {
    if (news && time > news.until) news = null;
    const find = search.bag ? null : within();
    if (find) hud.showLoot(promptOf(find));
    else if (news && usable()) hud.showLoot(news.text, { ready: false });
    else hud.hideLoot();
  };

  const isLowOnAmmo = (name: WeaponName | null) => Boolean(name) && arsenal.ammo[name!].reserve < WEAPONS[name!].capacity;
  const isWanting = () => (battle ? !arsenal.owned().length : arsenal.slots.includes(null)) || isLowOnAmmo(held());

  /** Оружие вокруг, которое игроку пригодится. */
  const armsAround = () => [
    ...crates.all().filter((crate) => !isPacked(crate) && offers.ofCrate(crate)).map(({ x, y, height, weapon }) => ({ x, y, height, name: weapon as WeaponName })),
    ...stores().flatMap((store) => {
      const gun = things(store).find(({ id }) => id in WEAPONS);
      return gun ? [{ x: store.x, y: store.y, height: store.height, name: gun.id as WeaponName }] : [];
    }),
  ];

  /** Метка ведёт к ближайшему полезному оружию, пока его не хватает или кончаются патроны. */
  const showMark = () => {
    const looking = access.open && game.mode === 'walk' && usable() && isWanting();
    const find = looking ? nearest(armsAround()) : null;
    const distance = find ? crates.distance(find) : 0;
    if (!find || distance < REACH || distance > rules.mark) hud.hideCrate();
    else hud.showCrate(find.name, markPlace(toClip(game.camera, [find.x, find.height + MARK_HEIGHT, -find.y])), distance);
  };

  /** Главное, что игроку нужно из ящика. */
  const usefulIn = (crate: Crate): CrateKind | null => {
    if (!isPacked(crate)) return crate.weapon;
    const [first] = things(crate);
    if (!first) return null;
    if (first.offer.kind === 'kit') return MEDKIT;
    return first.offer.kind === 'module' ? MODULE : (first.id as WeaponName);
  };

  const isUseful = (bag: LyingBag) => things(bag).length > 0;

  /** У ящика точка квадратная, у рюкзака круглая. */
  const drawDot = (canvas: CanvasRenderingContext2D, [x, y]: number[], kind?: CrateKind) => {
    canvas.beginPath();
    if (kind) canvas.rect(x - DOT, y - DOT, DOT * 2, DOT * 2);
    else canvas.arc(x, y, DOT, 0, Math.PI * 2);
    fillMark(canvas, kind ? DOTS[kind] ?? YELLOW : ORANGE);
  };

  return {
    take,
    release,
    open,
    lifted,
    /** Игрок роется в рюкзаке или ящике. */
    get searching() {
      return search.bag !== null;
    },
    stopSearch: search.close,
    choose,
    /** shown: ящики видны, open: их можно открывать. */
    allow(next: LootAccess) {
      if (next.shown && !access.shown) crates.settle();
      access = next;
    },
    reset() {
      [asked, news, pressed] = [null, null, null];
      search.close();
      crates.reset();
      bags.reset();
      kits.reset();
      stash.reset();
    },
    step(now: number, dt: number) {
      time = now;
      crates.step(now);
      takeAll();
      if (search.bag && (!canLoot() || !storeOf(search.bag.number))) search.close();
      search.step(search.bag ? things(search.bag) : [], dt, pressed ? Math.min(1, Math.max(0, time - pressed.at - TAP) / (HOLD - TAP)) : 0);
      showPrompt();
      showMark();
    },
    draw(kit: DrawKit) {
      crates.draw(kit, { shown: access.shown, usefulIn });
      bags.draw(kit, { opened: search.bag, isUseful });
      search.show();
    },
    drawMap(canvas: CanvasRenderingContext2D, scale: number, edge: number) {
      const place = createMapPlace(game.player, scale, edge);
      const draw = (find: { x: number; y: number; height: number }, kind?: CrateKind) => {
        const distance = crates.distance(find);
        if (distance * scale <= edge && distance <= rules.map) drawDot(canvas, place(find), kind);
      };
      for (const crate of access.shown ? crates.all() : []) {
        const kind = usefulIn(crate);
        if (kind) draw(crate, kind);
      }
      for (const bag of bags.all().filter(isUseful)) draw(bag);
    },
  };
};

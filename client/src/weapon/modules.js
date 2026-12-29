import { clamp } from '../shared/math.js';
import { smooth } from '../shared/smoothing.js';
import { VIEWS } from './aim.js';
import { REST, WEAPONS } from './catalog.js';
import { RACKS } from './modules/catalog.js';
import { atTempo } from './reload/plan.js';

/** climb: увод взгляда, kick: толчок оружия, cone: разброс в прицеле, hip: от бедра, sway: качание прицела. */
const PLAIN = { climb: 1, kick: 1, cone: 1, hip: 1, sway: 1, flash: 1, aimTime: 1, reload: 1 };
const SWAP_TIME = 0.42;

const optionOf = (rack, slot, name) => rack[slot].options.find((option) => option.name === name);

const standardOf = (name) => Object.fromEntries(Object.entries(RACKS[name] ?? {}).map(([slot, { options }]) => [slot, options[0].name]));

/** Детали модулей, с которыми оружие находят. */
export const standardParts = (name) => Object.values(RACKS[name] ?? {}).map(({ options: [first] }) => first).filter(({ part, replaces }) => part && !replaces).map(({ part }) => part);

const assemble = (name, fitted) => {
  const options = Object.entries(fitted).map(([slot, chosen]) => optionOf(RACKS[name], slot, chosen));
  const factors = { ...PLAIN };
  for (const option of options) for (const [factor, value] of Object.entries(option.factors ?? {})) factors[factor] *= value;
  const base = WEAPONS[name];
  const weapon = Object.assign({}, base, ...options.map((option) => option.weapon));
  const view = Object.assign({}, VIEWS[name], ...options.map((option) => option.view));
  return {
    factors,
    weapon: {
      ...weapon,
      climb: weapon.climb * factors.climb,
      flash: weapon.flash * factors.flash,
      reload: factors.reload === 1 ? base.reload : (how) => atTempo(base.reload(how), factors.reload),
    },
    view: { ...view, time: view.time * factors.aimTime },
    magazine: options.find(({ replaces }) => replaces === 'magazine')?.part ?? 'magazine',
  };
};

/** Какие модули стоят на оружии игрока и что от этого меняется. */
export const createModules = () => {
  const fitted = Object.fromEntries(Object.keys(RACKS).map((name) => [name, standardOf(name)]));
  const built = {};
  let swap = null;

  const now = (name) => (built[name] ??= name in RACKS ? assemble(name, fitted[name]) : { factors: PLAIN, weapon: WEAPONS[name], view: VIEWS[name], magazine: 'magazine' });

  /** Насколько модуль отведён от своего места: старый уходит, потом новый встаёт. */
  const shiftOf = (slot) => {
    if (swap?.slot !== slot) return { away: 0 };
    const part = swap.age / SWAP_TIME;
    return part < 0.5 ? { away: smooth(part * 2), option: swap.before } : { away: 1 - smooth(clamp(part * 2 - 1, 0, 1)) };
  };

  return {
    has: (name) => name in RACKS,
    rack: (name) => RACKS[name],
    fitted: (name) => fitted[name] ?? {},
    weapon: (name) => now(name).weapon,
    view: (name) => now(name).view,
    factors: (name) => now(name).factors,
    /** Меняет модуль. false: такой уже стоит. */
    fit(name, slot, option) {
      if (fitted[name][slot] === option) return false;
      swap = { slot, before: fitted[name][slot], age: 0 };
      fitted[name][slot] = option;
      delete built[name];
      return true;
    },
    /** Найденное оружие всегда со штатными модулями. */
    reset(name) {
      if (!(name in RACKS)) return;
      fitted[name] = standardOf(name);
      delete built[name];
      swap = null;
    },
    /** Отдаёт true в кадре, когда новый модуль встал на место. */
    step(dt) {
      if (!swap || (swap.age += dt) < SWAP_TIME) return false;
      swap = null;
      return true;
    },
    /** Где сейчас рука меняет модуль и насколько он отведён, от 0 до 1. */
    get swap() {
      return swap && { slot: swap.slot, away: shiftOf(swap.slot).away };
    },
    /** Магазин в шахте: его деталь и сдвиг, пока его меняют. */
    magazine(name) {
      const { away, option } = shiftOf('magazine');
      const part = option && name in RACKS ? optionOf(RACKS[name], 'magazine', option).part : now(name).magazine;
      return { part, shift: away ? RACKS[name].magazine.from.map((value) => value * away) : REST };
    },
    /** Сдвиги деталей остальных модулей: { деталь: { shift } }. */
    place(name) {
      return Object.fromEntries(Object.entries(RACKS[name] ?? {}).flatMap(([slot, { from }]) => {
        const { away, option = fitted[name][slot] } = shiftOf(slot);
        const { part, replaces } = optionOf(RACKS[name], slot, option);
        return part && !replaces ? [[part, { shift: from.map((value) => value * away) }]] : [];
      }));
    },
  };
};

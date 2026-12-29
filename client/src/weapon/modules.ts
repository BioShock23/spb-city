// @ts-nocheck
import { VIEWS } from './aim.ts';
import { WEAPONS } from './catalog.ts';
import { RACKS } from './modules/catalog.ts';
import { atTempo } from './reload/plan.ts';

/** climb: увод взгляда, kick: толчок оружия, cone: разброс в прицеле, hip: от бедра, sway: качание прицела. */
const PLAIN = { climb: 1, kick: 1, cone: 1, hip: 1, sway: 1, flash: 1, aimTime: 1, reload: 1 };

const optionOf = (rack, slot: string, name) => rack[slot].options.find((option) => option.name === name);

const standardOf = (name: string) => Object.fromEntries(Object.entries(RACKS[name] ?? {}).map(([slot, { options }]) => [slot, options[0].name]));

/** Детали модулей, с которыми оружие находят. */
export const standardParts = (name: string) => Object.values(RACKS[name] ?? {}).map(({ options: [first] }) => first).filter(({ part, replaces }) => part && !replaces).map(({ part }) => part);

const assemble = (name: number, fitted) => {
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
    parts: options.filter(({ part, replaces }) => part && !replaces).map(({ part }) => part),
    hand: options.find(({ hand }) => hand)?.hand ?? 'hand',
    magazine: options.find(({ replaces }) => replaces === 'magazine')?.part ?? 'magazine',
  };
};

/** Какие модули стоят на оружии игрока и что от этого меняется. */
export const createModules = () => {
  const fitted = Object.fromEntries(Object.keys(RACKS).map((name) => [name, standardOf(name)]));
  const built = {};

  const now = (name: string) => (built[name] ??= name in RACKS ? assemble(name, fitted[name]) : { factors: PLAIN, weapon: WEAPONS[name], view: VIEWS[name], parts: [], hand: 'hand', magazine: 'magazine' });

  return {
    has: (name: string) => name in RACKS,
    rack: (name: number) => RACKS[name],
    fitted: (name: number) => fitted[name] ?? {},
    /** Где на оружии стоит модуль каждого ряда. */
    points: (name: number) => Object.fromEntries(Object.entries(RACKS[name]).map(([slot, { at }]) => [slot, optionOf(RACKS[name], slot, fitted[name][slot]).at ?? at])),
    weapon: (name: string) => now(name).weapon,
    view: (name: string) => now(name).view,
    factors: (name: string) => now(name).factors,
    /** Меняет модуль. false: такой уже стоит. */
    fit(name: string, slot: string, option: string) {
      if (fitted[name][slot] === option) return false;
      fitted[name][slot] = option;
      delete built[name];
      return true;
    },
    /** Найденное оружие всегда со штатными модулями. */
    reset(name: string) {
      if (!(name in RACKS)) return;
      fitted[name] = standardOf(name);
      delete built[name];
    },
    /** Деталь модели, которая стоит в шахте магазина. */
    magazine: (name: string) => now(name).magazine,
    /** Деталь левой руки: за рукоять она берётся иначе, чем за цевьё. */
    hand: (name: string) => now(name).hand,
    /** Детали остальных модулей. */
    parts: (name: string) => now(name).parts,
  };
};

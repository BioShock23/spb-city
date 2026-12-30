/** записи одного звука: из files берут случайную */
export interface GunClip {
  files: string[];
  level: number;
  rate?: number;
}

const BRASS = ['casing-1', 'casing-2', 'casing-3', 'casing-4'];

/** Щелчки приставного магазина и затвора: у тяжёлого оружия те же записи звучат ниже. */
const handling = (name: string, rate: number, heft = 1): Record<string, GunClip> => ({
  [`${name}-magazineOut`]: { files: ['rifle-magazineOut'], level: 0.32 * heft, rate },
  [`${name}-magazineIn`]: { files: ['rifle-magazineIn'], level: 0.45 * heft, rate },
  [`${name}-bolt`]: { files: ['rifle-bolt'], level: 0.45 * heft, rate },
  [`${name}-raise`]: { files: ['rifle-magazineOut'], level: 0.13 * heft, rate: rate * 0.9 },
});

/** Записи глушителя одни на всё оружие: тяжёлое звучит ниже и громче. */
const suppressed = (name: string, rate: number, level: number): Record<string, GunClip> => ({
  [`${name}-quiet`]: { files: ['rifle-suppressed-1', 'rifle-suppressed-2', 'rifle-suppressed-3', 'rifle-suppressed-4'], level, rate },
});

export const SOUNDS: Record<string, GunClip> = {
  'pistol-shot': { files: ['pistol-shot-1', 'pistol-shot-2'], level: 0.9 },
  'rifle-shot': { files: ['rifle-shot-1', 'rifle-shot-2'], level: 0.85 },
  ...suppressed('rifle', 1, 0.6),
  ...suppressed('pistol', 1.16, 0.5),
  ...suppressed('beretta', 1.08, 0.55),
  ...suppressed('mp9', 1.2, 0.45),
  ...suppressed('apc9', 1.12, 0.5),
  ...suppressed('scar', 0.9, 0.68),
  ...suppressed('shotgun', 0.76, 0.8),
  ...suppressed('aa12', 0.8, 0.78),
  ...suppressed('mrad', 0.8, 0.8),
  ...suppressed('barrett', 0.66, 1),
  kill: { files: ['kill-1', 'kill-2', 'kill-3'], level: 1.15 },
  killHead: { files: ['kill-head-1', 'kill-head-2', 'kill-head-3'], level: 1.2 },
  'shotgun-shot': { files: ['shotgun-shot-1', 'shotgun-shot-2', 'shotgun-shot-3'], level: 1.4 },
  'pistol-magazineOut': { files: ['pistol-magazineOut'], level: 0.4 },
  'pistol-magazineIn': { files: ['pistol-magazineIn'], level: 0.35 },
  'pistol-bolt': { files: ['pistol-bolt'], level: 0.28 },
  'rifle-magazineOut': { files: ['rifle-magazineOut'], level: 0.32 },
  'rifle-magazineIn': { files: ['rifle-magazineIn'], level: 0.45 },
  'rifle-bolt': { files: ['rifle-bolt'], level: 0.45 },
  'shotgun-shell': { files: ['shotgun-shell-1', 'shotgun-shell-2'], level: 0.28 },
  'shotgun-pump': { files: ['shotgun-pump'], level: 0.26 },
  'pistol-raise': { files: ['pistol-magazineOut'], level: 0.25, rate: 0.85 },
  'rifle-raise': { files: ['rifle-magazineOut'], level: 0.13, rate: 0.9 },
  'shotgun-raise': { files: ['rifle-magazineOut'], level: 0.13, rate: 0.75 },
  'pistol-casing': { files: BRASS, level: 0.3, rate: 1.08 },
  'rifle-casing': { files: BRASS, level: 0.3, rate: 0.92 },
  'shotgun-casing': { files: ['shotgun-casing-1', 'shotgun-casing-2'], level: 0.3 },
  'beretta-shot': { files: ['beretta-shot-1', 'beretta-shot-2'], level: 1 },
  'beretta-magazineOut': { files: ['pistol-magazineOut'], level: 0.4, rate: 0.9 },
  'beretta-magazineIn': { files: ['pistol-magazineIn'], level: 0.38, rate: 0.9 },
  'beretta-bolt': { files: ['pistol-bolt'], level: 0.32, rate: 0.88 },
  'beretta-raise': { files: ['pistol-magazineOut'], level: 0.25, rate: 0.78 },
  'beretta-casing': { files: BRASS, level: 0.3, rate: 1.04 },
  'mp9-shot': { files: ['mp9-shot-1', 'mp9-shot-2'], level: 0.42 },
  ...handling('mp9', 1.15, 0.9),
  'mp9-casing': { files: BRASS, level: 0.3, rate: 1.12 },
  'apc9-shot': { files: ['apc9-shot-1', 'apc9-shot-2', 'apc9-shot-3'], level: 0.75 },
  ...handling('apc9', 1.07),
  'apc9-casing': { files: BRASS, level: 0.3, rate: 1.1 },
  'scar-shot': { files: ['scar-shot-1', 'scar-shot-2'], level: 1.05 },
  ...handling('scar', 0.9, 1.1),
  'scar-casing': { files: BRASS, level: 0.32, rate: 0.86 },
  'aa12-shot': { files: ['aa12-shot-1', 'aa12-shot-2'], level: 1.15 },
  ...handling('aa12', 0.78, 1.2),
  'aa12-casing': { files: ['shotgun-casing-1', 'shotgun-casing-2'], level: 0.3 },
  'mrad-shot': { files: ['mrad-shot-1', 'mrad-shot-2'], level: 1.35 },
  ...handling('mrad', 0.88, 1.1),
  'mrad-pump': { files: ['mrad-bolt'], level: 0.42 },
  'mrad-casing': { files: BRASS, level: 0.34, rate: 0.78 },
  'barrett-shot': { files: ['barrett-shot-1', 'barrett-shot-2'], level: 1.6 },
  ...handling('barrett', 0.72, 1.3),
  'barrett-casing': { files: BRASS, level: 0.42, rate: 0.64 },
  dry: { files: ['pistol-magazineOut'], level: 0.4, rate: 1.5 },
  pickup: { files: ['shotgun-shell-2'], level: 0.3, rate: 0.9 },
};

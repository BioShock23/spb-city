import type { WeaponName } from '../catalog.ts';

/** магазин растягивают или сжимают: from, ниже этой высоты, by, куда уходит дно, wide, во сколько раз он толще */
export interface Stretch {
  from: number;
  by: number[];
  wide?: number;
}

/**
 * Куда на оружии встают модули, в его осях, метры.
 * rail: планка под прицел, bore: где на ствол надевают насадку, girth: во сколько раз она толще обычной,
 * grip: планка под рукоять или сошки, laser: планка под лазер, angled: место угловой рукояти, если цевьё для неё коротко.
 * away: насколько дальше обычного держать оружие при осмотре, чтобы оно влезло между плитками.
 * paint: два цвета модулей, яркий для мелких деталей прицела и тёмный для глушителя и рукояти.
 */
export interface Mount {
  rail: number[];
  bore: number[];
  girth: number;
  grip?: number[];
  laser?: number[];
  angled?: number[];
  paint: number[][];
  away?: number;
  long?: Stretch;
  short?: Stretch;
}

const COYOTE = [0.5, 0.27, 0.095];
const COYOTE_DARK = [0.25, 0.135, 0.05];
const GRAPHITE = [0.06, 0.063, 0.07];
const NAVY = [0.075, 0.1, 0.135];
const OLIVE = [0.1, 0.13, 0.055];
const OLIVE_DARK = [0.05, 0.065, 0.03];
const SAND_DARK = [0.22, 0.155, 0.08];
const ORANGE = [0.62, 0.17, 0.035];

export const MOUNTS: Record<WeaponName, Mount> = {
  rifle: {
    rail: [0, 0.041, 0.011], bore: [0, 0.0157, -0.3], girth: 1, grip: [0, -0.004, -0.17], laser: [0, -0.004, -0.225], paint: [COYOTE, COYOTE_DARK],
    long: { from: -0.06, by: [0, -0.055, -0.013] }, short: { from: -0.06, by: [0, 0.045, 0.011] },
  },
  pistol: {
    rail: [0, 0.036, 0.026], bore: [0, 0.0248, -0.108], girth: 0.8, away: -0.1, laser: [0, -0.002, -0.076], paint: [COYOTE, GRAPHITE],
    long: { from: -0.083, by: [0, -0.045, 0.006] },
  },
  beretta: {
    rail: [0, 0.037, 0.02], bore: [0, 0.0258, -0.129], girth: 0.8, away: -0.08, laser: [0, -0.005, -0.092], paint: [COYOTE, GRAPHITE],
    long: { from: -0.099, by: [0, -0.045, 0.006] },
  },
  shotgun: {
    rail: [0, 0.052, 0.08], bore: [0, 0.03, -0.27], girth: 1.2, paint: [ORANGE, GRAPHITE],
  },
  mp9: {
    rail: [0, 0.033, -0.015], bore: [0, 0.0127, -0.15], girth: 1, grip: [0, -0.016, -0.12], laser: [0, -0.016, -0.12], angled: [0, -0.016, -0.092], paint: [COYOTE, COYOTE_DARK],
    long: { from: -0.09, by: [0, -0.05, 0] }, short: { from: -0.09, by: [0, 0.035, 0] },
  },
  apc9: {
    rail: [0, 0.038, 0.03], bore: [0, 0.0175, -0.196], girth: 0.95, grip: [0, -0.001, -0.12], laser: [0, -0.001, -0.15], paint: [NAVY, GRAPHITE],
    long: { from: -0.06, by: [0, -0.055, -0.007] }, short: { from: -0.06, by: [0, 0.045, 0.006] },
  },
  scar: {
    rail: [0, 0.055, 0.021], bore: [0, 0.0122, -0.41], girth: 1.05, away: 0.08, grip: [0, -0.015, -0.17], laser: [0, -0.015, -0.22], paint: [COYOTE, COYOTE_DARK],
    long: { from: -0.075, by: [0, -0.05, -0.002] }, short: { from: -0.075, by: [0, 0.04, 0.002] },
  },
  aa12: {
    rail: [0, 0.076, 0.06], bore: [0, 0.0115, -0.31], girth: 1.25, away: 0.17, grip: [0, -0.024, -0.17], laser: [0, -0.024, -0.21], paint: [OLIVE, GRAPHITE],
    long: { from: -0.02, by: [0, -0.035, 0], wide: 1.18 },
  },
  mrad: {
    rail: [0, 0.047, 0.05], bore: [0, 0.0155, -0.485], girth: 1.2, away: 0.13, grip: [0, -0.013, -0.36], paint: [OLIVE, OLIVE_DARK],
    long: { from: -0.05, by: [0, -0.05, -0.002] },
  },
  barrett: {
    rail: [0, 0.053, 0.13], bore: [0, 0.0176, -0.505], girth: 1.8, away: 0.24, grip: [0, -0.02, -0.33], paint: [ORANGE, SAND_DARK],
    long: { from: -0.05, by: [0, -0.075, -0.003] },
  },
  ak12: {
    rail: [0, 0.0545, 0.02], bore: [0, 0.0055, -0.289], girth: 1.05, away: 0.03, grip: [0, -0.0184, -0.157], laser: [0, -0.0184, -0.2], paint: [ORANGE, GRAPHITE],
    long: { from: -0.07, by: [0, -0.045, -0.024] }, short: { from: -0.07, by: [0, 0.045, 0.022] },
  },
  akm: {
    rail: [0, 0.0625, 0.03], bore: [0, 0.0175, -0.324], girth: 1.05, away: 0.05, grip: [0, -0.014, -0.157], laser: [0, -0.014, -0.2], paint: [ORANGE, GRAPHITE],
    long: { from: -0.07, by: [0, -0.034, -0.034] }, short: { from: -0.07, by: [0, 0.04, 0.034] },
  },
  vityaz: {
    rail: [0, 0.0558, 0.02], bore: [0, 0.0138, -0.19], girth: 0.95, grip: [0, -0.01, -0.118], laser: [0, -0.01, -0.15], paint: [ORANGE, GRAPHITE],
    long: { from: -0.08, by: [0, -0.05, -0.016] }, short: { from: -0.08, by: [0, 0.05, 0.018] },
  },
  pp2000: {
    rail: [0, 0.047, 0], bore: [0, 0.0225, -0.177], girth: 0.95, grip: [0, -0.0082, -0.12], laser: [0, -0.0082, -0.12], angled: [0, -0.0082, -0.1], paint: [ORANGE, GRAPHITE],
    long: { from: -0.115, by: [0, -0.075, 0] },
  },
  saiga: {
    rail: [0, 0.0848, 0.045], bore: [0, 0.0314, -0.29], girth: 1.25, away: 0.08, grip: [0, 0.0055, -0.18], laser: [0, 0.0055, -0.225], paint: [ORANGE, GRAPHITE],
    long: { from: -0.06, by: [0, -0.045, -0.022] }, short: { from: -0.06, by: [0, 0.055, 0.026] },
  },
  svch: {
    rail: [0, 0.0485, 0.06], bore: [0, 0.0172, -0.374], girth: 1.15, away: 0.11, grip: [0, -0.0152, -0.27], paint: [ORANGE, OLIVE_DARK],
    long: { from: -0.055, by: [0, -0.055, -0.004] },
  },
};

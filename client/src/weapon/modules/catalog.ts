import type { AimView } from '../aim.ts';
import type { Weapon, WeaponName } from '../catalog.ts';
import type { Factors } from '../modules.ts';

export interface ModuleOption {
  name: string;
  title: string;
  part?: string | null;
  hand?: string;
  tip?: number;
  behind?: boolean;
  at?: number[];
  /** какую деталь оружия заменяет */
  replaces?: string;
  good: string[];
  bad: string[];
  view?: Partial<AimView>;
  weapon?: Partial<Weapon>;
  factors?: Partial<Factors>;
}

export interface ModuleRow {
  title: string;
  side: 'up' | 'down' | 'left' | 'right';
  at: number[];
  options: ModuleOption[];
}

/** ряды модулей одного оружия по названию места */
export type Rack = Record<string, ModuleRow>;

/**
 * Сменные модули. Первый в каждом ряду стоит с самого начала: оружие находят голым.
 * part: деталь модели из src/weapon/models/modules.ts, null: модуля нет, не указана: он часть самого оружия.
 * hand: какой деталью нарисована левая рука. at у модуля: стоит не там, где остальные.
 * Значок: tip, только то, что впереди этой точки; behind, вид сзади, а не сбоку.
 * view: что меняется в прицеливании (src/weapon/aim.ts), weapon: в самом оружии (catalog.ts).
 * factors: во сколько раз больше или меньше, список в modules.ts. good и bad: что об этом написать игроку.
 * at: место модуля на оружии, side: рука крестовины.
 */
const AR15: Rack = {
  sight: {
    title: 'Прицел', side: 'up', at: [0, 0.07, 0.01],
    options: [
      {
        name: 'irons', title: 'Мушка и целик', part: 'irons', behind: true, at: [0, 0.065, 0.1], good: [], bad: ['слабо приближает', 'дольше целиться'],
        view: { sight: [0, 0.0714, 0.1], distance: 0.055, zoom: 0.2, reticle: null }, factors: { aimTime: 1.1 },
      },
      { name: 'holographic', title: 'Голографический', part: 'holographic', good: ['приближает', 'широкий обзор'], bad: [] },
      {
        name: 'collimator', title: 'Коллиматор', part: 'collimator', good: ['быстрее вскидывается'], bad: ['слабее приближает'],
        view: { sight: [0, 0.0689, 0.02], window: [0.0068, 0.0068], distance: 0.13, zoom: 0.24, reticle: { size: 0.0022, dot: 0.3, ring: 0 } }, factors: { aimTime: 0.8 },
      },
      {
        name: 'magnifier', title: 'Оптика ×3', part: 'magnifier', good: ['приближает втрое'], bad: ['дольше целиться'],
        view: { sight: [0, 0.0856, 0.0887], window: [0.0095, 0.0095], distance: 0.055, zoom: 0.6, kick: 0.3, reticle: null, lens: { radius: 0.0147, etched: false } }, factors: { aimTime: 1.35 },
      },
    ],
  },
  muzzle: {
    title: 'Ствол', side: 'left', at: [0, 0.016, -0.34],
    options: [
      { name: 'hider', title: 'Пламегаситель', tip: -0.285, good: ['без минусов'], bad: [] },
      {
        name: 'suppressor', title: 'Глушитель', part: 'suppressor', good: ['тебя не слышно издалека', 'нет вспышки'], bad: ['дольше целиться', 'сильнее качает'],
        weapon: { muzzle: [0, 0.0157, -0.45], quiet: true }, factors: { flash: 0.12, aimTime: 1.15, sway: 1.25 },
      },
      {
        name: 'compensator', title: 'Компенсатор', part: 'compensator', good: ['меньше подбрасывает'], bad: ['больше разброс', 'ярче вспышка'],
        weapon: { muzzle: [0, 0.0157, -0.375] }, factors: { climb: 0.6, kick: 0.75, cone: 1.35, flash: 1.45 },
      },
    ],
  },
  grip: {
    title: 'Рукоять', side: 'down', at: [0, -0.03, -0.17],
    options: [
      { name: 'none', title: 'Без рукояти', part: null, hand: 'openHand', good: [], bad: ['сильнее подбрасывает', 'сильнее качает'], factors: { climb: 1.25, kick: 1.15, sway: 1.2 } },
      { name: 'vertical', title: 'Вертикальная', part: 'vertical', good: ['меньше подбрасывает', 'меньше качает'], bad: [] },
      { name: 'angled', title: 'Угловая', part: 'angled', good: ['быстрее вскидывается'], bad: ['сильнее подбрасывает'], factors: { aimTime: 0.78, climb: 1.2 } },
      { name: 'pointer', title: 'Лазер', part: 'pointer', hand: 'openHand', good: ['точнее от бедра'], bad: ['сильнее подбрасывает'], factors: { hip: 0.6, climb: 1.25 } },
    ],
  },
  magazine: {
    title: 'Магазин', side: 'right', at: [0, -0.1, -0.01],
    options: [
      { name: 'standard', title: '30 патронов', replaces: 'magazine', part: 'magazine', good: ['без минусов'], bad: [] },
      { name: 'long', title: '45 патронов', replaces: 'magazine', part: 'longMagazine', good: ['длиннее очередь'], bad: ['дольше перезаряжать', 'дольше целиться'], weapon: { capacity: 45 }, factors: { reload: 1.25, aimTime: 1.1 } },
      { name: 'short', title: '20 патронов', replaces: 'magazine', part: 'shortMagazine', good: ['быстрая перезарядка', 'быстрее вскидывается'], bad: ['мало патронов'], weapon: { capacity: 20 }, factors: { reload: 0.75, aimTime: 0.92 } },
    ],
  },
};

/** Оружие, на которое можно вешать модули. */
export const RACKS: Partial<Record<WeaponName, Rack>> = { rifle: AR15 };

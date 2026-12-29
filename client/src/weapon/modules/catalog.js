/**
 * Сменные модули. Первый в каждом ряду стоит с самого начала, остальные чем-то лучше и чем-то хуже него.
 * part: деталь модели из src/weapon/models/modules.js, без неё модуль виден на самом оружии.
 * view: что меняется в прицеливании (src/weapon/aim.js), weapon: в самом оружии (catalog.js).
 * factors: во сколько раз больше или меньше, список в modules.js. good и bad: что об этом написать игроку.
 * at: место модуля на оружии, from: откуда его приставляют, side: рука крестовины.
 */
const AR15 = {
  sight: {
    title: 'Прицел', side: 'up', at: [0, 0.07, 0.01], from: [0, 0.09, 0],
    options: [
      { name: 'holographic', title: 'Голографический', part: 'holographic', good: ['широкий обзор'], bad: [] },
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
    title: 'Ствол', side: 'left', at: [0, 0.016, -0.34], from: [0, 0, -0.12],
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
    title: 'Рукоять', side: 'down', at: [0, -0.03, -0.17], from: [0, -0.09, 0],
    options: [
      { name: 'vertical', title: 'Вертикальная', part: 'vertical', good: ['держит ствол ровно'], bad: [] },
      { name: 'angled', title: 'Угловая', part: 'angled', good: ['быстрее вскидывается'], bad: ['сильнее подбрасывает'], factors: { aimTime: 0.78, climb: 1.2 } },
      { name: 'pointer', title: 'Лазер', part: 'pointer', good: ['точнее от бедра'], bad: ['сильнее подбрасывает'], factors: { hip: 0.6, climb: 1.25 } },
    ],
  },
  magazine: {
    title: 'Магазин', side: 'right', at: [0, -0.1, -0.01], from: [0, -0.16, -0.03],
    options: [
      { name: 'standard', title: '30 патронов', replaces: 'magazine', part: 'magazine', good: ['без минусов'], bad: [] },
      { name: 'long', title: '45 патронов', replaces: 'magazine', part: 'longMagazine', good: ['длиннее очередь'], bad: ['дольше перезаряжать', 'дольше целиться'], weapon: { capacity: 45 }, factors: { reload: 1.25, aimTime: 1.1 } },
      { name: 'short', title: '20 патронов', replaces: 'magazine', part: 'shortMagazine', good: ['быстрая перезарядка', 'быстрее вскидывается'], bad: ['мало патронов'], weapon: { capacity: 20 }, factors: { reload: 0.75, aimTime: 0.92 } },
    ],
  },
};

/** Оружие, на которое можно вешать модули. */
export const RACKS = { rifle: AR15 };

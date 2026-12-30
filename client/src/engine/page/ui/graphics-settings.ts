import { cityGraphics } from '../driving/graphics.ts';

const graphicsSettingGroups = ['Картинка', 'Свет', 'Вода и погода', 'Город', 'Камера'];

/** ключ, подпись, варианты или [от, до, шаг], значения для четырёх уровней, раздел */
export type GraphicsSettingDef = [key: string, label: string, options: string[] | number[], presets: number[], group: string];

/** значения настроек графики, заполняются из уровня и выбора игрока */
export interface GraphicsSettings {
  [key: string]: number;
}

export const graphicsSettingDefs: GraphicsSettingDef[] = [
  ['res', 'Чёткость', [0.5, 2, 0.05], [1, 1.25, 1.5, 1.75], 'Картинка'],
  ['aa', 'Сглаживание', ['нет', 'обычное', 'временное'], [1, 1, 2, 2], 'Картинка'],
  ['ups', 'Точность кадра', [0.5, 1, 0.05], [0.7, 0.75, 0.85, 1], 'Картинка'],
  ['sharp', 'Резкость', [0, 1, 0.05], [0, 0.4, 0.5, 0.5], 'Картинка'],
  ['shadow', 'Тени', ['нет', 'простые', 'чёткие', 'мягкие'], [1, 2, 2, 3], 'Свет'],
  ['ao', 'Затенение в углах', ['нет', 'простое', 'точное'], [1, 1, 2, 2], 'Свет'],
  ['gi', 'Отражённый свет', ['нет', 'простой', 'полный'], [1, 1, 1, 2], 'Свет'],
  ['shafts', 'Лучи солнца', ['нет', 'есть', 'густые'], [0, 1, 1, 2], 'Свет'],
  ['refl', 'Отражения', ['нет', 'вода', 'вода и лужи', 'всё блестящее'], [0, 1, 2, 3], 'Вода и погода'],
  ['water', 'Волны', ['простые', 'с пеной', 'полные'], [0, 1, 2, 2], 'Вода и погода'],
  ['clouds', 'Облака', ['простые', 'объёмные'], [0, 0, 1, 1], 'Вода и погода'],
  ['haze', 'Дымка', [0, 2, 0.1], [1, 1, 1, 1], 'Вода и погода'],
  ['mat', 'Материалы', ['простые', 'с рельефом', 'глубокие'], [0, 1, 2, 2], 'Город'],
  ['trees', 'Деревья и трава', ['простые', 'средние', 'густые'], [0, 1, 2, 2], 'Город'],
  ['lights', 'Огни города', ['простые', 'с ореолами', 'все'], [0, 1, 2, 2], 'Город'],
  ['crowd', 'Люди и машины', [0, 1.5, 0.1], [1, 1, 1, 1], 'Город'],
  ['phys', 'Предметы и ткань', ['мало', 'много'], [0, 1, 1, 1], 'Город'],
  ['dist', 'Дальность', [0.4, 1.5, 0.1], [0.5, 0.8, 1, 1.2], 'Город'],
  ['bloom', 'Свечение', [0, 2, 0.1], [1, 1, 1, 1], 'Камера'],
  ['flare', 'Блики и лучи у огней', ['нет', 'есть'], [0, 0, 1, 1], 'Камера'],
  ['mblur', 'Размытие в движении', ['нет', 'есть'], [0, 0, 0, 1], 'Камера'],
  ['film', 'Плёнка', ['нет', 'слайд', 'осень', 'лёд', 'открытка', 'проявка', 'ч/б', 'нуар'], [0, 0, 0, 0], 'Камера'],
  ['lens', 'Зерно и виньетка', [0, 1, 0.1], [0.3, 0.3, 0.4, 0.6], 'Камера'],
  ['ev', 'Экспозиция', [-2, 2, 0.1], [0, 0, 0, 0], 'Камера'],
  ['sat', 'Насыщенность', [0.4, 1.6, 0.05], [1, 1, 1, 1], 'Камера'],
  ['con', 'Контраст', [0.7, 1.3, 0.05], [1, 1, 1, 1], 'Камера'],
  ['warm', 'Теплота', [-1, 1, 0.1], [0, 0, 0, 0], 'Камера'],
  ['fov', 'Угол обзора', [0.75, 1.4, 0.05], [1, 1, 1, 1], 'Камера'],
  ['fps', 'Предел кадров', ['30', '60', 'нет'], [1, 1, 2, 2], 'Картинка'],
  ['sens', 'Скорость взгляда', [0.3, 3, 0.1], [1, 1, 1, 1], 'Камера'],
  ['inv', 'Осмотр на телефоне', ['за пальцем', 'наоборот'], [0, 0, 0, 0], 'Камера'],
];

if (cityGraphics) {
  const off = new Set(['clouds', 'bloom', 'flare', 'shafts', 'refl', 'lens']);
  for (const [key, , , values] of graphicsSettingDefs) if (off.has(key)) values.fill(0);
}

graphicsSettingDefs.sort((a, b) => graphicsSettingGroups.indexOf(a[4]) - graphicsSettingGroups.indexOf(b[4]));

export const qualityLevelNames = ['лёгкая', 'средняя', 'высокая', 'кино'];

export const deviceModeFlags = {
  lite: () => false,
  mid: () => false,
};

export const gs: GraphicsSettings = {};

let userSettings: Record<string, number> = {};

const saveUserSettings = () => {
  try {
    if (Object.keys(userSettings).length) {
      localStorage.setItem('spbgs', JSON.stringify(userSettings));
    } else {
      localStorage.removeItem('spbgs');
    }
  } catch {}
};

const isValidSetting = (definition: GraphicsSettingDef, candidate: unknown): candidate is number =>
  typeof candidate == 'number' &&
  isFinite(candidate) &&
  (typeof definition[2][0] == 'string'
    ? Number.isInteger(candidate) && candidate >= 0 && candidate < definition[2].length
    : candidate >= (definition[2][0] as number) && candidate <= (definition[2][1] as number));

export const settingDependencies: Record<string, [parent: string, level: number, note: string]> = {
  ups: ['aa', 2, 'работает с временным сглаживанием'],
};

export const heavySettingThresholds: Record<string, number> = {
  res: 1,
  shadow: 3,
  ao: 2,
  gi: 2,
  shafts: 2,
  refl: 2,
  clouds: 1,
  trees: 2,
  mat: 2,
};

export function applyLevelDefaults(level: number) {
  for (const definition of graphicsSettingDefs) {
    gs[definition[0]] = isValidSetting(definition, userSettings[definition[0]]) ? userSettings[definition[0]] : definition[3][level];
  }
}

const nativePixelRatio = () => devicePixelRatio || 1;

export const renderPixelRatio = () => userSettings.res ?? Math.min(nativePixelRatio(), gs.res);

export function setSetting(key: string, chosen: number, level: number) {
  const definition = graphicsSettingDefs.find((candidate) => candidate[0] == key);
  if (!definition || !isValidSetting(definition, chosen)) {
    return false;
  }
  if (chosen === (key == 'res' ? Math.min(nativePixelRatio(), definition[3][level]) : definition[3][level])) {
    delete userSettings[key];
  } else {
    userSettings[key] = chosen;
  }
  gs[key] = userSettings[key] ?? definition[3][level];
  saveUserSettings();
  return true;
}

export const isUserChanged = (key: string) => userSettings[key] !== undefined;

export function resetSetting(key: string, level: number) {
  delete userSettings[key];
  saveUserSettings();
  applyLevelDefaults(level);
}

export function resetAllSettings(level: number) {
  userSettings = {};
  saveUserSettings();
  applyLevelDefaults(level);
}

export function resetQualitySettings(level: number) {
  for (const definition of graphicsSettingDefs) {
    if (definition[3].some((preset: number) => preset !== definition[3][0])) {
      delete userSettings[definition[0]];
    }
  }
  saveUserSettings();
  applyLevelDefaults(level);
}

const sanitizeSettings = (raw: Record<string, unknown> | null) => {
  const clean: Record<string, number> = {};
  if (raw && typeof raw == 'object') {
    for (const definition of graphicsSettingDefs) {
      if (isValidSetting(definition, raw[definition[0]])) {
        clean[definition[0]] = raw[definition[0]] as number;
      }
    }
  }
  return clean;
};

try {
  userSettings = sanitizeSettings(JSON.parse(localStorage.getItem('spbgs')!));
} catch {}

{
  const query = new URLSearchParams(location.search).get('gs');
  if (query) {
    const parsed: Record<string, number> = {};
    for (const pair of query.split(',')) {
      const [key, text] = pair.split(':');
      parsed[key] = +text;
    }
    userSettings = sanitizeSettings(parsed);
  }
}

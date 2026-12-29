// @ts-nocheck
/** действия города, которые можно запретить целиком: какой клавишей и какими кнопками они вызываются */
const KEYS = {
  KeyZ: 'car',
  KeyG: 'walk',
  KeyF: 'fly',
  KeyB: 'boat',
  KeyK: 'roof',
  KeyM: 'map',
  KeyT: 'time',
  KeyR: 'weather',
  KeyU: 'flood',
  KeyN: 'bridge',
  KeyY: 'salute',
  KeyL: 'labels',
  KeyV: 'sound',
  KeyH: 'hide',
  KeyO: 'graphics',
  Backspace: 'road',
  Slash: 'search',
  Enter: 'search',
};

const BUTTONS = {
  '#mm [data-m=car]': 'car',
  '#mm [data-m=walk]': 'walk',
  '#mm [data-m=fly]': 'fly',
  '#mm [data-m=boat]': 'boat',
  '#mm [data-m=roof]': 'roof',
  '#mt': 'time',
  '#mw': 'weather',
  '#mv': 'events',
  '#s': 'search',
  '#gr': 'return',
  '#edge': 'jump',
  '#road': 'road',
  '#metro': 'metro',
  '#note': 'finds',
};

/** какое действие вызывает клавиша; в машине L меняет вид, а не подписи */
export const actionOfKey = (keyCode: string, mode: string) => (keyCode == 'KeyL' && mode == 'car' ? undefined : KEYS[keyCode]);

/** прячет кнопки запрещённых действий, что бы их ни пыталось показать */
export function hideForbiddenButtons(isAllowed) {
  const forbidden = Object.keys(BUTTONS).filter((selector) => !isAllowed(BUTTONS[selector]));
  if (!forbidden.length) {
    return;
  }
  const style = document.createElement('style');
  style.textContent = `:is(${forbidden.join()}){display:none!important}`;
  document.head.append(style);
}

/** убирает из подсказки клавиши запрещённых действий */
export const keepAllowedHints = (hint: string, mode: string, isAllowed) =>
  hint
    .split(/,\s+(?=[^,]*—)/)
    .filter((part: string) => {
      const action = actionOfKey('Key' + part.split(/\s/)[0], mode);
      return !action || isAllowed(action, mode);
    })
    .join(', ');

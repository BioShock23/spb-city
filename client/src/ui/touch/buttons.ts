import { STYLE } from './style.ts';

type ButtonName = 'fire' | 'sight' | 'load' | 'low' | 'swap' | 'hbr' | 'view';

/** кнопки на экране телефона */
export type TouchButtons = Record<ButtonName, HTMLButtonElement>;

export const HANDS = '<svg viewBox="0 0 24 24"><path d="M7 11V6.500a1.500 1.500 0 0 1 3 0V10V4.500a1.500 1.500 0 0 1 3 0V10V5.500a1.500 1.500 0 0 1 3 0V11V8a1.500 1.500 0 0 1 3 0v6.500a6.500 6.500 0 0 1-6.500 6.500c-2.500 0-4-1-5.200-3L4 13.500a1.500 1.500 0 0 1 2.500-1.500z"/></svg>';
const stroke = (path: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
export const LOW = stroke('<circle cx="9" cy="5.500" r="2.200"/><path d="M9 9.500l1 5h5.500v5.500M10 14.500L7 20H4M9.500 11h5"/>');
/** Сойти с самоката. */
export const HOP_OFF = stroke('<path d="M8 4h4l3 12M4 19h9"/><circle cx="5" cy="19" r="1.800"/><circle cx="16" cy="19" r="1.800"/><path d="M19 4v7M16.500 8.500L19 11l2.500-2.500"/>');
const BUTTONS: Record<ButtonName, string[]> = {
  fire: ['Огонь', '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2c2.200 1.800 3.500 4.200 3.500 7v1h-7V9c0-2.800 1.300-5.200 3.500-7zM8.500 11.500h7V19h-7zM7.500 20.500h9V22h-9z"/></svg>'],
  sight: ['Целиться', stroke('<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>')],
  load: ['Перезарядить', stroke('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15"/>')],
  low: ['Присесть', LOW],
  swap: ['Сменить оружие', ''],
  hbr: ['Ручник', 'Ручник'],
  view: ['Сменить вид', stroke('<path d="M3 8.500h3.500L8 6h8l1.500 2.500H21V19H3z"/><circle cx="12" cy="13.500" r="3.200"/>')],
};

const create = (id: ButtonName) => {
  const [title, html] = BUTTONS[id];
  const button = Object.assign(document.createElement('button'), { id, className: 'p ped', innerHTML: html });
  button.setAttribute('aria-label', title);
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  return button;
};

export const addButtons = () => {
  const buttons = Object.fromEntries(Object.keys(BUTTONS).map((id) => [id, create(id as ButtonName)])) as TouchButtons;
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.getElementById('hrn')!.after(...Object.values(buttons));
  return buttons;
};

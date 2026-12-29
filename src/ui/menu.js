import { cityEnabled } from '../engine/shared/driving/enabled.js';
import { addVehicleMenu } from '../engine/page/driving/garage.js';
import { listKeys } from './menu/hints.js';
import { listenKeyboard } from './menu/keyboard.js';
import { buildLayout, find, renderKeys } from './menu/layout.js';
import { createPanel } from './menu/panel.js';
import { listenPointer } from './menu/pointer.js';

const CITY_OFFER = ['Город в твоих руках', 'катер, полёт, шторм, ночь'];
const BATTLE_OFFER = ['Меню', 'карта, звук, выход в город'];

export const startMenu = (game, { allows = () => true } = {}) => {
  if (cityEnabled && allows('vehicle')) addVehicleMenu(game);
  if (!matchMedia('(pointer:fine)').matches) return;
  const [canvas, search, hint] = [find('#c'), find('#q'), find('#hint')];
  const { legend, tips, more } = buildLayout(allows('events') ? CITY_OFFER : BATTLE_OFFER);
  const panel = createPanel({ canvas, search, more });

  const update = () => {
    const keys = listKeys(hint.textContent, game.mode, allows);
    renderKeys(legend, keys.legend);
    renderKeys(tips, keys.tips);
  };
  new MutationObserver(update).observe(hint, { childList: true, characterData: true, subtree: true });
  update();

  listenPointer(panel, more);
  listenKeyboard(panel, allows('search') ? search : null);
  const { open, close, isOpen } = panel;
  return { open, close, isOpen };
};

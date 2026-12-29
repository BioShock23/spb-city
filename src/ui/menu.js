import { cityEnabled } from '../engine/shared/driving/enabled.js';
import { addVehicleMenu } from '../engine/page/driving/garage.js';
import { listKeys } from './menu/hints.js';
import { listenKeyboard } from './menu/keyboard.js';
import { buildLayout, find, renderKeys } from './menu/layout.js';
import { createPanel } from './menu/panel.js';
import { listenPointer } from './menu/pointer.js';

export const startMenu = (game, { battle = false } = {}) => {
  if (cityEnabled) addVehicleMenu(game);
  if (!matchMedia('(pointer:fine)').matches) return;
  const [canvas, search, hint] = [find('#c'), find('#q'), find('#hint')];
  const { legend, tips, more } = buildLayout({ battle });
  const panel = createPanel({ canvas, search, more });

  const update = () => {
    const keys = listKeys(hint.textContent, game.mode, { battle });
    renderKeys(legend, keys.legend);
    renderKeys(tips, keys.tips);
  };
  new MutationObserver(update).observe(hint, { childList: true, characterData: true, subtree: true });
  update();

  listenPointer(panel, more);
  listenKeyboard(panel, search, { searchable: !battle });
  const { open, close, isOpen } = panel;
  return { open, close, isOpen };
};

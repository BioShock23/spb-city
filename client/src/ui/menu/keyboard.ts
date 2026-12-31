import { race } from '../../engine/page/race/mode.ts';
import { find } from './layout.ts';
import type { Panel } from './panel.ts';

const ESCAPE_PAUSE = 300;

/** search: поле поиска или null, если искать нельзя. */
export const listenKeyboard = ({ open, close, isOpen, available, openedAt }: Panel, search: HTMLInputElement | null) => {
  const take = (event: KeyboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const toggle = (event: KeyboardEvent) => {
    take(event);
    if (event.repeat) return;
    if (isOpen()) close({ resume: true });
    else open();
  };

  const escape = (event: KeyboardEvent) => {
    take(event);
    if (!isOpen()) open();
    else if (performance.now() - openedAt() > ESCAPE_PAUSE) close();
  };

  const startSearch = (event: KeyboardEvent) => {
    take(event);
    open();
    search!.focus();
  };

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !(isOpen() || available())) return;
    const { code, target } = event;
    const typing = target === search || (race.enabled && (target as Element)?.tagName === 'INPUT');
    if (typing && code === 'Enter' && find('#res button')) setTimeout(() => close({ resume: true }));
    if (code === 'Tab') toggle(event);
    else if (code === 'Escape' && !typing) escape(event);
    else if (search && (code === 'Slash' || code === 'Enter') && !typing && !(target as Element).closest?.('button')) startSearch(event);
  }, true);
};

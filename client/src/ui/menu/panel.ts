import { OVERLAYS } from './style.ts';

export type Panel = ReturnType<typeof createPanel>;

/** Открытие и закрытие меню вместе с захватом курсора. */
export const createPanel = ({ canvas, search, more }: { canvas: HTMLCanvasElement; search: HTMLInputElement; more: HTMLElement }) => {
  const { body } = document;
  let openedAt = 0;

  const isOpen = () => body.classList.contains('menu');
  const available = () => body.classList.contains('play') && !body.matches(OVERLAYS);
  const lock = () => canvas.requestPointerLock?.()?.catch?.(() => {});

  const open = () => {
    if (isOpen() || !available()) return;
    openedAt = performance.now();
    body.classList.add('menu');
    more.classList.remove('new');
    if (document.pointerLockElement) document.exitPointerLock();
  };

  const close = ({ resume = false } = {}) => {
    if (!isOpen()) return;
    body.classList.remove('menu');
    search.blur();
    if (resume) lock();
  };

  return { open, close, isOpen, available, lock, openedAt: () => openedAt };
};

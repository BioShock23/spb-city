import type { PressedKeys } from '../../engine/page/player/placement.ts';

const hold = (event: Event) => {
  if (!document.body.classList.contains('dead') || (event as KeyboardEvent).code === 'Escape' || (event as KeyboardEvent).metaKey || (event as KeyboardEvent).ctrlKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
};

/** Пока игрок мёртв, игра не получает клавиш и нажатий. */
export const holdControlsOfDead = () => {
  for (const type of ['keydown', 'mousedown', 'wheel']) addEventListener(type, hold, { capture: true, passive: false });
  addEventListener('pointerdown', (event) => event.pointerType !== 'mouse' && hold(event), true);
};

export const releaseKeys = (keys: PressedKeys) => {
  for (const key of Object.keys(keys)) keys[key] = false;
};

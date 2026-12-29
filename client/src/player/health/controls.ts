// @ts-nocheck
const hold = (event: PointerEvent) => {
  if (!document.body.classList.contains('dead') || event.code === 'Escape' || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
};

/** Пока игрок мёртв, игра не получает клавиш и нажатий. */
export const holdControlsOfDead = () => {
  for (const type of ['keydown', 'mousedown', 'wheel']) addEventListener(type, hold, { capture: true, passive: false });
  addEventListener('pointerdown', (event) => event.pointerType !== 'mouse' && hold(event), true);
};

export const releaseKeys = (keys) => {
  for (const key of Object.keys(keys)) keys[key] = false;
};

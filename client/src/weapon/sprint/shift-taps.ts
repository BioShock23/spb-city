// @ts-nocheck
const DOUBLE_TAP = 320;
const isShift = (code: string) => code === 'ShiftLeft' || code === 'ShiftRight';

/** Следит за Shift: doubled остаётся true, пока после двойного нажатия держат клавишу. */
export const createShiftTaps = () => {
  const held = new Set();
  let [touchedAt, doubled] = [-Infinity, false];
  const forget = () => (doubled = false);

  addEventListener('keydown', ({ code, repeat }) => {
    if (repeat || !isShift(code)) return;
    const now = performance.now();
    held.add(code);
    doubled ||= now - touchedAt < DOUBLE_TAP;
    touchedAt = now;
  }, true);
  addEventListener('keyup', ({ code }) => {
    if (!held.delete(code)) return;
    touchedAt = performance.now();
    if (!held.size) forget();
  }, true);
  addEventListener('blur', () => {
    held.clear();
    forget();
  });

  return {
    forget,
    get doubled() {
      return doubled;
    },
  };
};

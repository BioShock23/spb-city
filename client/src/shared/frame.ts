// @ts-nocheck
/** Вызывает step каждый кадр. Кто подписался раньше, тот раньше и сработает. */
export const everyFrame = (step) => {
  const frame = (now) => {
    requestAnimationFrame(frame);
    step(now);
  };
  requestAnimationFrame(frame);
};

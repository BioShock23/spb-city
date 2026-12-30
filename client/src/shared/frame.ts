/** Вызывает step каждый кадр. Кто подписался раньше, тот раньше и сработает. */
export const everyFrame = (step: (now: number) => void) => {
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    step(now);
  };
  requestAnimationFrame(frame);
};

// @ts-nocheck
import { press } from './press.ts';

const REPEAT = 0.12;

/** Кнопка огня: палец держит спуск и, скользя, поворачивает взгляд. */
export const createTrigger = (button, weapon, look) => {
  const { state } = weapon;
  let finger = null;

  const release = () => {
    if (!finger) return;
    finger = null;
    weapon.release();
  };

  press(button, ({ pointerId, clientX, clientY }) => {
    finger = { id: pointerId, x: clientX, y: clientY };
    button.setPointerCapture(pointerId);
    weapon.pull();
  });
  button.addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
    if (finger?.id !== pointerId) return;
    look(clientX - finger.x, clientY - finger.y);
    Object.assign(finger, { x: clientX, y: clientY });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    button.addEventListener(type, ({ pointerId }) => finger?.id === pointerId && release());
  addEventListener('blur', release);

  return {
    release,
    repeat(loaded: number) {
      if (finger && !state.trigger && !state.reload && loaded > 0 && state.cooldown < -REPEAT) weapon.pull();
    },
  };
};

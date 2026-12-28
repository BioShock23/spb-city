import { addButtons } from './touch/buttons.js';
import { createDisplay } from './touch/display.js';
import { press } from './touch/press.js';
import { createTrigger } from './touch/trigger.js';

const keepPageScale = () => {
  const keep = (event) => event.cancelable && event.preventDefault();
  for (const type of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(type, keep, { passive: false });
};

const nextWeapon = ({ state, weapons }) => {
  const names = Object.keys(weapons);
  return names[names.indexOf(state.name) + 1] ?? state.name;
};

export const startTouch = ({ weapon, look, car }) => {
  const buttons = addButtons();
  if (!matchMedia('(pointer:coarse)').matches) return;
  keepPageScale();

  const { state, ammo } = weapon;
  const stick = document.getElementById('joy');
  const trigger = createTrigger(buttons.fire, weapon, look);
  const display = createDisplay(buttons, weapon);
  press(buttons.sight, () => (state.aiming = !state.aiming));
  press(buttons.load, weapon.reload);
  press(buttons.swap, () => weapon.select(nextWeapon(weapon)));
  press(buttons.view, () => car.nextView());

  const frame = () => {
    requestAnimationFrame(frame);
    const usable = stick.classList.contains('on') && weapon.usable();
    const armed = Boolean(usable && state.name);
    const rounds = ammo[state.name] ?? {};
    display({ usable, armed, rounds });
    if (armed) trigger.repeat(rounds.loaded);
    else trigger.release();
  };
  requestAnimationFrame(frame);
};

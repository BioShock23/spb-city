import { everyFrame } from '../shared/frame.js';
import { createDisplay } from './touch/display.js';
import { press } from './touch/press.js';
import { createTrigger } from './touch/trigger.js';

const nextWeapon = ({ state, owned }) => {
  const names = owned();
  return names[names.indexOf(state.name) + 1] ?? state.name;
};

export const startTouch = ({ buttons, weapon, footwork, look, car }) => {
  if (!matchMedia('(pointer:coarse)').matches) return;

  const { state, ammo } = weapon;
  const stick = document.getElementById('joy');
  const trigger = createTrigger(buttons.fire, weapon, look);
  const display = createDisplay(buttons, weapon);
  press(buttons.sight, () => (state.aiming = !state.aiming));
  press(buttons.load, weapon.reload);
  press(buttons.swap, () => weapon.select(nextWeapon(weapon)));
  press(buttons.low, () => footwork?.press());
  press(buttons.view, () => car.nextView());

  everyFrame(() => {
    const usable = stick.classList.contains('on') && weapon.usable();
    const armed = Boolean(usable && state.name);
    const rounds = ammo[state.name] ?? {};
    display({ usable, armed, rounds, footwork });
    if (armed) trigger.repeat(rounds.loaded);
    else trigger.release();
  });
};

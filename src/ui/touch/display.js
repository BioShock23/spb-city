import { HANDS } from './buttons.js';

const LOW_AMMO = 0.25;

/** Показывает только полезные сейчас кнопки и патроны на кнопке смены оружия. */
export const createDisplay = (buttons, { state, weapons, icons, owned }) => {
  let shown = '';

  const describe = ({ loaded, reserve }) => {
    const text = `${state.name}/${loaded}/${reserve}`;
    if (text === shown) return;
    shown = text;
    buttons.swap.innerHTML = state.name ? `${icons[state.name]}<b>${loaded}</b><span>${reserve}</span>` : HANDS;
    buttons.swap.classList.toggle('low', Boolean(state.name) && loaded <= weapons[state.name].capacity * LOW_AMMO);
  };

  return ({ usable, armed, rounds }) => {
    const { loaded, reserve } = rounds;
    document.body.classList.toggle('armed', armed);
    buttons.swap.classList.toggle('on', usable && owned().length > 0);
    buttons.fire.classList.toggle('on', armed);
    buttons.sight.classList.toggle('on', armed);
    buttons.sight.classList.toggle('held', armed && state.aiming);
    buttons.load.classList.toggle('on', armed && !state.reload && reserve > 0 && loaded < weapons[state.name].capacity);
    if (usable) describe(rounds);
  };
};

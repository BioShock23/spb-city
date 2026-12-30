import { HANDS, HOP_OFF, LOW } from './buttons.ts';
import type { Footwork } from '../../player/footwork.ts';
import type { Gun } from '../../weapon/index.ts';
import type { Rounds } from '../../weapon/magazine.ts';
import type { TouchButtons } from './buttons.ts';

interface Shown {
  usable: boolean;
  armed: boolean;
  /** без оружия в руках пусто */
  rounds: Rounds;
  footwork?: Pick<Footwork, 'able' | 'stance'> | null;
}

const LOW_AMMO = 0.25;

/** Показывает только полезные сейчас кнопки и патроны на кнопке смены оружия. */
export const createDisplay = (buttons: TouchButtons, { state, weapons, icons, owned }: Pick<Gun, 'state' | 'weapons' | 'icons' | 'owned'>) => {
  let shown = '';
  let onWheels = false;

  /** На самокате кнопка приседа сходит с него. */
  const relabel = (riding: boolean) => {
    if (riding === onWheels) return;
    onWheels = riding;
    buttons.low.innerHTML = riding ? HOP_OFF : LOW;
    buttons.low.setAttribute('aria-label', riding ? 'Сойти с самоката' : 'Присесть');
  };

  const describe = ({ loaded, reserve }: Rounds) => {
    const text = `${state.name}/${loaded}/${reserve}`;
    if (text === shown) return;
    shown = text;
    buttons.swap.innerHTML = state.name ? `${icons[state.name]}<b>${loaded}</b><span>${reserve}</span>` : HANDS;
    buttons.swap.classList.toggle('low', Boolean(state.name) && loaded <= weapons[state.name!].capacity * LOW_AMMO);
  };

  return ({ usable, armed, rounds, footwork }: Shown) => {
    const { loaded, reserve } = rounds;
    const riding = footwork?.stance === 'ride';
    relabel(riding);
    document.body.classList.toggle('armed', armed);
    buttons.swap.classList.toggle('on', usable && owned().length > 0);
    buttons.fire.classList.toggle('on', armed);
    buttons.sight.classList.toggle('on', armed && !riding);
    buttons.sight.classList.toggle('held', armed && state.aiming);
    buttons.load.classList.toggle('on', armed && !state.reload && reserve > 0 && loaded < weapons[state.name!].capacity);
    buttons.low.classList.toggle('on', Boolean(usable && footwork?.able));
    buttons.low.classList.toggle('held', Boolean(footwork) && !riding && footwork!.stance !== 'stand');
    if (usable) describe(rounds);
  };
};

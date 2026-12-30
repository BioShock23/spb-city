import { everyFrame } from '../shared/frame.ts';
import { createDisplay } from './touch/display.ts';
import { press } from './touch/press.ts';
import { createTrigger } from './touch/trigger.ts';
import type { Car } from '../car/index.ts';
import type { Footwork } from '../player/footwork.ts';
import type { Gun } from '../weapon/index.ts';
import type { Rounds } from '../weapon/magazine.ts';
import type { TouchButtons } from './touch/buttons.ts';

interface TouchParts {
  buttons: TouchButtons;
  weapon: Gun;
  footwork?: Footwork | null;
  /** поворот взгляда на столько точек экрана */
  look: (dx: number, dy: number) => void;
  car: Pick<Car, 'nextView'>;
}

const nextWeapon = ({ state, owned }: Gun) => {
  const names = owned();
  return names[names.indexOf(state.name!) + 1] ?? state.name;
};

export const startTouch = ({ buttons, weapon, footwork, look, car }: TouchParts) => {
  if (!matchMedia('(pointer:coarse)').matches) return;

  const { state, ammo } = weapon;
  const stick = document.getElementById('joy')!;
  const trigger = createTrigger(buttons.fire, weapon, look);
  const display = createDisplay(buttons, weapon);
  press(buttons.sight, () => (state.aiming = !state.aiming));
  press(buttons.load, weapon.reload);
  press(buttons.swap, () => weapon.select(nextWeapon(weapon)!));
  press(buttons.low, () => footwork?.press());
  press(buttons.view, () => car.nextView());

  everyFrame(() => {
    const usable = stick.classList.contains('on') && weapon.usable();
    const armed = Boolean(usable && state.name);
    const rounds = (ammo[state.name!] ?? {}) as Rounds;
    display({ usable, armed, rounds, footwork });
    if (armed) trigger.repeat(rounds.loaded);
    else trigger.release();
  });
};

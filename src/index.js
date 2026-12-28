import gunModels from 'gun-models';

import { createCrashSound } from './car/crash-sound.js';
import { startCrash } from './car/crash.js';
import { startCar } from './car/index.js';
import { createCarSound } from './car/sound.js';
import { createHooks } from './engine-hooks.js';
import { createPeople } from './people/index.js';
import { holdControlsOfDead } from './player/health/controls.js';
import { startHealth } from './player/health.js';
import { createChase } from './police/chase/index.js';
import { startPolice } from './police/index.js';
import { startMenu } from './ui/menu.js';
import { addButtons } from './ui/touch/buttons.js';
import { keepPageScale } from './ui/touch/page-scale.js';
import { startTouch } from './ui/touch.js';
import { startWeapon } from './weapon/index.js';
import { createPools } from './world/pools.js';

let buttons;

/** До движка: он ищет наши кнопки на странице, а погибший не должен управлять игрой раньше остальных обработчиков. */
const prepare = () => {
  holdControlsOfDead();
  keepPageScale();
  buttons = addButtons();
};

const start = (game, { crowd, look }) => {
  let car;
  let police;
  const pools = createPools(game);
  const people = createPeople(game, { pools, crowd, car: () => car?.car });
  const crash = startCrash({ game, people, createCrashSound });
  car = startCar({ game, people, crash, createCarSound });
  const health = startHealth(game);
  startMenu(game);
  const weapon = startWeapon(game, { people, gunModels, witness: (men, scared) => police.witness(men, scared) });
  if (weapon) {
    police = startPolice(game, { weapon, health, createChase: (parts) => createChase({ ...parts, crash }) });
    startTouch({ buttons, weapon, look, car });
  }
  const drawWorld = (kit) => {
    pools.draw(kit);
    weapon?.draw(kit);
  };
  return { car, crash, drawWorld, health, people, police, weapon };
};

window.__game = createHooks({ prepare, start });

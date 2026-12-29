import { everyFrame } from '../shared/frame.js';
import { createHud } from './hud.js';
import { drawPolice } from './map.js';
import { createPatrol } from './patrol.js';
import { SCREENS } from './screens.js';
import { createSight } from './sight.js';
import { createSuspect } from './suspect.js';
import { createWanted } from './wanted.js';

const FRESH_DEATH = 1.6;

export const startPolice = (game, { weapon, health, createChase }) => {
  const wanted = createWanted();
  const hud = createHud();
  const suspect = createSuspect(game, health);
  const sight = createSight(game, weapon.world);
  const chase = createChase({ game, sees: sight.seesPlayer, onScreen: sight.onScreen, wanted });
  const patrol = createPatrol({ game, weapon, health, wanted, suspect, sight, onWound: hud.struck });
  const { state } = wanted;

  const forgetDead = () => {
    const { dead } = health.state;
    if (!dead || dead >= FRESH_DEATH || !(state.level || chase.active || patrol.deployed)) return;
    wanted.clear();
    patrol.dismiss();
    chase.dismiss();
  };

  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const paused = document.body.matches(SCREENS);
    if (paused) chase.hold();
    if (dt <= 0 || paused) return;
    suspect.measure(dt);
    forgetDead();
    wanted.step(dt);
    hud.show(state, suspect.motion, dt);
    chase.step(dt);
    patrol.step(dt);
  });

  return {
    state,
    cops: patrol.cops,
    field: patrol.field,
    squad: patrol.squad,
    chase,
    lights: chase.lights,
    struck: hud.struck,
    witness(men, scared) {
      if (!suspect.present()) return;
      if (!state.level) patrol.summon();
      for (const man of men) {
        const kind = scared.has(man) ? 'scared' : patrol.has(man) ? 'police' : 'person';
        wanted.crime(kind, suspect.spot());
      }
    },
    drawMap: (canvas, scale, edge) => drawPolice(canvas, game.pl, { cops: patrol.alive(), cars: chase.units.map(({ body }) => body) }, scale, edge),
  };
};

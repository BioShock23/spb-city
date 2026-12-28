import { createHud } from './hud.js';
import { drawCops } from './map.js';
import { createPatrol } from './patrol.js';
import { SCREENS } from './screens.js';
import { createSight } from './sight.js';
import { createSuspect } from './suspect.js';
import { createWanted } from './wanted.js';

const FRESH_DEATH = 1.6;
const NO_CHASE = { units: [], active: false, dismiss() {}, hold() {}, step() {}, lights() {} };

export const startPolice = (game, { weapon, health, createChase = () => NO_CHASE }) => {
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
  const frame = (now) => {
    requestAnimationFrame(frame);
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
  };
  requestAnimationFrame(frame);

  return {
    state,
    cops: patrol.cops,
    field: patrol.field,
    squad: patrol.squad,
    chase,
    lights: chase.lights,
    witness(men, scared) {
      if (!suspect.present()) return;
      if (!state.level) patrol.summon();
      for (const man of men) {
        const kind = scared.has(man) ? 'scared' : patrol.has(man) ? 'police' : 'person';
        wanted.crime(kind, suspect.spot());
      }
    },
    drawMap: (canvas, scale, edge) => drawCops(canvas, game.pl, patrol.alive(), scale, edge),
  };
};

import { everyFrame } from '../shared/frame.js';
import { clamp } from '../shared/math.js';
import { SCREENS } from '../ui/screens.js';
import { releaseKeys } from './health/controls.js';
import { createFallCamera } from './health/fall-camera.js';
import { CRASH, createLife, damage, FALL } from './health/life.js';
import { createRunOver } from './health/run-over.js';
import { createScreen } from './health/screen.js';

const CRASH_PAUSE = 0.5;
const LONGEST_STEP = 0.05;

export const startHealth = (game, { onHurt, crowded = () => false } = {}) => {
  const life = createLife();
  const screen = createScreen();
  const { state } = life;
  let crashed = 0;

  const onFoot = () => game.mode === 'walk' || game.mode === 'roof';
  const vulnerable = () => (onFoot() || game.mode === 'car') && (crowded() || !document.body.matches(SCREENS));

  const hurt = (amount, cause) => {
    if (!vulnerable() || !life.hurt(amount, cause)) return false;
    feel(amount);
    onHurt?.(state.value);
    return true;
  };

  const feel = (amount) => {
    screen.jolt(amount);
    game.pl.shake = Math.max(game.pl.shake || 0, Math.min(0.6, amount / 90));
    game.SN.hit('box', clamp(amount / 60, 0.3, 1));
  };

  const revive = () => {
    if (!vulnerable()) return;
    if (game.mode !== 'walk') game.setMode('walk');
    const { x, y, yaw } = game.pl;
    game.tp(...(game.freeAt(x, y, 0.8) ?? [x, y]), (yaw * 180) / Math.PI);
  };

  const runOver = createRunOver(game, hurt);
  const fallCamera = createFallCamera(game, onFoot);

  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(LONGEST_STEP, (now - previous) / 1000);
    previous = now;
    crashed -= dt;
    runOver.step(dt);
    if (state.dead && !fallCamera.fallen) dispatchEvent(new Event('blur'));
    if (state.dead) releaseKeys(game.keys);
    if (life.step(dt)) revive();
    fallCamera.step(dt, state.dead);
    screen.show(state, dt);
  });

  return {
    state,
    hurt,
    struck(left, cause) {
      const lost = life.drop(left, cause);
      if (lost) feel(lost);
    },
    land: (speed) => hurt(damage(speed, FALL), 'Падение с высоты'),
    crash(speed) {
      if (crashed <= 0 && hurt(damage(speed, CRASH), 'Авария')) crashed = CRASH_PAUSE;
    },
    camera: fallCamera.apply,
  };
};

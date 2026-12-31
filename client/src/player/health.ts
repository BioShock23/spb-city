import { everyFrame } from '../shared/frame.ts';
import { clamp } from '../shared/math.ts';
import { SCREENS } from '../ui/screens.ts';
import { releaseKeys } from './health/controls.ts';
import { createFallCamera } from './health/fall-camera.ts';
import { CRASH, createLife, damage, FALL } from './health/life.ts';
import { createRunOver } from './health/run-over.ts';
import { createScreen } from './health/screen.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Vec2 } from '../engine/shared/math/vec3.ts';

export type Health = ReturnType<typeof startHealth>;

interface HealthOptions {
  /** после каждой раны: сколько осталось */
  onHurt?: (left: number) => void;
  /** есть ли в игре другие игроки */
  crowded?: () => boolean;
  mortal?: boolean;
}

const CRASH_PAUSE = 0.5;
const LONGEST_STEP = 0.05;

/** mortal: идёт бой, здоровье само не растёт, а после смерти остаётся state.out и управление не возвращается. */
export const startHealth = (game: Game, { onHurt, crowded = () => false, mortal = false }: HealthOptions = {}) => {
  const life = createLife({ mortal });
  const screen = createScreen();
  const { state } = life;
  let crashed = 0;

  const onFoot = () => game.mode === 'walk' || game.mode === 'roof';
  const vulnerable = () => (onFoot() || game.mode === 'car' || (game.mode === 'fly' && !!game.player.jet)) && (mortal || crowded() || !document.body.matches(SCREENS));

  const hurt = (amount: number, cause: string) => {
    if (!vulnerable() || !life.hurt(amount, cause)) return false;
    feel(amount);
    onHurt?.(state.value);
    return true;
  };

  const feel = (amount: number) => {
    screen.jolt(amount);
    game.player.shake = Math.max(game.player.shake || 0, Math.min(0.6, amount / 90));
    game.citySound.hit('box', clamp(amount / 60, 0.3, 1));
  };

  const revive = () => {
    if (!vulnerable()) return;
    if (game.mode !== 'walk') game.setMode('walk');
    const { x, y, yaw } = game.player;
    game.placePlayer(...((game.freeAt(x, y, 0.8) ?? [x, y]) as Vec2), (yaw * 180) / Math.PI);
  };

  const runOver = createRunOver(game, hurt);
  const fallCamera = createFallCamera(game, onFoot);

  let previous = performance.now();
  everyFrame((now: number) => {
    const dt = Math.min(LONGEST_STEP, (now - previous) / 1000);
    previous = now;
    crashed -= dt;
    runOver.step(dt);
    if (state.dead && !fallCamera.fallen) dispatchEvent(new Event('blur'));
    if (state.dead || state.out) releaseKeys(game.keys);
    if (life.step(dt)) revive();
    fallCamera.step(dt, state.dead || state.out);
    screen.show(state, dt);
  });

  return {
    state,
    hurt,
    /** soft: здоровье уходит понемногу, без толчка и звука. */
    struck(left: number, cause: string, { soft = false } = {}) {
      const lost = life.drop(left, cause);
      if (lost && soft && left) screen.ache();
      else if (lost) feel(lost);
    },
    heal: life.heal,
    /** Начало боя: здоровье полное, прошлая смерть забыта. */
    reset: life.reset,
    /** Пока on, падения и аварии не ранят. */
    protect: (on: boolean) => (state.safe = on),
    land: (speed: number) => hurt(damage(speed, FALL), 'Падение с высоты'),
    crash(speed: number) {
      if (crashed <= 0 && hurt(damage(speed, CRASH), 'Авария')) crashed = CRASH_PAUSE;
    },
    camera: fallCamera.apply,
  };
};

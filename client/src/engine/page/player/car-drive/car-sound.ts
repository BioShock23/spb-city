import { hooks } from '../../../../game.ts';
import { createBuiltinSound } from './builtin-sound.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';

export type CarSound = ReturnType<typeof createCarSound>;

/** звук машины и сигнал */
export function createCarSound({ game, car }: { game: CarGame; car: PlayerCar }) {
  const { playBumpThud, playBlinkerClick } = createBuiltinSound({ game, car });
  let hornTime = 0;
  const update = (dt: number) =>
    hooks.car.sound(car, dt, hornTime > 0, {
      audioContext: game.getAudioContext(),
      out: game.out(),
      on: game.isSoundOn(),
    });
  const honk = (isLongPress: Flag) => {
    hornTime = isLongPress ? 9 : Math.min(hornTime, 0.12);
  };
  const step = (dt: number) => {
    if (hornTime > 0) {
      hornTime -= dt;
    }
    if (car.on) {
      update(dt);
    }
  };
  return { update, honk, step, playBumpThud, playBlinkerClick };
}

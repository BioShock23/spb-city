import { clamp } from '../shared/math.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { PlayerCar } from '../engine/page/player/car-drive.ts';
import type { CarState } from '../engine/page/player/car-drive/state.ts';
import type { DriveState } from '../engine/shared/driving/drive.ts';
import type { CarSound, createCarSound } from './sound.ts';

interface VoiceParts {
  game: Pick<Game, 'sharedUniforms'>;
  state: Omit<DriveState, 'kick'>;
  createCarSound: typeof createCarSound;
}

/** звук города: куда играть и включён ли он */
export interface SoundOut {
  audioContext?: AudioContext | null;
  out?: AudioNode | null;
  on: unknown;
}

const { abs, hypot, max } = Math;

/** Передаёт состояние машины её звуку. Сам звук создаётся, когда браузер впервые разрешил играть. */
export const createCarVoice = ({ game, state, createCarSound }: VoiceParts) => {
  let sound: CarSound | null = null;
  let handbrake = false;

  const describe = (car: CarState, honk: boolean, inside: boolean) => {
    const { slipRear, slipFront, spin } = state;
    const slide = max(slipFront, handbrake ? slipRear / 0.6 : clamp((abs(car.sideSpeed) - 2.2) / 3, 0, 1));
    return { rpm: car.rpm, load: car.throttle, speed: hypot(car.speed, car.sideSpeed), slide, spin, braking: car.isBraking > 0, wet: game.sharedUniforms.uWet.value, honk, inside };
  };

  return {
    holdHandbrake(held: boolean) {
      if (held && !handbrake) sound?.handbrake();
      handbrake = held;
    },
    play(vehicle: Pick<PlayerCar, 'on' | 'carState'>, dt: number, { honk, inside }: { honk: boolean; inside: boolean }, { audioContext: ac, out, on }: SoundOut) {
      if (on && ac) sound ??= createCarSound(ac, out || ac.destination);
      if (!vehicle.on) sound?.stop();
      if (!dt || !on || !ac || !vehicle.on) {
        sound?.mute();
        state.events.length = 0;
        return;
      }
      sound!.start();
      for (const event of state.events.splice(0)) sound!.shift(event);
      sound!.update(describe(vehicle.carState, honk, inside));
    },
  };
};

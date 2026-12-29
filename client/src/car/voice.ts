// @ts-nocheck
import { clamp } from '../shared/math.ts';

const { abs, hypot, max } = Math;

/** Передаёт состояние машины её звуку. Сам звук создаётся, когда браузер впервые разрешил играть. */
export const createCarVoice = ({ game, state, createCarSound }) => {
  let sound = null;
  let handbrake = false;

  const describe = (car, honk, inside) => {
    const { slipRear, slipFront, spin } = state;
    const slide = max(slipFront, handbrake ? slipRear / 0.6 : clamp((abs(car.sideSpeed) - 2.2) / 3, 0, 1));
    return { rpm: car.rpm, load: car.throttle, speed: hypot(car.speed, car.sideSpeed), slide, spin, braking: car.isBraking > 0, wet: game.sharedUniforms.uWet.value, honk, inside };
  };

  return {
    holdHandbrake(held: boolean) {
      if (held && !handbrake) sound?.handbrake();
      handbrake = held;
    },
    play(vehicle, dt, { honk, inside }, { audioContext: ac, out, on }) {
      if (on && ac) sound ??= createCarSound(ac, out || ac.destination);
      if (!vehicle.on) sound?.stop();
      if (!dt || !on || !ac || !vehicle.on) {
        sound?.mute();
        state.events.length = 0;
        return;
      }
      sound.start();
      for (const event of state.events.splice(0)) sound.shift(event);
      sound.update(describe(vehicle.carState, honk, inside));
    },
  };
};

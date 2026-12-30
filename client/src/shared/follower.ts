import { createFixedStep } from './fixed-step.ts';

export type Follower = ReturnType<typeof createFollower>;

const RISE = { frequency: 15, damping: 0.72 };
const FALL = { frequency: 24, damping: 0.9 };

export const createFollower = () => {
  const advance = createFixedStep(1 / 240);
  let [value, speed] = [0, 0];
  return {
    step: (target: number, dt: number) => {
      const { frequency, damping } = target > value ? RISE : FALL;
      advance(dt, (tick: number) => {
        speed += (frequency ** 2 * (target - value) - 2 * damping * frequency * speed) * tick;
        value += speed * tick;
      });
    },
    get value() {
      return value;
    },
  };
};

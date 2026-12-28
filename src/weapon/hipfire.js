import { approach } from '../shared/smoothing.js';

export { MARKS, STYLE } from './crosshair.js';

const CONES = {
  pistol: { stand: 0.034, move: 0.024, air: 0.05, shot: 0.012, limit: 0.036, calm: 5 },
  rifle: { stand: 0.045, move: 0.034, air: 0.06, shot: 0.0075, limit: 0.045, calm: 4.5 },
  shotgun: { stand: 0.07, move: 0.022, air: 0.035, shot: 0.03, limit: 0.03, calm: 3 },
};
const WALK_SPEED = 4.2;
const FASTEST = 1.5;

const follow = (value, target, rate, dt) => value + (target - value) * (approach(dt, rate));

export const createHipfire = () => {
  let [moving, flying, bloom] = [0, 0, 0];
  return {
    cone: (name) => {
      const { stand, move, air } = CONES[name];
      return stand + move * moving + air * flying + bloom;
    },
    step: (name, dt, { speed, air }) => {
      moving = follow(moving, Math.min(FASTEST, speed / WALK_SPEED), 9, dt);
      flying = follow(flying, air ? 1 : 0, air ? 20 : 7, dt);
      bloom = follow(bloom, 0, CONES[name].calm, dt);
    },
    shot: (name) => (bloom = Math.min(CONES[name].limit, bloom + CONES[name].shot)),
    reset: () => (bloom = 0),
  };
};

export const scatter = (cone) => {
  const [reach, angle] = [cone * Math.sqrt(Math.random()), Math.random() * Math.PI * 2];
  return [Math.cos(angle) * reach, Math.sin(angle) * reach];
};

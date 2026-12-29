import { spotOf } from './body.js';

const LYING = {
  iL: undefined, iR: undefined, free: true, aL: [20, 35, 0], aR: [10, 50, 0], eL: 35, eR: 25,
  lL: [4, 9], lR: [-2, 7], kL: 8, kR: 14, tor: [0, 0, 0], head: [0, 12, 0],
};

export const lyingPose = (pose, { sign, amount, buried }) => ({
  ...pose,
  ...LYING,
  tilt: sign * 90 * amount + (pose.tilt || 0) * (1 - amount),
  dy: buried ? -5 : (pose.dy || 0) * (1 - amount) + 0.13 * amount,
});

/** Сцена каждый кадр ставит человека в свою позу: подменяет её позой падения. */
export const overridePose = (state) => {
  const { man } = state;
  const original = Object.getPrototypeOf(man).pose;
  const { y, a } = man;
  state.script = man.p;
  state.apply = () => {
    const [spotX, spotZ] = spotOf(state);
    const [x, z] = state.scene.at(spotX, -spotZ);
    Object.assign(man, { x, y, z, a });
    original.call(man, state.script);
    original.call(man, lyingPose(man.p, state));
  };
  man.pose = () => {
    state.apply();
    return man;
  };
};

import { spotOf } from './body.ts';
import type { Pose } from '../engine/page/people/pose-library.ts';
import type { SceneFallen } from './bodies.ts';

interface Lying {
  /** 1 падает вперёд, -1 назад */
  sign: number;
  amount: number;
  buried?: boolean;
}

const LYING = {
  leftGrip: undefined, rightGrip: undefined, free: true, leftArm: [20, 35, 0], rightArm: [10, 50, 0], leftElbow: 35, rightElbow: 25,
  leftLeg: [4, 9], rightLeg: [-2, 7], leftKnee: 8, rightKnee: 14, torso: [0, 0, 0], head: [0, 12, 0],
};

export const lyingPose = (pose: Pose, { sign, amount, buried }: Lying): Pose => ({
  ...pose,
  ...LYING,
  tilt: sign * 90 * amount + (pose.tilt || 0) * (1 - amount),
  dy: buried ? -5 : (pose.dy || 0) * (1 - amount) + 0.13 * amount,
});

/** Сцена каждый кадр ставит человека в свою позу: подменяет её позой падения. */
export const overridePose = (state: SceneFallen) => {
  const { man } = state;
  const original = Object.getPrototypeOf(man).pose;
  const { y, a } = man;
  state.script = man.currentPose;
  state.apply = () => {
    const [spotX, spotZ] = spotOf(state);
    const [x, z] = state.scene.at(spotX, -spotZ);
    Object.assign(man, { x, y, z, a });
    original.call(man, state.script);
    original.call(man, lyingPose(man.currentPose, state));
  };
  man.pose = () => {
    state.apply();
    return man;
  };
};

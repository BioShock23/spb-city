// @ts-nocheck
import { createFixedStep } from '../shared/fixed-step.ts';
import { PROFILES, PUMP } from './recoil/profiles.ts';
import { createSprings } from './recoil/spring.ts';

const REST_TIME = 0.28;
const AXES = ['back', 'lift', 'side', 'pitch', 'yaw', 'roll'];
const VIEW_AXES = ['pitch', 'yaw', 'roll', 'zoom'];

const vary = (amount: number) => 1 - amount + Math.random() * amount * 2;

const kick = (springs, axes: string[], strength: number, direction: number, spread: number) => {
  for (const axis of axes) springs[axis].push(springs[axis].peak * strength * direction * vary(spread));
};

const pushAll = (springs, reaches) => {
  for (const [axis, reach] of Object.entries(reaches)) springs[axis].push(reach);
};

export const createRecoil = (name: string) => {
  const profile = PROFILES[name];
  const gun = createSprings(AXES, profile);
  const view = createSprings(VIEW_AXES, profile.view);
  const springs = [...Object.values(gun), ...Object.values(view)];
  const advance = createFixedStep(1 / 240);
  let [idle, side] = [REST_TIME, 1];

  /** force: во сколько раз толчок сильнее обычного. */
  const shot = (force = 1) => {
    const strength = (idle >= REST_TIME ? profile.first : profile.burst) * force;
    idle = 0;
    side = Math.random() < 0.7 ? -side : side;
    kick(gun, ['back', 'lift', 'pitch'], strength, 1, 0.12);
    kick(gun, ['side', 'yaw', 'roll'], strength, side, 0.45);
    kick(view, ['pitch', 'zoom'], strength, 1, 0.15);
    kick(view, ['yaw', 'roll'], strength, -side, 0.4);
  };

  const nudge = ({ view: look = {}, ...reaches }) => {
    pushAll(gun, reaches);
    pushAll(view, look);
  };

  return {
    pivot: profile.pivot,
    shot,
    nudge,
    pump: (stage: number) => nudge(PUMP[stage]),
    step: (dt: number) => {
      idle += dt;
      advance(dt, (tick: number) => springs.forEach((spring) => spring.step(tick)));
    },
    shift: () => [gun.side.value, gun.lift.value, gun.back.value],
    turn: () => [gun.pitch.value, gun.yaw.value, gun.roll.value],
    view: () => ({ turn: [view.pitch.value, view.yaw.value, view.roll.value], zoom: view.zoom.value }),
  };
};

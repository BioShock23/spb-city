import { createFixedStep } from '../shared/fixed-step.ts';
import { PROFILES, PUMP } from './recoil/profiles.ts';
import { createSprings } from './recoil/spring.ts';
import type { WeaponName } from './catalog.ts';
import type { GunAxis, ViewAxis } from './recoil/profiles.ts';
import type { Spring } from './recoil/spring.ts';
import type { Nudge } from './reload/plan.ts';

export type Recoil = ReturnType<typeof createRecoil>;

const REST_TIME = 0.28;
const AXES: GunAxis[] = ['back', 'lift', 'side', 'pitch', 'yaw', 'roll'];
const VIEW_AXES: ViewAxis[] = ['pitch', 'yaw', 'roll', 'zoom'];

const vary = (amount: number) => 1 - amount + Math.random() * amount * 2;

const kick = <Axis extends string>(springs: Record<Axis, Spring>, axes: Axis[], strength: number, direction: number, spread: number) => {
  for (const axis of axes) springs[axis].push(springs[axis].peak * strength * direction * vary(spread));
};

const pushAll = (springs: Record<string, Spring>, reaches: Record<string, number>) => {
  for (const [axis, reach] of Object.entries(reaches)) springs[axis].push(reach);
};

export const createRecoil = (name: WeaponName) => {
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

  const nudge = ({ view: look = {}, ...reaches }: Nudge) => {
    pushAll(gun, reaches);
    pushAll(view, look);
  };

  return {
    pivot: profile.pivot,
    shot,
    nudge,
    pump: (stage: keyof typeof PUMP) => nudge(PUMP[stage]),
    step: (dt: number) => {
      idle += dt;
      advance(dt, (tick: number) => springs.forEach((spring) => spring.step(tick)));
    },
    shift: () => [gun.side.value, gun.lift.value, gun.back.value],
    turn: () => [gun.pitch.value, gun.yaw.value, gun.roll.value],
    view: () => ({ turn: [view.pitch.value, view.yaw.value, view.roll.value], zoom: view.zoom.value }),
  };
};

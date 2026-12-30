import { createFixedStep } from '../../shared/fixed-step.ts';
import type { Carried } from '../lean.ts';

/** Оружие вполоборота перед глазами: видно левый бок и верх, приклад остаётся у плеча. */
const LOOK = { at: [0.02, 0, -0.53], turn: [0.16, 0.7, 0.24] };
/** Осматривают одной рукой: левая отпускает рукоять и уходит вниз из кадра. */
export const HAND = { shift: [-0.12, -0.5, 0.12], turn: [0, -0.5, 0] };
/** Частота и затухание. Сначала перекатывается кисть, потом поворачивается ствол, последним доезжает само оружие. */
const RAISE = { at: [11, 0.78], pitch: [13, 0.62], yaw: [12, 0.74], roll: [15, 0.58] };
const LOWER = { at: [17, 0.95], pitch: [18, 0.9], yaw: [19, 0.95], roll: [16, 0.85] };
/** Ниже по пути: оружие проходит дугой, а не по прямой. */
const DIP = 0.05;
/** Насколько оружие поворачивается вслед за курсором. */
const FOLLOW = { pitch: 0.05, yaw: -0.09, roll: -0.05, rate: 7 };
const BREATH = { lift: 0.0022, roll: 0.008, pitch: 0.005 };
const STILL = 0.001;

const createFollower = () => {
  let [value, speed] = [0, 0];
  return {
    pull(goal: number, [frequency, damping]: number[], dt: number) {
      speed += (frequency ** 2 * (goal - value) - 2 * damping * frequency * speed) * dt;
      value += speed * dt;
    },
    settle: () => ([value, speed] = [0, 0]),
    get still() {
      return Math.abs(value) < STILL && Math.abs(speed) < STILL * 10;
    },
    get value() {
      return value;
    },
  };
};

/** Движение оружия при осмотре: с весом, с перелётом и с лёгким дыханием. */
export const createBenchMotion = () => {
  const parts = { at: createFollower(), pitch: createFollower(), yaw: createFollower(), roll: createFollower() };
  const advance = createFixedStep(1 / 240);
  const lean = [0, 0];
  let [time, active] = [0, false];

  return {
    /** cursor: курсор от середины экрана, от -1 до 1. */
    step(dt: number, open: boolean, cursor: number[]) {
      active ||= open;
      if (!active) return;
      time += dt;
      const pace = open ? RAISE : LOWER;
      advance(dt, (tick: number) => {
        for (const [name, part] of Object.entries(parts)) part.pull(Number(open), pace[name as keyof typeof pace], tick);
        for (const i of [0, 1]) lean[i] += ((open ? cursor[i] : 0) - lean[i]) * FOLLOW.rate * tick;
      });
      if (open || !Object.values(parts).every(({ still }) => still)) return;
      for (const part of Object.values(parts)) part.settle();
      [active, time] = [false, 0];
    },
    /** Место оружия: carried, пока его не осматривают, away: насколько дальше от глаз его держать. */
    place(carried: Carried, away = 0) {
      if (!active) return carried;
      const [at, pitch, yaw, roll] = [parts.at.value, parts.pitch.value, parts.yaw.value, parts.roll.value];
      const breath = Math.sin(time * 1.7);
      const between = (from: number, to: number, share: number) => from + (to - from) * share;
      const [x, y, z] = carried.at.map((value: number, i: number) => between(value, LOOK.at[i] - (i === 2 ? away : 0), at));
      return {
        at: [x, y - DIP * 4 * at * (1 - at) + BREATH.lift * breath * at, z],
        turn: [
          between(carried.turn[0], LOOK.turn[0] + FOLLOW.pitch * lean[1] + BREATH.pitch * Math.sin(time * 1.1), pitch),
          between(carried.turn[1], LOOK.turn[1] + FOLLOW.yaw * lean[0], yaw),
          between(carried.turn[2], LOOK.turn[2] + FOLLOW.roll * lean[0] + BREATH.roll * breath, roll),
        ],
      };
    },
  };
};

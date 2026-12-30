import { lerp } from '../../shared/smoothing.ts';
import type { Grip, Pose } from '../../engine/page/people/pose-library.ts';
import type { Body } from './motion.ts';

/** оружие в руках: рукоять в осях груди, куда смотрит ствол от взгляда, в градусах вправо и вверх */
export interface Held {
  at: number[];
  turn: number;
  lift: number;
}

const { cos, PI, sin } = Math;
const DEGREES = 180 / PI;
const TAU = PI * 2;

interface Hold {
  /** точка у плеча, вокруг которой ходит ствол, и сколько от неё до рукояти */
  shoulder: number[];
  reach: number;
  /** насколько грудь развёрнута вправо, чтобы левая рука достала до цевья */
  blade: number;
  /** где левая рука, от рукояти вдоль ствола */
  fore: number;
  carried: Held;
}

const LONG: Hold = { shoulder: [-0.125, 1.425, 0.02], reach: 0.25, blade: 24, fore: 0.27, carried: { at: [-0.17, 1.17, 0.2], turn: -60, lift: 30 } };
const SHORT: Hold = { ...LONG, reach: 0.27, blade: 16, fore: 0.2 };
const SMALL: Hold = { shoulder: [-0.02, 1.45, 0.02], reach: 0.47, blade: 0, fore: 0, carried: { at: [-0.05, 1.2, 0.26], turn: -28, lift: -38 } };
const HOLDS: Record<string, Hold> = { pistol: SMALL, beretta: SMALL, mp9: SHORT, apc9: SHORT, vityaz: SHORT, pp2000: SHORT };
export const holdOf = (weapon: string) => HOLDS[weapon] ?? LONG;

const rotate = ([x, y]: number[], angle: number) => [x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)];

/** Направление ствола в осях груди. torso: наклон вперёд, поворот вправо и крен груди, в градусах. */
export const towards = (turn: number, lift: number, [lean, twist, roll]: number[]) => {
  const [a, p] = [(turn - twist) / DEGREES, lift / DEGREES];
  let [x, y, z] = [-sin(a) * cos(p), sin(p), cos(a) * cos(p)];
  [y, z] = rotate([y, z], -lean / DEGREES);
  [x, y] = rotate([x, y], -roll / DEGREES);
  return [x, y, z];
};

/** Обе руки на оружии. chest: наклон, поворот и крен груди относительно взгляда, lift: куда целится, в градусах. */
export const holdWeapon = (weapon: string, { ready, phase, going, time }: Body, chest: number[], { lift, kick }: { lift: number; kick: number }) => {
  const { shoulder, reach, fore, carried } = holdOf(weapon);
  const [step, twice] = [sin(phase * TAU) * going, cos(phase * TAU * 2) * going];
  const breath = sin(time * 1.7) * (1 - going);
  const turn = lerp(carried.turn + step * 7, 0, ready);
  const up = lerp(carried.lift + twice * 5, lift + kick * 7, ready);
  const barrel = towards(turn, up, chest);
  const aimed = shoulder.map((value, i) => value + barrel[i] * (reach - kick * 0.05));
  const slung = [carried.at[0] + step * 0.035, carried.at[1] + twice * 0.022, carried.at[2]];
  const at = aimed.map((value, i) => lerp(slung[i], value, ready));
  at[1] += breath * 0.004 - twice * 0.006 * ready;
  const along = (distance: number, down: number, aside = 0) => [at[0] + barrel[0] * distance + aside, at[1] + barrel[1] * distance - down, at[2] + barrel[2] * distance];
  const right: Grip = { handPoint: along(-0.02, 0.06, -0.022), fingerDirection: [barrel[0] + 0.12, barrel[1] - 0.2, barrel[2]], palmNormal: [1, 0.05, 0.05], elbowDirection: [-0.75, -1, -0.35] };
  const left: Grip = fore
    ? { handPoint: along(fore, 0.012, 0.012), fingerDirection: [barrel[0] * 0.6 - 0.8, barrel[1] * 0.6 + 0.1, barrel[2] * 0.6], palmNormal: [-0.3, 1, 0], elbowDirection: [0.45, -1, -0.1] }
    : { handPoint: along(0.02, 0.07, 0.03), fingerDirection: [barrel[0] - 0.35, barrel[1] - 0.2, barrel[2]], palmNormal: [-1, 0.1, 0.15], elbowDirection: [0.75, -1, -0.3] };
  return { held: { at, turn, lift: up } as Held, grips: { rightGrip: right, leftGrip: left } };
};

/** Свободные руки качаются навстречу ногам, на бегу согнуты. */
export const swingArms = ({ phase, going, running, air, time }: Body, lean: number): Pick<Pose, 'leftArm' | 'rightArm' | 'leftElbow' | 'rightElbow'> => {
  const swing = cos(phase * TAU) * going * lerp(23, 46, running);
  const breath = sin(time * 1.7) * 1.2 * (1 - going);
  const arm = (reach: number) => {
    const ahead = Math.max(0, reach) / 46;
    return {
      arm: [reach + lean * 0.7 + 4 + 14 * air - 6 * running, 7 + breath + 5 * running + 38 * air, -14 * running * ahead],
      elbow: 14 + breath + going * lerp(6, 68, running) + 30 * ahead + 26 * air,
    };
  };
  const [left, right] = [arm(-swing), arm(swing)];
  return { leftArm: left.arm, leftElbow: left.elbow, rightArm: right.arm, rightElbow: right.elbow };
};

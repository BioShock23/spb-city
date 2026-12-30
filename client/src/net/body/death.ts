import { clamp } from '../../shared/math.ts';
import { lerp, smooth } from '../../shared/smoothing.ts';
import type { Pose } from '../../engine/page/people/pose-library.ts';

const { exp, PI, sin } = Math;

const BUCKLE = 0.3;
const DROP = { from: 0.12, to: 0.72 };
const LIES = 0.13;

/** Как лежат: у каждого по-своему. */
const LYING = [
  { leftArm: [35, 58, 0], rightArm: [-8, 40, 0], leftElbow: 48, rightElbow: 22, leftLeg: [22, 12], rightLeg: [-4, 8], leftKnee: 46, rightKnee: 12, torso: [0, 10, 4], head: [-6, 28, 0] },
  { leftArm: [8, 30, 0], rightArm: [70, 62, 0], leftElbow: 30, rightElbow: 64, leftLeg: [2, 14], rightLeg: [30, 16], leftKnee: 8, rightKnee: 62, torso: [4, -12, -5], head: [4, -34, 0] },
  { leftArm: [120, 40, 0], rightArm: [14, 52, 0], leftElbow: 34, rightElbow: 40, leftLeg: [-2, 10], rightLeg: [6, 12], leftKnee: 16, rightKnee: 26, torso: [-3, 6, 0], head: [0, 14, 0] },
];

/** Падает убитый: подгибаются колени, тело валится и чуть отскакивает. sign: 1 вперёд, -1 назад. */
export const deathPose = (age: number, id: number, sign: number): Pose => {
  const lying = LYING[id % LYING.length];
  const buckle = sin(PI * clamp(age / (BUCKLE * 2), 0, 1));
  const down = clamp((age - DROP.from) / (DROP.to - DROP.from), 0, 1) ** 1.9;
  const after = Math.max(0, age - DROP.to);
  const bounce = sin(after * 17) * exp(-after * 9) * 5;
  const loose = smooth(clamp(age / DROP.to, 0, 1));
  const side = (angles: number[], start: number[]) => angles.map((value, i) => lerp(start[i] ?? 0, value, loose));
  return {
    free: true,
    tilt: sign * (90 * down - bounce),
    roll: (id % 2 ? 9 : -9) * loose * (1 - down),
    dy: lerp(0, LIES, down) - 0.2 * buckle * (1 - down),
    torso: side(lying.torso, [22 * buckle, 0, 0]),
    head: side(lying.head, [24, 0, 0]),
    leftArm: side(lying.leftArm, [46, 12, 0]), rightArm: side(lying.rightArm, [38, 12, 0]),
    leftElbow: lerp(70, lying.leftElbow, loose), rightElbow: lerp(70, lying.rightElbow, loose),
    leftLeg: side(lying.leftLeg, [0, 5]).map((value, i) => value + (i ? 0 : 38 * buckle)), rightLeg: side(lying.rightLeg, [0, 5]).map((value, i) => value + (i ? 0 : 30 * buckle)),
    leftKnee: lerp(6, lying.leftKnee, loose) + 72 * buckle, rightKnee: lerp(6, lying.rightKnee, loose) + 60 * buckle,
  };
};

import { clamp } from '../shared/math.ts';
import { createSkidMarks } from './skid-marks.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { CarState } from '../engine/page/player/car-drive/state.ts';
import type { DriveState } from '../engine/shared/driving/drive.ts';
import type { SkidKit, SkidMarks } from './skid-marks.ts';

type Slips = Pick<DriveState, 'slipRear' | 'slipFront' | 'spin'>;

const AXLES = { front: 1.21, rear: -1.21 };
const TRACK = 0.66;
const WHEELS = [[TRACK, AXLES.front], [-TRACK, AXLES.front], [TRACK, AXLES.rear], [-TRACK, AXLES.rear]];

const { cos, hypot, sin } = Math;

const wheelPoints = (car: CarState) => {
  const [s, c] = [sin(car.a), cos(car.a)];
  return (car.vehicleProfile?.wheels ?? WHEELS).map(([x, f]) => [car.x + s * f + c * x, car.g + 0.015, -(car.y + c * f - s * x)]);
};

/** Следы шин и дым из-под задних колёс. До первого attach машина следов не оставляет. */
export const createTireTraces = (game: Pick<Game, 'sharedUniforms' | 'particles'>) => {
  let view: SkidMarks | null = null;
  let smoke = 0;

  const drawMarks = (car: CarState, points: number[][], { slipRear, slipFront, spin }: Slips, speed: number, wet: number) => {
    const side = [cos(car.a), 0, sin(car.a)];
    points.forEach((point, i: number) => {
      const slip = i < 2 ? slipFront * 0.7 : slipRear;
      const strength = speed > 1.5 || spin > 0.5 ? clamp((slip - 0.24) * 2, 0, 0.72) * (1 - wet * 0.7) : 0;
      view!.skid(i, point, side, strength, game.sharedUniforms.uTime.value);
    });
  };

  const puff = (car: CarState, points: number[][], burn: number) => {
    const point = points[2 + (Math.random() < 0.5 ? 0 : 1)];
    const shade = 0.42 + Math.random() * 0.16;
    game.particles?.emit(1, point[0], point[1] + 0.12, point[2], sin(car.a) * car.speed * 0.12, 0.7, -cos(car.a) * car.speed * 0.12, 0.7, 0.35 + Math.random() * 0.5, 0.7 + Math.random() * 0.9, -0.7, shade, shade, shade, 0.018 + burn * 0.026);
  };

  return {
    get view() {
      return view;
    },
    attach(kit: SkidKit) {
      view ??= createSkidMarks(kit);
    },
    leave(car: CarState, slips: Slips, dt: number) {
      if (!view) return;
      const speed = hypot(car.speed, car.sideSpeed);
      const wet = game.sharedUniforms.uWet.value;
      const points = wheelPoints(car);
      drawMarks(car, points, slips, speed, wet);
      const burn = clamp((slips.slipRear - 0.3) * 2.2, 0, 1) * clamp((speed + slips.spin * 5) / 6, 0, 1) * (1 - wet * 0.6);
      smoke += burn * dt * 170;
      for (; smoke > 1; smoke--) puff(car, points, burn);
    },
  };
};

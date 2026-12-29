/** во сколько раз слабее или сильнее помощь водителю, единица: как в расчёте */
export interface DriverHelp {
  bite: number;
  settle: number;
  hands: number;
  drift: number;
  heft: number;
  tyres: number;
  rear: number;
  sway: number;
}

/** паспорт машины в метрах; нос и хвост от начала координат, front и rear: где оси */
interface VehicleSpec {
  id: string;
  model: string;
  drivetrain: 'fwd' | 'rwd';
  stock?: boolean;
  power?: number;
  speedLimit?: number;
  steeringScale?: number;
  width: number;
  height: number;
  nose: number;
  tail: number;
  front: number;
  rear: number;
  frontTrack: number;
  rearTrack: number;
  wheelRadius: number;
  tireWidth: number;
  /** проскальзывание ведущих колёс на полном газу */
  pull: number;
  help: Partial<DriverHelp>;
}

export interface VehicleProfile extends Readonly<VehicleSpec> {
  readonly wheelbase: number;
  readonly length: number;
  /** колёса: вбок и вдоль, порядок передние правое и левое, задние правое и левое */
  readonly wheels: readonly (readonly number[])[];
  /** круги столкновений: вдоль, вбок, радиус */
  readonly hull: readonly (readonly number[])[];
}


// Metres, origin on the road, +x to the driver's right and +z towards the nose.
// The same immutable profile goes to the driver, renderer and contact effects.
export const vehicles = (() => {
  function profile(spec: VehicleSpec): VehicleProfile {
    const { width, nose, tail, front, rear, frontTrack, rearTrack } = spec;
    const wheels = [[frontTrack / 2, front], [-frontTrack / 2, front],
      [rearTrack / 2, rear], [-rearTrack / 2, rear]];
    // The city's collision solver uses seven overlapping circles and four corners.
    const radius = width / 2, corner = 0.29;
    const hull = Array.from({ length: 7 }, (_, i) =>
      [nose - radius - (nose + tail - width) * i / 6, 0, radius]);
    for (const end of [nose - corner, corner - tail]) {
      for (const side of [-1, 1]) hull.push([end, side * (radius - corner), corner]);
    }
    return Object.freeze({ ...spec, wheelbase: front - rear, length: nose + tail,
      wheels: Object.freeze(wheels.map(Object.freeze) as number[][]), hull: Object.freeze(hull.map(Object.freeze) as number[][]) });
  }

  // help lowers the solver's driver aids so that a car feels its weight, see HELP in drive.ts.
  // The classic is fitted to the city's first car model: about 0.9 g in a turn and a slow hand-over between turns.
  // pull: drive slip at full throttle, how hard the engine pushes.
  const catalog = [
    // The original city model (kind 9), including its existing paint and cockpit.
    profile({ id: 'classic', model: 'Классика', drivetrain: 'rwd', stock: true,
      width: 1.65, height: 1.4445, nose: 2.09, tail: 2.09, front: 1.22, rear: -1.2,
      frontTrack: 1.41, rearTrack: 1.41, wheelRadius: 0.298, tireWidth: 0.17,
      pull: 0.095, help: { bite: 0.26, settle: 0.42, hands: 1.08, heft: 1.46, tyres: 0.76, rear: 1.15, sway: 1.2 } }),
    profile({ id: 'tagaz', model: 'Hyundai Accent ТагАЗ', drivetrain: 'fwd', power: .68, speedLimit: 43,
      width: 1.67, height: 1.395, nose: 2.033, tail: 2.202, front: 1.22, rear: -1.22,
      frontTrack: 1.435, rearTrack: 1.42, wheelRadius: 0.292, tireWidth: 0.175,
      pull: 0.11, help: { bite: 0.2, settle: 0.45, heft: 1.45, tyres: 0.75, rear: 1.12, sway: 1.2 } }),
    // G20 sedan, rear-wheel drive. Body and axle dimensions from BMW Group.
    profile({ id: 'bmw330i', model: 'BMW 330i G20', drivetrain: 'rwd', steeringScale: .94,
      width: 1.827, height: 1.442, nose: 2.23, tail: 2.479, front: 1.4255, rear: -1.4255,
      frontTrack: 1.589, rearTrack: 1.604, wheelRadius: 0.329, tireWidth: 0.225,
      pull: 0.1, help: { bite: 0.24, settle: 0.5, heft: 1.6, tyres: 0.84, rear: 1.08 } }),
    // Five-door pre-facelift Mk5. The axle offset follows the hatchback's short tail.
    profile({ id: 'fiesta', model: 'Ford Fiesta Mk5', drivetrain: 'fwd', power: .6, speedLimit: 41,
      width: 1.683, height: 1.432, nose: 2.028, tail: 1.888, front: 1.243, rear: -1.243,
      frontTrack: 1.474, rearTrack: 1.444, wheelRadius: 0.292, tireWidth: 0.175,
      pull: 0.11, help: { bite: 0.22, settle: 0.5, heft: 1.35, tyres: 0.79, rear: 1.08, sway: 1.1 } }),
    // Five-door LC. Dimensions follow the adapted mesh.
    profile({ id: 'accent', model: 'Hyundai Accent LC 5 дв.', drivetrain: 'fwd', power: .66, speedLimit: 42,
      width: 1.67, height: 1.395, nose: 2.062, tail: 2.158, front: 1.22, rear: -1.22,
      frontTrack: 1.435, rearTrack: 1.42, wheelRadius: 0.292, tireWidth: 0.175,
      pull: 0.11, help: { bite: 0.2, settle: 0.45, heft: 1.4, tyres: 0.76, rear: 1.1, sway: 1.15 } }),
  ];
  return Object.freeze(catalog);
})();

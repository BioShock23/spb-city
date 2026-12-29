// DriftGang, MIT, licenses/drift-gang.txt. Vendored unchanged at 9fa67529ca9e817d16bc18d4d3ab55be4466d08b.
import { combinedSlipForces, ALPHA_PEAK, KAPPA_PEAK } from './vendor/drift-gang/Tire.ts';
import type { DriverHelp, VehicleProfile } from './vehicles.ts';

/** что расчёт читает и меняет у машины; остальное её состояние ему не нужно */
export interface DrivenCar {
  /** курс */
  a: number;
  /** скорость вдоль кузова и поперёк, скорость поворота */
  speed: number;
  sideSpeed: number;
  w: number;
  steerAngle: number;
  rpm: number;
  /** передача, -1: задняя */
  gear: number;
  shiftTime: number;
  throttle: number;
  isBraking: number;
  isHandbrakeOn: number;
  forwardAcceleration: number;
  sideAcceleration?: number;
  vehicleProfile?: VehicleProfile;
  /** тормоз удерживается до смены направления */
  brakeHold?: boolean;
}

/** что нажал водитель и какая под ним дорога */
export interface DriveInput {
  throttle: number;
  brake: number;
  reverse: boolean;
  /** от -1 до 1 */
  steering: number;
  handbrake: boolean;
  clutch?: boolean;
  grip: number;
  slope: number;
  cap?: number;
}

/** нажатые клавиши, которые важны педалям */
interface PedalKeys {
  KeyS?: unknown;
  ArrowDown?: unknown;
  Brake?: unknown;
  ShiftLeft?: unknown;
  ShiftRight?: unknown;
}

interface Gear {
  ratio: number;
  low: number;
  high: number;
}

interface Axle {
  z: number;
  grip: number;
  brake: number;
  rear: boolean;
}

interface Wheel extends Axle {
  x: number;
  distance: number;
  extension: number;
  grounded: boolean;
  current: number;
  long: number;
  side: number;
  slide: number;
  spin: number;
  /** доля помощи в заносе, считается вместе со сцеплением */
  assist?: number;
}

/** переключение передачи, по нему играет звук */
export interface ShiftEvent {
  kind: 'up' | 'down';
  from: number;
  to: number;
  rpm: number;
  throttle: number;
}

export interface DriveState {
  slipRear: number;
  slipFront: number;
  spin: number;
  angle: number;
  pitch: number;
  roll: number;
  kick: number;
  events: ShiftEvent[];
}

// Browser adaptation of Randomation Vehicle Physics (Justin Couch, MIT).
// https://github.com/JustInvoke/Randomation-Vehicle-Physics — licenses/randomation-vehicle-physics.txt
// Four suspension contacts and VehicleAssist adapted for the city's planar motion.
export const dynamics = (() => {
  const STEP = 0.01;
  const GRAVITY = 9.81;
  // Stock city mesh, in metres. A vehicle profile can override all contacts.
  const WHEEL_RADIUS = 0.298;
  const TRAVEL = 0.35;
  const SPRING = { force: 5.6, damping: 0.24, bump: 25 };
  const INERTIA = { yaw: 1.563, pitch: 1.475, roll: 0.354 };
  const LINEAR_DAMPING = 0.02;
  const ANGULAR_DAMPING = 0.35;
  const DOWNFORCE = 2;

  // Effective final drive including wheel size, preserving the shift speeds.
  const RPM_PER_SPEED = 100 / 0.66;
  const MASS = 1300;
  const FRICTION_SMOOTHNESS = 0.5;
  const FRONT = { z: 1.22, grip: 1.16, brake: 1, rear: false };
  const REAR = { z: -1.2, grip: 1.12, brake: 0.84, rear: true };

  const STEER_LIMIT = (36 * Math.PI) / 180;
  const ACKERMANN = 0.1;
  const STOP_SPEED = 0.12;
  const BRAKE_SLIP = 0.09; // stay below the tyre peak even on the front axle

  const IDLE = 900;
  const REDLINE = 6800;
  const UPSHIFT = 5600;
  const DOWNSHIFT = UPSHIFT * 0.68;
  const SHIFT_STEPS = 28;
  const HAND_TAP = 10; // minimum lock duration in 100 Hz steps
  const KICK = { open: 6, peak: 10, end: 30, repeat: 50 }; // 100 Hz steps from key press
  const RATIOS = [2.6, 1.9, 1.5, 1.22, 1];
  const GEARS = new Map<number, Gear>([
    [-1, { ratio: -2.8, low: -9000, high: 0 }],
    ...RATIOS.map((ratio, i) => [i + 1, { ratio, high: UPSHIFT / ratio, low: i ? DOWNSHIFT / RATIOS[i - 1] : -1 }] as [number, Gear]),
  ]);

  const { abs, cos, exp, hypot, max, min, sign, sin } = Math;
  const clamp = (value: number, low: number, high: number) => min(high, max(low, value));
  const mix = (from: number, to: number, amount: number) => from + (to - from) * clamp(amount, 0, 1);
  const approach = (dt: number, rate: number) => 1 - exp(-dt * rate);
  const ramp = (value: number, low: number, high: number) => {
    const t = clamp((value - low) / (high - low), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const curve = (...keys: number[][]) => (x: number) => {
    const at = clamp(x, keys[0][0], keys.at(-1)![0]);
    const i = max(1, keys.findIndex(([edge]) => edge >= at));
    const [[x0, y0, s0], [x1, y1, s1]] = [keys[i - 1], keys[i]];
    const width = x1 - x0;
    const t = (at - x0) / width;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * s0 * width + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * s1 * width;
  };
  const torqueCurve = curve([0, 0.95, 0], [3.6, 1, 0], [5.6, 0.95, -0.0625], [6.8, 0, 0]);
  const downforceCurve = curve([0, 0, 0], [30, 1, 0]);

  // How much the solver helps the driver, 1 is full help. A profile lowers these to feel its weight.
  // bite: extra tyre grip in a held turn, settle: active straightening once the key is released,
  // hands: speed of the steering wheel, drift: extra grip while sliding,
  // heft: yaw inertia of the body, tyres: grip of the tyres themselves, rear: the same for the rear axle only,
  // sway: how much the body leans.
  const HELP: DriverHelp = { bite: 1, settle: 1, hands: 1, drift: 1, heft: 1, tyres: 1, rear: 1, sway: 1 };

  const REST = TRAVEL * (1 - GRAVITY / (4 * SPRING.force));
  const createAxle = (axle: Axle, z = axle.z, track = 1.41): Wheel[] => [track / 2, -track / 2].map((x) => ({
    ...axle, x, z, distance: REST, extension: REST / TRAVEL, grounded: true, current: 0, long: 0, side: 0, slide: 0, spin: 0,
  }));
  const createBody = (profile?: VehicleProfile) => ({
    profile,
    wheels: [...createAxle(FRONT, profile?.front, profile?.frontTrack), ...createAxle(REAR, profile?.rear, profile?.rearTrack)],
    help: { ...HELP, ...profile?.help },
    radius: profile?.wheelRadius ?? WHEEL_RADIUS,
    height: REST + (profile?.wheelRadius ?? WHEEL_RADIUS),
    // car.ts applies the profile's power multiplier once, before this solver.
    roadSlip: profile?.pull ? profile.pull : profile?.drivetrain === 'fwd' || profile?.id === 'bmw330i' ? 0.08 : 0.039,
    lift: 0,
    pitch: 0,
    pitchRate: 0,
    roll: 0,
    rollRate: 0,
    shift: 0,
    clutchHeld: false,
    kickPending: false,
    kickStep: KICK.repeat,
    kick: 0,
    freeSpeed: 0,
    steer: 0,
    brake: 0,
    handHeld: false,
    handSteps: 0,
    spinExit: false,
    catchGrip: 0,
    breakaway: 0,
    driftGrip: 0,
    cornerGrip: 0,
    turnPower: 0,
    turnGrip: 0,
    arcGrip: 0,
    driftPace: 0,
    driftTurn: 0,
    centered: 0,
    rack: 0,
    slide: 0,
    driftLock: 0,
    rest: 0,
  });

  // The city sends a signed axis (W minus S). Recover a simultaneous
  // brake press even when those inputs cancel. A press that began as a
  // stop holds the car at rest until S is released and pressed again.
  const pedals = (car: DrivenCar, axis: number, keys: PedalKeys, ready: unknown) => {
    // Loading a tile can briefly zero the axis while the brake is still down.
    const overlap = (ready || car.brakeHold) && axis === 0 && !!(keys.KeyS || keys.ArrowDown || keys.Brake);
    // STOP_SPEED belongs to the solver's snap to rest. A pedal switch
    // before that tick must still brake, even a few cm/s after launch.
    const moving = car.speed !== 0 || car.sideSpeed !== 0;
    const reverse = axis < 0;
    // Include lateral speed so a sideways slide cannot select reverse.
    const mustStop = moving && (car.gear > 0 || car.speed > 0);
    car.brakeHold = overlap || (reverse && (car.brakeHold || mustStop));
    if (car.brakeHold || (axis > 0 && moving && car.speed < 0)) {
      return { throttle: 0, brake: overlap ? 1 : abs(axis), reverse: false };
    }
    const partial = !reverse && (keys.ShiftLeft || keys.ShiftRight);
    return { throttle: abs(axis) * (partial ? 0.68 : 1), brake: 0, reverse };
  };

  const createDrive = () => {
    const state: DriveState = { slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, kick: 0, events: [] };
    let body = createBody();

    const reset = () => {
      body = createBody();
      Object.assign(state, { slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, kick: 0, events: [] });
    };

    // The car adapter has applied the vehicle's power and speed limit.
    // Shift on road speed so spinning the rear tyres cannot trigger a shift mid-slide.
    const turnGearbox = (car: DrivenCar, input: DriveInput) => {
      body.shift = max(0, body.shift - 1);
      const rpm = abs(car.speed) * RPM_PER_SPEED;
      // In a fast slide the chassis rotates across the path. Don't cut
      // torque for a downshift just because the longitudinal component fell.
      const roadRpm = mix(rpm, hypot(car.speed, car.sideSpeed) * RPM_PER_SPEED, body.driftTurn);
      const gear = GEARS.get(car.gear)!;
      if (abs(car.speed) < 0.6 && input.throttle && input.reverse !== (car.gear < 0)) {
        car.gear = input.reverse ? -1 : 1;
        body.shift = 0;
      } else if (!body.shift && body.kickStep >= KICK.end && car.gear > 0) {
        const next = rpm >= gear.high && car.gear < RATIOS.length ? car.gear + 1
          : roadRpm <= gear.low && car.gear > 1 ? car.gear - 1 : car.gear;
        if (next !== car.gear) {
          state.events.push({ kind: next > car.gear ? 'up' : 'down', from: car.gear, to: next, rpm: car.rpm, throttle: car.throttle });
          car.gear = next;
          body.shift = SHIFT_STEPS;
        }
      }
      const ratio = GEARS.get(car.gear)!.ratio;
      body.freeSpeed = mix(IDLE, UPSHIFT, car.throttle) / (RPM_PER_SPEED * abs(ratio));
      const torque = torqueCurve(rpm * abs(ratio) * 0.001) * car.throttle;
      if (body.shift || input.brake || body.kickStep < KICK.open || (car.gear < 0 && !input.reverse)) return 0;
      return torque * ratio / RATIOS[0];
    };

    // One key press opens the clutch for 60 ms, then feeds the RPM mismatch
    // into the driven tyres. Adapted from DriftGang src/powertrain.js Clutch
    // (MIT): bounded tanh transfer during slip, no clutch wear or temperature.
    const updateClutch = (car: DrivenCar, input: DriveInput) => {
      const active = car.speed > 2 && car.gear > 0 && !input.reverse && !input.brake && !input.handbrake && input.throttle > 0;
      body.kickStep = min(KICK.repeat, body.kickStep + 1);
      if (body.kickPending && active && body.kickStep === KICK.repeat) {
        body.kickStep = 0;
        // If a shift has selected a new gear, this clutch cycle completes it.
        body.shift = 0;
      }
      body.kickPending = false;
      if (!active) body.kickStep = max(body.kickStep, KICK.end);
      body.kick = 0;
      if (body.kickStep < KICK.open || body.kickStep >= KICK.end) return;
      const shaft = car.speed * RPM_PER_SPEED * GEARS.get(car.gear)!.ratio;
      const slip = Math.tanh(max(0, car.rpm - shaft) / 850);
      const pulse = ramp(body.kickStep, KICK.open, KICK.peak) * (1 - ramp(body.kickStep, KICK.peak, KICK.end));
      body.kick = slip * car.throttle * pulse;
    };

    const steer = (car: DrivenCar, input: DriveInput, speed: number, angle: number, fwd: boolean) => {
      // Keyboard taps get a fine centre range. Faster return keeps consecutive
      // lane corrections separate, while a slide still crosses progressively.
      const crossing = body.slide > 0.25 && angle * input.steering > 0;
      const hand = input.handbrake;
      const high = ramp(speed, 13.5, 20); // fade in between 49 and 72 km/h
      const powered = ramp(car.throttle, 0.1, 0.55);
      // Lifting the throttle must not disable steering on the road. Fade
      // this assist out as the separate slide controller takes over.
      const street = 1 - ramp(body.slide, 0.01, 0.16);
      const authority = ramp(car.speed, 6, 12) * max(powered, street);
      // Quicker rack travel and a little extra lock while manoeuvring.
      // Blend it out before normal road speed, brake turns and spin exits.
      const parking = hand || input.brake || body.spinExit ? 0
        : street * ramp(car.speed, 0.6, 1.4) * (1 - ramp(speed, 5.5, 7));
      const { bite, settle, hands } = body.help;
      const streetRate = hands * (input.steering ? 5.8 + high * 0.9 + 4 * parking : 5.8 + (4.2 + 2 * high * street) * settle);
      // Blend in from 52 to 61 km/h only on a deliberate RWD slide.
      // Remember the entry speed as the tyres scrub speed past the apex.
      const sliding = !hand && !body.spinExit && (body.kick || body.slide > 0.25);
      const pace = ramp(speed, 14.5, 17);
      body.driftPace = fwd || !sliding ? 0 : max(pace, body.driftPace * exp(-STEP * 0.18));
      body.driftTurn = body.driftPace * ramp(car.throttle, 0.3, 0.65) * ramp(body.slide, 0.22, 0.72);
      // Brief neutral gaps between key presses open the line without
      // instantly cancelling slip. Countersteer and lift still act at once.
      body.centered = input.steering ? 0 : body.centered + STEP;
      const grace = input.throttle && !input.steering ? body.driftTurn * (1 - ramp(body.centered, 0.27, 0.47)) : 0;
      const driftRate = mix(7, 0.7, grace);
      const rate = crossing ? 4.5 + 2.5 * authority : hand ? 11 : body.slide > 0.25 ? driftRate : streetRate;
      body.steer = mix(body.steer, input.steering, approach(STEP, rate));
      const lock = abs(body.steer);
      // A quicker second filter lets the front tyres respond to a change
      // of direction before the slower drift angle command crosses zero.
      body.rack = mix(body.rack, input.steering, approach(STEP, 21));
      body.driftGrip = fwd ? 0 : max(high, ramp(speed, 8, 13) * ramp(body.breakaway, 0, 0.16)) * powered;

      // Rolling backwards or stopping after a handbrake spin looks like
      // a fresh donut launch to the low-speed controller. Keep that history
      // through a steering change and the braking phase of a reversal.
      if (!fwd && hand && speed > 1.2 && abs(angle) > 0.75) body.spinExit = true;
      if (!hand && car.speed > 11) body.spinExit = false;
      const exiting = body.spinExit && !hand;
      const launch = exiting ? ramp(speed, 9, 11) : 1;
      const tight = ramp(lock, 0.8, 0.96) * (1 - ramp(speed, 3, 5));
      const initiate = ramp(car.throttle, 0.78, 0.98) * tight;
      // A short lift can interrupt power before the back tyres have hooked up.
      const resume = ramp(body.breakaway, 0.04, 0.1) * ramp(abs(angle), 0.1, 0.22);
      const sustain = max(resume, ramp(body.slide, 0.25, 0.65)) * ramp(car.throttle, 0.18, 0.55) * ramp(lock, 0.12, 0.45);
      const kick = min(1, body.kick * 2.5) * ramp(lock, 0.05, 0.3);
      // The rear tyres lock while held. Their cornering force comes back
      // over a longer interval as the wheels roll up to speed after release.
      const turning = ramp(lock, 0.02, 0.18);
      const rolling = car.speed > 0 && !input.reverse ? ramp(speed, 1.2, 2.8) : 0;
      // Allow the front axle to pull a FWD car through the entry before
      // the rear fully hooks up. A lift or steering release restores grip.
      // With the nose nearly across the path, catch the rear earlier
      // when the driver steers. Normal drift angles keep their usual grip.
      body.catchGrip = exiting ? ramp(abs(angle), 0.85, 1.3) * ramp(abs(input.steering), 0.1, 0.5) : 0;
      const recovery = fwd ? 4 - 2 * high * powered * turning : 4 + 30 * body.catchGrip;
      body.breakaway = mix(body.breakaway, hand ? turning * rolling : 0, approach(STEP, hand ? 25 : recovery));
      const powerSlide = fwd ? 0 : max(max(initiate, sustain) * launch, kick);
      const release = hand ? turning : max(body.breakaway, powerSlide);
      const target = release * rolling;
      body.slide = mix(body.slide, target, approach(STEP, target > body.slide ? 8 : 3.5));
      const partialLock = 0.52 + 0.20 * body.driftTurn;
      body.driftLock = body.steer * (hand ? 1 : mix(partialLock, 1, max(body.breakaway, ramp(car.throttle, 0.5, 1))));

      // Bicycle curvature a_lat/v² bounds ordinary steering at road speed.
      // Keep parking lock and the full countersteer range for a real slide.
      const front = body.wheels[0].z;
      const wheelbase = front - body.wheels[2].z;
      // Keep the centre range for lane adjustments. A held key can ask for
      // more lateral acceleration once the steering clears that range.
      const demand = ramp(car.speed, 6, 14) * ramp(lock, 0.31, 0.8) * street;
      body.cornerGrip = ramp(speed, 6, 16) * demand * bite;
      // Limit tyre scrub while pulling away from a spin. Countersteer
      // during the slide still has the full rack travel below.
      const limit = min(mix(0.35, STEER_LIMIT, launch), Math.atan(wheelbase * (7.6 + 4.5 * demand * bite) / max(1, speed * speed))) + 0.06 * parking;
      const steering = body.steer * (0.5 + 0.5 * lock) * limit;
      const correction = ramp(-angle * body.steer, 0.055, 0.19) * ramp(car.speed, 0, 3);
      let normal = steering + clamp(angle, -STEER_LIMIT, STEER_LIMIT) * correction;
      const alignment = Math.atan2(car.sideSpeed + car.w * front, max(2, car.speed));
      // Build front slip promptly on turn-in. Release toward the contact
      // velocity to unload the front axle instead of continuing the turn.
      normal += sign(body.steer) * 0.065 * body.cornerGrip * (1 - ramp(abs(angle), 0.012, 0.06));
      const centering = ramp(car.speed, 8, 18) * street * (1 - ramp(lock, 0.1, 0.6));
      normal += alignment * centering * 0.7 * settle;

      // A held steering command follows the front contact's velocity,
      // including while coasting. Keep 100 ms lane corrections below the
      // threshold. Feedback trims front slip around DriftGang's lateral peak.
      // The reference (rad/s) only guides the rack. Tyre forces set the path.
      const direction = sign(body.steer);
      const sustained = ramp(lock, 0.49, 0.56) * ramp(car.speed, 6, 12);
      const onRoad = hand || input.brake ? 0 : street;
      body.turnPower = sustained * onRoad * ramp(body.rack * direction, 0.3, 0.9);
      body.turnGrip = body.turnPower * (1 + 0.8 * high) * bite;
      // Extra cornering support fades as the rear wheels unlock. Preserve
      // some on faster entries where yaw alone leaves the car going straight.
      const hold = ramp(lock, 0.4, 0.65) * ramp(car.speed, 4.5, 12);
      const pedal = ramp(car.throttle / (body.profile?.power || 1), 0.12, 1);
      const entry = fwd ? 1.2 : 0.58 * body.breakaway * (1 - body.driftTurn) + 0.4 * ramp(speed, 21, 28);
      body.arcGrip = hold * body.slide * pedal * entry;
      const reference = min(1.18, (16 + 7 * high) / max(1, speed));
      const response = clamp((reference - car.w * direction) * 0.1, -0.07, 0.05);
      normal = mix(normal, alignment + direction * (ALPHA_PEAK + response), body.turnPower);

      // Let the front tyres arrest the turn promptly when the key is released.
      const unwind = ramp(abs(car.w), 0.21, 0.65) * onRoad * ramp(car.speed, 5, 10)
        * (1 - ramp(abs(body.rack), 0.12, 0.83)) * settle;
      normal = mix(normal, alignment - 0.095 * car.w, unwind);

      // Work relative to the contact velocity during a transition. Steering
      // back to zero in body coordinates would push along the previous arc.
      const opposite = authority * ramp(angle * body.rack, 0.006, 0.04);
      normal = mix(normal, alignment + body.rack * 0.13, opposite);
      const lead = (body.rack - body.steer) * authority * 0.14 * (1 - grace);
      const counter = alignment + body.driftLock * (1 - 0.38 * grace) * (0.115 + 0.045 * body.driftGrip) + lead;
      const blend = max(body.slide, opposite * ramp(body.slide, 0.3, 0.65));
      const travel = STEER_LIMIT + 0.06 * parking + 0.26 * blend * opposite;
      car.steerAngle = clamp(mix(normal, counter, blend), -travel, travel);
    };

    const rub = (wheel: Wheel, along: number, across: number, up: number, drive: number, input: DriveInput, fwd: boolean) => {
      if (!wheel.grounded) {
        wheel.slide = wheel.spin = 0;
        return [0, 0];
      }
      // DriftGang Wheel.updateTireForces in the already rotated contact frame.
      // Regularise near standstill for the 100 Hz step. The RVP drivetrain
      // requests wheel slip directly instead of integrating shaft inertia.
      const reference = max(3, abs(along));
      const driven = wheel.rear !== fwd;
      const hand = wheel.rear && input.handbrake;
      const brake = body.brake * wheel.brake;
      // When sliding, let partial throttle bound wheel speed in the selected
      // gear. The tyres still determine the car's speed and path.
      const spinDemand = fwd ? 0 : body.slide;
      const available = max(0, (body.freeSpeed - abs(along)) / reference);
      // Steering does not change the transmission request. Combined slip
      // at each contact still shares available force between both axes.
      const roadSlip = body.roadSlip;
      const request = drive * mix(roadSlip, 0.87, spinDemand);
      const torqueSlip = mix(request, min(request, available), spinDemand);
      const power = driven ? min(1, torqueSlip + body.kick * 0.65) : 0;
      const slipRatio = hand ? -along / reference : power - clamp(along, -1, 1) * brake * BRAKE_SLIP;
      const slipAngle = Math.atan2(across, reference);
      wheel.current = (along + slipRatio * reference) * RPM_PER_SPEED;

      // The chassis works in acceleration units. DriftGang expects newtons.
      const load = mix(GRAVITY / 4, max(0, up), 0.65) * MASS;
      // Keyboard assist widens the DriftGang friction envelope on a held
      // turn. Bias it to the front in a drift so tyre forces bend the actual
      // path. Locking the rear tyres still overrides this assist.
      const arc = body.driftGrip * body.slide * body.help.drift;
      const holding = ramp(abs(mix(body.steer, body.rack, body.driftTurn)), 0.2, 0.9);
      const support = 1 + body.cornerGrip * (wheel.rear ? 0.34 : 0.24)
        + body.turnGrip * (wheel.rear ? 0.81 : 0.61)
        + body.arcGrip * (wheel.rear ? 1 : 0.9) * body.help.drift;
      const reserve = wheel.rear ? 0.08 + 0.28 * body.driftTurn : (0.26 + 0.54 * body.driftTurn) * holding;
      const grip = hand ? 1 - 0.4 * body.breakaway : support + arc * reserve;
      // Retain more scrub in a deliberate drift than in a grip turn.
      wheel.assist = hand ? 0 : 0.5 * body.driftTurn * arc * reserve / grip;
      const friction = input.grip * wheel.grip * body.help.tyres * (wheel.rear ? body.help.rear : 1) * grip;
      const { Fx, Fy } = combinedSlipForces(slipAngle, slipRatio, friction, load, {
        isRear: wheel.rear,
        driftBias: hand ? 0.75 : mix(0.4, 0.02, ramp(abs(along), 1.65, 4.2)) + body.kick * 0.42,
      });
      const spin = ramp(abs(slipRatio), KAPPA_PEAK, 0.5);
      wheel.spin = driven && !hand && drive ? spin : 0;
      wheel.slide = max(ramp(abs(slipAngle), ALPHA_PEAK, 0.48), spin);
      const lateral = wheel.rear && !hand ? 1 - 0.95 * body.breakaway : 1;

      // Remove the cornering boost from drive force and trim wheelspin
      // during a transition so it cannot launch the car down the straight.
      const trim = driven && wheel.rear && Fx > 0 ? arc * mix(0.5, 0.16, holding) : 0;
      const traction = hand ? 1 : (1 - trim) / support;
      return [Fx * traction / MASS, Fy * lateral / MASS];
    };

    // RVP-style autoSteerDrift: damp the difference between the requested and
    // actual slip angle. Apply torque only, without turning or propelling the car directly.
    const driftAssist = (car: DrivenCar, speed: number, angle: number, total: { long: number; side: number }, grounded: number, grip: number) => {
      if (!body.slide || speed < 1 || car.speed <= 0) return 0;
      const turnRate = (car.speed * total.side - car.sideSpeed * total.long) / (speed * speed);
      const desired = body.driftLock * mix(1.0, 0.56 + 0.04 * body.driftTurn, ramp(speed, 9, 20));
      // Leave room for opposite lock on moving arcs while retaining tight donuts.
      const maxAngle = mix(1, 0.71, ramp(speed, 7, 12));
      const target = clamp(desired, -maxAngle, maxAngle);
      const limit = 2.35 * Math.sqrt(grip);
      // Reduce feedback on fast entries. The extra lateral force already
      // turns the car and strong correction overshoots on transitions.
      const gain = 2.8 - 0.5 * body.driftTurn;
      const yaw = clamp(turnRate + gain * (target + angle), -limit, limit);
      // A brief gap between keys under power is not a request for zero
      // slip. Let the tyre moments carry the arc until the driver corrects.
      const recovery = (1 - body.breakaway) * body.catchGrip;
      const neutral = (1 - body.catchGrip) * ramp(car.throttle, 0.7, 0.95) * (1 - ramp(abs(body.rack), 0.05, 0.55));
      return clamp(7 * (yaw - car.w), -6, 6) * (1 + recovery) * body.slide * (1 - neutral * (1 - body.driftTurn)) * (grounded / 4);
    };

    const spring = (wheel: Wheel, travel: number) => {
      if (!wheel.grounded) return 0;
      const push = SPRING.force * (1 - wheel.extension - SPRING.damping * clamp(travel, -1, 1));
      const stop = wheel.extension === 0 ? -(clamp(travel, -2, 0) + min(0, wheel.distance)) * SPRING.bump : 0;
      return push + stop;
    };

    const advance = (car: DrivenCar, input: DriveInput) => {
      const speed = hypot(car.speed, car.sideSpeed);
      const angle = Math.atan2(car.sideSpeed, max(car.speed, 0.1));
      car.throttle = mix(car.throttle, input.throttle, approach(STEP, input.throttle > car.throttle ? 5.5 : 9));
      body.brake = mix(body.brake, input.brake, approach(STEP, 40));
      const fwd = car.vehicleProfile?.drivetrain === 'fwd';
      updateClutch(car, input);
      const drive = turnGearbox(car, input);
      steer(car, input, speed, angle, fwd);

      const total = { long: 0, side: 0, up: 0, yaw: 0, pitch: 0, roll: 0 };
      const grounded = body.wheels.filter((wheel) => wheel.grounded).length;
      for (const wheel of body.wheels) {
        const travel = body.lift + body.pitchRate * wheel.z - body.rollRate * wheel.x;
        wheel.extension = clamp(wheel.distance / TRAVEL, 0, 1);
        const up = spring(wheel, travel);

        const reach = wheel.distance + body.radius;
        const forward = car.speed - car.w * wheel.x + body.pitchRate * reach;
        const across = car.sideSpeed + car.w * wheel.z - body.rollRate * reach;
        const turn = wheel.rear ? 0 : car.steerAngle * (sign(car.steerAngle) === sign(wheel.x) ? 1 + ACKERMANN : 1 - ACKERMANN);
        const [s, c] = [sin(turn), cos(turn)];
        const along = forward * c + across * s;
        const slipping = across * c - forward * s;
        const [push, hold] = rub(wheel, along, slipping, up, drive, input, fwd);
        // Project the extra steering support perpendicular to the contact
        // velocity. Only the underlying tyre should scrub speed under power.
        const scrub = along > 3 && drive > 0 && wheel.grounded ? min(0, hold * slipping / along) * wheel.assist! : 0;
        wheel.long = mix(wheel.long, (push - scrub) * c - hold * s, 1 - FRICTION_SMOOTHNESS);
        wheel.side = mix(wheel.side, (push - scrub) * s + hold * c, 1 - FRICTION_SMOOTHNESS);
        const [long, side] = wheel.grounded ? [wheel.long, wheel.side] : [0, 0];

        total.long += long;
        total.side += side;
        total.up += up;
        total.yaw += side * wheel.z - long * wheel.x;
        total.pitch += up * wheel.z + long * reach;
        // Keep the arcade grip increase from lifting the inside wheels.
        // Leave the suspension's own restoring moment and pitch intact.
        total.roll -= up * wheel.x + body.help.sway * side * reach / (1 + 0.45 * (body.turnGrip + body.arcGrip + body.driftTurn * 0.65));
      }

      const assist = driftAssist(car, speed, angle, total, grounded, input.grip);
      const hill = GRAVITY * 0.55 * sin(input.slope);
      const before = car.speed;
      const calm = 1 - LINEAR_DAMPING * STEP;
      const still = 1 - ANGULAR_DAMPING * STEP;
      const drag = clamp(car.speed * 2, -1, 1) * (0.25 + 0.55 * (1 - car.throttle));
      const forward = (car.speed + (total.long - hill - drag) * STEP) * calm;
      const across = (car.sideSpeed + total.side * STEP) * calm;
      car.w = (car.w + (total.yaw / (INERTIA.yaw * body.help.heft) + assist) * STEP) * still;
      const turn = car.w * STEP;
      car.a += turn;
      car.speed = forward * cos(turn) + across * sin(turn);
      car.sideSpeed = across * cos(turn) - forward * sin(turn);
      const hold = input.brake || input.handbrake || abs(input.slope) < 0.14;
      if (!input.throttle && hold && hypot(car.speed, car.sideSpeed) < STOP_SPEED) car.speed = car.sideSpeed = car.w = 0;
      body.lift = (body.lift + (total.up - GRAVITY - DOWNFORCE * downforceCurve(abs(car.speed))) * STEP) * calm;
      body.pitchRate = (body.pitchRate + (total.pitch / INERTIA.pitch) * STEP) * still;
      body.rollRate = (body.rollRate + (total.roll / INERTIA.roll) * STEP) * still;
      body.height += body.lift * STEP;
      body.pitch = clamp(body.pitch + body.pitchRate * STEP, -0.4, 0.4);
      body.roll = clamp(body.roll + body.rollRate * STEP, -0.4, 0.4);
      for (const wheel of body.wheels) {
        wheel.distance = body.height + body.pitch * wheel.z - body.roll * wheel.x - body.radius;
        wheel.grounded = wheel.distance < TRAVEL;
      }
      car.sideAcceleration! += (total.side - car.sideAcceleration!) * approach(STEP, 9);
      car.forwardAcceleration = mix(car.forwardAcceleration, (car.speed - before) / STEP, approach(STEP, 8));
      const axle = fwd ? 0 : 2;
      const rpm = (body.wheels[axle].current + body.wheels[axle + 1].current) * GEARS.get(car.gear)!.ratio / 2;
      const idle = IDLE * (1 + (body.shift ? 0 : car.throttle));
      const free = body.kickStep < KICK.open;
      car.rpm = mix(car.rpm, free ? REDLINE : clamp(abs(rpm), idle, REDLINE), approach(STEP, free ? 24 : 10));
    };

    const step = (car: DrivenCar, dt: number, input: DriveInput) => {
      if (!(dt > 0)) return;
      if (body.profile !== car.vehicleProfile) body = createBody(car.vehicleProfile);
      car.sideAcceleration ??= 0;
      if (input.clutch && !body.clutchHeld) body.kickPending = true;
      body.clutchHeld = !!input.clutch;
      // Keep sub-step key presses through the next physics tick. Only a
      // rising edge arms the minimum pulse; a long hold ends on key-up.
      if (input.handbrake && !body.handHeld) {
        body.handSteps = HAND_TAP;
        if (hypot(car.speed, car.sideSpeed) < STOP_SPEED) body.spinExit = false;
      }
      body.handHeld = !!input.handbrake;
      const pulse = body.handSteps && !input.handbrake ? { ...input, handbrake: true } : input;
      for (body.rest += min(dt, 0.25); body.rest >= STEP - 1e-10; body.rest -= STEP) {
        advance(car, body.handSteps ? pulse : input);
        if (body.handSteps) body.handSteps--;
      }
      car.isHandbrakeOn = input.handbrake || body.handSteps ? 1 : 0;
      car.isBraking = input.brake > 0.08 || car.isHandbrakeOn ? 1 : 0;
      car.shiftTime = body.shift * STEP;
      const [right, left, rearRight, rearLeft] = body.wheels;
      state.slipFront = max(right.slide, left.slide);
      state.slipRear = max(rearRight.slide, rearLeft.slide);
      state.spin = max(right.spin, left.spin, rearRight.spin, rearLeft.spin);
      state.kick = body.kick;
      state.angle = car.speed > 0 && hypot(car.speed, car.sideSpeed) > 0.5 ? Math.atan2(car.sideSpeed, car.speed) : 0;
      state.pitch = body.pitch;
      state.roll = -body.roll;
    };

    return { state, step, reset };
  };

  return { createDrive, pedals, REDLINE, IDLE, WHEEL_RADIUS };
})();

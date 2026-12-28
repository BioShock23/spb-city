(() => {
  const STEP = 0.01;
  const GRAVITY = 9.81;
  const WHEEL_RADIUS = 0.33;
  const TRAVEL = 0.35;
  const SPRING = { force: 5.6, damping: 0.24, bump: 25 };
  const INERTIA = { yaw: 1.563, pitch: 1.475, roll: 0.354 };
  const LINEAR_DAMPING = 0.02;
  const ANGULAR_DAMPING = 0.35;
  const DOWNFORCE = 2;

  const RPM_PER_SPEED = (100 * Math.PI) / (2 * Math.PI * WHEEL_RADIUS);
  const FORWARD_GRIP = 5.2;
  const FORWARD_STRETCH = 10;
  const SPRING_SHARE = 0.5;
  const FRICTION_SMOOTHNESS = 0.5;
  const FRONT = { z: 1.24, grip: 3.2, brake: 0.55, handbrake: 0, axle: 0, driven: false };
  const REAR = { z: -1.36, grip: 3.9, brake: 0.35, handbrake: 1, axle: 0.12, driven: true };

  const STEER_LIMIT = (36 * Math.PI) / 180;
  const STEER_RATE = 0.055;
  const ACKERMANN = 0.1;
  const SPIN_ASSIST = { force: 1.2, speed: 1.6 };

  const IDLE = 900;
  const REDLINE = 6800;
  const UPSHIFT = 5600;
  const DOWNSHIFT = UPSHIFT * 0.68;
  const POWER = 2;
  const ENGINE_RATE = 0.2;
  const TORQUE_PER_WHEEL = 0.125;
  const SHIFT_STEPS = 28;
  const RATIOS = [2.6, 1.9, 1.5, 1.22, 1];
  const GEARS = new Map([
    [-1, { ratio: -2.8, low: -9000, high: 0 }],
    ...RATIOS.map((ratio, i) => [i + 1, { ratio, high: UPSHIFT / ratio, low: i ? DOWNSHIFT / RATIOS[i - 1] : -1 }]),
  ]);

  const { abs, cos, exp, hypot, max, min, sign, sin } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const mix = (from, to, amount) => from + (to - from) * clamp(amount, 0, 1);
  const approach = (dt, rate) => 1 - exp(-dt * rate);

  const curve = (...keys) => (x) => {
    const at = clamp(x, keys[0][0], keys.at(-1)[0]);
    const i = max(1, keys.findIndex(([edge]) => edge >= at));
    const [[x0, y0, s0], [x1, y1, s1]] = [keys[i - 1], keys[i]];
    const width = x1 - x0;
    const t = (at - x0) / width;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * s0 * width + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * s1 * width;
  };
  const forwardFriction = curve([0, 0, 0], [0.2, 1, 0], [0.5, 0.95, -0.14], [1.2, 0.86, -0.06], [3, 0.8, 0]);
  const sidewaysFriction = curve([0, 0, 0], [0.22, 1, 0], [0.5, 0.9, -0.18367347], [1.2, 0.82, 0]);
  const torqueCurve = curve([0, 0.95, 0], [3.6, 1, 0], [5.6, 0.95, -0.0625], [6.8, 0, 0]);
  const steerCurve = curve([0, 1, 0], [8, 0.62, -0.04111111], [18, 0.26, -0.018518519], [35, 0.12, 0]);
  const assistCurve = curve([0, 0, 0], [2, 0, 0], [6, 1, 0]);
  const downforceCurve = curve([0, 0, 0], [30, 1, 0]);

  const REST = TRAVEL * (1 - GRAVITY / (4 * SPRING.force));
  const createWheel = (axle, x) => ({ ...axle, x, distance: REST, extension: REST / TRAVEL, grounded: true, raw: 0, current: 0, long: 0, side: 0, slide: 0, spin: 0 });
  const createBody = () => ({
    wheels: [createWheel(FRONT, 0.74), createWheel(FRONT, -0.74), createWheel(REAR, 0.74), createWheel(REAR, -0.74)],
    height: REST + WHEEL_RADIUS,
    lift: 0,
    pitch: 0,
    pitchRate: 0,
    roll: 0,
    rollRate: 0,
    engineRpm: 0,
    torque: 0,
    feedback: 0,
    shift: 0,
    steer: 0,
    reversing: false,
    rest: 0,
  });

  const createDrive = () => {
    const state = { slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, events: [] };
    let body = createBody();

    const reset = () => {
      body = createBody();
      Object.assign(state, { slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, events: [] });
    };

    const pedals = ({ throttle, brake, reverse }) => (reverse ? { accel: brake, back: throttle } : { accel: throttle, back: brake });

    const turnEngine = ({ accel, back }) => {
      const input = clamp(body.reversing && accel <= 0 ? back : accel, 0, 1);
      body.engineRpm = mix(body.engineRpm, input * REDLINE, ENGINE_RATE);
      body.torque = body.feedback > body.engineRpm ? 0 : torqueCurve(body.feedback * 0.001) * mix(body.torque, input > 0 ? POWER : 0, ENGINE_RATE);
    };

    const chooseGear = (car, { accel, back }, wheelRpm) => {
      if (body.shift > 0 || !(abs(car.v) > 1 || accel > 0 || back > 0)) return;
      const gear = GEARS.get(car.ge);
      const [above, below] = [car.ge < 0 ? 1 : car.ge + 1, car.ge === 1 ? -1 : car.ge - 1];
      const [upper, lower] = [GEARS.get(above), GEARS.get(below)];
      const leaveReverse = gear.ratio < 0 && (!body.reversing || (accel > 0 && car.v > gear.ratio * 10));
      const goUp = upper && (wheelRpm >= gear.high || leaveReverse) && back <= 0 && !(car.v < 0 && accel === 0);
      const goReverse = gear.ratio > 0 && lower?.ratio < 0 && (body.reversing || (back > 0 && car.v < gear.ratio * 10));
      const goDown = lower && (wheelRpm <= gear.low || goReverse) && !(accel > 0 && lower.ratio <= 0) && (lower.ratio > 0 || car.v < 1);
      if (!goUp && !goDown) return;
      const next = goUp ? above : below;
      if (next > 0 && car.ge > 0) state.events.push({ kind: goUp ? 'up' : 'down', from: car.ge, to: next, rpm: car.rpm, throttle: car.thr });
      car.ge = next;
      body.shift = SHIFT_STEPS;
    };

    const turnGearbox = (car, input) => {
      body.shift = max(0, body.shift - 1);
      const { ratio } = GEARS.get(car.ge);
      const engaged = body.shift === 0;
      const output = engaged ? { rpm: body.engineRpm / ratio, torque: abs(ratio) * body.torque * TORQUE_PER_WHEEL } : { rpm: 0, torque: 0 };
      chooseGear(car, input, body.feedback / abs(ratio));
      const [, , right, left] = body.wheels;
      body.feedback = ((right.current + left.current) / 2) * ratio;
      return output;
    };

    const steer = (car, steering) => {
      body.steer = mix(body.steer, steering * steerCurve(abs(car.v)), STEER_RATE);
      car.st = body.steer * STEER_LIMIT;
    };

    const turnWheel = (wheel, along, forward, drive, { accel, back, handbrake }) => {
      const torque = wheel.driven ? drive.torque : 0;
      const target = wheel.driven ? drive.rpm : 0;
      const hand = wheel.handbrake * handbrake;
      if (wheel.grounded) wheel.raw = along * RPM_PER_SPEED;
      else wheel.raw = mix(wheel.raw, target, torque + wheel.brake * back + hand);
      const brake = wheel.brake * (forward > 0 ? back : clamp(accel, 0, 1)) + (torque < 1e-6 ? wheel.axle : 0);
      const driven = mix(wheel.raw, target, torque);
      wheel.current = mix(wheel.raw, mix(driven, 0, max(brake, hand)), torque + brake + hand);
    };

    const rub = (wheel, along, across, bodyAcross, grip, handbrake) => {
      if (!wheel.grounded) {
        wheel.slide = wheel.spin = 0;
        return [0, 0];
      }
      const forwardSlip = (0.01 * (wheel.raw - wheel.current)) / FORWARD_STRETCH;
      const sidewaysSlip = across * 0.1;
      const dependence = wheel.driven ? (handbrake ? 1.45 : 1.85) : 2;
      const long = forwardFriction(abs(forwardSlip)) * -sign(forwardSlip) * FORWARD_GRIP;
      const side = sidewaysFriction(abs(sidewaysSlip)) * -sign(sidewaysSlip) * wheel.grip * clamp(dependence - clamp(abs(forwardSlip), 0, 1), 0, 1);
      const press = (1 - SPRING_SHARE + (1 - wheel.extension) * SPRING_SHARE * clamp(abs(bodyAcross) * 10, 0, 1)) * grip;
      wheel.spin = clamp((abs(forwardSlip) * FORWARD_STRETCH * 2 - 3) / 3, 0, 1);
      wheel.slide = max(clamp((abs(across) - 2.2) / 3, 0, 1), wheel.spin);
      return [long * press, side * press];
    };

    const spring = (wheel, travel) => {
      if (!wheel.grounded) return 0;
      const push = SPRING.force * (1 - wheel.extension - SPRING.damping * clamp(travel, -1, 1));
      const stop = wheel.extension === 0 ? -(clamp(travel, -2, 0) + min(0, wheel.distance)) * SPRING.bump : 0;
      return push + stop;
    };

    const advance = (car, input) => {
      const controls = { ...pedals(input), handbrake: input.handbrake ? 1 : 0 };
      if (controls.back > 0 && car.v < 1) body.reversing = true;
      else if (car.v >= 0) body.reversing = false;

      turnEngine(controls);
      const drive = turnGearbox(car, controls);
      steer(car, input.steering);

      const total = { long: 0, side: 0, up: 0, yaw: 0, pitch: 0, roll: 0 };
      const grounded = body.wheels.filter((wheel) => wheel.grounded).length;
      for (const wheel of body.wheels) {
        const travel = body.lift + body.pitchRate * wheel.z - body.rollRate * wheel.x;
        wheel.extension = clamp(wheel.distance / TRAVEL, 0, 1);
        const up = spring(wheel, travel);

        const reach = wheel.distance + WHEEL_RADIUS;
        const forward = car.v - car.w * wheel.x + body.pitchRate * reach;
        const across = car.vl + car.w * wheel.z - body.rollRate * reach;
        const turn = wheel.driven ? 0 : car.st * (sign(car.st) === sign(wheel.x) ? 1 + ACKERMANN : 1 - ACKERMANN);
        const [s, c] = [sin(turn), cos(turn)];
        const along = forward * c + across * s;
        const slipping = across * c - forward * s;
        turnWheel(wheel, along, car.v, drive, controls);
        const [push, hold] = rub(wheel, along, slipping, across, input.grip, controls.handbrake);
        wheel.long = mix(wheel.long, push * c - hold * s, 1 - FRICTION_SMOOTHNESS);
        wheel.side = mix(wheel.side, push * s + hold * c, 1 - FRICTION_SMOOTHNESS);
        const [long, side] = wheel.grounded ? [wheel.long, wheel.side] : [0, 0];

        total.long += long;
        total.side += side;
        total.up += up;
        total.yaw += side * wheel.z - long * wheel.x;
        total.pitch += up * wheel.z + long * reach;
        total.roll -= up * wheel.x + side * reach;
      }

      const assist = grounded && controls.handbrake ? (input.steering * SPIN_ASSIST.speed * (car.v < 0 && controls.back > 0 ? -1 : 1) - car.w) * SPIN_ASSIST.force * assistCurve(abs(car.vl)) * (grounded / 4) : 0;
      const hill = GRAVITY * 0.55 * sin(input.slope);
      const before = car.v;
      const calm = 1 - LINEAR_DAMPING * STEP;
      const still = 1 - ANGULAR_DAMPING * STEP;
      car.v = (car.v + (total.long - hill + car.w * car.vl) * STEP) * calm;
      car.vl = (car.vl + (total.side - car.w * before) * STEP) * calm;
      car.w = (car.w + (total.yaw / INERTIA.yaw + assist) * STEP) * still;
      body.lift = (body.lift + (total.up - GRAVITY - DOWNFORCE * downforceCurve(abs(car.v))) * STEP) * calm;
      body.pitchRate = (body.pitchRate + (total.pitch / INERTIA.pitch) * STEP) * still;
      body.rollRate = (body.rollRate + (total.roll / INERTIA.roll) * STEP) * still;
      body.height += body.lift * STEP;
      body.pitch = clamp(body.pitch + body.pitchRate * STEP, -0.4, 0.4);
      body.roll = clamp(body.roll + body.rollRate * STEP, -0.4, 0.4);
      for (const wheel of body.wheels) {
        wheel.distance = body.height + body.pitch * wheel.z - body.roll * wheel.x - WHEEL_RADIUS;
        wheel.grounded = wheel.distance < TRAVEL;
      }
      car.lat += (total.side - car.lat) * approach(STEP, 9);
    };

    const step = (car, dt, input) => {
      if (!(dt > 0)) return;
      const speed = car.v;
      car.lat ??= 0;
      car.thr += (input.throttle - car.thr) * approach(dt, input.throttle > car.thr ? 14 : 20);
      for (body.rest += dt; body.rest >= STEP; body.rest -= STEP) advance(car, input);
      car.a += car.w * dt;
      if (!input.throttle && abs(car.v) < 0.12 && abs(car.vl) < 0.3 && abs(input.slope) < 0.14) car.v = car.vl = car.w = 0;

      const idle = IDLE + input.throttle * (body.shift > 0 ? 0 : IDLE);
      car.rpm += (clamp(abs(body.feedback), idle, REDLINE) - car.rpm) * approach(dt, 10);
      car.ax += ((car.v - speed) / max(dt, 0.004) - car.ax) * approach(dt, 8);
      car.brk = input.brake > 0.08 || input.handbrake ? 1 : 0;
      car.gt = body.shift * STEP;
      const [right, left, rearRight, rearLeft] = body.wheels;
      state.slipFront = max(right.slide, left.slide) * 0.85;
      state.slipRear = max(rearRight.slide, rearLeft.slide) * 0.6;
      state.spin = max(rearRight.spin, rearLeft.spin);
      state.angle = car.v > 3 ? Math.atan2(car.vl, car.v) : 0;
      state.pitch = body.pitch;
      state.roll = -body.roll;
    };

    return { state, step, reset };
  };

  globalThis.__drive = { createDrive, REDLINE, IDLE, WHEEL_RADIUS };
})();

(() => {
  const GRAVITY = 9.81;
  const MASS = 1480;
  const YAW_INERTIA = 2100;
  const WHEELBASE = 2.45;
  const TO_FRONT = 1.42;
  const TO_REAR = WHEELBASE - TO_FRONT;
  const CENTER_HEIGHT = 0.46;
  const WHEEL_RADIUS = 0.34;
  const FINAL_DRIVE = 4.6;
  const GEARS = [0, 3.91, 2.29, 1.58, 1.18, 0.94, 0.79, 0.62];
  const REVERSE = 3.4;
  const IDLE = 900;
  const REDLINE = 7500;
  const FRONT_GRIP = { mu: 1.18, stiffness: 9.5, shape: 1.4 };
  const REAR_GRIP = { mu: 1.24, stiffness: 11, shape: 1.42 };
  const MAX_STEP = 1 / 240;
  const TORQUE = [[0, 300], [1500, 400], [3000, 490], [5000, 530], [6500, 520], [7500, 450], [9000, 300]];

  const { abs, atan, atan2, cos, exp, hypot, max, min, sign, sin } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const mix = (from, to, amount) => from + (to - from) * amount;
  const approach = (dt, rate) => 1 - exp(-dt * rate);

  const torqueAt = (rpm) => {
    const i = max(1, TORQUE.findIndex(([edge]) => edge >= rpm));
    const [[r0, t0], [r1, t1]] = [TORQUE[i - 1], TORQUE[i]];
    return mix(t0, t1, clamp((rpm - r0) / (r1 - r0), 0, 1));
  };
  const ratioOf = (gear) => (gear < 0 ? -REVERSE : GEARS[gear]) * FINAL_DRIVE;
  const rpmAt = (wheel, gear) => abs((wheel * ratioOf(gear) * 60) / (2 * Math.PI));
  const slipCurve = (slip, { stiffness, shape }) => sin(shape * atan(stiffness * slip));

  const createDrive = () => {
    const state = { wheel: 0, shift: 0, hold: 0, slide: 0, slipRear: 0, slipFront: 0, spin: 0, load: 0, drift: 0, angle: 0, events: [] };

    const reset = () => Object.assign(state, { wheel: 0, shift: 0, hold: 0, slide: 0, slipRear: 0, slipFront: 0, spin: 0, load: 0, drift: 0, angle: 0, events: [] });

    const changeGear = (car, gear, time) => {
      state.events.push({ kind: gear > car.ge ? 'up' : 'down', from: car.ge, to: gear, rpm: car.rpm, throttle: car.thr });
      car.ge = gear;
      car.gt = state.shift = time;
      state.hold = 0.45;
    };

    const chooseGear = (car, { reverse, brake, handbrake }) => {
      if (reverse) {
        car.ge = -1;
        return;
      }
      if (car.ge < 1) car.ge = 1;
      if (state.shift > 0 || state.hold > 0) return;
      const ground = abs(car.v) / WHEEL_RADIUS;
      const wheel = mix(state.wheel, ground, state.drift > 0.3 ? 0.6 : 0.15);
      const up = mix(5200, 7250, car.thr);
      const down = mix(1300, 3500, car.thr);
      const lowest = state.drift > 0.3 && abs(car.v) > 6 ? 2 : 1;
      if (!brake && !handbrake && car.ge < GEARS.length - 1 && rpmAt(wheel, car.ge) > up) changeGear(car, car.ge + 1, 0.13);
      else if (car.ge > lowest && rpmAt(ground, car.ge) < down && rpmAt(ground, car.ge - 1) < up * 0.86) changeGear(car, car.ge - 1, 0.11);
    };

    const steer = (car, dt, { steering }) => {
      const speed = abs(car.v);
      const reach = clamp(atan((WHEELBASE * 12.5) / max(5, speed * speed)) + 0.05, 0.075, 0.58);
      const slideAngle = car.v > 3 ? atan2(car.vl, car.v) : 0;
      const into = max(0, -steering * sign(slideAngle));
      const counter = clamp(slideAngle * mix(1.05, 0.8, into), -0.62, 0.62) * clamp((abs(slideAngle) - 0.06) / 0.12, 0, 1);
      const aim = clamp(steering * mix(reach, max(reach, 0.3), state.drift) + counter, -0.66, 0.66);
      const rate = steering || abs(counter) > 0.02 ? 9 : 7;
      car.st += (aim - car.st) * approach(dt, rate);
    };

    const advance = (car, dt, input) => {
      const { throttle, brake, handbrake, grip, slope } = input;
      state.shift = max(0, state.shift - dt);
      state.hold = max(0, state.hold - dt);
      car.gt = state.shift;

      const speed = hypot(car.v, car.vl);
      const pace = max(abs(car.v), 3);
      const transfer = clamp((MASS * state.load * CENTER_HEIGHT) / WHEELBASE, -4200, 4200);
      const frontLoad = (MASS * GRAVITY * TO_REAR) / WHEELBASE - transfer;
      const rearLoad = (MASS * GRAVITY * TO_FRONT) / WHEELBASE + transfer;

      const ratio = ratioOf(car.ge);
      const wheelRpm = rpmAt(state.wheel, car.ge);
      const launch = IDLE + throttle * 2900 * clamp(1 - speed / 9, 0, 1);
      const rpm = max(wheelRpm, launch);
      const cut = rpm > REDLINE ? 0 : 1;
      const clutch = state.shift > 0 ? 0.08 : 1;
      const slipAngle = car.v > 3 ? atan2(car.vl, car.v) : 0;
      const wantsSlide = handbrake || abs(slipAngle) > 0.14;
      state.drift += ((wantsSlide && speed > 4 ? 1 : 0) - state.drift) * approach(dt, wantsSlide ? 12 : 2.2);

      const rearSide = (car.vl - car.w * TO_REAR) / pace;
      const allowed = mix(0.13, 0.62, state.drift);
      const longSlip = (state.wheel * WHEEL_RADIUS - car.v) / pace;
      const control = clamp(1 - (abs(longSlip) - allowed) / 0.12, 0, 1);
      const calm = 1 - 0.75 * clamp((abs(slipAngle) - 0.62) / 0.35, 0, 1);
      const engine = torqueAt(rpm) * car.thr * cut * clutch * control * calm * ratio * 0.9;
      const drag = throttle < 0.05 ? -sign(state.wheel) * min(abs(state.wheel) * 40, 45 * abs(ratio) * clutch) : 0;
      const brakeTorque = brake * 2100 + (handbrake ? 3000 : 0);

      const inertia = 4 + 0.11 * ratio * ratio * clutch;
      const slip = max(hypot(longSlip, rearSide), 1e-4);
      const rearForce = REAR_GRIP.mu * grip * rearLoad * slipCurve(slip, REAR_GRIP);
      let rearLong = (rearForce * longSlip) / slip;
      const rearLateral = (-rearForce * rearSide) / slip;
      const stiffness = ((rearForce / slip) * WHEEL_RADIUS) / pace;
      const free = state.wheel + (dt * (engine + drag - rearLong * WHEEL_RADIUS)) / (inertia + dt * stiffness * WHEEL_RADIUS);
      const stop = (dt * brakeTorque) / (inertia + dt * stiffness * WHEEL_RADIUS);
      state.wheel = abs(free) <= stop ? 0 : free - sign(free) * stop;
      rearLong = (rearForce * ((state.wheel * WHEEL_RADIUS - car.v) / pace)) / max(slip, abs((state.wheel * WHEEL_RADIUS - car.v) / pace));

      const steerSin = sin(car.st);
      const steerCos = cos(car.st);
      const hubSide = car.vl + car.w * TO_FRONT;
      const tireLong = car.v * steerCos + hubSide * steerSin;
      const tireSide = (hubSide * steerCos - car.v * steerSin) / max(abs(tireLong), 3);
      const frontLimit = FRONT_GRIP.mu * grip * frontLoad;
      const frontBrake = -sign(tireLong) * min(brake * 11500, frontLimit * 0.92) * clamp(abs(tireLong) * 2, 0, 1);
      const left = Math.sqrt(max(0.1, 1 - (frontBrake / frontLimit) ** 2));
      const frontLateral = -sign(tireSide) * frontLimit * slipCurve(abs(tireSide), FRONT_GRIP) * left;

      const air = 0.42 * car.v * abs(car.v) + (speed > 0.05 ? sign(car.v) * 190 : 0);
      const forceLong = rearLong + frontBrake * steerCos - frontLateral * steerSin - air - MASS * GRAVITY * 0.55 * sin(slope);
      const forceSide = rearLateral + frontLateral * steerCos + frontBrake * steerSin;
      const yaw = (frontLateral * steerCos + frontBrake * steerSin) * TO_FRONT - rearLateral * TO_REAR;
      const brakeSpin = car.w * (0.35 + 2.6 * state.drift * (1 - abs(input.steering)) + 3.2 * clamp((abs(slipAngle) - 0.5) / 0.4, 0, 1));

      const turn = -sign(slipAngle);
      const wanted = 0.26 + 0.32 * input.steering * turn;
      const holding = state.drift * car.thr * clamp((speed - 5) / 4, 0, 1) * clamp((abs(slipAngle) - 0.1) / 0.1, 0, 1);
      const balance = turn * holding * clamp((wanted - abs(slipAngle)) * 9, -3.2, 3.2);

      const accel = forceLong / MASS;
      const side = forceSide / MASS;
      const before = car.v;
      car.v += (accel + car.w * car.vl) * dt;
      car.vl += (side - car.w * before) * dt;
      car.w += (yaw / YAW_INERTIA - brakeSpin + balance) * dt;
      if (speed < 5) {
        const settle = approach(dt, 10) * (1 - speed / 5);
        car.w += ((car.v * Math.tan(car.st)) / WHEELBASE - car.w) * settle;
        car.vl -= car.vl * settle;
      }
      car.a += car.w * dt;

      state.load += (accel - state.load) * approach(dt, 7);
      car.lat += (side - car.lat) * approach(dt, 9);
      car.rpm += ((state.shift > 0 ? min(rpm, wheelRpm + 250) : rpm) - car.rpm) * approach(dt, state.shift > 0 ? 26 : 34);
      state.angle = slipAngle;
      state.spin = abs(longSlip);
      state.slipRear = speed > 2 || state.spin > 0.2 ? slip : 0;
      state.slipFront = speed > 2 ? abs(tireSide) : 0;
    };

    const step = (car, dt, input) => {
      if (!(dt > 0)) return;
      const speed = car.v;
      car.lat ??= 0;
      car.thr += (input.throttle - car.thr) * approach(dt, input.throttle > car.thr ? 9 : 16);
      const count = Math.ceil(dt / MAX_STEP);
      for (let i = 0; i < count; i++) {
        chooseGear(car, input);
        steer(car, dt / count, input);
        advance(car, dt / count, input);
      }
      if (!input.throttle && abs(car.v) < 0.12 && abs(input.slope) < 0.14) car.v = car.vl = state.wheel = 0;
      car.ax += ((car.v - speed) / max(dt, 0.004) - car.ax) * approach(dt, 8);
      car.brk = input.brake > 0.08 || input.handbrake ? 1 : 0;
    };

    return { state, step, reset };
  };

  globalThis.__drive = { createDrive, REDLINE, IDLE, WHEEL_RADIUS };
})();

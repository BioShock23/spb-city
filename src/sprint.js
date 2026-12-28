(() => {
  const STEP = 1 / 240;
  const DOUBLE_TAP = 320;
  const FRESH = 150;
  const BOOST = 1.2;
  const HOLD_OFF = 0.35;
  const MOVING = 5;
  const READY = 0.3;
  const WALK_SPEED = 4.2;
  const STRIDE = 1.75;
  const RUN_STRIDE = 0.5;

  const POSES = {
    pistol: {
      run: { at: [0.055, -0.1, -0.4], turn: [0.3, 0.22, 0.12] },
      high: { at: [0.19, -0.045, -0.4], turn: [1.2, 0.2, 0.3] },
    },
    rifle: {
      run: { at: [0.045, -0.115, -0.47], turn: [0.14, 0.36, 0.28] },
      high: { at: [0.23, -0.05, -0.5], turn: [1.15, 0.25, 0.4] },
    },
    shotgun: {
      run: { at: [0.05, -0.125, -0.52], turn: [0.14, 0.36, 0.25] },
      high: { at: [0.23, -0.03, -0.56], turn: [1.12, 0.25, 0.4] },
    },
  };
  const GAIT = {
    run: { shift: [0.02, 0.011, 0.012], turn: [0.035, 0.06, 0.05] },
    high: { shift: [0.018, 0.016, 0.02], turn: [0.06, 0.05, 0.09] },
  };
  const LOOK = { run: [0.003, 0.006], high: [0.005, 0.012] };
  const FREE_HAND = { at: [-0.2, -0.19, -0.4], turn: [0.55, -0.15, 0.1], swing: [0.035, 0.06, -0.08], bend: 0.3 };

  const createFollower = () => {
    let [value, speed, rest] = [0, 0, 0];
    return {
      step: (target, dt) => {
        const [frequency, damping] = target > value ? [15, 0.72] : [24, 0.9];
        for (rest += dt; rest >= STEP; rest -= STEP) {
          speed += (frequency ** 2 * (target - value) - 2 * damping * frequency * speed) * STEP;
          value += speed * STEP;
        }
      },
      get value() {
        return value;
      },
    };
  };

  const blend = (hip, run, high, carry, raise) =>
    hip.map((value, i) => value + (run[i] - value) * (carry - raise) + (high[i] - value) * raise);

  const cadence = (speed) => Math.min(speed, WALK_SPEED) * STRIDE + Math.max(0, speed - WALK_SPEED) * RUN_STRIDE;

  const createSprint = () => {
    const [carry, raise] = [createFollower(), createFollower()];
    const held = new Set();
    let [touchedAt, doubled, askedAt, tactical, pause] = [-Infinity, false, -Infinity, false, 0];

    addEventListener('keydown', ({ code, repeat }) => {
      if (repeat || (code !== 'ShiftLeft' && code !== 'ShiftRight')) return;
      const now = performance.now();
      held.add(code);
      doubled ||= now - touchedAt < DOUBLE_TAP;
      touchedAt = now;
    }, true);
    addEventListener('keyup', ({ code }) => {
      if (!held.delete(code)) return;
      touchedAt = performance.now();
      if (!held.size) doubled = false;
    }, true);
    addEventListener('blur', () => {
      held.clear();
      doubled = false;
    });

    const interrupt = () => {
      doubled = false;
      pause = HOLD_OFF;
    };

    const ask = (wanted, forward, busy) => {
      if (busy) interrupt();
      const running = Boolean(wanted) && pause <= 0;
      tactical = running && doubled && forward > 0;
      if (running) askedAt = performance.now();
      return running;
    };

    const step = (dt, { speed, reloading }) => {
      pause = Math.max(0, pause - dt);
      const running = performance.now() - askedAt < FRESH && pause <= 0 && speed > MOVING && !reloading;
      carry.step(running ? 1 : 0, dt);
      raise.step(running && tactical ? 1 : 0, dt);
    };

    const sum = (from, axis) => from.run[axis] * (carry.value - raise.value) + from.high[axis] * raise.value;
    const waves = (phase) => ({ side: Math.sin(phase), step: Math.cos(phase * 2) });

    const place = (name, hip, phase) => {
      const { run, high } = POSES[name];
      const { side, step: beat } = waves(phase);
      const gait = (kind, axis) => GAIT.run[kind][axis] * (carry.value - raise.value) + GAIT.high[kind][axis] * raise.value;
      const [shift, sway] = [[side, beat, side], [beat, side, side]];
      return {
        at: blend(hip.at, run.at, high.at, carry.value, raise.value).map((value, i) => value + shift[i] * gait('shift', i)),
        turn: blend(hip.turn, run.turn, high.turn, carry.value, raise.value).map((value, i) => value + sway[i] * gait('turn', i)),
      };
    };

    const hand = (phase) => {
      const { side } = waves(phase);
      const { at, turn, swing, bend } = FREE_HAND;
      return { at: at.map((value, i) => value + swing[i] * side), turn: [turn[0] + bend * side, turn[1], turn[2]] };
    };

    const look = (phase) => {
      const { side, step: beat } = waves(phase);
      return [beat * sum(LOOK, 0), 0, side * sum(LOOK, 1)];
    };

    return {
      ask, step, place, hand, look, interrupt,
      boost: () => (tactical ? BOOST : 1),
      get carry() { return carry.value; },
      get raise() { return raise.value; },
      get ready() { return Math.max(carry.value, raise.value) < READY; },
    };
  };

  window.__sprint = { createSprint, cadence };
})();

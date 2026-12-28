(() => {
  const STEP = 1 / 240;
  const REST_TIME = 0.28;

  const PROFILES = {
    pistol: {
      pivot: [0, -0.1, 0.13], first: 1, burst: 0.85,
      back: [0.03, 38, 0.6], lift: [0.008, 26, 0.5], side: [0.003, 30, 0.5],
      pitch: [0.2, 27, 0.5], yaw: [0.03, 24, 0.45], roll: [0.05, 22, 0.4],
      view: { pitch: [0.007, 34, 0.4], yaw: [0.0025, 30, 0.4], roll: [0.006, 28, 0.35], zoom: [0.008, 30, 0.6] },
    },
    rifle: {
      pivot: [0, -0.02, 0.27], first: 1.35, burst: 0.8,
      back: [0.034, 42, 0.55], lift: [0.004, 30, 0.5], side: [0.004, 34, 0.45],
      pitch: [0.034, 32, 0.45], yaw: [0.016, 30, 0.4], roll: [0.045, 26, 0.38],
      view: { pitch: [0.0045, 40, 0.35], yaw: [0.0025, 36, 0.35], roll: [0.006, 32, 0.32], zoom: [0.008, 32, 0.6] },
    },
    shotgun: {
      pivot: [0, -0.05, 0.3], first: 1, burst: 1,
      back: [0.085, 26, 0.55], lift: [0.012, 18, 0.5], side: [0.007, 20, 0.45],
      pitch: [0.15, 18, 0.5], yaw: [0.03, 18, 0.42], roll: [0.09, 16, 0.4],
      view: { pitch: [0.024, 24, 0.4], yaw: [0.007, 22, 0.4], roll: [0.02, 20, 0.35], zoom: [0.03, 22, 0.6] },
    },
  };
  const PUMP = {
    pull: { back: 0.02, pitch: 0.05, roll: -0.1, lift: -0.012 },
    push: { back: -0.022, pitch: -0.035, roll: 0.05, lift: 0.006 },
  };
  const AXES = ['back', 'lift', 'side', 'pitch', 'yaw', 'roll'];
  const VIEW_AXES = ['pitch', 'yaw', 'roll', 'zoom'];

  const speedForPeak = (peak, frequency, damping) =>
    peak * frequency * Math.exp((damping / Math.sqrt(1 - damping ** 2)) * Math.acos(damping));

  const createSpring = ([peak, frequency, damping]) => {
    let [value, speed] = [0, 0];
    return {
      peak,
      push: (reach) => (speed += speedForPeak(reach, frequency, damping)),
      step: (dt) => {
        speed -= (frequency ** 2 * value + 2 * damping * frequency * speed) * dt;
        value += speed * dt;
      },
      get value() {
        return value;
      },
    };
  };

  const createSprings = (axes, settings) => Object.fromEntries(axes.map((axis) => [axis, createSpring(settings[axis])]));
  const vary = (amount) => 1 - amount + Math.random() * amount * 2;

  const createRecoil = (name) => {
    const profile = PROFILES[name];
    const gun = createSprings(AXES, profile);
    const view = createSprings(VIEW_AXES, profile.view);
    const springs = [...Object.values(gun), ...Object.values(view)];
    let [idle, rest, side] = [REST_TIME, 0, 1];

    const shot = () => {
      const strength = idle >= REST_TIME ? profile.first : profile.burst;
      idle = 0;
      side = Math.random() < 0.7 ? -side : side;
      for (const axis of ['back', 'lift', 'pitch']) gun[axis].push(gun[axis].peak * strength * vary(0.12));
      for (const axis of ['side', 'yaw', 'roll']) gun[axis].push(gun[axis].peak * strength * side * vary(0.45));
      for (const axis of ['pitch', 'zoom']) view[axis].push(view[axis].peak * strength * vary(0.15));
      for (const axis of ['yaw', 'roll']) view[axis].push(view[axis].peak * strength * -side * vary(0.4));
    };

    const nudge = ({ view: look = {}, ...reaches }) => {
      for (const [axis, reach] of Object.entries(reaches)) gun[axis].push(reach);
      for (const [axis, reach] of Object.entries(look)) view[axis].push(reach);
    };

    return {
      pivot: profile.pivot,
      shot,
      nudge,
      pump: (stage) => nudge(PUMP[stage]),
      step: (dt) => {
        idle += dt;
        for (rest += dt; rest >= STEP; rest -= STEP) springs.forEach((spring) => spring.step(STEP));
      },
      shift: () => [gun.side.value, gun.lift.value, gun.back.value],
      turn: () => [gun.pitch.value, gun.yaw.value, gun.roll.value],
      view: () => ({ turn: [view.pitch.value, view.yaw.value, view.roll.value], zoom: view.zoom.value }),
    };
  };

  window.__createRecoil = createRecoil;
})();

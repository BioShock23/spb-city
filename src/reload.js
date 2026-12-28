(() => {
  const ZERO = [0, 0, 0];
  const add = (a, b) => a.map((value, i) => value + b[i]);

  const slopeBetween = (before, after, left, right) => {
    if (before * after <= 0) return 0;
    const [a, b] = [2 * right + left, right + 2 * left];
    return (a + b) / (a / before + b / after);
  };

  const curve = (keys) => {
    const times = keys.map(([time]) => time);
    const points = keys.map(([, ...vectors]) => vectors.flat());
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    const rates = gaps.map((gap, i) => points[i].map((value, axis) => (points[i + 1][axis] - value) / gap));
    const slopes = points.map((point, i) => point.map((_, axis) =>
      (i === 0 || i === points.length - 1 ? 0 : slopeBetween(rates[i - 1][axis], rates[i][axis], gaps[i - 1], gaps[i]))));
    return (time) => {
      if (time <= times[0]) return points[0];
      const next = times.findIndex((at) => at > time);
      if (next < 0) return points[points.length - 1];
      const [i, gap] = [next - 1, gaps[next - 1]];
      const t = (time - times[i]) / gap;
      const [a, b, c, d] = [(1 + 2 * t) * (1 - t) ** 2, t * (1 - t) ** 2 * gap, t * t * (3 - 2 * t), t * t * (t - 1) * gap];
      return points[i].map((value, axis) => a * value + b * slopes[i][axis] + c * points[next][axis] + d * slopes[next][axis]);
    };
  };
  const pair = (values) => ({ shift: values.slice(0, 3), turn: values.slice(3, 6) });

  const animate = ({ gun, hand, magazine, steps, duration }) => {
    const [gunAt, handAt] = [curve(gun), curve(hand)];
    return { duration, steps, pose: (now) => ({ gun: pair(gunAt(now)), hand: pair(handAt(now)), magazine: magazine(now) }) };
  };

  const FREE_FALL = { velocity: [-0.05, -0.55, 0.05], spin: [0.8, 0.3, 0.6] };
  const FLUNG = { velocity: [-1.15, -0.15, -0.1], spin: [1.5, 1, 7] };
  const SEAT = { lift: 0.012, pitch: 0.045, roll: 0.03, view: { pitch: 0.004, roll: 0.003 } };
  const TAP = { lift: 0.007, pitch: 0.022, roll: 0.02, view: { pitch: 0.002 } };
  const RELEASE = { lift: -0.004, pitch: 0.012, roll: -0.03 };
  const SLAP = { side: 0.008, back: 0.01, yaw: 0.03, roll: 0.06, view: { yaw: 0.002, roll: 0.004 } };

  const RIFLE_GRAB = [-0.004, -0.07, 0.165];
  const RIFLE_POUCH = [[-0.1, -0.5, 0.15], [0.4, 0, 0.3]];
  const rifle = ({ dry }) => {
    const end = dry ? 2.4 : 1.95;
    return animate({
      duration: end,
      gun: [
        [0, ZERO, ZERO],
        [0.2, [0, 0.05, -0.05], [0.16, 0.14, -0.2]],
        ...(dry
          ? [[0.38, [0.02, 0.075, -0.09], [0.22, 0.26, 0.02]], [0.52, [-0.01, 0.1, -0.1], [0.3, 0.34, -0.72]], [0.74, [0.01, 0.1, -0.1], [0.26, 0.38, -0.46]]]
          : [[0.42, [0.01, 0.1, -0.1], [0.27, 0.36, -0.48]]]),
        [1.1, [0.01, 0.088, -0.1], [0.23, 0.36, -0.4]],
        [1.42, [0.012, 0.096, -0.09], [0.2, 0.34, -0.33]],
        ...(dry
          ? [[1.8, [0.02, 0.07, -0.09], [0.1, 0.36, 0.12]], [2, [0.018, 0.064, -0.08], [0.08, 0.33, 0.1]], [2.2, [0, 0.004, 0.006], [-0.03, -0.02, 0.05]]]
          : [[1.72, [0, 0.004, 0.008], [-0.035, -0.02, 0.06]]]),
        [end, ZERO, ZERO],
      ],
      hand: [
        [0, ZERO, ZERO],
        [0.1, [-0.012, -0.02, 0.01], [0, 0, 0.1]],
        [0.4, ...RIFLE_POUCH],
        [0.74, ...RIFLE_POUCH],
        [1.02, [-0.035, -0.2, 0.185], [0.4, 0, 0.16]],
        [1.13, [-0.006, -0.115, 0.168], [0.08, 0, 0.02]],
        [1.2, RIFLE_GRAB, ZERO],
        [1.27, RIFLE_GRAB, ZERO],
        [1.36, add(RIFLE_GRAB, [-0.004, -0.05, 0]), [0.06, 0, 0]],
        [1.42, RIFLE_GRAB, ZERO],
        [1.47, RIFLE_GRAB, ZERO],
        ...(dry
          ? [[1.72, [-0.085, -0.01, 0.175], [0, -0.2, 0.35]], [1.88, [-0.038, 0.03, 0.17], [0, 0, 0.1]], [1.95, [-0.038, 0.03, 0.17], [0, 0, 0.1]], [2.12, [-0.045, -0.03, 0.06], [0, 0, 0.14]]]
          : [[1.65, [-0.03, -0.05, 0.06], [0, 0, 0.12]]]),
        [end - 0.08, ZERO, ZERO],
      ],
      magazine: (now) => (now < 0.46 ? 'fitted' : now < 0.6 ? 'none' : now < 1.24 ? 'held' : 'fitted'),
      steps: [
        { at: 0.46, sound: 'magazineOut', nudge: RELEASE, drop: dry ? FLUNG : FREE_FALL },
        { at: 1.18, sound: 'magazineIn', nudge: SEAT },
        { at: 1.4, nudge: TAP, load: true },
        ...(dry ? [{ at: 1.88, sound: 'bolt', nudge: SLAP, unlock: true }] : []),
      ],
    });
  };

  const PISTOL_POUCH = [[-0.08, -0.5, 0.1], [0.4, 0, 0.3]];
  const pistol = ({ dry }) => {
    const end = dry ? 1.7 : 1.35;
    return animate({
      duration: end,
      gun: [
        [0, ZERO, ZERO],
        ...(dry
          ? [[0.16, [-0.01, 0.06, -0.06], [0.24, 0.2, 0.14]], [0.31, [-0.02, 0.1, -0.1], [0.3, 0.5, -0.6]], [0.5, [-0.01, 0.1, -0.1], [0.24, 0.56, -0.28]]]
          : [[0.24, [-0.01, 0.1, -0.1], [0.26, 0.54, -0.3]]]),
        [0.8, [-0.01, 0.09, -0.1], [0.22, 0.55, -0.24]],
        [0.98, [-0.01, 0.095, -0.09], [0.18, 0.5, -0.18]],
        ...(dry
          ? [[1.22, [-0.01, 0.06, -0.07], [0.1, 0.3, 0.06]], [1.34, [-0.008, 0.05, -0.06], [0.08, 0.25, 0.05]], [1.52, [0, 0.003, 0.004], [-0.04, -0.01, 0.02]]]
          : [[1.17, [0, 0.003, 0.004], [-0.04, -0.01, 0.02]]]),
        [end, ZERO, ZERO],
      ],
      hand: [
        [0, ...PISTOL_POUCH],
        [0.5, ...PISTOL_POUCH],
        [0.74, [-0.03, -0.17, 0.03], [0.4, 0, 0.18]],
        [0.83, [-0.004, -0.075, 0.008], [0.08, 0, 0.03]],
        [0.89, ZERO, ZERO],
        [1, ZERO, ZERO],
        [1.25, ...PISTOL_POUCH],
        [end, ...PISTOL_POUCH],
      ],
      magazine: (now) => (now < 0.27 ? 'fitted' : now < 0.45 ? 'none' : now < 0.95 ? 'held' : 'fitted'),
      steps: [
        { at: 0.27, sound: 'magazineOut', nudge: RELEASE, drop: dry ? FLUNG : FREE_FALL },
        { at: 0.87, sound: 'magazineIn', nudge: { ...SEAT, pitch: 0.09 }, load: true },
        ...(dry ? [{ at: 1.28, sound: 'bolt', nudge: { back: -0.012, pitch: -0.07, roll: 0.03, view: { pitch: -0.002 } }, unlock: true }] : []),
      ],
    });
  };

  const PUMP_TIME = 0.45;
  const SHELL_TIME = 0.52;
  const SHELL_START = 0.34;
  const SHELL_IN = 0.64;
  const PORT = [0, -0.035, 0.255];
  const SHELL_POUCH = [[-0.07, -0.3, 0.28], [0.5, 0, 0.35]];
  const LOADING = [[0, 0.1, -0.1], [0.2, 0.3, -0.55]];
  const shotgun = ({ dry, count }) => {
    const loaded = SHELL_START + SHELL_TIME * count;
    const end = loaded + (dry ? PUMP_TIME + 0.2 : 0.25);
    const shells = Array.from({ length: count }, (_, i) => SHELL_START + SHELL_TIME * i);
    return animate({
      duration: end,
      gun: [
        [0, ZERO, ZERO],
        [0.3, ...LOADING],
        ...shells.map((start, i) => [start + SHELL_TIME * 0.3, add(LOADING[0], [0, i % 2 ? 0.004 : -0.003, 0]), add(LOADING[1], [i % 2 ? 0.02 : -0.01, 0, i % 2 ? -0.03 : 0.03])]),
        [loaded - 0.1, ...LOADING],
        ...(dry ? [[loaded + 0.12, [-0.01, 0.03, -0.02], [0.08, 0.1, -0.12]], [loaded + 0.45, [-0.005, 0.012, 0], [0.02, 0.02, -0.04]]] : [[loaded + 0.12, [0, 0.004, 0.006], [-0.03, -0.01, 0.05]]]),
        [end, ZERO, ZERO],
      ],
      hand: [
        [0, ZERO, ZERO],
        ...shells.flatMap((start) => [
          [start, ...SHELL_POUCH],
          [start + SHELL_TIME * 0.36, add(PORT, [-0.02, -0.06, 0.02]), [0.32, 0, 0.1]],
          [start + SHELL_TIME * 0.52, PORT, [0.05, 0, 0]],
          [start + SHELL_TIME * 0.66, add(PORT, [0, 0.014, -0.035]), ZERO],
          [start + SHELL_TIME * 0.76, add(PORT, [0, 0.01, -0.035]), ZERO],
        ]),
        [loaded + 0.05, ZERO, ZERO],
      ],
      magazine: (now) => (shells.some((start) => now >= start - 0.05 && now < start + SHELL_TIME * SHELL_IN) ? 'held' : 'none'),
      steps: [
        ...shells.map((start) => ({ at: start + SHELL_TIME * SHELL_IN, sound: 'shell', nudge: { lift: 0.006, back: -0.008, pitch: 0.025, roll: 0.02, view: { pitch: 0.0015 } }, load: true })),
        ...(dry ? [{ at: loaded + 0.1, sound: 'pump', pump: true }] : []),
      ],
    });
  };

  window.__reloads = { pistol, rifle, shotgun, PUMP_TIME, RIFLE_GRAB };
})();

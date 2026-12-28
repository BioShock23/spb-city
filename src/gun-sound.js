(() => {
  const { random, tanh, max, exp } = Math;
  const between = (low, high) => low + random() * (high - low);

  const SHOTS = {
    pistol: { level: 0.95, drive: 2.8, crack: [3400, 1, 0.07], body: [1150, 1.1, 0.24], low: [420, 0.9, 0.4], thump: [165, 48, 1, 0.3], tail: 0.3, action: [0.045, 2600, 0.13] },
    rifle: { level: 1.1, drive: 3.6, crack: [4200, 1.2, 0.08], body: [820, 1.25, 0.28], low: [300, 1.05, 0.55], thump: [135, 40, 1.2, 0.38], tail: 0.4, action: [0.034, 3300, 0.12] },
    shotgun: { level: 1.35, drive: 4.2, crack: [2300, 1, 0.12], body: [520, 1.4, 0.5], low: [190, 1.3, 1], thump: [98, 27, 1.4, 0.75], tail: 0.6, action: null },
  };
  const CASINGS = { pistol: [4200, 0.035], rifle: [3500, 0.045], shotgun: [1150, 0.06] };
  const ECHOES = [[0.07, 0.5], [0.13, 0.42], [0.21, 0.34], [0.34, 0.26], [0.52, 0.17]];
  const ECHO_TIME = 1.9;

  const createStreetEcho = (context) => {
    const rate = context.sampleRate;
    const impulse = context.createBuffer(2, Math.round(rate * ECHO_TIME), rate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = impulse.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < samples.length; i++) {
        const time = i / rate;
        const openness = 0.5 * exp(-time * 2.6) + 0.035;
        smooth += (random() * 2 - 1 - smooth) * openness;
        samples[i] = smooth * exp(-time * 3.1) * Math.min(1, time / 0.02) * (1 - time / ECHO_TIME);
      }
      for (const [delay, level] of ECHOES) {
        const start = Math.round((delay + channel * 0.011) * rate);
        for (let i = 0; i < rate * 0.03; i++) samples[start + i] += (random() * 2 - 1) * level * 0.5 * exp(-i / (rate * 0.008));
      }
    }
    return impulse;
  };

  const createGunSound = (context, output) => {
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;

    const gain = (value, target) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(target);
      return node;
    };
    const echo = Object.assign(context.createConvolver(), { buffer: createStreetEcho(context) });
    echo.connect(gain(1, output));
    const mechanics = gain(0.55, output);
    mechanics.connect(gain(0.1, echo));

    const shapers = Object.fromEntries(Object.entries(SHOTS).map(([name, { drive, level, tail }]) => {
      const shaper = context.createWaveShaper();
      shaper.curve = Float32Array.from({ length: 1025 }, (_, i) => tanh(((i - 512) / 512) * drive));
      shaper.oversample = '2x';
      shaper.connect(gain(level * 0.62, output));
      shaper.connect(gain(level * tail, echo));
      return [name, gain(0.5, shaper)];
    }));

    const envelope = (target, start, level, duration, attack = 0.0006) => {
      const node = context.createGain();
      node.gain.setValueAtTime(0.0001, start);
      node.gain.exponentialRampToValueAtTime(max(0.0002, level), start + attack);
      node.gain.exponentialRampToValueAtTime(0.0001, start + attack + duration);
      node.connect(target);
      return node;
    };
    const burst = (target, start, { type, frequency, to = frequency, q = 0.7, level, duration, attack }) => {
      const filter = Object.assign(context.createBiquadFilter(), { type });
      filter.frequency.setValueAtTime(frequency, start);
      filter.frequency.exponentialRampToValueAtTime(to, start + duration);
      filter.Q.value = q;
      filter.connect(envelope(target, start, level, duration, attack));
      const source = Object.assign(context.createBufferSource(), { buffer: noise });
      source.connect(filter);
      source.start(start, random() * 1.2, duration + 0.05);
    };
    const tone = (target, start, { type = 'sine', from, to = from, level, duration }) => {
      const source = Object.assign(context.createOscillator(), { type });
      source.frequency.setValueAtTime(from, start);
      source.frequency.exponentialRampToValueAtTime(to, start + duration);
      source.connect(envelope(target, start, level, duration));
      source.start(start);
      source.stop(start + duration + 0.03);
    };
    const clack = (start, frequency, level, weight = 0) => {
      const pitch = frequency * between(0.95, 1.06);
      burst(mechanics, start, { type: 'bandpass', frequency: pitch, q: 2.4, level: level * 2.4, duration: 0.028 });
      burst(mechanics, start, { type: 'highpass', frequency: 5200, level: level * 0.5, duration: 0.012 });
      for (const ratio of [1, 1.53, 2.37]) tone(mechanics, start, { type: 'triangle', from: pitch * ratio, to: pitch * ratio * 0.97, level: (level * 0.24) / ratio, duration: 0.05 });
      if (weight) tone(mechanics, start, { from: 190, to: 75, level: weight, duration: 0.07 });
    };
    const scrape = (start, from, to, level, duration) =>
      burst(mechanics, start, { type: 'bandpass', frequency: from, to, q: 1.3, level, duration, attack: duration * 0.35 });

    const now = () => context.currentTime + 0.002;
    const steps = {
      dry: (t) => clack(t, 2900, 0.16),
      raise: (t) => { scrape(t, 700, 1600, 0.12, 0.14); clack(t + 0.13, 1500, 0.1, 0.12); },
      magazineOut: (t) => { clack(t, 2300, 0.2); scrape(t + 0.02, 1900, 800, 0.24, 0.16); },
      magazineIn: (t) => { scrape(t - 0.001, 900, 2000, 0.2, 0.09); clack(t + 0.09, 1250, 0.36, 0.42); clack(t + 0.115, 2500, 0.18); },
      bolt: (t) => { clack(t, 2700, 0.24); clack(t + 0.045, 1450, 0.42, 0.46); },
      shell: (t) => { scrape(t, 1100, 2100, 0.16, 0.08); clack(t + 0.075, 1750, 0.24, 0.2); },
      pump: (t) => { scrape(t, 1500, 700, 0.3, 0.1); clack(t + 0.09, 1150, 0.36, 0.34); scrape(t + 0.2, 800, 1700, 0.28, 0.09); clack(t + 0.29, 1500, 0.42, 0.42); },
      pickup: (t) => { clack(t, 850, 0.34, 0.42); for (let i = 0; i < 6; i++) clack(t + 0.09 + i * 0.035, between(2600, 4300), 0.1); clack(t + 0.34, 1300, 0.28, 0.3); },
    };

    return {
      shot(name, { left = 1 } = {}) {
        const { crack, body, low, thump, action } = SHOTS[name];
        const start = now();
        const pitch = between(0.95, 1.05);
        const target = shapers[name];
        burst(target, start, { type: 'highpass', frequency: crack[0] * pitch, level: crack[1], duration: crack[2] });
        burst(target, start, { type: 'lowpass', frequency: body[0] * 4 * pitch, to: body[0] * pitch, level: body[1], duration: body[2] });
        burst(target, start + 0.001, { type: 'lowpass', frequency: low[0] * 2 * pitch, to: low[0] * 0.6, level: low[1], duration: low[2], attack: 0.003 });
        tone(target, start, { from: thump[0] * pitch, to: thump[1], level: thump[2], duration: thump[3] });
        if (action) clack(start + action[0], action[1], action[2] * (1 + (1 - left) * 0.9));
        const [ring, level] = CASINGS[name];
        for (let i = 0, at = between(0.42, 0.55) + (action ? 0 : 0.45); i < 3; at += between(0.05, 0.1) / (i + 1), i++)
          tone(mechanics, start + at, { from: ring * between(0.9, 1.15), level: level / (i + 1), duration: 0.06 });
      },
      play: (step) => steps[step](now()),
    };
  };

  window.__gunSound = { createGunSound };
})();

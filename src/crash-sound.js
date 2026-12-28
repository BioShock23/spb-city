(() => {
  const { max, min, random } = Math;
  const between = (low, high) => low + random() * (high - low);
  const PANEL_TONES = [173, 247, 391, 562, 830, 1270];

  const createCrashSound = (context, output) => {
    const limiter = context.createDynamicsCompressor();
    Object.entries({ threshold: -9, knee: 4, ratio: 12, attack: 0.001, release: 0.12 }).forEach(([name, value]) => (limiter[name].value = value));
    limiter.connect(output);

    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;

    const crusher = context.createWaveShaper();
    crusher.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 4));

    const envelope = (target, start, level, duration, attack = 0.002) => {
      const node = context.createGain();
      node.gain.setValueAtTime(0.0001, start);
      node.gain.exponentialRampToValueAtTime(max(0.0002, level), start + attack);
      node.gain.exponentialRampToValueAtTime(0.0001, start + attack + duration);
      node.connect(target);
      return node;
    };
    const burst = (target, start, { type, frequency, q, level, duration, rate = 1 }) => {
      const filter = Object.assign(context.createBiquadFilter(), { type });
      filter.frequency.value = frequency;
      filter.Q.value = q;
      filter.connect(envelope(target, start, level, duration));
      const source = context.createBufferSource();
      source.buffer = noise;
      source.playbackRate.value = rate;
      source.connect(filter);
      source.start(start, random() * 1.2, duration + 0.05);
    };
    const tone = (target, start, { type = 'sine', from, to = from, level, duration }) => {
      const source = Object.assign(context.createOscillator(), { type });
      source.frequency.setValueAtTime(from, start);
      source.frequency.exponentialRampToValueAtTime(to, start + duration);
      source.connect(envelope(target, start, level, duration));
      source.start(start);
      source.stop(start + duration + 0.05);
    };

    const skidLevel = context.createGain();
    skidLevel.gain.value = 0;
    skidLevel.connect(limiter);
    const skidBand = Object.assign(context.createBiquadFilter(), { type: 'bandpass' });
    skidBand.frequency.value = 920;
    skidBand.Q.value = 6;
    skidBand.connect(skidLevel);
    const skid = Object.assign(context.createBufferSource(), { buffer: noise, loop: true });
    skid.connect(skidBand);
    skid.start();

    return {
      hit(power, { nearness = 1, side = 0 } = {}) {
        const start = context.currentTime + 0.002;
        const place = context.createStereoPanner();
        place.pan.value = side * 0.7;
        place.connect(limiter);
        const air = Object.assign(context.createBiquadFilter(), { type: 'lowpass' });
        air.frequency.value = 900 + 17000 * nearness * nearness;
        air.connect(place);
        const mix = context.createGain();
        mix.gain.value = nearness * (0.9 + 0.9 * power);
        mix.connect(air);
        const metal = context.createWaveShaper();
        metal.curve = crusher.curve;
        const body = context.createGain();
        body.gain.value = 0.42;
        metal.connect(body).connect(mix);

        tone(mix, start, { from: 120, to: 38, level: 0.95, duration: 0.16 + 0.2 * power });
        burst(mix, start, { type: 'lowpass', frequency: 320, q: 0.8, level: 0.9, duration: 0.12 + 0.12 * power });
        burst(metal, start, { type: 'bandpass', frequency: 1500 + 900 * power, q: 0.6, level: 0.9, duration: 0.07 + 0.1 * power });

        const folds = Math.round(2 + 9 * power);
        for (let i = 0; i < folds; i++) {
          burst(metal, start + between(0.015, 0.06 + 0.32 * power), { type: 'bandpass', frequency: between(450, 2800), q: between(1.5, 5), level: between(0.25, 0.8), duration: between(0.03, 0.13), rate: between(0.5, 1.1) });
        }
        for (const frequency of PANEL_TONES.slice(0, 3 + Math.round(3 * power))) {
          const pitch = frequency * between(0.94, 1.07);
          tone(mix, start + random() * 0.012, { type: 'triangle', from: pitch, to: pitch * 0.97, level: between(0.05, 0.15), duration: between(0.15, 0.3 + 0.35 * power) });
        }
        if (power < 0.3) return;
        burst(mix, start + 0.012, { type: 'highpass', frequency: 4200, q: 0.7, level: 0.5 * power, duration: 0.16 });
        const shards = Math.round(8 + 26 * power);
        for (let i = 0; i < shards; i++) {
          const pitch = between(2600, 8200);
          tone(mix, start + 0.03 + random() ** 1.6 * (0.35 + 0.65 * power), { from: pitch, to: pitch * 0.985, level: between(0.015, 0.075), duration: between(0.03, 0.13) });
        }
      },
      skid: (level) => skidLevel.gain.setTargetAtTime(level, context.currentTime, 0.06),
    };
  };

  window.__crashSound = { createCrashSound };
})();

(() => {
  const { abs, cos, max, min, PI, random, sin } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const mix = (from, to, amount) => from + (to - from) * amount;

  const REDLINE = 6800;
  const BANKS = ['exhaustLoad', 'exhaustCoast', 'intakeLoad', 'intakeCoast'];
  const NOISES = ['horn', 'slide', 'handbrakeSlide', 'burnout', 'road'];
  const GEARS = ['car-gear-1', 'car-gear-2', 'car-gear-3', 'car-gear-4'];
  const CLIPS = ['car-loops', 'car-start', 'car-handbrake', ...GEARS];
  const PLACES = {
    street: { exhaust: 0.62, intake: 0.5, engineTone: 5500, tyres: 1, tyreTone: 12000, road: 0.45, roadTone: 3200, cabin: 0.12, horn: 0.5 },
    cabin: { exhaust: 0.42, intake: 0.6, engineTone: 1700, tyres: 0.5, tyreTone: 2600, road: 0.5, roadTone: 1500, cabin: 0.5, horn: 0.3 },
  };
  const IGNITION = { silence: 0.4, fade: 0.55, rpm: [[0, 1000], [0.35, 1700], [0.55, 2600], [0.75, 3500], [1, 3240], [1.35, 2700], [1.75, 2050], [2.4, 1300], [3, 900]] };
  const SHIFT_PAUSE = 0.2;
  const LEVEL = 0.88;

  const along = (points, x) => {
    const next = points.findIndex(([edge]) => edge > x);
    if (next < 1) return next ? points.at(-1)[1] : points[0][1];
    const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]];
    return mix(y0, y1, (x - x0) / (x1 - x0));
  };

  const shares = (loops, rpm) => {
    const upper = loops.findIndex((loop) => loop.rpm > rpm);
    if (upper < 1) return loops.map((_, i) => Number(i === (upper ? loops.length - 1 : 0)));
    const part = (rpm - loops[upper - 1].rpm) / (loops[upper].rpm - loops[upper - 1].rpm);
    return loops.map((_, i) => (i === upper ? part ** 0.7 : i === upper - 1 ? (1 - part) ** 0.7 : 0));
  };

  const engineLevels = (rpm, load) => {
    const high = clamp(rpm / REDLINE, 0, 1);
    const pull = load * PI * 0.5;
    return { load: sin(pull) * (0.6 + 0.4 * high), coast: cos(pull) * (0.3 + 0.36 * high ** 1.4) };
  };

  const createCarSound = (context, output, folder = 'sounds/') => {
    const now = () => context.currentTime;
    const set = (param, value, time = 0.04) => param.setTargetAtTime(value, now(), time);
    const gain = (value, target) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(target);
      return node;
    };
    const lowpass = (frequency, target) => {
      const node = Object.assign(context.createBiquadFilter(), { type: 'lowpass' });
      node.frequency.value = frequency;
      node.Q.value = 0.5;
      node.connect(target);
      return node;
    };

    const clips = new Map();
    let index = null;
    const request = async (file) => {
      const response = await fetch(folder + file);
      if (!response.ok) throw new Error(`Звук ${file}: ${response.status}`);
      return response;
    };
    const ready = Promise.all([
      ...CLIPS.map(async (name) => clips.set(name, await context.decodeAudioData(await (await request(`${name}.m4a`)).arrayBuffer()))),
      request('car-loops.json').then(async (response) => (index = await response.json())),
    ]).then(() => true, (error) => console.warn(error.message));

    const master = gain(0, output);
    const engineTone = lowpass(PLACES.cabin.engineTone, master);
    const engine = gain(0, engineTone);
    const bark = Object.assign(context.createBiquadFilter(), { type: 'highshelf' });
    bark.frequency.value = 320;
    bark.gain.value = 9;
    bark.connect(engine);
    const outlets = { exhaustLoad: bark, exhaustCoast: bark, intakeLoad: engine, intakeCoast: engine };
    const tyreTone = lowpass(PLACES.cabin.tyreTone, master);
    const roadTone = lowpass(PLACES.cabin.roadTone, master);
    const cabin = gain(PLACES.cabin.cabin, master);
    const targets = { horn: master, slide: tyreTone, handbrakeSlide: tyreTone, burnout: tyreTone, road: roadTone };

    let running = null;
    let place = PLACES.cabin;
    let liftUntil = 0;
    let lastGear = '';
    let wobble = 0;

    const loop = ({ at, length }, target) => {
      const source = Object.assign(context.createBufferSource(), { buffer: clips.get('car-loops'), loop: true, loopStart: at, loopEnd: at + length });
      const level = gain(0, target);
      source.connect(level);
      return { source, level: level.gain, at };
    };

    const run = () => {
      const start = now();
      const rpm = context.createConstantSource();
      rpm.offset.value = IGNITION.rpm[0][1];
      const banks = Object.fromEntries(BANKS.map((name) => [name, index[name].map((entry) => {
        const voice = loop(entry, outlets[name]);
        voice.source.playbackRate.value = 0;
        rpm.connect(gain(1 / entry.rpm, voice.source.playbackRate));
        return { ...voice, rpm: entry.rpm };
      })]));
      const noises = Object.fromEntries(NOISES.map((name) => [name, loop(index[name], targets[name])]));
      const voices = [...Object.values(banks).flat(), ...Object.values(noises)];
      for (const { source, at } of voices) source.start(start, at);
      rpm.start(start);
      return { start, rpm, banks, noises, sources: [rpm, ...voices.map(({ source }) => source)] };
    };

    const play = (name, level, target, rate = 1) => {
      const buffer = clips.get(name);
      if (!buffer) return;
      const source = Object.assign(context.createBufferSource(), { buffer });
      source.playbackRate.value = rate * mix(0.96, 1.04, random());
      source.connect(gain(level, target));
      source.start();
    };

    const setBank = (loops, rpm, level) => shares(loops, rpm).forEach((share, i) => set(loops[i].level, share * level, 0.02));

    return {
      ready,
      get running() {
        return Boolean(running);
      },
      start() {
        if (running || !index || clips.size < CLIPS.length) return;
        running = run();
        play('car-start', 0.55, engineTone, 1);
        engine.gain.cancelScheduledValues(now());
        engine.gain.setValueAtTime(0, now());
        engine.gain.setTargetAtTime(1, now() + IGNITION.silence, IGNITION.fade / 3);
      },
      stop() {
        if (!running) return;
        const { rpm, sources, noises } = running;
        running = null;
        const start = now();
        set(rpm.offset, 260, 0.22);
        engine.gain.cancelScheduledValues(start);
        engine.gain.setTargetAtTime(0, start, 0.16);
        for (const { level } of Object.values(noises)) set(level, 0, 0.05);
        for (const source of sources) source.stop(start + 0.9);
      },
      shift({ kind }) {
        liftUntil = now() + (kind === 'up' ? SHIFT_PAUSE : SHIFT_PAUSE * 0.5);
        const fresh = GEARS.filter((name) => name !== lastGear);
        lastGear = fresh[Math.floor(random() * fresh.length)];
        play(lastGear, 0.55, cabin);
      },
      handbrake: () => play('car-handbrake', 0.8, cabin),
      update({ rpm, load, speed, slide, spin, wet, honk, inside }) {
        if (!running) return;
        place = inside ? PLACES.cabin : PLACES.street;
        const { banks, noises, start } = running;
        const age = now() - start;
        const pull = now() < liftUntil ? 0 : clamp(load, 0, 1);
        wobble += (random() - 0.5 - wobble) * 0.08;
        const turns = max(rpm, age < 3 ? along(IGNITION.rpm, age) : 0) * (1 + wobble * (rpm < 1200 ? 0.05 : 0.014));
        set(running.rpm.offset, turns, 0.025);
        set(master.gain, LEVEL, 0.06);
        set(engineTone.frequency, place.engineTone * (0.75 + 0.5 * pull));
        set(tyreTone.frequency, place.tyreTone);
        set(cabin.gain, place.cabin);

        const levels = engineLevels(turns, pull);
        setBank(banks.exhaustLoad, turns, levels.load * place.exhaust);
        setBank(banks.exhaustCoast, turns, levels.coast * place.exhaust);
        setBank(banks.intakeLoad, turns, levels.load * place.intake);
        setBank(banks.intakeCoast, turns, levels.coast * place.intake);

        const moving = clamp((speed + spin * 6) / 6, 0, 1);
        const dry = place.tyres * (1 - wet * 0.75);
        const cry = clamp((slide - 0.2) / 0.5, 0, 1) * moving * dry;
        const fast = clamp((speed - 6) / 10, 0, 1);
        set(noises.slide.level, cry * fast * 0.75, 0.05);
        set(noises.handbrakeSlide.level, cry * (1 - fast) * 0.6, 0.05);
        set(noises.burnout.level, clamp((spin - 0.2) / 0.5, 0, 1) * moving * dry * 0.38, 0.06);
        const bend = 0.9 + min(0.16, speed * 0.005) + abs(wobble) * 0.06;
        for (const name of ['slide', 'handbrakeSlide', 'burnout']) set(noises[name].source.playbackRate, bend, 0.1);

        const roll = clamp(speed / 32, 0, 1);
        set(noises.road.level, roll ** 1.2 * place.road * (1.1 + wet * 0.5), 0.1);
        set(noises.road.source.playbackRate, 0.7 + roll * 0.5, 0.1);
        set(roadTone.frequency, place.roadTone * (0.35 + roll + wet * 0.8), 0.1);
        set(noises.horn.level, honk ? place.horn : 0, 0.012);
      },
      mute: () => set(master.gain, 0, 0.08),
    };
  };

  window.__carSound = { createCarSound };
})();

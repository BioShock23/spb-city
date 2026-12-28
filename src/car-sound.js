(() => {
  const { max, min, random } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const mix = (from, to, amount) => from + (to - from) * amount;

  const NOISES = ['horn', 'slide', 'handbrakeSlide', 'burnout', 'road'];
  const GEARS = ['car-gear-1', 'car-gear-2', 'car-gear-3', 'car-gear-4'];
  const POPS = Array.from({ length: 8 }, (_, i) => `exhaust-pop-${i + 1}`);
  const BANGS = ['exhaust-bang-1', 'exhaust-bang-2', 'exhaust-bang-3', 'exhaust-bang-4'];
  const CLIPS = ['car-engine', 'car-loops', 'car-start', 'car-handbrake', ...GEARS, ...POPS, ...BANGS];
  const PLACES = {
    street: { exhaust: 0.8, intake: 0.1, engineTone: 3300, tyres: 1, tyreTone: 12000, road: 0.45, roadTone: 3200, cabin: 0.12, horn: 0.5, pop: 0.6, bang: 1.25, popTone: 14000 },
    cabin: { exhaust: 0.62, intake: 0.28, engineTone: 1900, tyres: 0.75, tyreTone: 4200, road: 0.4, roadTone: 1500, cabin: 0.5, horn: 0.3, pop: 0.5, bang: 1.05, popTone: 6000 },
  };
  const IGNITION = { silence: 0.4, fade: 0.55, rpm: [[0, 1000], [0.35, 1700], [0.55, 2600], [0.75, 3500], [1, 3240], [1.35, 2700], [1.75, 2050], [2.4, 1300], [3, 900]] };
  const SHIFT_PAUSE = 0.2;
  const BURBLE = { rate: 6, fade: 1.6, rest: 0.12, bangs: 0.35 };
  const FULL_THROTTLE = { rate: 1.8, rpm: 4600 };
  const IDLE = { rate: 0.6, rpm: 1100 };
  const RASP = 2.4;
  const LEVEL = 0.8;

  const along = (points, x) => {
    const next = points.findIndex(([edge]) => edge > x);
    if (next < 1) return next ? points.at(-1)[1] : points[0][1];
    const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]];
    return mix(y0, y1, (x - x0) / (x1 - x0));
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
    let loaded = false;
    let index = null;
    let cycles = null;
    const request = async (file) => {
      const response = await fetch(folder + file);
      if (!response.ok) throw new Error(`Звук ${file}: ${response.status}`);
      return response;
    };
    const ready = Promise.all([
      ...CLIPS.map(async (name) => clips.set(name, await context.decodeAudioData(await (await request(`${name}.m4a`)).arrayBuffer()))),
      window.__carEngine.prepare(context),
      request('car-engine.json').then(async (response) => (cycles = await response.json())),
      request('car-loops.json').then(async (response) => (index = await response.json())),
    ]).then(() => (loaded = true), (error) => console.warn(error.message));

    const master = gain(0, output);
    const duck = gain(1, master);
    const engineTone = lowpass(PLACES.cabin.engineTone, duck);
    const engine = gain(0, engineTone);
    const bark = Object.assign(context.createBiquadFilter(), { type: 'highshelf' });
    bark.frequency.value = 250;
    bark.gain.value = 5;
    bark.connect(engine);
    const rasp = Object.assign(context.createWaveShaper(), { oversample: '2x' });
    rasp.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * RASP) / Math.sqrt(RASP));
    rasp.connect(bark);
    const exhaust = gain(PLACES.cabin.exhaust, rasp);
    const popTone = lowpass(PLACES.cabin.popTone, master);
    const intake = gain(PLACES.cabin.intake, engine);
    const tyreTone = lowpass(PLACES.cabin.tyreTone, master);
    const roadTone = lowpass(PLACES.cabin.roadTone, master);
    const cabin = gain(PLACES.cabin.cabin, master);
    const targets = { horn: master, slide: tyreTone, handbrakeSlide: tyreTone, burnout: tyreTone, road: roadTone };

    let running = null;
    let place = PLACES.cabin;
    let liftUntil = 0;
    let lastGear = '';
    let pressed = 0;
    let liftedAt = -Infinity;
    let updatedAt = 0;

    const loop = ({ at, length }, target) => {
      const source = Object.assign(context.createBufferSource(), { buffer: clips.get('car-loops'), loop: true, loopStart: at, loopEnd: at + length });
      const level = gain(0, target);
      source.connect(level);
      return { source, level: level.gain, at };
    };

    const run = () => {
      const start = now();
      const motor = window.__carEngine.createEngine(context, clips.get('car-engine'), cycles);
      motor.rpm.value = IGNITION.rpm[0][1];
      motor.node.connect(exhaust, 0);
      motor.node.connect(intake, 1);
      const noises = Object.fromEntries(NOISES.map((name) => [name, loop(index[name], targets[name])]));
      for (const { source, at } of Object.values(noises)) source.start(start, at);
      return { start, motor, noises };
    };

    const play = (name, level, target, rate = 1, delay = 0) => {
      const buffer = clips.get(name);
      if (!buffer) return;
      const source = Object.assign(context.createBufferSource(), { buffer });
      source.playbackRate.value = rate * mix(0.96, 1.04, random());
      source.connect(gain(level, target));
      source.start(now() + delay);
    };

    const last = new Map();
    const pick = (names) => {
      const fresh = names.filter((name) => name !== last.get(names));
      last.set(names, fresh[Math.floor(random() * fresh.length)]);
      return last.get(names);
    };
    const pop = (level) => play(pick(POPS), place.pop * level, popTone, mix(0.8, 1.35, random()));
    const bang = (level, delay = 0) => {
      play(pick(BANGS), place.bang * level, popTone, mix(0.9, 1.12, random()), delay);
      duck.gain.setTargetAtTime(1 - 0.7 * level, now() + delay, 0.003);
      duck.gain.setTargetAtTime(1, now() + delay + 0.07, 0.06);
    };
    const volley = (count, level) => {
      let delay = 0.05;
      for (let i = 0; i < count; i++) {
        bang(level * (i ? mix(0.45, 0.85, random()) : 1), delay);
        delay += mix(0.13, 0.34, random());
      }
    };
    const crackle = (rpm, load, speed, dt) => {
      const force = clamp((rpm - 1500) / 3000, 0, 1);
      if (load < 0.35 && force) {
        const rate = BURBLE.rate * force * (BURBLE.rest + Math.exp((liftedAt - now()) / BURBLE.fade));
        if (random() < rate * dt) (random() < BURBLE.bangs ? bang : pop)(mix(0.35, 0.75, random()) * mix(0.5, 1, force));
      } else if (load > 0.6 && rpm > FULL_THROTTLE.rpm) {
        if (random() < FULL_THROTTLE.rate * dt) pop(mix(0.2, 0.5, random()));
      } else if (rpm < IDLE.rpm && speed < 1 && random() < IDLE.rate * dt) pop(mix(0.06, 0.16, random()));
    };

    return {
      ready,
      get running() {
        return Boolean(running);
      },
      start() {
        if (running || !loaded) return;
        running = run();
        play('car-start', 0.55, engineTone, 1);
        engine.gain.cancelScheduledValues(now());
        engine.gain.setValueAtTime(0, now());
        engine.gain.setTargetAtTime(1, now() + IGNITION.silence, IGNITION.fade / 3);
      },
      stop() {
        if (!running) return;
        const { motor, noises } = running;
        running = null;
        const start = now();
        set(motor.rpm, 260, 0.22);
        set(motor.load, 0);
        engine.gain.cancelScheduledValues(start);
        engine.gain.setTargetAtTime(0, start, 0.16);
        for (const { level, source } of Object.values(noises)) {
          set(level, 0, 0.05);
          source.stop(start + 0.5);
        }
        setTimeout(motor.stop, 900);
      },
      shift({ kind, rpm, throttle }) {
        liftUntil = now() + (kind === 'up' ? SHIFT_PAUSE : SHIFT_PAUSE * 0.5);
        const fresh = GEARS.filter((name) => name !== lastGear);
        lastGear = fresh[Math.floor(random() * fresh.length)];
        play(lastGear, 0.55, cabin);
        if (kind === 'up' && throttle > 0.3) bang(clamp(rpm / 5000, 0.5, 1), 0.06);
      },
      handbrake: () => play('car-handbrake', 0.8, cabin),
      update({ rpm, load, speed, slide, spin, braking, wet, honk, inside }) {
        if (!running) return;
        place = inside ? PLACES.cabin : PLACES.street;
        const { motor, noises, start } = running;
        const age = now() - start;
        const pull = now() < liftUntil ? 0 : clamp(load, 0, 1);
        const turns = max(rpm, age < 3 ? along(IGNITION.rpm, age) : 0);
        const dt = min(0.1, now() - updatedAt);
        updatedAt = now();
        if (load < 0.35 && pressed) {
          liftedAt = now();
          if (rpm > 2000) volley(2 + Math.round(random() * 2 * clamp(rpm / 5000, 0, 1)), clamp(rpm / 3500, 0.6, 1));
        }
        pressed = load < 0.35 ? 0 : load;
        if (age > IGNITION.rpm.at(-1)[0]) crackle(rpm, load, speed, dt);
        set(motor.rpm, turns, 0.025);
        set(motor.load, pull, 0.03);
        set(exhaust.gain, place.exhaust);
        set(intake.gain, place.intake);
        set(master.gain, LEVEL, 0.06);
        set(engineTone.frequency, place.engineTone * (0.7 + 0.45 * pull));
        set(tyreTone.frequency, place.tyreTone);
        set(popTone.frequency, place.popTone);
        set(cabin.gain, place.cabin);

        const moving = clamp(speed / 5, 0, 1);
        const dry = place.tyres * (1 - wet * 0.65);
        const cry = clamp((slide - 0.2) / 0.5, 0, 1) * moving * dry;
        const fast = clamp((speed - 6) / 10, 0, 1);
        const launch = clamp((spin - 0.2) / 0.6, 0, 1) * clamp(1.15 - speed / 8, 0, 1);
        set(noises.slide.level, cry * (braking ? 1.25 * mix(0.6, 1, fast) : 0.75 * fast), 0.04);
        set(noises.handbrakeSlide.level, cry * (braking ? 0.75 : 0.6 * (1 - fast)), 0.04);
        set(noises.burnout.level, dry * (braking ? 0.3 * clamp(spin, 0, 1) * moving : 0.22 * launch), 0.06);
        const bend = 0.88 + min(0.16, speed * 0.005);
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

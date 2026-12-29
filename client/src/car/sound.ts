// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { lerp } from '../shared/smoothing.ts';
import { createEngine, prepare } from './engine-sound.ts';
import { createSoundFiles } from '../shared/sound-files.ts';
import { ignitionRpm, mixRoad, mixTyres, PLACES, STARTING_RPM } from './sound-mix.ts';

const NOISES = ['horn', 'slide', 'handbrakeSlide', 'burnout', 'road'];
const GEARS = ['car-gear-1', 'car-gear-2', 'car-gear-3', 'car-gear-4'];
const CLIPS = ['car-engine', 'car-loops', 'car-start', 'car-handbrake', ...GEARS];
const IGNITION = { silence: 0.4, fade: 0.55 };
const SHIFT_PAUSE = 0.2;
const LEVEL = 0.8;

const createNodes = (context: BaseAudioContext, output) => {
  const gain = (value: number, target) => {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(target);
    return node;
  };
  const lowpass = (frequency: number, target) => {
    const node = Object.assign(context.createBiquadFilter(), { type: 'lowpass' });
    node.frequency.value = frequency;
    node.Q.value = 0.5;
    node.connect(target);
    return node;
  };
  const highshelf = (frequency: number, boost: number, target) => {
    const node = Object.assign(context.createBiquadFilter(), { type: 'highshelf' });
    node.frequency.value = frequency;
    node.gain.value = boost;
    node.connect(target);
    return node;
  };

  const master = gain(0, output);
  const engineTone = lowpass(PLACES.cabin.engineTone, master);
  const engine = gain(0, engineTone);
  const exhaust = gain(PLACES.cabin.exhaust, highshelf(250, 5, engine));
  const intake = gain(PLACES.cabin.intake, engine);
  const tyreTone = lowpass(PLACES.cabin.tyreTone, master);
  const roadTone = lowpass(PLACES.cabin.roadTone, master);
  const cabin = gain(PLACES.cabin.cabin, master);
  return { gain, master, engineTone, engine, exhaust, intake, tyreTone, roadTone, cabin };
};

export const createCarSound = (context: BaseAudioContext, output, folder = 'sounds/') => {
  const now = () => context.currentTime;
  const set = (param, value: number, time = 0.04) => param.setTargetAtTime(value, now(), time);

  const files = createSoundFiles(context, folder);
  const clips = new Map();
  let loaded = false;
  let loops = null;
  let cycles = null;
  const ready = Promise.all([
    ...CLIPS.map(async (name) => clips.set(name, await files.clip(name))),
    prepare(context),
    files.json('car-engine').then((json) => (cycles = json)),
    files.json('car-loops').then((json) => (loops = json)),
  ]).then(() => (loaded = true), (error) => console.warn(error.message));

  const { gain, master, engineTone, engine, exhaust, intake, tyreTone, roadTone, cabin } = createNodes(context, output);
  const targets = { horn: master, slide: tyreTone, handbrakeSlide: tyreTone, burnout: tyreTone, road: roadTone };

  let running = null;
  let liftUntil = 0;
  let lastGear = '';

  const createLoop = ({ at, length }, target) => {
    const source = Object.assign(context.createBufferSource(), { buffer: clips.get('car-loops'), loop: true, loopStart: at, loopEnd: at + length });
    const level = gain(0, target);
    source.connect(level);
    return { source, level: level.gain, at };
  };

  const run = () => {
    const start = now();
    const motor = createEngine(context, clips.get('car-engine'), cycles);
    motor.rpm.value = STARTING_RPM;
    motor.node.connect(exhaust, 0);
    motor.node.connect(intake, 1);
    const noises = Object.fromEntries(NOISES.map((name) => [name, createLoop(loops[name], targets[name])]));
    for (const { source, at } of Object.values(noises)) source.start(start, at);
    return { start, motor, noises };
  };

  const play = (name: string, level: number, target) => {
    const buffer = clips.get(name);
    if (!buffer) return;
    const source = Object.assign(context.createBufferSource(), { buffer });
    source.playbackRate.value = lerp(0.96, 1.04, Math.random());
    source.connect(gain(level, target));
    source.start(now());
  };

  const updateMotor = ({ rpm, load }, place) => {
    const { motor, start } = running;
    const pull = now() < liftUntil ? 0 : clamp(load, 0, 1);
    set(motor.rpm, Math.max(rpm, ignitionRpm(now() - start)), 0.025);
    set(motor.load, pull, 0.03);
    set(exhaust.gain, place.exhaust);
    set(intake.gain, place.intake);
    set(engineTone.frequency, place.engineTone * (0.7 + 0.45 * pull));
  };

  const updateTyres = (state, place) => {
    const { slide, handbrakeSlide, burnout } = running.noises;
    const mix = mixTyres(state, place);
    set(tyreTone.frequency, place.tyreTone);
    set(slide.level, mix.slide, 0.04);
    set(handbrakeSlide.level, mix.handbrakeSlide, 0.04);
    set(burnout.level, mix.burnout, 0.06);
    for (const { source } of [slide, handbrakeSlide, burnout]) set(source.playbackRate, mix.rate, 0.1);
  };

  const updateRoad = (state, place) => {
    const { road } = running.noises;
    const mix = mixRoad(state, place);
    set(road.level, mix.level, 0.1);
    set(road.source.playbackRate, mix.rate, 0.1);
    set(roadTone.frequency, mix.tone, 0.1);
  };

  return {
    ready,
    get running() {
      return Boolean(running);
    },
    start() {
      if (running || !loaded) return;
      running = run();
      play('car-start', 0.55, engineTone);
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
    shift({ kind }) {
      liftUntil = now() + (kind === 'up' ? SHIFT_PAUSE : SHIFT_PAUSE * 0.5);
      const fresh = GEARS.filter((name) => name !== lastGear);
      lastGear = fresh[Math.floor(Math.random() * fresh.length)];
      play(lastGear, 0.55, cabin);
    },
    handbrake: () => play('car-handbrake', 0.8, cabin),
    update({ honk, inside, ...state }) {
      if (!running) return;
      const place = inside ? PLACES.cabin : PLACES.street;
      set(master.gain, LEVEL, 0.06);
      set(cabin.gain, place.cabin);
      updateMotor(state, place);
      updateTyres(state, place);
      updateRoad(state, place);
      set(running.noises.horn.level, honk ? place.horn : 0, 0.012);
    },
    mute: () => set(master.gain, 0, 0.08),
  };
};

// @ts-nocheck
const LOUDEST_INPUT = 4;
const CLEAN = 0.7;
const ROOM = 0.29;
const POINTS = 4097;

/** громкость на выходе: до CLEAN не меняется, выше плавно упирается в предел, поэтому залп не хрипит */
export const limit = (value: number) => {
  const loudness = Math.abs(value);
  return loudness <= CLEAN ? value : Math.sign(value) * (CLEAN + ROOM * Math.tanh((loudness - CLEAN) / ROOM));
};

/** ограничитель перед динамиками; звук не задерживает */
export function createLimiter(context) {
  const input = context.createGain();
  input.gain.value = 1 / LOUDEST_INPUT;
  const shaper = context.createWaveShaper();
  shaper.curve = Float32Array.from({ length: POINTS }, (_, i) => limit(((2 * i) / (POINTS - 1) - 1) * LOUDEST_INPUT));
  input.connect(shaper);
  shaper.connect(context.destination);
  return input;
}

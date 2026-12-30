const SILENCE = 6.9;

/**
 * Отклик места на короткий хлопок, два канала.
 * decay: за сколько секунд затихает, delay: когда приходит первое эхо, bright и dark: верх в начале и в конце от 0 до 1,
 * echoes: отдельные отражения [секунда, громкость, сторона от -1 до 1].
 */
/** отзвук места: длина, затухание, задержка и яркость в начале и в конце */
export interface ImpulseShape {
  seconds: number;
  decay: number;
  delay: number;
  bright: number;
  dark: number;
  tail?: number;
  /** время, сила и сторона каждого эха */
  echoes?: number[][];
}

export const makeImpulse = ({ seconds, decay, delay, bright, dark, tail = 1, echoes = [] }: ImpulseShape, rate: number, random = Math.random) => {
  const length = Math.round(seconds * rate);
  const channels = [new Float32Array(length), new Float32Array(length)];
  const start = Math.round(delay * rate);
  channels.forEach((samples, side) => {
    let smooth = 0;
    for (let i = start; i < length; i++) {
      const time = (i - start) / rate;
      const openness = dark + (bright - dark) * Math.exp((-3 * time) / decay);
      smooth += openness * (random() * 2 - 1 - smooth);
      const rise = Math.min(1, time / 0.02);
      const end = Math.min(1, (length - i) / (0.05 * rate));
      samples[i] = smooth * tail * rise * end * Math.exp((-SILENCE * time) / decay);
    }
    for (const [time, level, pan] of echoes) {
      const share = Math.sqrt((1 + (side ? pan : -pan)) / 2);
      const burst = Math.round(0.012 * rate);
      const first = Math.round(time * rate);
      let low = 0;
      for (let i = 0; i < burst && first + i < length; i++) {
        low += 0.35 * (random() * 2 - 1 - low);
        samples[first + i] += low * level * share * Math.exp((-5 * i) / burst);
      }
    }
  });
  return channels;
};

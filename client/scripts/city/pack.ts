import type { CityHeader } from '../../src/engine/shared/city/decode/packed-streams.ts';

const varint = (out: number[], value: number) => {
  let rest = value;
  while (rest > 127) {
    out.push((rest % 128) | 128);
    rest = Math.floor(rest / 128);
  }
  out.push(rest);
};

export type Stream = ReturnType<typeof createStream>;

/** Поток чисел переменной длины: его читает openStream из packed-streams.ts. */
export const createStream = () => {
  const bytes: number[] = [];
  let count = 0;
  const unsigned = (value: number) => {
    if (!Number.isInteger(value) || value < 0) throw new Error(`Не натуральное число: ${value}`);
    varint(bytes, value);
    count++;
  };
  return {
    unsigned,
    signed: (value: number) => unsigned(value < 0 ? -value * 2 - 1 : value * 2),
    get packed() {
      return { bytes: Uint8Array.from(bytes), count };
    },
  };
};

/** Пишет точки разницами с предыдущей, scale: сколько делений в метре. */
export const createPointWriter = (stream: Stream, scale: number) => {
  let [lastX, lastY] = [0, 0];
  return (x: number, y: number) => {
    const [nowX, nowY] = [Math.round(x * scale), Math.round(y * scale)];
    stream.signed(nowX - lastX);
    stream.signed(nowY - lastY);
    [lastX, lastY] = [nowX, nowY];
  };
};

/** Собирает файл города: длина заголовка, заголовок, потоки подряд. */
export const packCity = (header: Omit<CityHeader, 's'>, streams: Record<string, Stream>, lines: Record<string, string[]>) => {
  const parts = [
    ...Object.entries(streams).map(([key, stream]) => ({ key, ...stream.packed })),
    ...Object.entries(lines).map(([key, list]) => ({ key, bytes: new TextEncoder().encode(list.join('\n')), count: 0 })),
  ];
  const s: CityHeader['s'] = {};
  let offset = 0;
  for (const { key, bytes, count } of parts) {
    s[key] = [offset, bytes.length, count];
    offset += bytes.length;
  }
  const head = new TextEncoder().encode(JSON.stringify({ s, ...header }));
  const file = new Uint8Array(4 + head.length + offset);
  new DataView(file.buffer).setUint32(0, head.length, true);
  file.set(head, 4);
  for (const { key, bytes } of parts) file.set(bytes, 4 + head.length + s[key]![0]);
  return file;
};

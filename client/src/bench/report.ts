import type { Leg } from './route.ts';

export interface Frame {
  leg: Leg;
  /** мс от прошлого кадра */
  time: number;
  /** сколько из них работал процессор */
  work: number;
}

/** чем и на чём мерили */
export interface Machine {
  build: string;
  gpu: string;
  screen: string;
  browser: string;
  quality: number;
  sharpness: number;
  /** секунд от открытия страницы до готового города */
  loading: number;
}

const HITCH = 50;
/** доля самых долгих кадров, по которой видно, есть ли запас */
const SLOW = 0.95;
const VERDICTS = [
  { fps: 50, text: 'Пойдёт отлично' },
  { fps: 30, text: 'Играть можно' },
  { fps: 0, text: 'Будет тормозить' },
];

const round = (value: number, digits = 0) => value.toFixed(digits).replace('.', ',');
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
const share = (values: number[], part: number) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * part))] ?? 0;
const fpsOf = (frames: Frame[]) => (frames.length ? (frames.length * 1000) / total(frames.map(({ time }) => time)) : 0);

/** Кадры превращаются в вердикт для друга и строки, которые он пришлёт. */
export const createReport = (frames: Frame[], machine: Machine) => {
  const times = frames.map(({ time }) => time);
  const works = frames.map(({ work }) => work);
  const [street, sky] = (['street', 'sky'] as Leg[]).map((leg) => fpsOf(frames.filter((frame) => frame.leg === leg)));
  const hitches = times.filter((time) => time > HITCH).length;
  const verdict = VERDICTS.find(({ fps }) => Math.min(street, sky) >= fps)!.text;
  const lines = [
    `Кадров в секунду: ${round(fpsOf(frames))} (улица ${round(street)}, полёт ${round(sky)})`,
    `Кадр: обычно ${round(share(times, 0.5), 1)} мс, 95 из 100 до ${round(share(times, SLOW), 1)}, худший ${round(Math.max(0, ...times))}`,
    `Рывков дольше ${HITCH} мс: ${hitches}`,
    `Процессор: обычно ${round(share(works, 0.5), 1)} мс, 95 из 100 до ${round(share(works, SLOW), 1)}`,
    `Качество ${machine.quality}, чёткость ${round(machine.sharpness, 2)}`,
    `Видеокарта: ${machine.gpu}`,
    `Экран: ${machine.screen}`,
    `Загрузка: ${round(machine.loading, 1)} с`,
    `Браузер: ${machine.browser}`,
    `Сборка: ${machine.build}`,
  ];
  return { verdict, lines, text: [`Петербург, замер: ${verdict.toLowerCase()}`, ...lines].join('\n') };
};

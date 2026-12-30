import { clamp } from '../shared/math.ts';
import { lerp } from '../shared/smoothing.ts';

/** откуда слышно машину: громкость и глухота каждого звука */
export type SoundPlace = typeof PLACES.street;

/** как катится машина */
export interface Rolling {
  speed: number;
  slide: number;
  spin: number;
  braking: boolean;
  wet: number;
}

export const PLACES = {
  street: { exhaust: 1, intake: 0.16, engineTone: 3000, tyres: 1, tyreTone: 12000, road: 0.45, roadTone: 3200, cabin: 0.12, horn: 0.5 },
  cabin: { exhaust: 0.62, intake: 0.42, engineTone: 1900, tyres: 0.75, tyreTone: 4200, road: 0.4, roadTone: 1500, cabin: 0.5, horn: 0.3 },
};
const IGNITION_RPM = [[0, 1000], [0.35, 1700], [0.55, 2600], [0.75, 3500], [1, 3240], [1.35, 2700], [1.75, 2050], [2.4, 1300], [3, 900]];
export const STARTING_RPM = IGNITION_RPM[0][1];

const along = (points: number[][], x: number) => {
  const next = points.findIndex(([edge]) => edge > x);
  if (next < 1) return next ? points.at(-1)![1] : points[0][1];
  const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]];
  return lerp(y0, y1, (x - x0) / (x1 - x0));
};

/** Обороты запуска через age секунд после поворота ключа. */
export const ignitionRpm = (age: number) => (age < 3 ? along(IGNITION_RPM, age) : 0);

export const mixTyres = ({ speed, slide, spin, braking, wet }: Rolling, place: SoundPlace) => {
  const moving = clamp(speed / 5, 0, 1);
  const dry = place.tyres * (1 - wet * 0.65);
  const cry = clamp((slide - 0.2) / 0.5, 0, 1) * moving * dry;
  const fast = clamp((speed - 6) / 10, 0, 1);
  const launch = clamp((spin - 0.2) / 0.6, 0, 1) * clamp(1.15 - speed / 8, 0, 1);
  return {
    slide: cry * (braking ? 1.25 * lerp(0.6, 1, fast) : 0.75 * fast),
    handbrakeSlide: cry * (braking ? 0.75 : 0.6 * (1 - fast)),
    burnout: dry * (braking ? 0.3 * clamp(spin, 0, 1) * moving : 0.22 * launch),
    rate: 0.88 + Math.min(0.16, speed * 0.005),
  };
};

export const mixRoad = ({ speed, wet }: Pick<Rolling, 'speed' | 'wet'>, place: SoundPlace) => {
  const roll = clamp(speed / 32, 0, 1);
  return {
    level: roll ** 1.2 * place.road * (1.1 + wet * 0.5),
    rate: 0.7 + roll * 0.5,
    tone: place.roadTone * (0.35 + roll + wet * 0.8),
  };
};

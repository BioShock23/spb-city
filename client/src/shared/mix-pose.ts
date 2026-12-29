// @ts-nocheck
import { lerp } from './smoothing.ts';

const mixValue = (from, to, part) => (Array.isArray(from) ? from.map((value, i) => lerp(value, to[i], part)) : typeof from === 'number' ? lerp(from, to, part) : to);

/** Поза между двумя другими: берёт всё, что задано в to, остальное оставляет от from. */
export const mixPose = (from, to, part) => ({ ...from, ...Object.fromEntries(Object.keys(to).map((key) => [key, mixValue(from[key], to[key], part)])) });

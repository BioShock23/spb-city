import { lerp } from './smoothing.ts';
import type { Pose } from '../engine/page/people/pose-library.ts';

const mixValue = (from: unknown, to: unknown, part: number) => (Array.isArray(from) ? from.map((value, i) => lerp(value, (to as number[])[i], part)) : typeof from === 'number' ? lerp(from, to as number, part) : to);

/** Поза между двумя другими: берёт всё, что задано в to, остальное оставляет от from. */
export const mixPose = <Body extends Pose>(from: Body, to: Pose, part: number) => ({ ...from, ...Object.fromEntries(Object.keys(to).map((key) => [key, mixValue(from[key as keyof Pose], to[key as keyof Pose], part)])) }) as Body;

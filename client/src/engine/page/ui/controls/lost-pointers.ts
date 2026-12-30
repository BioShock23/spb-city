import { vectorLength } from '../../../shared/math/vector-length.ts';

/** указатели, которых больше нет среди касаний: самые далёкие от живых касаний */
export const findLostPointers = (touchPointers: Map<number, number[]>, activeTouches: ArrayLike<Pick<Touch, 'clientX' | 'clientY'>>) => {
  const distanceToTouches = ([, pointerPosition]: [number, number[]]) =>
    Math.min(
      1000000000,
      ...Array.from(activeTouches, (touch) => vectorLength(touch.clientX - pointerPosition[0], touch.clientY - pointerPosition[1])),
    );
  return [...touchPointers]
    .map((pointerEntry) => [pointerEntry[0], distanceToTouches(pointerEntry)])
    .sort((entryA, entryB) => entryB[1] - entryA[1])
    .slice(0, touchPointers.size - activeTouches.length);
};

/** дальности подробных моделей по качеству картинки, все расстояния в квадрате */
export const viewDistances = ({ quality, isWeak, screenRows }: { quality: number; isWeak: boolean; screenRows: number | undefined }) => {
  const nearDistance = isWeak ? 12 : [30, 55, 85][quality];
  return {
    near: nearDistance * nearDistance,
    hero: [0, 144, 400][quality],
    box:
      screenRows === undefined
        ? isWeak
          ? 1600
          : quality < 1
            ? 14400
            : 1 / 0
        : ([160, 200, 260][quality] * Math.max(1, Math.min(screenRows / 900, 2))) ** 2,
  };
};

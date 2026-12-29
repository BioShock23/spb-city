// @ts-nocheck
export const { hypot: hypot, atan2: atan2, sin: sin, cos: cos, round: round, max: max, PI: PI } = Math;

export const tallMasts = [
  [-7100, 4932.8],
  [-6846.9, 4650],
  [-6233.3, 4432.2],
];

export const mastWarningLights = tallMasts.flatMap(([x, y]) => [
  [x, y, 181],
  ...[0, 1, 2, 3, 4, 5].map((i) => [x + 2.3 * cos(i * 2.1), y + 2.3 * sin(i * 2.1), i < 3 ? 62 : 121]),
]);

const heavyPowerLine = [
  -1992, -6721, -2061, -6867, -2137, -7031, -2193, -7167, -2256, -7312, -2321, -7331, -2465, -7244, -2604, -7164, -2743, -7084, -2899,
  -6992, -3069, -6893, -3235, -6802, -3373, -6737,
];

const lightPowerLine = [
  -1980, -7091, -2037, -7060, -2120, -7040, -2189, -7198, -2245, -7325, -2323, -7347, -2473, -7259, -2614, -7177, -2751, -7098, -2906,
  -7006, -3077, -6907,
];

const polesWithHeading = (flatPoints) => {
  const poleCount = flatPoints.length / 2;
  return Array.from(
    {
      length: poleCount,
    },
    (unused, i) => {
      const previousOffset = max(0, i - 1) * 2;
      const nextOffset = (i + 1 < poleCount ? i + 1 : i) * 2;
      return [
        flatPoints[i * 2],
        flatPoints[i * 2 + 1],
        atan2(flatPoints[nextOffset + 1] - flatPoints[previousOffset + 1], flatPoints[nextOffset] - flatPoints[previousOffset]),
      ];
    },
  );
};

export const heavyPoles = polesWithHeading(heavyPowerLine);

export const lightPoles = polesWithHeading(lightPowerLine);

export const concreteFenceLine = [
  [-2310, -7505],
  [-2245.2, -7353],
];

export const southernClearings = [
  [-895.4, -7819.9, 9],
  ...[...heavyPoles, ...lightPoles].map((pole) => [pole[0], pole[1], 4.5]),
  ...Array.from(
    {
      length: 21,
    },
    (unused, i) => [
      concreteFenceLine[0][0] + ((concreteFenceLine[1][0] - concreteFenceLine[0][0]) * i) / 20,
      concreteFenceLine[0][1] + ((concreteFenceLine[1][1] - concreteFenceLine[0][1]) * i) / 20,
      3.4,
    ],
  ),
];

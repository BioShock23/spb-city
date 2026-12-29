/**
 * Одиночные голоса города: кто, как часто и при каких условиях.
 * every: пауза в секундах, самая короткая и самая длинная; chance(place): насколько здесь ему место, от 0 до 1.
 */
export const CALLERS = {
  gull: { files: ['gull-1', 'gull-2', 'gull-3', 'gull-4'], level: 0.5, every: [4, 16], distance: [15, 90], chance: ({ water, winter, night }) => (winter || night ? 0 : water) },
  crow: { files: ['crow-1', 'crow-2', 'crow-3'], level: 0.4, every: [14, 50], distance: [20, 80], chance: ({ green, night, space }) => (night ? 0 : Math.max(green, space.yard * 0.6)) },
  sparrow: { files: ['sparrow-1', 'sparrow-2', 'sparrow-3'], level: 0.3, every: [5, 18], distance: [6, 30], chance: ({ green, rain, night, winter, space }) => (night || winter || rain > 0.3 ? 0 : Math.max(green, space.yard * 0.8)) },
};

const TOO_HIGH = 80;

/** считает паузы; возвращает, кто подал голос в этот раз. Чем меньше ему тут места, тем реже кричит. */
export const createRoll = (callers = CALLERS, random = Math.random) => {
  const left = Object.fromEntries(Object.entries(callers).map(([name, { every }]) => [name, every[0] + random() * (every[1] - every[0])]));
  return (dt, place) => {
    if (place.height > TOO_HIGH) return [];
    return Object.keys(callers).filter((name) => {
      const { every, chance } = callers[name];
      left[name] -= dt * chance(place);
      if (left[name] > 0) return false;
      left[name] = every[0] + random() * (every[1] - every[0]);
      return true;
    });
  };
};

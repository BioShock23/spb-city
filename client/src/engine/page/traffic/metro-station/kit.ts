export const metroStationState = {
  stationRandom: undefined! as () => number,
};

export const coatColors = [
  [0.05, 0.06, 0.09],
  [0.2, 0.05, 0.05],
  [0.12, 0.15, 0.11],
  [0.32, 0.27, 0.2],
  [0.07, 0.1, 0.2],
  [0.09, 0.08, 0.08],
  [0.3, 0.3, 0.32],
  [0.24, 0.14, 0.06],
];

const trouserColors = [
  [0.03, 0.035, 0.06],
  [0.04, 0.04, 0.045],
  [0.12, 0.1, 0.08],
  [0.06, 0.08, 0.14],
];

const hairColors = [
  [0.05, 0.03, 0.02],
  [0.14, 0.08, 0.04],
  [0.32, 0.2, 0.09],
  [0.02, 0.02, 0.02],
  [0.3, 0.3, 0.3],
];

export const createStationRandom = () => {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};

export const pickStationRandom = <Item>(list: Item[]) => list[(metroStationState.stationRandom() * list.length) | 0];

export const randomPassengerColors = () => [pickStationRandom(coatColors), pickStationRandom(trouserColors), pickStationRandom(hairColors)];

export const ESCALATOR_SLOPE = 0.5774;

export const trainDoorPositions: number[] = [];

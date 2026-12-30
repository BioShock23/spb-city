import { metroStationState, randomPassengerColors } from '../kit.ts';
import type { StationPlan } from './station-plan.ts';

/** скамейки, на некоторых сидят пассажиры */
export const addBenches = ({ mesh, isLift, isPylon }: StationPlan, side: number) => {
  for (let benchIndex = 0; benchIndex < 9; benchIndex++) {
    const benchZ = isPylon ? -57 + benchIndex * 12 : -48 + benchIndex * 12;
    const benchX = isPylon ? 3.86 : isLift ? 0.32 : 4.9;
    mesh.box(side * benchX, 0.42, benchZ, 0.5, 0.07, 2.6, 11, [0.26, 0.13, 0.06]);
    for (const legOffset of [-1, 1]) {
      mesh.box(side * benchX, 0, benchZ + legOffset, 0.4, 0.42, 0.12, 5, [0.12, 0.1, 0.08]);
    }
    if (metroStationState.stationRandom() < 0.6) {
      mesh.man(
        side * (isPylon ? 3.72 : isLift ? 0.45 : 4.72),
        0.02,
        benchZ + (metroStationState.stationRandom() - 0.5) * 1.5,
        ((isLift ? side : -side) * Math.PI) / 2,
        randomPassengerColors(),
        {
          sit: 1,
        },
      );
    }
  }
};

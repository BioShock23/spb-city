import type { StationMeshBuilder } from '../station-mesh-builder.ts';

export const ESCALATOR_SPACING = 2.6;

export const stationLiftByLayout: Record<string, number> = {
  lift: 3.6,
};

export type StationPlan = ReturnType<typeof createStationPlan>;

/** размеры и материалы станции, общие для всех её частей */
export const createStationPlan = (layout: string, mesh: StationMeshBuilder) => {
  const inset = stationLiftByLayout[layout] || 0;
  return {
    mesh,
    layout,
    white: [1, 1, 1],
    gold: [0.55, 0.38, 0.12],
    inset,
    halfWidth: 9.5 - inset,
    isLift: layout == 'lift',
    isSingleVault: layout == 'one',
    isPylon: layout == 'pyl',
    endWallHeight: 7.6,
  };
};

import { buildGroundStation } from './build-ground-station.ts';
import { addBenches } from './build-metro-station/benches.ts';
import { addColumns } from './build-metro-station/columns.ts';
import { addEscalators } from './build-metro-station/escalators.ts';
import { addExitSign, addHallEnds } from './build-metro-station/hall-ends.ts';
import { addLiftSide } from './build-metro-station/lift-side.ts';
import { addPylons } from './build-metro-station/pylons.ts';
import { createStationPlan } from './build-metro-station/station-plan.ts';
import { addSideVault, addTrackBed, addTrackWall } from './build-metro-station/track-side.ts';
import { addTunnelLamps, addTunnelPortals } from './build-metro-station/tunnels.ts';
import { addChandeliers, addVaults } from './build-metro-station/vaults.ts';
import { createStationRandom, metroStationState } from './kit.ts';
import { StationMeshBuilder } from './station-mesh-builder.ts';
import type { StationPlan } from './build-metro-station/station-plan.ts';

export { ESCALATOR_SPACING, stationLiftByLayout } from './build-metro-station/station-plan.ts';

/** пол зала */
const addFloor = ({ mesh, halfWidth, white }: StationPlan) => {
  mesh.quad(
    [
      [-halfWidth, 0, -60],
      [halfWidth, 0, -60],
      [halfWidth, 0, 64],
      [-halfWidth, 0, 64],
    ],
    [0, 1, 0],
    2,
    white,
    [
      [-halfWidth, -60],
      [halfWidth, -60],
      [halfWidth, 64],
      [-halfWidth, 64],
    ],
  );
};

/** всё, что повторяется слева и справа от оси зала */
const addSide = (station: StationPlan, side: number) => {
  addTrackBed(station, side);
  if (station.isLift) {
    addLiftSide(station, side);
  } else {
    addTrackWall(station, side);
  }
  addSideVault(station, side);
  addTunnelPortals(station, side);
  addTunnelLamps(station, side);
  if (station.layout == 'col') {
    addColumns(station, side);
  }
  if (station.isPylon) {
    addPylons(station, side);
  }
  addBenches(station, side);
};

/** подземная станция по типу: колонная, пилонная, односводчатая, лифтовая */
export function buildMetroStation(layout: string) {
  if (layout == 'gnd') {
    return buildGroundStation();
  }
  metroStationState.stationRandom = createStationRandom();
  const mesh = new StationMeshBuilder();
  const station = createStationPlan(layout, mesh);
  addFloor(station);
  for (const side of [1, -1]) {
    addSide(station, side);
  }
  addVaults(station);
  addChandeliers(station);
  addHallEnds(station);
  addExitSign(station);
  addEscalators(station);
  return mesh;
}

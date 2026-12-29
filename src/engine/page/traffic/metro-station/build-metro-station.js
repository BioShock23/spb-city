import { buildGroundStation } from './build-ground-station.js';
import { addBenches } from './build-metro-station/benches.js';
import { addColumns } from './build-metro-station/columns.js';
import { addEscalators } from './build-metro-station/escalators.js';
import { addExitSign, addHallEnds } from './build-metro-station/hall-ends.js';
import { addLiftSide } from './build-metro-station/lift-side.js';
import { addPylons } from './build-metro-station/pylons.js';
import { createStationPlan } from './build-metro-station/station-plan.js';
import { addSideVault, addTrackBed, addTrackWall } from './build-metro-station/track-side.js';
import { addTunnelLamps, addTunnelPortals } from './build-metro-station/tunnels.js';
import { addChandeliers, addVaults } from './build-metro-station/vaults.js';
import { createStationRandom, metroStationState } from './kit.js';
import { StationMeshBuilder } from './station-mesh-builder.js';

export { ESCALATOR_SPACING, stationLiftByLayout } from './build-metro-station/station-plan.js';

/** пол зала */
const addFloor = ({ mesh, halfWidth, white }) => {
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
const addSide = (station, side) => {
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
export function buildMetroStation(layout) {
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

import { sqrt } from './car-interior.ts';
import { addAirVents, addGearLever, addGlovebox, addHandbrake, addRadioPanel, addTunnel } from './car-cockpit/center-console.ts';
import { createCockpitGeometry, createCockpitMesh } from './car-cockpit/cockpit-mesh.ts';
import { addDashboard } from './car-cockpit/dashboard.ts';
import { addDoors } from './car-cockpit/doors.ts';
import { addHood, addSideMirrors, addWipers } from './car-cockpit/exterior.ts';
import { addFloor } from './car-cockpit/floor.ts';
import { addFrontSeat } from './car-cockpit/front-seat.ts';
import { addInstrumentPanel } from './car-cockpit/instrument-panel.ts';
import { addHeadrests, addRearSeat, addRearShelf } from './car-cockpit/rear-cabin.ts';
import { addHeadliner, addRearMirror, addSunVisors, addWindshieldPillars } from './car-cockpit/roof.ts';
import { addAirFreshener, addDashboardClutter, addSeatBelt } from './car-cockpit/small-things.ts';
import { addSteeringColumn, addSteeringWheel } from './car-cockpit/steering-wheel.ts';
import type { ThreeLibrary } from './car-cockpit/cockpit-mesh.ts';

/** генератор геометрии салона и капота машины игрока по частям */
export function* buildCarCockpitGeometry(THREE: ThreeLibrary) {
  const mesh = createCockpitMesh();
  addHood(mesh);
  yield;
  addWipers(mesh);
  addSideMirrors(mesh);
  yield;
  addWindshieldPillars(mesh);
  addHeadliner(mesh);
  addSunVisors(mesh);
  addRearMirror(mesh);
  yield;
  addDashboard(mesh);
  addInstrumentPanel(mesh);
  yield;
  addAirVents(mesh);
  addRadioPanel(mesh);
  addGlovebox(mesh);
  addTunnel(mesh);
  addGearLever(mesh);
  addHandbrake(mesh);
  yield;
  addSteeringWheel(mesh);
  addSteeringColumn(mesh);
  yield;
  addDoors(mesh);
  addFloor(mesh);
  yield;
  addFrontSeat(mesh, -0.36, 0.3, 0.245);
  addFrontSeat(mesh, 0.36, 0.3, 0.245);
  yield;
  addHeadrests(mesh);
  addRearSeat(mesh);
  addRearShelf(mesh);
  yield;
  addSeatBelt(mesh);
  addDashboardClutter(mesh);
  addAirFreshener(mesh);
  return createCockpitGeometry(THREE, mesh);
}

export function buildWindshieldGlassGeometry(THREE: ThreeLibrary) {
  const positions: number[] = [];
  const glassCoords: number[] = [];
  const unusedList: number[] = [];
  for (const [y, side] of [
    [0.915, -1],
    [0.915, 1],
    [1.325, 1],
    [1.325, -1],
  ]) {
    const x = side * (0.655 - (y - 0.92) * 0.27);
    positions.push(x, y, -0.672 + (y - 0.92) * 1.2);
    glassCoords.push(x, (y - 0.913) * sqrt(1 + 1.44));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(glassCoords), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

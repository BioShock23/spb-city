import { hooks } from '../../../game.js';
import { addMesh } from '../render/mesh-registry.js';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';
import { walkers, walkersState } from './walkers/kit.js';
import { tramModeState } from '../player/tram-mode.js';
import { player } from '../player/placement.js';
import { isPlazaSpotFree, updateSitters } from './sitters.js';
import { crowdFactor } from '../traffic/density.js';
import { currentSky } from '../weather/day-state.js';
import { gs } from '../ui/graphics-settings.js';
import { propGeometriesState } from '../props/prop-geometries.js';

/** чем части вокруг движка добавляют в город свои сетки */
export const renderTools = {
  add: (...mesh) => addMesh(...mesh),
  Geometry: InstancedBufferGeometry,
  Attribute: BufferAttribute,
  InstancedAttribute: InstancedBufferAttribute,
};

export function drawPeople(dt) {
  hooks.drawWorld(renderTools);
  walkersState.crowd.draw(
    hooks
      .showCrowd(tramModeState.tramPassengers ? walkers.concat(tramModeState.tramPassengers.people) : walkers)
      .concat(
        player.eyeHeight < 70 && !hooks.battle ? updateSitters() : [],
        walkersState.crowd.plaza(dt, crowdFactor('man', currentSky) * gs.crowd, isPlazaSpotFree),
        walkersState.crowd.extraPeople,
      ),
    propGeometriesState.instanceOrigin,
  );
}

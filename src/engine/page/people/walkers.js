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

export function drawPeople(dt) {
  const renderTools = {
    add: addMesh,
    Geometry: InstancedBufferGeometry,
    Attribute: BufferAttribute,
    InstancedAttribute: InstancedBufferAttribute,
  };
  hooks.drawWorld(renderTools);
  walkersState.crowd.draw(
    hooks
      .showCrowd(tramModeState.tramPassengers ? walkers.concat(tramModeState.tramPassengers.TP) : walkers)
      .concat(
        player.y3 < 70 && !hooks.battle ? updateSitters() : [],
        walkersState.crowd.plaza(dt, crowdFactor('man', currentSky) * gs.crowd, isPlazaSpotFree),
        walkersState.crowd.ex,
      ),
    propGeometriesState.instanceOrigin,
  );
}

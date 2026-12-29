import { crowdClips } from '../crowd-animation.js';
import { describePerson } from './create-crowd/appearance.js';
import { createBreath } from './create-crowd/breath.js';
import { followLeader, makeCompanions } from './create-crowd/companions.js';
import { createCrowdMeshes } from './create-crowd/crowd-meshes.js';
import { createCrowdDrawing } from './create-crowd/drawing.js';
import { createPlazas } from './create-crowd/plazas.js';
import { createReactions } from './create-crowd/reactions.js';
import { placeAtWaterEdge } from './create-crowd/water-edge.js';
import { pedestrianTypeByName } from './kit.js';
import { pedestrianTypes } from './pedestrian-types.js';

export { crowdFragment, crowdVertex } from './create-crowd/shaders.js';

/** толпа: внешность, походка, реакции, инстансная отрисовка */
export function createCrowd({
  job = () => true,
  add: addMesh,
  player,
  time: getTime,
  winter: isWinter,
  rain: getRain,
  night: getNight,
  qual: getQuality,
  dry: isDry,
  go: getPush,
  dodge,
}) {
  const random = Math.random;
  const crowd = {};
  const stats = {
    tris: 0,
  };
  const meshes = createCrowdMeshes(addMesh);
  const { lodMeshes, typeMeshes, getLodMesh, getTypeMesh } = meshes;
  const breath = createBreath(addMesh);
  const { trackPlayer, updatePerson } = createReactions({ player, getTime, random });
  const drawing = createCrowdDrawing({
    crowd,
    stats,
    meshes,
    breath,
    job,
    player,
    getTime,
    isWinter,
    getRain,
    getNight,
    getQuality,
    isDry,
    getPush,
    updatePerson,
  });
  const populatePlazas = createPlazas({ player, getTime, dodge, updatePerson, random });
  let warmStep = 0;
  let warmOrder = null;
  function hideAll() {
    for (const mesh of [...lodMeshes, breath.getMesh(), ...Object.values(typeMeshes)]) {
      if (mesh) {
        mesh.userData.on = false;
      }
    }
  }
  return Object.assign(crowd, {
    extraPeople: [],
    draw: drawing.draw,
    warm() {
      if (warmStep < 3) {
        getLodMesh([2, 1, 0][warmStep]);
      } else if (warmStep < 9) {
        warmOrder ||= pedestrianTypes
          .map((type, index) => [type.w, index])
          .sort((a, b) => b[0] - a[0])
          .map((entry) => entry[1]);
        getTypeMesh(warmOrder[warmStep - 3], isWinter() ? 1 : 0);
      }
      warmStep++;
    },
    glide: drawing.glide,
    getMovers: drawing.getMovers,
    off: hideAll,
    prepare: trackPlayer,
    live: updatePerson,
    follow: followLeader,
    mates: (leader) => makeCompanions(leader, random),
    plaza: populatePlazas,
    shore: (person, dirX, dirY, isWater) => placeAtWaterEdge(person, dirX, dirY, isWater, random),
    who: (person, winterFlag) => describePerson(person, winterFlag, getNight),
    stats,
    typeIndexByName: pedestrianTypeByName,
    pedestrianTypes,
    crowdClips,
    far: getLodMesh,
    near: getTypeMesh,
    typeMeshes,
  });
}

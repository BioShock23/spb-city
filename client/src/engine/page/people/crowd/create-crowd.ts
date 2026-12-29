// @ts-nocheck
import { crowdClips } from '../crowd-animation.ts';
import { describePerson } from './create-crowd/appearance.ts';
import { createBreath } from './create-crowd/breath.ts';
import { followLeader, makeCompanions } from './create-crowd/companions.ts';
import { createCrowdMeshes } from './create-crowd/crowd-meshes.ts';
import { createCrowdDrawing } from './create-crowd/drawing.ts';
import { createPlazas } from './create-crowd/plazas.ts';
import { createReactions } from './create-crowd/reactions.ts';
import { placeAtWaterEdge } from './create-crowd/water-edge.ts';
import { pedestrianTypeByName } from './kit.ts';
import { pedestrianTypes } from './pedestrian-types.ts';

export { crowdFragment, crowdVertex } from './create-crowd/shaders.ts';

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
    shore: (person, dirX: number, dirY: number, isWater) => placeAtWaterEdge(person, dirX, dirY, isWater, random),
    who: (person, winterFlag: number) => describePerson(person, winterFlag, getNight),
    stats,
    typeIndexByName: pedestrianTypeByName,
    pedestrianTypes,
    crowdClips,
    far: getLodMesh,
    near: getTypeMesh,
    typeMeshes,
  });
}

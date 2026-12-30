import type { PostPipeline } from '../../render/post-pipeline.ts';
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
import type { Flag } from '../../../shared/math/scalar.ts';
import type { CrowdPerson, IsWalkable, Walker } from '../walkers/kit.ts';
import type { AddMesh } from './create-crowd/crowd-meshes.ts';
import type { CrowdViewer, Dodge } from './create-crowd/reactions.ts';

export { crowdFragment, crowdVertex } from './create-crowd/shaders.ts';

/** чем толпа пользуется: в городе и в метро своё */
export interface CrowdOptions {
  /** можно ли сейчас строить сетку */
  job?: (name: string) => unknown;
  add: AddMesh;
  player: CrowdViewer;
  time: () => number;
  winter: () => unknown;
  rain: () => number;
  night: () => number;
  /** уровень качества от 0 до 3 */
  qual: () => number;
  /** под крышей: пара изо рта нет */
  dry?: Flag;
  /** насколько раздвинуть одежду человека */
  go?: PostPipeline['go'];
  dodge?: Dodge;
}

/** настройки, которые меняют снаружи */
export interface CrowdSettings {
  /** экономный режим: подробных людей меньше */
  lean?: Flag;
  /** 1: все дальние, 2: все средние */
  debugLod?: number;
}

export type Crowd = ReturnType<typeof createCrowd>;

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
}: CrowdOptions) {
  const random = Math.random;
  const crowd: CrowdSettings = {};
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
  let warmOrder: number[] | null = null;
  function hideAll() {
    for (const mesh of [...lodMeshes, breath.getMesh(), ...Object.values(typeMeshes)]) {
      if (mesh) {
        mesh.userData.on = false;
      }
    }
  }
  return Object.assign(crowd, {
    extraPeople: [] as CrowdPerson[],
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
    mates: (leader: Walker) => makeCompanions(leader, random),
    plaza: populatePlazas,
    shore: (person: Walker, dirX: number, dirY: number, isWater: IsWalkable) => placeAtWaterEdge(person, dirX, dirY, isWater, random),
    who: (person: CrowdPerson, winterFlag: number) => describePerson(person, winterFlag, getNight),
    stats,
    typeIndexByName: pedestrianTypeByName,
    pedestrianTypes,
    crowdClips,
    far: getLodMesh,
    near: getTypeMesh,
    typeMeshes,
  });
}

import { clamp } from '../../../../shared/math/scalar.ts';
import { accessoryOptionIds } from '../../accessories.ts';
import { crowdClips } from '../../crowd-animation.ts';
import { describePerson } from './appearance.ts';
import { updateGait } from './gait.ts';
import { createMovers } from './movers.ts';
import { chooseFrames, chooseStance } from './stance.ts';
import type { CrowdPerson } from '../../walkers/kit.ts';
import type { Appearance } from './appearance.ts';
import type { CrowdOptions, CrowdSettings } from '../create-crowd.ts';
import type { createBreath } from './breath.ts';
import type { PersonMesh, createCrowdMeshes } from './crowd-meshes.ts';
import type { CrowdViewer } from './reactions.ts';
import type { Stance } from './stance.ts';

const bulkyPropMask =
  (1 << accessoryOptionIds.box) | (1 << accessoryOptionIds.cart) | (1 << accessoryOptionIds.pram) | (1 << accessoryOptionIds.dog);

interface DrawingTools extends Record<'getTime' | 'getRain' | 'getNight' | 'getQuality', () => number> {
  player: CrowdViewer;
  isDry: CrowdOptions['dry'];
  getPush: CrowdOptions['go'];
  crowd: CrowdSettings;
  stats: { tris: number };
  meshes: ReturnType<typeof createCrowdMeshes>;
  breath: ReturnType<typeof createBreath>;
  job: (name: string) => unknown;
  isWinter: () => unknown;
  updatePerson: (person: CrowdPerson, dt: number) => void;
}

/** раскладывает прохожих по мешам и пишет их позы. crowd: настройки толпы, их меняют снаружи */
export function createCrowdDrawing({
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
}: DrawingTools) {
  const { lodMeshes, typeMeshes, getLodMesh, getTypeMesh } = meshes;
  const movers = createMovers();
  const meshByLod = [null, null, null] as unknown as PersonMesh[];
  const stance: Stance = {
    walkClip: '',
    standClip: '',
    partMask: 0,
    carriesClosedUmbrella: false,
    walkFrame: 0,
    standFrame: 0,
    standWeight: 0,
  };
  const frame = {
    now: 0,
    winterFlag: 0,
    nearSq: 0,
    midSq: 0,
    heightSq: 0,
    canBuild: false,
  };
  let frameCounter = 0;
  let isBuildDeferred = false;
  const canBuildNow = () => !(isBuildDeferred = !job('people'));
  /** готовит меши к новому расчёту: недостающие строятся по одному за кадр */
  const startFrame = () => {
    frame.now = getTime();
    frame.winterFlag = isWinter() ? 1 : 0;
    const nearRange = crowd.lean ? 4 : [8, 15, 24, 40][getQuality()];
    meshByLod[2] = getLodMesh(2);
    frame.nearSq = nearRange * nearRange;
    frame.midSq = (crowd.lean ? 9 : [20, 38, 60, 90][getQuality()]) ** 2;
    frame.heightSq = Math.max(0, player.eyeHeight - 6) ** 2;
    frame.canBuild = (frameCounter = (frameCounter + 1) & 3) == 0 || isBuildDeferred || !!crowd.debugLod;
    for (const level of [1, 0]) {
      if (!lodMeshes[level] && frame.canBuild && canBuildNow()) {
        getLodMesh(level);
        frame.canBuild = !!crowd.debugLod;
      }
      meshByLod[level] = lodMeshes[level] || meshByLod[2];
    }
    for (const key in typeMeshes) {
      typeMeshes[key].n = 0;
    }
    for (const mesh of meshByLod) {
      mesh.n = 0;
    }
  };
  const animateSitting = (person: CrowdPerson, distanceSq: number) => {
    if (person.sit && !person.day) {
      if (!person.act) {
        person.act = {
          clip: person.two ? (person.seed < 0.5 ? 'sitTalk' : 'sitPh') : ['sit', 'sitPh', 'feed'][Math.floor(person.seed * 3) % 3],
          endsAt: 1000000000,
        };
      }
      if (distanceSq < 200) {
        updatePerson(person, clamp(frame.now - (person.gaitTime ?? frame.now), 0, 0.1));
      }
    }
  };
  const pickMesh = (look: Appearance, partMask: number, distanceSq: number) => {
    let mesh = crowd.debugLod
      ? meshByLod[crowd.debugLod == 1 ? 2 : 1]
      : distanceSq + frame.heightSq < frame.midSq
        ? meshByLod[partMask & bulkyPropMask ? 0 : 1]
        : meshByLod[2];
    if (!crowd.debugLod && distanceSq + frame.heightSq < frame.nearSq) {
      const typeMesh = typeMeshes[look.typeIndex * 2 + frame.winterFlag];
      if (typeMesh) {
        mesh = typeMesh;
      } else if (frame.canBuild && lodMeshes[0] && lodMeshes[1] && canBuildNow()) {
        frame.canBuild = false;
        mesh = getTypeMesh(look.typeIndex, frame.winterFlag);
        mesh.n = 0;
      }
    }
    if (mesh.n >= mesh.cap) {
      mesh = meshByLod[2];
      if (mesh.n >= mesh.cap) {
        return null;
      }
    }
    return mesh;
  };
  const writeInstance = (person: CrowdPerson, look: Appearance, mesh: PersonMesh, offset: number, origin: number[], distanceSq: number) => {
    const instances = mesh.D.array;
    const colorsD = look.outfitColors;
    const colorsE = look.E;
    const isGeneral = mesh === meshByLod[0] || mesh === meshByLod[1] || mesh === meshByLod[2];
    instances[offset] = person.x - origin[0];
    instances[++offset] = (person.z || 0) + (person.hopHeight || 0) + 0.17;
    instances[++offset] = -(person.y - origin[1]);
    instances[++offset] = Math.PI - person.yaw;
    instances[++offset] = look.heightScale;
    instances[++offset] =
      look.widthScale * (isGeneral ? look.buildScale : 1) +
      (getPush && distanceSq < 900 ? getPush(person, person.x, person.y, (person.z || 0) + (person.hopHeight || 0)) * 2 : 0);
    instances[++offset] = person.headYaw || 0;
    instances[++offset] = (person.headPitch || 0) + 2 * Math.round(person.fall || 0);
    instances[++offset] = stance.walkFrame;
    instances[++offset] = stance.standFrame;
    instances[++offset] = stance.standWeight;
    instances[++offset] = look.lookSeed + (stance.carriesClosedUmbrella ? 1 : 0) + (isGeneral ? look.cut : 0);
    instances[++offset] = colorsD[0];
    instances[++offset] = colorsD[1];
    instances[++offset] = colorsD[2];
    instances[++offset] = colorsD[3];
    instances[++offset] = colorsE[0];
    instances[++offset] = colorsE[1];
    instances[++offset] = colorsE[2];
    instances[++offset] = stance.partMask;
  };
  const uploadMeshes = (hasAnyUmbrella: number, origin: number[]) => {
    stats.tris = 0;
    for (const mesh of new Set([...meshByLod, ...Object.values(typeMeshes)])) {
      const geometry = mesh.geometry;
      if (mesh.dry) {
        geometry.drawRange.count = hasAnyUmbrella ? 1 / 0 : mesh.dry;
      }
      mesh.userData.on = mesh.n > 0;
      geometry.instanceCount = mesh.n;
      stats.tris += mesh.n * mesh.tr;
      if (mesh.n) {
        const buffer = mesh.D;
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, mesh.n * 20);
        buffer.needsUpdate = true;
        mesh.userData.originUniform.value.set(origin[0], 0, -origin[1]);
      }
    }
  };
  const drawPerson = (person: CrowdPerson, look: Appearance, distanceSq: number, origin: number[]) => {
    const mesh = pickMesh(look, stance.partMask, distanceSq);
    if (!mesh) {
      return;
    }
    const isFar = mesh === meshByLod[2];
    if (isFar) {
      stance.walkFrame = Math.round(stance.walkFrame);
      stance.standFrame = Math.round(stance.standFrame);
      stance.standWeight = stance.standWeight < 0.5 ? 0 : 1;
    }
    const offset = mesh.n++ * 20;
    if (distanceSq < 500 && person.walkAmount! > 0.1 && person.gaitSpeed! > 0.1) {
      movers.add(person, mesh, offset, crowdClips[stance.walkClip], isFar ? 0 : look.heightScale);
    }
    writeInstance(person, look, mesh, offset, origin, distanceSq);
  };
  function drawCrowd(people: CrowdPerson[], origin: number[]) {
    movers.clear();
    let breathCount = 0;
    let hasAnyUmbrella = 0;
    const rainLevel = getRain();
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    startFrame();
    for (const person of people) {
      if (person.isHidden) {
        continue;
      }
      const dx = person.x - player.x;
      const dy = person.y - player.y;
      const distanceSq = dx * dx + dy * dy;
      let look = person.appearance;
      if (!look || look.w != frame.winterFlag) {
        look = describePerson(person, frame.winterFlag, getNight);
      }
      animateSitting(person, distanceSq);
      updateGait(person, frame.now);
      if (distanceSq > 64 && dx * sinYaw + dy * cosYaw < -0.1 * Math.sqrt(distanceSq) - 4) {
        continue;
      }
      chooseStance(person, look, frame.winterFlag, rainLevel, stance);
      if (stance.partMask & (1 << accessoryOptionIds.umbrella)) {
        hasAnyUmbrella = 1;
      }
      chooseFrames(person, frame.now, stance);
      if (frame.winterFlag && !isDry && distanceSq + frame.heightSq < 330 && breathCount < 40) {
        breath.add(person, look, origin, breathCount++);
      }
      drawPerson(person, look, distanceSq, origin);
    }
    breath.show(breathCount, origin);
    uploadMeshes(hasAnyUmbrella, origin);
  }
  return { draw: drawCrowd, glide: movers.glide, getMovers: movers.getMovers };
}

import { DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, RGBAFormat, Vector3 } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MAX_CATS } from '../../../shared/places/street-cats.ts';
import { createCatGeometry } from './cat-model.ts';
import { CAT_BONE_COUNT, CAT_BONE_ROWS, FIRST_SPARROW_BONE, MAX_SPARROWS } from './constants.ts';
import catFragment from './shaders/cat.frag.glsl';
import catVertex from './shaders/cat.vert.glsl';
import { writeCatBones, writeSparrowBones } from './skeleton.ts';
import { createSparrowGeometry } from './sparrow-model.ts';
import type { InstancedBufferGeometry } from 'three';
import type { WorldContext } from '../../player/on-foot.ts';
import type { LiveCat, LiveCats } from './population.ts';
import type { Sparrow } from './cat-behavior.ts';
import type { EngineMesh } from '../../render/draw-batching.ts';
import type { BufferAttribute } from 'three';

/** номер кота для размытия движения в кадре */
export type TrackMotion = (who: object, x: number, y: number, z: number) => number;

interface CatDrawingOptions extends Pick<WorldContext, 'player'> {
  addMesh: WorldContext['add'];
  toGeometry: WorldContext['proto'];
  getQuality: WorldContext['qualityLevel'];
  catNumber?: TrackMotion;
}

/** меши котов вблизи и вдали и воробьёв, общая текстура костей */
export function createCatDrawing({ addMesh, toGeometry, player, getQuality, catNumber }: CatDrawingOptions) {
  const boneData = new Float32Array(CAT_BONE_ROWS * 16);
  const boneTexture = new DataTexture(boneData, 4, CAT_BONE_ROWS, RGBAFormat, FloatType);
  boneTexture.needsUpdate = true;
  const originUniform = {
    value: new Vector3(),
  };
  const uniforms = {
    uBn: {
      value: boneTexture,
    },
    uO: originUniform,
  };
  const createCrowdMesh = (geometry: InstancedBufferGeometry, capacity: number) => {
    const instanceData = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    instanceData.setUsage(DynamicDrawUsage);
    geometry.setAttribute('iC', instanceData);
    const mesh = addMesh(geometry, catVertex, catFragment, uniforms, '', {
      refl: false,
    });
    mesh.userData.lastShadowCascade = 1;
    mesh.userData.on = false;
    return mesh;
  };
  const nearCatMesh = createCrowdMesh(createCatGeometry(toGeometry), MAX_CATS + 1);
  const farCatMesh = createCrowdMesh(createCatGeometry(toGeometry, 1), MAX_CATS + 1);
  const sparrowMesh = createCrowdMesh(createSparrowGeometry(toGeometry), MAX_SPARROWS);
  const drawSparrows = (sparrowList: Sparrow[], originX: number, originZ: number) => {
    const sparrowData = sparrowMesh.geometry.attributes.iC;
    let sparrowCount = 0;
    for (const [x, y, heading, flight, time, hunterSpot] of sparrowList) {
      if (sparrowCount >= MAX_SPARROWS || flight > 1.6) {
        continue;
      }
      const row = FIRST_SPARROW_BONE + sparrowCount * 4;
      const lift = flight ? flight * flight * 14 + flight * 3 : 0;
      const flown = flight ? flight * 9 : 0;
      const direction = hunterSpot.yaw + (flight ? Math.sin(time * 3) * 0.4 : 0);
      const peck = !flight && time % 3 < 1.2 ? Math.abs(Math.sin(time * 9)) * 70 : 0;
      writeSparrowBones(
        x - originX + Math.sin(direction) * flown,
        0.15 + lift,
        -y - originZ + Math.cos(direction) * flown,
        flight ? direction : heading,
        !!flight,
        peck,
        flight ? Math.sin(time * 34) * 62 : 0,
        boneData,
        row,
      );
      sparrowData.setXYZ(sparrowCount++, row, 10, hunterSpot.seed);
    }
    return sparrowCount;
  };
  return {
    isShown: () => nearCatMesh.userData.on || farCatMesh.userData.on,
    hide() {
      nearCatMesh.userData.on = farCatMesh.userData.on = sparrowMesh.userData.on = false;
    },
    draw(liveCats: LiveCats, updateCat: (cat: LiveCat, dt: number, sparrowList: Sparrow[]) => number[], dt: number) {
      originUniform.value.set(Math.round(player.x / 50) * 50, 0, -Math.round(player.y / 50) * 50);
      const originX = originUniform.value.x;
      const originZ = originUniform.value.z;
      const sparrowList: Sparrow[] = [];
      let catCount = 0;
      let nearCount = 0;
      let farCount = 0;
      const nearData = nearCatMesh.geometry.attributes.iC;
      const farData = farCatMesh.geometry.attributes.iC;
      const nearRange = [12, 18, 28][getQuality()];
      for (const cat of liveCats.values()) {
        const pose = updateCat(cat, dt, sparrowList);
        const spot = cat.spot;
        const distance = vectorLength(cat.x - player.x, cat.y - player.y, Math.max(0, player.eyeHeight - 3));
        writeCatBones(pose, cat.x - originX, cat.z, -cat.y - originZ, cat.yaw, spot.scale, boneData, catCount * CAT_BONE_COUNT);
        if (distance < nearRange) {
          nearData.setXYZ(
            nearCount++,
            catCount * CAT_BONE_COUNT,
            spot.coat + (catNumber ? catNumber(cat, cat.x, cat.y, cat.z) * 16 : 0),
            spot.seed,
          );
        } else {
          farData.setXYZ(farCount++, catCount * CAT_BONE_COUNT, spot.coat, spot.seed);
        }
        catCount++;
      }
      const sparrowCount = drawSparrows(sparrowList, originX, originZ);
      for (const [mesh, count, attribute] of ([
        [nearCatMesh, nearCount, nearData],
        [farCatMesh, farCount, farData],
        [sparrowMesh, sparrowCount, sparrowMesh.geometry.attributes.iC],
      ] as [EngineMesh, number, BufferAttribute][])) {
        mesh.userData.on = count > 0;
        mesh.geometry.instanceCount = count;
        attribute.needsUpdate = true;
      }
      if (catCount || sparrowCount) {
        boneTexture.needsUpdate = true;
      }
    },
  };
}

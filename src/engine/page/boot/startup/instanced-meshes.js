import { DynamicDrawUsage, InstancedBufferAttribute, Vector3 } from 'three';
import * as THREE from 'three';
import { LITE_DEFINE } from '../../render/materials.js';
import { addMesh } from '../../render/mesh-registry.js';
import { makeUniform } from '../../render/shared-uniforms.js';
import { instancedFragment, instancedVertex } from '../../shaders/main.js';
import { instancedGeometry } from '../../tiles/visibility.js';
import { attachCarInstanceBuffer } from '../../traffic/car-effects.js';
import { carFragment, carVertex } from '../../traffic/car-rendering.js';

/** меш из множества копий, положение которых меняется каждый кадр */
export function addDynamicInstances(geometry, capacity, defines) {
  const originUniform = makeUniform(new Vector3());
  const meshGeometry = instancedGeometry(geometry, new Float32Array(capacity * 4), new Float32Array(capacity * 4).fill(1), 0);
  meshGeometry.attributes.iA.setUsage(DynamicDrawUsage);
  const mesh = addMesh(
    meshGeometry,
    instancedVertex,
    instancedFragment,
    {
      uO: originUniform,
    },
    defines,
    {},
  );
  mesh.userData.originUniform = originUniform;
  mesh.userData.on = true;
  mesh.userData.lastShadowCascade = 1;
  return mesh;
}

/** то же для машин и трамваев: у каждой копии есть свой цвет и поворот колёс */
export function addVehicleInstances(geometry, capacity, isInterleaved) {
  const originUniform = makeUniform(new Vector3());
  const meshGeometry = instancedGeometry(geometry, new Float32Array(capacity * 4), new Float32Array(capacity * 4).fill(1), 0);
  meshGeometry.setAttribute(
    'iC',
    new InstancedBufferAttribute(
      new Float32Array(capacity * 4).map((unusedValue, componentIndex) => (componentIndex % 4 == 3 ? 1 : 0)),
      4,
    ),
  );
  for (const attributeName of ['iA', 'iB', 'iC']) {
    meshGeometry.attributes[attributeName].setUsage(DynamicDrawUsage);
  }
  if (isInterleaved) {
    attachCarInstanceBuffer(THREE, meshGeometry, new Float32Array(capacity * 12));
  }
  const mesh = addMesh(
    meshGeometry,
    carVertex,
    carFragment,
    {
      uO: originUniform,
    },
    LITE_DEFINE,
  );
  mesh.userData.originUniform = originUniform;
  mesh.userData.on = true;
  mesh.userData.lastShadowCascade = 1;
  return mesh;
}

import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { addMesh } from '../mesh-registry.ts';
import type { makeUniform } from '../shared-uniforms.ts';
import type { shaderSources } from '../../shaders/index.ts';

/** меш проводов, столбов, ёлок и подставок */
interface DecorTools {
  addStaticMesh: typeof addMesh;
  shaderSources: typeof shaderSources;
  uniformOf: typeof makeUniform;
}

export function createDecorMesh(built: MeshBuilder, { addStaticMesh, shaderSources, uniformOf }: DecorTools) {
  const originUniforms = {
    uO: uniformOf(new Vector3()),
    uMat: uniformOf(new Matrix4()),
    uS: uniformOf(1),
  };
  const geometry = new BufferGeometry();
  const vertexCount = built.vertexCount;
  geometry.setAttribute('aP', new BufferAttribute(built.positions.slice(0, vertexCount * 4), 4));
  geometry.setAttribute('aN', new BufferAttribute(built.normals.slice(0, vertexCount * 4), 4));
  geometry.setAttribute('aK', new BufferAttribute(built.colors.slice(0, vertexCount * 4), 4));
  geometry.setAttribute('aT', new BufferAttribute(built.uvs.slice(0, vertexCount * 2), 2));
  const indices = (built.indices as { out?: () => typeof built.indices }).out ? (built.indices as unknown as { out: () => typeof built.indices }).out() : built.indices;
  geometry.setIndex(new BufferAttribute(new Uint32Array(indices.a ? indices.a.subarray(0, indices.length) : (indices as unknown as ArrayLike<number>)), 1));
  return addStaticMesh(
    geometry,
    shaderSources.genericVertex,
    shaderSources.genericFragment,
    originUniforms,
    `#define LM
`,
    {
      noShadow: true,
      refl: false,
    },
  );
}

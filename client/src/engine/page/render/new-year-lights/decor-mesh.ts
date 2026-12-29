// @ts-nocheck
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';

/** меш проводов, столбов, ёлок и подставок */
export function createDecorMesh(built, { addStaticMesh, shaderSources, uniformOf }) {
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
  const indices = built.indices.out ? built.indices.out() : built.indices;
  geometry.setIndex(new BufferAttribute(new Uint32Array(indices.a ? indices.a.subarray(0, indices.length) : indices), 1));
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

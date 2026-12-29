// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { BatchState, createDrawBatcher } from '../../src/engine/page/render/draw-batching.ts';

class Uniforms {
  static upload() {}
  map = {};
}

const program = {
  id: 1,
  program: {},
  getUniforms: () => new Uniforms(),
  getAttributes: () => ({ position: { location: 0 }, offset: { location: 1 } }),
};

const makeRenderer = () => {
  let vertexArrays = 0;
  const gl = new Proxy(
    { VERTEX_ARRAY_BINDING: 'vertexArray', getParameter: (name: string) => (name === 'vertexArray' ? ++vertexArrays : 32) },
    { get: (target, name) => target[name] ?? (/^[A-Z_\d]+$/.test(name) ? name : () => 1) },
  );
  const properties = new Map();
  return {
    getContext: () => gl,
    state: { activeTexture() {}, useProgram() {}, setMaterial() {} },
    info: { render: { calls: 0, triangles: 0 } },
    properties: {
      has: () => true,
      get: (material) => {
        if (!properties.has(material)) {
          properties.set(material, { currentProgram: program, uniformsList: [], uniforms: {}, __version: material.version });
        }
        return properties.get(material);
      },
    },
  };
};

const sharedIndex = new BufferAttribute(new Uint16Array([0, 1, 2]), 1);

const makeGeometry = () => {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(sharedIndex);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
  geometry.setAttribute('offset', new InstancedBufferAttribute(new Float32Array(4), 4));
  geometry.instanceCount = 1;
  return geometry;
};

const makeMesh = (material: ShaderMaterial) => {
  const mesh = new Mesh(makeGeometry(), material);
  mesh.userData = new BatchState({});
  return mesh;
};

const packHeads = (batcher, meshes) => {
  const heads = [];
  batcher.pack(heads, [...meshes]);
  return heads;
};

const drawAlone = (renderer, batcher, mesh) => {
  packHeads(batcher, [mesh]);
  mesh.onAfterRender(renderer, null, null, mesh.geometry, mesh.material);
};

const replaceGeometry = (mesh) => {
  const oldGeometry = mesh.geometry;
  mesh.geometry = makeGeometry();
  oldGeometry.dispose();
};

test('Pack_MeshAlreadyDrawn_JoinsBatchOfFirstMesh', () => {
  // Arrange
  const renderer = makeRenderer();
  const batcher = createDrawBatcher(renderer, {});
  const material = new ShaderMaterial();
  const [first, second] = [makeMesh(material), makeMesh(material)];
  drawAlone(renderer, batcher, second);

  // Act
  const heads = packHeads(batcher, [first, second]);

  // Assert
  assert.deepEqual(heads, [first]);
});

test('Pack_GeometryReplacedTwice_DrawsMeshAnewInsteadOfDeletedBuffer', () => {
  // Arrange
  const renderer = makeRenderer();
  const batcher = createDrawBatcher(renderer, {});
  const material = new ShaderMaterial();
  const [first, second] = [makeMesh(material), makeMesh(material)];
  drawAlone(renderer, batcher, second);
  replaceGeometry(second);
  drawAlone(renderer, batcher, second);
  replaceGeometry(second);

  // Act
  const heads = packHeads(batcher, [first, second]);

  // Assert
  assert.deepEqual(heads, [first, second]);
});

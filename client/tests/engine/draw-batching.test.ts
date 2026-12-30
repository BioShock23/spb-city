import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Material, WebGLRenderer } from 'three';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import type { EngineMesh } from '../../src/engine/page/render/draw-batching.ts';
import type { SharedUniforms } from '../../src/engine/page/render/shared-uniforms.ts';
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

type DrawBatcher = ReturnType<typeof createDrawBatcher>;

const makeRenderer = () => {
  let vertexArrays = 0;
  const gl = new Proxy(
    { VERTEX_ARRAY_BINDING: 'vertexArray', getParameter: (name: string) => (name === 'vertexArray' ? ++vertexArrays : 32) } as Record<string | symbol, unknown>,
    { get: (target, name) => target[name] ?? (/^[A-Z_\d]+$/.test(name as string) ? name : () => 1) },
  );
  const properties = new Map();
  return {
    getContext: () => gl,
    state: { activeTexture() {}, useProgram() {}, setMaterial() {} },
    info: { render: { calls: 0, triangles: 0 } },
    properties: {
      has: () => true,
      get: (material: Material) => {
        if (!properties.has(material)) {
          properties.set(material, { currentProgram: program, uniformsList: [], uniforms: {}, __version: material.version });
        }
        return properties.get(material);
      },
    },
  } as unknown as WebGLRenderer;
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
  return mesh as unknown as EngineMesh;
};

const packHeads = (batcher: DrawBatcher, meshes: EngineMesh[]) => {
  const heads: EngineMesh[] = [];
  batcher.pack(heads, [...meshes]);
  return heads;
};

const drawAlone = (renderer: WebGLRenderer, batcher: DrawBatcher, mesh: EngineMesh) => {
  packHeads(batcher, [mesh]);
  (mesh.onAfterRender as unknown as (...drawn: unknown[]) => void)(renderer, null, null, mesh.geometry, mesh.material);
};

const replaceGeometry = (mesh: EngineMesh) => {
  const oldGeometry = mesh.geometry;
  mesh.geometry = makeGeometry();
  oldGeometry.dispose();
};

test('Pack_MeshAlreadyDrawn_JoinsBatchOfFirstMesh', () => {
  // Arrange
  const renderer = makeRenderer();
  const batcher = createDrawBatcher(renderer, {} as SharedUniforms);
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
  const batcher = createDrawBatcher(renderer, {} as SharedUniforms);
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

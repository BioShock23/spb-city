import type { BatchState } from './batch-state.ts';
import type { BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from 'three';
import type { EngineGeometry, EngineMesh } from '../draw-batching.ts';
import type { ThreeProgram, UploadedBuffer } from '../three-internals.ts';

/** Массив, из которого программа читает вершины, и буфер видеокарты под него. */
interface VertexBuffer {
  source: UploadedBuffer;
  b: WebGLBuffer | null;
  stride: number;
  isInstanced: number;
  attribute: BufferAttribute | InterleavedBufferAttribute;
  attributeName: string;
}

/** Запомненная связка буферов одной сетки для одной программы. */
export interface VertexArray {
  glHandle: WebGLVertexArrayObject | null;
  /** индексы вершин */
  x: BufferAttribute | null;
  indexVersion: number;
  a: VertexBuffer[];
  indexType: number;
  /** байт на индекс */
  b: number;
  /** буферы, которые мы обновляем сами */
  w: VertexBuffer[];
}

const hasUploadCallback = (attribute: UploadedBuffer) => Object.hasOwn(attribute, 'onUploadCallback');

/** последние два набора лежат прямо в состоянии меша: почти всегда нужен один из них */
const findVertexArray = (meshState: BatchState, programId: number) => {
  if (meshState.lastProgramId === programId) {
    return meshState.lastVertexArray;
  }
  if (meshState.previousProgramId === programId) {
    return meshState.previousVertexArray;
  }
  const vertexArray = (meshState.vertexArrays && meshState.vertexArrays[programId]) || null;
  if (vertexArray) {
    meshState.previousProgramId = meshState.lastProgramId;
    meshState.previousVertexArray = meshState.lastVertexArray;
    meshState.lastProgramId = programId;
    meshState.lastVertexArray = vertexArray;
  }
  return vertexArray;
};

/** помнит наборы буферов мешей и дозагружает в них изменения без участия three */
export function createVertexArrays(gl: WebGL2RenderingContext) {
  const ARRAY_BUFFER = gl.ARRAY_BUFFER;
  const captureVertexArray = (meshState: BatchState, geometry: EngineGeometry, program: ThreeProgram) => {
    const index = geometry.index;
    const buffers: VertexBuffer[] = [];
    const programAttributes = program.getAttributes();
    for (const attributeName in programAttributes) {
      const attribute = geometry.attributes[attributeName];
      const attribLocation = programAttributes[attributeName].location;
      if (!attribute || attribLocation < 0) {
        continue;
      }
      const source = (
        (attribute as InterleavedBufferAttribute).isInterleavedBufferAttribute ? (attribute as InterleavedBufferAttribute).data : attribute
      ) as UploadedBuffer;
      let entry = buffers.find((entry) => entry.source === source);
      if (!entry) {
        buffers.push(
          (entry = {
            source,
            b: gl.getVertexAttrib(attribLocation, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),
            stride: (attribute as InterleavedBufferAttribute).isInterleavedBufferAttribute ? (source as InterleavedBuffer).stride : attribute.itemSize,
            isInstanced: source.isInstancedBufferAttribute || source.isInstancedInterleavedBuffer ? 1 : 0,
            attribute,
            attributeName,
          }),
        );
      }
      source.upV = source.tv = source.version;
      source.upN = source.array.length;
    }
    meshState.vertexArrays ??= {};
    meshState.forgetVertexArrays ??= () => {
      meshState.vertexArrays = {};
      meshState.lastProgramId = meshState.previousProgramId = -1;
      meshState.lastVertexArray = meshState.previousVertexArray = null;
    };
    geometry.addEventListener('dispose', meshState.forgetVertexArrays);
    const indexBytes = index ? index.array.BYTES_PER_ELEMENT : 0;
    const vertexArray = (meshState.vertexArrays[program.id] = {
      glHandle: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      x: index,
      indexVersion: index ? index.version : 0,
      a: buffers,
      indexType: indexBytes > 2 ? gl.UNSIGNED_INT : indexBytes > 1 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE,
      b: indexBytes,
      w: buffers.filter((entry) => !entry.source.own),
    });
    meshState.lastProgramId = meshState.previousProgramId = -1;
    return vertexArray;
  };
  const syncBuffers = (mesh: EngineMesh, geometry: EngineGeometry, programId: number) => {
    const vertexArray = findVertexArray(mesh.userData, programId);
    if (!vertexArray || vertexArray.x !== geometry.index || (vertexArray.x && vertexArray.indexVersion !== vertexArray.x.version)) {
      return null;
    }
    const ownedBuffers = vertexArray.w;
    for (let i = 0; i < ownedBuffers.length; i++) {
      const entry = ownedBuffers[i];
      const source = entry.source;
      const version = source.version;
      if (source.upV === version) {
        if (!entry.isInstanced || source.upN === source.array.length || geometry.instanceCount! * entry.stride <= source.upN!) {
          continue;
        }
      } else if (hasUploadCallback(source) || !entry.b) {
        return null;
      }
      const array = source.array;
      const arrayLength = array.length;
      const updateRanges = source.updateRanges;
      let uploadLength = arrayLength;
      if (entry.isInstanced && geometry.instanceCount! * entry.stride < arrayLength) {
        uploadLength = geometry.instanceCount! * entry.stride;
      }
      gl.bindBuffer(ARRAY_BUFFER, entry.b);
      if (updateRanges.length) {
        for (let i = 0; i < updateRanges.length; i++) {
          const range = updateRanges[i];
          gl.bufferSubData(ARRAY_BUFFER, range.start * array.BYTES_PER_ELEMENT, array, range.start, range.count);
        }
        source.clearUpdateRanges();
        source.upN = arrayLength;
        if (version === source.tv! + 1) {
          source.version = source.upV = source.tv!;
          continue;
        }
      } else if (uploadLength) {
        gl.bufferSubData(ARRAY_BUFFER, 0, array, 0, uploadLength);
        source.upN = uploadLength;
      }
      source.upV = version;
    }
    return vertexArray;
  };
  /** набор буферов, с которым three только что нарисовал меш */
  const readVertexArray = (meshState: BatchState, geometry: EngineGeometry, program: ThreeProgram) => {
    const vertexArray = meshState.vertexArrays && meshState.vertexArrays[program.id];
    if (
      !vertexArray ||
      vertexArray.x !== geometry.index ||
      (vertexArray.x && vertexArray.indexVersion !== vertexArray.x.version) ||
      vertexArray.a.some((entry) => geometry.attributes[entry.attributeName] !== entry.attribute)
    ) {
      return captureVertexArray(meshState, geometry, program);
    }
    for (const entry of vertexArray.a) {
      entry.source.upV = entry.source.tv = entry.source.version;
      entry.source.upN = entry.source.array.length;
    }
    return vertexArray;
  };
  return { readVertexArray, syncBuffers };
}

// @ts-nocheck
import {
  CHUNKED_MAGIC,
  boundRequestFrame,
  inflateToBuffer,
  meshColumnLayout,
  releaseBuffer,
  typedArrayByBytes,
} from '../../shared/geometry/mesh-unpack.ts';

const yieldToTasks = () =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(0);
  });

const yieldToFrame = () =>
  boundRequestFrame && typeof document < 'u' && !document.hidden
    ? new Promise((resolve) => boundRequestFrame(() => yieldToTasks().then(resolve)))
    : yieldToTasks();

/** склеивает байтовые плоскости и дельты порциями */
async function decodeMeshColumns(counts, packed: ArrayBuffer, sliceMs: number) {
  const output = new ArrayBuffer(packed.byteLength);
  const bytes = new Uint8Array(packed);
  let offset = 0;
  let sliceStart = performance.now();
  for (const [valueCount, components, elementBytes] of meshColumnLayout(counts)) {
    const column = new typedArrayByBytes[elementBytes](output, offset, valueCount);
    for (let component = 0; component < components; component++) {
      const perComponent = valueCount / components;
      const planeStart = offset + component * perComponent * elementBytes;
      let running = 0;
      for (let from = 0; from < perComponent; from += 16384) {
        const to = Math.min(perComponent, from + 16384);
        running = decodeDeltaRange(bytes, column, planeStart, perComponent, components, component, elementBytes, from, to, running);
        if (performance.now() - sliceStart > sliceMs) {
          await yieldToFrame();
          sliceStart = performance.now();
        }
      }
    }
    offset += valueCount * elementBytes;
  }
  return output;
}

const decodeDeltaRange = (bytes, output, planeStart: number, planeSize: number, components: number, component: number, elementBytes: number, from: number, to: number, running: number) => {
  for (let i = from; i < to; i++) {
    let delta = bytes[planeStart + i];
    if (elementBytes > 1) {
      delta |= bytes[planeStart + planeSize + i] << 8;
      if (elementBytes > 2) {
        delta |= (bytes[planeStart + 2 * planeSize + i] << 16) | (bytes[planeStart + 3 * planeSize + i] << 24);
      }
      delta = (delta >>> 1) ^ -(delta & 1);
    }
    output[i * components + component] = running += delta;
  }
  return running;
};

async function inflateChunked(buffer) {
  const head = buffer.byteLength > 8 && new Uint32Array(buffer, 0, 2);
  if (!head || head[0] != CHUNKED_MAGIC) {
    return inflateToBuffer(buffer);
  }
  const chunkSizes = new Uint32Array(buffer, 8, head[1]);
  const parts = [];
  let offset = 8 + head[1] * 4;
  for (const chunkSize of chunkSizes) {
    parts.push(await inflateToBuffer(new Uint8Array(buffer, offset, chunkSize)));
    offset += chunkSize;
  }
  return new Blob(parts).arrayBuffer();
}

export const unpackMesh = async (counts, buffer, sliceMs = 3) => {
  const inflated = await inflateChunked(buffer);
  const decoded = await decodeMeshColumns(counts, inflated, sliceMs);
  releaseBuffer(inflated);
  return decoded;
};

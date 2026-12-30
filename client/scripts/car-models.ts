import { readFileSync } from 'node:fs';
import { vehicles } from '../src/engine/shared/driving/vehicles.ts';

// The files are pre-optimised, single-mesh GLBs. Keep their buffers in the
// existing compressed client section, without fetching anything while playing.
function packVehicle(bytes: NonSharedBuffer) {
  const end = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, end) as unknown as string);
  const { attributes, indices } = gltf.meshes[0].primitives[0];
  const [vertices, elements] = gltf.bufferViews;
  const count = gltf.accessors[attributes.POSITION].count;
  if (vertices.byteStride !== 16 || elements.byteOffset !== count * 16 ||
      gltf.accessors[indices].componentType !== 5123 || gltf.nodes[0].scale[0] !== 1 / 8192 ||
      ['POSITION', '_WHEEL', '_FINISH', 'NORMAL', 'COLOR_0'].some((key, i) =>
        gltf.accessors[attributes[key]]?.byteOffset !== [0, 6, 7, 8, 12][i])) {
    throw Error('Unexpected vehicle vertex layout');
  }
  return { count, buffer: bytes.subarray(end + 8, end + 8 + elements.byteOffset + elements.byteLength).toString('base64') };
}

export const packVehicles = (root: URL) => Object.fromEntries(vehicles.filter(p => !p.stock).map(({ id }) =>
  [id, packVehicle(readFileSync(new URL('models/' + id + '.glb', root)))]));

/** в старых браузерах transfer нет */
interface TransferableBuffer extends ArrayBuffer {
  transfer?(newByteLength: number): ArrayBuffer;
}

let transferSinkPort: MessagePort;

const createTransferSink = () => {
  const channel = new MessageChannel();
  channel.port2.close();
  transferSinkPort = channel.port1;
};

export const releaseBuffer = (buffer: ArrayBufferLike | null | undefined) => {
  try {
    if (!buffer || !buffer.byteLength) {
      return;
    }
    if (!transferSinkPort) {
      createTransferSink();
    }
    transferSinkPort.postMessage(0, [buffer as ArrayBuffer]);
    if (buffer.byteLength) {
      createTransferSink();
      transferSinkPort.postMessage(0, [buffer as ArrayBuffer]);
      if (buffer.byteLength && (buffer as TransferableBuffer).transfer) {
        (buffer as TransferableBuffer).transfer!(0);
      }
    }
  } catch {}
};

export const MERGED_MESH_PARAMS = {
  vertexLimit: 120000,
  unitSize: 0.01,
  originY: 150,
  simplifyTolerances: [0.14, 0.5, 1.7],
};

/** Столбцы сетки: положения, нормали, цвета, координаты рисунка и дальше списки вершин, по одному на детальность. */
export type MeshViews = [
  positions: Int16Array<ArrayBuffer>,
  normals: Int8Array<ArrayBuffer>,
  colors: Uint8Array<ArrayBuffer>,
  uvs: Int16Array<ArrayBuffer>,
  ...indices: (Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>)[],
];

export function viewMeshBuffer(counts: number[], buffer: ArrayBuffer) {
  const vertexCount = counts[0];
  const views: MeshViews = [
    new Int16Array(buffer, 0, vertexCount * 4),
    new Int8Array(buffer, vertexCount * 8, vertexCount * 4),
    new Uint8Array(buffer, vertexCount * 12, vertexCount * 4),
    new Int16Array(buffer, vertexCount * 16, vertexCount * 2),
  ];
  let offset = vertexCount * 20;
  for (let i = 1; i < counts.length; i++) {
    const IndexArray = vertexCount < 65536 ? Uint16Array : Uint32Array;
    views.push(new IndexArray(buffer, offset, counts[i]));
    offset += counts[i] * IndexArray.BYTES_PER_ELEMENT;
  }
  return views;
}

export const meshColumnLayout = (counts: number[]) => [
  [counts[0] * 4, 4, 2],
  [counts[0] * 4, 4, 1],
  [counts[0] * 4, 4, 1],
  [counts[0] * 2, 2, 2],
  ...counts.slice(1).map((indexCount) => [indexCount, 1, counts[0] < 65536 ? 2 : 4]),
];

export const typedArrayByBytes = {
  1: Uint8Array,
  2: Uint16Array,
  4: Uint32Array,
};

export const boundRequestFrame = typeof requestAnimationFrame == 'function' ? requestAnimationFrame.bind(globalThis) : null;

export const inflateToBuffer = (bytes: Uint8Array<ArrayBuffer> | ArrayBuffer) =>
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();

export const CHUNKED_MAGIC = 1514294347;

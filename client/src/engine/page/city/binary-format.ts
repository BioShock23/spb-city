// @ts-nocheck
export async function inflateRaw(bytes: BlobPart) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
  return new Uint8Array(await response.arrayBuffer());
}

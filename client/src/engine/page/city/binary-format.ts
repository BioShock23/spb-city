// @ts-nocheck
export async function inflateRaw(bytes) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
  return new Uint8Array(await response.arrayBuffer());
}

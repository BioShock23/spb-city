import { decodeCity } from '../../../shared/city/decode.js';
import { patchDistrictBuilding } from '../../../shared/city/district-data.js';
import { flattenWrongBuildings } from '../../../shared/city/flattened-buildings.js';
import { tileIndexAt } from '../../../shared/city/grid.js';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.js';
import { inflateRaw } from '../../city/binary-format.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { base64ToBytes, queryElement } from '../page-context.js';
import { reportOpenDuration } from '../quality.js';
import { reportStage } from '../telemetry.js';

/** достаёт со страницы и распаковывает данные города и код воркера */
export async function unpackCity() {
  const embeddedPack = self.__pack;
  delete self.__pack;
  const packedWorker = embeddedPack ? embeddedPack.worker : base64ToBytes(queryElement('#worker').textContent.trim());
  const packedCity = embeddedPack ? embeddedPack.city : base64ToBytes(queryElement('#city').textContent.trim());
  for (const script of document.querySelectorAll('script')) {
    script.remove();
  }
  const [cityBytes, workerUrl] = await Promise.all([
    inflateRaw(packedCity),
    new Response(new Blob([packedWorker]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob().then((workerBlob) =>
      URL.createObjectURL(
        new Blob([workerBlob], {
          type: 'text/javascript',
        }),
      ),
    ),
  ]);
  return { packedCity, workerUrl, cityBytes };
}

/** разбирает данные города для страницы, байты после этого не нужны */
export function openCity(cityBytes) {
  const decodeStart = performance.now();
  tileStreamingState.city = decodeCity(cityBytes, false);
  const decodeTime = performance.now() - decodeStart;
  reportOpenDuration(decodeTime);
  releaseBuffer(cityBytes.buffer);
  patchDistrictBuilding(tileStreamingState.city, tileIndexAt);
  flattenWrongBuildings(tileStreamingState.city, tileIndexAt);
  reportStage('open', 'd' + Math.round(decodeTime / 100));
}

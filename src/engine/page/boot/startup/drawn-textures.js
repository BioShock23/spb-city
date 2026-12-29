import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { isMobile } from '../../render/webgl-renderer.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { snapshotCanvasOptions } from '../enter-city.js';
import { qualityLevel } from '../quality-level.js';
import { reportStage } from '../telemetry.js';

/** картинка деревьев из воркера попадает в поле деревьев */
export function applyTreePixels(loading) {
  tileStreamingState.treeField.setTreeTexture(loading.treePixels);
  loading.treePixels = null;
}

/** принимает нарисованные воркером фасады и деревья */
export function applyDrawnTextures(loading, messageEvent) {
  const facadeTexture = new DataTexture(messageEvent.data[0], 1024, 1536, RGBAFormat);
  facadeTexture.magFilter = LinearFilter;
  facadeTexture.minFilter = LinearMipmapLinearFilter;
  facadeTexture.generateMipmaps = true;
  facadeTexture.needsUpdate = true;
  facadeTexture.onUpdate = () => {
    releaseBuffer(facadeTexture.image.data?.buffer);
    facadeTexture.image.data = null;
  };
  sharedUniforms.uFa.value?.dispose?.();
  sharedUniforms.uFa.value = facadeTexture;
  loading.treePixels = messageEvent.data[1];
  reportStage('tex');
  if (isMobile && loading.canApplyTreePixels) {
    applyTreePixels(loading);
  }
}

/** рисунки фасадов и деревьев: на компьютере своим воркером, на телефоне заодно с памятниками */
export function startDrawnTextures(loading) {
  loading.textureRequest = {
    foliageAtlasSize: isMobile || (qualityLevel < 1 && innerWidth < 900) ? 1024 : 2048,
    canvasOptions: snapshotCanvasOptions,
  };
  if (!isMobile) {
    const textureWorker = new Worker(loading.workerUrl);
    textureWorker.onerror = (errorEvent) => {
      textureWorker.terminate();
      loading.startupError = new Error('рисунки: ' + errorEvent.message);
    };
    textureWorker.onmessage = (messageEvent) => {
      textureWorker.terminate();
      applyDrawnTextures(loading, messageEvent);
    };
    textureWorker.postMessage(loading.textureRequest);
  }
}

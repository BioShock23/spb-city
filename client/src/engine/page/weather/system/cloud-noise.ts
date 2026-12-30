import type { WeatherParts } from '../system.ts';
import type { WebGL3DRenderTarget } from 'three';

/** шум облаков в 3D текстуре: за кадр запекается несколько слоёв */
export function createCloudNoise({ three, pass, cloudUniforms, clouds, materials }: WeatherParts) {
  let noiseVolume: WebGL3DRenderTarget | null = null;
  let bakedSlices = 0;
  let volumeSize = 0;
  /** true: шум ещё не готов, купол рисовать рано */
  return (hasFineClouds: number) => {
    const noiseSize = hasFineClouds ? 128 : 64;
    if (volumeSize != noiseSize && (!noiseVolume || bakedSlices >= volumeSize)) {
      if (noiseVolume) {
        noiseVolume.dispose();
      }
      volumeSize = noiseSize;
      bakedSlices = 0;
      noiseVolume = new three.WebGL3DRenderTarget(noiseSize, noiseSize, noiseSize, {
        depthBuffer: false,
        type: three.UnsignedByteType,
        format: three.RGBAFormat,
      });
      const noiseTexture = noiseVolume.texture;
      noiseTexture.wrapS = noiseTexture.wrapT = noiseTexture.wrapR = three.RepeatWrapping;
      noiseTexture.minFilter = noiseTexture.magFilter = three.LinearFilter;
      cloudUniforms.uN3.value = noiseTexture;
    }
    if (bakedSlices < volumeSize) {
      for (
        let baked = 0;
        baked < (clouds.domeFrames ? (volumeSize > 64 ? 6 : 4) : 32) && bakedSlices < volumeSize;
        baked++, bakedSlices++
      ) {
        materials.noiseSlice.value = (bakedSlices + 0.5) / volumeSize;
        pass(materials.noise!, noiseVolume!, bakedSlices);
      }
      clouds.urgentFrames = 3;
      return true;
    }
    return false;
  };
}

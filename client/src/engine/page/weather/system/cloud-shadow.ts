import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { CLOUD_WIND } from './cloud-state.ts';
import type { Vector3, WebGLRenderTarget } from 'three';
import type { WeatherParts } from '../system.ts';

/** карта теней от облаков на городе: перерисовывается, когда игрок, солнце или облака сдвинулись */
export function createCloudShadow({ three, uniforms, pass, weather, cloudUniforms, cloudParams, clouds, materials }: WeatherParts) {
  let shadowTarget: WebGLRenderTarget | null = null;
  const shadowState = {
    x: 1000000000,
    z: 0,
    offsetX: 0,
    offsetZ: 0,
    drawnAt: 0,
    strength: 0,
    sun: new three.Vector3(),
    cloudSignature: 0,
    mapSize: 0,
  };
  function updateCloudShadow(now: number, eye: Vector3, domeSize: number) {
    if (!materials.shadow!.userData.ok.isReady) {
      return;
    }
    const sunDirection = uniforms.uSun.value;
    const mapSize = domeSize > 600 ? 512 : 256;
    const signature = ((weather.now == 'clear') as unknown as number) + cloudParams[2] * 9 + cloudParams[3] * 99 + cloudParams[0] * 0.003 + cloudParams[1] * 0.003;
    if (shadowState.mapSize != mapSize) {
      if (shadowTarget) {
        shadowTarget.dispose();
      }
      shadowTarget = new three.WebGLRenderTarget(mapSize, mapSize, {
        type: three.UnsignedByteType,
        minFilter: three.LinearFilter,
        magFilter: three.LinearFilter,
        depthBuffer: false,
      });
      shadowState.mapSize = mapSize;
      shadowState.x = 1000000000;
    }
    if (
      vectorLength(eye.x - shadowState.x, eye.z - shadowState.z) > 1500 ||
      shadowState.sun.distanceToSquared(sunDirection) > 0.00001 ||
      Math.abs(signature - shadowState.cloudSignature) > 0.02 ||
      now - shadowState.drawnAt > 900
    ) {
      shadowState.x = eye.x;
      shadowState.z = eye.z;
      shadowState.sun.copy(sunDirection);
      shadowState.cloudSignature = signature;
      shadowState.drawnAt = now;
      const shadowHeight = cloudParams[0] + (cloudParams[1] - cloudParams[0]) * 0.3;
      const sunReach = shadowHeight / Math.max(sunDirection.y, 0.04);
      const savedShape = cloudUniforms.uK0.value.clone();
      materials.shadowArea.value.set(
        eye.x + sunDirection.x * sunReach - CLOUD_WIND[0] * now + clouds.offset[0],
        eye.z + sunDirection.z * sunReach - CLOUD_WIND[1] * now + clouds.offset[1],
        13000,
        0,
      );
      cloudUniforms.uK0.value.set(cloudParams[0], cloudParams[1], cloudParams[2] - (weather.now == 'clear' ? 0.045 : 0), cloudParams[3]);
      pass(materials.shadow!, shadowTarget!);
      cloudUniforms.uK0.value.copy(savedShape);
      uniforms.uClS.value = shadowTarget!.texture;
    }
    const coverage = Math.min(1, Math.max(0, (0.72 - cloudParams[2]) / 0.1));
    uniforms.uClP.value.set(
      shadowState.x + CLOUD_WIND[0] * (now - shadowState.drawnAt),
      shadowState.z + CLOUD_WIND[1] * (now - shadowState.drawnAt),
      1 / 13000,
      lerp(0.4, 0.74, Math.min(1, Math.max(0, (eye.y - 8) / 110))) * coverage * (1 - Math.min(1, weather.flash * 3)),
    );
  }
  /** следующий кадр перерисует карту теней */
  const outdateCloudShadow = () => {
    shadowState.x = 1000000000;
  };
  return { updateCloudShadow, outdateCloudShadow };
}

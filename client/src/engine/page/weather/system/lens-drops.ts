import { clamp, lerp } from '../../../shared/math/scalar.ts';
import type { Vector3, WebGLRenderTarget } from 'three';
import type { WeatherParts } from '../system.ts';

/** капли дождя на стекле камеры */
export function createLensDrops({ three, uniforms, pass, settings, qualityLevel, player, weather, materials }: WeatherParts) {
  let dropsTarget: WebGLRenderTarget | null = null;
  return (eye: Vector3, ease: number) => {
    const lensDrops =
      qualityLevel() && settings.lens > 0 && !weather.car
        ? weather.pour * clamp((1150 - eye.y) / 300, 0, 1) * (0.45 + 0.55 * clamp((player.pitch || 0) * 3 + 0.6, 0, 1))
        : 0;
    materials.dropsAmount.value = lensDrops;
    uniforms.uDrop.value = lerp(uniforms.uDrop.value, lensDrops > 0.02 ? 1 : 0, ease);
    if (uniforms.uDrop.value > 0.004 && materials.drops!.userData.ok.isReady) {
      if (!dropsTarget) {
        dropsTarget = new three.WebGLRenderTarget(640, 360, {
          type: three.UnsignedByteType,
          minFilter: three.LinearFilter,
          magFilter: three.LinearFilter,
          depthBuffer: false,
        });
      }
      materials.aspect.value = innerWidth / innerHeight;
      pass(materials.drops!, dropsTarget);
      uniforms.tDrop.value = dropsTarget.texture;
    } else if (dropsTarget && lensDrops < 0.02 && uniforms.uDrop.value < 0.003) {
      dropsTarget.dispose();
      dropsTarget = null;
      uniforms.uDrop.value = 0;
      uniforms.tDrop.value = null;
    }
  };
}

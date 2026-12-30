import { NearestFilter } from 'three';
import { gs } from '../../ui/graphics-settings.ts';
import type { GradeSettings } from '../render-frame/main-pass.ts';
import type { PostParts } from '../post-pipeline.ts';
import type { WebGLRenderTarget } from 'three';

/** отражения того, что уже видно на экране */
export function createReflectionPass({ frame, targets, effects, uniforms, programs, isCompiled, drawFresh, createTarget }: PostParts) {
  return (isUnderground: boolean) => {
    effects.useScreenReflections = !isUnderground && gs.refl > 1 && !frame.lowMode && !targets.scene!.samples;
    if (effects.useScreenReflections) {
      const reflectionMaterial = programs.screenReflection();
      effects.useScreenReflections = isCompiled(reflectionMaterial);
      if (effects.useScreenReflections) {
        targets.screenReflection ||= createTarget(frame.renderWidth >> 1, frame.renderHeight >> 1);
        reflectionMaterial.uniforms.tC.value = targets.scene!.texture;
        reflectionMaterial.uniforms.uPx.value.set(1 / frame.renderWidth, 1 / frame.renderHeight);
        drawFresh(reflectionMaterial, targets.screenReflection);
        uniforms.tRF.value = targets.screenReflection.texture;
      }
    }
  };
}

/** отражённый от стен и земли свет */
export function createIndirectLightPass({
  frame,
  targets,
  effects,
  uniforms,
  sharedUniforms,
  programs,
  isCompiled,
  drawFresh,
  createTarget,
}: PostParts) {
  const giParams = [1.5, 3.2, 0.12];
  return (frameParams: GradeSettings) => {
    const isUnderground = frameParams.sub;
    effects.useGi = frame.useTaa && !isUnderground && !frame.lowMode && gs.gi > 1;
    if (effects.useGi) {
      const giTrace = programs.indirectDownsample();
      const giTemporal = programs.indirectLight();
      const giBlur = programs.indirectBlur();
      effects.useGi = !!(isCompiled(giTrace) & isCompiled(giTemporal) & isCompiled(giBlur));
      if (effects.useGi) {
        const nearest = {
          minFilter: NearestFilter,
          magFilter: NearestFilter,
        };
        if (!targets.giTrace) {
          targets.giTrace = createTarget(frame.renderWidth >> 2, frame.renderHeight >> 2, nearest);
          targets.gi = createTarget(frame.renderWidth >> 1, frame.renderHeight >> 1, nearest);
          targets.giBlur = createTarget(frame.renderWidth >> 1, frame.renderHeight >> 1, nearest);
        }
        giTrace.uniforms.tC.value = targets.scene!.texture;
        giTrace.uniforms.uPx.value.set(1 / frame.renderWidth, 1 / frame.renderHeight);
        drawFresh(giTrace, targets.giTrace);
        giTemporal.uniforms.tA.value = targets.giTrace.texture;
        giTemporal.uniforms.uPx.value.set(1 / frame.renderWidth, 1 / frame.renderHeight);
        drawFresh(giTemporal, targets.gi);
        const texelX = 1 / targets.gi!.width;
        const texelY = 1 / targets.gi!.height;
        const blurParams = giBlur.uniforms;
        for (const [source, destination, stepX, stepY] of [
          [targets.gi, targets.giBlur, texelX, 0],
          [targets.giBlur, targets.gi, 0, texelY],
          [targets.gi, targets.giBlur, texelX * 3, 0],
          [targets.giBlur, targets.gi, 0, texelY * 3],
        ] as [WebGLRenderTarget, WebGLRenderTarget, number, number][]) {
          blurParams.tA.value = source!.texture;
          blurParams.uD.value.set(stepX, stepY);
          drawFresh(giBlur, destination);
        }
        uniforms.tGI.value = targets.gi!.texture;
        const ambientTop = sharedUniforms.uAmbT.value;
        const night = frameParams.night;
        uniforms.uGz.value.set(
          targets.gi!.width,
          targets.gi!.height,
          giParams[0] * (1 - night) + giParams[1] * night,
          0.45 / (Math.max(ambientTop.x, ambientTop.y, ambientTop.z) * (1 - night) + giParams[2] * night + 0.02),
        );
      }
    }
  };
}

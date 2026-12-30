import { gs } from '../../ui/graphics-settings.ts';
import type { GradeSettings } from '../render-frame/main-pass.ts';
import type { PostParts } from '../post-pipeline.ts';
import type { Texture } from 'three';

/** свечение ярких мест и лучи звёздочек вокруг огней */
export function createBloomPass({ frame, targets, effects, programs, isCompiled, drawPass, drawFresh, createTarget, hdrFormat }: PostParts) {
  const drawSimpleBloom = (colorTexture: Texture, frameParams: GradeSettings, cheapBloom: number) => {
    let bloomMaterial = programs.bloomDownsample(1, cheapBloom);
    let bloomParams = bloomMaterial.uniforms;
    bloomParams.tA.value = colorTexture;
    bloomParams.uD.value.set(1 / frame.outputWidth, 1 / frame.outputHeight);
    bloomParams.uT.value = frameParams.bloomThreshold;
    drawFresh(bloomMaterial, targets.bloom[0]);
    bloomMaterial = programs.bloomAverage();
    bloomParams = bloomMaterial.uniforms;
    bloomParams.tA.value = targets.bloom[0].texture;
    bloomParams.uD.value.set(1 / targets.bloom[0].width, 1 / targets.bloom[0].height);
    drawFresh(bloomMaterial, targets.bloom[1]);
    bloomMaterial = programs.wideBloom();
    bloomParams = bloomMaterial.uniforms;
    bloomParams.tA.value = targets.bloom[1].texture;
    bloomParams.uD.value.set(1 / targets.bloom[1].width, 1 / targets.bloom[1].height);
    drawFresh(bloomMaterial, targets.bloom[2]);
  };
  const drawWideBloom = (colorTexture: Texture, frameParams: GradeSettings) => {
    const firstLevel = frame.qualityTier ? 0 : 1;
    let source = colorTexture;
    let sourceWidth = frame.outputWidth;
    let sourceHeight = frame.outputHeight;
    for (let level = firstLevel; level < 5; level++) {
      const downsample = programs.bloomDownsample(level > firstLevel ? 0 : 1, firstLevel);
      const downParams = downsample.uniforms;
      downParams.tA.value = source;
      downParams.uD.value.set(1 / sourceWidth, 1 / sourceHeight);
      downParams.uT.value = frameParams.bloomThreshold;
      drawFresh(downsample, targets.bloom[level]);
      source = targets.bloom[level].texture;
      sourceWidth = targets.bloom[level].width;
      sourceHeight = targets.bloom[level].height;
    }
    if (gs.flare && !frameParams.nostar) {
      const starMaterial = programs.starburst();
      effects.useStars = isCompiled(starMaterial);
      if (effects.useStars) {
        targets.star ||= createTarget(frame.outputWidth / 4, frame.outputHeight / 4, hdrFormat);
        starMaterial.uniforms.tA.value = targets.bloom[1].texture;
        starMaterial.uniforms.uD.value.set(1 / targets.bloom[1].width, 1 / targets.bloom[1].height);
        drawFresh(starMaterial, targets.star);
      }
    }
    const upsample = programs.up();
    const upParams = upsample.uniforms;
    for (let upLevel = 4; upLevel > (frame.qualityTier ? 0 : 1); upLevel--) {
      upParams.tA.value = targets.bloom[upLevel].texture;
      upParams.uD.value.set(1 / targets.bloom[upLevel].width, 1 / targets.bloom[upLevel].height);
      upParams.uT.value = [0, 0.9, 0.95, 1, 1.1][upLevel];
      drawPass(upsample, targets.bloom[upLevel - 1]);
    }
  };
  return (colorTexture: Texture, frameParams: GradeSettings) => {
    const cheapBloom = frame.qualityTier ? 0 : 1;
    effects.useBloom =
      gs.bloom > 0 &&
      targets.bloom.length &&
      (frame.useSimpleBloom
        ? isCompiled(programs.bloomDownsample(1, cheapBloom)) & isCompiled(programs.bloomAverage()) & isCompiled(programs.wideBloom())
        : isCompiled(programs.bloomDownsample(1, cheapBloom)) &
          isCompiled(programs.bloomDownsample(0, cheapBloom)) &
          isCompiled(programs.up()));
    effects.useStars = false;
    if (effects.useBloom && frame.useSimpleBloom) {
      drawSimpleBloom(colorTexture, frameParams, cheapBloom);
    } else if (effects.useBloom) {
      drawWideBloom(colorTexture, frameParams);
    }
  };
}

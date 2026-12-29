import { DataTexture, Vector4 } from 'three';
import { gs } from '../../ui/graphics-settings.js';
import { photoLook } from '../../camera/film-look.js';
import { makeAtmosphereCompositeFragment, makeLensBlurFragment } from '../../shaders/post-effects.js';
import { makeUniform } from '../shared-uniforms.js';

/** сборка кадра: свет поверх сцены, сглаживание по истории, глубина резкости и смаз */
export function createComposePass({
  frame,
  targets,
  effects,
  uniforms,
  programs,
  getMaterial,
  isCompiled,
  keepCompiled,
  drawFresh,
  createTarget,
}) {
  const whiteTexture = new DataTexture(new Uint8Array(4).fill(255), 1, 1);
  whiteTexture.needsUpdate = true;
  const describeLight = () => {
    if (!effects.useGi) {
      uniforms.tGI.value = null;
    }
    if (!effects.useAo) {
      uniforms.tAO.value = whiteTexture;
    }
    if (!effects.useShafts) {
      uniforms.tSH.value = null;
      uniforms.uSz.value.set(1, 1, 0, 0);
    }
    if (!effects.useScreenReflections) {
      uniforms.tRF.value = null;
    }
    effects.defines =
      (effects.useAo
        ? `#define AO
` +
          (effects.useCheapAo
            ? `#define AO4
uniform vec2 uAoP;
`
            : '')
        : '') +
      (effects.useShafts
        ? `#define SHF
`
        : '') +
      (effects.useGi
        ? `#define GIC
`
        : '') +
      (effects.useScreenReflections
        ? `#define RF
`
        : '');
    effects.key =
      (effects.useAo ? (effects.useCheapAo ? '4' : 'a') : '') +
      (effects.useShafts ? 's' : '') +
      (effects.useGi ? 'g' : '') +
      (effects.useScreenReflections ? 'r' : '');
  };
  const applyLens = (colorTexture, useDof, motionBlur) => {
    const effectKey = (useDof ? 'd' : '') + (motionBlur > 0.01 ? 'm' : '');
    const dofSamples = frame.qualityTier ? 60 : 32;
    const effectMaterial = getMaterial(
      'fx' + effectKey + dofSamples,
      () =>
        makeLensBlurFragment(
          (useDof
            ? `#define DOF ${dofSamples}
`
            : '') +
            (motionBlur > 0.01
              ? `#define MB
`
              : ''),
        ),
      () => ({
        tC: makeUniform(null),
        uFo: makeUniform(new Vector4()),
        uMb: makeUniform(0),
      }),
    );
    if (isCompiled(effectMaterial)) {
      targets.effects ||= createTarget(frame.outputWidth, frame.outputHeight);
      const blurSize = photoLook.ap * frame.outputHeight * 0.028;
      effectMaterial.uniforms.tC.value = colorTexture;
      effectMaterial.uniforms.uFo.value.set(photoLook.focus, blurSize, blurSize, 0);
      effectMaterial.uniforms.uMb.value = motionBlur;
      drawFresh(effectMaterial, targets.effects);
      colorTexture = targets.effects.texture;
    }
    return colorTexture;
  };
  return (accumulation) => {
    describeLight();
    let colorTexture = targets.scene.texture;
    const useDof = photoLook.ap > 0.01;
    const motionBlur = (gs.mblur * 0.5 + photoLook.mb) * (frame.historyResetFrames ? 0 : 1);
    const useEffects = useDof || motionBlur > 0.01;
    effects.composeInFinal = !frame.useTaa && !useEffects;
    if (!effects.composeInFinal) {
      targets.mix ||= createTarget(frame.renderWidth, frame.renderHeight);
      const mixMaterial = keepCompiled(
        'mix',
        getMaterial(
          'mix' + effects.key,
          () => makeAtmosphereCompositeFragment(effects.defines),
          () => ({
            tC: makeUniform(null),
          }),
        ),
      );
      mixMaterial.uniforms.tC.value = targets.scene.texture;
      drawFresh(mixMaterial, targets.mix);
      colorTexture = targets.mix.texture;
    }
    if (frame.useTaa && !isCompiled(programs.taa())) {
      frame.historyResetFrames = 2;
    } else if (frame.useTaa) {
      const taa = programs.taa();
      taa.uniforms.tC.value = targets.mix.texture;
      taa.uniforms.tH.value = targets.taaHistory.texture;
      taa.uniforms.uRe.value = accumulation > 1 ? 1 - accumulation : accumulation || frame.historyResetFrames ? 1 : 0;
      drawFresh(taa, targets.taaOutput);
      [targets.taaHistory, targets.taaOutput] = [targets.taaOutput, targets.taaHistory];
      colorTexture = targets.taaHistory.texture;
    }
    return useEffects ? applyLens(colorTexture, useDof, motionBlur) : colorTexture;
  };
}

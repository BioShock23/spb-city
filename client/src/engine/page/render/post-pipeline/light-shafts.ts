import { NearestFilter } from 'three';
import { gs } from '../../ui/graphics-settings.ts';
import type { GradeSettings } from '../render-frame/main-pass.ts';
import type { PerspectiveCamera } from 'three';
import type { PostParts } from '../post-pipeline.ts';

/** лучи солнца и свет фонарей в дымке */
export function createShaftsPass({
  frame,
  targets,
  effects,
  uniforms,
  sharedUniforms,
  programs,
  isCompiled,
  drawFresh,
  createTarget,
  selectNearLamps,
}: PostParts) {
  return (camera: PerspectiveCamera, frameParams: GradeSettings) => {
    const isUnderground = frameParams.sub;
    effects.useShafts = frame.isHalfFloat && !isUnderground && gs.shafts > 0 && !!frameParams.shOn && gs.haze > 0;
    if (effects.useShafts) {
      const shaftMaterial = programs.lightShafts();
      const shaftBlur = programs.lightShaftsBlur();
      effects.useShafts = isCompiled(shaftMaterial) & isCompiled(shaftBlur);
      if (effects.useShafts) {
        if (!targets.shaft) {
          targets.shaft = createTarget(frame.renderWidth / 4, frame.renderHeight / 4, {
            minFilter: NearestFilter,
            magFilter: NearestFilter,
          });
          targets.shaftBlur = createTarget(frame.renderWidth / 4, frame.renderHeight / 4, {
            minFilter: NearestFilter,
            magFilter: NearestFilter,
          });
        }
        const shaftBoost = gs.shafts > 1 ? 1.45 : 1;
        if (frameParams.night > 0.05) {
          selectNearLamps(camera);
        } else {
          uniforms.uLn_.value = 0;
        }
        drawFresh(shaftMaterial, targets.shaft);
        shaftBlur.uniforms.tA.value = targets.shaft.texture;
        shaftBlur.uniforms.uD.value.set(1 / targets.shaft.width, 0);
        drawFresh(shaftBlur, targets.shaftBlur);
        shaftBlur.uniforms.tA.value = targets.shaftBlur!.texture;
        shaftBlur.uniforms.uD.value.set(0, 1 / targets.shaft.height);
        drawFresh(shaftBlur, targets.shaft);
        uniforms.tSH.value = targets.shaft.texture;
        uniforms.uSz.value.set(
          targets.shaft.width,
          targets.shaft.height,
          frameParams.shaftStrength * 0.6 * shaftBoost * gs.haze * (1 - frameParams.night),
          0,
        );
        uniforms.uSS.value
          .copy(sharedUniforms.uSunC.value)
          .multiplyScalar(frameParams.shaftStrength * shaftBoost * gs.haze * Math.min(1, (3 / sharedUniforms.uSunC.value.x) ** 1.6));
        uniforms.uSN.value.set(1, 0.62, 0.32).multiplyScalar(0.04 * frameParams.night * shaftBoost * gs.haze * frameParams.lampK);
      }
    }
  };
}

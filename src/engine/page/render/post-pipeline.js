import { createPostUniforms } from './post-pipeline/uniforms.js';
import { createScreenMaterials } from './post-pipeline/screen-materials.js';
import { createPrograms } from './post-pipeline/programs.js';
import { createTargets } from './post-pipeline/targets.js';
import { createMotion } from './post-pipeline/motion.js';
import { createViewHistory } from './post-pipeline/view-history.js';
import { createNearbyLamps } from './post-pipeline/nearby-lamps.js';
import { createOcclusionPass } from './post-pipeline/ambient-occlusion.js';
import { createShaftsPass } from './post-pipeline/light-shafts.js';
import { createReflectionPass, createIndirectLightPass } from './post-pipeline/indirect-light.js';
import { createComposePass } from './post-pipeline/compose.js';
import { createBloomPass } from './post-pipeline/bloom.js';
import { createFinalPass } from './post-pipeline/final-image.js';

/** цепочка постобработки: AO, лучи, отражения, TAA, свечение, сборка */
export function createPostPipeline({
  renderer,
  sharedUniforms,
  maxSamples,
  colorBufferType: hdrType,
  mustCompileInSequence: compileSynchronously,
}) {
  const uniforms = createPostUniforms(sharedUniforms);
  const materials = createScreenMaterials({ renderer, uniforms, compileSynchronously });
  const programs = createPrograms({ getMaterial: materials.getMaterial, sharedUniforms });
  const { frame, targets, createTarget, hdrFormat, resize } = createTargets({ hdrType, maxSamples, uniforms, sharedUniforms });
  const effects = {
    useAo: false,
    useCheapAo: false,
    useShafts: false,
    useScreenReflections: false,
    useGi: false,
    useBloom: false,
    useStars: false,
    useSunFlare: false,
    composeInFinal: false,
    defines: '',
    key: '',
  };
  const lamps = createNearbyLamps(uniforms);
  const motion = createMotion({ frame, uniforms });
  const view = createViewHistory({ frame, targets, uniforms, sharedUniforms });
  const shared = {
    ...materials,
    frame,
    targets,
    effects,
    uniforms,
    sharedUniforms,
    programs,
    createTarget,
    hdrFormat,
    selectNearLamps: lamps.selectNearLamps,
    viewProj: view.viewProj,
  };
  const drawOcclusion = createOcclusionPass(shared);
  const drawShafts = createShaftsPass(shared);
  const drawReflections = createReflectionPass(shared);
  const drawIndirectLight = createIndirectLightPass(shared);
  const composeScene = createComposePass(shared);
  const drawBloom = createBloomPass(shared);
  const drawFinalImage = createFinalPass(shared);
  const pipeline = {
    accumulation: 0,
    scene: materials.quadScene,
    mesh: materials.quadMesh,
    camera: materials.quadCamera,
    pass: materials.drawPass,
    get sceneTarget() {
      return targets.scene;
    },
    get reflectionTarget() {
      return targets.reflection;
    },
    get w() {
      return frame.renderWidth;
    },
    get h() {
      return frame.renderHeight;
    },
    get useTaa() {
      return frame.useTaa;
    },
    cut() {
      frame.historyResetFrames = 1;
    },
    size: resize,
    trackVehicle: motion.trackVehicle,
    go: motion.trackWalker,
    own: motion.trackOwn,
    jitterCamera: view.jitterCamera,
    unjit: view.restoreCamera,
    jitR: view.jitterMirror,
    unjR: view.restoreMirror,
    lamps: lamps.setLamps,
    run(camera, frameParams) {
      const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      const isUnderground = frameParams.sub;
      view.loadCamera(camera, tanHalfFov);
      motion.loadOwn(view.reprojectFrom, view.invViewProj);
      view.loadReprojection();
      motion.loadMovers(isUnderground);
      view.loadDirections(camera, tanHalfFov);
      drawOcclusion();
      drawShafts(camera, frameParams);
      drawReflections(isUnderground);
      drawIndirectLight(frameParams);
      const colorTexture = composeScene();
      drawBloom(colorTexture, frameParams);
      drawFinalImage(colorTexture, frameParams);
      view.endFrame();
      motion.endFrame();
    },
  };
  return pipeline;
}

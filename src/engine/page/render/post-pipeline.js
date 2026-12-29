import { photoLook } from '../camera/film-look.js';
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
export function createPostPipeline({ renderer, G: sharedUniforms, MSA: maxSamples, HF: hdrType, NP: compileSynchronously }) {
  const uniforms = createPostUniforms(sharedUniforms);
  const materials = createScreenMaterials({ renderer, uniforms, compileSynchronously });
  const programs = createPrograms({ getMaterial: materials.getMaterial, sharedUniforms });
  const { frame, targets, createTarget, hdrFormat, resize, createProbe } = createTargets({ hdrType, maxSamples, uniforms, sharedUniforms });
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
    probe: createProbe,
    acc: 0,
    sc: materials.quadScene,
    me: materials.quadMesh,
    fc: materials.quadCamera,
    pass: materials.drawPass,
    get RT() {
      return targets.scene;
    },
    get RR() {
      return targets.reflection;
    },
    get w() {
      return frame.renderWidth;
    },
    get h() {
      return frame.renderHeight;
    },
    get taa() {
      return frame.useTaa;
    },
    CX: photoLook,
    cut() {
      frame.historyResetFrames = 1;
    },
    size: resize,
    mv: motion.trackVehicle,
    go: motion.trackWalker,
    own: motion.trackOwn,
    jit: view.jitterCamera,
    unjit: view.restoreCamera,
    jitR: view.jitterMirror,
    unjR: view.restoreMirror,
    lamps: lamps.setLamps,
    run(camera, frameParams) {
      const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      const isUnderground = frameParams.sub;
      if (photoLook.cut) {
        frame.historyResetFrames = 1;
        photoLook.cut = 0;
      }
      view.loadCamera(camera, tanHalfFov);
      motion.loadOwn(view.reprojectFrom, view.invViewProj);
      view.loadReprojection();
      motion.loadMovers(isUnderground);
      view.loadDirections(camera, tanHalfFov);
      drawOcclusion();
      drawShafts(camera, frameParams);
      drawReflections(isUnderground);
      drawIndirectLight(frameParams);
      const colorTexture = composeScene(pipeline.acc);
      drawBloom(colorTexture, frameParams);
      drawFinalImage(colorTexture, frameParams);
      view.endFrame();
      motion.endFrame();
    },
  };
  return pipeline;
}
